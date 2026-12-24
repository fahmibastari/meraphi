import { query, one, tx } from '../db.js';
import { assertCan, can } from '../rbac.js';
import { audit } from '../audit.js';
import { invalid, notFound, policy } from '../errors.js';
import { text, rupiah, percentBp, hoursC, int, oneOf, field, uuid, lockVersion, assertUpdated, nextNumber } from '../util.js';
import { computeEstimate } from '../../lib/commercial/money.js';
import { currentRateCard, rateMap, activeCostVersion, roleCatalog } from './rates.js';
import { effectivePolicy } from './admin.js';

const MAX_LINES = 200;

export async function listEstimates(actor) {
  assertCan(actor, 'estimates.read');
  const rows = await query(
    `SELECT e.id, e.number, e.revision, e.status, e.project_name, e.updated_at, e.list_price, c.name AS client_name, u.name AS estimator_name,
            (SELECT coalesce(sum(l.hours_c * l.quantity),0)::bigint FROM estimate_lines l WHERE l.estimate_id = e.id) AS hours_c
       FROM estimates e JOIN clients c ON c.id = e.client_id LEFT JOIN users u ON u.id = e.estimator_id
      WHERE e.org_id = $1 AND e.archived_at IS NULL ORDER BY e.number DESC, e.revision DESC LIMIT 300`, [actor.orgId]);
  if (!can(actor, 'estimates.money')) for (const r of rows) r.list_price = undefined;
  return rows;
}

export async function createEstimate(actor, input) {
  assertCan(actor, 'estimates.edit');
  const clientId = uuid(field(input, 'client_id'), 'Client');
  const projectName = text(input, 'project_name', { required: true, max: 200, label: 'Nama project' });
  const scope = text(input, 'scope_summary', { max: 4000, label: 'Ringkasan scope' });
  const pol = await effectivePolicy(actor.orgId);
  const card = await currentRateCard(actor.orgId);
  return tx(async t => {
    const [client] = await t.query('SELECT id FROM clients WHERE id = $1 AND org_id = $2 AND archived_at IS NULL', [clientId, actor.orgId]);
    if (!client) throw notFound('Client tidak ditemukan.');
    const cost = await activeCostVersion(t, actor.orgId);
    const number = await nextNumber(t, actor.orgId, 'E');
    const [row] = await t.query(
      `INSERT INTO estimates (org_id, number, client_id, project_name, scope_summary, status, estimator_id, rate_card_id, cost_version_id, target_margin_bp, minimum_margin_bp, created_by, updated_by)
       VALUES ($1,$2,$3,$4,$5,'draft',$6,$7,$8,$9,$10,$6,$6) RETURNING id, number`,
      [actor.orgId, number, client.id, projectName, scope, actor.userId, card?.id ?? null, cost.id, pol?.target_margin_bp ?? 3000, pol?.minimum_margin_bp ?? 2000]);
    await audit(t, actor, 'estimate.created', 'estimate', row.id, { version: 1, after: { number, project_name: projectName } });
    return row;
  });
}

async function loadEstimate(q, actor, id) {
  const [e] = await q(
    `SELECT e.*, c.name AS client_name, u.name AS estimator_name, rc.name AS rate_card_name, rc.status AS rate_card_status, rc.version AS rate_card_version,
            cv.version AS cost_version, cv.status AS cost_version_status, ap.name AS approved_by_name, ex.name AS cost_exception_by_name
       FROM estimates e JOIN clients c ON c.id = e.client_id LEFT JOIN users u ON u.id = e.estimator_id
       LEFT JOIN rate_cards rc ON rc.id = e.rate_card_id LEFT JOIN cost_rate_versions cv ON cv.id = e.cost_version_id
       LEFT JOIN users ap ON ap.id = e.approved_by LEFT JOIN users ex ON ex.id = e.cost_exception_by
      WHERE e.id = $1 AND e.org_id = $2`, [uuid(id), actor.orgId]);
  if (!e) throw notFound();
  const lines = await q('SELECT * FROM estimate_lines WHERE estimate_id = $1 ORDER BY sort_order', [e.id]);
  return { e, lines };
}

function engineLines(lines, pick = l => l.hours_c) {
  return lines.map(l => ({
    module: l.module, roleCode: l.role_code, hoursC: pick(l) ?? l.hours_c, quantity: l.quantity,
    costRate: l.cost_rate, billingRate: l.billing_rate, directExpense: l.direct_expense,
  }));
}
function engineOpts(e) {
  return {
    vendorCost: e.vendor_cost, infraCost: e.infra_cost, otherDirectCost: e.other_direct_cost, chargeableExpenses: e.chargeable_expenses,
    overheadMode: e.overhead_mode, overheadBp: e.overhead_bp, overheadAmount: e.overhead_amount, overheadBase: e.overhead_base,
    contingencyBp: e.contingency_bp, targetMarginBp: e.target_margin_bp, minimumMarginBp: e.minimum_margin_bp,
    listPrice: e.list_price, discountBp: e.discount_bp,
  };
}
export function computeFor(e, lines) { return computeEstimate(engineLines(lines), engineOpts(e)); }

/** Field-level visibility: cost/margin only with costs.read; money only with estimates.money. */
function redactSummary(actor, s) {
  const costs = can(actor, 'costs.read'), money = can(actor, 'estimates.money');
  if (!costs) for (const k of ['labor', 'laborKnownPart', 'direct', 'overhead', 'contingency', 'contingencyBase', 'totalCost', 'priceFloor', 'vendor', 'infra', 'other', 'lineExpenses']) s[k] = undefined;
  if (s.pricing && !costs) Object.assign(s.pricing, { grossProfit: undefined, marginBp: undefined, discountCeilingBp: undefined, belowFloor: undefined, minimumFloor: undefined });
  for (const g of [...s.byModule, ...s.byRole]) { if (!costs) g.cost = undefined; if (!money) g.billing = undefined; }
  if (!money) for (const k of ['billing', 'billingBaseline', 'suggestedPrice', 'listPrice', 'pricing']) s[k] = undefined;
  return s;
}

export async function getEstimate(actor, id) {
  assertCan(actor, 'estimates.read');
  const { e, lines } = await loadEstimate(query, actor, id);
  const summary = redactSummary(actor, computeFor(e, lines));
  const scenarios = ['hours_opt_c', 'hours_likely_c', 'hours_pess_c'].map(k => {
    const s = computeEstimate(engineLines(lines, l => l[k]), engineOpts({ ...e, list_price: null }));
    return { key: k, hoursC: s.hoursC, totalCost: can(actor, 'costs.read') ? s.totalCost : undefined, suggestedPrice: can(actor, 'estimates.money') ? s.suggestedPrice : undefined, costKnown: s.costKnown };
  });
  const revisions = await query('SELECT id, revision, status, updated_at FROM estimates WHERE org_id = $1 AND number = $2 ORDER BY revision DESC', [actor.orgId, e.number]);
  const costs = can(actor, 'costs.read');
  const money = can(actor, 'estimates.money');
  const safeLines = lines.map(l => ({ ...l, cost_rate: costs ? l.cost_rate : undefined, direct_expense: costs ? l.direct_expense : undefined, billing_rate: money ? l.billing_rate : undefined }));
  const safe = { ...e, snapshot: undefined };
  if (!costs) for (const k of ['vendor_cost', 'infra_cost', 'other_direct_cost', 'overhead_bp', 'overhead_amount', 'contingency_bp', 'cost_exception_note']) safe[k] = undefined;
  if (!money) for (const k of ['list_price', 'discount_bp', 'chargeable_expenses']) safe[k] = undefined;
  return { estimate: safe, lines: safeLines, summary, scenarios, revisions, roles: await roleCatalog(actor.orgId) };
}

/** Parse the WBS form: line_count, line_{i}_{field}, plus an intent (add/duplicate/remove/up/down). */
function parseLines(input, existing) {
  const count = int(input, 'line_count', { max: MAX_LINES, label: 'Jumlah baris' });
  const byId = new Map(existing.map(l => [l.id, l]));
  const out = [];
  for (let i = 0; i < count; i++) {
    const p = name => `line_${i}_${name}`;
    const id = field(input, p('id'));
    const prior = id ? byId.get(id) : null;
    if (id && !prior) throw invalid('Baris WBS tidak dikenal. Muat ulang halaman.');
    out.push({
      id: prior?.id ?? null,
      module: text(input, p('module'), { max: 120, label: `Modul baris ${i + 1}` }),
      task: text(input, p('task'), { max: 300, label: `Task baris ${i + 1}` }),
      role_code: field(input, p('role_code')),
      hours_opt_c: hoursC(input, p('hours_opt'), { allowEmpty: true, label: `Jam optimis baris ${i + 1}` }),
      hours_likely_c: hoursC(input, p('hours_likely'), { allowEmpty: true, label: `Jam likely baris ${i + 1}` }),
      hours_pess_c: hoursC(input, p('hours_pess'), { allowEmpty: true, label: `Jam pesimis baris ${i + 1}` }),
      hours_c: hoursC(input, p('hours'), { allowEmpty: true, label: `Jam terpilih baris ${i + 1}` }) ?? 0,
      quantity: int(input, p('quantity'), { min: 1, max: 1000, fallback: 1, label: `Qty baris ${i + 1}` }),
      direct_expense_input: field(input, p('direct_expense')),
      dependency: text(input, p('dependency'), { max: 300, label: `Dependensi baris ${i + 1}` }),
      acceptance: text(input, p('acceptance'), { max: 600, label: `Acceptance baris ${i + 1}` }),
      risk_note: text(input, p('risk_note'), { max: 600, label: `Catatan risiko baris ${i + 1}` }),
      prior,
      index: i,
    });
  }
  return out;
}

function applyIntent(rows, intent, roles) {
  const [op, idxRaw] = String(intent || '').split(':');
  const i = Number(idxRaw);
  const valid = Number.isInteger(i) && i >= 0 && i < rows.length;
  if (op === 'add') rows.push({ id: null, module: rows.at(-1)?.module ?? '', task: '', role_code: rows.at(-1)?.role_code ?? roles[0]?.code, hours_c: 0, quantity: 1, dependency: '', acceptance: '', risk_note: '', direct_expense_input: '' });
  else if (op === 'duplicate' && valid) rows.splice(i + 1, 0, { ...rows[i], id: null, prior: null, copyOf: rows[i] });
  else if (op === 'remove' && valid) rows.splice(i, 1);
  else if (op === 'up' && valid && i > 0) [rows[i - 1], rows[i]] = [rows[i], rows[i - 1]];
  else if (op === 'down' && valid && i < rows.length - 1) [rows[i + 1], rows[i]] = [rows[i], rows[i + 1]];
  if (rows.length > MAX_LINES) throw invalid(`Maksimal ${MAX_LINES} baris WBS.`);
  return rows;
}

export async function saveEstimate(actor, id, input) {
  assertCan(actor, 'estimates.edit');
  const lock = lockVersion(input);
  const costs = can(actor, 'costs.read'), money = can(actor, 'estimates.money');
  const header = {
    project_name: text(input, 'project_name', { required: true, max: 200, label: 'Nama project' }),
    scope_summary: text(input, 'scope_summary', { max: 4000, label: 'Ringkasan scope' }),
    assumptions: text(input, 'assumptions', { max: 6000, label: 'Asumsi' }),
    exclusions: text(input, 'exclusions', { max: 6000, label: 'Exclusions' }),
  };
  const roles = await roleCatalog(actor.orgId);
  const roleCodes = new Set(roles.map(r => r.code));
  return tx(async t => {
    const { e: before, lines: beforeLines } = await loadEstimate(t.query, actor, id);
    if (before.status !== 'draft') throw policy('Estimate hanya dapat diubah saat draft. Buat revisi untuk perubahan.');
    const rows = applyIntent(parseLines(input, beforeLines), field(input, 'intent'), roles);
    const rates = before.rate_card_id ? await rateMap(t, before.rate_card_id) : {};
    const costMap = before.cost_version_id ? Object.fromEntries((await t.query('SELECT role_code, amount FROM cost_rate_lines WHERE version_id = $1', [before.cost_version_id])).map(r => [r.role_code, r.amount])) : {};
    const costHeader = costs ? {
      vendor_cost: rupiah(input, 'vendor_cost', { label: 'Biaya vendor' }),
      infra_cost: rupiah(input, 'infra_cost', { label: 'Biaya infrastruktur' }),
      other_direct_cost: rupiah(input, 'other_direct_cost', { label: 'Biaya langsung lain' }),
      overhead_mode: oneOf(input, 'overhead_mode', ['percent', 'amount'], { label: 'Mode overhead' }),
      overhead_bp: percentBp(input, 'overhead_pct', { allowEmpty: true, label: 'Overhead %' }) ?? 0,
      overhead_amount: rupiah(input, 'overhead_amount', { allowEmpty: true, label: 'Overhead nominal' }) ?? 0,
      overhead_base: oneOf(input, 'overhead_base', ['labor', 'direct'], { label: 'Basis overhead' }),
      contingency_bp: percentBp(input, 'contingency_pct', { label: 'Contingency %' }),
    } : {};
    const moneyHeader = money ? {
      chargeable_expenses: rupiah(input, 'chargeable_expenses', { label: 'Biaya yang ditagihkan' }),
      list_price: rupiah(input, 'list_price', { allowEmpty: true, label: 'List price' }),
      discount_bp: percentBp(input, 'discount_pct', { allowEmpty: true, label: 'Diskon %' }) ?? 0,
    } : {};
    const h = { ...before, ...header, ...costHeader, ...moneyHeader };
    assertUpdated(await t.query(
      `UPDATE estimates SET project_name=$3, scope_summary=$4, assumptions=$5, exclusions=$6, vendor_cost=$7, infra_cost=$8, other_direct_cost=$9, overhead_mode=$10,
              overhead_bp=$11, overhead_amount=$12, overhead_base=$13, contingency_bp=$14, chargeable_expenses=$15, list_price=$16, discount_bp=$17,
              updated_by=$18, updated_at=now(), lock_version=lock_version+1
        WHERE id=$1 AND lock_version=$2 AND status='draft' RETURNING id`,
      [before.id, lock, h.project_name, h.scope_summary, h.assumptions, h.exclusions, h.vendor_cost, h.infra_cost, h.other_direct_cost, h.overhead_mode,
        h.overhead_bp, h.overhead_amount, h.overhead_base, h.contingency_bp, h.chargeable_expenses, h.list_price, h.discount_bp, actor.userId]));
    await t.query('DELETE FROM estimate_lines WHERE estimate_id = $1', [before.id]);
    for (const [i, r] of rows.entries()) {
      if (!roleCodes.has(r.role_code)) throw invalid(`Peran pada baris ${i + 1} tidak dikenal.`);
      const source = r.prior ?? r.copyOf?.prior ?? null;
      // Rate snapshots are kept per line; a new line or a role change takes the estimate's snapshot source.
      const sameRole = source && source.role_code === r.role_code;
      const billing = sameRole ? source.billing_rate : (rates[r.role_code] ?? null);
      const cost = sameRole ? source.cost_rate : (costMap[r.role_code] ?? null);
      const expense = costs ? (r.direct_expense_input ? rupiah({ v: r.direct_expense_input }, 'v', { label: `Biaya langsung baris ${i + 1}` }) : 0) : (source?.direct_expense ?? 0);
      await t.query(
        `INSERT INTO estimate_lines (estimate_id, sort_order, module, task, role_code, hours_opt_c, hours_likely_c, hours_pess_c, hours_c, quantity, cost_rate, billing_rate, direct_expense, dependency, acceptance, risk_note)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)`,
        [before.id, i, r.module, r.task, r.role_code, r.hours_opt_c ?? null, r.hours_likely_c ?? null, r.hours_pess_c ?? null, r.hours_c, r.quantity, cost, billing, expense, r.dependency, r.acceptance, r.risk_note]);
    }
    await audit(t, actor, 'estimate.saved', 'estimate', before.id, { version: before.revision, after: { lines: rows.length, intent: field(input, 'intent') || 'save' } });
    return { id: before.id };
  });
}

/** Explicitly re-snapshot every line from the current approved/draft rate card and the active cost version. */
export async function refreshRates(actor, id) {
  assertCan(actor, 'estimates.edit');
  const card = await currentRateCard(actor.orgId);
  return tx(async t => {
    const { e } = await loadEstimate(t.query, actor, id);
    if (e.status !== 'draft') throw policy('Snapshot tarif hanya dapat diperbarui saat draft.');
    const cost = await activeCostVersion(t, actor.orgId);
    const rates = card ? await rateMap(t, card.id) : {};
    await t.query('UPDATE estimates SET rate_card_id = $2, cost_version_id = $3, updated_at = now(), lock_version = lock_version + 1 WHERE id = $1', [e.id, card?.id ?? null, cost.id]);
    const lines = await t.query('SELECT id, role_code FROM estimate_lines WHERE estimate_id = $1', [e.id]);
    for (const l of lines) await t.query('UPDATE estimate_lines SET billing_rate = $2, cost_rate = $3 WHERE id = $1', [l.id, rates[l.role_code] ?? null, cost.rates[l.role_code] ?? null]);
    await audit(t, actor, 'estimate.rates_refreshed', 'estimate', e.id, { version: e.revision, after: { rate_card_version: card?.version ?? null, cost_version: cost.version ?? null } });
  });
}

async function setStatus(actor, id, from, to, action, extraSql = '', extraParams = []) {
  return tx(async t => {
    const { e, lines } = await loadEstimate(t.query, actor, id);
    if (!from.includes(e.status)) throw policy(`Estimate berstatus ${e.status}; tindakan ini tidak tersedia.`);
    if (to === 'approved') {
      const s = computeFor(e, lines);
      if (!lines.length) throw policy('Estimate belum memiliki baris WBS.');
      if (!s.costKnown && !e.cost_exception_note) throw policy('Biaya internal belum lengkap (margin unknown). Isi cost rate atau catat exception owner sebelum approval.', { missingCostRoles: s.missingCostRoles });
      if (s.pricing?.marginKnown && s.pricing.marginBp !== null && s.pricing.marginBp < e.minimum_margin_bp && !e.cost_exception_note)
        throw policy('Margin di bawah batas minimum. Reprice, kurangi diskon, atau catat keputusan owner sebagai exception.');
      await t.query('UPDATE estimates SET snapshot = $2 WHERE id = $1', [e.id, JSON.stringify({ summary: s, approvedAt: new Date().toISOString() })]);
      // Approving a revision supersedes earlier revisions of the same estimate number.
      await t.query(`UPDATE estimates SET status = 'superseded', updated_at = now(), lock_version = lock_version + 1 WHERE org_id = $1 AND number = $2 AND revision < $3 AND status IN ('approved','review','draft')`, [actor.orgId, e.number, e.revision]);
    }
    await t.query(`UPDATE estimates SET status = $2, updated_at = now(), lock_version = lock_version + 1 ${extraSql} WHERE id = $1`, [e.id, to, ...extraParams]);
    await audit(t, actor, action, 'estimate', e.id, { version: e.revision, before: { status: e.status }, after: { status: to } });
    return e;
  });
}
export async function submitEstimate(actor, id) { assertCan(actor, 'estimates.edit'); return setStatus(actor, id, ['draft'], 'review', 'estimate.submitted'); }
export async function returnEstimate(actor, id) { assertCan(actor, 'estimates.approve', 'Hanya owner yang mengembalikan estimate.'); return setStatus(actor, id, ['review'], 'draft', 'estimate.returned'); }
export async function approveEstimate(actor, id) {
  assertCan(actor, 'estimates.approve', 'Hanya owner yang menyetujui estimate.');
  return setStatus(actor, id, ['review'], 'approved', 'estimate.approved', ', approved_by = $3, approved_at = now()', [actor.userId]);
}

export async function recordCostException(actor, id, input) {
  assertCan(actor, 'estimates.approve', 'Hanya owner yang dapat mencatat exception biaya/margin.');
  const note = text(input, 'cost_exception_note', { required: true, min: 10, max: 1000, label: 'Alasan exception' });
  return tx(async t => {
    const { e } = await loadEstimate(t.query, actor, id);
    if (!['draft', 'review'].includes(e.status)) throw policy('Exception hanya untuk estimate yang belum disetujui.');
    await t.query('UPDATE estimates SET cost_exception_note = $2, cost_exception_by = $3, updated_at = now(), lock_version = lock_version + 1 WHERE id = $1', [e.id, note, actor.userId]);
    await audit(t, actor, 'estimate.cost_exception', 'estimate', e.id, { version: e.revision, after: { note } });
  });
}

export async function cloneRevision(actor, id) {
  assertCan(actor, 'estimates.edit');
  return tx(async t => {
    const { e } = await loadEstimate(t.query, actor, id);
    const [open] = await t.query(`SELECT id FROM estimates WHERE org_id = $1 AND number = $2 AND status IN ('draft','review')`, [actor.orgId, e.number]);
    if (open) return open;
    const [{ rev }] = await t.query('SELECT max(revision) + 1 AS rev FROM estimates WHERE org_id = $1 AND number = $2', [actor.orgId, e.number]);
    const [row] = await t.query(
      `INSERT INTO estimates (org_id, number, revision, parent_id, client_id, project_name, scope_summary, status, assumptions, exclusions, estimator_id, rate_card_id, cost_version_id,
         vendor_cost, infra_cost, other_direct_cost, chargeable_expenses, overhead_mode, overhead_bp, overhead_amount, overhead_base, contingency_bp, target_margin_bp, minimum_margin_bp,
         list_price, discount_bp, created_by, updated_by)
       SELECT org_id, number, $2, id, client_id, project_name, scope_summary, 'draft', assumptions, exclusions, $3, rate_card_id, cost_version_id,
         vendor_cost, infra_cost, other_direct_cost, chargeable_expenses, overhead_mode, overhead_bp, overhead_amount, overhead_base, contingency_bp, target_margin_bp, minimum_margin_bp,
         list_price, discount_bp, $3, $3 FROM estimates WHERE id = $1 RETURNING id`, [e.id, rev, actor.userId]);
    await t.query(`INSERT INTO estimate_lines (estimate_id, sort_order, module, task, role_code, hours_opt_c, hours_likely_c, hours_pess_c, hours_c, quantity, cost_rate, billing_rate, direct_expense, dependency, acceptance, risk_note)
                   SELECT $2, sort_order, module, task, role_code, hours_opt_c, hours_likely_c, hours_pess_c, hours_c, quantity, cost_rate, billing_rate, direct_expense, dependency, acceptance, risk_note
                     FROM estimate_lines WHERE estimate_id = $1`, [e.id, row.id]);
    await audit(t, actor, 'estimate.revision_created', 'estimate', row.id, { version: rev, after: { from_revision: e.revision } });
    return row;
  });
}

/** Internal-only CSV export (never client-facing). */
export async function exportEstimateCsv(actor, id) {
  assertCan(actor, 'estimates.read');
  const { estimate, lines, summary } = await getEstimate(actor, id);
  const costs = can(actor, 'costs.read'), money = can(actor, 'estimates.money');
  const esc = v => { const s = v === undefined || v === null ? '' : String(v); return /[",\n;]/.test(s) || /^[=+\-@]/.test(s) ? '"' + s.replace(/^([=+\-@])/, "'$1").replace(/"/g, '""') + '"' : s; };
  const head = ['module', 'task', 'role', 'hours', 'qty', ...(money ? ['billing_rate'] : []), ...(costs ? ['cost_rate', 'direct_expense'] : []), 'dependency', 'acceptance', 'risk'];
  const body = lines.map(l => [l.module, l.task, l.role_code, l.hours_c / 100, l.quantity, ...(money ? [l.billing_rate] : []), ...(costs ? [l.cost_rate, l.direct_expense] : []), l.dependency, l.acceptance, l.risk_note]);
  const foot = [['INTERNAL — bukan dokumen untuk client'], ['estimate', `${estimate.number} rev.${estimate.revision}`], ['total_hours', summary.hoursC / 100],
    ...(money ? [['billing_baseline', summary.billingBaseline], ['suggested_price', summary.suggestedPrice]] : []),
    ...(costs ? [['total_cost', summary.totalCost ?? 'unknown'], ['margin_bp', summary.pricing?.marginBp ?? 'unknown']] : [])];
  await query(`INSERT INTO document_exports (org_id, entity_type, entity_id, entity_version, audience, exported_by) VALUES ($1,'estimate',$2,$3,'internal',$4)`, [actor.orgId, estimate.id, estimate.revision, actor.userId]);
  return { filename: `${estimate.number}-rev${estimate.revision}-internal.csv`, body: [head, ...body, [], ...foot].map(r => r.map(esc).join(',')).join('\n') };
}

export async function estimateOptions(actor) {
  assertCan(actor, 'estimates.read');
  return query(`SELECT e.id, e.number, e.revision, e.project_name, e.status, e.client_id FROM estimates e WHERE e.org_id = $1 AND e.status IN ('approved','review','draft') ORDER BY e.number DESC, e.revision DESC`, [actor.orgId]);
}
