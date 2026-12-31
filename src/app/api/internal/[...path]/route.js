import { headers } from 'next/headers';
import { currentActor } from '../../../../server/session.js';
import { DomainError, isDomainError, mapDbError, invalid, notFound, unauthenticated } from '../../../../server/errors.js';
import * as catalog from '../../../../server/domain/catalog.js';
import * as rates from '../../../../server/domain/rates.js';
import * as admin from '../../../../server/domain/admin.js';
import * as clients from '../../../../server/domain/clients.js';
import * as estimates from '../../../../server/domain/estimates.js';
import * as proposals from '../../../../server/domain/proposals.js';
import * as quotations from '../../../../server/domain/quotations.js';
import * as payments from '../../../../server/domain/payments.js';
import * as maintenance from '../../../../server/domain/maintenance.js';
import { dashboard } from '../../../../server/domain/dashboard.js';
import { listLeads, updateLead, importProgress } from '../../../../server/domain/outreach.js';
import { exportOutreach, importOutreach } from '../../../../server/domain/outreach-transfer.js';

// Authenticated JSON API over the same domain layer as the portal UI.
// Session cookie auth; state-changing requests must be same-origin JSON. The server recalculates
// totals and validates role, schema and status transitions; request bodies are read field by field
// (no mass assignment). Every response is private and uncached (see next.config.mjs headers).
const GET_ROUTES = [
  [/^outreach\/export$/, a => exportOutreach(a)],
  [/^outreach$/, a => listLeads(a)],
  [/^dashboard$/, a => dashboard(a)],
  [/^services$/, a => catalog.listServices(a)],
  [/^services\/([^/]+)$/, (a, [id]) => catalog.getService(a, id)],
  [/^rate-cards$/, a => rates.listRateCards(a)],
  [/^rate-cards\/([^/]+)$/, (a, [id]) => rates.getRateCard(a, id)],
  [/^cost-rates$/, a => rates.listCostVersions(a)],
  [/^cost-rates\/([^/]+)$/, (a, [id]) => rates.getCostVersion(a, id)],
  [/^clients$/, (a, _, q) => clients.listClients(a, q)],
  [/^clients\/([^/]+)$/, (a, [id]) => clients.getClient(a, id)],
  [/^estimates$/, a => estimates.listEstimates(a)],
  [/^estimates\/([^/]+)$/, (a, [id]) => estimates.getEstimate(a, id)],
  [/^proposals$/, a => proposals.listProposals(a)],
  [/^proposals\/([^/]+)$/, (a, [id]) => proposals.getProposal(a, id)],
  [/^quotations$/, (a, _, q) => quotations.listQuotations(a, q)],
  [/^quotations\/([^/]+)$/, (a, [id]) => quotations.getQuotation(a, id)],
  [/^maintenance\/plans$/, a => maintenance.listPlans(a)],
  [/^maintenance\/contracts$/, a => maintenance.listContracts(a)],
  [/^maintenance\/contracts\/([^/]+)$/, (a, [id]) => maintenance.getContract(a, id)],
  [/^payments$/, a => payments.paymentOverview(a)],
  [/^payments\/quotations\/([^/]+)$/, (a, [id]) => payments.quotationPayments(a, id)],
  [/^policies$/, a => admin.listPolicies(a)],
  [/^policies\/([^/]+)$/, (a, [id]) => admin.getPolicy(a, id)],
  [/^audit$/, (a, _, q) => admin.listAudit(a, q)],
];

const POST_ROUTES = [
  [/^outreach\/import$/, (a, _, b) => importOutreach(a,b)],
  [/^outreach\/progress$/, (a, _, b) => importProgress(a, b)],
  [/^outreach\/([^/]+)$/, (a, [id], b) => updateLead(a, id, b)],
  [/^services$/, (a, _, b) => catalog.createService(a, b), 201],
  [/^services\/versions\/([^/]+)\/save$/, (a, [id], b) => catalog.saveDraft(a, id, b)],
  [/^services\/versions\/([^/]+)\/submit-review$/, (a, [id]) => catalog.submitForReview(a, id)],
  [/^services\/versions\/([^/]+)\/publish$/, (a, [id]) => catalog.publishVersion(a, id)],
  [/^rate-cards\/([^/]+)\/approve$/, (a, [id]) => rates.approveRateCard(a, id)],
  [/^rate-cards\/([^/]+)\/revise$/, (a, [id]) => rates.duplicateRateCard(a, id), 201],
  [/^clients$/, (a, _, b) => clients.createClient(a, b), 201],
  [/^estimates$/, (a, _, b) => estimates.createEstimate(a, b), 201],
  [/^estimates\/([^/]+)\/submit-review$/, (a, [id]) => estimates.submitEstimate(a, id)],
  [/^estimates\/([^/]+)\/approve$/, (a, [id]) => estimates.approveEstimate(a, id)],
  [/^estimates\/([^/]+)\/revise$/, (a, [id]) => estimates.cloneRevision(a, id), 201],
  [/^proposals$/, (a, _, b) => proposals.createProposal(a, b), 201],
  [/^proposals\/([^/]+)\/submit-review$/, (a, [id]) => proposals.submitProposal(a, id)],
  [/^proposals\/([^/]+)\/approve$/, (a, [id]) => proposals.approveProposal(a, id)],
  [/^proposals\/([^/]+)\/revise$/, (a, [id]) => proposals.reviseProposal(a, id)],
  [/^quotations$/, (a, _, b) => quotations.createQuotation(a, b), 201],
  [/^quotations\/([^/]+)\/submit-review$/, (a, [id]) => quotations.submitQuotation(a, id)],
  [/^quotations\/([^/]+)\/approve$/, (a, [id], b) => quotations.approveQuotation(a, id, b)],
  [/^quotations\/([^/]+)\/issue$/, (a, [id]) => quotations.issueQuotation(a, id)],
  [/^quotations\/([^/]+)\/revise$/, (a, [id]) => quotations.reviseQuotation(a, id), 201],
  [/^quotations\/([^/]+)\/accept$/, (a, [id], b) => quotations.acceptQuotation(a, id, b)],
  [/^payments$/, (a, _, b) => payments.recordPayment(a, b), 201],
  [/^payments\/([^/]+)\/verify-payment$/, (a, [id], b) => payments.decidePayment(a, id, b)],
  [/^policies\/([^/]+)\/publish$/, (a, [id]) => admin.activatePolicy(a, id)],
];

function errorResponse(e) {
  const m = mapDbError(e);
  if (isDomainError(m)) return Response.json({ error: { code: m.code, message: m.message, details: m.details } }, { status: m.status });
  console.error('[internal api]', e);
  return Response.json({ error: { code: 'server_error', message: 'Internal error' } }, { status: 500 });
}

async function context(params) {
  const actor = await currentActor();
  if (!actor) throw unauthenticated();
  const path = (await params).path.join('/').replace(/\/$/, '');
  return { actor, path };
}

function match(routes, path) {
  for (const [re, fn, status] of routes) { const m = path.match(re); if (m) return { fn, args: m.slice(1), status: status ?? 200 }; }
  throw notFound('Endpoint tidak dikenal.');
}

export async function GET(request, { params }) {
  try {
    const { actor, path } = await context(params);
    const { fn, args } = match(GET_ROUTES, path);
    const query = Object.fromEntries(new URL(request.url).searchParams);
    return Response.json({ data: await fn(actor, args, query) });
  } catch (e) { return errorResponse(e); }
}

export async function POST(request, { params }) {
  try {
    const h = await headers();
    const origin = h.get('origin');
    const host = h.get('x-forwarded-host') || h.get('host');
    if (!origin || new URL(origin).host !== host) throw new DomainError(403, 'cross_origin', 'Permintaan harus dari origin yang sama.');
    if (!(h.get('content-type') || '').toLowerCase().startsWith('application/json')) throw invalid('Content-Type harus application/json.');
    const { actor, path } = await context(params);
    const { fn, args, status } = match(POST_ROUTES, path);
    let body;
    try { body = await request.json(); } catch { throw invalid('Body JSON tidak valid.'); }
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw invalid('Body harus objek JSON.');
    const result = await fn(actor, args, body);
    return Response.json({ data: result ?? { ok: true } }, { status });
  } catch (e) { return errorResponse(e); }
}
