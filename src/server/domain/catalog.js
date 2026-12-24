import { query, one, tx } from '../db.js';
import { assertCan } from '../rbac.js';
import { audit } from '../audit.js';
import { invalid, notFound, policy } from '../errors.js';
import { text, lines, oneOf, rupiah, int, bool, uuid, lockVersion, assertUpdated } from '../util.js';
import { orgId as defaultOrgId } from '../auth.js';

export const CATEGORIES = ['website', 'application', 'integration', 'design', 'support'];
export const UNITS = ['project', 'hour', 'month'];

const VERSION_COLS = `v.id, v.service_id, v.version, v.status, v.name_en, v.name_id, v.description_en, v.description_id, v.deliverables_en, v.deliverables_id,
  v.exclusions_en, v.exclusions_id, v.unit, v.starting_price, v.currency, v.public_visibility, v.effective_at, v.submitted_at, v.published_at,
  v.created_at, v.updated_at, v.lock_version`;

export async function listServices(actor) {
  assertCan(actor, 'services.read');
  return query(
    `SELECT s.id, s.code, s.slug, s.category, s.sort_order, s.archived_at,
            pub.version AS published_version, pub.starting_price AS published_price, pub.name_id AS published_name, pub.unit AS published_unit,
            open.id AS open_id, open.version AS open_version, open.status AS open_status, open.starting_price AS open_price, open.name_id AS open_name, open.unit AS open_unit
       FROM services s
       LEFT JOIN service_versions pub ON pub.service_id = s.id AND pub.status = 'published'
       LEFT JOIN service_versions open ON open.service_id = s.id AND open.status IN ('draft','review')
      WHERE s.org_id = $1 ORDER BY s.archived_at NULLS FIRST, s.sort_order, s.code`, [actor.orgId]);
}

export async function getService(actor, id) {
  assertCan(actor, 'services.read');
  const service = await one('SELECT * FROM services WHERE id = $1 AND org_id = $2', [uuid(id), actor.orgId]);
  if (!service) throw notFound();
  const versions = await query(`SELECT ${VERSION_COLS}, pu.name AS published_by_name, su.name AS submitted_by_name
      FROM service_versions v LEFT JOIN users pu ON pu.id = v.published_by LEFT JOIN users su ON su.id = v.submitted_by
     WHERE v.service_id = $1 ORDER BY v.version DESC`, [service.id]);
  return { service, versions };
}

function versionInput(input) {
  const price = rupiah(input, 'starting_price', { allowEmpty: true, label: 'Harga mulai' });
  return {
    name_en: text(input, 'name_en', { required: true, max: 120, label: 'Nama (EN)' }),
    name_id: text(input, 'name_id', { required: true, max: 120, label: 'Nama (ID)' }),
    description_en: text(input, 'description_en', { max: 600, label: 'Deskripsi (EN)' }),
    description_id: text(input, 'description_id', { max: 600, label: 'Deskripsi (ID)' }),
    deliverables_en: lines(input, 'deliverables_en', { label: 'Deliverables (EN)' }),
    deliverables_id: lines(input, 'deliverables_id', { label: 'Deliverables (ID)' }),
    exclusions_en: lines(input, 'exclusions_en', { label: 'Exclusions (EN)' }),
    exclusions_id: lines(input, 'exclusions_id', { label: 'Exclusions (ID)' }),
    unit: oneOf(input, 'unit', UNITS, { label: 'Unit' }),
    starting_price: price,
    public_visibility: bool(input, 'public_visibility'),
  };
}

export async function createService(actor, input) {
  assertCan(actor, 'services.draft');
  const code = text(input, 'code', { required: true, max: 60, label: 'Kode' }).toLowerCase();
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(code)) throw invalid('Kode hanya huruf kecil, angka dan tanda hubung.');
  const category = oneOf(input, 'category', CATEGORIES, { label: 'Kategori' });
  const sort = int(input, 'sort_order', { max: 10000, fallback: 500, label: 'Urutan' });
  const v = versionInput(input);
  return tx(async t => {
    const [s] = await t.query(`INSERT INTO services (org_id, code, slug, category, sort_order, created_by) VALUES ($1,$2,$2,$3,$4,$5) RETURNING id`, [actor.orgId, code, category, sort, actor.userId]);
    const [row] = await t.query(
      `INSERT INTO service_versions (service_id, version, status, name_en, name_id, description_en, description_id, deliverables_en, deliverables_id, exclusions_en, exclusions_id, unit, starting_price, public_visibility, created_by, updated_by)
       VALUES ($1,1,'draft',$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$13) RETURNING id`,
      [s.id, v.name_en, v.name_id, v.description_en, v.description_id, JSON.stringify(v.deliverables_en), JSON.stringify(v.deliverables_id),
        JSON.stringify(v.exclusions_en), JSON.stringify(v.exclusions_id), v.unit, v.starting_price, v.public_visibility, actor.userId]);
    await audit(t, actor, 'service.created', 'service', s.id, { version: 1, after: { code, category, ...v } });
    return { id: s.id, versionId: row.id };
  });
}

/** Start a new draft version from the latest version (published versions are never edited in place). */
export async function startRevision(actor, serviceId) {
  assertCan(actor, 'services.draft');
  return tx(async t => {
    const [s] = await t.query('SELECT id FROM services WHERE id = $1 AND org_id = $2 AND archived_at IS NULL', [uuid(serviceId), actor.orgId]);
    if (!s) throw notFound();
    const [open] = await t.query(`SELECT id FROM service_versions WHERE service_id = $1 AND status IN ('draft','review')`, [s.id]);
    if (open) return { versionId: open.id };
    const [latest] = await t.query('SELECT * FROM service_versions WHERE service_id = $1 ORDER BY version DESC LIMIT 1', [s.id]);
    const [row] = await t.query(
      `INSERT INTO service_versions (service_id, version, status, name_en, name_id, description_en, description_id, deliverables_en, deliverables_id, exclusions_en, exclusions_id, unit, starting_price, public_visibility, created_by, updated_by)
       SELECT service_id, version + 1, 'draft', name_en, name_id, description_en, description_id, deliverables_en, deliverables_id, exclusions_en, exclusions_id, unit, starting_price, public_visibility, $2, $2
         FROM service_versions WHERE id = $1 RETURNING id, version`, [latest.id, actor.userId]);
    await audit(t, actor, 'service.revision_started', 'service', s.id, { version: row.version });
    return { versionId: row.id };
  });
}

export async function saveDraft(actor, versionId, input) {
  assertCan(actor, 'services.draft');
  const v = versionInput(input);
  const lock = lockVersion(input);
  return tx(async t => {
    const [before] = await t.query(
      `SELECT v.* FROM service_versions v JOIN services s ON s.id = v.service_id WHERE v.id = $1 AND s.org_id = $2`, [uuid(versionId), actor.orgId]);
    if (!before) throw notFound();
    if (before.status !== 'draft') throw policy('Hanya versi draft yang dapat diubah. Kembalikan ke draft atau buat revisi baru.');
    const row = assertUpdated(await t.query(
      `UPDATE service_versions SET name_en=$3, name_id=$4, description_en=$5, description_id=$6, deliverables_en=$7, deliverables_id=$8, exclusions_en=$9, exclusions_id=$10,
              unit=$11, starting_price=$12, public_visibility=$13, updated_by=$14, updated_at=now(), lock_version = lock_version + 1
        WHERE id=$1 AND lock_version=$2 AND status='draft' RETURNING *`,
      [before.id, lock, v.name_en, v.name_id, v.description_en, v.description_id, JSON.stringify(v.deliverables_en), JSON.stringify(v.deliverables_id),
        JSON.stringify(v.exclusions_en), JSON.stringify(v.exclusions_id), v.unit, v.starting_price, v.public_visibility, actor.userId]));
    await audit(t, actor, 'service.draft_saved', 'service_version', row.id, { version: row.version, before, after: row });
    return row;
  });
}

async function transition(actor, versionId, from, to, action, extra = '') {
  return tx(async t => {
    const [v] = await t.query(
      `SELECT v.id, v.service_id, v.version, v.status FROM service_versions v JOIN services s ON s.id = v.service_id WHERE v.id = $1 AND s.org_id = $2 FOR UPDATE OF v`,
      [uuid(versionId), actor.orgId]);
    if (!v) throw notFound();
    if (!from.includes(v.status)) throw policy(`Status ${v.status} tidak dapat diubah menjadi ${to}.`);
    if (to === 'published') {
      await t.query(`UPDATE service_versions SET status = 'retired', updated_at = now() WHERE service_id = $1 AND status = 'published'`, [v.service_id]);
    }
    await t.query(`UPDATE service_versions SET status = $2, updated_at = now(), lock_version = lock_version + 1 ${extra} WHERE id = $1`, [v.id, to, actor.userId]);
    await audit(t, actor, action, 'service_version', v.id, { version: v.version, before: { status: v.status }, after: { status: to } });
    return v;
  });
}

export async function submitForReview(actor, versionId) {
  assertCan(actor, 'services.draft');
  return transition(actor, versionId, ['draft'], 'review', 'service.submitted', ', submitted_by = $3, submitted_at = now()');
}
export async function returnToDraft(actor, versionId) {
  assertCan(actor, 'pricing.publish', 'Hanya owner yang dapat mengembalikan versi ke draft.');
  return transition(actor, versionId, ['review'], 'draft', 'service.returned_to_draft', ', updated_by = $3');
}
export async function publishVersion(actor, versionId) {
  assertCan(actor, 'pricing.publish', 'Hanya owner yang dapat menerbitkan harga publik.');
  return transition(actor, versionId, ['review'], 'published', 'service.published', ', published_by = $3, published_at = now(), effective_at = now()');
}
export async function retireService(actor, serviceId) {
  assertCan(actor, 'pricing.publish', 'Hanya owner yang dapat menarik layanan dari publik.');
  return tx(async t => {
    const rows = await t.query(
      `UPDATE service_versions v SET status = 'retired', updated_at = now(), lock_version = lock_version + 1
         FROM services s WHERE s.id = v.service_id AND s.org_id = $2 AND v.service_id = $1 AND v.status = 'published' RETURNING v.id, v.version`,
      [uuid(serviceId), actor.orgId]);
    if (!rows.length) throw policy('Tidak ada versi published untuk ditarik.');
    await audit(t, actor, 'service.retired', 'service', serviceId, { version: rows[0].version });
  });
}

// ---------- public serializer: allowlisted fields of published snapshots only ----------

export async function publicCatalog(locale = 'en', { orgId } = {}) {
  const org = orgId ?? await defaultOrgId();
  const rows = await query(
    `SELECT s.code, s.slug, s.category, v.name_en, v.name_id, v.description_en, v.description_id, v.deliverables_en, v.deliverables_id,
            v.exclusions_en, v.exclusions_id, v.unit, v.starting_price, v.currency, v.version, v.published_at
       FROM services s JOIN service_versions v ON v.service_id = s.id AND v.status = 'published' AND v.public_visibility
      WHERE s.org_id = $1 AND s.archived_at IS NULL ORDER BY s.sort_order, s.code`, [org]);
  const l = locale === 'id' ? 'id' : 'en';
  return rows.map(r => ({
    code: r.code, slug: r.slug, category: r.category, name: r['name_' + l], description: r['description_' + l],
    deliverables: r['deliverables_' + l], exclusions: r['exclusions_' + l], unit: r.unit,
    startingPrice: r.starting_price, currency: r.currency, priceType: r.starting_price === null ? 'custom' : 'from',
    version: r.version, publishedAt: r.published_at,
  }));
}
