'use client';
import{useEffect,useRef}from'react';
import{copy}from'../lib/content';
import{scrub,clamp,ease}from'../lib/scrub';

// Phera taken apart: the screens tilt into a stack, the top one lifts away to show the next while its
// name lights up, and the stack closes again. Units are screens of scroll. The stylesheet holds the open, still version.
const OPEN=.5,STEP=.55,CLOSE=.5;
export default function PheraStack({locale,shots}){
 const t=copy[locale].stack,root=useRef(null);
 useEffect(()=>{
  const track=root.current,stage=track.firstElementChild,pile=stage.querySelector('.stack-pile'),layers=[...pile.children],names=[...stage.querySelectorAll('li')],end=OPEN+STEP*layers.length;let H;
  return scrub({stage,
   measure(){H=stage.clientHeight;track.classList.add('is-live');},
   goal:()=>Math.min(end+CLOSE,Math.max(0,-track.getBoundingClientRect().top/H)),
   draw(s){
    const open=ease(clamp(s/OPEN))*(1-ease(clamp((s-end)/CLOSE))),at=(s-OPEN)/STEP-.5,closed=1-open,last=layers.length-1,near=Math.min(last,Math.max(0,at));
    pile.style.setProperty('--open',open.toFixed(4));pile.style.setProperty('--at',(2+(near-2)*open).toFixed(3));
    layers.forEach((el,i)=>{const far=Math.abs(near-i),w=ease(clamp(1.45-far*1.7)),on=ease(clamp((.5-far)/.14));el.style.setProperty('--gone',(ease(clamp((near-i-.3)/.55))*open).toFixed(3));el.style.setProperty('--dim',(open*(1-w)*.5).toFixed(3));names[i].style.setProperty('--on',on.toFixed(3));names[i].style.setProperty('--lit',Math.max(on,closed*(s>OPEN?1:0)).toFixed(3));});
   },
   clear(){track.classList.remove('is-live');for(const el of[pile,...layers,...names])el.removeAttribute('style');},
  });
 },[]);
 return <section className="stack wide" ref={root} aria-labelledby="stack-title"><div className="stack-stage">
  <div className="stack-copy"><h2 id="stack-title" className="page-label">{t.title}</h2><ol>{t.layers.map(([name,body])=><li key={name}><h3>{name}</h3><p>{body}</p></li>)}</ol></div>
  <div className="stack-view" aria-hidden="true"><div className="stack-pile">{shots.map((image,i)=><div key={image.src} className="stack-layer" data-i={i}><img src={image.src} width={image.width} height={image.height} alt="" loading="lazy" draggable="false"/></div>)}</div></div>
 </div></section>;
}
