import { writeFile, mkdir } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { closeDb, tx } from '../src/server/db.js';
import { exportLeads } from '../src/lib/outreach-json.js';

try {
  if (process.env.DATABASE_MIGRATE_URL) process.env.DATABASE_URL = process.env.DATABASE_MIGRATE_URL;
  if (!process.env.DATABASE_URL && !process.argv.includes('--local')) throw Error('Missing connection');
  process.env.MERAPHI_AUTO_MIGRATE = '0';
  const rows = await tx(async t => {
    await t.query('SET TRANSACTION READ ONLY');
    return t.query(`SELECT l.code,l.phone,l.profile,l.template,l.draft,l.link_mode,l.status,l.status_at,
      l.notes,l.follow_up,l.updated_at FROM outreach_leads l JOIN organizations o ON o.id=l.org_id
      WHERE o.slug='meraphi' ORDER BY l.code`);
  });
  if (!rows.length) throw Error('Empty result');
  const dir = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : join(homedir(),'Downloads');
  const output = exportLeads(rows);
  const file = join(dir, 'Meraphi-Outreach-'+output.exported_at.replace(/[:.]/g,'-')+'.json');
  await mkdir(dir,{recursive:true});
  await writeFile(file,JSON.stringify(output,null,2)+'\n',{flag:'wx',mode:0o600});
  console.log('Ekspor JSON:',file);
  console.log(rows.length,'prospek,',rows.filter(r=>r.notes.trim()).length,'dengan catatan,',rows.filter(r=>r.status==='new').length,'belum dihubungi.');
} catch(e) {
  console.error('Ekspor gagal. Periksa koneksi dan folder tujuan.',e.code || '');
  process.exitCode=1;
} finally { await closeDb().catch(()=>{}); }
