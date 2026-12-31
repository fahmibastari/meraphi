import { query, tx } from '../db.js';
import { assertCan } from '../rbac.js';
import { invalid, notFound } from '../errors.js';
import { audit } from '../audit.js';
import { assertUpdated, date, lockVersion, oneOf, text, uuid } from '../util.js';
import { modes, statuses, linkFor } from '../../lib/outreach.js';
import { noteColors } from '../../lib/outreach-json.js';

const columns = 'id,code,phone,profile,template,draft,status,status_at,link_mode,notes,follow_up,updated_at,lock_version';

export async function listLeads(actor) {
  assertCan(actor, 'outreach.manage');
  try {
    return await query(`SELECT ${columns} FROM outreach_leads WHERE org_id=$1 ORDER BY code`, [actor.orgId]);
  } catch (e) {
    if (e.code === '42P01') return null;
    throw e;
  }
}

export async function updateLead(actor, id, input) {
  assertCan(actor, 'outreach.manage');
  const version = lockVersion(input);
  const color = input.note_color == null ? null : oneOf(input,'note_color',Object.keys(noteColors),{label:'Warna'});
  const status = oneOf(input, 'status', Object.keys(statuses));
  const mode = oneOf(input, 'link_mode', Object.keys(modes));
  if (typeof input.notes !== 'string' || typeof input.draft !== 'string' || typeof input.follow_up !== 'string')
    throw invalid('Isi formulir belum lengkap.');
  const draft = text(input, 'draft', { required: true, max: 12000, label: 'Pesan' });
  const notes = text(input, 'notes', { max: 4000, label: 'Catatan' });
  const follow = input.follow_up ? date(input, 'follow_up', { label: 'Tanggal follow-up' }) : null;
  if (follow && new Date(follow).toISOString().slice(0, 10) !== follow) throw invalid('Tanggal tidak valid.');
  return tx(async t => {
    const [old] = await t.query('SELECT status FROM outreach_leads WHERE org_id=$1 AND id=$2 FOR UPDATE', [actor.orgId, uuid(id)]);
    if (!old) throw notFound();
    const row = assertUpdated(await t.query(
      `UPDATE outreach_leads SET status=$3, status_at=CASE WHEN status<>$3 THEN now() ELSE status_at END,
       profile=CASE WHEN $10::text IS NULL THEN profile ELSE jsonb_set(profile,'{note_color}',to_jsonb($10::text)) END,
       draft=NULLIF($4,template), link_mode=$5, notes=$6, follow_up=$7, updated_at=now(), updated_by=$8, lock_version=lock_version+1
       WHERE org_id=$1 AND id=$2 AND lock_version=$9 RETURNING ${columns}`,
      [actor.orgId, id, status, draft, mode, notes, follow, actor.userId, version, color]));
    await audit(t, actor, 'outreach.updated', 'outreach', id, {
      version: row.lock_version, before: { status: old.status }, after: { status, mode },
    });
    return row;
  });
}

// A one-time bridge from the owner's legacy offline backup. Never replace work done in the portal.
export async function importProgress(actor, input) {
  assertCan(actor, 'outreach.manage');
  assertCan(actor, 'settings.manage');
  const { state } = input;
  if (input.format !== 'meraphi-wa-outreach-backup' || input.version !== 1 || !state ||
      typeof state !== 'object' || Array.isArray(state) || Object.keys(state).length > 500)
    throw invalid('Gunakan backup JSON dari halaman WhatsApp outreach.');
  return tx(async t => {
    const leads = await t.query('SELECT id,code,profile FROM outreach_leads WHERE org_id=$1 AND lock_version=1 ORDER BY code FOR UPDATE', [actor.orgId]);
    let changed = 0;
    for (const lead of leads) {
      const saved = state[lead.code];
      if (!saved || (!saved.status && !saved.message)) continue;
      const status = oneOf(saved, 'status', Object.keys(statuses), { fallback: 'new' });
      const draft = text(saved, 'message', { max: 12000, label: 'Pesan' }) || null;
      if (!draft && status === 'new') continue;
      const mode = Object.keys(modes).find(m => draft?.includes(linkFor(lead.profile, m))) || 'catalog';
      const time = saved.statusAt;
      const when = Number.isSafeInteger(time) && time > 0 && time <= Date.now() ? new Date(time).toISOString() : null;
      await t.query(`UPDATE outreach_leads SET status=$3,status_at=$4,draft=$5,link_mode=$6,updated_by=$7,
        updated_at=now(),lock_version=lock_version+1 WHERE org_id=$1 AND id=$2 AND lock_version=1`,
        [actor.orgId, lead.id, status, when, draft, mode, actor.userId]);
      changed++;
    }
    if (changed) await audit(t, actor, 'outreach.progress', 'outreach', null, { after: { changed } });
    return { changed };
  });
}
