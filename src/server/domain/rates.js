import { query, one, tx } from '../db.js';
import { assertCan } from '../rbac.js';
import { audit } from '../audit.js';
import { notFound, policy } from '../errors.js';
import { text, rupiah, hoursC, date, uuid, lockVersion, assertUpdated } from '../util.js';

export async function roleCatalog(orgId) {
  return query('SELECT code, name FROM roles_catalog WHERE org_id = $1 ORDER BY sort_order, code', [orgId]);
}

// ---------- billing rate cards ----------

export async function listRateCards(actor) {
  assertCan(actor, 'rates.read');
  return query(
    `SELECT r.id, r.version, r.name, r.status, r.effective_from, r.effective_to, r.approved_at, u.name AS approved_by_name, r.updated_at,
            (SELECT count(*)::int FROM rate_lines l WHERE l.rate_card_id = r.id) AS line_count
       FROM rate_cards r LEFT JOIN users u ON u.id = r.approved_by WHERE r.org_id = $1 ORDER BY r.version DESC`, [actor.orgId]);
}

export async function getRateCard(actor, id) {
  assertCan(actor, 'rates.read');
  const card = await one(
    `SELECT r.*, u.name AS approved_by_name FROM rate_cards r LEFT JOIN users u ON u.id = r.approved_by WHERE r.id = $1 AND r.org_id = $2`, [uuid(id), actor.orgId]);
  if (!card) throw notFound();
  const lines = await query(
    `SELECT c.code AS role_code, c.name AS role_name, l.id, l.unit, l.amount, l.minimum_qty_c, l.currency
       FROM roles_catalog c LEFT JOIN rate_lines l ON l.role_code = c.code AND l.rate_card_id = $1
      WHERE c.org_id = $2 ORDER BY c.sort_order`, [card.id, actor.orgId]);
  return { card, lines };
}

export async function saveRateCardDraft(actor, id, input) {
  assertCan(actor, 'rates.draft');
  const lock = lockVersion(input);
  const name = text(input, 'name', { required: true, max: 120, label: 'Nama' });
  const notes = text(input, 'notes', { max: 2000, label: 'Catatan' });
  const effectiveFrom = date(input, 'effective_from', { label: 'Berlaku mulai' });
  const effectiveTo = date(input, 'effective_to', { label: 'Berlaku sampai' });
  const roles = await roleCatalog(actor.orgId);
  const lineValues = roles.map(r => ({
    role: r.code,
    amount: rupiah(input, 'amount_' + r.code, { allowEmpty: true, label: 'Tarif ' + r.name }),
    minimum: hoursC(input, 'min_' + r.code, { allowEmpty: true, label: 'Minimum ' + r.name }) ?? 100,
  }));
  return tx(async t => {
    const [before] = await t.query('SELECT * FROM rate_cards WHERE id = $1 AND org_id = $2', [uuid(id), actor.orgId]);
    if (!before) throw notFound();
    if (before.status !== 'draft') throw policy('Rate card yang sudah disetujui tidak diubah. Duplikasi menjadi versi baru.');
    const row = assertUpdated(await t.query(
      `UPDATE rate_cards SET name=$3, notes=$4, effective_from=$5, effective_to=$6, updated_by=$7, updated_at=now(), lock_version=lock_version+1
        WHERE id=$1 AND lock_version=$2 AND status='draft' RETURNING *`, [before.id, lock, name, notes, effectiveFrom, effectiveTo, actor.userId]));
    const beforeLines = await t.query('SELECT role_code, amount, minimum_qty_c FROM rate_lines WHERE rate_card_id = $1', [before.id]);
    await t.query('DELETE FROM rate_lines WHERE rate_card_id = $1', [before.id]);
    for (const [i, l] of lineValues.entries()) {
      if (l.amount === null) continue;
      await t.query('INSERT INTO rate_lines (rate_card_id, role_code, amount, minimum_qty_c, sort_order) VALUES ($1,$2,$3,$4,$5)', [before.id, l.role, l.amount, l.minimum, i]);
    }
    await audit(t, actor, 'rate_card.draft_saved', 'rate_card', before.id, { version: before.version, before: { ...before, lines: beforeLines }, after: { ...row, lines: lineValues } });
    return row;
  });
}

export async function duplicateRateCard(actor, id) {
  assertCan(actor, 'rates.draft');
  return tx(async t => {
    const [src] = await t.query('SELECT * FROM rate_cards WHERE id = $1 AND org_id = $2', [uuid(id), actor.orgId]);
    if (!src) throw notFound();
    const [{ v }] = await t.query('SELECT coalesce(max(version),0) + 1 AS v FROM rate_cards WHERE org_id = $1', [actor.orgId]);
    const [card] = await t.query(
      `INSERT INTO rate_cards (org_id, version, name, status, notes, source_id, created_by, updated_by) VALUES ($1,$2,$3,'draft',$4,$5,$6,$6) RETURNING id, version`,
      [actor.orgId, v, src.name.replace(/ \(v\d+\)$/, '') + ` (v${v})`, src.notes, src.id, actor.userId]);
    await t.query(`INSERT INTO rate_lines (rate_card_id, role_code, unit, currency, amount, minimum_qty_c, sort_order)
                   SELECT $2, role_code, unit, currency, amount, minimum_qty_c, sort_order FROM rate_lines WHERE rate_card_id = $1`, [src.id, card.id]);
    await audit(t, actor, 'rate_card.duplicated', 'rate_card', card.id, { version: card.version, after: { source_version: src.version } });
    return card;
  });
}

export async function approveRateCard(actor, id) {
  assertCan(actor, 'rates.approve', 'Hanya owner yang dapat menyetujui rate card.');
  return tx(async t => {
    const [card] = await t.query('SELECT * FROM rate_cards WHERE id = $1 AND org_id = $2 FOR UPDATE', [uuid(id), actor.orgId]);
    if (!card) throw notFound();
    if (card.status !== 'draft') throw policy('Hanya draft yang dapat disetujui.');
    if (!card.effective_from) throw policy('Isi tanggal berlaku mulai sebelum menyetujui.');
    const [{ n }] = await t.query('SELECT count(*)::int AS n FROM rate_lines WHERE rate_card_id = $1', [card.id]);
    if (!n) throw policy('Rate card belum memiliki tarif.');
    // Older approved cards are retired, never overwritten; their rates remain for history.
    await t.query(`UPDATE rate_cards SET status = 'retired', effective_to = coalesce(effective_to, $2::date - 1), updated_at = now(), lock_version = lock_version + 1
                    WHERE org_id = $1 AND status = 'approved'`, [actor.orgId, card.effective_from]);
    await t.query(`UPDATE rate_cards SET status = 'approved', approved_by = $2, approved_at = now(), updated_at = now(), lock_version = lock_version + 1 WHERE id = $1`, [card.id, actor.userId]);
    await audit(t, actor, 'rate_card.approved', 'rate_card', card.id, { version: card.version, before: { status: 'draft' }, after: { status: 'approved', effective_from: card.effective_from } });
  });
}

/** Rate card used for new estimates: the approved one, else the newest draft (flagged as unapproved). */
export async function currentRateCard(orgId) {
  return one(`SELECT id, version, name, status FROM rate_cards WHERE org_id = $1 AND status IN ('approved','draft')
               ORDER BY (status = 'approved') DESC, version DESC LIMIT 1`, [orgId]);
}
export async function rateMap(t, rateCardId) {
  const rows = await t.query('SELECT role_code, amount FROM rate_lines WHERE rate_card_id = $1', [rateCardId]);
  return Object.fromEntries(rows.map(r => [r.role_code, r.amount]));
}

// ---------- internal cost rates (owner/finance only) ----------

export async function listCostVersions(actor) {
  assertCan(actor, 'costs.read', 'Biaya internal hanya untuk owner/finance.');
  return query(
    `SELECT c.id, c.version, c.status, c.effective_from, c.approved_at, u.name AS approved_by_name, c.updated_at,
            (SELECT count(*)::int FROM cost_rate_lines l WHERE l.version_id = c.id) AS line_count
       FROM cost_rate_versions c LEFT JOIN users u ON u.id = c.approved_by WHERE c.org_id = $1 ORDER BY c.version DESC`, [actor.orgId]);
}

export async function getCostVersion(actor, id) {
  assertCan(actor, 'costs.read', 'Biaya internal hanya untuk owner/finance.');
  const version = await one('SELECT * FROM cost_rate_versions WHERE id = $1 AND org_id = $2', [uuid(id), actor.orgId]);
  if (!version) throw notFound();
  const lines = await query(
    `SELECT c.code AS role_code, c.name AS role_name, l.amount, l.basis_note FROM roles_catalog c
       LEFT JOIN cost_rate_lines l ON l.role_code = c.code AND l.version_id = $1 WHERE c.org_id = $2 ORDER BY c.sort_order`, [version.id, actor.orgId]);
  return { version, lines };
}

export async function createCostVersion(actor) {
  assertCan(actor, 'costs.edit');
  return tx(async t => {
    const [open] = await t.query(`SELECT id FROM cost_rate_versions WHERE org_id = $1 AND status = 'draft' ORDER BY version DESC LIMIT 1`, [actor.orgId]);
    if (open) return open;
    const [{ v }] = await t.query('SELECT coalesce(max(version),0) + 1 AS v FROM cost_rate_versions WHERE org_id = $1', [actor.orgId]);
    const [row] = await t.query(`INSERT INTO cost_rate_versions (org_id, version, status, created_by, updated_by) VALUES ($1,$2,'draft',$3,$3) RETURNING id, version`, [actor.orgId, v, actor.userId]);
    await t.query(`INSERT INTO cost_rate_lines (version_id, role_code, amount, basis_note)
                   SELECT $2, l.role_code, l.amount, l.basis_note FROM cost_rate_lines l JOIN cost_rate_versions c ON c.id = l.version_id
                    WHERE c.org_id = $1 AND c.status = 'active'`, [actor.orgId, row.id]);
    await audit(t, actor, 'cost_rates.version_created', 'cost_rate_version', row.id, { version: row.version });
    return row;
  });
}

export async function saveCostDraft(actor, id, input) {
  assertCan(actor, 'costs.edit');
  const lock = lockVersion(input);
  const notes = text(input, 'notes', { max: 2000, label: 'Catatan' });
  const effectiveFrom = date(input, 'effective_from', { label: 'Berlaku mulai' });
  const roles = await roleCatalog(actor.orgId);
  const values = roles.map(r => ({
    role: r.code,
    amount: rupiah(input, 'cost_' + r.code, { allowEmpty: true, label: 'Biaya ' + r.name }),
    note: text(input, 'basis_' + r.code, { max: 300, label: 'Dasar ' + r.name }),
  }));
  return tx(async t => {
    const [before] = await t.query('SELECT * FROM cost_rate_versions WHERE id = $1 AND org_id = $2', [uuid(id), actor.orgId]);
    if (!before) throw notFound();
    if (before.status !== 'draft') throw policy('Versi biaya aktif/retired tidak diubah. Buat versi baru.');
    assertUpdated(await t.query(
      `UPDATE cost_rate_versions SET notes=$3, effective_from=$4, updated_by=$5, updated_at=now(), lock_version=lock_version+1 WHERE id=$1 AND lock_version=$2 RETURNING id`,
      [before.id, lock, notes, effectiveFrom, actor.userId]));
    await t.query('DELETE FROM cost_rate_lines WHERE version_id = $1', [before.id]);
    for (const v of values) if (v.amount !== null) await t.query('INSERT INTO cost_rate_lines (version_id, role_code, amount, basis_note) VALUES ($1,$2,$3,$4)', [before.id, v.role, v.amount, v.note || null]);
    // Amounts are confidential: the audit trail records which roles changed, not the amounts.
    await audit(t, actor, 'cost_rates.draft_saved', 'cost_rate_version', before.id, { version: before.version, after: { roles_with_cost: values.filter(v => v.amount !== null).map(v => v.role) } });
  });
}

export async function activateCostVersion(actor, id) {
  assertCan(actor, 'costs.approve', 'Hanya owner yang dapat mengaktifkan biaya internal.');
  return tx(async t => {
    const [v] = await t.query('SELECT * FROM cost_rate_versions WHERE id = $1 AND org_id = $2 FOR UPDATE', [uuid(id), actor.orgId]);
    if (!v) throw notFound();
    if (v.status !== 'draft') throw policy('Hanya draft yang dapat diaktifkan.');
    const [{ n }] = await t.query('SELECT count(*)::int AS n FROM cost_rate_lines WHERE version_id = $1', [v.id]);
    if (!n) throw policy('Isi minimal satu biaya aktual sebelum mengaktifkan.');
    await t.query(`UPDATE cost_rate_versions SET status = 'retired', updated_at = now(), lock_version = lock_version + 1 WHERE org_id = $1 AND status = 'active'`, [actor.orgId]);
    await t.query(`UPDATE cost_rate_versions SET status = 'active', approved_by = $2, approved_at = now(), effective_from = coalesce(effective_from, current_date), updated_at = now(), lock_version = lock_version + 1 WHERE id = $1`, [v.id, actor.userId]);
    await audit(t, actor, 'cost_rates.activated', 'cost_rate_version', v.id, { version: v.version });
  });
}

export async function activeCostVersion(t, orgId) {
  const [v] = await t.query(`SELECT id, version FROM cost_rate_versions WHERE org_id = $1 AND status = 'active'`, [orgId]);
  if (!v) return { id: null, rates: {} };
  const rows = await t.query('SELECT role_code, amount FROM cost_rate_lines WHERE version_id = $1', [v.id]);
  return { id: v.id, version: v.version, rates: Object.fromEntries(rows.map(r => [r.role_code, r.amount])) };
}

