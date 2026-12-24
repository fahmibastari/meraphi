import{connection}from'next/server';
import{PricingPage}from'../../../../components/site';
import{pageMetadata,origin}from'../../../../lib/routes';
import{loadPublicPricing}from'../../../../server/public-pricing.js';
export const metadata=pageMetadata('id','pricing');
export default async function Page(){await connection();const data=await loadPublicPricing('id');return <PricingPage locale="id" origin={origin} {...data}/>;}
