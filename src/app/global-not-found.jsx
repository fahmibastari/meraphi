import'./globals.css';
import{Shell}from'../components/site';
export const metadata={title:'Page not found — Meraphi',robots:{index:false,follow:false}};
export default function GlobalNotFound(){return <html lang="en"><body><Shell locale="en"><section className="not-found"><p className="page-label">404 / Meraphi</p><h1>THIS PAGE<br/>ISN’T HERE.</h1><p>The page may have moved. Return to the studio or browse the selected work.</p><div className="actions"><a className="button button-dark" href="/">Back to the studio</a><a className="inline-link" href="/id/">Ke beranda Indonesia</a></div></section></Shell></body></html>;}
