// Packs height and relief sheets for the ride: node scripts/geo-assets.mjs <folder with geo-*.png> [site ...]
import sharp from 'sharp';
import { existsSync } from 'node:fs';
const [dir, ...only] = process.argv.slice(2);
for (const k of only.length ? only : ['truck', 's1', 's2', 's3', 's4', 's5', 's6']) {
  const f = `${dir}/geo-${k}.png`;
  if (!existsSync(f)) { console.log('no', k); continue; }
  const i = await sharp(f).grayscale().webp({ quality: k === 'truck' ? 90 : 58, effort: 6 }).toFile(`src/assets/ride/geo-${k}.webp`);
  console.log(k, i.width, i.height, Math.round(i.size / 1024) + ' KB');
}
