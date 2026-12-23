#!/usr/bin/env node
// Crawl a running site (local preview or live) and extract per-page SEO data.
// Usage:
//   node crawl.mjs --base http://localhost:4321 [--prod-origin https://example.com] [--routes audit/routes.csv]
//                  [--out audit] [--max-pages 5000] [--concurrency 4] [--delay 0] [--external] [--no-assets]
//                  [--include-query] [--user-agent "..."]
// Writes: pages.csv, links.csv, images.csv, site.json, crawl.json (all in --out)
// Manual scoring columns in an existing pages.csv are preserved across re-runs.
import path from 'node:path';
import {
  parseArgs, readCsv, writeCsv, writeJson, extractPage, resolveUrl, makeOriginMapper, parseRobots, isRobotsBlocked,
  parseSitemapXml, shingles, jaccard, pool, sleep,
} from './lib/util.mjs';

const args = parseArgs();
if (!args.base) { console.error('--base is required, e.g. --base http://localhost:4321'); process.exit(2); }
const base = new URL(args.base);
const out = path.resolve(args.out || 'audit');
const maxPages = +(args['max-pages'] || 5000);
const conc = +(args.concurrency || 4);
const delay = +(args.delay || 0);
const UA = args['user-agent'] || 'Mozilla/5.0 (compatible; SiteAuditSkill/1.0; +local-audit)';
const mapOrigin = makeOriginMapper(base.href, args['prod-origin']);
const isInternal = (u) => { try { return new URL(u).host === base.host; } catch { return false; } };
const norm = (u) => { const x = new URL(u); x.hash = ''; if (!args['include-query']) x.search = ''; return x.href; };

// ---------------------------------------------------------------- fetch with manual redirects
async function get(url, method = 'GET') {
  const chain = [];
  let cur = url, res, t0 = Date.now();
  for (let hop = 0; hop < 10; hop++) {
    try {
      res = await fetch(cur, { method, redirect: 'manual', headers: { 'user-agent': UA, accept: 'text/html,application/xhtml+xml,*/*' }, signal: AbortSignal.timeout(25000) });
    } catch (e) {
      return { url, status: 0, error: String(e.cause?.code || e.message), chain, finalUrl: cur, ms: Date.now() - t0 };
    }
    if (res.status >= 300 && res.status < 400 && res.headers.get('location')) {
      chain.push(`${res.status}:${cur}`);
      cur = new URL(res.headers.get('location'), cur).href;
      continue;
    }
    break;
  }
  if (method === 'HEAD' && (res.status === 405 || res.status === 501)) return get(url, 'GET');
  const ct = res.headers.get('content-type') || '';
  const body = method === 'GET' && /html|xml|text|json/.test(ct) ? await res.text() : (method === 'GET' ? Buffer.from(await res.arrayBuffer()) : null);
  const headers = {};
  for (const h of ['content-type', 'content-length', 'x-robots-tag', 'cache-control', 'content-security-policy', 'strict-transport-security', 'x-content-type-options', 'referrer-policy', 'permissions-policy', 'x-frame-options', 'link', 'content-encoding', 'server'])
    if (res.headers.get(h)) headers[h] = res.headers.get(h);
  const bytes = body ? (typeof body === 'string' ? Buffer.byteLength(body) : body.length) : +(res.headers.get('content-length') || 0);
  return { url, status: res.status, chain, finalUrl: cur, headers, ct, body: typeof body === 'string' ? body : null, bytes, ms: Date.now() - t0 };
}

// ---------------------------------------------------------------- site-level files
const site = { base: base.href, crawledAt: new Date().toISOString() };
const robotsRes = await get(new URL('/robots.txt', base).href);
const robots = robotsRes.status === 200 ? parseRobots(robotsRes.body || '') : null;
site.robotsTxt = { status: robotsRes.status, sitemaps: robots?.sitemaps || [], groups: robots?.groups || [], blocksAll: robots ? isRobotsBlocked(robots, '/') : false };
for (const ua of ['googlebot', 'bingbot', 'gptbot', 'oai-searchbot', 'chatgpt-user', 'claudebot', 'perplexitybot', 'google-extended', 'ccbot', 'mediapartners-google'])
  (site.robotsTxt.homeBlockedFor ||= {})[ua] = robots ? isRobotsBlocked(robots, '/', ua) : false;

const sitemapUrls = new Set();
site.sitemaps = [];
const smQueue = [...new Set([...(robots?.sitemaps || []).map(mapOrigin), new URL('/sitemap.xml', base).href, new URL('/sitemap-index.xml', base).href])];
const seenSm = new Set();
while (smQueue.length && seenSm.size < 200) {
  const u = smQueue.shift();
  if (seenSm.has(u)) continue; seenSm.add(u);
  const r = await get(u);
  const entry = { url: u, status: r.status, finalUrl: r.finalUrl };
  if (r.status === 200 && r.body) {
    const sm = parseSitemapXml(r.body);
    Object.assign(entry, { isIndex: sm.isIndex, locs: sm.locs.length, lastmods: sm.lastmodCount, overLimit: sm.locs.length > 50000 || r.bytes > 52428800 });
    if (sm.isIndex) smQueue.push(...sm.locs.map(mapOrigin)); else sm.locs.forEach((l) => sitemapUrls.add(norm(mapOrigin(l))));
  }
  site.sitemaps.push(entry);
}
for (const f of ['ads.txt', 'app-ads.txt', 'llms.txt', 'llms-full.txt', '.well-known/security.txt', 'humans.txt', 'manifest.webmanifest']) {
  const r = await get(new URL('/' + f, base).href);
  const info = { status: r.status, finalUrl: r.finalUrl, contentType: r.ct };
  if (f === 'ads.txt' && r.status === 200 && r.body) {
    const lines = r.body.split(/\r?\n/).map((l) => l.replace(/#.*/, '').trim()).filter(Boolean);
    info.lines = lines.length;
    info.googleLines = lines.filter((l) => /^google\.com\s*,/i.test(l)).map((l) => l.replace(/\s+/g, ''));
    info.malformed = lines.filter((l) => !/^[^,]+,[^,]+,\s*(DIRECT|RESELLER)\b/i.test(l) && !/^(contact|subdomain|ownerdomain|managerdomain|inventorypartnerdomain)=/i.test(l));
  }
  (site.files ||= {})[f] = info;
}
const probe = await get(new URL(`/site-audit-404-probe-${Date.now()}/`, base).href);
site.notFoundProbe = { status: probe.status, finalUrl: probe.finalUrl, softHint: probe.status === 200 ? 'returns 200 for missing URL: soft-404 risk' : '' };
if (base.protocol === 'https:') {
  const httpRes = await get(base.href.replace(/^https:/, 'http:'), 'HEAD');
  const alt = base.host.startsWith('www.') ? base.host.slice(4) : 'www.' + base.host;
  const altRes = await get(`https://${alt}/`, 'HEAD');
  site.hostVariants = { http: { status: httpRes.status, chain: httpRes.chain, final: httpRes.finalUrl }, [alt]: { status: altRes.status, chain: altRes.chain, final: altRes.finalUrl, error: altRes.error } };
}

// ---------------------------------------------------------------- seeds
const seeds = new Set([norm(base.href)]);
for (const r of readCsv(args.routes || path.join(out, 'routes.csv'))) {
  if (!r.path || /endpoint|dynamic-source/.test(r.kinds || '') || /[\[\]]/.test(r.path)) continue;
  seeds.add(norm(new URL(r.path, base).href));
}
sitemapUrls.forEach((u) => isInternal(u) && seeds.add(u));

// ---------------------------------------------------------------- crawl
const pages = new Map();          // url -> record
const resources = new Map();      // non-page url -> {status, ...}
const linkRows = [], imageRows = [];
const queue = [...seeds];
const queued = new Set(queue);
const inlinks = new Map();
let active = 0;

async function crawlOne(url) {
  if (delay) await sleep(delay);
  const r = await get(url);
  const rec = { url, path: new URL(url).pathname, status: r.status, error: r.error || '', chain: r.chain, finalUrl: r.finalUrl, headers: r.headers || {}, ct: r.ct || '', ms: r.ms, bytes: r.bytes };
  pages.set(url, rec);
  const finalNorm = r.finalUrl ? norm(r.finalUrl) : url;
  if (finalNorm !== url && isInternal(finalNorm) && !queued.has(finalNorm)) { queued.add(finalNorm); queue.push(finalNorm); }
  if (r.status !== 200 || !/html/.test(r.ct) || !r.body) return;
  const d = extractPage(r.body, r.finalUrl);
  rec.data = d;
  for (const a of d.anchors) {
    if (!a.abs || !/^https?:/.test(a.abs)) { if (a.href === null || a.href === '' || a.href === '#') linkRows.push({ source: rec.path, target: a.href ?? '(no href)', type: 'non-crawlable', anchor: a.text, rel: a.rel }); continue; }
    const target = norm(mapOrigin(a.abs));
    const internal = isInternal(target);
    linkRows.push({ source: rec.path, target, type: internal ? 'internal' : 'external', anchor: a.text, rel: a.rel });
    if (internal) {
      if (target !== url) inlinks.set(target, (inlinks.get(target) || 0) + 1);
      const looksAsset = /\.(pdf|zip|png|jpe?g|gif|webp|avif|svg|mp4|mp3|json|xml|txt|csv)$/i.test(new URL(target).pathname);
      if (!queued.has(target) && queued.size < maxPages && !looksAsset) { queued.add(target); queue.push(target); }
      else if (looksAsset && !resources.has(target)) resources.set(target, null);
    } else if (args.external && !resources.has(target)) resources.set(target, null);
  }
  for (const im of d.images) {
    const src = im.abs ? mapOrigin(im.abs) : '';
    imageRows.push({ page: rec.path, src: src || im.src, alt_state: im.altState, alt: im.alt.slice(0, 160), width: im.width, height: im.height, loading: im.loading, fetchpriority: im.fetchpriority, srcset: im.srcset ? 'yes' : '' });
    if (src && /^https?:/.test(src) && !args['no-assets'] && (isInternal(src) || args.external) && !resources.has(src)) resources.set(src, null);
  }
}

await new Promise((resolve) => {
  const tick = () => {
    while (active < conc && queue.length) {
      const u = queue.shift();
      active++;
      crawlOne(u).catch((e) => pages.set(u, { url: u, path: new URL(u).pathname, status: 0, error: e.message })).finally(() => {
        active--;
        if (pages.size % 25 === 0) process.stdout.write(`\rcrawled ${pages.size}, queue ${queue.length}   `);
        tick();
      });
    }
    if (!active && !queue.length) resolve();
  };
  tick();
});
console.log(`\ncrawled ${pages.size} URLs; checking ${resources.size} linked resources/images...`);
await pool([...resources.keys()], conc, async (u) => { const r = await get(u, 'HEAD'); resources.set(u, { status: r.status, ct: r.ct, bytes: r.bytes, final: r.finalUrl, error: r.error }); });

// ---------------------------------------------------------------- post-processing
const statusOf = (u) => pages.get(u)?.status ?? resources.get(u)?.status ?? '';
for (const l of linkRows) if (l.type !== 'non-crawlable') { l.status = statusOf(l.target); l.nofollow = /nofollow|ugc|sponsored/i.test(l.rel) ? 'yes' : ''; }
for (const im of imageRows) { const r = resources.get(im.src); if (r) Object.assign(im, { status: r.status, bytes: r.bytes, content_type: r.ct }); im.format = (im.content_type || '').split('/')[1] || (im.src.match(/\.(\w+)(\?|$)/) || [])[1] || ''; }

const html = [...pages.values()].filter((p) => p.data);
const count = (arr) => arr.reduce((m, x) => (x && m.set(x, (m.get(x) || 0) + 1), m), new Map());
const titleCounts = count(html.map((p) => p.data.title.trim().toLowerCase()));
const descCounts = count(html.map((p) => (p.data.descriptions[0] || '').trim().toLowerCase()));
const h1Counts = count(html.map((p) => (p.data.h1s[0] || '').trim().toLowerCase()));

// near-duplicate detection on main text, ignoring site-wide boilerplate shingles
const sh = new Map(html.map((p) => [p.url, shingles(p.data.mainText)]));
const freq = new Map();
for (const s of sh.values()) for (const x of s) freq.set(x, (freq.get(x) || 0) + 1);
const boilerCut = Math.max(3, Math.ceil(html.length * 0.6));
const uniq = new Map();
for (const [u, s] of sh) {
  const f = new Set([...s].filter((x) => freq.get(x) < boilerCut));
  uniq.set(u, f);
  pages.get(u).uniqueRatio = s.size ? +(f.size / s.size).toFixed(2) : 0;
}
const urls = [...uniq.keys()];
for (let i = 0; i < urls.length; i++) for (let j = i + 1; j < urls.length; j++) {
  const sc = jaccard(uniq.get(urls[i]), uniq.get(urls[j]));
  for (const [a, b] of [[urls[i], urls[j]], [urls[j], urls[i]]]) {
    const p = pages.get(a);
    if (sc > (p.dupScore || 0)) { p.dupScore = +sc.toFixed(2); p.dupOf = new URL(b).pathname; }
  }
}

const brokenOut = new Map();
for (const l of linkRows) if (l.status !== undefined && l.status !== '' && (+l.status >= 400 || +l.status === 0)) brokenOut.set(l.source, (brokenOut.get(l.source) || 0) + 1);

const MANUAL = ['originality', 'depth', 'usefulness', 'experience', 'content_score', 'verdict', 'recommendation', 'reviewer_notes'];
const prev = new Map(readCsv(path.join(out, 'pages.csv')).map((r) => [r.path, r]));
const rows = [...pages.values()].map((p) => {
  const d = p.data;
  const robotsAll = [d?.robotsMeta, p.headers?.['x-robots-tag']].filter(Boolean).join(', ').toLowerCase();
  const blocked = robots ? isRobotsBlocked(robots, p.path + (new URL(p.url).search || '')) : false;
  let canonStatus = '';
  const canon = d?.canonicals?.[0] ? mapOrigin(resolveUrl(d.canonicals[0], p.finalUrl)) : '';
  if (d) {
    if (!d.canonicals.length) canonStatus = 'missing';
    else if (d.canonicals.length > 1) canonStatus = 'multiple';
    else if (!/^https?:\/\//i.test(d.canonicals[0])) canonStatus = 'relative';
    else if (!isInternal(canon)) canonStatus = 'cross-domain';
    else canonStatus = norm(canon) === norm(p.finalUrl) ? 'self' : 'other';
  }
  const indexable = p.status === 200 && !!d && !/noindex|none/.test(robotsAll) && !blocked && ['self', 'missing'].includes(canonStatus) && !p.chain?.length;
  const ext = d ? d.anchors.filter((a) => a.abs && /^https?:/.test(a.abs) && !isInternal(mapOrigin(a.abs))).length : '';
  const keep = prev.get(p.path) || {};
  return {
    path: p.path, url: p.url, final_url: p.finalUrl !== p.url ? p.finalUrl : '', status: p.status, error: p.error,
    redirect_chain: (p.chain || []).join(' > '), content_type: (p.ct || '').split(';')[0], response_ms: p.ms, html_kb: d ? +(d.htmlBytes / 1024).toFixed(1) : '',
    indexable: indexable ? 'yes' : 'no', robots_meta: d?.robotsMeta || '', x_robots_tag: p.headers?.['x-robots-tag'] || '', robots_txt_blocked: blocked ? 'yes' : '',
    canonical: canon, canonical_status: canonStatus, in_sitemap: sitemapUrls.has(p.url) ? 'yes' : '', inlinks: inlinks.get(p.url) || 0,
    title: d?.title || '', title_len: d?.title.length ?? '', title_count: d?.titles.length ?? '', title_dup: d ? (titleCounts.get(d.title.trim().toLowerCase()) || 1) - 1 : '',
    meta_description: d?.descriptions[0] || '', desc_len: d?.descriptions[0]?.length ?? '', desc_count: d?.descriptions.length ?? '', desc_dup: d && d.descriptions[0] ? (descCounts.get(d.descriptions[0].trim().toLowerCase()) || 1) - 1 : '',
    h1_count: d?.h1s.length ?? '', h1: d?.h1s.join(' | ') || '', h1_dup: d && d.h1s[0] ? (h1Counts.get(d.h1s[0].trim().toLowerCase()) || 1) - 1 : '',
    heading_outline: d ? d.headings.slice(0, 30).map((h) => `h${h.level}:${h.text.slice(0, 60)}`).join(' / ') : '', heading_skips: d?.headingSkips ?? '',
    words_main: d?.wordsMain ?? '', words_total: d?.wordsTotal ?? '', unique_ratio: p.uniqueRatio ?? '', dup_of: p.dupScore >= 0.3 ? p.dupOf : '', dup_score: p.dupScore ?? '',
    links_internal: d ? d.anchors.filter((a) => a.abs && isInternal(mapOrigin(a.abs))).length : '', links_external: ext, links_broken: brokenOut.get(p.path) || 0,
    images: d?.images.length ?? '', img_alt_missing: d ? d.images.filter((i) => i.altState === 'missing').length : '', img_alt_empty: d ? d.images.filter((i) => i.altState === 'empty').length : '',
    img_no_dims: d ? d.images.filter((i) => !i.width || !i.height).length : '',
    jsonld_types: d ? [...new Set(d.jsonld.types)].join(' ') : '', jsonld_errors: d?.jsonld.errors ?? '', microdata: d?.microdata ? 'yes' : '',
    og_title: d?.og['og:title'] || '', og_description: d?.og['og:description'] || '', og_image: d?.og['og:image'] || '', og_url: d?.og['og:url'] || '', og_type: d?.og['og:type'] || '',
    twitter_card: d?.twitter['twitter:card'] || '', hreflang: d?.hreflang.join(' ') || '', lang: d?.lang || '', viewport: d?.viewport || '',
    placeholder_flags: d?.placeholderFlags.join(' ') || '', ad_signals: d?.adSignals.join(' ') || '', iframes: d?.iframes ?? '',
    ...Object.fromEntries(MANUAL.map((k) => [k, keep[k] || ''])),
  };
}).sort((a, b) => a.path.localeCompare(b.path));

site.summary = {
  urls: rows.length, html: html.length, indexable: rows.filter((r) => r.indexable === 'yes').length,
  non200: rows.filter((r) => r.status !== 200).length, redirects: rows.filter((r) => r.redirect_chain).length,
  sitemapUrls: sitemapUrls.size,
  sitemapNon200OrNonIndexable: rows.filter((r) => r.in_sitemap && r.indexable !== 'yes').map((r) => r.path),
  indexableNotInSitemap: rows.filter((r) => r.indexable === 'yes' && !r.in_sitemap).map((r) => r.path),
  orphansFromSeeds: rows.filter((r) => r.indexable === 'yes' && !r.inlinks && r.path !== '/').map((r) => r.path),
  sitemapNotCrawled: [...sitemapUrls].filter((u) => !pages.has(u)).map((u) => new URL(u).pathname),
  brokenLinks: linkRows.filter((l) => l.status !== undefined && l.status !== '' && (+l.status >= 400 || +l.status === 0)).length,
};
site.homeHeaders = pages.get(norm(base.href))?.headers || {};

writeCsv(path.join(out, 'pages.csv'), rows);
writeCsv(path.join(out, 'links.csv'), linkRows, ['source', 'target', 'type', 'status', 'anchor', 'rel', 'nofollow']);
writeCsv(path.join(out, 'images.csv'), imageRows, ['page', 'src', 'status', 'alt_state', 'alt', 'width', 'height', 'bytes', 'content_type', 'format', 'loading', 'fetchpriority', 'srcset']);
writeJson(path.join(out, 'site.json'), site);
writeJson(path.join(out, 'crawl.json'), [...pages.values()].map((p) => ({ ...p, data: p.data ? { ...p.data, mainText: p.data.mainText.slice(0, 2000), anchors: p.data.anchors.length, jsonld: { types: p.data.jsonld.types, errors: p.data.jsonld.errors, raw: p.data.jsonld.raw } } : null })));
console.log(JSON.stringify(site.summary, (k, v) => (Array.isArray(v) && v.length > 15 ? [...v.slice(0, 15), `... +${v.length - 15}`] : v), 2));
console.log(`wrote pages.csv, links.csv, images.csv, site.json, crawl.json to ${out}`);
