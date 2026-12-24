import { notFound } from 'next/navigation';
import { requirePage } from '../../../../../../server/session.js';
import { invoiceDocument } from '../../../../../../server/domain/invoices.js';
import { Money, Pct, DateText } from '../../../../../../components/portal/ui.jsx';
import { PrintButton } from '../../../../../../components/portal/print-button.jsx';
import { terbilang } from '../../../../../../lib/commercial/money.js';

export const metadata = { title: 'Invoice' };
const miss = e => (e?.status === 404 || e?.status === 403 ? notFound() : Promise.reject(e));
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

// Client-facing invoice, rendered only from the snapshot frozen at issue.
export default async function InvoicePrint({ params }) {
  const actor = await requirePage('invoices.read');
  const { id } = await params;
  const inv = await invoiceDocument(actor, id).catch(miss);
  const d = inv.snapshot;
  const tax = d.tax ?? {};
  return (
    <div className="doc-page">
      <div className="doc-toolbar">
        <a href="/internal/invoices/">← Kembali ke invoice</a>
        <PrintButton />
      </div>
      <article className="doc">
        {inv.status === 'void' && <div className="watermark">DIBATALKAN — {inv.void_reason}</div>}
        <header className="doc-head">
          <div>
            <div className="doc-brand">{d.issuer.logo}</div>
            <p><strong>{d.issuer.legal_name || d.issuer.display_name}</strong>{d.issuer.legal_name && d.issuer.display_name && d.issuer.display_name !== d.issuer.legal_name && <span className="muted"> ({d.issuer.display_name})</span>}</p>
            {d.issuer.address && <p className="pre">{d.issuer.address}</p>}
            <p>{[d.issuer.tax_id && `NPWP ${d.issuer.tax_id}`, d.issuer.email, d.issuer.phone].filter(Boolean).join(' · ')}</p>
          </div>
          <dl className="facts doc-meta">
            <dt>Invoice</dt><dd><strong>{d.number}</strong></dd>
            <dt>Tanggal</dt><dd><DateText value={d.issue_date} /></dd>
            <dt>Jatuh tempo</dt><dd><DateText value={d.due_date} /></dd>
            <dt>Status</dt><dd>{inv.status === 'paid' ? 'Lunas' : inv.status === 'void' ? 'Dibatalkan' : 'Belum lunas'}</dd>
          </dl>
        </header>

        <div className="doc-parties">
          <div>
            <h2>Ditagihkan kepada</h2>
            {d.client && <><p><strong>{d.client.legal_name || d.client.name}</strong></p>
              {d.client.address && <p className="pre">{d.client.address}</p>}
              {d.client.tax_id && <p>NPWP {d.client.tax_id}</p>}</>}
          </div>
          {d.contact?.name && <div>
            <h2>Kontak penagihan</h2>
            <p>{d.contact.name}{d.contact.title && `, ${d.contact.title}`}</p>
            <p>{[d.contact.email, d.contact.phone].filter(Boolean).join(' · ')}</p>
          </div>}
        </div>

        <h1>Invoice</h1>
        <p className="muted">Berdasarkan quotation {d.quotation.number} revisi {d.quotation.revision} — {d.quotation.title}</p>

        <table>
          <thead><tr><th>Deskripsi</th><th className="r">%</th><th className="r">Jumlah</th></tr></thead>
          <tbody>
            <tr>
              <td><strong>{d.milestone.label}</strong>{d.milestone.trigger && <div className="muted">{d.milestone.trigger}</div>}
                <div className="muted">Nilai quotation: <Money value={d.quotation.total} /></div></td>
              <td className="r"><Pct bp={d.milestone.percent_bp} /></td>
              <td className="r"><Money value={d.amount} /></td>
            </tr>
          </tbody>
          <tfoot>
            {tax.status === 'pkp' ? <>
              <tr><td colSpan={2} className="r">Dasar pengenaan pajak</td><td className="r"><Money value={d.amount - tax.amount} /></td></tr>
              <tr><td colSpan={2} className="r">{tax.label} {(tax.rate_bp ?? 0) / 100}%</td><td className="r"><Money value={tax.amount} /></td></tr>
            </> : tax.status === 'non_pkp' ? <tr><td colSpan={2} className="r">Tidak dikenakan PPN (non-PKP)</td><td className="r">—</td></tr> : null}
            <tr><td colSpan={2} className="r"><strong>Total tagihan (IDR)</strong></td><td className="r"><strong><Money value={d.amount} /></strong></td></tr>
          </tfoot>
        </table>
        <p><strong>Terbilang:</strong> {cap(terbilang(d.amount))}</p>

        {d.issuer.payment_instructions && <><h2>Cara pembayaran</h2><p className="pre">{d.issuer.payment_instructions}</p></>}
        <p className="doc-foot muted">Mohon cantumkan nomor invoice {d.number} pada keterangan transfer. Pembayaran dianggap diterima setelah dana masuk diverifikasi.</p>
      </article>
    </div>
  );
}
