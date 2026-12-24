import { notFound } from 'next/navigation';
import { requirePage } from '../../../../../../server/session.js';
import { proposalDocument, PROPOSAL_SECTIONS } from '../../../../../../server/domain/proposals.js';
import { DateText } from '../../../../../../components/portal/ui.jsx';
import { PrintButton } from '../../../../../../components/portal/print-button.jsx';

export const metadata = { title: 'Dokumen proposal' };
const miss = e => (e?.status === 404 || e?.status === 403 ? notFound() : Promise.reject(e));

// Client-facing solution document: text sections only, no internal costing.
export default async function ProposalPrint({ params, searchParams }) {
  const actor = await requirePage('portal.access');
  const { id } = await params;
  const { version } = await searchParams;
  const { proposal: p, doc, draft } = await proposalDocument(actor, id, typeof version === 'string' && version ? version : null).catch(miss);
  const sections = PROPOSAL_SECTIONS.filter(([k]) => doc.sections?.[k]?.trim());
  return (
    <div className="doc-page">
      <div className="doc-toolbar">
        <a href={`/internal/proposals/${p.id}/`}>← Kembali ke proposal</a>
        <PrintButton />
      </div>
      <article className="doc">
        {draft && <div className="watermark">DRAFT — bukan dokumen resmi</div>}
        <header className="doc-head">
          <div className="doc-brand">MERAPHI</div>
          <dl className="facts doc-meta">
            <dt>Proposal</dt><dd><strong>{p.number}</strong></dd>
            <dt>Versi</dt><dd>{doc.version}</dd>
            {p.valid_until && <><dt>Berlaku s.d.</dt><dd><DateText value={p.valid_until} /></dd></>}
          </dl>
        </header>
        <p className="muted">Untuk: <strong>{doc.client?.legal_name || doc.client?.name}</strong></p>
        <h1>{doc.title}</h1>
        {sections.length === 0 && <p className="muted">Belum ada isi.</p>}
        {sections.map(([key, label]) => (
          <section key={key}><h2>{label}</h2><p className="pre">{doc.sections[key]}</p></section>
        ))}
        <p className="muted doc-foot">Proposal ini adalah dokumen solusi, bukan invoice atau kontrak. Nilai dan syarat yang mengikat tercantum pada quotation dan kontrak.</p>
      </article>
    </div>
  );
}
