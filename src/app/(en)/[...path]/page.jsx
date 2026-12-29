import{notFound}from'next/navigation';
import{SitePage}from'../../../components/site';
import{staticRoutes,pageMetadata}from'../../../lib/routes';
import{pathFor,keyFor}from'../../../lib/slugs';
export const dynamicParams=false;
const segments=route=>pathFor('en',route).replace(/^\/id\//,'/').split('/').filter(Boolean);
const keyOf=async params=>{const key=keyFor('en',(await params).path.join('/'));return staticRoutes.includes(key)?key:undefined;};
export function generateStaticParams(){return staticRoutes.map(route=>({path:segments(route)}));}
export async function generateMetadata({params}){const route=await keyOf(params);return route?pageMetadata('en',route):{};}
export default async function Page({params}){const route=await keyOf(params);if(!route)notFound();return <SitePage locale="en" route={route}/>;}
