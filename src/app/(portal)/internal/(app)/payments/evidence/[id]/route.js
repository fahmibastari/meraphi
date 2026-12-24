import { currentActor } from '../../../../../../../server/session.js';
import { evidenceFile } from '../../../../../../../server/domain/payments.js';
import { isDomainError } from '../../../../../../../server/errors.js';

const plain = (status, message) => new Response(message, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' } });

// Private payment evidence: session + payments.read required on every request; never cached or rendered inline.
export async function GET(_request, { params }) {
  const actor = await currentActor();
  if (!actor) return plain(401, 'Unauthenticated');
  try {
    const { id } = await params;
    const file = await evidenceFile(actor, id);
    const safeName = String(file.filename).replace(/[^\w.\- ]+/g, '_').replace(/"/g, '').slice(0, 120) || 'bukti';
    return new Response(file.data, {
      headers: {
        'Content-Type': file.mime,
        'Content-Length': String(file.size),
        'Content-Disposition': `attachment; filename="${safeName}"; filename*=UTF-8''${encodeURIComponent(safeName)}`,
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'private, no-store',
        'Content-Security-Policy': "default-src 'none'; sandbox",
        'X-Robots-Tag': 'noindex',
      },
    });
  } catch (e) {
    if (isDomainError(e)) return plain(e.status === 403 ? 404 : e.status, e.status === 403 ? 'Not found' : e.message);
    console.error('[evidence]', e);
    return plain(500, 'Server error');
  }
}
