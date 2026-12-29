'use client';
import{useEffect,useRef}from'react';
import{pathFor}from'../lib/slugs';
import{sources}from'../lib/pictures';
import{scrub,clamp,ease,mix}from'../lib/scrub';

// Home opening: one continuous camera pull-back. It starts close on the two product covers, backs out until
// all projects hang on one wall, and ends with that wall as a small picture on the ivory page.
// Scroll position is the only input, so scrolling up plays the same shot in reverse.

// Wall position [along, across] from the centre. Landscape is 5-5-3; portrait swaps the axes.
// SPORTA hangs directly above Phera in both, so the two products can share the second shot.
const WALL={sporta:[0,-1],trigon:[2,-1],phera:[0,0],'sinar-sakti-sampoerna':[-1,-1],'gjls-concept':[-2,-1],flamboys:[1,-1],sicater:[-1,0],magicpin:[1,0],digivass:[-2,0],'2watuju':[2,0],duzz:[-1,1],worldofbooth:[0,1],ubmstorage:[1,1]};
const TALL={...WALL,sporta:[-1,0],sicater:[0,-1]};
const PITCH_X=1.06,PITCH_Y=.685,RATIO=.625;

// Real screens of scroll per unit below. The track height in pull-back.css is 100svh * (5.3 * PACE + 1).
const PACE=.8;
// at: scroll position in units of PACE. k: width of one picture, as the smaller of a share of stage width and height.
// x/y: where the Phera cover sits on the stage. spread: 1 = pictures in place, higher = further out (SPORTA stays at 1).
// last: how far the final row is held below the stage. panel: charcoal inset [top,right,bottom,left].
const SHOTS={
 landscape:[
  {at:0,hero:true,spread:4,last:1,panel:[0,0,0,0]},
  {at:.12,hero:true,spread:4,last:1,panel:[0,0,0,0]},
  {at:1,k:[.44,.64],x:.71,y:.72,spread:4,last:1,panel:[0,0,0,0]},
  {at:1.5,k:[.44,.64],x:.71,y:.72,spread:4,last:1,panel:[0,0,0,0]},
  {at:2.3,k:[.3,.48],x:.5,y:.46,spread:1,last:1,panel:[0,0,0,0]},
  {at:2.8,k:[.3,.48],x:.5,y:.46,spread:1,last:1,panel:[0,0,0,0]},
  {at:3.6,k:[.178,.29],x:.5,y:.335,spread:1,last:0,panel:[0,0,0,0]},
  {at:4.15,k:[.178,.29],x:.5,y:.335,spread:1,last:0,panel:[0,0,0,0]},
  {at:4.95,k:[.092,.3],x:.71,y:.5,spread:1,last:0,panel:[.25,.035,.25,.455]},
  {at:5.3,k:[.092,.3],x:.71,y:.5,spread:1,last:0,panel:[.25,.035,.25,.455]},
 ],
 portrait:[
  {at:0,hero:true,spread:5,last:1,panel:[0,0,0,0]},
  {at:.12,hero:true,spread:5,last:1,panel:[0,0,0,0]},
  {at:1,k:[.84,.4],x:.5,y:.44,spread:5,last:1,panel:[0,0,0,0]},
  {at:1.5,k:[.84,.4],x:.5,y:.44,spread:5,last:1,panel:[0,0,0,0]},
  {at:2.3,k:[.56,.26],x:.5,y:.36,spread:1,last:1,panel:[0,0,0,0]},
  {at:2.8,k:[.56,.26],x:.5,y:.36,spread:1,last:1,panel:[0,0,0,0]},
  {at:3.6,k:[.295,.14],x:.5,y:.315,spread:1,last:0,panel:[0,0,0,0]},
  {at:4.15,k:[.295,.14],x:.5,y:.315,spread:1,last:0,panel:[0,0,0,0]},
  {at:4.95,k:[.2,.1],x:.5,y:.245,spread:1,last:0,panel:[.04,.056,.55,.056]},
  {at:5.3,k:[.2,.1],x:.5,y:.245,spread:1,last:0,panel:[.04,.056,.55,.056]},
 ],
};
// Lean of the wall in degrees at the middle of each move between shots.
const LEAN=[0,8,0,20,0,-20,0,12,0];
// Text windows in the same scroll units: in from, in to, out from, out to.
const WINDOWS=[[-2,-1,.12,.6],[.72,1.05,1.45,1.75],[2.05,2.35,2.75,3.05],[3.35,3.65,4.1,4.4],[4.65,4.98,98,99]];

const PAIR=['phera','sporta'];

export default function PullBack({locale,projects,t}){
 const film=t.film,root=useRef(null);
 useEffect(()=>{
  const track=root.current,stage=track.firstElementChild,panel=stage.querySelector('.film-panel'),wall=stage.querySelector('.film-wall'),tiles=[...stage.querySelectorAll('.film-tile')],scenes=[...stage.querySelectorAll('[data-scene]')],lead=tiles.find(el=>el.dataset.id==='phera');
  let W,H,hero,shots,portrait,rest;
  const measure=()=>{
   W=stage.clientWidth;H=stage.clientHeight;portrait=W<H;
   // The opening shot is laid out in CSS so it is correct before this script runs.
   rest=new Map(tiles.map(el=>[el,{k:el.offsetWidth,x:el.offsetLeft+el.offsetWidth/2,y:el.offsetTop+el.offsetHeight/2}]));hero=rest.get(lead);
   shots=SHOTS[portrait?'portrait':'landscape'].map(s=>s.hero?{...s,...hero,turn:-3}:{...s,k:Math.min(s.k[0]*W,s.k[1]*H),x:s.x*W,y:s.y*H,turn:0});
  };
  const goal=()=>Math.max(0,scrollY/H/PACE);
  const draw=s=>{
   let i=0;while(i<shots.length-2&&s>=shots[i+1].at)i++;
   const a=shots[i],b=shots[i+1],f=ease(clamp((s-a.at)/(b.at-a.at))),k=Math.exp(mix(Math.log(a.k),Math.log(b.k),f)),x=mix(a.x,b.x,f),y=mix(a.y,b.y,f),spread=mix(a.spread,b.spread,f),last=mix(a.last,b.last,f),opening=mix(a.hero?1:0,b.hero?1:0,f);
   for(const el of tiles){
    if(el===lead){el.style.transform=`translate3d(${x-hero.x}px,${y-hero.y}px,0) rotate(${mix(a.turn,b.turn,f)}deg) scale(${k/hero.k})`;continue;}
    const at=rest.get(el),pair=el.dataset.id==='sporta',[p,q]=(portrait?TALL:WALL)[el.dataset.id],col=portrait?q:p,row=portrait?p:q,out=pair?1:spread;
    let cx=x+col*PITCH_X*k*out,cy=y+row*PITCH_Y*k*out+(row===(portrait?2:1)?last*H*.6:0),size=k,turn=0;
    // SPORTA has its own place in the opening shot too.
    if(pair&&opening){cx=mix(cx,at.x,opening);cy=mix(cy,at.y,opening);size=mix(k,at.k,opening);turn=3*opening;}
    const edge=Math.max(W,H)*.2,seen=cx+size/2>-edge&&cx-size/2<W+edge&&cy+size*RATIO/2>-edge&&cy-size*RATIO/2<H+edge;
    el.style.visibility=seen?'visible':'hidden';
    if(seen)el.style.transform=`translate3d(${cx-at.x}px,${cy-at.y}px,0) rotate(${turn}deg) scale(${size/at.k})`;
   }
   // The wall leans while the camera travels and stands square whenever there is something to read.
   const lean=Math.sin(Math.PI*f)*LEAN[i];
   wall.style.transform=lean?`perspective(${Math.max(W,H)*1.1}px) rotateX(${(lean*.55).toFixed(2)}deg) rotateY(${(-lean).toFixed(2)}deg) rotateZ(${(lean*.22).toFixed(2)}deg)`:'none';
   panel.style.clipPath=`inset(${a.panel.map((v,n)=>(mix(v,b.panel[n],f)*100).toFixed(3)+'%').join(' ')} round ${(b.panel[0]?f*4:a.panel[0]?4:0).toFixed(2)}px)`;
   scenes.forEach((el,n)=>{
    const[i0,i1,o0,o1]=WINDOWS[n],into=ease(clamp((s-i0)/(i1-i0))),out=ease(clamp((s-o0)/(o1-o0))),v=into*(1-out);
    el.style.setProperty('--in',v.toFixed(3));el.style.setProperty('--rise',(out>0?-out:1-into).toFixed(3));el.style.visibility=v>.01?'visible':'hidden';
   });
  };
  return scrub({stage,measure,goal,draw,clear(){for(const el of[panel,wall,...tiles,...scenes])el.removeAttribute('style');}});
 },[]);
 return <section className="film wide" ref={root}><div className="film-stage">
  <div className="film-panel" aria-hidden="true"/>
  <div className="film-wall" aria-hidden="true">{projects.map(p=><a key={p.id} data-id={p.id} className={'film-tile'+(p.id==='phera'?' film-lead':p.id==='sporta'?' film-pair':'')} href={pathFor(locale,'work/'+p.id)} tabIndex={-1} data-morph="" draggable="false"><img {...sources(p.image,PAIR.includes(p.id)?'(max-aspect-ratio:1/1) 88vw, 46vw':'(max-aspect-ratio:1/1) 56vw, 30vw')} width={p.image.width} height={p.image.height} alt={p.name} fetchPriority={PAIR.includes(p.id)?'high':'low'} decoding="async" draggable="false"/></a>)}</div>
  <div className="film-hero" data-scene=""><p className="film-wordmark">MERAPHI</p><div className="film-hero-copy"><h1>{t.hero}</h1><div className="actions"><a className="button button-cream" href={pathFor(locale,'contact')}>{t.discuss}<span aria-hidden="true">↗︎</span></a><a className="film-link" href={pathFor(locale,'work')}>{t.explore}</a></div></div></div>
  {film.scenes.map(([title,body],n)=><div key={title} className={'film-caption film-caption-'+(n+1)} data-scene=""><h2><span>{title.replace('{n}',projects.length)}</span></h2><p>{body}</p></div>)}
  <div className="film-caption film-end" data-scene=""><h2><span>{film.end}</span></h2><p>{film.endBody}</p><div className="actions"><a className="button button-brick" href={pathFor(locale,'contact')}>{t.discuss}<span aria-hidden="true">↗︎</span></a><a className="inline-link" href={pathFor(locale,'work')}>{t.allWork}<span aria-hidden="true">↗︎</span></a></div></div>
 </div></section>;
}
