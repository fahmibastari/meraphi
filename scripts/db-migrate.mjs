// Apply pending migrations (append-only, transactional per migration). Usage: npm run db:migrate
// Production: DATABASE_URL must point at PostgreSQL. Local: PGlite at MERAPHI_PGLITE_DIR (default .data/pglite).
import { runMigrations, closeDb, query, databaseMode } from '../src/server/db.js';

// Supabase: run DDL/maintenance over the direct or session-pooler connection (port 5432), not the
// transaction pooler (6543) the app uses at runtime. The connection is read lazily, so this applies.
if (process.env.DATABASE_MIGRATE_URL) process.env.DATABASE_URL = process.env.DATABASE_MIGRATE_URL;

console.log('Database mode:', databaseMode());
await runMigrations();
const rows = await query('SELECT id, applied_at FROM schema_migrations ORDER BY id');
for (const r of rows) console.log('applied', r.id, new Date(r.applied_at).toISOString());
await closeDb();
