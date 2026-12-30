import {Catalog, CatalogLink, Demo} from '../concepts/pages';
import WorkGrid from './work-grid';
import ContactForm from './contact-form';
import Gallery from './gallery';
import PullBack from './pull-back';
import PheraStack from './phera-stack';
import SportaLane from './sporta-lane';
import Founder from './founder';
import {Shell,Button,ProjectCard,ContactStrip,Faq,coverOf,contactLink,pick}from'./parts';
import {DetailPage,SolutionRows}from'./detail';
import {InsightsPage}from'./article';
import {AnalyticsChoice}from'./analytics';
import {JsonLd,PageSchema}from'./structured-data';
import {copy,contactEmail,contactHref}from'../lib/content';
import {pathFor}from'../lib/slugs';
import {projects,portfolio,categories}from'../lib/projects';
import {detailPages,detailLabels,serviceRowPages,solutionKeys,HOME_ROWS}from'../lib/pages';
import {relatedPages}from'../lib/seo';
import {analytics,analyticsText}from'../lib/analytics';
import media from'../lib/media.json';
import{sources}from'../lib/pictures';
export {Shell};
function Masthead({locale,page}){const t=copy[locale],[label,title,body]=t.page[page];return <section className={'page-masthead masthead-'+page}><p className="page-label">{label}</p><h1>{title}</h1><p className="page-intro">{body}</p></section>;}
const SERVICE_PRICING=['website','application','integration','application','support'];
// Home shows names only; the services page adds the picture, description and links to each detail page.
function ServicesIndex({locale,full=false}){
 const t=copy[locale];
 if(!full)return <div className="services-index">{t.serviceList.map((s,i)=>{const href=i<HOME_ROWS?pathFor(locale,serviceRowPages[i][0]):pathFor(locale,'services')+'#service-'+(i+1);return <article key={s.name} className="service-row"><h3><a href={href}>{s.name}</a></h3><a href={href} aria-hidden="true" tabIndex={-1}>↗︎</a></article>;})}</div>;
 return <div className="services-index is-full">{t.serviceList.map((s,i)=><article key={s.name} id={'service-'+(i+1)} className="service-row"><div className="service-name"><h2>{s.name}</h2>{s.project&&<figure className="service-picture"><img {...sources(coverOf(s.project,locale),'(max-width:720px) 100vw, 460px')} width={1600} height={1000} alt="" loading="lazy"/></figure>}</div><div><p>{s.desc}</p><ul>{s.items.map(v=><li key={v}>{v}</li>)}</ul><div className="link-row">{serviceRowPages[i].map(key=><a key={key} className="inline-link" href={pathFor(locale,key)}>{detailPages[key][locale].name}<span aria-hidden="true">↗︎</span></a>)}<a className="inline-link" href={pathFor(locale,s.project?'work/'+s.project:'contact')}>{s.example}<span aria-hidden="true">↗︎</span></a>{SERVICE_PRICING[i]&&<a className="inline-link" href={pathFor(locale,'pricing')+'#pricing-'+SERVICE_PRICING[i]}>{t.pricing.servicesLink}<span aria-hidden="true">↗︎</span></a>}</div></div></article>)}</div>;
}
const wall=locale=>portfolio.map(({id,name})=>({id,name,image:coverOf(id,locale)}));
// On the home page the cards open the product pages; on the products page they jump to the chapter below.
function ProductOverview({locale,home=false}) {
 const t=copy[locale],Name=home?'h3':'h2';
 return <div className="product-overview">{['sporta','phera'].map(id=>{
  const p=projects.find(project=>project.id===id),image=coverOf(id,locale);
  return <a key={id} className="product-overview-card" href={home?pathFor(locale,'products/'+id):'#'+id}>
   <figure data-morph=""><img {...sources(image,'(max-width:720px) 100vw, 660px')} width={image.width} height={image.height} alt={p.name+' / '+p.summary[locale]} loading="lazy"/></figure>
   <div className="product-overview-title"><Name>{p.name}</Name><span aria-hidden="true">↗︎</span></div>
   <p>{p.summary[locale]}</p>
   <p className="product-overview-model">{id==='phera'?t.productPrice+' / '+t.productPriceNote:t.sporta.price+' / '+t.sporta.priceNote}</p>
  </a>;
 })}</div>;
}

// Both products use the same chapter: name, scroll scene, what it does, how to get it.
function ProductChapter({locale,id,color,meta,sub,body,features,price,priceNote,boundary,url,visit,children}) {
 const t=copy[locale],p=projects.find(project=>project.id===id);
 return <section id={id} className="product-chapter wide" style={{'--product-color':color}} aria-labelledby={id+'-name'}>
  <div className="chapter-head"><p className="page-label">{meta}</p><h2 id={id+'-name'}>{p.name}</h2><p>{sub}</p></div>
  {children}
  <div className="product-information">
   <div><p>{body}</p><ul>{features.map(item=><li key={item}>{item}</li>)}</ul></div>
   <div className="product-purchase"><strong>{price}</strong><p>{priceNote}</p><Button href={url} variant="cream" external>{visit}</Button><a className="inline-link" href={pathFor(locale,'products/'+id)}>{detailLabels[locale].productDetails} {p.name}<span aria-hidden="true">↗︎</span></a><a className="inline-link" href={pathFor(locale,'work/'+id)}>{t.productScreens}<span aria-hidden="true">↗︎</span></a><p className="product-boundary">{boundary}</p></div>
  </div>
 </section>;
}

function Home({locale}){const t=copy[locale];return <Shell locale={locale}><PullBack locale={locale} projects={wall(locale)} t={pick(t,['hero','discuss','explore','allWork','film'])}/><section className="selected-work section-block"><div className="section-heading"><div><p className="page-label">{t.selected}</p><h2>{locale==='id'?'DIBANGUN UNTUK\nPEKERJAANNYA.':'BUILT AROUND\nTHE WORK.'}</h2></div><p>{t.workIntro}</p></div><div className="editorial-grid">{['2watuju','sinar-sakti-sampoerna','flamboys','sicater'].map(id=><ProjectCard key={id} locale={locale} project={projects.find(p=>p.id===id)}/>)}</div><div className="section-end"><a className="inline-link" href={pathFor(locale,'work')}>{t.allWork}<span aria-hidden="true">↗︎</span></a><p>{t.workNote}</p></div></section><CatalogLink locale={locale}/><section className="services-home section-block"><div><p className="page-label">{t.nav.services}</p><h2>{t.servicesTitle}</h2><p>{t.servicesLead}</p><div className="link-stack"><a className="inline-link" href={pathFor(locale,'services')}>{t.servicesAll}<span aria-hidden="true">↗︎</span></a><a className="inline-link" href={pathFor(locale,'pricing')}>{t.pricing.servicesLink}<span aria-hidden="true">↗︎</span></a></div></div><ServicesIndex locale={locale}/></section><section className="products-home section-block"><div className="section-heading"><div><p className="page-label">{t.nav.products}</p><h2>{t.productHeading}</h2></div><div><p>{t.productLead}</p><a className="inline-link" href={pathFor(locale,'products')}>{t.productLink}<span aria-hidden="true">↗︎</span></a></div></div><ProductOverview locale={locale} home/></section><ContactStrip locale={locale}/></Shell>;}
function Work({locale}){const t=copy[locale];return <Shell locale={locale} route="work"><Masthead locale={locale} page="work"/><section className="work-archive"><WorkGrid cards={portfolio.map(p=>({id:p.id,name:p.name,category:p.category,accent:p.accent,summary:p.summary[locale],href:pathFor(locale,'work/'+p.id),image:media[p.id].thumbnail??media[p.id].cover}))} phera={media.phera} locale={locale} categories={categories[locale]} labels={{results:t.results,noResults:t.noResults,filter:locale==='id'?'Filter karya':'Filter work'}}/><p className="archive-note">{t.workNote}</p></section><ContactStrip locale={locale}/></Shell>;}
function Products({locale}) {
 const t=copy[locale],pick=(id,keys)=>keys.map(key=>media[id].shots.find(i=>i.label===key||i.src.includes('-'+key+'-')));
 return <Shell locale={locale} route="products">
  <Masthead locale={locale} page="products"/>
  <ProductOverview locale={locale}/>
  <ProductChapter locale={locale} id="sporta" color="#06192b" {...t.sporta} url="https://pakai-sporta.vercel.app/">
   <SportaLane locale={locale} t={t.lane} shots={pick('sporta',['owner','absensi','wali','keuangan'])}/>
  </ProductChapter>
  <ProductChapter locale={locale} id="phera" color="var(--brick)" meta={t.productMeta} sub={t.productSub} body={t.productBody} features={t.productFeatures} price={t.productPrice} priceNote={t.productPriceNote} boundary={t.productBoundary} visit={t.productVisit} url="https://phera-whitelabel.vercel.app">
   <PheraStack t={t.stack} shots={pick('phera',['cashier','dashboard','products','reports','store-settings'])}/>
  </ProductChapter>
  <section className="experiments section-block"><div className="section-heading"><h2>{t.productIndependent}</h2><p>{t.productIndependentBody}</p></div><div className="two-projects">{['duzz','worldofbooth'].map(id=><ProjectCard key={id} locale={locale} project={projects.find(p=>p.id===id)}/>)}</div></section>
  <ContactStrip locale={locale}/>
 </Shell>;
}
function Services({locale}){const t=copy[locale];return <Shell locale={locale} route="services"><Masthead locale={locale} page="services"/><section className="service-detail-list"><ServicesIndex locale={locale} full/></section><section className="reel wide"><div className="reel-stage"><h2>{t.processTitle}</h2><ol>{t.process.map(([title,desc],i)=><li key={title}><span aria-hidden="true">{i+1}</span><h3>{title}</h3><p>{desc}</p></li>)}</ol><div className="reel-line" aria-hidden="true"/></div></section><section className="reel-note"><p>{t.scopeNote}</p><a className="inline-link" href={pathFor(locale,'pricing')}>{t.pricing.servicesLink}<span aria-hidden="true">↗︎</span></a></section><SolutionRows locale={locale} title={detailLabels[locale].solutionsLead} keys={solutionKeys} short/><ContactStrip locale={locale}/></Shell>;}
function Solutions({locale}){
 const l=detailLabels[locale],group=name=>solutionKeys.filter(key=>detailPages[key].group===name);
 return <Shell locale={locale} route="solutions"><Masthead locale={locale} page="solutions"/><SolutionRows locale={locale} title={l.byIndustry} keys={group('industry')}/><SolutionRows locale={locale} title={l.byWork} keys={group('work')}/><ContactStrip locale={locale}/></Shell>;
}
function Studio({locale}){
 const t=copy[locale];
 return <Shell locale={locale} route="studio">
  <Masthead locale={locale} page="studio"/>
  <Founder name={t.studioProfile} alt={t.studioPhotoAlt}>
    <p className="page-label">{t.studioRole}</p>
    <h2 id="founder-name">{t.studioProfile}</h2>
    {t.studioBody.map(p=><p key={p}>{p}</p>)}
    <div className="actions founder-links">
     <a className="inline-link" href={pathFor(locale,'work')}>{t.allWork}<span aria-hidden="true">↗︎</span></a>
     <a className="inline-link" href="https://www.linkedin.com/in/fahmibastari/" target="_blank" rel="noopener noreferrer">LinkedIn<span aria-hidden="true">↗︎</span></a>
     <a className="inline-link" href="https://fahmibastari.online/" target="_blank" rel="noopener noreferrer">{locale==='id'?'Portofolio pribadi':'Personal portfolio'}<span aria-hidden="true">↗︎</span></a>
    </div>
  </Founder>
  <section className="rules wide">
   {t.studioPrinciples.map(([title,body])=><article key={title}><div><h2>{title}</h2><p>{body}</p></div></article>)}
  </section>
  <ContactStrip locale={locale}/>
 </Shell>;
}
function Contact({locale}){const t=copy[locale];return <Shell locale={locale} route="contact"><Masthead locale={locale} page="contact"/><section className="contact-layout"><aside className="contact-aside"><h2>{t.contactDirect}</h2><a className="contact-address" href={contactHref}><span>{contactEmail}</span><span aria-hidden="true">↗︎</span></a><div className="contact-checklist"><h3>{t.beforeContact}</h3><ul>{t.contactChecklist.map(i=><li key={i}>{i}</li>)}</ul><p>{t.contactSensitive}</p></div></aside><ContactForm locale={locale} contactHref={contactHref} privacyHref={pathFor(locale,'privacy')} t={pick(t,Object.keys(t).filter(k=>/^(form|brief)/.test(k)))}/></section><Faq title={t.faqTitle} items={t.faqs}/></Shell>;}
// The first and third sections describe measurement, so they follow the analytics configuration.
function Privacy({locale}){const t=copy[locale],a=analyticsText[locale],sections=analytics?t.privacySections.map((v,i)=>i===0?a.privacy:i===2?a.staff:v):t.privacySections;return <Shell locale={locale} route="privacy"><Masthead locale={locale} page="privacy"/><section className="privacy-copy">{sections.map(([title,body],i)=><article key={title}><h2>{title}</h2><p>{body}</p>{analytics&&i===0&&<AnalyticsChoice t={pick(a,['off','on','stateOff','stateOn'])}/>}</article>)}</section></Shell>;}
function Project({locale,project:p}){const t=copy[locale],index=portfolio.indexOf(p),next=portfolio[(index+1)%portfolio.length];return <Shell locale={locale} route={'work/'+p.id}><PageSchema locale={locale} route={'work/'+p.id}/><section className="project-masthead"><a className="inline-link back-link" href={pathFor(locale,'work')}>{t.backWork}</a><div className="project-name-line"><h1>{p.name}</h1><span>{categories[locale][p.category]}</span></div><div className="project-intro"><h2>{p.title[locale]}</h2><div><p>{p.summary[locale]}</p>{p.demoUrl&&<Button href={p.demoUrl} external>{t.conceptVisit}</Button>}</div></div></section><figure className={'project-cover wide '+(p.id==='phera'?'is-poster':'')} style={{'--project-color':p.accent}}><img {...sources(p.id==='phera'?media.phera.covers[locale][0]:media[p.id].cover,'100vw')} width={media[p.id].cover.width} height={media[p.id].cover.height} alt={p.name+' / '+p.summary[locale]} fetchPriority="high"/></figure><dl className="project-facts"><div><dt>{t.role}</dt><dd>{p.role[locale]}</dd></div><div><dt>{t.kind}</dt><dd>{p.type[locale]}</dd></div><div><dt>{t.year}</dt><dd>{p.year}</dd></div></dl><section className="project-story"><div><h2>{t.context}</h2><p>{p.context[locale]}</p><h2>{t.contribution}</h2><p>{p.contribution[locale]}</p></div><aside><h2>{t.scope}</h2><ul>{p.scope[locale].map(i=><li key={i}>{i}</li>)}</ul><div className="technology-tags">{p.tech.map(i=><span key={i}>{i}</span>)}</div></aside></section><section className="project-evidence"><div className="section-heading"><h2>{t.gallery}</h2><p>{t.galleryHint}</p></div><Gallery images={media[p.id].shots} locale={locale} name={p.name} t={pick(t,['previous','next','screen','closeImage','gallery'])}/><p className="project-credit">{p.note[locale]}</p>{p.url&&<Button href={p.url} external>{t.productVisit}</Button>}{relatedPages[p.id]&&<nav className="case-links link-row" aria-label={detailLabels[locale].relatedService}>{relatedPages[p.id].map(key=><a key={key} className="inline-link" href={pathFor(locale,key)}>{detailPages[key][locale].name}<span aria-hidden="true">↗︎</span></a>)}</nav>}</section><a className="next-project wide" href={pathFor(locale,'work/'+next.id)}><span>{t.nextProject}</span><strong>{next.name}</strong><i aria-hidden="true">↗︎</i><figure data-morph="" className="next-picture" style={{'--project-color':next.accent}}><img {...sources(coverOf(next.id,locale),'100vw')} width={1600} height={1000} alt="" loading="lazy"/></figure></a></Shell>;}
export function SitePage({locale='en',route=''}){
 if(!route)return <Home locale={locale}/>;
 if(route==='concepts')return <Catalog locale={locale}/>;
 if(route.startsWith('concepts/'))return <Demo locale={locale} route={route}/>;
 if(detailPages[route])return <DetailPage locale={locale} route={route}/>;
 if(route==='insights')return <InsightsPage locale={locale}/>;
 if(route.startsWith('work/')){const p=projects.find(p=>p.id===route.slice(5));return p?<Project locale={locale} project={p}/>:null;}
 const pages={work:Work,products:Products,services:Services,solutions:Solutions,studio:Studio,contact:Contact,privacy:Privacy},Page=pages[route];return Page?<Page locale={locale}/>:null;
}

// Starting prices from the published snapshot only. Never internal rates, costs, margins or drafts.
const rupiah=v=>new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(v);
// Maintenance plans hold one (Indonesian) text in the database. While a plan still has the original
// seeded wording, show the reviewed bilingual copy instead; once the owner edits it, the database text wins.
// Contact-form area (index into copy.formOptions, same order in EN and ID) for each priced service.
const SERVICE_AREA={'landing-page':0,'company-profile':0,'website-cms':0,'product-catalog':1,'e-commerce':1,'internal-tools':2,'desktop-app':2,'custom-web-app':3,pwa:3,erp:3,'api-integration':3,automation:3,'mobile-app':4,'website-redesign':5,enhancement:5,'domain-setup':6,'seo-basic':6,'website-audit':7,copywriting:8,saas:10};
export function PricingPage({locale,services=[],plans=[],origin}){const t=copy[locale],p=t.pricing,groups=Object.keys(p.categories).map(c=>[c,services.filter(s=>s.category===c)]).filter(([,list])=>list.length);
 const jsonLd=services.length&&origin?{'@context':'https://schema.org','@type':'OfferCatalog',name:'Meraphi — '+t.page.pricing[0],url:origin+pathFor(locale,'pricing'),itemListElement:services.filter(s=>s.startingPrice!==null).map(s=>({'@type':'Offer',itemOffered:{'@type':'Service',name:s.name,description:s.description},priceSpecification:{'@type':'PriceSpecification',minPrice:s.startingPrice,priceCurrency:s.currency}}))}:null;
 return <Shell locale={locale} route="pricing"><Masthead locale={locale} page="pricing"/>
 {jsonLd&&<JsonLd data={jsonLd}/>}
 {groups.length>0&&<nav className="pricing-nav" aria-label={p.jumpLabel}>{groups.map(([cat])=><a key={cat} href={'#pricing-'+cat}>{p.categories[cat]}</a>)}{plans.length>0&&<a href="#pricing-maintenance">{p.maintenanceTitle}</a>}<a href="#pricing-faq">{p.faqTitle}</a></nav>}
 <section className="pricing-list">{groups.length?groups.map(([cat,list])=><div key={cat} id={'pricing-'+cat} className="pricing-group"><h2>{p.categories[cat]}</h2><div>{list.map(s=><article key={s.code} className="pricing-row"><div className="pricing-name"><h3>{s.name}</h3><p>{s.description}</p></div><p className="pricing-price">{s.startingPrice===null?<><strong>{p.custom}</strong><span>{p.customNote}</span></>:<><span>{p.from}</span><strong>{rupiah(s.startingPrice)}</strong><span>{p.unit[s.unit]}</span></>}</p><div className="pricing-scope">{s.deliverables.length>0&&<><h4>{p.includes}</h4><ul>{s.deliverables.map(d=><li key={d}>{d}</li>)}</ul></>}{s.exclusions.length>0&&<details className="pricing-excluded"><summary>{p.excludes} ({s.exclusions.length})</summary><ul className="is-excluded">{s.exclusions.map(d=><li key={d}>{d}</li>)}</ul></details>}<a className="pricing-ask" href={contactLink(locale,s.name,SERVICE_AREA[s.code])}>{p.ask}<span aria-hidden="true">↗︎</span></a></div></article>)}</div></div>):<p className="pricing-empty">{p.empty}</p>}
 <div className="pricing-cta"><Button href={pathFor(locale,'contact')}>{p.request}</Button><p>{p.note}</p></div></section>
 {plans.length>0&&(()=>{const shared=plans.every(m=>m.exclusions&&m.exclusions===plans[0].exclusions)?plans[0].exclusions:null;return <section className="pricing-list pricing-maintenance"><div id="pricing-maintenance" className="pricing-group"><h2>{p.maintenanceTitle}</h2><div>{plans.map(m=><article key={m.code} className="pricing-row"><div className="pricing-name"><h3>{m.name}</h3><p>{m.scope}</p></div><p className="pricing-price">{m.monthlyPrice===null?<strong>{p.custom}</strong>:<><span>{m.priceIsMinimum?p.minimum:p.from}</span><strong>{rupiah(m.monthlyPrice)}</strong><span>{p.unit.month}</span></>}</p><div className="pricing-scope">{m.includedHours>0&&<p>{m.includedHours} {p.hoursIncluded}</p>}{!shared&&m.exclusions&&<p className="muted-note">{m.exclusions}</p>}<a className="pricing-ask" href={contactLink(locale,p.maintenanceTitle+' '+m.name,9)}>{p.ask}<span aria-hidden="true">↗︎</span></a></div></article>)}<p className="pricing-footnote">{p.maintenanceNote}{shared?' '+shared:''}</p></div></div></section>;})()}
 <section className="process-section section-block"><div className="section-heading"><h2>{p.termsTitle}</h2><p>{t.scopeNote}</p></div><ol className="process-list">{p.terms.map((term,i)=><li key={term}><span aria-hidden="true">{String(i+1).padStart(2,'0')}</span><div><p>{term}</p></div></li>)}</ol></section>
 <section id="pricing-faq" className="pricing-faq section-block"><div className="section-heading"><h2>{p.faqTitle}</h2></div><dl className="pricing-faq-list">{p.faq.map(([q,a])=><div key={q}><dt>{q}</dt><dd>{a}</dd></div>)}</dl></section>
 <ContactStrip locale={locale}/></Shell>;}
