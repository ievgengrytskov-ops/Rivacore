// Copies finished 3D renders into the project: node scripts/ride-assets.mjs <folder with PNG renders>
import sharp from 'sharp';
import { existsSync, mkdirSync } from 'node:fs';
const d = process.argv[2], out = 'src/assets/ride/';
mkdirSync(out, { recursive: true });
for (const k of ['s1', 's2', 's3', 's4', 's5', 's6', 'under']) {
  const f = `${d}/plate-${k}.png`;
  if (!existsSync(f)) continue;
  const i = await sharp(f).jpeg({ quality: 90, chromaSubsampling: '4:4:4' }).toFile(`${out}${k}.jpg`);
  console.log(k, i.width, i.height, Math.round(i.size / 1024) + ' KB');
}
for (const k of ['truck-day', 'truck-wet', 'truck-snow', 'truck-gold', 'drone-body', 'drone-prop', 'pipes']) {
  const f = `${d}/${k}.png`;
  if (!existsSync(f)) continue;
  const i = await sharp(f).webp({ quality: 92, alphaQuality: 95 }).toFile(`${out}${k}.webp`);
  console.log(k, i.width, i.height, Math.round(i.size / 1024) + ' KB');
}
for (const n of [1, 2, 3, 4]) {
  const f = `${d}/plate-soil${n}.png`;
  if (!existsSync(f)) continue;
  const i = await sharp(f).removeAlpha().modulate({ saturation: [0.85, 0.62, 0.55, 0.8][n - 1], brightness: [1.25, 1.05, 1, 1.3][n - 1] }).jpeg({ quality: 88 }).toFile(`${out}soil${n}.jpg`);
  console.log('soil', n, Math.round(i.size / 1024) + ' KB');
}
