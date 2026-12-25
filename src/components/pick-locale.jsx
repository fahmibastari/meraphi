'use client';
import{useEffect,useSyncExternalStore}from'react';

// The 404 page is one static file for every address, so the language is chosen from the URL in the browser.
const none=()=>()=>{},indonesian=()=>/^\/id(\/|$)/.test(location.pathname);
export default function PickLocale({en,id,idTitle}){
 const isId=useSyncExternalStore(none,indonesian,()=>false);
 useEffect(()=>{if(isId){document.documentElement.lang='id';document.title=idTitle;}},[isId,idTitle]);
 return isId?id:en;
}
