# Rivacore website

Astro, static build, TypeScript strict, plain CSS. Hosting target: Cloudflare Workers static assets.

    npm install
    npm run dev        # http://localhost:4321
    npm run build      # dist/

- `src/data/` all texts, once. `src/designs/v1…v5/` five designs. `src/components/` shared parts.
- `worker/` the Cloudflare Worker: serves `dist/` and counts votes for the previews. `render/` sources of the 3D pictures.
- `CONTENT.md` content exported from the old Wix site, `DESIGNS.md` design directions (Russian).
- Copy `.env.example` to `.env` and set the Web3Forms key to switch the form on.

Checks (after `npm run build`; start `node scripts/serve.mjs` first for the last three):

    node scripts/check-content.mjs             # CONTENT.md against the built pages
    node scripts/check-links.mjs               # links, anchors, leftover Wix addresses
    node scripts/shots.mjs v1                  # screenshots and layout checks
    node scripts/behaviour.mjs                 # form, focus, menus, no JavaScript
    node scripts/lh.mjs perf|quality v1/       # Lighthouse mobile
    node scripts/contrast.mjs v1 v2 v3 v4 v5   # accessibility rules on both themes
    node scripts/votes-test.mjs http://127.0.0.1:4321   # voting; add "api" against `npx wrangler dev --local`
    node scripts/v4modes.mjs                   # frame times of the drive
    npx tsc -p worker                          # types of the worker

`scripts/import-media.mjs` and `scripts/build-content-md.py` need the raw export in `wix-export/`, which is not in git.
