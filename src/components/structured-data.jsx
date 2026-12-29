import{origin,absolute,breadcrumbs}from'../lib/routes';
import{contactEmail,mapsUrl,copy}from'../lib/content';
import{pathFor}from'../lib/slugs';
import{detailPages}from'../lib/pages';
import{articles,isPublished}from'../lib/insights';
// JSON-LD. Only facts that are visible on the site; no ratings or reviews, and never a street address.
export function JsonLd({data}){return <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(data).replace(/</g,'\\u003c')}}/>;}
const studio=()=>({'@type':'Organization','@id':origin+'/#organization',name:'Meraphi',url:origin+'/'});
export function SiteSchema({locale}){
 if(!origin)return null;
 return <JsonLd data={{'@context':'https://schema.org','@graph':[
  {...studio(),alternateName:'Meraphi Software Studio',address:{'@type':'PostalAddress',addressLocality:'Bandar Lampung',addressRegion:'Lampung',addressCountry:'ID'},sameAs:[mapsUrl],logo:origin+'/apple-touch-icon.png',email:contactEmail,areaServed:'ID',
   founder:{'@type':'Person',name:'Fahmi Bastari',url:'https://fahmibastari.online/',sameAs:['https://www.linkedin.com/in/fahmibastari/']}},
  {'@type':'WebSite','@id':origin+'/#website',name:'Meraphi',url:origin+pathFor(locale,''),inLanguage:locale==='id'?'id-ID':'en',publisher:{'@id':origin+'/#organization'}}]}}/>;
}
function service(locale,route){
 const p=detailPages[route],t=p[locale];
 return{'@type':'Service',name:t.name,description:t.seo[1],url:absolute(pathFor(locale,route)),provider:studio(),areaServed:p.type==='location'?{'@type':'AdministrativeArea',name:'Lampung, Indonesia'}:{'@type':'Country',name:'Indonesia'}};
}
function software(locale,route){
 const p=detailPages[route],t=p[locale],phera=p.project==='phera';
 return{'@type':'SoftwareApplication',name:phera?'Phera':'SPORTA',description:t.seo[1],url:absolute(pathFor(locale,route)),applicationCategory:'BusinessApplication',operatingSystem:phera?'Windows 10, Windows 11':'Web browser',author:studio(),
  ...(phera?{offers:{'@type':'Offer',price:copy.id.productPrice.replace(/\D/g,''),priceCurrency:'IDR',url:p.url}}:{})};
}
function article(locale,route){
 const a=articles[route],t=a[locale];
 return{'@type':'Article',headline:t.name,description:t.seo[1],inLanguage:locale==='id'?'id-ID':'en',mainEntityOfPage:absolute(pathFor(locale,route)),datePublished:a.published,dateModified:a.updated??a.published,image:absolute('/images/meraphi-social.png'),
  author:a.author==='Meraphi'?studio():{'@type':'Person',name:a.author,...(a.author==='Fahmi Bastari'?{url:'https://fahmibastari.online/'}:{})},publisher:studio()};
}
/** Breadcrumbs for every page below a section, plus the entity the page is about. */
export function PageSchema({locale,route}){
 if(!origin||!route.includes('/'))return null;
 const type=detailPages[route]?.type;
 return <JsonLd data={{'@context':'https://schema.org','@graph':[
  {'@type':'BreadcrumbList',itemListElement:breadcrumbs(locale,route).map(([name,path],i)=>({'@type':'ListItem',position:i+1,name,item:origin+path}))},
  ...(type==='product'?[software(locale,route)]:type?[service(locale,route)]:isPublished(route)?[article(locale,route)]:[])]}}/>;
}
