import{notFound}from'next/navigation';
import{SitePage}from'../../../../components/site';
import{staticRoutes as routes,pageMetadata}from'../../../../lib/routes';
export const dynamicParams=false;
export function generateStaticParams(){return routes.filter(Boolean).map(route=>({path:route.split('/')}));}
export async function generateMetadata({params}){const route=(await params).path.join('/');return routes.includes(route)?pageMetadata('id',route):{};}
export default async function Page({params}){const route=(await params).path.join('/');if(!routes.includes(route))notFound();return <SitePage locale="id" route={route}/>;}
