import { after } from 'next/server';
import { receiveEnquiry } from '../../../server/domain/enquiries.js';
import { mapDbError, isDomainError } from '../../../server/errors.js';
import { clientIp } from '../../../server/session.js';

// Contact form → staff portal. Accepts JSON from this site only. Message contents are never logged.
const reply = (status, body) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });
const refuse = (status, code) => reply(status, { error: { code } });
const MAX_BYTES = 16_000;

function sameOrigin(request) {
  const origin = request.headers.get('origin'), host = request.headers.get('x-forwarded-host') || request.headers.get('host');
  try { return Boolean(origin) && new URL(origin).host === host; } catch { return false; }
}

/** Optional chat notification (Discord/Slack-compatible webhook). Says that something arrived, not who or what. */
async function notify(area, origin) {
  const url = process.env.ENQUIRY_WEBHOOK_URL;
  if (!url) return;
  const message = `Pesan baru dari form Meraphi · ${area} · ${origin}/internal/enquiries/`;
  try {
    await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ content: message, text: message }), signal: AbortSignal.timeout(3000) });
  } catch { console.error('[enquiry] notification failed'); }
}

export async function POST(request) {
  if (!sameOrigin(request)) return refuse(403, 'forbidden');
  if (!request.headers.get('content-type')?.startsWith('application/json')) return refuse(415, 'unsupported');
  if (Number(request.headers.get('content-length')) > MAX_BYTES) return refuse(413, 'too_large');
  let input;
  try {
    const body = await request.text();
    if (body.length > MAX_BYTES) return refuse(413, 'too_large');
    input = JSON.parse(body);
    if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('shape');
  } catch { return refuse(400, 'invalid_input'); }
  try {
    const { created, area } = await receiveEnquiry(input, { ip: await clientIp() });
    if (created) after(() => notify(area, request.headers.get('origin')));
    return reply(created ? 201 : 200, { ok: true, created });
  } catch (e) {
    const mapped = mapDbError(e);
    if (isDomainError(mapped)) return refuse(mapped.status, mapped.code);
    console.error('[enquiry]', e.code || e.name);
    return refuse(503, 'unavailable');
  }
}
