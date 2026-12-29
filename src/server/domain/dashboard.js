import { query, one } from '../db.js';
import { assertCan, can } from '../rbac.js';
import { upcomingRenewals } from './maintenance.js';
import { countNewEnquiries } from './enquiries.js';
import { getSettings, effectivePolicy } from './admin.js';

// Every figure is derived from stored records; nothing is estimated or illustrative.
export async function dashboard(actor) {
  assertCan(actor, 'portal.access');
  const docs = can(actor, 'docs.read');
  const counts = docs ? await one(
    `SELECT count(*) FILTER (WHERE status = 'draft')::int AS draft, count(*) FILTER (WHERE status = 'review')::int AS review,
            count(*) FILTER (WHERE status = 'approved')::int AS approved, count(*) FILTER (WHERE status = 'issued')::int AS issued,
            count(*) FILTER (WHERE status = 'issued' AND expiry_date < (now() AT TIME ZONE 'Asia/Jakarta')::date)::int AS issued_past_expiry
       FROM quotations WHERE org_id = $1 AND archived_at IS NULL`, [actor.orgId]) : null;
  const outstanding = can(actor, 'payments.read') ? await one(
    `SELECT coalesce(sum(q.total),0)::bigint AS accepted_total,
            coalesce(sum((SELECT coalesce(sum(p.amount),0) FROM payment_records p WHERE p.quotation_id = q.id AND p.status = 'verified')),0)::bigint AS verified,
            (SELECT count(*)::int FROM payment_records p WHERE p.org_id = $1 AND p.status = 'submitted') AS awaiting_verification
       FROM quotations q WHERE q.org_id = $1 AND q.status = 'accepted'`, [actor.orgId]) : null;
  const awaiting = docs ? await query(
    `SELECT 'quotation' AS type, id, number || ' rev.' || revision AS label, title, updated_at FROM quotations WHERE org_id = $1 AND status = 'review'
     UNION ALL SELECT 'proposal', id, number || ' v' || version, title, updated_at FROM proposals WHERE org_id = $1 AND status = 'review'
     UNION ALL SELECT 'estimate', id, number || ' rev.' || revision, project_name, updated_at FROM estimates WHERE org_id = $1 AND status = 'review'
     ORDER BY updated_at DESC LIMIT 10`, [actor.orgId]) : [];
  const pendingPublish = await one(`SELECT count(*)::int AS n FROM service_versions v JOIN services s ON s.id = v.service_id WHERE s.org_id = $1 AND v.status = 'review'`, [actor.orgId]);
  const published = await one(`SELECT count(*)::int AS n FROM service_versions v JOIN services s ON s.id = v.service_id WHERE s.org_id = $1 AND v.status = 'published'`, [actor.orgId]);
  const settings = await getSettings(actor.orgId);
  const pol = await effectivePolicy(actor.orgId);
  const rateApproved = await one(`SELECT count(*)::int AS n FROM rate_cards WHERE org_id = $1 AND status = 'approved'`, [actor.orgId]);
  const costActive = await one(`SELECT count(*)::int AS n FROM cost_rate_versions WHERE org_id = $1 AND status = 'active'`, [actor.orgId]);
  const setup = [
    { done: Boolean(settings.legal_name), label: 'Identitas legal penerbit quotation', href: '/internal/settings/' },
    { done: settings.tax_status !== 'unknown', label: 'Status pajak (PKP / non-PKP)', href: '/internal/settings/' },
    { done: Boolean(pol?.approved), label: 'Kebijakan margin, diskon & termin disahkan', href: '/internal/policies/' },
    { done: rateApproved.n > 0, label: 'Billing rate card disetujui', href: '/internal/rate-cards/' },
    { done: costActive.n > 0, label: 'Cost rate aktual diisi owner/finance', href: can(actor, 'costs.read') ? '/internal/cost-rates/' : null },
    { done: published.n > 0, label: 'Harga publik diterbitkan', href: '/internal/services/' },
  ];
  return {
    newEnquiries: can(actor, 'enquiries.read') ? await countNewEnquiries(actor) : null,
    counts, awaiting, pendingPublish: pendingPublish.n,
    outstanding: outstanding ? { ...outstanding, balance: outstanding.accepted_total - outstanding.verified } : null,
    renewals: await upcomingRenewals(actor), setup,
  };
}
