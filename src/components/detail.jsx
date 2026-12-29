import{Shell,Button,ArrowLink,ProjectCard,ContactStrip,Faq,coverOf,contactLink}from'./parts';
import{PageSchema}from'./structured-data';
import{copy,mapsUrl}from'../lib/content';
import{pathFor}from'../lib/slugs';
import{breadcrumbs}from'../lib/routes';
import{detailPages,detailLabels}from'../lib/pages';
import{projects}from'../lib/projects';
import media from'../lib/media.json';
import{sources}from'../lib/pictures';
import{collection}from'../concepts/collection';

export function Crumbs({locale,route}){
 const[hub,page]=breadcrumbs(locale,route);
 return <nav className="crumbs page-label" aria-label={detailLabels[locale].crumbs}><a href={hub[1]}>{hub[0]}</a><span aria-hidden="true">/</span><span aria-current="page">{page[0]}</span></nav>;
}
const nameOf=(locale,key)=>detailPages[key]?.[locale].name??copy[locale].page[key]?.[0]??projects.find(p=>'work/'+p.id===key)?.name??copy[locale].nav[key];
export function RelatedLinks({locale,title,keys,children}){
 return <nav className="related-links" aria-label={title}><h2>{title}</h2><div className="link-row">{keys.map(key=><ArrowLink key={key} href={pathFor(locale,key)}>{nameOf(locale,key)}</ArrowLink>)}{children}</div></nav>;
}
// The picture always names its project and what kind of work it was.
function Cover({locale,id,hero}){
 const p=projects.find(p=>p.id===id),image=typeof hero==='number'?media[id].shots[hero]:coverOf(id,locale),l=detailLabels[locale];
 return <figure className="detail-cover"><img {...sources(image,'(max-width:1416px) 100vw, 1320px')} width={image.width} height={image.height} alt={p.name+' / '+p.summary[locale]} fetchPriority="high"/><figcaption>{l.coverNote}: <a className="text-link" href={pathFor(locale,'work/'+id)}>{p.name}</a>, {p.type[locale].toLowerCase()}</figcaption></figure>;
}
function Steps({title,steps,children}){return <section className="process-section section-block"><div className="section-heading"><h2>{title}</h2>{children}</div><ol className={'process-list'+(steps.length===3?' is-three':'')}>{steps.map(([name,body],i)=><li key={name}><span aria-hidden="true">{String(i+1).padStart(2,'0')}</span><div><h3>{name}</h3><p>{body}</p></div></li>)}</ol></section>;}

// A fictional demo from the catalog. The label keeps it apart from client work.
export function ConceptCard({locale,item}){
 const l=detailLabels[locale];
 return <div><a className="work-card" href={pathFor(locale,'concepts/'+item.id)}><figure data-morph="" className="work-image"><img src={'/images/og/concept-'+item.id+'.jpg'} width={1200} height={630} style={{objectPosition:'left'}} alt={item.name+' / '+l.concept} loading="lazy"/><span className="image-open" aria-hidden="true">↗︎</span></figure><div className="work-card-title"><h3>{item.name}</h3><span>{l.tryConcept}</span></div><p>{locale==='id'?item.idText:item.en}</p></a><p className="proof-role">{l.concept}</p></div>;
}

export function DetailPage({locale,route}){
 const p=detailPages[route],t=p[locale],l=detailLabels[locale],c=copy[locale],product=p.type==='product';
 const[whoTitle,paragraphs,signsTitle,signs]=t.who,[included,excluded]=t.scope,[inTitle,outTitle]=t.scopeTitles??[l.includes,l.excludes];
 const ask=contactLink(locale,t.name,p.area);
 const price=p.project==='phera'?[c.productPrice,c.productPriceNote]:p.project==='sporta'?[c.sporta.price,c.sporta.priceNote]:null;
 const visit=p.project==='phera'?c.productVisit:c.sporta.visit;
 return <Shell locale={locale} route={route}>
  <PageSchema locale={locale} route={route}/>
  <section className="page-masthead detail-masthead"><Crumbs locale={locale} route={route}/><h1>{t.h1}</h1>
   <div className="page-intro"><p>{t.intro}</p>{product&&<p className="detail-price"><strong>{price[0]}</strong> {price[1]}</p>}
    <div className="actions">{product?<Button href={p.url} external>{visit}</Button>:<Button href={ask}>{t.cta[2]}</Button>}{product?<ArrowLink href={pathFor(locale,'work/'+p.project)}>{l.case}</ArrowLink>:<ArrowLink href={pathFor(locale,'pricing')+'#pricing-'+p.pricing}>{l.pricing}</ArrowLink>}{p.type==='location'&&<ArrowLink href={mapsUrl} external>{l.maps}</ArrowLink>}</div></div></section>
  {p.hero!==false&&<Cover locale={locale} id={p.cover} hero={p.hero}/>}
  <section className="project-story detail-story"><div><h2>{whoTitle}</h2>{paragraphs.map(body=><p key={body}>{body}</p>)}</div><aside><h2>{signsTitle}</h2><ul>{signs.map(item=><li key={item}>{item}</li>)}</ul></aside></section>
  <section className="detail-scope section-block" aria-label={l.scopeTitle}><div><h2>{inTitle}</h2><ul>{included.map(item=><li key={item}>{item}</li>)}</ul></div><div className="is-excluded"><h2>{outTitle}</h2><ul>{excluded.map(item=><li key={item}>{item}</li>)}</ul></div></section>
  {product?<section className="detail-screens section-block"><div className="section-heading"><h2>{l.screensTitle}</h2><p>{t.screens}</p></div><div className="screen-pair">{p.shots.map(key=>{const image=media[p.project].shots.find(i=>i.label===key||i.src.includes('-'+key+'-')),caption=image.caption?.[locale]??c.stack.layers[{cashier:0,dashboard:1,products:2,reports:3,'store-settings':4}[key]]?.[0]??c.screen;return <figure key={key} className={image.height>image.width?'is-phone':undefined}><img src={image.src} width={image.width} height={image.height} alt={nameOf(locale,route)+' / '+caption} loading="lazy"/><figcaption>{caption}</figcaption></figure>;})}</div><p className="project-credit">{projects.find(x=>x.id===p.project).note[locale]}</p></section>
  :(p.proof.length>0||p.concepts)&&<section className="detail-proof section-block"><div className="section-heading"><h2>{l.proof}</h2><p>{t.proofLead}</p></div><div className="two-projects">{p.proof.map(id=>{const project=projects.find(x=>x.id===id);return <div key={id}><ProjectCard locale={locale} project={project}/><p className="proof-role">{project.type[locale]} / {project.role[locale]}</p></div>;})}{p.concepts?.map(id=><ConceptCard key={id} locale={locale} item={collection.find(c=>c.id===id)}/>)}</div></section>}
  {product?<Steps title={t.buy[0]} steps={t.buy[1]}><p>{t.compare} <a className="text-link" href={pathFor(locale,'work/'+p.project)}>{l.case}</a></p></Steps>
  :<><Steps title={l.steps} steps={t.steps}><p>{c.scopeNote}</p></Steps>
   <section className="detail-costs section-block"><div><h2>{l.costs}</h2><ArrowLink href={pathFor(locale,'pricing')+'#pricing-'+p.pricing}>{l.pricing}</ArrowLink></div><dl>{t.costs.map(([name,body])=><div key={name}><dt>{name}</dt><dd>{body}</dd></div>)}</dl></section></>}
  <Faq title={l.faq} items={t.faqs}/>
  <RelatedLinks locale={locale} title={l.related} keys={p.related}/>
  <ContactStrip locale={locale} title={t.cta[0]} body={t.cta[1]} label={t.cta[2]} href={ask}/>
 </Shell>;
}
// Solutions as rows with their introduction, or as plain links on the services page.
export function SolutionRows({locale,title,keys,short=false}){
 const l=detailLabels[locale];
 return <section id={short?'solutions':undefined} className="solution-rows section-block"><h2>{title}</h2>{short
  ?<div className="link-row">{keys.map(key=><ArrowLink key={key} href={pathFor(locale,key)}>{detailPages[key][locale].name}</ArrowLink>)}<ArrowLink href={pathFor(locale,'solutions')}>{l.allSolutions}</ArrowLink></div>
  :<div>{keys.map(key=>{const t=detailPages[key][locale];return <article key={key}><h3><a href={pathFor(locale,key)}>{t.name}</a></h3><p>{t.intro}</p></article>;})}</div>}</section>;
}
