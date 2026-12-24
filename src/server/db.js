import 'server-only';
import { migrations } from './migrations.js';

// Database adapter.
// Production: PostgreSQL through `pg`, configured with DATABASE_URL (server-side only).
// Local development and tests: PGlite (PostgreSQL compiled to WASM) in MERAPHI_PGLITE_DIR,
// or in memory when MERAPHI_PGLITE_DIR=memory. PGlite is refused in production unless
// MERAPHI_ALLOW_PGLITE=1 is set explicitly for a local `next start` preview.

const INT8 = 20, DATE = 1082, NUMERIC = 1700;
const toSafeNumber = v => {
  if (v === null) return null;
  const n = Number(v);
  if (!Number.isSafeInteger(n)) throw new RangeError('BIGINT outside safe integer range');
  return n;
};

/**
 * TLS for hosted PostgreSQL (e.g. Supabase). Certificates are verified by default; DATABASE_CA_CERT
 * holds the provider's CA (PEM; literal "\\n" sequences are accepted for single-line env values).
 * sslmode/sslrootcert are stripped from the URL so this configuration is the only one in effect.
 */
export function sslConfig(url) {
  const u = new URL(url);
  for (const k of ['sslmode', 'sslrootcert', 'sslcert', 'sslkey', 'uselibpqcompat']) u.searchParams.delete(k);
  const local = /^(localhost|127\.0\.0\.1|::1)$/.test(u.hostname);
  const mode = process.env.DATABASE_SSL || (local ? 'disable' : 'verify');
  const ca = process.env.DATABASE_CA_CERT?.replace(/\\n/g, '\n');
  const ssl = mode === 'disable' ? false : mode === 'no-verify' ? { rejectUnauthorized: false } : { rejectUnauthorized: true, ...(ca ? { ca } : {}) };
  return { connectionString: u.toString(), ssl };
}

async function createPg(url) {
  const { default: pg } = await import('pg');
  pg.types.setTypeParser(INT8, toSafeNumber);
  pg.types.setTypeParser(DATE, v => v);
  pg.types.setTypeParser(NUMERIC, v => v);
  const { connectionString, ssl } = sslConfig(url);
  const pool = new pg.Pool({ connectionString, ssl, max: Number(process.env.DATABASE_POOL_MAX || 5) });
  return {
    kind: 'postgres',
    async query(sql, params = []) { const r = await pool.query(sql, params); return r.rows; },
    async exec(sql) { await pool.query(sql); },
    async tx(fn) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const result = await fn({
          query: async (sql, params = []) => (await client.query(sql, params)).rows,
          exec: async sql => { await client.query(sql); },
        });
        await client.query('COMMIT');
        return result;
      } catch (e) {
        await client.query('ROLLBACK').catch(() => {});
        throw e;
      } finally { client.release(); }
    },
    async close() { await pool.end(); },
  };
}

async function createPglite(dir) {
  const { PGlite } = await import('@electric-sql/pglite');
  if (dir !== 'memory') (await import('node:fs')).mkdirSync(dir, { recursive: true });
  const parsers = { [INT8]: toSafeNumber, [DATE]: v => v, [NUMERIC]: v => v };
  const db = dir === 'memory' ? new PGlite({ parsers }) : new PGlite(dir, { parsers });
  await db.waitReady;
  // PGlite is a single connection: serialise transactions so concurrent requests never interleave.
  let chain = Promise.resolve();
  const serial = fn => { const run = chain.then(fn, fn); chain = run.catch(() => {}); return run; };
  // Inside a tx callback always use the transaction handle, never the top-level query().
  return {
    kind: 'pglite',
    async query(sql, params = []) { return serial(async () => (await db.query(sql, params)).rows); },
    async exec(sql) { return serial(() => db.exec(sql)); },
    async tx(fn) {
      return serial(() => db.transaction(t => fn({
        query: async (sql, params = []) => (await t.query(sql, params)).rows,
        exec: sql => t.exec(sql),
      })));
    },
    async close() { await db.close(); },
  };
}

async function migrate(db) {
  await db.exec('CREATE TABLE IF NOT EXISTS schema_migrations (id text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())');
  const done = new Set((await db.query('SELECT id FROM schema_migrations')).map(r => r.id));
  for (const m of migrations) {
    if (done.has(m.id)) continue;
    await db.tx(async t => {
      if (m.sql) await t.exec(m.sql);
      if (m.run) await m.run(t);
      await t.query('INSERT INTO schema_migrations (id) VALUES ($1)', [m.id]);
    });
  }
  await db.exec(LOCK_DOWN_DATA_API);
}

/**
 * Supabase exposes the public schema through its Data API (PostgREST) to the `anon` and
 * `authenticated` roles. This app never uses that API: it connects server-side as the table owner.
 * On every migrate run, where those roles exist, enable RLS without policies on every table and
 * revoke their privileges, so a leaked anon key cannot read or write commercial data.
 * No-op on plain PostgreSQL and PGlite.
 */
const LOCK_DOWN_DATA_API = `
DO $lock$
DECLARE r record; api_roles text;
BEGIN
  SELECT string_agg(quote_ident(rolname), ', ') INTO api_roles FROM pg_roles WHERE rolname IN ('anon', 'authenticated');
  IF api_roles IS NULL THEN RETURN; END IF;
  FOR r IN SELECT c.relname FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
           WHERE n.nspname = current_schema() AND c.relkind IN ('r', 'p') LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', r.relname);
  END LOOP;
  EXECUTE format('REVOKE ALL ON ALL TABLES IN SCHEMA %I FROM %s', current_schema(), api_roles);
  EXECUTE format('REVOKE ALL ON ALL SEQUENCES IN SCHEMA %I FROM %s', current_schema(), api_roles);
  EXECUTE format('REVOKE ALL ON ALL FUNCTIONS IN SCHEMA %I FROM %s', current_schema(), api_roles);
  EXECUTE format('ALTER DEFAULT PRIVILEGES IN SCHEMA %I REVOKE ALL ON TABLES FROM %s', current_schema(), api_roles);
  EXECUTE format('ALTER DEFAULT PRIVILEGES IN SCHEMA %I REVOKE ALL ON SEQUENCES FROM %s', current_schema(), api_roles);
  EXECUTE format('ALTER DEFAULT PRIVILEGES IN SCHEMA %I REVOKE ALL ON FUNCTIONS FROM %s', current_schema(), api_roles);
END
$lock$;`;

export function databaseMode() {
  if (process.env.DATABASE_URL) return 'postgres';
  if (process.env.NODE_ENV === 'production' && process.env.MERAPHI_ALLOW_PGLITE !== '1') return 'unconfigured';
  return 'pglite';
}

async function open() {
  const mode = databaseMode();
  if (mode === 'unconfigured') throw Object.assign(new Error('DATABASE_URL is not configured'), { code: 'DB_UNCONFIGURED' });
  const db = mode === 'postgres'
    ? await createPg(process.env.DATABASE_URL)
    : await createPglite(process.env.MERAPHI_PGLITE_DIR || '.data/pglite');
  // Production PostgreSQL is migrated explicitly with `npm run db:migrate`; local PGlite migrates itself.
  if (db.kind === 'pglite' || process.env.MERAPHI_AUTO_MIGRATE === '1') await migrate(db);
  return db;
}

const key = Symbol.for('meraphi.db');
export function getDb() {
  globalThis[key] ??= open().catch(e => { globalThis[key] = undefined; throw e; });
  return globalThis[key];
}
export async function query(sql, params) { return (await getDb()).query(sql, params); }
export async function one(sql, params) { return (await query(sql, params))[0] ?? null; }
export async function tx(fn) { return (await getDb()).tx(fn); }
export async function runMigrations() { const db = await getDb(); await migrate(db); return db; }
export async function closeDb() { const p = globalThis[key]; globalThis[key] = undefined; if (p) await (await p).close(); }
