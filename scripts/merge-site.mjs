// Puts the complete website (branch main) beside the five design options for the test address.
//   build main, build this branch, then here:  node scripts/merge-site.mjs <folder of main>/dist  &&  npx wrangler deploy
// Result: / is the choice with voting, /v1/ ... /v5/ the options, /home the complete website (its other pages keep their addresses).
import { cpSync, readdirSync, readFileSync, writeFileSync, appendFileSync, existsSync } from 'node:fs';
const site = process.argv[2]; if (!site || !existsSync(`${site}/index.html`)) throw new Error('give the dist folder of the complete website');
if (!readFileSync('dist/index.html', 'utf8').includes('data-vote=')) throw new Error('dist/index.html is not the choice page: build this branch first');
cpSync(site, 'dist', { recursive: true, filter: (f) => !/[\\/]dist[\\/]index\.html$/.test(f) }); // everything but its first page
appendFileSync('dist/_redirects', '/options / 302\n');
const link = '<a class="opts" href="/"><span class="l">All five designs</span><span class="s">Designs</span></a><style>.opts{margin-left:auto;display:grid;place-items:center;white-space:nowrap;padding:0 clamp(8px,1.4vw,22px);font:500 16px/1 var(--disp);color:var(--cy);text-underline-offset:4px}.opts .s{display:none}.opts:hover{background:var(--pan2)}.opts:focus-visible{outline-offset:-4px}.opts~button{margin-left:0!important}@media(max-width:1100px){.opts .l{display:none}.opts .s{display:inline}.tabs a{padding:0 8px!important}}</style>';
let n = 0;
for (const f of readdirSync(site).filter((f) => f.endsWith('.html'))) {
  const t = readFileSync(`${site}/${f}`, 'utf8').replace(/href="\/(?=["#?])/g, 'href="/home'), at = t.search(/<button[^>]*data-theme-toggle/); if (at < 0) throw new Error(`${f}: no place for the link`);
  writeFileSync(`dist/${f === 'index.html' ? 'home.html' : f}`, t.slice(0, at) + link + t.slice(at)); n++;
}
console.log(`complete website merged, link to the choice on ${n} pages`);
