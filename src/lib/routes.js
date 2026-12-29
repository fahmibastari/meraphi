import{copy}from'./content.js';
import{catalogRoutes,localDemos}from'../concepts/collection.js';
import{demoSeo}from'../concepts/briefs.js';
import{routeNames,pathFor}from'./slugs.js';
import{projects}from'./projects.js';
import{coreSeo,projectSeo}from'./seo.js';
import{detailPages,detailLabels}from'./pages.js';
import{articles,insightsHub,visibleArticles,isPublished}from'./insights.js';
const publishedArticles=visibleArticles.filter(isPublished);
// Indexable addresses, used by the sitemap and the checks. Drafts never appear here.
export const routes=['',...routeNames,...catalogRoutes,...Object.keys(detailPages),...projects.map(p=>'work/'+p.id),...(publishedArticles.length?['insights',...publishedArticles]:[])];
// Rendered by their own route files instead of the static catch-all.
export const dynamicRoutes=['pricing'];
export const staticRoutes=[...routes.filter(r=>r&&!dynamicRoutes.includes(r)&&!r.startsWith('insights')),...(visibleArticles.length?['insights']:[])];
export const origin=process.env.SITE_URL?.replace(/\/$/,'')||(process.env.VERCEL_PROJECT_PRODUCTION_URL?'https://'+process.env.VERCEL_PROJECT_PRODUCTION_URL:undefined);
// Vercel preview deployments stay out of search results.
export const isPreview=Boolean(process.env.VERCEL_ENV)&&process.env.VERCEL_ENV!=='production';
export const absolute=path=>origin?origin+path:path;
const conceptOf=route=>localDemos.find(c=>route==='concepts/'+c.id);
function seoFor(locale,route){
 if(catalogRoutes.includes(route))return demoSeo(locale,route,conceptOf(route));
 if(route==='insights')return insightsHub[locale].seo;
 if(articles[route])return articles[route][locale].seo;
 if(detailPages[route])return detailPages[route][locale].seo;
 if(route.startsWith('work/'))return projectSeo[route.slice(5)][locale];
 return coreSeo[locale][route];
}
// Social pictures are made by scripts/og-images.mjs from the project covers.
function socialImage(locale,route){
 if(conceptOf(route))return{url:'/images/og/concept-'+conceptOf(route).id+'.jpg',alt:conceptOf(route).name+' / '+(locale==='id'?'Konsep website fiktif oleh Meraphi':'Fictional website concept by Meraphi')};
 const id=route.startsWith('work/')?route.slice(5):detailPages[route]?.cover;
 return id?{url:'/images/og/'+id+(id==='phera'?'-'+locale:'')+'.jpg',alt:projects.find(p=>p.id===id).name+' / Meraphi'}:{url:'/images/meraphi-social.png',alt:'Meraphi / Websites, products and working systems'};
}
export function pageMetadata(locale,route=''){
 const[name,description]=seoFor(locale,route),title=name+' | Meraphi',article=articles[route],indexable=!isPreview&&!(article&&!isPublished(route))&&!(route==='insights'&&!publishedArticles.length);
 const url=absolute(pathFor(locale,route)),picture=socialImage(locale,route),image={...picture,url:absolute(picture.url),width:1200,height:630};
 return{title,description,...(origin?{metadataBase:new URL(origin)}:{}),
  alternates:{...(origin?{canonical:url}:{}),languages:{en:absolute(pathFor('en',route)),id:absolute(pathFor('id',route)),'x-default':absolute(pathFor('en',route))}},
  openGraph:{title,description,siteName:'Meraphi',locale:locale==='id'?'id_ID':'en_US',alternateLocale:locale==='id'?'en_US':'id_ID',type:article?'article':'website',...(article?.published?{publishedTime:article.published,modifiedTime:article.updated??article.published}:{}),...(origin?{url,images:[image]}:{})},
  twitter:{card:'summary_large_image',title,description,...(origin?{images:[{url:image.url,alt:image.alt}]}:{})},
  robots:{index:indexable,follow:indexable},...(process.env.GOOGLE_SITE_VERIFICATION?{verification:{google:process.env.GOOGLE_SITE_VERIFICATION}}:{}),icons:{icon:'/favicon.svg',apple:'/apple-touch-icon.png'}};
}
/** [label, path|null] from the section hub to the page itself. The hub is null when it does not exist yet. */
export function breadcrumbs(locale,route){
 const l=detailLabels[locale],[section]=route.split('/');
 const name=detailPages[route]?.[locale].name??articles[route]?.[locale].name??projects.find(p=>'work/'+p.id===route)?.name??conceptOf(route)?.name;
 // Location pages describe the services on offer there.
 const hub=section==='locations'?'services':section;
 if(hub==='concepts')return[[copy[locale].nav.concepts,pathFor(locale,hub)],[name,pathFor(locale,route)]];
 return[[copy[locale].page[hub]?.[0]&&hub!=='work'?copy[locale].page[hub][0]:l[hub],pathFor(locale,hub)],[name,pathFor(locale,route)]];
}
