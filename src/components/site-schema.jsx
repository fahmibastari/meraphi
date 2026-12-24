import{origin}from'../lib/routes';
import{contactEmail,pathFor}from'../lib/content';
// Organization + WebSite structured data for the home pages. Only facts already stated on the site.
export function SiteSchema({locale}){
 if(!origin)return null;
 const data={'@context':'https://schema.org','@graph':[
  {'@type':'Organization','@id':origin+'/#organization',name:'Meraphi',url:origin+'/',logo:origin+'/apple-touch-icon.png',email:contactEmail,areaServed:'ID',
   founder:{'@type':'Person',name:'Fahmi Bastari',url:'https://fahmibastari.online/',sameAs:['https://www.linkedin.com/in/fahmibastari/']}},
  {'@type':'WebSite','@id':origin+'/#website',name:'Meraphi',url:origin+pathFor(locale,''),inLanguage:locale==='id'?'id-ID':'en',publisher:{'@id':origin+'/#organization'}}]};
 return <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(data).replace(/</g,'\\u003c')}}/>;
}
