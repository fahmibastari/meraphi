// Contact form → portal inbox, against in-memory PostgreSQL.
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

process.env.MERAPHI_PGLITE_DIR = 'memory';
const { query, closeDb } = await import('../src/server/db.js');
const auth = await import('../src/server/auth.js');
const { receiveEnquiry, listEnquiries, getEnquiry, updateEnquiry, enquiryToClient, deleteEnquiry, countNewEnquiries } = await import('../src/server/domain/enquiries.js');
const { getClient } = await import('../src/server/domain/clients.js');
const { dashboard } = await import('../src/server/domain/dashboard.js');

const PW = 'correct horse battery staple', actors = {};
const status = (p, s) => assert.rejects(p, e => { assert.equal(e.status, s, e.message); return true; });
const message = extra => ({ requestId: randomUUID(), locale: 'id', name: 'Ayu Uji', email: 'ayu@example.test', business: 'Kedai Uji', area: 2, details: 'Baris satu\nBaris <b>dua</b>', budget: 'Rp5 juta', website: '', ...extra });
test.after(async () => { await closeDb(); });

test('setup', async () => {
  const { token } = await auth.acceptInvite({ token: await auth.bootstrapOwnerInvite('owner@example.test'), name: 'Owner', password: PW });
  actors.owner = await auth.resolveSession(token);
  for (const role of ['commercial', 'finance', 'developer', 'viewer']) {
    const invite = await auth.createInvite(actors.owner, { email: role + '@example.test', role });
    actors[role] = await auth.resolveSession((await auth.acceptInvite({ token: invite.token, name: role, password: PW })).token);
  }
});

test('a message is stored once, as plain text, without the network address', async () => {
  const m = message();
  assert.deepEqual(await receiveEnquiry(m, { ip: '203.0.113.7' }), { created: true, area: 'Aplikasi operasional' });
  assert.deepEqual(await receiveEnquiry(m, { ip: '203.0.113.7' }), { created: false }); // same request again
  const rows = await listEnquiries(actors.owner);
  assert.equal(rows.length, 1);
  const row = await getEnquiry(actors.owner, rows[0].id);
  assert.equal(row.details, m.details); assert.equal(row.status, 'new'); assert.equal(row.area, 'Aplikasi operasional');
  const everything = JSON.stringify(await query('SELECT * FROM login_attempts')) + JSON.stringify(row);
  assert.ok(!everything.includes('203.0.113.7'));
  assert.equal(await countNewEnquiries(actors.owner), 1);
  assert.equal((await dashboard(actors.owner)).newEnquiries, 1);
});

test('invalid input and bots are not stored', async () => {
  const bad = { name: '', email: 'not-an-email', area: 99, details: ' ', locale: 'fr', requestId: 'x' };
  for (const [k, v] of Object.entries(bad)) await status(receiveEnquiry(message({ [k]: v }), { ip: '1.1.1.1' }), 400);
  await status(receiveEnquiry(message({ email: 'a@b.test>\r\nBcc: x@y.test' }), { ip: '1.1.1.1' }), 400);
  await status(receiveEnquiry(message({ details: 'x'.repeat(1801) }), { ip: '1.1.1.1' }), 400);
  await status(receiveEnquiry(message({ area: '' }), { ip: '1.1.1.1' }), 400);
  await status(receiveEnquiry(message({ name: { toString: 'x' } }), { ip: '1.1.1.1' }), 400);
  assert.deepEqual(await receiveEnquiry(message({ website: 'https://spam.test' }), { ip: '1.1.1.1' }), { created: false });
  assert.equal((await listEnquiries(actors.owner)).length, 1);
});

test('five messages per visitor in 15 minutes, others are not affected', async () => {
  for (let i = 0; i < 5; i++) assert.equal((await receiveEnquiry(message(), { ip: '9.9.9.9' })).created, true);
  await status(receiveEnquiry(message(), { ip: '9.9.9.9' }), 429);
  assert.equal((await receiveEnquiry(message({ locale: 'en' }), { ip: '8.8.8.8' })).created, true);
  await query(`UPDATE login_attempts SET created_at = now() - interval '2 days' WHERE key LIKE 'enquiry:%'`);
  assert.equal((await receiveEnquiry(message(), { ip: '9.9.9.9' })).created, true);
  const [{ n }] = await query(`SELECT count(*)::int AS n FROM login_attempts WHERE key LIKE 'enquiry:%'`);
  assert.equal(n, 1, 'old visitor codes are removed');
});

test('only owner and commercial see and change messages', async () => {
  const [{ id }] = await listEnquiries(actors.commercial);
  for (const role of ['finance', 'developer', 'viewer']) {
    await status(listEnquiries(actors[role]), 403); await status(getEnquiry(actors[role], id), 403);
    await status(updateEnquiry(actors[role], id, { status: 'closed', lock_version: 1 }), 403); await status(deleteEnquiry(actors[role], id), 403); await status(enquiryToClient(actors[role], id), 403);
    assert.equal((await dashboard(actors[role])).newEnquiries, null);
  }
});

test('follow-up, client and permanent deletion', async () => {
  const [{ id }] = await listEnquiries(actors.owner, { status: 'new' });
  await updateEnquiry(actors.owner, id, { status: 'replied', notes: 'Dibalas', lock_version: 1 });
  await status(updateEnquiry(actors.owner, id, { status: 'closed', lock_version: 1 }), 409);
  await status(updateEnquiry(actors.owner, id, { status: 'spam', lock_version: 2 }), 400);
  const client = await enquiryToClient(actors.owner, id);
  assert.deepEqual(await enquiryToClient(actors.owner, id), { id: client.id }); // no second client
  const { client: c, contacts } = await getClient(actors.owner, client.id);
  assert.equal(c.name, 'Kedai Uji'); assert.equal(contacts[0].email, 'ayu@example.test');
  assert.equal((await getEnquiry(actors.owner, id)).status, 'qualified');
  await deleteEnquiry(actors.owner, id);
  await status(getEnquiry(actors.owner, id), 404);
  const log = JSON.stringify(await query(`SELECT * FROM audit_events WHERE entity_type = 'enquiry'`));
  assert.ok(!/ayu@example|Ayu Uji|Baris/.test(log), 'the audit log holds no visitor data');
});

test('before the migration the inbox reports it instead of failing', async () => {
  await query('ALTER TABLE enquiries RENAME TO enquiries_away');
  assert.equal(await listEnquiries(actors.owner), null);
  assert.equal((await dashboard(actors.owner)).newEnquiries, null);
  await assert.rejects(receiveEnquiry(message(), { ip: '7.7.7.7' }), e => e.code === '42P01');
  await query('ALTER TABLE enquiries_away RENAME TO enquiries');
});
