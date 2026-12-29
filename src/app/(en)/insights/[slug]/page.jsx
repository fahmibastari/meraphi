import{notFound}from'next/navigation';
import{ArticlePage}from'../../../../components/article';
import{pageMetadata}from'../../../../lib/routes';
import{pathFor,keyFor}from'../../../../lib/slugs';
import{visibleArticles}from'../../../../lib/insights';
import{loadPublicPricing}from'../../../../server/public-pricing.js';
// Prices inside articles come from the published price list, so the page is refreshed hourly.
export const dynamicParams=false;
export const revalidate=3600;
const keyOf=async params=>{const key=keyFor('en','insights/'+(await params).slug);return visibleArticles.includes(key)?key:undefined;};
export function generateStaticParams(){return visibleArticles.map(route=>({slug:pathFor('en',route).split('/').at(-2)}));}
export async function generateMetadata({params}){const route=await keyOf(params);return route?pageMetadata('en',route):{};}
export default async function Page({params}){const route=await keyOf(params);if(!route)notFound();const{services}=await loadPublicPricing('en');return <ArticlePage locale="en" route={route} services={services}/>;}
