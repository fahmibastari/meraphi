// Supabase hardening: Data API roles get no access to commercial tables, and TLS is verified.
import test from 'node:test';
import assert from 'node:assert/strict';

process.env.MERAPHI_PGLITE_DIR = 'memory';
const { query, runMigrations, closeDb, sslConfig } = await import('../src/server/db.js');

test.after(() => closeDb());

test('migrate locks Supabase Data API roles out of every table', async () => {
  await runMigrations();
  // Simulate a Supabase project: API roles exist and were granted access to the schema.
  await query('CREATE ROLE anon NOLOGIN');
  await query('CREATE ROLE authenticated NOLOGIN');
  await query('GRANT USAGE ON SCHEMA public TO anon, authenticated');
  await query('GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated');
  await runMigrations(); // the lockdown runs on every migrate

  const open = await query(`SELECT relname FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND relkind = 'r' AND NOT relrowsecurity`);
  assert.deepEqual(open, [], 'every table has RLS enabled');

  const grants = await query(`SELECT table_name, grantee FROM information_schema.role_table_grants
    WHERE table_schema = 'public' AND grantee IN ('anon', 'authenticated')`);
  assert.deepEqual(grants, [], 'no table privileges for API roles');

  await query('SET ROLE anon');
  await assert.rejects(query('SELECT * FROM users'), /permission denied/);
  await query('RESET ROLE');

  // The app (table owner) still works.
  const [org] = await query('SELECT slug FROM organizations');
  assert.equal(org.slug, 'meraphi');
});

test('TLS: verified by default, URL sslmode ignored, CA accepted', () => {
  const r = sslConfig('postgresql://u:p@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres?sslmode=require');
  assert.equal(r.connectionString.includes('sslmode'), false);
  assert.deepEqual(r.ssl, { rejectUnauthorized: true });
  process.env.DATABASE_CA_CERT = '-----BEGIN CERTIFICATE-----\\nABC\\n-----END CERTIFICATE-----';
  assert.equal(sslConfig('postgresql://u:p@db.example.com/postgres').ssl.ca, '-----BEGIN CERTIFICATE-----\nABC\n-----END CERTIFICATE-----');
  delete process.env.DATABASE_CA_CERT;
  assert.equal(sslConfig('postgresql://u:p@localhost:5432/postgres').ssl, false);
});
