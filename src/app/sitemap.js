import{routes,origin}from'../lib/routes';
import{pathFor}from'../lib/content';
export const dynamic='force-static';
export default function sitemap(){if(!origin)return[];return['en','id'].flatMap(locale=>routes.map(route=>({url:origin+pathFor(locale,route),alternates:{languages:{en:origin+pathFor('en',route),id:origin+pathFor('id',route)}}})));}
