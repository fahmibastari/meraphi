'use client';
import{useState,useRef,useEffect}from'react';
const labels={en:{title:'Phera product preview'},id:{title:'Pratinjau produk Phera'}};
export default function PheraPreview({locale='en',media,mode='screens',eager=false}){
 const[active,setActive]=useState(0),root=useRef(null),t=labels[locale];
 const images=mode==='poster'?media.covers[locale]:['cashier','dashboard','products'].map(label=>media.shots.find(i=>i.label===label));
 useEffect(()=>{const link=root.current?.closest('a');if(!link)return;const focus=()=>setActive(1),blur=()=>setActive(0),key=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();setActive(i=>(i+(e.key==='ArrowRight'?1:images.length-1))%images.length);}};link.addEventListener('focus',focus);link.addEventListener('blur',blur);link.addEventListener('keydown',key);return()=>{link.removeEventListener('focus',focus);link.removeEventListener('blur',blur);link.removeEventListener('keydown',key);};},[images.length]);
 const pointer=e=>{if(e.pointerType!=='mouse')return;const bounds=e.currentTarget.getBoundingClientRect(),fraction=(e.clientX-bounds.left)/bounds.width;setActive(fraction<.5?1:2);};
 const leave=()=>{if(root.current?.closest('a')?.matches(':focus'))return;setActive(0);};
 return <div ref={root} className={'phera-preview phera-preview-'+mode} data-view={['cashier','dashboard','products'][active]}>
  <div className="phera-preview-stage" onPointerEnter={pointer} onPointerMove={pointer} onPointerLeave={leave}>
   <div className="preview-frames" role="img" aria-label={t.title}>
    {images.map((image,index)=><img key={image.src} className={index===active?'preview-frame is-active':'preview-frame'} src={image.src} width={image.width} height={image.height} alt="" aria-hidden="true" loading={eager||index>0?'eager':'lazy'} fetchPriority={eager&&index===0?'high':undefined} draggable="false"/>)}
   </div>
  </div>
 </div>;
}
