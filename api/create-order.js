import { randomUUID } from 'node:crypto';

// Trusted server-side order creation for Black Loom (audit C1, C2, C4, C5, C6).
// The client NEVER writes orders directly (see firestore.rules: orders create is
// denied). This endpoint re-prices everything from Firestore and only then
// writes the order + decrements stock, atomically, in one transaction.
//
// Env required:
//   FIREBASE_SERVICE_ACCOUNT_JSON - service-account JSON string. Never commit a key.
//   (firebase-admin must be installed: it is the only Firestore writer here.)

const SHIPPING_FLAT = 299;
const FREE_SHIPPING_THRESHOLD = 5000;
// Existing store behaviour, preserved unchanged: Easypaisa prepaid orders get
// a flat PKR 100 discount. Do not change the amount or the payment flow here.
const EASYPAISA_PREPAID_DISCOUNT = 100;
const MAX_ITEMS = 20;
const MAX_BODY_BYTES = 50_000;
const ORDER_ID_PATTERN = /^BL-[A-Z0-9-]{4,32}$/;

const cleanText = (value, maxLength = 200) => String(value ?? '').trim().slice(0, maxLength);

const fail = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

// ---- Firebase Admin SDK (lazy, cached) ------------------------------------
let adminPromise = null;

const getAdmin = () => {
  if (adminPromise) return adminPromise;
  adminPromise = (async () => {
    const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
    if (!raw) {
      throw fail(500, 'Firebase Admin credentials are not configured. Set FIREBASE_SERVICE_ACCOUNT_JSON in the Vercel environment variables.');
    }
    let admin;
    try {
      admin = (await import('firebase-admin')).default;
    } catch {
      throw fail(500, 'Firebase Admin SDK is not installed. Add firebase-admin to dependencies and redeploy.');
    }
    if (!admin.apps.length) {
      let credentials;
      try {
        credentials = JSON.parse(raw);
      } catch {
        throw fail(500, 'FIREBASE_SERVICE_ACCOUNT_JSON is not valid JSON.');
      }
      admin.initializeApp({ credential: admin.credential.cert(credentials) });
    }
    return admin;
  })();
  adminPromise.catch(() => { adminPromise = null; });
  return adminPromise;
};

// ---- Request validation ----------------------------------------------------
const normalizeRequest = (body) => {
  const source = body && typeof body === 'object' ? body : {};
  const customerSource = source.customer && typeof source.customer === 'object' ? source.customer : {};
  const rawItems = Array.isArray(source.items) ? source.items : [];
  if (rawItems.length === 0 || rawItems.length > MAX_ITEMS) {
    throw fail(400, 'A valid cart with 1-20 items is required.');
  }

  const items = rawItems.map((item, index) => {
    const productId = cleanText(item?.productId || item?.id, 100);
    const quantity = Number.parseInt(item?.quantity ?? item?.qty, 10);
    if (!productId) throw fail(400, `Item ${index + 1} is missing a product id.`);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
      throw fail(400, `Item ${index + 1} has an invalid quantity.`);
    }
    // Bundle items carry their deal split; the server verifies the split
    // sums to a Firestore deal price (see runCreateOrder) — a client may
    // never invent a bundle price.
    const bundleKey = cleanText(item?.bundleKey, 100) || null;
    const dealId = cleanText(item?.dealId, 100) || null;
    const claimedUnitPrice = item?.unitPrice !== undefined && item?.unitPrice !== null
      ? Math.round(Number(item.unitPrice)) : null;
    if (bundleKey && (claimedUnitPrice === null || !Number.isFinite(claimedUnitPrice) || claimedUnitPrice < 0)) {
      throw fail(400, `Item ${index + 1} is a bundle item but has no valid unit price.`);
    }
    return {
      productId,
      quantity,
      size: cleanText(item?.size || item?.selectedSize, 30),
      color: cleanText(item?.color || item?.selectedColor, 50),
      bundleKey,
      dealId,
      claimedUnitPrice,
      orderType: cleanText(item?.orderType, 20).toUpperCase() || 'STANDARD',
      launchName: cleanText(item?.launchName, 120),
      expectedDispatchAt: cleanText(item?.expectedDispatchAt, 60),
    };
  });

  const customer = {
    firstName: cleanText(customerSource.firstName, 80),
    lastName: cleanText(customerSource.lastName, 80),
    email: cleanText(customerSource.email, 254).toLowerCase(),
    phone: cleanText(customerSource.phone, 30),
    address: cleanText(customerSource.address, 300),
    city: cleanText(customerSource.city, 100),
    province: cleanText(customerSource.province, 100),
    postalCode: cleanText(customerSource.postalCode, 20),
    country: cleanText(customerSource.country || 'Pakistan', 80),
  };
  if (!customer.firstName || !customer.address || !customer.city) {
    throw fail(400, 'Customer name and delivery address are required.');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email)) {
    throw fail(400, 'A valid customer email is required.');
  }
  if (!customer.phone) throw fail(400, 'A customer phone number is required.');

  const paymentMethod = cleanText(source.paymentMethod, 30).toLowerCase();
  if (!['cod', 'easypaisa'].includes(paymentMethod)) {
    throw fail(400, 'paymentMethod must be cod or easypaisa.');
  }

  const promoCode = cleanText(source.promoCode || source.appliedPromoCode, 40).toUpperCase() || null;
  const requestedId = cleanText(source.orderId || source.idempotencyKey, 40).toUpperCase();
  if (requestedId && !ORDER_ID_PATTERN.test(requestedId)) {
    throw fail(400, 'orderId must look like BL-XXXXXXXX-000.');
  }

  // Client-claimed totals are optional, but if supplied they must match the
  // server-recomputed totals exactly. Any mismatch is a tampered request.
  const claimed = {};
  for (const key of ['subtotal', 'shippingCost', 'discountApplied', 'total']) {
    if (source[key] !== undefined && source[key] !== null) {
      const value = Number(source[key]);
      if (!Number.isFinite(value) || value < 0) throw fail(400, `Claimed ${key} is invalid.`);
      claimed[key] = Math.round(value);
    }
  }

  return {
    items, customer, paymentMethod, promoCode,
    requestedId: requestedId || null,
    notes: cleanText(source.notes, 1000),
    claimed,
  };
};

// ---- Stock -----------------------------------------------------------------
// Resolves and decrements stock on a working copy of the product document.
// A null/missing stock value means "unknown" and BLOCKS the order — it is
// never treated as unlimited. Supports per-size variants (stock as a number
// or a per-size map) and legacy per-size stock maps.
const decrementStock = (product, item) => {
  const title = product.title || item.productId;
  const variants = Array.isArray(product.variants) ? product.variants : null;

  if (variants?.length) {
    let index = -1;
    if (item.color) {
      index = variants.findIndex((variant) => String(variant?.color || '').toLowerCase() === item.color.toLowerCase());
    }
    if (index < 0 && variants.length === 1) index = 0;
    if (index < 0) throw fail(400, `${item.color || 'This colour'} is no longer available for ${title}.`);
    const variant = variants[index];
    let current;
    let perSize = false;
    if (typeof variant.stock === 'number') {
      current = variant.stock;
    } else if (variant.stock && typeof variant.stock === 'object') {
      perSize = true;
      if (!item.size) throw fail(400, `A size is required for ${title}.`);
      current = variant.stock[item.size];
    }
    if (current === null || current === undefined || !Number.isFinite(Number(current))) {
      throw fail(400, `Stock is unknown for ${title}. The order cannot be placed.`);
    }
    current = Number(current);
    if (current < item.quantity) {
      throw fail(400, `Only ${current} ${item.color || ''} ${title} remaining.`.replace(/\s+/g, ' ').trim());
    }
    const nextVariant = {
      ...variant,
      stock: perSize
        ? { ...variant.stock, [item.size]: current - item.quantity }
        : current - item.quantity,
    };
    if (item.orderType === 'PREORDER') {
      nextVariant.preordersSold = Number(variant.preordersSold || 0) + item.quantity;
    }
    product.variants = variants.map((entry, i) => (i === index ? nextVariant : entry));
    return;
  }

  if (product.stock && typeof product.stock === 'object') {
    if (!item.size || !Object.prototype.hasOwnProperty.call(product.stock, item.size)) {
      throw fail(400, `Stock is unknown for ${title}${item.size ? ` in size ${item.size}` : ''}. The order cannot be placed.`);
    }
    const current = Number(product.stock[item.size]);
    if (!Number.isFinite(current)) {
      throw fail(400, `Stock is unknown for ${title} in size ${item.size}. The order cannot be placed.`);
    }
    if (current < item.quantity) {
      throw fail(400, `Only ${current} ${title} remaining in ${item.size}.`);
    }
    product.stock = { ...product.stock, [item.size]: current - item.quantity };
    return;
  }

  if (typeof product.stock === 'number') {
    const current = product.stock;
    if (current < item.quantity) throw fail(400, `Only ${current} ${title} remaining.`);
    product.stock = current - item.quantity;
    return;
  }

  throw fail(400, `Stock is unknown for ${title}. The order cannot be placed.`);
};

// ---- Order creation (single Firestore transaction) -------------------------
const runCreateOrder = async (admin, input) => {
  const db = admin.firestore();
  const orderId = input.requestedId
    || `BL-${Date.now().toString().slice(-8)}-${Math.floor(100 + Math.random() * 900)}`;
  const orderRef = db.collection('orders').doc(orderId);

  return db.runTransaction(async (tx) => {
    // Idempotency: the orderId is the document id. A repeat submission with
    // the same id returns the existing order instead of creating a second one.
    const existingSnap = await tx.get(orderRef);
    if (existingSnap.exists) {
      return { duplicate: true, stored: existingSnap.data() };
    }

    // Load every product at live Firestore prices. Client prices are ignored.
    const uniqueIds = [...new Set(input.items.map((item) => item.productId))];
    const working = new Map();
    for (const id of uniqueIds) {
      const ref = db.collection('products').doc(id);
      const snap = await tx.get(ref);
      if (!snap.exists) throw fail(400, `Product ${id} is no longer available.`);
      working.set(id, { ref, data: snap.data() });
    }

    let subtotal = 0;
    const orderItems = [];
    const touchedProducts = new Set();
    // Verify bundle splits against Firestore deal prices before pricing.
    const bundleGroups = new Map();
    for (const item of input.items) {
      if (item.bundleKey) {
        if (!bundleGroups.has(item.bundleKey)) bundleGroups.set(item.bundleKey, []);
        bundleGroups.get(item.bundleKey).push(item);
      }
    }
    const bundleUnitPrice = new Map(); // item index -> verified unit price
    for (const [bundleKey, group] of bundleGroups) {
      const dealId = group[0].dealId;
      let expectedTotal;
      if (dealId === 'cap-shirt-combo') {
        // Cap + shirt combo: catalogue prices minus the Rs. 300 combo saving.
        expectedTotal = group.reduce((sum, item) => {
          const product = working.get(item.productId).data;
          return sum + Math.round(Number(product.salePrice ?? product.price));
        }, 0) - 300;
      } else {
        const themeSnap = await tx.get(db.collection('settings').doc('active_theme'));
        const deals = themeSnap.exists ? (themeSnap.data().deals || []) : [];
        const deal = deals.find(d => d.id === dealId);
        if (!deal) throw fail(400, `Bundle ${dealId} is no longer available.`);
        expectedTotal = Math.round(Number(deal.price));
      }
      const claimedTotal = group.reduce((sum, item) => sum + (item.claimedUnitPrice || 0) * item.quantity, 0);
      if (claimedTotal !== expectedTotal) {
        throw fail(400, `Bundle price does not match the verified deal price (Rs. ${expectedTotal}).`);
      }
      group.forEach((item, i) => bundleUnitPrice.set(input.items.indexOf(item), item.claimedUnitPrice));
    }
    for (const [index, item] of input.items.entries()) {
      const entry = working.get(item.productId);
      const product = entry.data;
      const price = Number(product.salePrice ?? product.price);
      if (!Number.isFinite(price) || price < 0) {
        throw fail(400, `No valid price is set for ${product.title || item.productId}.`);
      }
      const unitPrice = bundleUnitPrice.has(index) ? bundleUnitPrice.get(index) : Math.round(price);
      subtotal += unitPrice * item.quantity;
      decrementStock(product, item);
      touchedProducts.add(item.productId);
      orderItems.push({
        productId: item.productId,
        title: cleanText(product.title, 160),
        size: item.size,
        color: item.color,
        quantity: item.quantity,
        unitPrice,
        bundleKey: item.bundleKey,
        dealId: item.dealId,
        orderType: item.orderType,
        launchName: item.launchName,
        expectedDispatchAt: item.expectedDispatchAt,
      });
    }

    // Promo code: validated against the live promo doc, single-use per
    // customer contact, enforced in this same transaction.
    let promoDiscount = 0;
    let redemptionRef = null;
    if (input.promoCode) {
      const promoRef = db.collection('promocodes').doc(input.promoCode);
      const promoSnap = await tx.get(promoRef);
      if (!promoSnap.exists) throw fail(400, `Promo code ${input.promoCode} does not exist.`);
      const promo = promoSnap.data();
      if (promo.active !== true) throw fail(400, `Promo code ${input.promoCode} is not active.`);
      const value = Number(promo.value);
      if (!Number.isFinite(value) || value < 0) {
        throw fail(400, `Promo code ${input.promoCode} has an invalid value.`);
      }
      if (promo.type === 'percent') {
        if (value > 100) throw fail(400, 'Promo percent cannot exceed 100.');
        promoDiscount = Math.round(subtotal * (value / 100));
      } else if (promo.type === 'fixed') {
        if (value > subtotal) throw fail(400, 'Promo discount cannot exceed the subtotal.');
        promoDiscount = Math.round(value);
      } else {
        throw fail(400, `Promo code ${input.promoCode} has an unknown discount type.`);
      }
      const minOrder = Number(promo.minOrder || 0);
      if (subtotal < minOrder) {
        throw fail(400, `Promo code ${input.promoCode} needs a minimum order of Rs. ${minOrder}.`);
      }
      const contact = (input.customer.email || input.customer.phone).toLowerCase().replace(/[^a-z0-9]+/g, '_');
      redemptionRef = db.collection('promo_redemptions').doc(`${input.promoCode}_${contact}`);
      const redemptionSnap = await tx.get(redemptionRef);
      if (redemptionSnap.exists) {
        throw fail(409, `Promo code ${input.promoCode} has already been used for this email/phone.`);
      }
    }

    const easypaisaDiscount = input.paymentMethod === 'easypaisa' ? EASYPAISA_PREPAID_DISCOUNT : 0;
    const shippingCost = subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FLAT;
    const discountApplied = promoDiscount + easypaisaDiscount;
    const total = Math.max(0, subtotal + shippingCost - discountApplied);

    const verified = { subtotal, shippingCost, discountApplied, total };
    for (const [key, expected] of Object.entries(verified)) {
      if (input.claimed[key] !== undefined && input.claimed[key] !== expected) {
        throw fail(400, `Claimed ${key} (Rs. ${input.claimed[key]}) does not match the verified ${key} (Rs. ${expected}).`);
      }
    }

    // All writes happen in this transaction: stock, promo redemption, order.
    for (const productId of touchedProducts) {
      const entry = working.get(productId);
      const update = {};
      if (Array.isArray(entry.data.variants)) update.variants = entry.data.variants;
      if (entry.data.stock !== undefined) update.stock = entry.data.stock;
      tx.update(entry.ref, update);
    }
    if (redemptionRef) {
      tx.set(redemptionRef, {
        code: input.promoCode,
        email: input.customer.email,
        phone: input.customer.phone,
        orderId,
        discount: promoDiscount,
        redeemedAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    }

    const lookupToken = randomUUID();
    tx.set(orderRef, {
      id: orderId,
      date: new Date().toISOString(),
      customer: input.customer,
      items: orderItems,
      total,
      subtotal,
      shippingCost,
      discountApplied,
      appliedPromoCode: input.promoCode,
      paymentMethod: input.paymentMethod,
      notes: input.notes,
      status: 'PENDING',
      lookupToken,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    return {
      duplicate: false,
      summary: {
        orderId,
        id: orderId,
        lookupToken,
        subtotal,
        shippingCost,
        discountApplied,
        total,
        paymentMethod: input.paymentMethod,
        status: 'PENDING',
      },
    };
  });
};

const isAllowedOrigin = (req) => {
  const origin = cleanText(req.headers?.origin, 300);
  if (!origin) return process.env.NODE_ENV !== 'production';

  const allowed = new Set([
    'https://wearblackloom.com',
    'https://www.wearblackloom.com',
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '',
  ]);
  return allowed.has(origin) || (process.env.NODE_ENV !== 'production' && /^http:\/\/localhost:\d+$/.test(origin));
};

const summarizeStoredOrder = (stored) => ({
  orderId: stored.id,
  id: stored.id,
  lookupToken: stored.lookupToken || null,
  subtotal: stored.subtotal,
  shippingCost: stored.shippingCost,
  discountApplied: stored.discountApplied,
  total: stored.total,
  paymentMethod: stored.paymentMethod,
  status: stored.status,
});

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  if (!isAllowedOrigin(req)) {
    return res.status(403).json({ error: 'Origin not allowed' });
  }
  if (JSON.stringify(req.body || {}).length > MAX_BODY_BYTES) {
    return res.status(413).json({ error: 'Request is too large' });
  }

  let input;
  try {
    input = normalizeRequest(req.body);
  } catch (error) {
    return res.status(error.status || 400).json({ error: error.message });
  }

  let admin;
  try {
    admin = await getAdmin();
  } catch (error) {
    // No fallback to client writes: without Admin SDK credentials the order
    // cannot be trusted, so fail loudly instead of writing insecurely.
    console.error('create-order: Firebase Admin is unavailable:', error.message);
    return res.status(500).json({ error: error.message });
  }

  try {
    const result = await runCreateOrder(admin, input);
    if (result.duplicate) {
      return res.status(200).json({ ...summarizeStoredOrder(result.stored), duplicate: true });
    }
    return res.status(201).json({ ...result.summary, duplicate: false });
  } catch (error) {
    const status = error.status || 500;
    if (status >= 500) console.error('create-order failed:', error);
    return res.status(status).json({ error: error.message || 'Could not create order' });
  }
}
