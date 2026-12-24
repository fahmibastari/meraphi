// Server error reporting. Every server error becomes one structured log line (visible in Vercel → Logs).
// Optional: set MONITORING_WEBHOOK_URL (Discord/Slack-compatible incoming webhook, server-only) to be notified.
// Request headers, cookies and bodies are never reported.
export async function onRequestError(err, request, context) {
  const message = (err instanceof Error ? err.message : String(err)).slice(0, 300);
  const digest = typeof err === 'object' && err !== null && 'digest' in err ? String(err.digest) : undefined;
  const path = String(request?.path || '').split('?')[0];
  const event = { level: 'error', source: 'next', method: request?.method, path, route: context?.routePath, type: context?.routeType, digest, message };
  console.error(JSON.stringify(event));
  const url = process.env.MONITORING_WEBHOOK_URL;
  if (!url) return;
  const text = `Meraphi error · ${event.method} ${path} (${event.type}) · ${digest ?? '-'} · ${message}`;
  try {
    await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ content: text, text }), signal: AbortSignal.timeout(3000) });
  } catch {
    // Reporting must never break the request.
  }
}
