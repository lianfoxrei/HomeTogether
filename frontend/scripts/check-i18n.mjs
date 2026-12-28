import fs from 'node:fs';
import path from 'node:path';

const srcDir = path.resolve('src');
const langs = ['vi', 'en', 'ja', 'zh-CN'];
const locales = Object.fromEntries(
  langs.map((l) => [l, JSON.parse(fs.readFileSync(path.join(srcDir, 'locales', l, 'translation.json'), 'utf8'))])
);

function getKey(obj, key) {
  return key.split('.').reduce((acc, part) => (acc && typeof acc === 'object' ? acc[part] : undefined), obj);
}

function walk(dir, files = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(p, files);
    else if (/\.(ts|tsx)$/.test(entry.name)) files.push(p);
  }
  return files;
}

const IGNORED_PREFIXES = ['hero.stage.', 'house3d.', 'houseCube.', 'preview.', 'faq.commitment', 'modules.finance.preview'];
const rx = /\bt\(\s*(['"])([a-zA-Z0-9_.-]+)\1/g;
const missing = [];

for (const file of walk(srcDir)) {
  const txt = fs.readFileSync(file, 'utf8');
  let m;
  while ((m = rx.exec(txt)) !== null) {
    const k = m[2];
    if (!k.includes('.')) continue;
    if (IGNORED_PREFIXES.some((p) => k.startsWith(p))) continue;
    const missLangs = langs.filter((l) => getKey(locales[l], k) === undefined);
    if (missLangs.length > 0) {
      missing.push({ k, missLangs, file: path.relative(srcDir, file) });
    }
  }
}

const dedup = new Map();
for (const item of missing) {
  if (!dedup.has(item.k)) dedup.set(item.k, item);
}

if (dedup.size > 0) {
  console.error(`Missing ${dedup.size} i18n keys:`);
  for (const item of [...dedup.values()].sort((a, b) => a.k.localeCompare(b.k))) {
    console.error(`  - ${item.k} (missing in: ${item.missLangs.join(', ')}) [${item.file}]`);
  }
  process.exit(1);
}
console.log('i18n check OK: all active keys exist in vi, en, ja, zh-CN.');
