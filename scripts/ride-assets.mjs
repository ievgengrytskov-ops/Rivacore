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
  let src = sharp(f);
  if (k.startsWith('truck')) { // a low sun throws the shadow out of the frame: let it fade before the edge
    const { width: w, height: h } = await sharp(f).metadata(), fade = (x2, y2, from) => ({ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><linearGradient id="g" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop offset="${from}" stop-opacity="1"/><stop offset="${(from + 1) / 2}" stop-opacity=".5"/><stop offset="1" stop-opacity="0"/></linearGradient><rect width="100%" height="100%" fill="url(#g)"/></svg>`), blend: 'dest-in' });
    src = sharp(await sharp(f).composite([fade(1, 0, 0.66), fade(0, 1, 0.88)]).png().toBuffer());
  }
  const i = await src.webp({ quality: 92, alphaQuality: 95 }).toFile(`${out}${k}.webp`);
  console.log(k, i.width, i.height, Math.round(i.size / 1024) + ' KB');
}
for (const n of [1, 2, 3, 4]) {
  const f = `${d}/plate-soil${n}.png`;
  if (!existsSync(f)) continue;
  const i = await sharp(f).removeAlpha().modulate({ saturation: [0.85, 0.62, 0.55, 0.8][n - 1], brightness: [1.25, 1.05, 1, 1.3][n - 1] }).jpeg({ quality: 88 }).toFile(`${out}soil${n}.jpg`);
  console.log('soil', n, Math.round(i.size / 1024) + ' KB');
}
