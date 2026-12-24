import{origin}from'../lib/routes';
export const dynamic='force-static';
// The staff portal and JSON endpoints are private (also noindex); keep crawlers on the public site.
export default function robots(){return{rules:{userAgent:'*',allow:'/',disallow:['/internal/','/api/']},...(origin?{sitemap:origin+'/sitemap.xml',host:origin}:{})};}
