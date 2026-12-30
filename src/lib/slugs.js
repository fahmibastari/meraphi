// Every page has one route key shared by both languages. Only the public address is translated here,
// so the language switch, canonical, hreflang, sitemap and internal links all read the same table.
// Changing a published address needs a permanent redirect in next.config.mjs.
export const SLUGS={
 'concepts':{en:'concepts',id:'katalog'},
 ...Object.fromEntries(['nara','sesaat','pilar','lumi','praba','laju','nadi','timur','sumi','raut','kala','tindih','palung','lumut','pipit','kamar','pijar','lantai','sinyal','ctrlz','sisa','rewind','rali','serambi','buih','smash','kunci','jalur','napas','teduh','kelana','temu'].map(id=>['concepts/'+id,{en:'concepts/'+id,id:'katalog/'+id}])),
 'concepts/sela':{en:'concepts/sela',id:'katalog/sela'},
 'concepts/lintas':{en:'concepts/lintas',id:'katalog/lintas'},
 'concepts/takar':{en:'concepts/takar',id:'katalog/takar'},
 'services/website':{en:'services/website-development',id:'services/pembuatan-website'},
 'services/custom-app':{en:'services/custom-web-applications',id:'services/pembuatan-aplikasi-custom'},
 'services/process':{en:'services/business-process-digitalisation',id:'services/digitalisasi-bisnis'},
 'services/api':{en:'services/api-integration',id:'services/integrasi-api'},
 'services/mobile':{en:'services/mobile-app-development',id:'services/pembuatan-aplikasi-mobile'},
 'services/maintenance':{en:'services/website-maintenance',id:'services/maintenance-website'},
 'solutions/pos':{en:'solutions/custom-pos',id:'solutions/aplikasi-kasir-custom'},
 'solutions/coffee':{en:'solutions/coffee-shop',id:'solutions/coffee-shop'},
 'solutions/sports':{en:'solutions/sports-club',id:'solutions/klub-olahraga'},
 'solutions/logistics':{en:'solutions/logistics',id:'solutions/logistik'},
 'solutions/hotel':{en:'solutions/hotel',id:'solutions/hotel'},
 'locations/lampung':{en:'locations/lampung',id:'lokasi/lampung'},
 'solutions/field':{en:'solutions/field-data-collection',id:'solutions/pencatatan-lapangan'},
 'solutions/roastery':{en:'solutions/coffee-roastery',id:'solutions/roastery-kopi'},
 'products/phera':{en:'products/phera-pos',id:'products/phera-pos'},
 'insights/website-cost':{en:'insights/company-website-cost',id:'insights/biaya-pembuatan-website-perusahaan'},
 'insights/excel-to-app':{en:'insights/when-to-replace-spreadsheets',id:'insights/kapan-beralih-dari-excel-ke-aplikasi'},
};
export const routeNames=['work','products','services','solutions','pricing','studio','contact','privacy'];
/** Public path for a route key. A key may carry a #hash or ?query, which is kept. */
export function pathFor(locale,route=''){
 const[,key,rest]=/^([^?#]*)(.*)$/.exec(route),clean=key.replace(/^\/+|\/+$/g,'');
 return(locale==='id'?'/id/':'/')+(clean?(SLUGS[clean]?.[locale]??clean)+'/':'')+rest;
}
/** Route key for a public address in one language, or undefined when that address belongs to the other language. */
export function keyFor(locale,address){
 const found=Object.keys(SLUGS).find(key=>SLUGS[key][locale]===address);
 return found??(address in SLUGS?undefined:address);
}
