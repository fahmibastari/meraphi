export const clamp=v=>Math.min(1,Math.max(0,v)),ease=v=>v*v*(3-2*v),mix=(a,b,f)=>a+(b-a)*f;

// Shared loop for scroll-driven scenes. goal() returns the scroll position in screens; draw(s) paints it.
// The value eases towards the goal and the loop sleeps once it arrives. With reduced motion nothing
// runs and clear() restores the still layout from the stylesheet.
export function scrub({stage,measure,goal,draw,clear}){
 const still=matchMedia('(prefers-reduced-motion: reduce)');let shown=0,frame=0,before=0;
 // A frame can be stamped slightly before the wake-up that asked for it; time never runs backwards here.
 const tick=now=>{const to=goal(),dt=Math.min(64,Math.max(0,now-before));before=now;shown+=(to-shown)*(1-Math.exp(-dt/120));if(Math.abs(to-shown)<.0006)shown=to;draw(shown);frame=shown===to?0:requestAnimationFrame(tick);};
 const wake=()=>{if(!frame&&!still.matches){before=performance.now();frame=requestAnimationFrame(tick);}};
 const reset=()=>{cancelAnimationFrame(frame);frame=0;if(still.matches)return clear();measure();shown=goal();draw(shown);};
 reset();
 const size=new ResizeObserver(reset);size.observe(stage);addEventListener('scroll',wake,{passive:true});still.addEventListener('change',reset);
 return()=>{cancelAnimationFrame(frame);size.disconnect();removeEventListener('scroll',wake);still.removeEventListener('change',reset);};
}
