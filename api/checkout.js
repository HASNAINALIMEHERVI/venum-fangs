import { randomBytes } from 'node:crypto';
import { checkoutInput, CheckoutError, hash, priceAndReserve } from '../server/checkout.js';
import { serverFirestore } from '../server/firestore.js';
import { sendOrderConfirmation } from '../server/orderConfirmation.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (JSON.stringify(req.body || {}).length > 25000) return res.status(413).json({ error: 'Request is too large' });
  try {
    const input = checkoutInput(req.body || {});
    const db = serverFirestore();
    const requestRef = db.collection('checkout_requests').doc(hash(input.requestKey));
    const fingerprint = hash(JSON.stringify(input));
    const result = await db.runTransaction(async transaction => {
      const request = await transaction.get(requestRef);
      if (request.exists) {
        if (request.get('fingerprint') !== fingerprint) throw new CheckoutError('Please start a new checkout for these details.');
        const existing = await transaction.get(db.collection('orders').doc(request.get('orderId')));
        if (!existing.exists) throw new CheckoutError('This order is no longer available. Contact support for help.');
        return { order: existing.data(), replay: true };
      }
      // Read before creating so a collision retries without replacing an order.
      const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
      let orderRef;
      for (let attempt = 0; attempt < 5; attempt++) {
        const suffix = Array.from(randomBytes(8), byte => alphabet[byte & 31]).join('');
        const candidate = db.collection('orders').doc('BL-' + suffix);
        if (!(await transaction.get(candidate)).exists) {
          orderRef = candidate;
          break;
        }
      }
      if (!orderRef) throw new CheckoutError('Please retry checkout to get a new order reference.');
      const productRefs = [...new Set(input.items.map(item => item.id))].map(id => db.collection('products').doc(id));
      const [productDocs, launchDocs, settings, promo] = await Promise.all([
        transaction.getAll(...productRefs),
        transaction.get(db.collection('launches')),
        transaction.get(db.collection('settings').doc('active_theme')),
        input.promoCode ? transaction.get(db.collection('promocodes').doc(input.promoCode)) : null,
      ]);
      const products = new Map(productDocs.filter(doc => doc.exists).map(doc => [doc.id, { ...doc.data(), id: doc.id }]));
      const launches = launchDocs.docs.map(doc => ({ ...doc.data(), id: doc.id }));
      const { updates, ...pricing } = priceAndReserve(input, products, launches, settings.data(), promo?.data());
      if (Number(req.body.expectedTotal) !== pricing.total) {
        throw new CheckoutError('Prices or discounts have changed. Refresh your bag and review the total before ordering.');
      }
      const redemptionRefs = input.promoCode ? [input.customer.email, input.phone].map(identity =>
        db.collection('promo_redemptions').doc(hash(JSON.stringify([input.promoCode, identity])))
      ) : [];
      for (const ref of redemptionRefs) {
        if ((await transaction.get(ref)).exists) throw new CheckoutError('This promo code has already been redeemed.');
      }
      const window = Math.floor(Date.now() / 600000);
      const ip = req.headers['x-vercel-forwarded-for'] || req.socket?.remoteAddress || 'unknown';
      const limitRef = db.collection('checkout_limits').doc(hash(`${window}:${ip}`));
      const limit = await transaction.get(limitRef);
      const count = limit.get('count') || 0;
      if (count >= 10) throw new CheckoutError('Too many checkout attempts. Please wait a few minutes.');
      const order = {
        id: orderRef.id, date: new Date().toISOString(), customer: input.customer, ...pricing,
        paymentMethod: input.paymentMethod, paymentStatus: input.paymentMethod === 'easypaisa' ? 'PENDING_VERIFICATION' : 'UNPAID',
        appliedPromoCode: input.promoCode || null, notes: input.notes, status: 'PENDING',
      };
      for (const [id, update] of updates) transaction.update(db.collection('products').doc(id), update);
      for (const ref of redemptionRefs) transaction.create(ref, { orderId: order.id });
      transaction.set(limitRef, { count: count + 1, expiresAt: new Date((window + 2) * 600000) });
      transaction.create(orderRef, order);
      transaction.create(requestRef, { fingerprint, orderId: order.id });
      return { order, replay: false };
    });
    if (!result.replay) {
      try {
        await sendOrderConfirmation(result.order);
      } catch {
        console.error('Could not send confirmation for committed order', result.order.id);
      }
    }
    return res.status(result.replay ? 200 : 201).json({ order: result.order });
  } catch (error) {
    if (error instanceof CheckoutError) return res.status(409).json({ error: error.message });
    console.error('Checkout failed', error.code || error.name);
    return res.status(503).json({ error: 'Checkout is temporarily unavailable. Please try again or contact support.' });
  }
}
