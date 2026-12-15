// Compares every translation file with the extracted source messages.
// Run after `ng extract-i18n`. Exits with an error when a translation is missing.
import { readdirSync, readFileSync } from 'node:fs';

const source = JSON.parse(readFileSync('src/locale/messages.json', 'utf8')).translations;
let failed = false;
for (const file of readdirSync('src/locale').filter((f) => /^messages\.[\w-]+\.json$/.test(f))) {
  const t = JSON.parse(readFileSync('src/locale/' + file, 'utf8')).translations;
  const missing = Object.keys(source).filter((k) => !(k in t));
  const unused = Object.keys(t).filter((k) => !(k in source));
  console.log(`${file}: ${missing.length} missing, ${unused.length} unused`);
  for (const k of missing) console.log(`  missing: ${k} = ${source[k]}`);
  for (const k of unused) console.log(`  unused: ${k}`);
  if (missing.length) failed = true;
}
process.exit(failed ? 1 : 0);
