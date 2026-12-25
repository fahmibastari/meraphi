// Contact sheets of the scroll-driven pages, for visual review. The server must be running.
// Usage: node scripts/motion-capture.mjs <output-folder> <width>x<height> <step in screens> <page> [page ...]
// ENGINE=webkit or firefox checks another browser engine (ENGINE_PATH points at a specific build).
// Pages are written without slashes at the ends: home, products, id, id/work/flamboys.
import*as engines from'@playwright/test';import sharp from'sharp';import{mkdirSync}from'node:fs';import{join}from'node:path';
const[out,size,step,...names]=process.argv.slice(2),paths=names.map(n=>n==='home'?'/':'/'+n+'/'),[width,height]=size.split('x').map(Number),base=process.env.PREVIEW_URL||'http://127.0.0.1:4180';mkdirSync(out,{recursive:true});
const w=width>height?480:240,h=Math.round(w*height/width),cols=width>height?4:8,engine=process.env.ENGINE||'chromium',browser=await engines[engine].launch(engine==='chromium'?{channel:'chrome'}:{executablePath:process.env.ENGINE_PATH||undefined});
try{await Promise.all(paths.map(async path=>{
 const page=await browser.newPage({viewport:{width,height}}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await page.goto(base+path,{waitUntil:"networkidle"});await page.evaluate(async()=>{await document.fonts.ready;for(const i of document.images){i.loading='eager';}await Promise.all([...document.images].map(i=>i.decode()));});await page.waitForTimeout(1500);
 const max=await page.evaluate(()=>document.documentElement.scrollHeight-innerHeight),stops=[];for(let y=0;y<max;y+=step*height)stops.push(y);stops.push(max);
 const cells=[];for(const[i,y]of stops.entries()){await page.evaluate(top=>scrollTo({top,behavior:'instant'}),y);await page.waitForTimeout(900);cells.push({input:await sharp(await page.screenshot()).resize(w,h).toBuffer(),left:(i%cols)*(w+6),top:Math.floor(i/cols)*(h+6)});}
 const name=(path.replace(/^\/|\/$/g,'').replaceAll('/','-')||'home')+'-'+width+(engine==='chromium'?'':'-'+engine)+'.png';
 await sharp({create:{width:cols*(w+6),height:Math.ceil(stops.length/cols)*(h+6),channels:3,background:'#888'}}).composite(cells).png().toFile(join(out,name));
 console.log(name,'overflow:',await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),'errors:',errors);
}));}finally{await browser.close();}
