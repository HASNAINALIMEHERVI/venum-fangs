import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkoutInput, priceAndReserve } from '../server/checkout.js';

const shirt = {
  id: 'gothic-thorn-oversized-tee-252', title: 'Gothic Thorn', price: 1790,
  colors: ['Black'], stock: { M: 2 }, sizes: ['M'],
};
const cap = {
  id: 'black-loom-design-1', category: 'Headwear', title: 'Shadebound', price: 2000,
  variants: [{ color: 'Camel', sizes: ['ONE SIZE'], stock: 1, preorderLimit: 1 }],
};
const products = new Map([shirt, cap].map(product => [product.id, product]));
const teeSelection = { id: shirt.id, selectedColor: 'Black', selectedSize: 'M', qty: 1 };
const capSelection = { id: cap.id, selectedColor: 'Camel', selectedSize: 'ONE SIZE', qty: 1 };
const order = {
  customer: { firstName: 'Sample', email: 'buyer@example.test', phone: '+923001234567', address: 'Example street', city: 'Karachi' },
  paymentMethod: 'cod',
  requestKey: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
};
const price = (items, options = {}, launches = [], promo) =>
  priceAndReserve(checkoutInput({ ...order, ...options, items }), products, launches, null, promo);

test('uses catalogue pricing and deducts stock across repeated selections', () => {
  const result = price([{ ...teeSelection, price: 1 }, teeSelection]);
  assert.equal(result.subtotal, 3580);
  assert.equal(result.total, 3879);
  assert.equal(result.updates.get(shirt.id).stock.M, 0);
  assert.throws(() => price([teeSelection, teeSelection, teeSelection]), /insufficient stock/);
  assert.equal(shirt.stock.M, 2);
});

test('recomputes a cap and tee combo and rejects incomplete bundles', () => {
  const bundle = { dealId: 'cap-shirt-combo', bundleKey: 'pair' };
  assert.equal(price([{ ...teeSelection, ...bundle }, { ...capSelection, ...bundle }]).subtotal, 3490);
  assert.throws(() => price([{ ...teeSelection, ...bundle }]), /combo is no longer available/);
});

test('rejects invalid promo rates and records variant preorders', () => {
  assert.throws(() => price([teeSelection], { promoCode: 'TEST' }, [], { type: 'percent', value: 150, active: true }), /promo code/);
  const launch = { id: 'drop', name: 'Shadebound', published: true, preorderStartsAt: '2020-01-01', productIds: [cap.id] };
  const result = price([capSelection], {}, [launch]);
  assert.equal(result.items[0].orderType, 'PREORDER');
  assert.equal(result.updates.get(cap.id).variants[0].preordersSold, 1);
  assert.equal(result.updates.get(cap.id).variants[0].stock, 0);
});
