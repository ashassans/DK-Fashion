import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatBDT,
  getEffectivePrice,
  calculateDiscountPercent,
  getStockLabel,
  evaluatePromoCode,
  calculateCartTotals,
} from './pricing';

test('formatBDT renders Taka symbol and locale separators', () => {
  assert.equal(formatBDT(4500), '৳4,500');
  assert.equal(formatBDT(0), '৳0');
  assert.equal(formatBDT(125000), '৳1,25,000');
});

test('getEffectivePrice uses sale price only when strictly lower and positive', () => {
  assert.equal(getEffectivePrice(5000, 3800), 3800);
  assert.equal(getEffectivePrice(5000, null), 5000);
  assert.equal(getEffectivePrice(5000, 5500), 5000);
  assert.equal(getEffectivePrice(5000, 0), 5000);
});

test('calculateDiscountPercent computes rounded percentage accurately', () => {
  assert.equal(calculateDiscountPercent(5000, 4000), 20);
  assert.equal(calculateDiscountPercent(5000, null), 0);
  assert.equal(calculateDiscountPercent(5000, 5000), 0);
  assert.equal(calculateDiscountPercent(0, 100), 0);
});

test('getStockLabel categorizes inventory thresholds', () => {
  assert.equal(getStockLabel(0).tone, 'out_of_stock');
  assert.equal(getStockLabel(3).tone, 'low_stock');
  assert.equal(getStockLabel(12).tone, 'in_stock');
});

test('evaluatePromoCode enforces minimum spend and caps', () => {
  const welcome = evaluatePromoCode('welcome10', 4000);
  assert.equal(welcome.valid, true);
  assert.equal(welcome.discount, 400);

  const welcomeCapped = evaluatePromoCode('WELCOME10', 40000);
  assert.equal(welcomeCapped.discount, 2500);

  const dhakaLow = evaluatePromoCode('DHAKA500', 2000);
  assert.equal(dhakaLow.valid, false);
  assert.equal(dhakaLow.discount, 0);

  const dhakaValid = evaluatePromoCode('DHAKA500', 4000);
  assert.equal(dhakaValid.valid, true);
  assert.equal(dhakaValid.discount, 500);
});

test('calculateCartTotals computes Dhaka fee, free threshold, and total', () => {
  const underThreshold = calculateCartTotals(
    [{ unitPrice: 2000, quantity: 1 }],
    'Dhaka',
    '',
  );
  assert.equal(underThreshold.deliveryFee, 80);
  assert.equal(underThreshold.total, 2080);

  const outsideDhaka = calculateCartTotals(
    [{ unitPrice: 2000, quantity: 1 }],
    'Chattogram',
    '',
  );
  assert.equal(outsideDhaka.deliveryFee, 150);
  assert.equal(outsideDhaka.total, 2150);

  const freeDelivery = calculateCartTotals(
    [{ unitPrice: 3000, quantity: 2 }],
    'Chattogram',
    'WELCOME10',
  );
  assert.equal(freeDelivery.discount, 600);
  assert.equal(freeDelivery.deliveryFee, 0);
  assert.equal(freeDelivery.total, 5400);
});
