// Runs after `ng build`. Prepares the static output for Cloudflare Pages:
// 1. Moves prerendered `route/index.html` files to `route.html`, so Pages serves
//    `/route` directly instead of redirecting to `/route/`.
// 2. Turns the client-only shell into 404.html for each language, so unknown
//    URLs get a real 404 status and the app shows its "not found" page.
// 3. Removes the copies of host files that Angular puts in every language folder.
// 4. Writes sitemap.xml with hreflang alternates for every language.
import { existsSync, readFileSync, readdirSync, renameSync, rmSync, rmdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const OUT = 'dist/piekerpapier/browser';
const SITE = 'https://piekerpapier.nl';
// Keep in step with LOCALES in src/app/core/i18n.ts.
const LOCALES = [
  { code: 'nl', path: '' },
  { code: 'en', path: 'en' },
];
const HOST_FILES = ['_headers', '_redirects', 'robots.txt', 'sitemap.xml', 'og.png', 'apple-touch-icon.png', 'favicon.svg'];

if (!existsSync(OUT)) {
  console.error(`postbuild: ${OUT} not found. Run ng build first.`);
  process.exit(1);
}

function flatten(dir, isLocaleRoot) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (!statSync(full).isDirectory() || name === 'media') continue;
    if (!isLocaleRoot || !LOCALES.some((l) => l.path === name)) {
      flatten(full, false);
      const index = join(full, 'index.html');
      if (existsSync(index)) {
        renameSync(index, full + '.html');
        if (readdirSync(full).length === 0) rmdirSync(full);
      }
    }
  }
}

// Pages per language, as route paths ('/', '/g-schema', ...).
function pages(root) {
  const out = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      const rel = relative(root, full).replace(/\\/g, '/');
      if (statSync(full).isDirectory()) {
        if (name !== 'media' && !LOCALES.some((l) => l.path && rel === l.path)) walk(full);
      } else if (name.endsWith('.html') && name !== '404.html') {
        out.push(rel === 'index.html' ? '/' : '/' + rel.replace(/\.html$/, ''));
      }
    }
  };
  walk(root);
  return out.sort();
}

const url = (l, p) => SITE + (l.path ? '/' + l.path : '') + (p === '/' ? '/' : p);

for (const l of LOCALES) {
  const root = l.path ? join(OUT, l.path) : OUT;
  if (!existsSync(root)) continue;
  flatten(root, !l.path);
  const shell = join(root, 'index.csr.html');
  if (existsSync(shell)) {
    const html = readFileSync(shell, 'utf8').replace('<head>', '<head>\n  <meta name="robots" content="noindex">');
    writeFileSync(join(root, '404.html'), html);
    rmSync(shell);
  }
  if (l.path) for (const f of HOST_FILES) rmSync(join(root, f), { force: true });
}

const available = Object.fromEntries(LOCALES.map((l) => [l.code, new Set(pages(l.path ? join(OUT, l.path) : OUT))]));
const today = new Date().toISOString().slice(0, 10);
const entries = [];
for (const l of LOCALES) {
  for (const p of available[l.code]) {
    const alts = LOCALES.filter((a) => available[a.code].has(p))
      .map((a) => `    <xhtml:link rel="alternate" hreflang="${a.code}" href="${url(a, p)}"/>`)
      .concat(`    <xhtml:link rel="alternate" hreflang="x-default" href="${url(LOCALES[0], p)}"/>`);
    entries.push(`  <url>\n    <loc>${url(l, p)}</loc>\n    <lastmod>${today}</lastmod>\n${alts.join('\n')}\n  </url>`);
  }
}
writeFileSync(
  join(OUT, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${entries.join('\n')}\n</urlset>\n`,
);
console.log(`postbuild: ${entries.length} URLs in sitemap.xml`);
