'use client';
import{useEffect,useSyncExternalStore}from'react';
import{track}from'../lib/track';

// Visit counting through Umami. Rendered only when it is configured (lib/analytics.js).
// Links are read at click time, so pages need no tracking attributes and keep working when the script is blocked.
const KEY='meraphi-analytics',ALLOWED=['locale','service_id','product_id','cta_location','area'];
const optedOut=()=>{try{return localStorage.getItem(KEY)==='off';}catch{return false;}};
const refused=()=>navigator.globalPrivacyControl===true||navigator.doNotTrack==='1'||optedOut();
const PRODUCTS={'phera-whitelabel.vercel.app':'phera','pakai-sporta.vercel.app':'sporta'};
const place=el=>el.closest('header')?'header':el.closest('footer')?'footer':el.closest('main>section,main>nav,main>a')?.className.split(' ')[0]||'page';

export default function Analytics({src,websiteId,locale,route}){
 useEffect(()=>{
  if(refused())return;
  let waiting=[];
  const flush=()=>{if(window.umami){for(const e of waiting)window.umami.track(...e);waiting=[];}};
  const send=e=>{
   if(refused())return;
   const data={locale};for(const k of ALLOWED)if(e.detail.data[k]!==undefined)data[k]=e.detail.data[k];
   waiting.push([e.detail.name,data]);flush();
  };
  const click=e=>{
   const link=e.target.closest?.('a[href]');if(!link)return;
   const cta_location=place(link);
   if(link.protocol==='mailto:')return track('email_click',{cta_location:link.dataset.email==='draft'?'form_draft':cta_location});
   if(PRODUCTS[link.hostname])return track('product_outbound_click',{product_id:PRODUCTS[link.hostname],cta_location});
   if(link.origin===location.origin&&/^\/(id\/)?contact\/$/.test(link.pathname))track('contact_cta_click',{cta_location});
  };
  document.addEventListener('meraphi:track',send);document.addEventListener('click',click);
  let script=document.querySelector('script[data-website-id]');
  if(!script){
   script=document.createElement('script');script.async=true;script.src=src;
   Object.assign(script.dataset,{websiteId,excludeSearch:'true',excludeHash:'true',doNotTrack:'true'});
   document.head.append(script);
   // One view event per page load, even when effects run twice in development.
   if(/^(services|solutions|locations)\//.test(route))track('service_view',{service_id:route});
   if(route==='pricing')track('pricing_view');
  }
  script.addEventListener('load',flush);
  return()=>{document.removeEventListener('meraphi:track',send);document.removeEventListener('click',click);script.removeEventListener('load',flush);};
 },[src,websiteId,locale,route]);
 return null;
}

const listen=fn=>{addEventListener('meraphi:choice',fn);return()=>removeEventListener('meraphi:choice',fn);};
export function AnalyticsChoice({t}){
 const off=useSyncExternalStore(listen,optedOut,()=>false);
 const change=()=>{try{off?localStorage.removeItem(KEY):localStorage.setItem(KEY,'off');}catch{}
  // Umami's own switch, for the pageview it sends by itself on the next page.
  try{off?localStorage.removeItem('umami.disabled'):localStorage.setItem('umami.disabled','1');}catch{}
  dispatchEvent(new Event('meraphi:choice'));};
 return <p className="analytics-choice" role="status">{off?t.stateOff:t.stateOn} <button type="button" className="text-button" onClick={change}>{off?t.on:t.off}</button></p>;
}
