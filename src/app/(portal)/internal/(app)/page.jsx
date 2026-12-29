import { requirePage } from '../../../../server/session.js';
import { can } from '../../../../server/rbac.js';
import { dashboard } from '../../../../server/domain/dashboard.js';
import { PageHeader, Stat, Money, DateText, Empty, Notice } from '../../../../components/portal/ui.jsx';

export const metadata = { title: 'Dashboard' };
const TYPE = { quotation: ['Quotation', 'quotations'], proposal: ['Proposal', 'proposals'], estimate: ['Estimate', 'estimates'] };

export default async function Dashboard() {
  const actor = await requirePage('portal.access');
  const d = await dashboard(actor);
  const pending = d.setup.filter(s => !s.done).length;
  return (
    <>
      <PageHeader title="Dashboard komersial" meta={`Halo, ${actor.name}. Semua angka diambil langsung dari data tersimpan.`}>
        {can(actor, 'clients.edit') && <a className="btn" href="/internal/clients/?new=1">+ Client</a>}
        {can(actor, 'estimates.edit') && <a className="btn" href="/internal/estimates/?new=1">+ Estimate</a>}
        {can(actor, 'docs.draft') && <a className="btn" href="/internal/proposals/?new=1">+ Proposal</a>}
        {can(actor, 'docs.draft') && <a className="btn btn-primary" href="/internal/quotations/?new=1">+ Quotation</a>}
      </PageHeader>
      {d.newEnquiries > 0 && <Notice tone="warn"><a href="/internal/enquiries/?status=new">{d.newEnquiries} pesan baru</a> dari form kontak belum dibalas.</Notice>}
      {d.counts && (
        <div className="stats">
          <Stat label="Quotation draft" value={d.counts.draft} href="/internal/quotations/?status=draft" />
          <Stat label="Menunggu approval" value={d.counts.review} href="/internal/quotations/?status=review" />
          <Stat label="Disetujui, belum terbit" value={d.counts.approved} href="/internal/quotations/?status=approved" />
          <Stat label="Terbit" value={d.counts.issued} href="/internal/quotations/?status=issued" note={d.counts.issued_past_expiry ? `${d.counts.issued_past_expiry} lewat masa berlaku` : undefined} />
          {d.outstanding && <Stat label="Saldo outstanding" value={<Money value={d.outstanding.balance} />} href="/internal/payments/" note={`dari pembayaran terverifikasi · ${d.outstanding.awaiting_verification} menunggu verifikasi`} />}
        </div>
      )}
      {pending > 0 && (
        <section className="section">
          <div className="section-head"><h2>Kesiapan sebelum produksi</h2><span className="muted">{d.setup.length - pending}/{d.setup.length} selesai</span></div>
          <ul className="checklist">
            {d.setup.map(s => (
              <li key={s.label} className={s.done ? 'is-done' : ''}>
                <span className="check-mark" aria-hidden="true">{s.done ? '✓' : '○'}</span>
                {s.href ? <a href={s.href}>{s.label}</a> : s.label}
                <span className="sr-only">{s.done ? ' (selesai)' : ' (belum)'}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className="cols">
        <section className="section">
          <div className="section-head"><h2>Menunggu approval</h2></div>
          {d.awaiting.length ? (
            <ul className="plain-list">
              {d.awaiting.map(a => (
                <li key={a.type + a.id}><a href={`/internal/${TYPE[a.type][1]}/${a.id}/`}>{TYPE[a.type][0]} {a.label}</a> — {a.title} <span className="muted">· <DateText value={a.updated_at} /></span></li>
              ))}
            </ul>
          ) : <Empty>Tidak ada dokumen dalam review.</Empty>}
          {can(actor, 'services.read') && d.pendingPublish > 0 && (
            <Notice tone="warn"><a href="/internal/services/">{d.pendingPublish} versi harga layanan</a> menunggu keputusan publish owner.</Notice>
          )}
        </section>
        <section className="section">
          <div className="section-head"><h2>Renewal maintenance (45 hari)</h2></div>
          {d.renewals.length ? (
            <div className="table-wrap"><table className="cards">
              <thead><tr><th>Client</th><th>Paket</th><th>Tanggal</th></tr></thead>
              <tbody>{d.renewals.map(r => (
                <tr key={r.id}><td data-label="Client"><a href={`/internal/maintenance/contracts/${r.id}/`}>{r.client_name}</a></td><td data-label="Paket">{r.plan_name}{r.is_bonus ? ' (bonus)' : ''}</td><td data-label="Tanggal"><DateText value={r.renewal_date ?? r.end_date} /></td></tr>
              ))}</tbody>
            </table></div>
          ) : <Empty>Tidak ada renewal atau akhir kontrak dalam 45 hari.</Empty>}
        </section>
      </div>
    </>
  );
}
