// Puts the complete website (branch main) in front of the five design options for the test address.
//   build main, build this branch, then here:  node scripts/merge-site.mjs <folder of main>/dist  &&  npx wrangler deploy
// Result: / is the complete website, /options the choice with voting, /v1/ ... /v5/ the options.
import { cpSync, readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
const site = process.argv[2]; if (!site || !existsSync(`${site}/index.html`)) throw new Error('give the dist folder of the complete website');
cpSync(site, 'dist', { recursive: true }); // its pages, 404, headers, redirects and sitemap win
const link = '<a class="opts" href="/options"><span class="l">All five designs</span><span class="s">Designs</span></a><style>.opts{margin-left:auto;display:grid;place-items:center;white-space:nowrap;padding:0 clamp(8px,1.4vw,22px);font:500 16px/1 var(--disp);color:var(--cy);text-underline-offset:4px}.opts .s{display:none}.opts:hover{background:var(--pan2)}.opts:focus-visible{outline-offset:-4px}.opts~button{margin-left:0!important}@media(max-width:1100px){.opts .l{display:none}.opts .s{display:inline}.tabs a{padding:0 8px!important}}</style>';
let n = 0;
for (const f of readdirSync(site).filter((f) => f.endsWith('.html'))) {
  const t = readFileSync(`dist/${f}`, 'utf8'), at = t.search(/<button[^>]*data-theme-toggle/); if (at < 0) throw new Error(`${f}: no place for the link`);
  writeFileSync(`dist/${f}`, t.slice(0, at) + link + t.slice(at)); n++;
}
console.log(`complete website merged, link to /options on ${n} pages`);
