import { readFile } from 'node:fs/promises';
import { parseLeads, seedLeads } from '../src/server/outreach-import.js';
import { closeDb, runMigrations, databaseMode } from '../src/server/db.js';

try {
  if (process.env.DATABASE_MIGRATE_URL) process.env.DATABASE_URL = process.env.DATABASE_MIGRATE_URL;
  if (databaseMode() !== 'postgres' && !process.argv.includes('--local')) throw Error('Missing database');
  const rows = parseLeads(await readFile(process.argv[2], 'utf8'));
  await runMigrations();
  const {added,total} = await seedLeads(rows);
  console.log('Outreach · %s · %d baru · %d terverifikasi', databaseMode(), added, total);
} catch (e) {
  console.error('Impor gagal.', e.name === 'DomainError' ? e.message : e.code || 'Periksa file dan koneksi database.');
  process.exitCode = 1;
} finally { await closeDb().catch(() => {}); }
