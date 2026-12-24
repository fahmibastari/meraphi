import { ActionForm, Submit } from '../../../../../components/portal/action-form.jsx';
import { acceptInviteAction } from '../../actions.js';
import { inspectInvite } from '../../../../../server/auth.js';
import { ROLE_LABELS } from '../../../../../server/rbac.js';

export const metadata = { title: 'Terima undangan' };

export default async function Invite({ params }) {
  const { token } = await params;
  const invite = /^[A-Za-z0-9_-]{20,100}$/.test(token) ? await inspectInvite(token) : null;
  return (
    <main className="auth" id="main">
      <div className="auth-card">
        <p className="brand">MERAPHI</p>
        {!invite ? (<><h1>Undangan tidak berlaku</h1><p>Tautan sudah dipakai, dicabut atau kedaluwarsa. Minta undangan baru kepada owner.</p></>) : (
          <>
            <h1>Aktifkan akun</h1>
            <p>{invite.email} · peran <strong>{ROLE_LABELS[invite.role]}</strong></p>
            <ActionForm action={acceptInviteAction.bind(null, token)}>
              <input type="email" name="username" value={invite.email} autoComplete="username" readOnly hidden />
              <div className="field"><label htmlFor="name">Nama</label><input id="name" name="name" autoComplete="name" required minLength={2} /></div>
              <div className="field"><label htmlFor="password">Password (min. 12 karakter)</label><input id="password" name="password" type="password" autoComplete="new-password" minLength={12} required /></div>
              <div className="field"><label htmlFor="confirm">Ulangi password</label><input id="confirm" name="confirm" type="password" autoComplete="new-password" minLength={12} required /></div>
              <Submit>Aktifkan akun</Submit>
            </ActionForm>
          </>
        )}
      </div>
    </main>
  );
}
