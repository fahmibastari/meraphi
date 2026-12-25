'use client';
import{useEffect,useRef}from'react';
import{scrub,clamp,ease,mix}from'../lib/scrub';

// The founder's portrait as a camera move. The name is written on the wall above; the camera tilts down
// to the face, then the frame closes into the portrait. On wide screens the profile text arrives beside it,
// otherwise it follows below the picture. Units are screens of scroll.
const RATIO=1671/941,FACE=.46,CROP=.69,TILT=1,CLOSE=[.95,1.5];
export default function Founder({name,alt,children}){
 const root=useRef(null);
 useEffect(()=>{
  const el=root.current,track=el.firstElementChild,stage=track.firstElementChild,frame=stage.firstElementChild,camera=frame.firstElementChild,wall=camera.lastElementChild;let W,H,w0,y1,slot;
  return scrub({stage,
   measure(){
    el.classList.add('is-live');W=stage.clientWidth;H=stage.clientHeight;w0=Math.max(W,H/RATIO*1.35);
    y1=Math.min(0,Math.max(H-w0*RATIO,H*.47-w0*RATIO*FACE));
    const css=getComputedStyle(stage),side=parseFloat(css.paddingLeft),beside=css.getPropertyValue('--beside').trim()==='1';
    const h=beside?Math.min((W-side*2)*.45,H*.74)*1.06:Math.min((W-side*2)*1.15,H*.74),w=beside?h/1.06:Math.min(W-side*2,h);
    slot={w,h,x:side,y:beside?(H-h)/2:24};el.style.setProperty('--lap',Math.round(H-h-24)+'px');
    camera.style.width=w0+'px';wall.style.fontSize=Math.min(W*.275,w0*.3)+'px';
   },
   goal:()=>Math.min(3,Math.max(-1,-track.getBoundingClientRect().top/H)),
   draw(s){
    const p=ease(clamp((s-CLOSE[0])/(CLOSE[1]-CLOSE[0]))),tilt=y1*ease(clamp(s/TILT)),w=mix(w0,slot.w,p);
    const x=mix((W-w0)/2,slot.x,p),y=mix(tilt,slot.y-(slot.w*RATIO-slot.h)*CROP,p),l=slot.x*p,t=slot.y*p,r=(W-slot.x-slot.w)*p,b=(H-slot.y-slot.h)*p;
    frame.style.clipPath=`inset(${t.toFixed(1)}px ${r.toFixed(1)}px ${b.toFixed(1)}px ${l.toFixed(1)}px round ${(3*p).toFixed(1)}px)`;
    camera.style.transform=`translate(${x.toFixed(2)}px,${y.toFixed(2)}px) scale(${(w/w0).toFixed(5)})`;
    wall.style.opacity=clamp(1-p*2.5).toFixed(3);
   },
   clear(){el.classList.remove('is-live');el.removeAttribute('style');for(const n of[frame,camera,wall])n.removeAttribute('style');},
  });
 },[]);
 return <section className="founder wide" ref={root} aria-labelledby="founder-name">
  <div className="founder-track"><div className="founder-stage"><figure className="founder-frame"><div className="founder-camera">
   <img src="/images/founder.webp" width={941} height={1671} alt={alt} decoding="async"/>
   <p className="founder-wall" aria-hidden="true">{name.split(' ').map(w=><span key={w}>{w}</span>)}</p>
  </div></figure></div></div>
  <div className="studio-copy"><div>{children}</div></div>
 </section>;
}
