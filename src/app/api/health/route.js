// Uptime probe for external monitors (e.g. UptimeRobot, Better Stack). Reveals no configuration or data.
import { query, databaseMode } from '../../../server/db.js';

export const dynamic = 'force-dynamic';

export async function GET() {
  const headers = { 'cache-control': 'no-store', 'x-robots-tag': 'noindex' };
  if (databaseMode() === 'unconfigured') return Response.json({ status: 'degraded', database: 'unconfigured' }, { status: 503, headers });
  const started = Date.now();
  try {
    await query('SELECT 1');
    return Response.json({ status: 'ok', database: 'ok', latencyMs: Date.now() - started }, { headers });
  } catch (e) {
    console.error('[health] database check failed:', e.code || e.name);
    return Response.json({ status: 'degraded', database: 'error' }, { status: 503, headers });
  }
}
