import{routes,origin}from'../lib/routes';
import{pathFor}from'../lib/slugs';
import{articles}from'../lib/insights';
export const dynamic='force-static';
// lastModified only where a real date is recorded (articles); other pages have no reliable change date.
export default function sitemap(){
 if(!origin)return[];
 return['en','id'].flatMap(locale=>routes.map(route=>{
  const changed=articles[route]?.updated??articles[route]?.published;
  return{url:origin+pathFor(locale,route),...(changed?{lastModified:changed}:{}),alternates:{languages:{en:origin+pathFor('en',route),id:origin+pathFor('id',route),'x-default':origin+pathFor('en',route)}}};
 }));
}
