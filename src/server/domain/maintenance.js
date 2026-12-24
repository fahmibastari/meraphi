import { query, one, tx } from '../db.js';
import { assertCan, can } from '../rbac.js';
import { audit } from '../audit.js';
import { invalid, notFound, policy } from '../errors.js';
import { text, date, field, uuid, optionalUuid, rupiah, hoursC, int, bool, lockVersion, assertUpdated, todayJakarta, addDays } from '../util.js';
import { orgId as defaultOrgId } from '../auth.js';

export const SEVERITIES = ['P1', 'P2', 'P3', 'P4'];

export async function listPlans(actor) {
  assertCan(actor, 'maintenance.read');
  const rows = await query('SELECT * FROM maintenance_plans WHERE org_id = $1 ORDER BY sort_order, code', [actor.orgId]);
  return rows;
}

export async function getPlan(actor, id) {
  assertCan(actor, 'maintenance.read');
  const row = await one('SELECT * FROM maintenance_plans WHERE id = $1 AND org_id = $2', [uuid(id), actor.orgId]);
  if (!row) throw notFound();
  return row;
}

export async function savePlan(actor, id, input) {
  assertCan(actor, 'maintenance.edit');
  const lock = lockVersion(input);
  const targets = Object.fromEntries(SEVERITIES.map(s => [s, text(input, 'target_' + s, { max: 60, label: 'Target ' + s })]));
  const v = {
    name: text(input, 'name', { required: true, max: 80, label: 'Nama' }),
    monthly_price: rupiah(input, 'monthly_price', { allowEmpty: true, label: 'Harga bulanan' }),
    price_is_minimum: bool(input, 'price_is_minimum'),
    scope: text(input, 'scope', { max: 3000, label: 'Scope' }),
    scope_en: text(input, 'scope_en', { max: 3000, label: 'Scope (EN)' }) || null,
    exclusions_en: text(input, 'exclusions_en', { max: 3000, label: 'Exclusions (EN)' }) || null,
    included_hours_c: hoursC(input, 'included_hours', { allowEmpty: true, label: 'Jam termasuk' }) ?? 0,
    overage_rate: rupiah(input, 'overage_rate', { allowEmpty: true, label: 'Tarif overage' }),
    service_hours: text(input, 'service_hours', { max: 200, label: 'Jam layanan' }),
    backup_frequency: text(input, 'backup_frequency', { max: 200, label: 'Frekuensi backup' }),
    rpo_rto: text(input, 'rpo_rto', { max: 200, label: 'RPO/RTO' }),
    exclusions: text(input, 'exclusions', { max: 3000, label: 'Exclusions' }),
    public_visibility: bool(input, 'public_visibility'),
  };
  return tx(async t => {
    const [before] = await t.query('SELECT * FROM maintenance_plans WHERE id = $1 AND org_id = $2', [uuid(id), actor.orgId]);
    if (!before) throw notFound();
    if (before.status !== 'draft') throw policy('Paket yang sudah terbit tidak diubah langsung. Kembalikan ke draft (owner) terlebih dahulu.');
    const row = assertUpdated(await t.query(
      `UPDATE maintenance_plans SET name=$3, monthly_price=$4, price_is_minimum=$5, scope=$6, included_hours_c=$7, overage_rate=$8, service_hours=$9, response_targets=$10,
              backup_frequency=$11, rpo_rto=$12, exclusions=$13, public_visibility=$14, updated_by=$15, scope_en=$16, exclusions_en=$17, updated_at=now(), lock_version=lock_version+1
        WHERE id=$1 AND lock_version=$2 RETURNING *`,
      [before.id, lock, v.name, v.monthly_price, v.price_is_minimum, v.scope, v.included_hours_c, v.overage_rate, v.service_hours, JSON.stringify(targets),
        v.backup_frequency, v.rpo_rto, v.exclusions, v.public_visibility, actor.userId, v.scope_en, v.exclusions_en]));
    await audit(t, actor, 'maintenance_plan.saved', 'maintenance_plan', row.id, { before, after: row });
    return row;
  });
}

export async function setPlanStatus(actor, id, status) {
  assertCan(actor, 'pricing.publish', 'Hanya owner yang menerbitkan paket maintenance (setelah kapasitas disetujui).');
  if (!['draft', 'published', 'retired'].includes(status)) throw invalid('Status tidak valid.');
  return tx(async t => {
    const [p] = await t.query('SELECT * FROM maintenance_plans WHERE id = $1 AND org_id = $2 FOR UPDATE', [uuid(id), actor.orgId]);
    if (!p) throw notFound();
    if (status === 'published' && (p.monthly_price === null || !p.scope)) throw policy('Isi harga dan scope sebelum menerbitkan.');
    await t.query('UPDATE maintenance_plans SET status = $2, updated_by = $3, updated_at = now(), lock_version = lock_version + 1 WHERE id = $1', [p.id, status, actor.userId]);
    await audit(t, actor, 'maintenance_plan.' + status, 'maintenance_plan', p.id, { before: { status: p.status }, after: { status } });
  });
}

export async function listContracts(actor) {
  assertCan(actor, 'maintenance.read');
  const rows = await query(
    `SELECT k.*, c.name AS client_name, p.name AS plan_name, q.number AS quotation_number,
            coalesce((SELECT sum(u.hours_c) FROM support_usage u WHERE u.contract_id = k.id AND date_trunc('month', u.work_date) = date_trunc('month', current_date)),0)::int AS hours_this_month
       FROM maintenance_contracts k JOIN clients c ON c.id = k.client_id JOIN maintenance_plans p ON p.id = k.plan_id LEFT JOIN quotations q ON q.id = k.quotation_id
      WHERE k.org_id = $1 ORDER BY (k.status = 'active') DESC, coalesce(k.renewal_date, k.end_date)`, [actor.orgId]);
  if (!can(actor, 'dashboard.money')) for (const r of rows) { r.monthly_fee = undefined; r.overage_rate = undefined; }
  if (!can(actor, 'costs.read')) for (const r of rows) r.bonus_internal_cost = undefined;
  return rows;
}

export async function getContract(actor, id) {
  assertCan(actor, 'maintenance.read');
  const [k] = (await listContracts(actor)).filter(r => r.id === uuid(id));
  if (!k) throw notFound();
  const usage = await query('SELECT u.*, us.name AS created_by_name FROM support_usage u LEFT JOIN users us ON us.id = u.created_by WHERE u.contract_id = $1 ORDER BY u.work_date DESC, u.created_at DESC LIMIT 200', [k.id]);
  const monthly = await query(
    `SELECT to_char(date_trunc('month', work_date), 'YYYY-MM') AS month, sum(hours_c)::int AS hours_c, count(*)::int AS entries
       FROM support_usage WHERE contract_id = $1 GROUP BY 1 ORDER BY 1 DESC LIMIT 12`, [k.id]);
  return { contract: k, usage, monthly };
}

export async function createContract(actor, input) {
  assertCan(actor, 'maintenance.edit');
  const clientId = uuid(field(input, 'client_id'), 'Client');
  const planId = uuid(field(input, 'plan_id'), 'Paket');
  const quotationId = optionalUuid(field(input, 'quotation_id'));
  const start = date(input, 'start_date', { required: true, label: 'Mulai' });
  const months = int(input, 'months', { min: 1, max: 60, label: 'Durasi (bulan)' });
  const isBonus = bool(input, 'is_bonus');
  const end = addDays(addMonths(start, months), -1);
  const bonus = isBonus ? {
    cap: hoursC(input, 'bonus_cap_hours', { label: 'Batas jam bonus' }),
    exclusions: text(input, 'bonus_exclusions', { required: true, max: 1000, label: 'Exclusions bonus' }),
    cost: rupiah(input, 'bonus_internal_cost', { label: 'Biaya internal bonus' }),
  } : null;
  const notes = text(input, 'notes', { max: 2000, label: 'Catatan' });
  return tx(async t => {
    const [c] = await t.query('SELECT id FROM clients WHERE id = $1 AND org_id = $2', [clientId, actor.orgId]);
    const [p] = await t.query('SELECT * FROM maintenance_plans WHERE id = $1 AND org_id = $2', [planId, actor.orgId]);
    if (!c || !p) throw notFound('Client atau paket tidak ditemukan.');
    if (p.status === 'retired') throw policy('Paket sudah ditarik.');
    if (!isBonus && p.monthly_price === null) throw policy('Paket belum memiliki harga.');
    if (quotationId) {
      const [q] = await t.query('SELECT 1 FROM quotations WHERE id = $1 AND org_id = $2 AND client_id = $3', [quotationId, actor.orgId, c.id]);
      if (!q) throw invalid('Quotation bukan milik client ini.');
    }
    const [row] = await t.query(
      `INSERT INTO maintenance_contracts (org_id, client_id, plan_id, quotation_id, status, start_date, end_date, renewal_date, monthly_fee, included_hours_c, overage_rate,
         is_bonus, bonus_cap_hours_c, bonus_exclusions, bonus_internal_cost, notes, created_by, updated_by)
       VALUES ($1,$2,$3,$4,'active',$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$16) RETURNING id`,
      [actor.orgId, c.id, p.id, quotationId, start, end, isBonus ? null : addDays(end, 1), isBonus ? 0 : p.monthly_price, isBonus ? Math.min(bonus.cap, p.included_hours_c || bonus.cap) : p.included_hours_c, p.overage_rate,
        isBonus, bonus?.cap ?? null, bonus?.exclusions ?? null, bonus?.cost ?? null, notes, actor.userId]);
    await audit(t, actor, 'maintenance_contract.created', 'maintenance_contract', row.id, { after: { client_id: c.id, plan: p.code, start, end, is_bonus: isBonus } });
    return row;
  });
}

function addMonths(iso, months) {
  const d = new Date(iso + 'T00:00:00Z');
  const day = d.getUTCDate();
  d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + months);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, last));
  return d.toISOString().slice(0, 10);
}

export async function setContractStatus(actor, id, status) {
  assertCan(actor, 'maintenance.edit');
  if (!['ended', 'cancelled'].includes(status)) throw invalid('Status tidak valid.');
  return tx(async t => {
    const rows = await t.query(`UPDATE maintenance_contracts SET status = $3, updated_by = $4, updated_at = now(), lock_version = lock_version + 1 WHERE id = $1 AND org_id = $2 AND status = 'active' RETURNING id`, [uuid(id), actor.orgId, status, actor.userId]);
    if (!rows.length) throw policy('Kontrak tidak aktif.');
    await audit(t, actor, 'maintenance_contract.' + status, 'maintenance_contract', id);
  });
}

export async function logUsage(actor, contractId, input) {
  assertCan(actor, 'maintenance.edit');
  const v = {
    work_date: date(input, 'work_date', { required: true, label: 'Tanggal' }),
    hours_c: hoursC(input, 'hours', { label: 'Jam' }),
    severity: field(input, 'severity') || null,
    ticket_ref: text(input, 'ticket_ref', { max: 80, label: 'Tiket' }),
    description: text(input, 'description', { required: true, max: 1000, label: 'Deskripsi' }),
  };
  if (v.hours_c <= 0) throw invalid('Jam harus lebih dari 0.');
  if (v.severity && !SEVERITIES.includes(v.severity)) throw invalid('Severity tidak valid.');
  return tx(async t => {
    const [k] = await t.query(`SELECT id FROM maintenance_contracts WHERE id = $1 AND org_id = $2 AND status = 'active'`, [uuid(contractId), actor.orgId]);
    if (!k) throw notFound('Kontrak aktif tidak ditemukan.');
    await t.query('INSERT INTO support_usage (contract_id, work_date, hours_c, severity, ticket_ref, description, created_by) VALUES ($1,$2,$3,$4,$5,$6,$7)',
      [k.id, v.work_date, v.hours_c, v.severity, v.ticket_ref, v.description, actor.userId]);
    await audit(t, actor, 'maintenance.usage_logged', 'maintenance_contract', k.id, { after: v });
  });
}

/** Public plans: published + visible only, allowlisted fields. */
export async function publicPlans({ orgId, locale = 'id' } = {}) {
  const org = orgId ?? await defaultOrgId();
  const rows = await query(`SELECT code, name, monthly_price, price_is_minimum, scope, scope_en, included_hours_c, exclusions, exclusions_en FROM maintenance_plans WHERE org_id = $1 AND status = 'published' AND public_visibility ORDER BY sort_order`, [org]);
  // English falls back to the Indonesian text only when no English text has been written.
  const en = locale === 'en';
  return rows.map(r => ({ code: r.code, name: r.name, monthlyPrice: r.monthly_price, priceIsMinimum: r.price_is_minimum, scope: (en && r.scope_en) || r.scope,
    includedHours: r.included_hours_c / 100, exclusions: (en && r.exclusions_en) || r.exclusions }));
}

export async function upcomingRenewals(actor, days = 45) {
  assertCan(actor, 'maintenance.read');
  const today = todayJakarta();
  return query(
    `SELECT k.id, k.renewal_date, k.end_date, k.is_bonus, c.name AS client_name, p.name AS plan_name FROM maintenance_contracts k JOIN clients c ON c.id = k.client_id JOIN maintenance_plans p ON p.id = k.plan_id
      WHERE k.org_id = $1 AND k.status = 'active' AND coalesce(k.renewal_date, k.end_date) BETWEEN $2::date AND $2::date + $3::int ORDER BY coalesce(k.renewal_date, k.end_date)`, [actor.orgId, today, days]);
}
