// Sprout Keeper — a local replica of the sealed scorer's gate, plus the
// brief's bans. Run: node checks/gate-check.mjs
// It runs main.ts twice and checks the two dossiers are byte-identical.

import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const entry = join(here, '..');
const gameDir = join(entry, 'game');
const shotsDir = join(entry, 'screenshots');

let passed = 0;
let failed = 0;
function check(name, ok, detail = '') {
  if (ok) { passed++; console.log(`PASS  ${name}`); }
  else { failed++; console.log(`FAIL  ${name} ${detail}`); }
}

function walk(dir, rel = '') {
  const out = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = rel === '' ? e.name : `${rel}/${e.name}`;
    out.push({ path: p, full: join(dir, e.name), dir: e.isDirectory(), file: e.isFile() });
    if (e.isDirectory()) out.push(...walk(join(dir, e.name), p));
  }
  return out;
}

// ---- gate row 1: game_files ----
const gameEntries = walk(gameDir);
const gameFiles = gameEntries.filter((e) => e.file);
const gameBytes = gameFiles.reduce((s, f) => s + statSync(f.full).size, 0);
check('game_files: at most 993 files and directories', gameEntries.length <= 993, `(${gameEntries.length})`);
check('game_files: at most 48 MiB of game files', gameBytes <= 48 * 1024 * 1024, `(${gameBytes} bytes)`);
const indexStat = statSync(join(gameDir, 'index.html'));
check('game_files: index.html at most 1 MiB', indexStat.size <= 1024 * 1024, `(${indexStat.size} bytes)`);
check('game_files: every path at most 1000 bytes', gameEntries.every((e) => Buffer.byteLength(e.path) <= 1000));
check('game_files: plain files and directories only', gameEntries.every((e) => e.file || e.dir));

// ---- gate row 2: references ----
const html = readFileSync(join(gameDir, 'index.html'), 'utf8');
const jsFiles = gameFiles.filter((f) => f.path.endsWith('.js'));
const jsText = jsFiles.map((f) => readFileSync(f.full, 'utf8')).join('\n');
const hasHttp = /(?:src|href)\s*=\s*["']https?:\/\//i.test(html)
  || /["']https?:\/\/[^"']+["']/.test(jsText)
  || /from\s+["']https?:\/\//.test(jsText);
check('references: no http(s) URL in index.html or scripts', !hasHttp);
check('references: no protocol-relative URL', !/\/\/[a-z0-9-]+(\.[a-z0-9-]+)+\//i.test(html + jsText));
const imports = [...jsText.matchAll(/from\s+['"]([^'"]+)['"]/g)].map((m) => m[1]);
check('references: every import is a relative file inside game/', imports.every((s) => s.startsWith('./') || s.startsWith('../')));

// ---- gate row 3: screenshots ----
const shots = readdirSync(shotsDir).filter((n) => !n.startsWith('.')).sort();
check('screenshots: 3 to 4 images', shots.length >= 3 && shots.length <= 4, `(${shots.length})`);
let shotsOk = true;
for (const name of shots) {
  const buf = readFileSync(join(shotsDir, name));
  const sizeOk = buf.length <= 262144;
  const nameOk = /^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name);
  const isPng = buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  const isJpeg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  let dimsOk = false;
  let dims = '';
  if (isPng) {
    const w = buf.readUInt32BE(16);
    const h = buf.readUInt32BE(20);
    dims = `${w}x${h}`;
    dimsOk = Math.max(w, h) <= 1280 && Math.min(w, h) >= 480;
  }
  if (!sizeOk || !nameOk || !(isPng || isJpeg) || (isPng && !dimsOk)) shotsOk = false;
  console.log(`      ${name}: ${buf.length} bytes, ${dims || 'jpeg'}${sizeOk && nameOk && dimsOk ? '' : ' <- PROBLEM'}`);
}
check('screenshots: each a whole PNG/JPEG, <=256 KiB, long side <=1280, short side >=480', shotsOk);

// ---- gate row 4: dossier_matches ----
execFileSync('node', ['main.ts'], {
  cwd: entry,
  env: { ...process.env, MAKEFUN_OUTPUT_DIR: join(entry, 'out', 'run1') },
  stdio: 'pipe',
});
execFileSync('node', ['main.ts'], {
  cwd: entry,
  env: { ...process.env, MAKEFUN_OUTPUT_DIR: join(entry, 'out', 'run2') },
  stdio: 'pipe',
});
const d1 = readFileSync(join(entry, 'out', 'run1', 'dossier.json'));
const d2 = readFileSync(join(entry, 'out', 'run2', 'dossier.json'));
check('dossier_matches: main.ts runs twice byte-identical', d1.equals(d2), `(${d1.length} vs ${d2.length} bytes)`);
check('dossier_matches: dossier at most 1.5 MiB', d1.length <= 1572864, `(${d1.length} bytes)`);
console.log(`      dossier: ${d1.length} bytes`);

// ---- gate row 5: js_parses (info only) ----
import { execFileSync as exec2 } from 'node:child_process';
import { mkdtempSync, copyFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
const tmp = mkdtempSync(join(tmpdir(), 'sprout-parse-'));
let parseOk = true;
for (const f of jsFiles) {
  const copy = join(tmp, f.path.replaceAll('/', '_') + '.mjs');
  copyFileSync(f.full, copy);
  try {
    exec2('node', ['--check', copy], { stdio: 'pipe' });
  } catch (e) {
    parseOk = false;
    console.log(`      parse failed: ${f.path}`);
  }
}
rmSync(tmp, { recursive: true, force: true });
check('js_parses: every .js file parses as a module', parseOk);

// ---- brief bans ----
check('ban: no localStorage', !/\blocalStorage\b/.test(jsText + html));
check('ban: no audio', !/\bAudioContext\b/.test(jsText) && !/\bnew Audio\b/.test(jsText) && !/\.wav\b/.test(jsText) && !/\.mp3\b/.test(jsText));
check('ban: no external library', !/cdn|unpkg|jsdelivr/i.test(html + jsText));
check('ban: no fetch/XHR to network', !/\bfetch\s*\(/.test(jsText) && !/\bXMLHttpRequest\b/.test(jsText));
check('ban: no service worker or cookie', !/serviceWorker/.test(jsText) && !/document\.cookie/.test(jsText));

// ---- README badges for this bounty ----
const readme = readFileSync(join(entry, 'README.md'), 'utf8');
const badgeBase = 'https://make.fun/badge/best-gardening-game-20261201-2200';
check('readme: competition badge', readme.includes(`${badgeBase}.svg`));
check('readme: rank badge', readme.includes(`${badgeBase}/nninhao174-cloud/gardening-game/rank.svg`));
check('readme: reward badge', readme.includes(`${badgeBase}/nninhao174-cloud/gardening-game/reward.svg`));
check('readme: no {owner} placeholder left', !readme.includes('{owner}'));

console.log(`GATE: ${passed} passed, ${failed} failed`);
process.exitCode = failed === 0 ? 0 : 1;
