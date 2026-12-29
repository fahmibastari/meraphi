'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { currentActor, clientIp, setSessionCookie, setMfaCookie, readMfaCookie, clearAuthCookies, sessionToken } from '../../../server/session.js';
import { isDomainError, mapDbError, unauthenticated } from '../../../server/errors.js';
import * as auth from '../../../server/auth.js';
import * as catalog from '../../../server/domain/catalog.js';
import * as rates from '../../../server/domain/rates.js';
import * as admin from '../../../server/domain/admin.js';
import * as clients from '../../../server/domain/clients.js';
import * as enquiries from '../../../server/domain/enquiries.js';
import * as estimates from '../../../server/domain/estimates.js';
import * as proposals from '../../../server/domain/proposals.js';
import * as quotations from '../../../server/domain/quotations.js';
import * as payments from '../../../server/domain/payments.js';
import * as invoices from '../../../server/domain/invoices.js';
import * as maintenance from '../../../server/domain/maintenance.js';
import { headers } from 'next/headers';

// Every operation re-resolves the session and delegates to the domain layer, which enforces
// role permissions, status transitions and optimistic concurrency. Nothing here trusts the UI.
const go = path => () => path;
const self = () => null;
const ops = {
  'service.create': { run: (a, _, f) => catalog.createService(a, f), then: r => `/internal/services/${r.id}/` },
  'service.revise': { run: (a, id) => catalog.startRevision(a, id), then: self },
  'service.save': { run: (a, id, f) => catalog.saveDraft(a, id, f), then: self, message: 'Draft disimpan.' },
  'service.submit': { run: (a, id) => catalog.submitForReview(a, id), then: self },
  'service.return': { run: (a, id) => catalog.returnToDraft(a, id), then: self },
  'service.publish': { run: (a, id) => catalog.publishVersion(a, id), then: self, publicChange: true },
  'service.retire': { run: (a, id) => catalog.retireService(a, id), then: self, publicChange: true },

  'rate.save': { run: (a, id, f) => rates.saveRateCardDraft(a, id, f), then: self, message: 'Rate card disimpan.' },
  'rate.duplicate': { run: (a, id) => rates.duplicateRateCard(a, id), then: r => `/internal/rate-cards/${r.id}/` },
  'rate.approve': { run: (a, id) => rates.approveRateCard(a, id), then: self },
  'cost.create': { run: a => rates.createCostVersion(a), then: r => `/internal/cost-rates/${r.id}/` },
  'cost.save': { run: (a, id, f) => rates.saveCostDraft(a, id, f), then: self, message: 'Biaya internal disimpan.' },
  'cost.activate': { run: (a, id) => rates.activateCostVersion(a, id), then: self },

  'client.create': { run: (a, _, f) => clients.createClient(a, f), then: r => `/internal/clients/${r.id}/` },
  'client.update': { run: (a, id, f) => clients.updateClient(a, id, f), then: self, message: 'Client disimpan.' },
  'client.contact': { run: (a, id, f) => clients.addContact(a, id, f), then: self },
  'client.contact.archive': { run: (a, id) => clients.archiveContact(a, id), then: self },

  'enquiry.update': { run: (a, id, f) => enquiries.updateEnquiry(a, id, f), then: self, message: 'Pesan diperbarui.' },
  'enquiry.client': { run: (a, id) => enquiries.enquiryToClient(a, id), then: r => `/internal/clients/${r.id}/` },
  'enquiry.delete': { run: (a, id) => enquiries.deleteEnquiry(a, id), then: go('/internal/enquiries/?deleted=1') },

  'estimate.create': { run: (a, _, f) => estimates.createEstimate(a, f), then: r => `/internal/estimates/${r.id}/` },
  'estimate.save': { run: (a, id, f) => estimates.saveEstimate(a, id, f), then: self, message: 'Estimate disimpan.' },
  'estimate.refresh': { run: (a, id) => estimates.refreshRates(a, id), then: self, message: 'Snapshot tarif diperbarui.' },
  'estimate.submit': { run: (a, id) => estimates.submitEstimate(a, id), then: self },
  'estimate.return': { run: (a, id) => estimates.returnEstimate(a, id), then: self },
  'estimate.approve': { run: (a, id) => estimates.approveEstimate(a, id), then: self },
  'estimate.exception': { run: (a, id, f) => estimates.recordCostException(a, id, f), then: self },
  'estimate.revise': { run: (a, id) => estimates.cloneRevision(a, id), then: r => `/internal/estimates/${r.id}/` },

  'proposal.create': { run: (a, _, f) => proposals.createProposal(a, f), then: r => `/internal/proposals/${r.id}/` },
  'proposal.save': { run: (a, id, f) => proposals.saveProposal(a, id, f), then: self, message: 'Proposal disimpan.' },
  'proposal.submit': { run: (a, id) => proposals.submitProposal(a, id), then: self },
  'proposal.return': { run: (a, id) => proposals.returnProposal(a, id), then: self },
  'proposal.approve': { run: (a, id) => proposals.approveProposal(a, id), then: self },
  'proposal.share': { run: (a, id) => proposals.shareProposal(a, id), then: self },
  'proposal.accepted': { run: (a, id) => proposals.closeProposal(a, id, 'accepted'), then: self },
  'proposal.rejected': { run: (a, id) => proposals.closeProposal(a, id, 'rejected'), then: self },
  'proposal.expired': { run: (a, id) => proposals.closeProposal(a, id, 'expired'), then: self },
  'proposal.revise': { run: (a, id) => proposals.reviseProposal(a, id), then: self },

  'quotation.create': { run: (a, _, f) => quotations.createQuotation(a, f), then: r => `/internal/quotations/${r.id}/` },
  'quotation.save': { run: (a, id, f) => quotations.saveQuotation(a, id, f), then: self, message: 'Quotation disimpan.' },
  'quotation.submit': { run: (a, id) => quotations.submitQuotation(a, id), then: self },
  'quotation.return': { run: (a, id) => quotations.returnQuotation(a, id), then: self },
  'quotation.approve': { run: (a, id, f) => quotations.approveQuotation(a, id, f), then: self },
  'quotation.issue': { run: (a, id) => quotations.issueQuotation(a, id), then: self },
  'quotation.revise': { run: (a, id) => quotations.reviseQuotation(a, id), then: r => `/internal/quotations/${r.id}/` },
  'quotation.accept': { run: (a, id, f) => quotations.acceptQuotation(a, id, f), then: self },
  'quotation.declined': { run: (a, id) => quotations.closeQuotation(a, id, 'declined'), then: self },
  'quotation.expired': { run: (a, id) => quotations.closeQuotation(a, id, 'expired'), then: self },

  'payment.record': { run: (a, _, f) => payments.recordPayment(a, f, f.get('evidence')), then: go('/internal/payments/'), message: 'Pembayaran dicatat (menunggu verifikasi).' },
  'payment.decide': { run: (a, id, f) => payments.decidePayment(a, id, f), then: self },
  'invoice.issue': { run: (a, id, f) => invoices.issueInvoice(a, id, f), then: self, message: 'Invoice diterbitkan.' },
  'invoice.void': { run: (a, id, f) => invoices.voidInvoice(a, id, f), then: self, message: 'Invoice dibatalkan.' },
  'receipt.issue': { run: (a, id) => invoices.issueReceipt(a, id), then: self, message: 'Kwitansi diterbitkan.' },

  'plan.save': { run: (a, id, f) => maintenance.savePlan(a, id, f), then: self, message: 'Paket disimpan.' },
  'plan.publish': { run: (a, id) => maintenance.setPlanStatus(a, id, 'published'), then: self, publicChange: true },
  'plan.draft': { run: (a, id) => maintenance.setPlanStatus(a, id, 'draft'), then: self, publicChange: true },
  'plan.retire': { run: (a, id) => maintenance.setPlanStatus(a, id, 'retired'), then: self, publicChange: true },
  'contract.create': { run: (a, _, f) => maintenance.createContract(a, f), then: r => `/internal/maintenance/contracts/${r.id}/` },
  'contract.usage': { run: (a, id, f) => maintenance.logUsage(a, id, f), then: self, message: 'Pemakaian dicatat.' },
  'contract.ended': { run: (a, id) => maintenance.setContractStatus(a, id, 'ended'), then: self },
  'contract.cancelled': { run: (a, id) => maintenance.setContractStatus(a, id, 'cancelled'), then: self },

  'policy.create': { run: a => admin.createPolicyDraft(a), then: r => `/internal/policies/${r.id}/` },
  'policy.save': { run: (a, id, f) => admin.savePolicyDraft(a, id, f), then: self, message: 'Kebijakan disimpan.' },
  'policy.activate': { run: (a, id) => admin.activatePolicy(a, id), then: self },
  'settings.save': { run: (a, _, f) => admin.saveSettings(a, f), then: self, message: 'Pengaturan disimpan.' },
  'member.update': { run: (a, id, f) => admin.updateMember(a, id, f), then: self, message: 'Peran diperbarui.' },
  'member.deactivate': { run: (a, id) => admin.deactivateMember(a, id), then: self },
  'invite.create': { run: (a, _, f) => auth.createInvite(a, { email: f.get('email'), role: f.get('role') }), then: self, reveal: r => ({ inviteToken: r.token, inviteExpires: String(r.expiresAt) }) },
  'invite.revoke': { run: (a, id) => auth.revokeInvite(a, id), then: self },
  'session.revoke': { run: (a, id) => auth.revokeSession(a, id), then: self },
  'sessions.revoke_others': { run: a => auth.revokeAllSessions(a, a.userId, { exceptCurrent: true }), then: self, message: 'Sesi lain dicabut.' },
  'member.sessions.revoke': { run: (a, id) => auth.revokeAllSessions(a, id), then: self, message: 'Semua sesi pengguna dicabut.' },
  'account.password': { run: (a, _, f) => auth.changePassword(a, { current: f.get('current'), next: f.get('next') }), then: self, message: 'Password diganti. Sesi lain dicabut.' },
  'mfa.start': { run: a => auth.startMfaEnrollment(a), then: self, reveal: r => ({ mfaSecret: r.secret, mfaUri: r.uri }) },
  'mfa.confirm': { run: (a, _, f) => auth.confirmMfaEnrollment(a, f.get('code')), then: self, message: 'MFA aktif.' },
  'mfa.disable': { run: (a, _, f) => auth.disableMfa(a, f.get('password')), then: self, message: 'MFA dinonaktifkan.' },
};

function failure(e) {
  const mapped = mapDbError(e);
  if (isDomainError(mapped)) return { error: mapped.message, status: mapped.status };
  console.error('[portal action]', e);
  return { error: 'Terjadi kesalahan di server. Perubahan tidak disimpan.', status: 500 };
}

async function sameOrigin() {
  // Server Actions already compare Origin with Host; this keeps the guarantee explicit.
  const h = await headers();
  const origin = h.get('origin');
  const host = h.get('x-forwarded-host') || h.get('host');
  if (origin && host && new URL(origin).host !== host) throw unauthenticated('Permintaan lintas origin ditolak.');
}

export async function portalAction(op, id, formData) {
  const def = Object.hasOwn(ops, op) ? ops[op] : null;
  if (!def) return { error: 'Tindakan tidak dikenal.' };
  let result, target;
  try {
    await sameOrigin();
    const actor = await currentActor();
    if (!actor) return { error: 'Sesi berakhir. Login ulang.', status: 401 };
    result = await def.run(actor, id, formData instanceof FormData ? formData : new FormData());
    target = def.then(result, id);
  } catch (e) {
    return failure(e);
  }
  revalidatePath('/internal', 'layout');
  if (def.publicChange) { revalidatePath('/pricing/'); revalidatePath('/id/pricing/'); }
  if (target) redirect(target);
  return { ok: true, message: def.message ?? 'Tersimpan.', ...(def.reveal ? def.reveal(result) : {}) };
}

// ---------- authentication ----------

export async function loginAction(formData) {
  let outcome;
  try {
    await sameOrigin();
    outcome = await auth.authenticate({ email: formData.get('email'), password: formData.get('password'), ip: await clientIp(), userAgent: (await headers()).get('user-agent') });
  } catch (e) { return failure(e); }
  if (outcome.mfaRequired) { await setMfaCookie(outcome.token); redirect('/internal/login/?step=mfa'); }
  await setSessionCookie(outcome.token);
  redirect('/internal/');
}

export async function mfaAction(formData) {
  let outcome;
  try {
    await sameOrigin();
    outcome = await auth.completeMfa({ token: await readMfaCookie(), code: formData.get('code'), ip: await clientIp() });
  } catch (e) { return failure(e); }
  await clearAuthCookies();
  await setSessionCookie(outcome.token);
  redirect('/internal/');
}

export async function acceptInviteAction(token, formData) {
  let outcome;
  try {
    await sameOrigin();
    if (formData.get('password') !== formData.get('confirm')) return { error: 'Konfirmasi password tidak sama.' };
    outcome = await auth.acceptInvite({ token, name: formData.get('name'), password: formData.get('password'), ip: await clientIp(), userAgent: (await headers()).get('user-agent') });
  } catch (e) { return failure(e); }
  await setSessionCookie(outcome.token);
  redirect('/internal/account/?welcome=1');
}

export async function logoutAction() {
  await auth.logout(await sessionToken());
  await clearAuthCookies();
  redirect('/internal/login/');
}
