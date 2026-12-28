// Turns the raw Wix originals (wix-export/media) into clean project assets:
// rotated by EXIF, resized, all metadata (EXIF, GPS) dropped.
import sharp from 'sharp';
import { mkdir, readdir, copyFile } from 'node:fs/promises';
const SRC = 'wix-export/media/', OUT = 'src/assets/';
const files = await readdir(SRC);
const find = (id) => SRC + (files.find((f) => f.startsWith('dcd866_' + id)) ?? (() => { throw new Error('missing ' + id); })());
export const PHOTOS = {
  'trucks': '200e9790', 'dam-aerial': '28843724', 'winter-field': '41069271', 'pipeline-sunset': '87f778e6',
  'air-canada-park': '415b3eaa', 'lynn-lake-1': '0ac9f640', 'lynn-lake-2': 'b8af9b0b', 'red-river-locate': '92e8c979',
  'aviation-1': 'f0e6c358', 'aviation-2': 'd77194b5', 'nzenman': '8a10e8aa', 'mmtp': 'ae3c0e0d', 'cattails': '4e2ece66',
  'graymont': '5873db40', 'sage-creek-1': '18343a03', 'sage-creek-2': '40614841', 'total-station': '71d92014', 'peat-moss': 'd01c9766',
  'construction-survey': 'b1cdd2fb', 'orthomosaic': '90223703', 'private-locate': '92e87b8c', 'locate-before': 'f1ddd3b9', 'locate-after': '7edd053d',
  'drone-flight': 'd01405b2', 'panel-forward-summit-1': '2a9fd4ca', 'panel-forward-summit-2': 'f5716ff7', 'panel-mmf': 'bce42243', 'panel-ccab-40': '69ea12d5',
  'colin-rivard': '9cdcf9aa', 'travis-thoring': '6dfe34d1', 'martin-formela': 'a6d1a75c', 'ryan-palmer': 'bfcf5f16', 'brayden-malvern': 'c55b6e30', 'sukh-mahal': 'a19fc4cc',
  'video-about': '6d2ecc42', // video-home.jpg is a frame taken at 2 s of home.mp4
};
const LOGOS = {
  'ccib': '686e855f', 'isn': '766739eb', 'mmf': '55379ae0', 'mhca': 'aae0fd50',
  'client-seko': 'a09c40b1', 'client-nasta': '10dff172', 'client-ernst-hansch': '4ad5c152', 'client-bird': 'a4c9c8cb', 'client-alamos-gold': 'cd0d52bf', 'client-con-pro': '3bf040aa',
  'client-tractus': 'e114652d', 'client-aecom': 'bedb0e1f', 'client-almita': '5bfb9cd0', 'client-forbes': 'd3206480', 'client-aecon': '03c308d8', 'client-penn-co': '8b33f2b7',
};
for (const d of ['photos', 'logos', 'brand']) await mkdir(OUT + d, { recursive: true });
await mkdir('public/video', { recursive: true });
const jobs = [];
for (const [n, id] of Object.entries(PHOTOS)) jobs.push(() => sharp(find(id), { limitInputPixels: false }).autoOrient()
  .resize({ width: n === 'winter-field' ? 3000 : 2400, height: 2400, fit: 'inside', withoutEnlargement: true })
  .flatten({ background: '#d3d8dc' }).jpeg({ quality: 86, mozjpeg: true }).toFile(`${OUT}photos/${n}.jpg`));
for (const [n, id] of Object.entries(LOGOS)) jobs.push(() => sharp(find(id)).trim({ threshold: 12 }).resize({ width: 640, height: 320, fit: 'inside', withoutEnlargement: true }).png({ compressionLevel: 9, palette: true }).toFile(`${OUT}logos/${n}.png`));
jobs.push(() => sharp(find('d0efaa18')).trim().resize({ width: 1400 }).png({ palette: true, quality: 90 }).toFile(OUT + 'photos/drone-cutout.png'));
// Map: the original is grey land on white. Keep the shape, move it into the alpha channel so each design can colour it.
jobs.push(async () => {
  const { data, info } = await sharp(find('ef4bd667')).flatten({ background: '#fff' }).resize({ width: 1400 }).greyscale().raw().toBuffer({ resolveWithObject: true });
  const px = Buffer.alloc(info.width * info.height * 4);
  for (let i = 0; i < info.width * info.height; i++) px[i * 4 + 3] = Math.max(0, Math.min(255, ((255 - data[i * info.channels]) / 44) * 255));
  await sharp(px, { raw: { width: info.width, height: info.height, channels: 4 } }).webp({ quality: 80, alphaQuality: 80 }).toFile(OUT + 'brand/canada.webp');
  console.log('map', info.width, info.height);
});
// Logo: original parts, assembled the way the Wix header does it. No shapes are redrawn.
jobs.push(async () => {
  const H = 300, mark = await sharp(find('94418405')).trim().png().toBuffer();
  const part = async (id, h) => sharp(await sharp(find(id)).trim().png().toBuffer()).resize({ height: h }).png().toBuffer({ resolveWithObject: true });
  const a = await part('38ade4ef', H), re = await part('bbf49ee1', H);
  const o = await sharp(mark).resize({ height: Math.round(H * 1.1) }).png().toBuffer({ resolveWithObject: true });
  const g = 34, W = a.info.width + o.info.width + re.info.width + g * 2, T = o.info.height;
  const word = await sharp({ create: { width: W, height: T, channels: 4, background: '#0000' } }).composite([
    { input: a.data, left: 0, top: T - H - 14 }, { input: o.data, left: a.info.width + g, top: 0 }, { input: re.data, left: W - re.info.width, top: T - H - 14 }]).png().toBuffer();
  const white = async (buf) => { const m = await sharp(buf).ensureAlpha().metadata(); return sharp({ create: { width: m.width, height: m.height, channels: 3, background: '#fff' } }).joinChannel(await sharp(buf).ensureAlpha().extractChannel(3).toBuffer()).png().toBuffer(); };
  const save = (b, n, w) => sharp(b).resize({ width: w }).png({ compressionLevel: 9 }).toFile(`${OUT}brand/${n}.png`);
  await Promise.all([save(word, 'wordmark', 1000), save(await white(word), 'wordmark-white', 1000), save(mark, 'mark', 512), save(await white(mark), 'mark-white', 512)]);
  await sharp(mark).resize(180, 180, { fit: 'contain', background: '#fff' }).flatten({ background: '#fff' }).png().toFile('public/apple-touch-icon.png');
  await sharp(mark).resize(48, 48, { fit: 'contain', background: '#0000' }).png().toFile('public/favicon.png');
});
jobs.push(() => copyFile(SRC + 'home-720p.mp4', 'public/video/home.mp4'), () => copyFile(SRC + 'about-720p.mp4', 'public/video/about.mp4'));
let i = 0; await Promise.all(Array.from({ length: 6 }, async () => { while (i < jobs.length) await jobs[i++](); }));
console.log('done', jobs.length);
