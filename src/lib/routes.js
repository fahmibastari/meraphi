import{copy,pathFor,routeNames}from'./content';
import{projects}from'./projects';
export const routes=['',...routeNames,...projects.map(p=>'work/'+p.id)];
// Rendered per request from published database snapshots by their own route files, not the static catch-all.
export const dynamicRoutes=['pricing'];
export const staticRoutes=routes.filter(r=>!dynamicRoutes.includes(r));
export const origin=process.env.SITE_URL?.replace(/\/$/,'')||(process.env.VERCEL_PROJECT_PRODUCTION_URL?'https://'+process.env.VERCEL_PROJECT_PRODUCTION_URL:undefined);
export function pageMetadata(locale,route=''){
 const t=copy[locale],project=route.startsWith('work/')?projects.find(p=>'work/'+p.id===route):null;
 const title=project?project.name+' / '+t.selected:route?t.page[route][0]:(locale==='id'?'Website, produk & sistem bisnis':'Websites, products & business systems');
 const description=project?project.summary[locale]:route?t.page[route][2]:t.hero;
 const path=pathFor(locale,route),absolute=p=>origin?origin+p:p;
 return{title:title+' — Meraphi',description,...(origin?{metadataBase:new URL(origin)}:{}),alternates:{...(origin?{canonical:absolute(path)}:{}),languages:{en:absolute(pathFor('en',route)),id:absolute(pathFor('id',route)),'x-default':absolute(pathFor('en',route))}},openGraph:{title:title+' — Meraphi',description,type:'website',siteName:'Meraphi',locale:locale==='id'?'id_ID':'en_US',alternateLocale:locale==='id'?'en_US':'id_ID',...(origin?{url:absolute(path),images:[{url:absolute('/images/meraphi-social.png'),width:1200,height:630,alt:'Meraphi / Websites, products and working systems'}]}:{})},twitter:{card:'summary_large_image',title:title+' — Meraphi',description,...(origin?{images:[absolute('/images/meraphi-social.png')]}:{})},robots:{index:true,follow:true},...(process.env.GOOGLE_SITE_VERIFICATION?{verification:{google:process.env.GOOGLE_SITE_VERIFICATION}}:{}),icons:{icon:'/favicon.svg',apple:'/apple-touch-icon.png'}};
}
