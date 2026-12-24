import { notFound } from 'next/navigation';
import { requirePage } from '../../../../../../server/session.js';
import { quotationDocument } from '../../../../../../server/domain/quotations.js';
import { Money, Pct, DateText } from '../../../../../../components/portal/ui.jsx';
import { PrintButton } from '../../../../../../components/portal/print-button.jsx';
import { formatHours } from '../../../../../../lib/commercial/money.js';
import { CHANNEL_LABELS } from '../../../../../../components/portal/labels.js';

export const metadata = { title: 'Dokumen quotation' };
const miss = e => (e?.status === 404 || e?.status === 403 ? notFound() : Promise.reject(e));

function taxText(t) {
  if (t.tax_status === 'pkp') return `${t.tax_label} ${(t.tax_rate_bp ?? 0) / 100}%`;
  if (t.tax_status === 'non_pkp') return 'Tidak dikenakan PPN (non-PKP)';
  return 'Pajak: status belum dikonfigurasi';
}

// Client-facing document. Rendered from the frozen issue snapshot; never includes internal cost, margin or notes.
export default async function QuotationPrint({ params }) {
  const actor = await requirePage('portal.access');
  const { id } = await params;
  const { quotation: q, doc, draft, acceptance } = await quotationDocument(actor, id).catch(miss);
  const t = doc.totals;
  return (
    <div className="doc-page">
      <div className="doc-toolbar">
        <a href={`/internal/quotations/${q.id}/`}>← Kembali ke quotation</a>
        <PrintButton />
      </div>
      <article className="doc">
        {draft && <div className="watermark">DRAFT — bukan dokumen resmi</div>}
        <header className="doc-head">
          <div>
            <div className="doc-brand">{doc.issuer.logo}</div>
            <p><strong>{doc.issuer.legal_name || doc.issuer.display_name}</strong>{!doc.issuer.legal_name && <span className="muted"> (identitas legal belum dikonfigurasi)</span>}</p>
            {doc.issuer.address && <p className="pre">{doc.issuer.address}</p>}
            <p>{[doc.issuer.tax_id && `NPWP ${doc.issuer.tax_id}`, doc.issuer.email, doc.issuer.phone].filter(Boolean).join(' · ')}</p>
          </div>
          <dl className="facts doc-meta">
            <dt>Quotation</dt><dd><strong>{doc.number}</strong></dd>
            <dt>Revisi</dt><dd>{doc.revision}</dd>
            <dt>Tanggal</dt><dd>{doc.issue_date ? <DateText value={doc.issue_date} /> : '—'}</dd>
            <dt>Berlaku s.d.</dt><dd>{doc.expiry_date ? <DateText value={doc.expiry_date} /> : '—'}</dd>
          </dl>
        </header>

        <div className="doc-parties">
          <div>
            <h2>Kepada</h2>
            <p><strong>{doc.client.legal_name || doc.client.name}</strong></p>
            {doc.client.address && <p className="pre">{doc.client.address}</p>}
            {doc.client.tax_id && <p>NPWP {doc.client.tax_id}</p>}
          </div>
          {doc.contact?.name && <div>
            <h2>Kontak penagihan</h2>
            <p>{doc.contact.name}{doc.contact.title && `, ${doc.contact.title}`}</p>
            <p>{[doc.contact.email, doc.contact.phone].filter(Boolean).join(' · ')}</p>
          </div>}
        </div>

        <h1>{doc.title}</h1>
        {doc.scope_reference && <p className="muted">Referensi scope: {doc.scope_reference}</p>}

        <table>
          <thead><tr><th>#</th><th>Deskripsi</th><th className="r">Qty</th><th>Unit</th><th className="r">Harga satuan</th><th className="r">Jumlah</th></tr></thead>
          <tbody>{doc.lines.map((l, i) => (
            <tr key={i}>
              <td>{i + 1}</td>
              <td><strong>{l.description}</strong>{l.detail && <div className="pre muted">{l.detail}</div>}</td>
              <td className="r">{formatHours(l.qty_c)}</td><td>{l.unit}</td>
              <td className="r"><Money value={l.unit_price} /></td><td className="r"><Money value={l.amount} /></td>
            </tr>))}</tbody>
          <tfoot>
            <tr><td colSpan={5} className="r">Subtotal</td><td className="r"><Money value={t.list_subtotal} /></td></tr>
            {t.discount_amount > 0 && <tr><td colSpan={5} className="r">Diskon <Pct bp={t.discount_bp} /></td><td className="r">− <Money value={t.discount_amount} /></td></tr>}
            <tr><td colSpan={5} className="r">Harga net</td><td className="r"><Money value={t.net} /></td></tr>
            <tr><td colSpan={5} className="r">{taxText(t)}</td><td className="r"><Money value={t.tax} /></td></tr>
            <tr><td colSpan={5} className="r">Total ({t.currency})</td><td className="r"><Money value={t.total} /></td></tr>
          </tfoot>
        </table>

        <h2>Jadwal pembayaran</h2>
        <table>
          <thead><tr><th>Termin</th><th>Pemicu</th><th className="r">%</th><th className="r">Jumlah</th></tr></thead>
          <tbody>{doc.milestones.map((m, i) => (
            <tr key={i}><td>{m.label}</td><td>{m.trigger}</td><td className="r"><Pct bp={m.percent_bp} /></td><td className="r"><Money value={m.amount} /></td></tr>
          ))}</tbody>
        </table>

        {doc.warranty && <><h2>Garansi</h2><p className="pre">{doc.warranty}</p></>}
        {doc.exclusions && <><h2>Di luar penawaran</h2><p className="pre">{doc.exclusions}</p></>}
        {doc.terms && <><h2>Syarat & ketentuan</h2><p className="pre">{doc.terms}</p></>}

        <section className="doc-accept">
          <h2>Persetujuan</h2>
          <p>{doc.consent_text}</p>
          {acceptance ? (
            <p>Disetujui oleh <strong>{acceptance.actor_name}</strong>{acceptance.actor_title && `, ${acceptance.actor_title}`} pada <DateText value={acceptance.accepted_at} /> melalui {CHANNEL_LABELS[acceptance.channel] ?? acceptance.channel} (revisi {acceptance.revision}).</p>
          ) : (
            <div className="sign-lines">
              <div><span>Nama & jabatan</span></div>
              <div><span>Tanggal</span></div>
              <div><span>Tanda tangan</span></div>
            </div>
          )}
          <p className="muted">Catatan persetujuan ini bukan tanda tangan elektronik tersertifikasi.</p>
        </section>
      </article>
    </div>
  );
}
