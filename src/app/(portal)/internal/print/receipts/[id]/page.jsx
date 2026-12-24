import { notFound } from 'next/navigation';
import { requirePage } from '../../../../../../server/session.js';
import { receiptDocument } from '../../../../../../server/domain/invoices.js';
import { Money, DateText } from '../../../../../../components/portal/ui.jsx';
import { PrintButton } from '../../../../../../components/portal/print-button.jsx';
import { METHOD_LABELS } from '../../../../../../components/portal/labels.js';
import { terbilang } from '../../../../../../lib/commercial/money.js';

export const metadata = { title: 'Kwitansi' };
const miss = e => (e?.status === 404 || e?.status === 403 ? notFound() : Promise.reject(e));
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

// Client-facing receipt for one verified payment, rendered only from the snapshot frozen at issue.
export default async function ReceiptPrint({ params }) {
  const actor = await requirePage('invoices.read');
  const { id } = await params;
  const r = await receiptDocument(actor, id).catch(miss);
  const d = r.snapshot;
  const payer = d.client ? (d.client.legal_name || d.client.name) : '—';
  return (
    <div className="doc-page">
      <div className="doc-toolbar">
        <a href="/internal/invoices/">← Kembali ke kwitansi</a>
        <PrintButton />
      </div>
      <article className="doc">
        <header className="doc-head">
          <div>
            <div className="doc-brand">{d.issuer.logo}</div>
            <p><strong>{d.issuer.legal_name || d.issuer.display_name}</strong>{d.issuer.legal_name && d.issuer.display_name && d.issuer.display_name !== d.issuer.legal_name && <span className="muted"> ({d.issuer.display_name})</span>}</p>
            {d.issuer.address && <p className="pre">{d.issuer.address}</p>}
            <p>{[d.issuer.tax_id && `NPWP ${d.issuer.tax_id}`, d.issuer.email, d.issuer.phone].filter(Boolean).join(' · ')}</p>
          </div>
          <dl className="facts doc-meta">
            <dt>Kwitansi</dt><dd><strong>{d.number}</strong></dd>
            <dt>Tanggal</dt><dd><DateText value={d.issue_date} /></dd>
            {d.invoice_number && <><dt>Invoice</dt><dd>{d.invoice_number}</dd></>}
          </dl>
        </header>

        <h1>Kwitansi</h1>
        <dl className="facts">
          <dt>Telah diterima dari</dt><dd><strong>{payer}</strong></dd>
          <dt>Uang sejumlah</dt><dd><strong><Money value={d.amount} /></strong></dd>
          <dt>Terbilang</dt><dd>{cap(terbilang(d.amount))}</dd>
          <dt>Untuk pembayaran</dt><dd>{d.milestone_label ? `${d.milestone_label} — ` : ''}quotation {d.quotation.number} revisi {d.quotation.revision} ({d.quotation.title})</dd>
          <dt>Tanggal bayar</dt><dd><DateText value={d.payment.paid_date} /></dd>
          <dt>Metode</dt><dd>{METHOD_LABELS[d.payment.method] ?? d.payment.method}{d.payment.reference && ` · ${d.payment.reference}`}</dd>
        </dl>

        <section className="doc-accept">
          <div className="sign-lines">
            <div><span>Penerima: {d.issuer.legal_name || d.issuer.display_name}</span></div>
            <div><span>Tanggal</span></div>
            <div><span>Tanda tangan</span></div>
          </div>
          <p className="muted">Kwitansi ini diterbitkan setelah dana masuk diverifikasi.</p>
        </section>
      </article>
    </div>
  );
}
