import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
const root=resolve(import.meta.dirname,'..');
const sources=JSON.parse(await readFile(join(root,'internal/source-config.json'),'utf8'));
const {showcase:ref,pheraScreens:phera,portfolioImages}=sources;
const source=JSON.parse(await readFile(join(ref,'src/generated/projects.json'),'utf8'));
const ids=['flamboys','sicater','magicpin','2watuju','digivass','worldofbooth','duzz','ubmstorage'];
const curated={
 flamboys:['flamboys/Admin - DashboardAnalytics.png','flamboys/Admin - LogRORDetails.png','flamboys/Admin - InventoryList.png'],
 sicater:['sicater/Web-Dashboard.png','sicater/Web-Revenue.png','sicater/Web-MeterMap.png'],
 magicpin:['magicpin/DashboardGuest3.png','magicpin/Web - Map Tiles - List Map.png','magicpin/Mobile - Pin Detail.png'],
 '2watuju':['2watuju/DashboardCatalog.png','2watuju/ProjectDetail.png','2watuju/ProjectReview.png'],
 digivass:['digivass/AdminDashboard.png','digivass/AdminCreateSurvey.png','digivass/MobileMockup.png'],
 worldofbooth:['worldOfBooth/MainMenu.png','worldOfBooth/Gameplay1.png','worldOfBooth/Booth - Result Review.png'],
 duzz:['duzz/Gallery.png','duzz/Camera.png','duzz/Main + Studio.png'],
 ubmstorage:['ubmstorage/LP - 3D PSP.png','ubmstorage/PSP - Menu Custom UI.png','ubmstorage/PSP - Product Catalog.png']
};
const mediaPath=join(root,'src/lib/media.json');
const media=JSON.parse(await readFile(mediaPath,'utf8'));
const manifest={preparedOn:'2026-11-30',assets:[]};
await mkdir(join(root,'public/images/work'),{recursive:true});await mkdir(join(root,'public/images/phera'),{recursive:true});
async function prepare(input,relative,width=1600){const buffer=await readFile(input);const output=await sharp(buffer).rotate().resize({width,withoutEnlargement:true}).webp({quality:82}).toBuffer();await writeFile(join(root,'public',relative),output);const meta=await sharp(output).metadata();manifest.assets.push({source:input,output:'/'.concat(relative),sourceSha256:createHash('sha256').update(buffer).digest('hex'),width:meta.width,height:meta.height,bytes:output.length});return{src:'/'+relative,width:meta.width,height:meta.height};}
for(const id of ids){const p=source.projects.find(p=>p.id===id);if(!p)throw Error('Missing source project '+id);const cover=await prepare(join(ref,'public/thumbnails',id+'.webp'),'images/work/'+id+'-cover.webp');const shots=[];
 for(const[index,file]of curated[id].entries()){const input=join(portfolioImages,file);shots.push({...await prepare(input,'images/work/'+id+'-'+(index+1)+'.webp'),label:p.name});}media[id]={cover,shots};}
const shots=[];for(const name of ['cashier','dashboard','products','store-settings','reports'])shots.push({...await prepare(join(phera,name+'.png'),'images/phera/'+name+'.webp'),label:name});media.phera={cover:shots[0],shots};
await writeFile(mediaPath,JSON.stringify(media,null,2));await writeFile(join(root,'internal/asset-provenance.json'),JSON.stringify(manifest,null,2));
console.log(JSON.stringify({images:manifest.assets.length,bytes:manifest.assets.reduce((n,a)=>n+a.bytes,0),sourcesReadOnly:true}));
