import{SitePage}from'../../components/site';
import{SiteSchema}from'../../components/structured-data';
import{pageMetadata}from'../../lib/routes';
export const metadata=pageMetadata('en');
export default function Page(){return <><SiteSchema locale="en"/><SitePage locale="en"/></>;}
