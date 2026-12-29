import{SitePage}from'../../../components/site';
import{SiteSchema}from'../../../components/structured-data';
import{pageMetadata}from'../../../lib/routes';
export const metadata=pageMetadata('id');
export default function Page(){return <><SiteSchema locale="id"/><SitePage locale="id"/></>;}
