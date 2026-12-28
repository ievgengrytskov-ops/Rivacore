import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
const PREVIEW = /^\/(v[1-5]|stage-4)(\/|$)/;
export default defineConfig({
  site: 'https://www.rivacore.com',
  output: 'static',
  trailingSlash: 'ignore',
  build: { format: 'preserve', inlineStylesheets: 'always' },
  devToolbar: { enabled: false },
  integrations: [sitemap({ filter: (url) => { const p = new URL(url).pathname; return p !== '/' && !PREVIEW.test(p); } })],
});
