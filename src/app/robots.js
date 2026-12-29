import{origin,isPreview}from'../lib/routes';
export const dynamic='force-static';
// The staff portal and JSON endpoints are private (also noindex); keep crawlers on the public site.
// Preview deployments are closed completely.
export default function robots(){return isPreview?{rules:{userAgent:'*',disallow:'/'}}:{rules:{userAgent:'*',allow:'/',disallow:['/internal/','/api/']},...(origin?{sitemap:origin+'/sitemap.xml',host:origin}:{})};}
