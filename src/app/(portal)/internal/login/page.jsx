import { redirect } from 'next/navigation';
import { ActionForm, Submit } from '../../../../components/portal/action-form.jsx';
import { loginAction, mfaAction } from '../actions.js';
import { currentActor, readMfaCookie } from '../../../../server/session.js';
import { databaseMode } from '../../../../server/db.js';

export const metadata = { title: 'Login staf' };

export default async function Login({ searchParams }) {
  const { step } = await searchParams;
  if (databaseMode() === 'unconfigured') {
    return <main className="auth"><div className="auth-card"><p className="brand">MERAPHI</p><h1>Portal belum dikonfigurasi</h1><p>Database server belum diatur. Lihat docs/COMMERCIAL_DEPLOYMENT.md.</p></div></main>;
  }
  if (await currentActor()) redirect('/internal/');
  const mfa = step === 'mfa' && Boolean(await readMfaCookie());
  return (
    <main className="auth" id="main">
      <div className="auth-card">
        <p className="brand">MERAPHI</p>
        <h1>{mfa ? 'Verifikasi dua langkah' : 'Login staf'}</h1>
        {mfa ? (
          <ActionForm action={mfaAction}>
            <div className="field"><label htmlFor="code">Kode authenticator (6 digit)</label>
              <input id="code" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,7}" required autoFocus /></div>
            <Submit>Verifikasi</Submit>
            <p className="hint"><a href="/internal/login/">Kembali ke login</a></p>
          </ActionForm>
        ) : (
          <ActionForm action={loginAction}>
            <div className="field"><label htmlFor="email">Email</label><input id="email" name="email" type="email" autoComplete="username" required autoFocus /></div>
            <div className="field"><label htmlFor="password">Password</label><input id="password" name="password" type="password" autoComplete="current-password" required /></div>
            <Submit>Masuk</Submit>
            <p className="hint">Akses hanya dengan undangan. Tidak ada pendaftaran publik.</p>
          </ActionForm>
        )}
      </div>
    </main>
  );
}
