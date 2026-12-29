# Rivacore website

Astro, static build, TypeScript strict, plain CSS. Hosting target: Cloudflare Workers static assets.

    npm install
    npm run dev        # http://localhost:4321
    npm run build      # dist/

- `src/data/` all texts, once. `src/pages/` the pages, `src/sections/` large page parts, `src/components/` small shared parts, `src/lib/` scripts and WebGL scenes.
- `render/` sources of the 3D pictures. `CONTENT.md` content exported from the old Wix site, `DESIGNS.md` the design (Russian).
- The five design proposals and the voting live in the git branch `design-options`. The test address is deployed from there: see `scripts/merge-site.mjs` in that branch.
- Copy `.env.example` to `.env` and set the Web3Forms key to switch the form on.
- `public/_redirects` old addresses, `public/_headers` caching and noindex for the test address.

Checks (after `npm run build`; start `node scripts/serve.mjs` first for the last four):

    node scripts/check-content.mjs                  # CONTENT.md against the built pages
    node scripts/check-links.mjs                    # links, anchors, leftover Wix addresses
    node scripts/shots.mjs dark home services       # screenshots and layout checks; dark | light, then pages
    node scripts/behaviour.mjs                      # form, focus, menus, reduced motion, no JavaScript
    node scripts/contrast.mjs                       # accessibility rules on both themes
    node scripts/lh.mjs perf|quality "" services    # Lighthouse mobile

`scripts/import-media.mjs` and `scripts/build-content-md.py` need the raw export in `wix-export/`, which is not in git.
