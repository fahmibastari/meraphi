import 'server-only';
import { publicCatalog } from './domain/catalog.js';
import { publicPlans } from './domain/maintenance.js';

/** Published snapshot for the public pricing page. Fails closed: if the database is unavailable, nothing is shown. */
export async function loadPublicPricing(locale) {
  try {
    const [services, plans] = await Promise.all([publicCatalog(locale), publicPlans({ locale })]);
    return { services, plans };
  } catch (e) {
    console.error('[pricing] published catalogue unavailable:', e.code || e.message);
    return { services: [], plans: [] };
  }
}
