// Pure commercial arithmetic. No floats for money:
// - money is an integer number of rupiah
// - percentages are basis points (1% = 100 bp, 100% = 10000 bp)
// - hours are centihours (1.5 h = 150)
// Every function is deterministic and safe to run on the server or in tests.

export const BP = 10000n;
export const BP_NUM = 10000;

const big = v => BigInt(v ?? 0);
const num = v => {
  const n = Number(v);
  if (!Number.isSafeInteger(n)) throw new RangeError('Amount exceeds safe integer range');
  return n;
};

// Round half up for non-negative rational a/b (b > 0), BigInt in, BigInt out.
export function divRound(a, b) {
  a = big(a); b = big(b);
  if (b <= 0n) throw new RangeError('Divisor must be positive');
  const neg = a < 0n;
  const abs = neg ? -a : a;
  const q = (abs * 2n + b) / (2n * b);
  return neg ? -q : q;
}
export function divCeil(a, b) {
  a = big(a); b = big(b);
  if (b <= 0n) throw new RangeError('Divisor must be positive');
  if (a <= 0n) return a / b;
  return (a + b - 1n) / b;
}
export function divFloor(a, b) {
  a = big(a); b = big(b);
  if (b <= 0n) throw new RangeError('Divisor must be positive');
  if (a >= 0n) return a / b;
  return -((-a + b - 1n) / b);
}

/** amount × bp / 10000, rounded half up, in rupiah. */
export function applyBp(amount, bp) {
  return num(divRound(big(amount) * big(bp), BP));
}

/** hours (centihours) × quantity × rate (rupiah/hour), rounded per line. */
export function lineAmount(hoursC, quantity, rate) {
  if (rate === null || rate === undefined) return null;
  return num(divRound(big(hoursC) * big(quantity ?? 1) * big(rate), 100n));
}

/** qty (hundredths) × unit price, rounded. */
export function qtyAmount(qtyC, unitPrice) {
  return num(divRound(big(qtyC) * big(unitPrice), 100n));
}

/**
 * Estimate engine.
 * lines: [{hoursC, quantity, costRate|null, billingRate|null, directExpense}]
 * opts: {vendorCost, infraCost, otherDirectCost, chargeableExpenses,
 *        overheadMode:'percent'|'amount', overheadBp, overheadAmount, overheadBase:'labor'|'direct',
 *        contingencyBp, targetMarginBp, minimumMarginBp, listPrice|null, discountBp}
 */
export function computeEstimate(lines, opts = {}) {
  let labor = 0, billing = 0, lineExpenses = 0, hoursC = 0;
  let costKnown = true, billingKnown = true;
  const missingCostRoles = new Set(), missingBillingRoles = new Set();
  const byModule = new Map(), byRole = new Map();
  for (const l of lines) {
    const h = Number(l.hoursC ?? 0) * Number(l.quantity ?? 1);
    hoursC += h;
    const c = lineAmount(l.hoursC ?? 0, l.quantity ?? 1, l.costRate);
    const b = lineAmount(l.hoursC ?? 0, l.quantity ?? 1, l.billingRate);
    const exp = Number(l.directExpense ?? 0);
    lineExpenses += exp;
    if (c === null) { if (h > 0) { costKnown = false; missingCostRoles.add(l.roleCode ?? '?'); } } else labor += c;
    if (b === null) { if (h > 0) { billingKnown = false; missingBillingRoles.add(l.roleCode ?? '?'); } } else billing += b;
    for (const [map, key] of [[byModule, l.module || '—'], [byRole, l.roleCode || '—']]) {
      const s = map.get(key) ?? { hoursC: 0, cost: 0, billing: 0, costKnown: true };
      s.hoursC += h; s.billing += b ?? 0; s.cost += (c ?? 0) + exp;
      if (c === null && h > 0) s.costKnown = false;
      map.set(key, s);
    }
  }
  const vendor = Number(opts.vendorCost ?? 0), infra = Number(opts.infraCost ?? 0), other = Number(opts.otherDirectCost ?? 0);
  const direct = labor + vendor + infra + other + lineExpenses;
  const overheadBase = opts.overheadBase === 'direct' ? direct : labor;
  const overhead = opts.overheadMode === 'amount' ? Number(opts.overheadAmount ?? 0) : applyBp(overheadBase, opts.overheadBp ?? 0);
  const contingencyBase = direct + overhead;
  const contingency = applyBp(contingencyBase, opts.contingencyBp ?? 0);
  const totalCost = direct + overhead + contingency;
  const billingBaseline = billing + Number(opts.chargeableExpenses ?? 0);
  const targetMarginBp = Number(opts.targetMarginBp ?? 3000);
  const minimumMarginBp = Number(opts.minimumMarginBp ?? 2000);
  const priceFloor = costKnown ? priceFloorFor(totalCost, targetMarginBp) : null;
  const suggestedPrice = costKnown ? Math.max(billingBaseline, priceFloor) : (billingKnown ? billingBaseline : null);
  const listPrice = opts.listPrice ?? suggestedPrice;
  const pricing = listPrice === null ? null : priceOutcome({ cost: costKnown ? totalCost : null, listPrice, discountBp: opts.discountBp ?? 0, minimumMarginBp });
  return {
    hoursC, labor: costKnown ? labor : null, laborKnownPart: labor, lineExpenses, vendor, infra, other,
    direct: costKnown ? direct : null, overhead: costKnown ? overhead : null,
    overheadBaseLabel: opts.overheadMode === 'amount' ? 'amount' : (opts.overheadBase === 'direct' ? 'direct' : 'labor'),
    contingency: costKnown ? contingency : null, contingencyBase: costKnown ? contingencyBase : null,
    totalCost: costKnown ? totalCost : null, costKnown, missingCostRoles: [...missingCostRoles],
    billing, billingKnown, missingBillingRoles: [...missingBillingRoles], billingBaseline,
    priceFloor, suggestedPrice, listPrice, pricing,
    byModule: [...byModule].map(([key, v]) => ({ key, ...v, cost: v.costKnown ? v.cost : null })),
    byRole: [...byRole].map(([key, v]) => ({ key, ...v, cost: v.costKnown ? v.cost : null })),
  };
}

/** Target price floor = ceil(C / (1 − m)). */
export function priceFloorFor(cost, marginBp) {
  if (marginBp >= BP_NUM) throw new RangeError('Margin must be below 100%');
  return num(divCeil(big(cost) * BP, BP - big(marginBp)));
}

/**
 * Pricing outcome for a list price, a discount and a known/unknown cost.
 * margin is returned in basis points (floored, so displayed margin never overstates).
 */
export function priceOutcome({ cost, listPrice, discountBp = 0, discountAmount = null, minimumMarginBp = 2000 }) {
  const list = Number(listPrice);
  const discount = discountAmount !== null && discountAmount !== undefined ? Number(discountAmount) : applyBp(list, discountBp);
  const net = list - discount;
  if (cost === null || cost === undefined) {
    return { listPrice: list, discount, net, grossProfit: null, marginBp: null, marginKnown: false, discountCeilingBp: null, belowFloor: null, minimumFloor: null };
  }
  const grossProfit = net - cost;
  const marginBp = net > 0 ? num(divFloor(big(grossProfit) * BP, big(net))) : null;
  const ceiling = discountCeilingBp(cost, list, minimumMarginBp);
  const minimumFloor = priceFloorFor(cost, minimumMarginBp);
  return { listPrice: list, discount, net, grossProfit, marginBp, marginKnown: true, discountCeilingBp: ceiling, belowFloor: list < minimumFloor, minimumFloor };
}

/** Discount ceiling for minimum margin m: max(0, 1 − C/((1−m)·L)), floored to bp. */
export function discountCeilingBp(cost, listPrice, minimumMarginBp) {
  const L = big(listPrice);
  if (L <= 0n) return 0;
  // 1 − C/((1−m)L) = ((1−m)L − C) / ((1−m)L), with (1−m) in bp
  const denom = (BP - big(minimumMarginBp)) * L; // scaled by BP
  const numer = denom - big(cost) * BP;
  if (numer <= 0n) return 0;
  return num(divFloor(numer * BP, denom));
}

/**
 * Payment schedule: percentages in bp must total 10000.
 * Each milestone except the last is rounded down; the last absorbs the residual.
 */
export function splitSchedule(total, percents) {
  const sum = percents.reduce((a, p) => a + Number(p), 0);
  if (sum !== BP_NUM) throw new RangeError('Payment schedule must total 100%');
  if (percents.some(p => !Number.isInteger(Number(p)) || Number(p) <= 0)) throw new RangeError('Each milestone must be a positive percentage');
  const amounts = percents.map(p => num(divFloor(big(total) * big(p), BP)));
  const allocated = amounts.slice(0, -1).reduce((a, v) => a + v, 0);
  amounts[amounts.length - 1] = Number(total) - allocated;
  return amounts;
}

/** Quotation totals from lines, discount and tax configuration. */
export function quotationTotals({ lines, discountBp = 0, taxRateBp = null, taxApplies = false }) {
  const amounts = lines.map(l => qtyAmount(l.qtyC, l.unitPrice));
  const listSubtotal = amounts.reduce((a, v) => a + v, 0);
  const discount = applyBp(listSubtotal, discountBp);
  const net = listSubtotal - discount;
  const tax = taxApplies && taxRateBp ? applyBp(net, taxRateBp) : 0;
  return { amounts, listSubtotal, discount, net, tax, total: net + tax };
}

// ---------- parsing / formatting ----------

/** Parse a user-entered rupiah amount ("1.500.000", "1500000", "Rp 1.500.000") into an integer. */
export function parseRupiah(input, { allowEmpty = false } = {}) {
  const s = String(input ?? '').trim();
  if (!s) { if (allowEmpty) return null; throw new RangeError('Amount is required'); }
  const cleaned = s.replace(/^rp\.?\s*/i, '').replace(/[.\s]/g, '').replace(/,00$/, '');
  if (!/^\d+$/.test(cleaned)) throw new RangeError('Amount must be whole rupiah');
  return num(BigInt(cleaned));
}
/** Parse "30", "30%", "12,5" (Indonesian decimal) into basis points. */
export function parsePercentBp(input, { allowEmpty = false, max = 10000 } = {}) {
  const s = String(input ?? '').trim().replace('%', '').replace(',', '.');
  if (!s) { if (allowEmpty) return null; throw new RangeError('Percentage is required'); }
  if (!/^\d+(\.\d{1,2})?$/.test(s)) throw new RangeError('Percentage must have at most two decimals');
  const [i, f = ''] = s.split('.');
  const bp = Number(i) * 100 + Number((f + '00').slice(0, 2));
  if (bp > max) throw new RangeError('Percentage is too large');
  return bp;
}
/** Parse hours ("1,5" / "1.5" / "2") into centihours. */
export function parseHoursC(input, { allowEmpty = false } = {}) {
  const s = String(input ?? '').trim().replace(',', '.');
  if (!s) { if (allowEmpty) return null; throw new RangeError('Hours are required'); }
  if (!/^\d+(\.\d{1,2})?$/.test(s)) throw new RangeError('Hours must have at most two decimals');
  const [i, f = ''] = s.split('.');
  const v = Number(i) * 100 + Number((f + '00').slice(0, 2));
  if (v > 10000 * 100) throw new RangeError('Hours are too large');
  return v;
}

const idr = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0, minimumFractionDigits: 0 });
const idrPlain = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });
export const formatIDR = v => (v === null || v === undefined ? '—' : idr.format(Number(v)));
export const formatNumber = v => (v === null || v === undefined ? '' : idrPlain.format(Number(v)));
export const formatBp = v => (v === null || v === undefined ? '—' : (Number(v) / 100).toLocaleString('id-ID', { maximumFractionDigits: 2 }) + '%');
export const bpInput = v => (v === null || v === undefined ? '' : (Number(v) / 100).toLocaleString('id-ID', { maximumFractionDigits: 2, useGrouping: false }));
export const formatHours = v => (v === null || v === undefined ? '' : (Number(v) / 100).toLocaleString('id-ID', { maximumFractionDigits: 2, useGrouping: false }));

// ---------- terbilang (Indonesian amount in words, for invoices and receipts) ----------

const SATUAN = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
function below1000(n) {
  if (n < 12) return SATUAN[n];
  if (n < 20) return `${SATUAN[n - 10]} belas`;
  if (n < 100) return [`${SATUAN[Math.floor(n / 10)]} puluh`, below1000(n % 10)].filter(Boolean).join(' ');
  const h = Math.floor(n / 100);
  return [h === 1 ? 'seratus' : `${SATUAN[h]} ratus`, below1000(n % 100)].filter(Boolean).join(' ');
}
const SCALES = [[1_000_000_000_000n, 'triliun'], [1_000_000_000n, 'miliar'], [1_000_000n, 'juta'], [1_000n, 'ribu']];

/** Integer rupiah → words, e.g. 2100000 → "dua juta seratus ribu rupiah". Exact for any non-negative integer up to 999 triliun. */
export function terbilang(amount) {
  let n = BigInt(amount);
  if (n < 0n) throw new RangeError('Amount must not be negative');
  if (n >= 1_000_000_000_000_000n) throw new RangeError('Amount too large');
  if (n === 0n) return 'nol rupiah';
  const parts = [];
  for (const [size, name] of SCALES) {
    const chunk = Number(n / size);
    n %= size;
    if (!chunk) continue;
    parts.push(chunk === 1 && name === 'ribu' ? 'seribu' : `${below1000(chunk)} ${name}`);
  }
  if (n) parts.push(below1000(Number(n)));
  return `${parts.join(' ')} rupiah`;
}
