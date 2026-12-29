import Header from './header';
import PheraPreview from './phera-preview';
import Motion from './motion';
import Analytics from './analytics';
import {copy,contactEmail,contactHref}from'../lib/content';
import {pathFor}from'../lib/slugs';
import {categories}from'../lib/projects';
import {analytics}from'../lib/analytics';
import {detailLabels}from'../lib/pages';
import {visibleArticles}from'../lib/insights';
import media from'../lib/media.json';
import{sources}from'../lib/pictures';
// Pieces shared by every public page.
/** Only the named texts, so client components do not carry the whole copy file to the browser. */
export const pick=(t,keys)=>Object.fromEntries(keys.map(k=>[k,t[k]]));
export const coverOf=(id,locale)=>id==='phera'?media.phera.covers[locale][0]:media[id].thumbnail??media[id].cover;
export const contactLink=(locale,service,area)=>pathFor(locale,'contact')+'?'+new URLSearchParams({service,...(area!==undefined?{area:String(area)}:{})});
export function Footer({locale}){const t=copy[locale];return <footer className="site-footer"><div className="footer-top"><p>{t.footerLine}<br/><span>{t.footerNote}</span></p><div><a href={contactHref}>{contactEmail}</a><a href={pathFor(locale,'concepts')}>{t.nav.concepts}</a><a href={pathFor(locale,'solutions')}>{detailLabels[locale].solutions}</a>{visibleArticles.length>0&&<a href={pathFor(locale,'insights')}>{detailLabels[locale].insights}</a>}<a href={pathFor(locale,'contact')}>{t.nav.contact}</a><a href={pathFor(locale,'privacy')}>{t.privacy}</a></div></div><div className="footer-wordmark" aria-hidden="true">MERAPHI<span>↗︎</span></div><div className="footer-bottom"><span>© {new Date().getFullYear()} Meraphi Software Studio</span><a href={pathFor(locale,'locations/lampung')}>{t.location}</a></div></footer>;}
export function Shell({locale,route='',children}){return <><Header locale={locale} route={route} t={pick(copy[locale],['skip','menu','close','language','nav'])}/><main id="main">{children}</main><Footer locale={locale}/><Motion/>{analytics&&<Analytics {...analytics} locale={locale} route={route}/>}</>;}
export function Button({href,children,variant='dark',external=false}){return <a className={'button button-'+variant} href={href} {...(external?{target:'_blank',rel:'noopener noreferrer'}:{})}>{children}<span aria-hidden="true">↗︎</span></a>;}
export function ArrowLink({href,children,external=false}){return <a className="inline-link" href={href} {...(external?{target:"_blank",rel:"noopener noreferrer"}:{})}>{children}<span aria-hidden="true">↗︎</span></a>;}
export function ProjectCard({project:p,locale,heading='h3'}){const Heading=heading,image=media[p.id].thumbnail??media[p.id].cover;return <a className="work-card" href={pathFor(locale,'work/'+p.id)}><figure data-morph="" className={'work-image '+(p.id==='phera'?'is-poster':'')} style={{'--project-color':p.accent}}>{p.id==='phera'?<PheraPreview locale={locale} media={media.phera} mode="poster"/>:<img {...sources(image,'(max-width:720px) 100vw, 740px')} width={image.width} height={image.height} alt={p.name+' / '+p.summary[locale]} loading="lazy"/>}<span className="image-open" aria-hidden="true">↗︎</span></figure><div className="work-card-title"><Heading>{p.name}</Heading><span>{categories[locale][p.category]}</span></div><p>{p.summary[locale]}</p></a>;}
export function ContactStrip({locale,title,body,label,href}){const t=copy[locale];return <section className="contact-strip"><h2>{title??t.ctaTitle}</h2><div><p>{body??t.ctaBody}</p><Button href={href??pathFor(locale,'contact')}>{label??t.ctaLink}</Button></div></section>;}
export function Faq({title,items}){return <section className="faq-section section-block"><h2>{title}</h2><div>{items.map(([q,a])=><details key={q}><summary>{q}<span aria-hidden="true">+</span></summary><p>{a}</p></details>)}</div></section>;}
