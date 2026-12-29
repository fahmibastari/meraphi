import{Shell,ArrowLink,ContactStrip,contactLink}from'./parts';
import{Crumbs,RelatedLinks}from'./detail';
import{PageSchema}from'./structured-data';
import{pathFor}from'../lib/slugs';
import{detailLabels}from'../lib/pages';
import{articles,insightsHub,isPublished,visibleArticles}from'../lib/insights';

const rupiah=v=>new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(v);
const date=(v,locale)=>new Intl.DateTimeFormat(locale==='id'?'id-ID':'en-GB',{dateStyle:'long',timeZone:'Asia/Jakarta'}).format(new Date(v));
// [label](route key or https address) inside article text.
function Text({locale,children}){
 return children.split(/(\[[^\]]+\]\([^)]+\))/).map((part,i)=>{
  const m=/^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);if(!m)return part;
  return /^https:/.test(m[2])?<a key={i} className="text-link" href={m[2]} rel="noopener noreferrer" target="_blank">{m[1]}</a>:<a key={i} className="text-link" href={pathFor(locale,m[2])}>{m[1]}</a>;
 });
}
function Block({block:[type,a,b],locale,services}){
 const cell=text=><Text locale={locale}>{text}</Text>,h=insightsHub[locale];
 if(type==='h2')return <h2>{a}</h2>;
 if(type==='p')return <p>{cell(a)}</p>;
 if(type==='ul')return <ul>{a.map(item=><li key={item}>{cell(item)}</li>)}</ul>;
 if(type==='table')return <table className="article-table" role="table"><thead role="rowgroup"><tr role="row">{a.map(v=><th key={v} scope="col" role="columnheader">{v}</th>)}</tr></thead><tbody role="rowgroup">{b.map(([first,...rest])=><tr key={first} role="row"><th scope="row" role="rowheader">{first}</th>{rest.map((v,i)=><td key={v} role="cell" data-label={a[i+1]}>{v}</td>)}</tr>)}</tbody></table>;
 if(type==='prices'){
  const list=a.map(code=>services.find(s=>s.code===code)).filter(s=>s&&s.startingPrice!==null);
  return list.length?<dl className="article-prices">{list.map(s=><div key={s.code}><dt>{s.name}</dt><dd>{h.starting} {rupiah(s.startingPrice)}</dd></div>)}</dl>:<p><a className="text-link" href={pathFor(locale,'pricing')}>{h.priceless}</a></p>;
 }
 throw Error('Unknown article block: '+type);
}
function Byline({locale,route}){
 const a=articles[route],h=insightsHub[locale];
 return <p className="article-byline">{h.by} {a.author}{a.published&&<> / {h.on} <time dateTime={a.published}>{date(a.published,locale)}</time></>}{a.updated&&a.updated!==a.published&&<> / {h.updated} <time dateTime={a.updated}>{date(a.updated,locale)}</time></>}{!isPublished(route)&&<strong> / {h.draft}</strong>}</p>;
}
export function ArticlePage({locale,route,services=[]}){
 const a=articles[route],t=a[locale];
 return <Shell locale={locale} route={route}>
  <PageSchema locale={locale} route={route}/>
  <article><header className="page-masthead detail-masthead"><Crumbs locale={locale} route={route}/><h1>{t.h1}</h1><div className="page-intro"><p>{t.intro}</p><Byline locale={locale} route={route}/></div></header>
  <div className="article-body">{t.body.map((block,i)=><Block key={i} block={block} locale={locale} services={services}/>)}</div></article>
  <RelatedLinks locale={locale} title={detailLabels[locale].related} keys={a.related}/>
  <ContactStrip locale={locale} title={t.cta[0]} body={t.cta[1]} label={t.cta[2]} href={contactLink(locale,t.name,a.area)}/>
 </Shell>;
}
export function InsightsPage({locale}){
 const h=insightsHub[locale];
 return <Shell locale={locale} route="insights"><section className="page-masthead detail-masthead"><p className="page-label">{h.label}</p><h1>{h.h1}</h1><p className="page-intro">{h.intro}</p></section>
  <section className="insight-list">{visibleArticles.map(route=>{const t=articles[route][locale];return <article key={route}><h2><a href={pathFor(locale,route)}>{t.name}</a></h2><div><p>{t.intro}</p><Byline locale={locale} route={route}/></div></article>;})}</section>
  <ContactStrip locale={locale}/></Shell>;
}
