'use client';
import{useState,useRef,useEffect}from'react';
const labels={en:{title:'Phera product preview',names:['Cashier','Overview','Menus'],show:'Show the screen:',controls:'Choose a Phera screen'},id:{title:'Pratinjau produk Phera',names:['Kasir','Ringkasan','Menu'],show:'Tampilkan layar:',controls:'Pilih layar Phera'}};
export default function PheraPreview({locale='en',media,mode='screens',variant='default',controls=false,eager=false}){
 const[active,setActive]=useState(0),root=useRef(null),pinned=useRef(0),t=labels[locale];
 const images=mode==='poster'?media.covers[locale]:['cashier','dashboard','products'].map(label=>media.shots.find(i=>i.label===label));
 useEffect(()=>{const link=root.current?.closest('a');if(!link||controls)return;const focus=()=>setActive(1),blur=()=>setActive(0),key=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();setActive(i=>(i+(e.key==='ArrowRight'?1:images.length-1))%images.length);}};link.addEventListener('focus',focus);link.addEventListener('blur',blur);link.addEventListener('keydown',key);return()=>{link.removeEventListener('focus',focus);link.removeEventListener('blur',blur);link.removeEventListener('keydown',key);};},[images.length,controls]);
 const pointer=e=>{if(e.pointerType!=='mouse')return;const bounds=e.currentTarget.getBoundingClientRect(),fraction=(e.clientX-bounds.left)/bounds.width;setActive(fraction<.5?1:2);};
 const leave=()=>{if(root.current?.closest('a')?.matches(':focus'))return;setActive(pinned.current);};
 return <div ref={root} className={'phera-preview phera-preview-'+mode+' preview-'+variant} data-view={['cashier','dashboard','products'][active]}>
  {variant==='feature'&&<><span className="preview-paper preview-paper-back" aria-hidden="true"/><span className="preview-paper preview-paper-middle" aria-hidden="true"/></>}
  <div className="phera-preview-stage" onPointerEnter={pointer} onPointerMove={pointer} onPointerLeave={leave}>
   <div className="preview-frames" role="img" aria-label={t.title}>
    {images.map((image,index)=><img key={image.src} className={index===active?'preview-frame is-active':'preview-frame'} src={image.src} width={image.width} height={image.height} alt="" aria-hidden="true" loading={eager||index>0?'eager':'lazy'} fetchPriority={eager&&index===0?'high':undefined} draggable="false"/>)}
   </div>
  </div>
  {controls&&<div className="preview-controls" role="group" aria-label={t.controls}>{t.names.map((name,index)=><button key={name} type="button" aria-label={t.show+' '+name} aria-pressed={active===index} onClick={()=>{pinned.current=index;setActive(index);}}><span aria-hidden="true"/>{name}</button>)}</div>}
 </div>;
}
