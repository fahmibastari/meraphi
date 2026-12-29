import'./globals.css';
import{Shell}from'../components/site';
import PickLocale from'../components/pick-locale';
export const metadata={title:'Page not found — Meraphi',robots:{index:false,follow:false}};
function Missing({locale,title,body,home,other}){return <Shell locale={locale}><section className="not-found"><p className="page-label">404 / Meraphi</p><h1>{title}</h1><p>{body}</p><div className="actions"><a className="button button-dark" href={locale==='id'?'/id/':'/'}>{home}</a><a className="inline-link" href={locale==='id'?'/':'/id/'} lang={locale==='id'?'en':'id'}>{other}</a></div></section></Shell>;}
export default function GlobalNotFound(){return <html lang="en" suppressHydrationWarning><body suppressHydrationWarning><PickLocale idTitle="Halaman tidak ditemukan — Meraphi"
 en={<Missing locale="en" title={'THIS PAGE\nISN’T HERE.'} body="The page may have moved. Return to the studio or browse the selected work." home="Back to the studio" other="Ke beranda Indonesia"/>}
 id={<Missing locale="id" title={'HALAMAN INI\nTIDAK ADA.'} body="Halamannya mungkin sudah pindah. Kembali ke beranda atau lihat karya pilihan." home="Kembali ke beranda" other="Go to the English site"/>}/></body></html>;}
