#!/usr/bin/env node
// Compare raw server HTML with the JavaScript-rendered DOM, and collect console errors + mobile overflow.
// Uses Playwright if resolvable from the project (preferred: console errors, failed requests, mobile viewport).
// Falls back to headless Chrome/Edge `--dump-dom` (rendered DOM only) — set CHROME_PATH to override.
// Usage: node render-compare.mjs --base http://localhost:4321 [--pages audit/pages.csv] [--paths /a/,/b/] [--limit 0] [--out audit]
// Writes: <out>/render.csv
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { parseArgs, readCsv, writeCsv, extractPage, pool } from './lib/util.mjs';

const args = parseArgs();
if (!args.base) { console.error('--base is required'); process.exit(2); }
const out = path.resolve(args.out || 'audit');
let paths = args.paths ? String(args.paths).split(',') : readCsv(args.pages || path.join(out, 'pages.csv')).filter((r) => +r.status === 200 && /html/.test(r.content_type)).map((r) => r.path);
if (!paths.length) paths = ['/'];
if (+args.limit) paths = paths.slice(0, +args.limit);

function findChrome() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const c = os.platform() === 'win32'
    ? [process.env['PROGRAMFILES'], process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA].filter(Boolean).flatMap((d) => [path.join(d, 'Google/Chrome/Application/chrome.exe'), path.join(d, 'Microsoft/Edge/Application/msedge.exe')])
    : os.platform() === 'darwin' ? ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge', '/Applications/Chromium.app/Contents/MacOS/Chromium']
    : ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/microsoft-edge'];
  return c.find((p) => fs.existsSync(p));
}

let pw = null;
for (const m of ['playwright', 'playwright-core', '@playwright/test']) { try { pw = await import(m); break; } catch {} }
const chromePath = findChrome();
let browser = null, mode = 'none';
if (pw) {
  const chromium = pw.chromium || pw.default?.chromium;
  try { browser = await chromium.launch(); mode = 'playwright'; }
  catch { if (chromePath) { try { browser = await chromium.launch({ executablePath: chromePath }); mode = 'playwright'; } catch {} } }
}
if (!browser && chromePath) mode = 'dump-dom';
if (mode === 'none') {
  console.error('BLOCKED: no Playwright and no Chrome/Edge found. Ask the user before installing (e.g. `npm i -D playwright && npx playwright install chromium`).');
  process.exit(3);
}
console.log(`render mode: ${mode}${mode === 'dump-dom' ? ' (no console/mobile data)' : ''}; ${paths.length} pages`);

const rows = await pool(paths, mode === 'playwright' ? 3 : 2, async (p) => {
  const url = new URL(p, args.base).href;
  const row = { path: p, mode };
  let raw = '';
  try { raw = await (await fetch(url, { signal: AbortSignal.timeout(25000) })).text(); } catch (e) { row.error = 'raw fetch: ' + e.message; return row; }
  let rendered = '';
  if (mode === 'playwright') {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    const errors = [], warnings = [], failed = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); else if (m.type() === 'warning') warnings.push(m.text().slice(0, 200)); });
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message.slice(0, 200)));
    page.on('requestfailed', (r) => failed.push(r.url().slice(0, 150)));
    page.on('response', (r) => { if (r.status() >= 400) failed.push(`${r.status()} ${r.url().slice(0, 150)}`); });
    try {
      await page.goto(url, { waitUntil: 'networkidle', timeout: 45000 });
      rendered = await page.content();
      const m = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, vw: window.innerWidth, small: [...document.querySelectorAll('a,button,input,select,textarea')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && (r.width < 24 || r.height < 24); }).length }));
      Object.assign(row, { mobile_overflow_px: Math.max(0, m.sw - m.vw), small_tap_targets: m.small });
    } catch (e) { row.error = e.message.slice(0, 200); }
    Object.assign(row, { console_errors: errors.length, console_warnings: warnings.length, failed_requests: failed.length, console_sample: [...errors, ...warnings].slice(0, 3).join(' || '), failed_sample: failed.slice(0, 3).join(' || ') });
    await ctx.close();
  } else {
    const r = spawnSync(chromePath, ['--headless=new', '--disable-gpu', '--no-first-run', '--virtual-time-budget=10000', '--dump-dom', url], { encoding: 'utf8', timeout: 60000, maxBuffer: 64 * 1024 * 1024 });
    rendered = r.stdout || '';
    if (!rendered) row.error = 'dump-dom empty: ' + (r.stderr || '').slice(0, 150);
  }
  const a = extractPage(raw, url), b = rendered ? extractPage(rendered, url) : null;
  Object.assign(row, {
    raw_words: a.wordsMain, rendered_words: b?.wordsMain ?? '', raw_links: a.anchors.length, rendered_links: b?.anchors.length ?? '',
    raw_title: a.title, title_changed: b && a.title !== b.title ? b.title : '',
    canonical_changed: b && a.canonicals.join() !== b.canonicals.join() ? b.canonicals.join(' ') : '',
    robots_changed: b && a.robotsMeta !== b.robotsMeta ? `${a.robotsMeta} -> ${b.robotsMeta}` : '',
    h1_raw: a.h1s.join(' | '), h1_changed: b && a.h1s.join('|') !== b.h1s.join('|') ? b.h1s.join(' | ') : '',
    jsonld_raw: [...new Set(a.jsonld.types)].join(' '), jsonld_rendered: b ? [...new Set(b.jsonld.types)].join(' ') : '',
  });
  const grow = b && a.wordsMain ? (b.wordsMain - a.wordsMain) / Math.max(a.wordsMain, 1) : 0;
  row.js_dependent = b && (grow > 0.2 || (a.wordsMain < 50 && b.wordsMain > 150) || row.title_changed || row.canonical_changed || row.robots_changed || row.h1_changed) ? 'yes' : '';
  process.stdout.write('.');
  return row;
});
if (browser) await browser.close();
writeCsv(path.join(out, 'render.csv'), rows);
console.log(`\nwrote ${path.join(out, 'render.csv')} — JS-dependent pages: ${rows.filter((r) => r.js_dependent).length}, with console errors: ${rows.filter((r) => +r.console_errors > 0).length}`);
