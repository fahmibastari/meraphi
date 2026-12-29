'use client';
import{useEffect,useRef}from'react';
import{copy}from'../lib/content';
import{scrub,clamp,ease,mix}from'../lib/scrub';

// SPORTA seen by everyone who uses it: each role's screen swims past, rests in the middle, then makes room
// for the next. LENGTH is the scroll per role, in screens. The stylesheet holds the still version.
const LENGTH=.88,REST=.13;
export default function SportaLane({locale,shots}){
 const t=copy[locale].lane,root=useRef(null);
 useEffect(()=>{
  const track=root.current,stage=track.firstElementChild,list=stage.querySelector('ol'),items=[...list.children],rope=stage.querySelector('.lane-rope'),last=items.length-1;let W,H,centres;
  return scrub({stage,
   measure(){track.classList.add('is-live');W=stage.clientWidth;H=stage.clientHeight;centres=items.map(el=>el.offsetLeft+el.offsetWidth/2);},
   goal:()=>Math.min(last,Math.max(0,(-track.getBoundingClientRect().top/H-REST)/LENGTH)),
   draw(s){
    const i=Math.min(last-1,Math.floor(s)),at=i+ease(clamp((s-i-.2)/.6));
    list.style.transform=`translate3d(${W/2-mix(centres[i],centres[i+1],at-i)}px,0,0)`;
    items.forEach((el,n)=>el.style.setProperty('--on',ease(clamp(1.15-Math.abs(at-n)*1.4)).toFixed(3)));
    rope.style.setProperty('--done',((at+1)/items.length).toFixed(4));
   },
   clear(){track.classList.remove('is-live');for(const el of[list,rope,...items])el.removeAttribute('style');},
  });
 },[]);
 return <section className="lane" ref={root} aria-labelledby="lane-title"><div className="lane-stage">
  <p id="lane-title" className="page-label">{t.title}</p>
  <ol>{shots.map((image,i)=><li key={image.src} className={image.phone?undefined:'is-phone'}>
   <figure><picture>{image.phone&&<source media="(max-aspect-ratio:1/1)" srcSet={image.phone}/>}<img src={image.src} width={image.width} height={image.height} alt={image.caption[locale]} loading="lazy" draggable="false"/></picture></figure>
   <div className="lane-text"><h3>{t.roles[i][0]}</h3><p>{t.roles[i][1]}</p></div>
  </li>)}</ol>
  <div className="lane-rope" aria-hidden="true"/>
 </div></section>;
}
