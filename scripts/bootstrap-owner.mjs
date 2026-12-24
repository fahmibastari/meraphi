// One-time owner bootstrap. Works only while the organisation has no active owner.
// Prints a single-use invite link (24 h). No password is created or stored by this script.
// Usage: npm run portal:bootstrap-owner -- owner@example.com [https://your-domain]
import { runMigrations, closeDb } from '../src/server/db.js';
import { bootstrapOwnerInvite } from '../src/server/auth.js';

// Supabase: run DDL/maintenance over the direct or session-pooler connection (port 5432), not the
// transaction pooler (6543) the app uses at runtime. The connection is read lazily, so this applies.
if (process.env.DATABASE_MIGRATE_URL) process.env.DATABASE_URL = process.env.DATABASE_MIGRATE_URL;

const [email, base = process.env.SITE_URL || 'http://127.0.0.1:4180'] = process.argv.slice(2);
if (!email) { console.error('Usage: npm run portal:bootstrap-owner -- owner@example.com [base-url]'); process.exit(1); }
try {
  await runMigrations();
  const token = await bootstrapOwnerInvite(email);
  console.log('\nOwner invite (single use, expires in 24 hours). Open it yourself; do not share it:\n');
  console.log(`${base.replace(/\/$/, '')}/internal/invite/${token}/\n`);
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
} finally {
  await closeDb();
}
