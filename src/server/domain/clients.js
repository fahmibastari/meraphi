import { query, one, tx } from '../db.js';
import { assertCan } from '../rbac.js';
import { audit } from '../audit.js';
import { notFound } from '../errors.js';
import { text, uuid, lockVersion, assertUpdated, bool, field } from '../util.js';

function clientInput(input) {
  return {
    name: text(input, 'name', { required: true, max: 160, label: 'Nama client' }),
    legal_name: text(input, 'legal_name', { max: 200, label: 'Nama legal' }) || null,
    industry: text(input, 'industry', { max: 120, label: 'Industri' }) || null,
    address: text(input, 'address', { max: 600, label: 'Alamat' }) || null,
    tax_id: text(input, 'tax_id', { max: 60, label: 'NPWP' }) || null,
    notes: text(input, 'notes', { max: 4000, label: 'Catatan' }) || null,
  };
}

export async function listClients(actor, input = {}) {
  assertCan(actor, 'clients.read');
  const q = field(input, 'q').slice(0, 80);
  return query(
    `SELECT c.id, c.name, c.legal_name, c.industry, c.updated_at,
            (SELECT count(*)::int FROM quotations qt WHERE qt.client_id = c.id) AS quotation_count,
            (SELECT name FROM client_contacts cc WHERE cc.client_id = c.id AND cc.archived_at IS NULL ORDER BY cc.is_billing DESC, cc.created_at LIMIT 1) AS primary_contact
       FROM clients c WHERE c.org_id = $1 AND c.archived_at IS NULL AND ($2 = '' OR c.name ILIKE '%' || $2 || '%' OR c.legal_name ILIKE '%' || $2 || '%')
      ORDER BY c.name LIMIT 200`, [actor.orgId, q]);
}

export async function clientOptions(actor) {
  assertCan(actor, 'clients.read');
  return query('SELECT id, name FROM clients WHERE org_id = $1 AND archived_at IS NULL ORDER BY name', [actor.orgId]);
}

export async function getClient(actor, id) {
  assertCan(actor, 'clients.read');
  const client = await one('SELECT * FROM clients WHERE id = $1 AND org_id = $2', [uuid(id), actor.orgId]);
  if (!client) throw notFound();
  const contacts = await query('SELECT * FROM client_contacts WHERE client_id = $1 AND archived_at IS NULL ORDER BY is_billing DESC, created_at', [client.id]);
  return { client, contacts };
}

export async function createClient(actor, input) {
  assertCan(actor, 'clients.edit');
  const v = clientInput(input);
  return tx(async t => {
    const [row] = await t.query(
      `INSERT INTO clients (org_id, name, legal_name, industry, address, tax_id, notes, created_by, updated_by) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$8) RETURNING *`,
      [actor.orgId, v.name, v.legal_name, v.industry, v.address, v.tax_id, v.notes, actor.userId]);
    await audit(t, actor, 'client.created', 'client', row.id, { after: v });
    return row;
  });
}

export async function updateClient(actor, id, input) {
  assertCan(actor, 'clients.edit');
  const v = clientInput(input);
  const lock = lockVersion(input);
  return tx(async t => {
    const [before] = await t.query('SELECT * FROM clients WHERE id = $1 AND org_id = $2', [uuid(id), actor.orgId]);
    if (!before) throw notFound();
    const row = assertUpdated(await t.query(
      `UPDATE clients SET name=$3, legal_name=$4, industry=$5, address=$6, tax_id=$7, notes=$8, updated_by=$9, updated_at=now(), lock_version=lock_version+1
        WHERE id=$1 AND lock_version=$2 RETURNING *`, [before.id, lock, v.name, v.legal_name, v.industry, v.address, v.tax_id, v.notes, actor.userId]));
    await audit(t, actor, 'client.updated', 'client', row.id, { before, after: row });
    return row;
  });
}

export async function addContact(actor, clientId, input) {
  assertCan(actor, 'clients.edit');
  const email = text(input, 'email', { max: 200, label: 'Email' });
  const v = {
    name: text(input, 'name', { required: true, max: 160, label: 'Nama kontak' }),
    title: text(input, 'title', { max: 120, label: 'Jabatan' }) || null,
    email: email || null,
    phone: text(input, 'phone', { max: 60, label: 'Telepon' }) || null,
    is_billing: bool(input, 'is_billing'),
  };
  return tx(async t => {
    const [c] = await t.query('SELECT id FROM clients WHERE id = $1 AND org_id = $2', [uuid(clientId), actor.orgId]);
    if (!c) throw notFound();
    const [row] = await t.query('INSERT INTO client_contacts (client_id, name, title, email, phone, is_billing) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id',
      [c.id, v.name, v.title, v.email, v.phone, v.is_billing]);
    await audit(t, actor, 'client.contact_added', 'client', c.id, { after: v });
    return row;
  });
}

export async function archiveContact(actor, contactId) {
  assertCan(actor, 'clients.edit');
  return tx(async t => {
    const rows = await t.query(
      `UPDATE client_contacts cc SET archived_at = now() FROM clients c WHERE c.id = cc.client_id AND c.org_id = $2 AND cc.id = $1 AND cc.archived_at IS NULL RETURNING cc.client_id`,
      [uuid(contactId), actor.orgId]);
    if (!rows.length) throw notFound();
    await audit(t, actor, 'client.contact_archived', 'client', rows[0].client_id, { after: { contact_id: contactId } });
    return rows[0];
  });
}
