import { createHash } from 'node:crypto';
import { getLaunchStatus, getProductSizes, getVariantImages } from '../src/utils/launchStatus.js';
import { getComboProducts, makeComboDeal } from '../src/utils/comboDeals.js';
import { LIVE_DEAL_SHIRT_IDS } from '../src/utils/dealProducts.js';

const defaults = [
  { id: 'choose-any-2-shirts', quantity: 2, price: 3300 },
  { id: 'choose-any-3-shirts', quantity: 3, price: 5000 },
  { id: 'choose-any-5-shirts', quantity: 5, price: 8000 },
].map(deal => ({ ...deal, active: true, productIds: LIVE_DEAL_SHIRT_IDS }));
const defaultPromos = {
  BLACK10: { type: 'percent', value: 10, minOrder: 0, active: true },
  LOOM500: { type: 'fixed', value: 500, minOrder: 3000, active: true },
};
export const hash = value => createHash('sha256').update(value).digest('hex');
export class CheckoutError extends Error {}
const assert = (condition, message) => {
  if (!condition) throw new CheckoutError(message);
};
const string = (value, max) => typeof value === 'string' ? value.trim().slice(0, max) : '';
const documentId = value => typeof value === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,127}$/.test(value);
const regularPrice = product => Number(product.salePrice || product.price);
const money = amount => Number.isSafeInteger(amount) && amount >= 0 && amount <= 10000000;

export function checkoutInput(body) {
  const { items, paymentMethod, requestKey } = body;
  assert(typeof requestKey === 'string' && /^[a-f0-9]{32}$/.test(requestKey), 'Please reload checkout and try again.');
  assert(Array.isArray(items) && items.length > 0 && items.length <= 20, 'Please review the items in your bag.');
  assert(['cod', 'easypaisa'].includes(paymentMethod), 'Choose a supported payment method.');
  const limits = { firstName: 80, lastName: 80, email: 254, phone: 30, address: 300, city: 100, country: 50, province: 100, postalCode: 10 };
  const customer = Object.fromEntries(Object.entries(limits).map(([field, limit]) => [field, string(body.customer?.[field], limit)]));
  customer.email = customer.email.toLowerCase();
  const phone = customer.phone.replace(/[\s()+-]/g, '').replace(/^92/, '0');
  assert(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email) && /^03\d{9}$/.test(phone) &&
    customer.firstName.length >= 2 && customer.address.length >= 5 && customer.city.length >= 2,
  'Enter a valid name, email, Pakistani mobile number and delivery address.');
  const promoCode = string(body.promoCode, 80).toUpperCase();
  assert(!promoCode || documentId(promoCode), 'Enter a valid promo code.');
  const selections = items.map(item => {
    assert(item && documentId(item.id) && Number.isSafeInteger(item.qty) && item.qty > 0 && item.qty <= 20,
      'An item in your bag is invalid. Please remove it and try again.');
    return {
      id: item.id, qty: item.qty, selectedColor: string(item.selectedColor, 80) || 'Default',
      selectedSize: string(item.selectedSize, 80), bundleKey: string(item.bundleKey, 160),
      dealId: string(item.dealId, 128),
    };
  });
  return { customer, phone, items: selections, paymentMethod, promoCode, notes: string(body.notes, 1000), requestKey };
}

export function priceAndReserve(input, products, launches, settings, promo) {
  const updates = new Map();
  const bundles = new Map();
  const items = input.items.map(selection => {
    const product = products.get(selection.id);
    assert(product && money(regularPrice(product)) && regularPrice(product) > 0, 'An item is no longer available.');
    const launch = launches.find(entry => entry.published && entry.productIds?.includes(product.id));
    const status = launch && getLaunchStatus(launch);
    assert((!launch && !product.draft) || ['PREORDER_LIVE', 'LIVE'].includes(status), `${product.title} is not available for checkout.`);
    const variants = product.variants || [];
    const colors = variants.length ? variants.map(variant => variant.color) : product.colors || [];
    const color = colors.find(value => value?.toLowerCase() === selection.selectedColor.toLowerCase());
    assert(color || (!colors.length && selection.selectedColor === 'Default'), `Choose an available colour for ${product.title}.`);
    const selectedColor = color || 'Default';
    const selectedSize = selection.selectedSize;
    assert(getProductSizes(product, selectedColor).includes(selectedSize), `Choose an available size for ${product.title}.`);
    const update = updates.get(product.id) || {};
    const preorder = status === 'PREORDER_LIVE';

    if (variants.length) {
      const amended = update.variants || [...variants];
      const index = variants.findIndex(variant => variant.color === color);
      const variant = { ...amended[index] };
      const count = Number(typeof variant.stock === 'number' ? variant.stock : variant.stock?.[selectedSize] ?? 0);
      assert(Number.isFinite(count) && count >= selection.qty, `${product.title} has insufficient stock.`);
      variant.stock = typeof variant.stock === 'number' ? count - selection.qty :
        { ...variant.stock, [selectedSize]: count - selection.qty };
      if (preorder) {
        variant.preordersSold = Number(variant.preordersSold || 0) + selection.qty;
        assert(variant.preorderLimit == null || variant.preordersSold <= Number(variant.preorderLimit),
          `Preorders for ${product.title} are full.`);
      }
      amended[index] = variant;
      update.variants = amended;
    } else if (product.stock && typeof product.stock === 'object') {
      const stock = update.stock || { ...product.stock };
      const count = Number(stock[selectedSize] ?? 0);
      assert(Number.isFinite(count) && count >= selection.qty, `${product.title} has insufficient stock.`);
      stock[selectedSize] = count - selection.qty;
      update.stock = stock;
    }
    if (Object.keys(update).length) updates.set(product.id, update);

    const item = {
      id: product.id, title: product.title, images: getVariantImages(product, selectedColor).slice(0, 1),
      qty: selection.qty, price: regularPrice(product), selectedColor, selectedSize,
      orderType: preorder ? 'PREORDER' : 'STANDARD',
      ...(launch && { launchId: launch.id, launchName: launch.name, expectedDispatchAt: launch.expectedDispatchAt || null }),
    };
    if (selection.bundleKey || selection.dealId) {
      assert(selection.bundleKey && selection.dealId && selection.qty === 1 && !preorder, 'Please rebuild the bundle in your bag.');
      item.bundleKey = selection.bundleKey;
      item.dealId = selection.dealId;
      const group = bundles.get(item.bundleKey) || [];
      group.push(item);
      bundles.set(item.bundleKey, group);
    }
    return item;
  });

  const configured = settings?.deals;
  const deals = configured?.length ? (
    Number(settings.dealsVersion || 1) < 2 && !configured.some(deal => deal.id === defaults[2].id)
      ? [...configured, defaults[2]] : configured
  ) : defaults;
  for (const group of bundles.values()) {
    const id = group[0].dealId;
    assert(group.every(item => item.dealId === id), 'Please rebuild the bundle in your bag.');
    let deal;
    if (id === 'cap-shirt-combo') {
      const { shirts, caps } = getComboProducts([...products.values()], launches);
      const shirt = shirts.find(product => product.id === group[0].id);
      const cap = caps.find(product => product.id === group[1]?.id);
      assert(shirt && cap && group.length === 2, 'This cap and shirt combo is no longer available.');
      deal = makeComboDeal(shirt, cap);
    } else {
      deal = deals.find(entry => entry.id === id && entry.active);
      assert(deal && group.length === Number(deal.quantity) &&
        group.every(item => deal.productIds?.includes(item.id)), 'This bundle is no longer available.');
    }
    const bundlePrice = Number(deal.price);
    assert(money(bundlePrice) && bundlePrice > 0, 'This bundle is no longer available.');
    const unit = id === 'cap-shirt-combo'
      ? Math.round(bundlePrice * group[0].price / (group[0].price + group[1].price))
      : Math.floor(bundlePrice / group.length);
    group.forEach((item, index) => {
      item.originalUnitPrice = item.price;
      item.price = index === group.length - 1 ? bundlePrice - unit * index : unit;
      item.dealTitle = deal.title || id;
    });
  }

  const subtotal = items.reduce((total, item) => total + item.price * item.qty, 0);
  assert(money(subtotal), 'The order total is outside the supported range.');
  const shippingCost = subtotal >= 5000 ? 0 : 299;
  const prepaidDiscount = input.paymentMethod === 'easypaisa' ? 100 : 0;
  let promoDiscount = 0;
  if (input.promoCode) {
    const applied = promo === undefined ? defaultPromos[input.promoCode] : promo;
    const value = Number(applied?.value);
    assert(applied?.active && subtotal >= Number(applied.minOrder || 0) &&
      Number.isFinite(value) && value > 0 && (
        (applied.type === 'percent' && value <= 100) ||
        (applied.type === 'fixed' && money(value))
      ), 'The promo code is no longer valid for this order.');
    promoDiscount = applied.type === 'percent' ? Math.round(subtotal * value / 100) : value;
  }
  const discountApplied = Math.min(subtotal + shippingCost, prepaidDiscount + promoDiscount);
  return { updates, items, subtotal, shippingCost, discountApplied, total: subtotal + shippingCost - discountApplied };
}
