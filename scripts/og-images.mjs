// Social preview pictures (1200x630) from the existing project covers. Run after a cover changes:
//   npm run assets:og
import { mkdirSync, readFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import sharp from 'sharp';
const root = resolve(import.meta.dirname, '..'), out = join(root, 'public/images/og'), media = JSON.parse(readFileSync(join(root, 'src/lib/media.json'), 'utf8'));
mkdirSync(out, { recursive: true });
// Covers carry their title at the top; these two also have a line at the bottom.
const CENTRE = ['trigon', 'gjls-concept'];
const make = (image, name) => sharp(join(root, 'public', image.src)).resize(1200, 630, { fit: 'cover', position: CENTRE.includes(name) ? 'centre' : 'top' }).jpeg({ quality: 82, mozjpeg: true }).toFile(join(out, name + '.jpg'));
await Promise.all(Object.entries(media).flatMap(([id, m]) => id === 'phera' ? ['en', 'id'].map(l => make(m.covers[l][0], 'phera-' + l)) : [make(m.thumbnail ?? m.cover, id)]));
console.log('og images written to public/images/og');
