import { currentActor } from '../../../../../../../server/session.js';
import { exportEstimateCsv } from '../../../../../../../server/domain/estimates.js';
import { isDomainError, mapDbError } from '../../../../../../../server/errors.js';

const plain = (status, message) => new Response(message, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });

// Internal-only export. Field visibility (cost/money columns) follows the caller's role.
export async function GET(_request, { params }) {
  const actor = await currentActor();
  if (!actor) return plain(401, 'Silakan login terlebih dahulu.');
  try {
    const { id } = await params;
    const { filename, body } = await exportEstimateCsv(actor, id);
    return new Response('\uFEFF' + body, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${filename.replace(/[^\w.\-]/g, '_')}"`,
        'Cache-Control': 'private, no-store',
        'X-Content-Type-Options': 'nosniff',
        'X-Robots-Tag': 'noindex',
      },
    });
  } catch (e) {
    const mapped = mapDbError(e);
    if (isDomainError(mapped)) return plain(mapped.status, mapped.message);
    console.error('[estimate export]', e);
    return plain(500, 'Ekspor gagal.');
  }
}
