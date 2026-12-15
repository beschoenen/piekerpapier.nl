// Fixes the preview build: Angular joins the relative base href with the
// language folder, which breaks relative asset paths inside that folder.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

for (const l of ['en']) {
  const file = `dist/preview/browser/${l}/index.html`;
  if (existsSync(file)) writeFileSync(file, readFileSync(file, 'utf8').replace(`<base href="./${l}/">`, '<base href="./">'));
}
