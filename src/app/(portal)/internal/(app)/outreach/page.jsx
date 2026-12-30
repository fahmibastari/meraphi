import { requirePage } from '../../../../../server/session.js';
import { listLeads } from '../../../../../server/domain/outreach.js';
import { can } from '../../../../../server/rbac.js';
import { Notice, PageHeader } from '../../../../../components/portal/ui.jsx';
import Outreach from '../../../../../components/portal/outreach.jsx';
import './outreach.css';

export const metadata = { title: 'Outreach WhatsApp' };

export default async function OutreachPage() {
  const actor = await requirePage('outreach.manage');
  const leads = await listLeads(actor);
  if (!leads?.length) return <>
    <PageHeader title="Outreach WhatsApp" />
    <Notice tone="warn">{leads ? 'Belum ada prospek. Jalankan impor katalog.' : 'Jalankan migrasi database untuk mengaktifkan Outreach.'}</Notice>
  </>;
  return <Outreach initial={leads} owner={can(actor,'settings.manage')} />;
}
