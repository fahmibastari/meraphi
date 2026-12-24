import 'server-only';
import { cookies, headers } from 'next/headers';
import { redirect, notFound } from 'next/navigation';
import { cache } from 'react';
import { resolveSession, SESSION_HOURS } from './auth.js';
import { can } from './rbac.js';
import { SESSION_COOKIE, MFA_COOKIE } from '../lib/session-cookie.js';

export async function clientIp() {
  const h = await headers();
  return (h.get('x-forwarded-for')?.split(',')[0] || h.get('x-real-ip') || '').trim().slice(0, 64) || null;
}

const cookieOptions = maxAge => ({ httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge });

export async function setSessionCookie(token) {
  (await cookies()).set(SESSION_COOKIE, token, cookieOptions(SESSION_HOURS * 3600));
}
export async function setMfaCookie(token) {
  (await cookies()).set(MFA_COOKIE, token, { ...cookieOptions(600), sameSite: 'strict' });
}
export async function readMfaCookie() { return (await cookies()).get(MFA_COOKIE)?.value ?? null; }
export async function clearAuthCookies() {
  const c = await cookies();
  c.delete(SESSION_COOKIE);
  c.delete(MFA_COOKIE);
}
export async function sessionToken() { return (await cookies()).get(SESSION_COOKIE)?.value ?? null; }

/** Current actor for this request (memoised per render), or null. */
export const currentActor = cache(async () => {
  const token = await sessionToken();
  if (!token) return null;
  return resolveSession(token, { ip: await clientIp() });
});

/** Pages: redirect to login without a session; without the permission the page is inaccessible (404, no existence leak). */
export async function requirePage(permission = 'portal.access') {
  const actor = await currentActor();
  if (!actor) redirect('/internal/login/');
  if (permission && !can(actor, permission)) notFound();
  return actor;
}

/** Domain 403/404 on a page render → the page's not-found UI (no existence leak); other errors propagate. */
export function orNotFound(e) {
  if (e?.status === 404 || e?.status === 403) notFound();
  throw e;
}
