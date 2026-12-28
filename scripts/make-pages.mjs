import { mkdirSync, writeFileSync } from 'node:fs';
for (const v of [1, 2, 3, 4, 5]) {
  mkdirSync(`src/pages/v${v}`, { recursive: true });
  for (const [f, c] of [['index', 'Home'], ['utility-locating', 'Locating'], ['projects', 'Projects']])
    writeFileSync(`src/pages/v${v}/${f}.astro`, `---\nimport Page from '../../designs/v${v}/${c}.astro';\n---\n<Page />\n`);
}
