import { requirePage } from '../../../../../server/session.js';
import { can } from '../../../../../server/rbac.js';
import { listPolicies } from '../../../../../server/domain/admin.js';
import { PageHeader, Status, Notice, DateText, Pct, Empty } from '../../../../../components/portal/ui.jsx';
import { ActionForm, Submit } from '../../../../../components/portal/action-form.jsx';
import { portalAction } from '../../actions.js';

export const metadata = { title: 'Kebijakan komersial' };

export default async function Policies() {
  const actor = await requirePage('policies.read');
  const rows = await listPolicies(actor);
  const active = rows.find(r => r.status === 'active');
  return (
    <>
      <PageHeader crumbs={[['Dashboard', '/internal/'], ['Kebijakan']]} title="Kebijakan komersial" meta="Margin, diskon, termin pembayaran, garansi dan syarat.">
        {can(actor, 'policies.manage') && <ActionForm action={portalAction.bind(null, 'policy.create', null)}><Submit>Buat / buka draft</Submit></ActionForm>}
      </PageHeader>
      {!active && <Notice tone="warn" title="Belum ada kebijakan aktif.">Nilai seed (margin target 30%, minimum 20%, rentang diskon) adalah usulan. Quotation tidak dapat disetujui sampai owner mengaktifkan kebijakan.</Notice>}
      {rows.length ? (
        <div className="table-wrap"><table className="cards">
          <thead><tr><th>Versi</th><th>Status</th><th className="r">Margin target</th><th className="r">Margin minimum</th><th className="r">Garansi</th><th>Disahkan</th></tr></thead>
          <tbody>{rows.map(r => (
            <tr key={r.id}>
              <td data-label="Versi"><a href={`/internal/policies/${r.id}/`}>v{r.version}</a></td>
              <td data-label="Status"><Status value={r.status} /></td>
              <td data-label="Target" className="r"><Pct bp={r.target_margin_bp} /></td>
              <td data-label="Minimum" className="r"><Pct bp={r.minimum_margin_bp} /></td>
              <td data-label="Garansi" className="r">{r.warranty_days} hari</td>
              <td data-label="Disahkan">{r.approved_by_name ? <>{r.approved_by_name}, <DateText value={r.approved_at} /></> : '—'}</td>
            </tr>))}</tbody>
        </table></div>
      ) : <Empty>Belum ada kebijakan.</Empty>}
    </>
  );
}
