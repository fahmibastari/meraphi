'use client';
import{useEffect}from'react';
// The picture inside a clicked project link grows into the cover of the next page (cross-document
// view transition, declared in motion.css). Browsers without support simply open the page.
export default function Motion(){
 useEffect(()=>{
  const all=()=>document.querySelectorAll('[data-morph],.project-cover,.sample>:first-child');
  const click=e=>{
   if(e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
   const link=e.target.closest?.('a'),picture=link?.matches('[data-morph]')?link:link?.querySelector('[data-morph]');if(!picture)return;
   for(const el of all())el.style.viewTransitionName='none';picture.style.viewTransitionName='project-cover';
  };
  const show=e=>{if(e.persisted)for(const el of all())el.style.viewTransitionName='';};
  document.addEventListener('click',click);addEventListener('pageshow',show);
  return()=>{document.removeEventListener('click',click);removeEventListener('pageshow',show);};
 },[]);
 return null;
}
