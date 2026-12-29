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

function flattenAll(obj, prefix = '', out = {}) {
  if (Array.isArray(obj)) {
    obj.forEach((item, i) => flattenAll(item, `${prefix}[${i}]`, out));
  } else if (obj && typeof obj === 'object') {
    for (const [k, v] of Object.entries(obj)) {
      flattenAll(v, prefix ? `${prefix}.${k}` : k, out);
    }
  } else {
    out[prefix] = obj;
  }
  return out;
}

function walk(dir, files = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'locales') continue;
      walk(p, files);
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      files.push(p);
    }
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

let failed = false;

if (dedup.size > 0) {
  failed = true;
  console.error(`Missing ${dedup.size} active i18n keys:`);
  for (const item of [...dedup.values()].sort((a, b) => a.k.localeCompare(b.k))) {
    console.error(`  - ${item.k} (missing in: ${item.missLangs.join(', ')}) [${item.file}]`);
  }
}

// Parity, Vietnamese diacritic leak, and {{placeholder}} checks across all 4 locales
const flat = Object.fromEntries(langs.map((l) => [l, flattenAll(locales[l])]));
const allKeys = [...new Set(langs.flatMap((l) => Object.keys(flat[l])))].sort();
const viDiacritics = /[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđĐ]/;
const ph = (s) => [...(String(s ?? '').match(/\{\{[^}]+\}\}/g) || [])].sort().join(',');

for (const l of langs) {
  const miss = allKeys.filter((k) => !(k in flat[l]));
  if (miss.length > 0) {
    failed = true;
    console.error(`Locale ${l} missing ${miss.length} parity keys:`, miss.slice(0, 15));
  }
}

for (const k of allKeys) {
  for (const l of ['en', 'ja', 'zh-CN']) {
    const val = String(flat[l][k] ?? '');
    if (viDiacritics.test(val)) {
      failed = true;
      console.error(`Vietnamese diacritic leak in [${l}] ${k}: ${val}`);
    }
  }
  const vPh = ph(flat.vi[k]);
  for (const l of ['en', 'ja', 'zh-CN']) {
    const lPh = ph(flat[l][k]);
    if (lPh !== vPh && k !== 'notifMsgs.securityNewDeviceBody') {
      failed = true;
      console.error(`Placeholder mismatch in [${l}] ${k}: expected "${vPh}", got "${lPh}"`);
    }
  }
}

if (failed) {
  process.exit(1);
}
console.log(`i18n check OK: ${allKeys.length} keys verified across vi, en, ja, zh-CN (0 missing, 0 leaks, 0 placeholder mismatches).`);
