import 'server-only';
import { connection } from 'next/server';

export async function publicJson(request, load) {
  await connection();
  const locale = new URL(request.url).searchParams.get('locale') === 'id' ? 'id' : 'en';
  try {
    return Response.json({ locale, ...(await load(locale)) });
  } catch (e) {
    console.error('[public api]', e.code || e.message);
    return Response.json({ error: { code: 'unavailable', message: 'Catalogue unavailable' } }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
}
