// Shared helpers for the site-audit scripts. Zero dependencies (Node >= 18).
import fs from 'node:fs';
import path from 'node:path';

// ---------------------------------------------------------------- CLI args
export function parseArgs(argv = process.argv.slice(2)) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const eq = a.indexOf('=');
      if (eq > -1) { args[a.slice(2, eq)] = a.slice(eq + 1); continue; }
      const k = a.slice(2);
      const next = argv[i + 1];
      if (next !== undefined && !next.startsWith('--')) { args[k] = next; i++; }
      else args[k] = true;
    } else args._.push(a);
  }
  return args;
}

// ---------------------------------------------------------------- CSV
export function csvEscape(v) {
  if (v === null || v === undefined) return '';
  const s = Array.isArray(v) ? v.join(' | ') : String(v);
  return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

export function writeCsv(file, rows, columns) {
  const cols = columns || [...new Set(rows.flatMap((r) => Object.keys(r)))];
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const lines = [cols.join(',')];
  for (const r of rows) lines.push(cols.map((c) => csvEscape(r[c])).join(','));
  fs.writeFileSync(file, lines.join('\n') + '\n', 'utf8');
}

export function readCsv(file) {
  if (!fs.existsSync(file)) return [];
  const text = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
  const rows = [];
  let row = [], field = '', inQ = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQ) {
      if (ch === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else inQ = false; }
      else field += ch;
    } else if (ch === '"') inQ = true;
    else if (ch === ',') { row.push(field); field = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(field); field = '';
      if (row.length > 1 || row[0] !== '') rows.push(row);
      row = [];
    } else field += ch;
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  if (!rows.length) return [];
  const header = rows.shift();
  return rows.map((r) => Object.fromEntries(header.map((h, i) => [h, r[i] ?? ''])));
}

export function writeJson(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data, null, 2), 'utf8');
}

// ---------------------------------------------------------------- secrets policy
// Files whose NAMES match these are never opened or printed by any script.
const SECRET_PATTERNS = [
  /^\.env(\..*)?$/i, /^\.dev\.vars(\..*)?$/i, /^\.npmrc$/i, /^\.pypirc$/i, /^\.netrc$/i,
  /\.(pem|key|p12|pfx|jks|keystore|crt|cer|der|asc|gpg)$/i, /^id_(rsa|dsa|ecdsa|ed25519)/i,
  /secret/i, /credential/i, /service[-_]?account.*\.json$/i, /^\.htpasswd$/i, /token.*\.json$/i,
];
export function isSecretFile(file) {
  const base = path.basename(file);
  return SECRET_PATTERNS.some((re) => re.test(base));
}

// ---------------------------------------------------------------- HTML parsing (regex-based, tolerant)
const ATTR_RE = /([^\s=\/>"']+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
export function parseAttrs(str = '') {
  const out = {};
  let m;
  ATTR_RE.lastIndex = 0;
  while ((m = ATTR_RE.exec(str))) {
    const k = m[1].toLowerCase();
    if (!(k in out)) out[k] = decodeEntities(m[2] ?? m[3] ?? m[4] ?? '');
  }
  return out;
}

const TAG_ATTRS = `((?:[^>"']|"[^"]*"|'[^']*')*)`;
export function findTags(html, name) {
  const re = new RegExp(`<${name}\\b${TAG_ATTRS}>`, 'gi');
  const out = [];
  let m;
  while ((m = re.exec(html))) out.push(parseAttrs(m[1]));
  return out;
}

export function findElements(html, name) {
  const re = new RegExp(`<${name}\\b${TAG_ATTRS}>([\\s\\S]*?)<\\/${name}\\s*>`, 'gi');
  const out = [];
  let m;
  while ((m = re.exec(html))) out.push({ attrs: parseAttrs(m[1]), inner: m[2] });
  return out;
}

const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', hellip: '…', copy: '©', reg: '®', trade: '™', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', middot: '·', bull: '•', times: '×' };
export function decodeEntities(s = '') {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (all, e) => {
    if (e[0] === '#') {
      const cp = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      try { return String.fromCodePoint(cp); } catch { return all; }
    }
    return NAMED[e.toLowerCase()] ?? all;
  });
}

export function removeBlocks(html, tags) {
  let out = html.replace(/<!--[\s\S]*?-->/g, ' ');
  for (const t of tags) out = out.replace(new RegExp(`<${t}\\b[\\s\\S]*?<\\/${t}\\s*>`, 'gi'), ' ');
  return out;
}

export function textOf(html = '') {
  return decodeEntities(html.replace(/<br\s*\/?>/gi, ' ').replace(/<\/(p|div|li|h[1-6]|tr|td|th|section|article)>/gi, ' $& ').replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ').trim();
}

export function wordCount(text = '') {
  return (text.match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) || []).length;
}

export function resolveUrl(href, base) {
  try { const u = new URL(href, base); u.hash = ''; return u.href; } catch { return null; }
}

// Map production-origin URLs onto the local base origin (and leave others untouched).
export function makeOriginMapper(baseUrl, prodOrigin) {
  const base = new URL(baseUrl);
  const prods = (prodOrigin ? String(prodOrigin).split(',') : []).map((o) => new URL(o.trim()));
  return (u) => {
    if (!u) return u;
    try {
      const x = new URL(u);
      if (prods.some((p) => p.host === x.host || p.host.replace(/^www\./, '') === x.host.replace(/^www\./, ''))) {
        x.protocol = base.protocol; x.host = base.host;
      }
      return x.href;
    } catch { return u; }
  };
}

const PLACEHOLDER_RE = [
  ['lorem-ipsum', /lorem ipsum/i], ['coming-soon', /coming soon/i], ['under-construction', /under construction/i],
  ['todo', /\b(TODO|TBD|FIXME)\b/], ['placeholder', /\bplaceholder (text|content)\b/i],
  ['not-found-text', /(page not found|404 not found|this page (could not|can't|cannot) be found)/i],
  ['no-results', /\bno (results|posts|articles|items) (found|yet)\b/i], ['empty-state', /\bnothing (here|to show) yet\b/i],
];

// Extract per-page SEO data from an HTML string.
// Escape '<' and '>' inside quoted attribute values so markup embedded in attributes
// (e.g. data-copy-snippet="<a href=...>") is not mistaken for real elements.
export function maskAttrValues(html) {
  return html.replace(new RegExp(`<([a-zA-Z][\\w:-]*)${TAG_ATTRS}>`, 'g'), (m, name, attrs) =>
    /[<>]/.test(attrs) ? `<${name}${attrs.replace(/"[^"]*"|'[^']*'/g, (q) => q.replace(/</g, '&lt;').replace(/>/g, '&gt;'))}>` : m);
}

export function extractPage(rawHtml, url) {
  const html = maskAttrValues(rawHtml);
  const headMatch = html.match(/<head\b[\s\S]*?<\/head\s*>/i);
  const head = headMatch ? headMatch[0] : html;
  const bodyMatch = html.match(/<body\b[\s\S]*<\/body\s*>/i);
  // textarea/script/template content is not parsed as markup by browsers: drop it before extracting links/images
  const body = removeBlocks(bodyMatch ? bodyMatch[0] : html, ['script', 'style', 'template', 'textarea', 'xmp']);
  const htmlTag = findTags(html, 'html')[0] || {};

  const titles = findElements(head, 'title').map((t) => textOf(t.inner));
  const metas = findTags(head, 'meta');
  const metaBy = (key, val) => metas.filter((m) => (m[key] || '').toLowerCase() === val).map((m) => m.content ?? '');
  const links = findTags(head, 'link');
  const relHas = (l, r) => (l.rel || '').toLowerCase().split(/\s+/).includes(r);

  // headings (body only)
  const cleanBody = removeBlocks(body, ['noscript', 'svg']);
  const headings = [];
  const hre = new RegExp(`<h([1-6])\\b${TAG_ATTRS}>([\\s\\S]*?)<\\/h\\1\\s*>`, 'gi');
  let hm;
  while ((hm = hre.exec(cleanBody))) headings.push({ level: +hm[1], text: textOf(hm[3]).slice(0, 140) });
  let skips = 0;
  for (let i = 1; i < headings.length; i++) if (headings[i].level - headings[i - 1].level > 1) skips++;
  if (headings.length && headings[0].level !== 1) skips++;

  // main text
  const mainEl = findElements(cleanBody, 'main')[0];
  const mainHtml = mainEl ? mainEl.inner : removeBlocks(cleanBody, ['header', 'nav', 'footer', 'aside']);
  const mainText = textOf(removeBlocks(mainHtml, ['nav', 'form', 'button', 'select']));
  const totalText = textOf(cleanBody);

  // anchors
  const anchors = findElements(body, 'a').map(({ attrs, inner }) => {
    const imgAlts = findTags(inner, 'img').map((i) => i.alt || '').join(' ');
    return {
      href: attrs.href ?? null,
      abs: attrs.href ? resolveUrl(attrs.href, url) : null,
      rel: attrs.rel || '',
      text: (textOf(inner) || attrs['aria-label'] || attrs.title || imgAlts).slice(0, 120),
    };
  });

  // images
  const images = findTags(body, 'img').map((i) => ({
    src: i.src || i['data-src'] || '',
    abs: resolveUrl(i.src || i['data-src'] || '', url),
    altState: 'alt' in i ? (i.alt.trim() ? 'present' : 'empty') : 'missing',
    alt: i.alt ?? '',
    width: i.width || '', height: i.height || '', loading: i.loading || '', fetchpriority: i.fetchpriority || '',
    srcset: !!i.srcset,
  }));

  // JSON-LD
  const jsonld = { types: [], errors: 0, blocks: 0, raw: [] };
  const ldRe = /<script\b((?:[^>"']|"[^"]*"|'[^']*')*)>([\s\S]*?)<\/script\s*>/gi;
  let lm;
  while ((lm = ldRe.exec(html))) {
    const a = parseAttrs(lm[1]);
    if ((a.type || '').toLowerCase() !== 'application/ld+json') continue;
    jsonld.blocks++;
    try {
      const data = JSON.parse(lm[2].trim());
      jsonld.raw.push(data);
      const walk = (n) => {
        if (Array.isArray(n)) return n.forEach(walk);
        if (n && typeof n === 'object') {
          if (n['@type']) jsonld.types.push(...[].concat(n['@type']));
          for (const v of Object.values(n)) if (v && typeof v === 'object') walk(v);
        }
      };
      walk(data);
    } catch { jsonld.errors++; }
  }

  const scripts = findTags(html, 'script');
  const text = mainText + ' ' + totalText;
  return {
    lang: htmlTag.lang || '',
    titles, title: titles[0] ?? '',
    descriptions: metaBy('name', 'description'),
    robotsMeta: [...metaBy('name', 'robots'), ...metaBy('name', 'googlebot')].join(', '),
    viewport: metaBy('name', 'viewport')[0] ?? '',
    canonicals: links.filter((l) => relHas(l, 'canonical')).map((l) => l.href || ''),
    hreflang: links.filter((l) => relHas(l, 'alternate') && l.hreflang).map((l) => `${l.hreflang}=${l.href}`),
    og: Object.fromEntries(metas.filter((m) => (m.property || '').startsWith('og:')).map((m) => [m.property, m.content ?? ''])),
    twitter: Object.fromEntries(metas.filter((m) => (m.name || '').startsWith('twitter:')).map((m) => [m.name, m.content ?? ''])),
    headings, headingSkips: skips,
    h1s: headings.filter((h) => h.level === 1).map((h) => h.text),
    mainText, wordsMain: wordCount(mainText), wordsTotal: wordCount(totalText),
    anchors, images, jsonld,
    microdata: /\bitemtype\s*=/.test(html),
    iframes: findTags(body, 'iframe').length,
    externalScripts: scripts.filter((s) => s.src).length,
    adSignals: [
      /adsbygoogle|pagead2\.googlesyndication/i.test(html) && 'adsense',
      /googletagmanager|gtag\(/i.test(html) && 'gtm/gtag',
      /amzn\.to|amazon\.[a-z.]+\/.*tag=|rel=["'][^"']*sponsored/i.test(html) && 'affiliate/sponsored',
    ].filter(Boolean),
    placeholderFlags: PLACEHOLDER_RE.filter(([, re]) => re.test(text)).map(([k]) => k),
    htmlBytes: Buffer.byteLength(html),
  };
}

// ---------------------------------------------------------------- robots.txt
export function parseRobots(txt = '') {
  const groups = [];
  let cur = null, lastWasUA = false;
  const sitemaps = [];
  for (const raw of txt.split(/\r?\n/)) {
    const line = raw.replace(/#.*/, '').trim();
    if (!line) continue;
    const i = line.indexOf(':');
    if (i < 0) continue;
    const k = line.slice(0, i).trim().toLowerCase(), v = line.slice(i + 1).trim();
    if (k === 'user-agent') {
      if (!lastWasUA || !cur) { cur = { agents: [], rules: [] }; groups.push(cur); }
      cur.agents.push(v.toLowerCase()); lastWasUA = true; continue;
    }
    lastWasUA = false;
    if (k === 'sitemap') sitemaps.push(v);
    else if ((k === 'allow' || k === 'disallow') && cur) cur.rules.push({ allow: k === 'allow', path: v });
  }
  return { groups, sitemaps };
}

// Google-style matching: most specific group, longest matching rule wins, allow wins ties.
export function isRobotsBlocked(robots, pathname, agent = 'googlebot') {
  if (!robots) return false;
  const a = agent.toLowerCase();
  let group = robots.groups.find((g) => g.agents.includes(a)) || robots.groups.find((g) => g.agents.includes('*'));
  if (!group) return false;
  let best = null;
  for (const r of group.rules) {
    if (!r.path) continue;
    const re = new RegExp('^' + r.path.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\\\$$/, '$'));
    if (re.test(pathname)) {
      if (!best || r.path.length > best.path.length || (r.path.length === best.path.length && r.allow)) best = r;
    }
  }
  return best ? !best.allow : false;
}

// ---------------------------------------------------------------- sitemaps
export function parseSitemapXml(xml = '') {
  const locs = [...xml.matchAll(/<loc>\s*([\s\S]*?)\s*<\/loc>/gi)].map((m) => decodeEntities(m[1].trim()));
  const isIndex = /<sitemapindex\b/i.test(xml);
  const lastmods = [...xml.matchAll(/<lastmod>\s*([\s\S]*?)\s*<\/lastmod>/gi)].map((m) => m[1]);
  return { isIndex, locs, lastmodCount: lastmods.length };
}

// ---------------------------------------------------------------- near-duplicate detection
function fnv1a(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}
export function shingles(text, n = 5) {
  const w = (text.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []);
  const set = new Set();
  for (let i = 0; i + n <= w.length; i++) set.add(fnv1a(w.slice(i, i + n).join(' ')));
  return set;
}
export function jaccard(a, b) {
  if (!a.size || !b.size) return 0;
  const [s, l] = a.size < b.size ? [a, b] : [b, a];
  let inter = 0;
  for (const x of s) if (l.has(x)) inter++;
  return inter / (a.size + b.size - inter);
}

// ---------------------------------------------------------------- misc
export async function pool(items, size, fn) {
  const results = new Array(items.length);
  let i = 0;
  await Promise.all(Array.from({ length: Math.max(1, size) }, async () => {
    while (i < items.length) { const idx = i++; results[idx] = await fn(items[idx], idx); }
  }));
  return results;
}
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const today = () => new Date().toISOString().slice(0, 10);
