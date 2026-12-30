import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

delete process.env.DATABASE_URL;
process.env.MERAPHI_PGLITE_DIR = 'memory';
const { closeDb, query } = await import('../src/server/db.js');
const auth = await import('../src/server/auth.js');
const { permissionsFor } = await import('../src/server/rbac.js');
const { parseLeads, seedLeads } = await import('../src/server/outreach-import.js');
const { listLeads, updateLead, importProgress } = await import('../src/server/domain/outreach.js');
const { passage, switchLink } = await import('../src/lib/outreach.js');
const profile = {
  id: 'T01', number: '080000000001', name: 'Tur Simulasi', sector: 'Travel', city: 'Bandung',
  catalog: { group:'tour', slug:'buih', name:'Buih', intro:'Contoh tur', demo:'Coba jadwal' },
};
const template = 'Pesan simulasi\n'+passage(profile,'catalog');
const lead = {...profile,message:template};
const html = list => '<script type="application/json" id="lead-data">'+JSON.stringify(list)+'</script>';
const rows = parseLeads(html([lead,{...lead,id:'T02',number:'080000000002'}]));
const code = n => err => err.status === n;
let owner, sales;
test.before(async () => {
  const invite = await auth.bootstrapOwnerInvite('owner@example.test');
  const session = await auth.acceptInvite({ token:invite, name:'Owner', password:'correct horse battery staple' });
  owner = await auth.resolveSession(session.token);
  sales = {...owner, role:'commercial', permissions:permissionsFor('commercial')};
  assert.deepEqual(await seedLeads(rows), {added:2,total:2});
});
test.after(closeDb);

test('catalog import rejects duplicate contacts, mismatched codes and unsupported links', async () => {
  assert.throws(() => parseLeads(html([lead,lead])), code(400));
  assert.throws(() => parseLeads(html([{...lead,source:'http://example.test/'}])), code(400));
  await assert.rejects(seedLeads([{...rows[0],phone:'080000000003'}]),code(400));
  assert.equal((await listLeads(owner)).length,2);
  assert.equal(switchLink(profile,template,'demo'),'Pesan simulasi\nCoba jadwal\nhttps://www.meraphi.online/id/katalog/buih/');
  assert.equal(switchLink(profile,template,'id').endsWith('/id/katalog/#tour'),true);
  assert.equal(switchLink(profile,'manual','demo'),null);
});

test('role, organization and owner-only progress restrictions', async () => {
  const [row] = await listLeads(sales);
  for (const role of ['viewer','developer','finance']) {
    const actor = {...owner,role,permissions:permissionsFor(role)};
    await assert.rejects(listLeads(actor),code(403));
    await assert.rejects(updateLead(actor,row.id,{}),code(403));
  }
  const outsider = {...sales,orgId:randomUUID()};
  assert.deepEqual(await listLeads(outsider),[]);
  await assert.rejects(updateLead(outsider,row.id,{...row,draft:template,follow_up:''}),code(404));
  await assert.rejects(importProgress(sales,{}),code(403));
});

test('persist status, message and follow-up with concurrency protection and private audit', async () => {
  const [row] = await listLeads(sales);
  const input = { status:'sent',draft:'Private draft',notes:'Private note',link_mode:'demo',follow_up:'2027-01-10',lock_version:row.lock_version };
  for (const invalid of [{status:'other'},{link_mode:'unknown'},{follow_up:'2027-02-31'},{draft:''}])
    await assert.rejects(updateLead(sales,row.id,{...input,...invalid}),code(400));
  const updated = await updateLead(sales,row.id,input);
  assert.equal(updated.status,'sent');
  assert.ok(updated.status_at);
  assert.equal(updated.follow_up,input.follow_up);
  await assert.rejects(updateLead(owner,row.id,input),code(409));
  assert.deepEqual(await seedLeads(rows),{added:0,total:2});
  const [after] = await listLeads(owner);
  assert.equal(after.draft,input.draft);
  assert.equal(after.notes,input.notes);
  assert.equal(after.lock_version,2);
  const events = await query("SELECT * FROM audit_events WHERE entity_type='outreach'");
  assert.equal(events.length,2);
  assert.doesNotMatch(JSON.stringify(events),/Private|080000000001/);
});

test('old backup import ignores already edited rows and handles reruns', async () => {
  const backup = {format:'meraphi-wa-outreach-backup',version:1,state:{ T01:{status:'new'},T02:{status:'replied',message:'Catatan lama'} }};
  assert.deepEqual(await importProgress(owner,backup),{changed:1});
  assert.deepEqual(await importProgress(owner,backup),{changed:0});
  const [first,second] = await listLeads(owner);
  assert.equal(first.status,'sent');
  assert.equal(second.status,'replied');
  assert.equal(second.draft,'Catatan lama');
});
