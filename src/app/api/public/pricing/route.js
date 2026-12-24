import { publicCatalog } from '../../../../server/domain/catalog.js';
import { publicPlans } from '../../../../server/domain/maintenance.js';
import { publicJson } from '../shared.js';

export async function GET(request) {
  return publicJson(request, async locale => ({
    currency: 'IDR',
    note: locale === 'id' ? 'Harga mulai, bukan penawaran final. Harga final ditetapkan dalam quotation tertulis.' : 'Starting prices, not final offers. The final price is set in a written quotation.',
    services: await publicCatalog(locale),
    maintenance: await publicPlans({ locale }),
  }));
}
