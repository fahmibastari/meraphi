import { redirect } from 'next/navigation';
import { currentActor } from '../../../../server/session.js';
import { can, canAny, ROLE_LABELS } from '../../../../server/rbac.js';
import { NavLinks } from '../../../../components/portal/nav.jsx';
import { logoutAction } from '../actions.js';

// Shell only. Each page and every Server Action re-checks the session and permission itself.
export default async function AppLayout({ children }) {
  const actor = await currentActor();
  if (!actor) redirect('/internal/login/');
  const items = [
    ['Dashboard', '/internal/', true],
    ['Pesan masuk', '/internal/enquiries/', can(actor, 'enquiries.read')],
    ['Outreach', '/internal/outreach/', can(actor, 'outreach.manage')],
    ['Layanan & harga', '/internal/services/', can(actor, 'services.read')],
    ['Rate card', '/internal/rate-cards/', can(actor, 'rates.read')],
    ['Cost rate', '/internal/cost-rates/', can(actor, 'costs.read')],
    ['Client', '/internal/clients/', can(actor, 'clients.read')],
    ['Estimate', '/internal/estimates/', can(actor, 'estimates.read')],
    ['Proposal', '/internal/proposals/', canAny(actor, 'docs.read', 'docs.read.limited')],
    ['Quotation', '/internal/quotations/', canAny(actor, 'docs.read', 'docs.read.limited')],
    ['Maintenance', '/internal/maintenance/', can(actor, 'maintenance.read')],
    ['Pembayaran', '/internal/payments/', can(actor, 'payments.read')],
    ['Invoice & kwitansi', '/internal/invoices/', can(actor, 'invoices.read')],
    ['Kebijakan', '/internal/policies/', can(actor, 'policies.read')],
    ['Audit log', '/internal/audit/', can(actor, 'audit.read')],
    ['Pengaturan', '/internal/settings/', can(actor, 'settings.manage')],
    ['Akun saya', '/internal/account/', true],
  ].filter(i => i[2]);
  const foot = (
    <div className="side-foot">
      <strong>{actor.name}</strong>{ROLE_LABELS[actor.role]}{!actor.totpEnabled && <> · <a href="/internal/account/">MFA belum aktif</a></>}
      <form action={logoutAction}><button className="linkish" type="submit">Keluar</button></form>
    </div>
  );
  return (
    <>
      <a className="skip" href="#main">Lewati ke konten</a>
      <div className="shell">
        <aside className="side" aria-label="Navigasi portal">
          <a className="brand" href="/internal/">MERAPHI</a>
          <p className="brand-sub">Portal komersial internal</p>
          <nav aria-label="Menu portal"><NavLinks items={items} /></nav>
          {foot}
        </aside>
        <details className="mobile-bar">
          <summary><span className="brand">MERAPHI</span><span>Menu</span></summary>
          <nav aria-label="Menu portal (mobile)"><NavLinks items={items} /></nav>
          {foot}
        </details>
        <main className="main" id="main">{children}</main>
      </div>
    </>
  );
}
