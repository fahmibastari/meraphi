import { publicCatalog } from '../../../../server/domain/catalog.js';
import { publicJson } from '../shared.js';

// Published snapshot only (allowlisted serializer). No drafts, rates, costs, margins or client data.
export async function GET(request) {
  return publicJson(request, async locale => ({ services: await publicCatalog(locale) }));
}
