// Builds the phone-sized copies (800 and 1200 px wide) of the pictures listed in src/lib/pictures.js users:
// every project cover and thumbnail and the Phera covers. Also the founder portrait.
// Run after changing one of those images: npm run assets:small
import{mkdir,readFile,stat}from'node:fs/promises';import{basename,join,resolve}from'node:path';import sharp from'sharp';import{WIDTHS}from'../src/lib/pictures.js';import{detailPages}from'../src/lib/pages.js';
const pub=join(resolve(import.meta.dirname,'..'),'public'),media=JSON.parse(await readFile(new URL('../src/lib/media.json',import.meta.url),'utf8')),out=join(pub,'images/small');await mkdir(out,{recursive:true});
const list=new Set(Object.values(media).flatMap(m=>[m.cover,m.thumbnail]).filter(Boolean).map(i=>i.src));
for(const i of Object.values(media.phera.covers).flat())list.add(i.src);
for(const p of Object.values(detailPages))if(typeof p.hero==='number')list.add(media[p.cover].shots[p.hero].src);
let before=0,after=0;
for(const src of list){before+=(await stat(join(pub,src))).size;for(const width of WIDTHS){const info=await sharp(join(pub,src)).resize({width}).webp({quality:80,effort:6}).toFile(join(out,basename(src,'.webp')+'-'+width+'.webp'));if(width===800)after+=info.size;}}
const portrait=await sharp(join(pub,'images/PP.png')).webp({quality:84,effort:6}).toFile(join(pub,'images/founder.webp'));
console.log(list.size+' pictures',Math.round(before/1024)+'KB ->',Math.round(after/1024)+'KB at 800px; portrait',Math.round(portrait.size/1024)+'KB');
