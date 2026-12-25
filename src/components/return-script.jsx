// Runs before first paint, so it has to be inline. Going back from a project shrinks its cover into the
// matching picture when that picture is on screen; otherwise the pages simply cross-fade.
const code=`(()=>{const seen=e=>{const r=e.getBoundingClientRect();return r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth&&getComputedStyle(e).visibility!=='hidden'};
addEventListener('pageswap',e=>{if(!e.viewTransition)return;const c=document.querySelector('.project-cover');if(c&&!seen(c))c.style.viewTransitionName='none'});
addEventListener('pagereveal',e=>{const from=window.navigation?.activation?.from?.url;if(!e.viewTransition||!from)return;const path=new URL(from).pathname;if(!/\\/work\\/[^/]+\\/$/.test(path)||document.querySelector('.project-cover'))return;
for(const a of document.querySelectorAll('a[href="'+path+'"]')){const p=a.matches('[data-morph]')?a:a.querySelector('[data-morph]');if(!p||!seen(p))continue;p.style.viewTransitionName='project-cover';e.viewTransition.finished.finally(()=>{p.style.viewTransitionName=''});break}})})()`;
export default function ReturnScript(){return <script dangerouslySetInnerHTML={{__html:code}}/>;}
