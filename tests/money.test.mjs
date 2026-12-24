import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeEstimate, priceFloorFor, priceOutcome, discountCeilingBp, splitSchedule, quotationTotals,
  parseRupiah, parsePercentBp, parseHoursC, applyBp, lineAmount, formatIDR,
} from '../src/lib/commercial/money.js';

test('blueprint fixture: C=20jt, price 41,5jt, 30% discount', () => {
  const r = priceOutcome({ cost: 20_000_000, listPrice: 41_500_000, discountBp: 3000, minimumMarginBp: 2000 });
  assert.equal(r.net, 29_050_000);
  assert.equal(r.grossProfit, 9_050_000);
  assert.equal(r.marginBp, 3115); // 31.15%
  assert.equal(r.discountCeilingBp, 3975); // 1 − 20/(0.8×41.5) = 39.759…% floored
  assert.equal(r.belowFloor, false);
});

test('price floor = ceil(C / (1 − m))', () => {
  assert.equal(priceFloorFor(20_000_000, 3000), 28_571_429);
  assert.equal(priceFloorFor(7, 3000), 10); // 7/0.7 = 10 exactly
  assert.equal(priceFloorFor(0, 3000), 0);
  assert.throws(() => priceFloorFor(1, 10000));
});

test('discount ceiling boundaries', () => {
  // exactly at minimum margin floor → ceiling 0
  const floor = priceFloorFor(20_000_000, 2000); // 25,000,000
  assert.equal(floor, 25_000_000);
  assert.equal(discountCeilingBp(20_000_000, 25_000_000, 2000), 0);
  // list price below floor → ceiling clamps to 0 and outcome flags reprice
  assert.equal(discountCeilingBp(20_000_000, 24_000_000, 2000), 0);
  assert.equal(priceOutcome({ cost: 20_000_000, listPrice: 24_000_000, minimumMarginBp: 2000 }).belowFloor, true);
  // applying exactly the ceiling keeps margin ≥ minimum
  const L = 41_500_000, ceil = discountCeilingBp(20_000_000, L, 2000);
  const at = priceOutcome({ cost: 20_000_000, listPrice: L, discountBp: ceil, minimumMarginBp: 2000 });
  assert.ok(at.marginBp >= 2000, 'margin at ceiling is at least minimum');
  const over = priceOutcome({ cost: 20_000_000, listPrice: L, discountBp: ceil + 2, minimumMarginBp: 2000 });
  assert.ok(over.marginBp < 2000, 'margin past ceiling falls below minimum');
});

test('zero cost and missing cost', () => {
  const zero = priceOutcome({ cost: 0, listPrice: 1_000_000 });
  assert.equal(zero.marginBp, 10000);
  const unknown = priceOutcome({ cost: null, listPrice: 1_000_000 });
  assert.equal(unknown.marginKnown, false);
  assert.equal(unknown.marginBp, null, 'missing cost is unknown margin, not 0');
  const est = computeEstimate([{ hoursC: 1000, quantity: 1, costRate: null, billingRate: 150_000, roleCode: 'frontend' }], {});
  assert.equal(est.costKnown, false);
  assert.equal(est.totalCost, null);
  assert.equal(est.priceFloor, null);
  assert.equal(est.suggestedPrice, 1_500_000, 'falls back to billing baseline');
  assert.equal(est.pricing.marginBp, null);
  assert.deepEqual(est.missingCostRoles, ['frontend']);
});

test('estimate engine formula chain', () => {
  const lines = [
    { module: 'Auth', roleCode: 'backend', hoursC: 2000, quantity: 1, costRate: 80_000, billingRate: 175_000, directExpense: 0 },
    { module: 'UI', roleCode: 'frontend', hoursC: 1550, quantity: 2, costRate: 60_000, billingRate: 150_000, directExpense: 100_000 },
  ];
  const r = computeEstimate(lines, {
    vendorCost: 500_000, infraCost: 200_000, otherDirectCost: 0, chargeableExpenses: 300_000,
    overheadMode: 'percent', overheadBp: 1000, overheadBase: 'labor', contingencyBp: 1000, targetMarginBp: 3000, minimumMarginBp: 2000,
  });
  const labor = 20 * 80_000 + 31 * 60_000; // 1,600,000 + 1,860,000
  assert.equal(r.labor, labor);
  const direct = labor + 500_000 + 200_000 + 100_000;
  assert.equal(r.direct, direct);
  assert.equal(r.overhead, applyBp(labor, 1000));
  assert.equal(r.contingency, applyBp(direct + r.overhead, 1000));
  assert.equal(r.totalCost, direct + r.overhead + r.contingency);
  assert.equal(r.billingBaseline, 20 * 175_000 + 31 * 150_000 + 300_000);
  assert.equal(r.priceFloor, priceFloorFor(r.totalCost, 3000));
  assert.equal(r.suggestedPrice, Math.max(r.billingBaseline, r.priceFloor));
  assert.equal(r.byModule.length, 2);
  assert.equal(r.hoursC, 2000 + 3100);
});

test('overhead amount mode avoids percentage double counting', () => {
  const r = computeEstimate([{ hoursC: 100, quantity: 1, costRate: 100_000, billingRate: 100_000 }], { overheadMode: 'amount', overheadAmount: 50_000, overheadBp: 5000 });
  assert.equal(r.overhead, 50_000);
});

test('rounding is deterministic half-up', () => {
  assert.equal(lineAmount(150, 1, 33_333), 50_000); // 49,999.5 → 50,000
  assert.equal(lineAmount(1, 1, 49), 0); // 0.49 → 0
  assert.equal(lineAmount(1, 1, 50), 1); // 0.5 → 1
  assert.equal(applyBp(1, 5000), 1);
});

test('payment schedule totals 100% and last milestone absorbs residual', () => {
  assert.deepEqual(splitSchedule(10_000_001, [4000, 3000, 3000]), [4_000_000, 3_000_000, 3_000_001]);
  assert.deepEqual(splitSchedule(29_050_000, [5000, 3000, 2000]), [14_525_000, 8_715_000, 5_810_000]);
  const s = splitSchedule(1_234_567, [3333, 3333, 3334]);
  assert.equal(s.reduce((a, v) => a + v, 0), 1_234_567);
  assert.throws(() => splitSchedule(100, [4000, 3000, 2000]), /100%/);
  assert.throws(() => splitSchedule(100, [10000, 0]));
});

test('quotation totals with and without configured tax', () => {
  const lines = [{ qtyC: 100, unitPrice: 41_500_000 }];
  const noTax = quotationTotals({ lines, discountBp: 3000 });
  assert.equal(noTax.net, 29_050_000);
  assert.equal(noTax.total, 29_050_000);
  const taxed = quotationTotals({ lines, discountBp: 3000, taxApplies: true, taxRateBp: 1100 });
  assert.equal(taxed.tax, 3_195_500);
  assert.equal(taxed.total, 32_245_500);
  assert.equal(quotationTotals({ lines: [{ qtyC: 250, unitPrice: 150_000 }] }).listSubtotal, 375_000);
});

test('input parsing', () => {
  assert.equal(parseRupiah('Rp 1.500.000'), 1_500_000);
  assert.equal(parseRupiah('1500000'), 1_500_000);
  assert.throws(() => parseRupiah('1500,5'));
  assert.throws(() => parseRupiah('-5'));
  assert.equal(parseRupiah('', { allowEmpty: true }), null);
  assert.equal(parsePercentBp('31,15'), 3115);
  assert.equal(parsePercentBp('30%'), 3000);
  assert.throws(() => parsePercentBp('101'));
  assert.equal(parseHoursC('1,5'), 150);
  assert.equal(parseHoursC('2'), 200);
  assert.match(formatIDR(1_500_000), /1\.500\.000/);
});
