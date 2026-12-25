// Smaller copies made by scripts/small-images.mjs. The browser picks one from the size it needs.
export const WIDTHS=[800,1200];
export const sources=(image,sizes)=>({src:image.src,srcSet:[...WIDTHS.map(w=>'/images/small/'+image.src.split('/').pop().replace('.webp','-'+w+'.webp')+' '+w+'w'),image.src+' '+image.width+'w'].join(', '),sizes});
