import { requirePage } from '../../../../../server/session.js';
import { listAudit } from '../../../../../server/domain/admin.js';
import { PageHeader, DateText, Empty } from '../../../../../components/portal/ui.jsx';

export const metadata = { title: 'Audit log' };
const ENTITIES = ['', 'quotation', 'proposal', 'estimate', 'service', 'service_version', 'rate_card', 'cost_rate_version', 'commercial_policy', 'payment_record', 'client', 'maintenance_plan', 'maintenance_contract', 'membership', 'invite', 'user', 'session', 'org_settings'];

export default async function Audit({ searchParams }) {
  const actor = await requirePage('audit.read');
  const sp = await searchParams;
  const entity = ENTITIES.includes(sp.entity) ? sp.entity : '';
  const page = Math.max(1, Number.parseInt(sp.page, 10) || 1);
  const { rows, hasNext } = await listAudit(actor, { entity, page: String(page) });
  const link = p => `/internal/audit/?${new URLSearchParams({ ...(entity ? { entity } : {}), page: String(p) })}`;
  return (
    <>
      <PageHeader crumbs={[['Dashboard', '/internal/'], ['Audit log']]} title="Audit log" meta="Aktor, aksi, entitas, versi dan waktu (WIB). Nilai sensitif disamarkan." />
      <form className="filter-form" method="get">
        <div className="field"><label htmlFor="entity">Entitas</label>
          <select id="entity" name="entity" defaultValue={entity}>{ENTITIES.map(e => <option key={e} value={e}>{e || 'Semua'}</option>)}</select></div>
        <button className="btn btn-secondary" type="submit">Filter</button>
      </form>
      {rows.length ? (
        <div className="table-wrap"><table className="cards">
          <thead><tr><th>Waktu</th><th>Aktor</th><th>Aksi</th><th>Entitas</th><th className="r">Versi</th><th>Perubahan</th></tr></thead>
          <tbody>{rows.map(r => (
            <tr key={r.id}>
              <td data-label="Waktu"><DateText value={r.created_at} time /></td>
              <td data-label="Aktor">{r.actor_name ?? <span className="muted">sistem</span>}{r.ip ? <><br /><span className="muted">{r.ip}</span></> : null}</td>
              <td data-label="Aksi"><code>{r.action}</code></td>
              <td data-label="Entitas">{r.entity_type}{r.entity_id ? <><br /><span className="muted">{String(r.entity_id).slice(0, 8)}</span></> : null}</td>
              <td data-label="Versi" className="r">{r.entity_version ?? '—'}</td>
              <td data-label="Perubahan">{(r.before || r.after) ? (
                <details><summary>Lihat</summary>
                  {r.before && <><strong>Sebelum</strong><pre className="json">{JSON.stringify(r.before, null, 1)}</pre></>}
                  {r.after && <><strong>Sesudah</strong><pre className="json">{JSON.stringify(r.after, null, 1)}</pre></>}
                </details>) : '—'}</td>
            </tr>))}</tbody>
        </table></div>
      ) : <Empty>Tidak ada kejadian.</Empty>}
      <nav className="pager" aria-label="Halaman audit">
        {page > 1 && <a className="btn btn-secondary" href={link(page - 1)}>← Lebih baru</a>}
        <span className="muted">Halaman {page}</span>
        {hasNext && <a className="btn btn-secondary" href={link(page + 1)}>Lebih lama →</a>}
      </nav>
    </>
  );
}
