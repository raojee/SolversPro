import fs from 'node:fs';
import path from 'node:path';
import { INDEXABLE_TOOL_COUNT } from '../src/data/lastmod.mjs';

/**
 * Post-build GEO Synchronizer for SolversPro
 * Reads all built indexable HTML pages in dist/client (plus sitemap-0.xml)
 * and writes synchronized public/llms.txt + public/llms-full.txt (and copies to dist/client).
 */
const ROOT = path.resolve('.');
const DIST = fs.existsSync(path.join(ROOT, 'dist/client'))
  ? path.join(ROOT, 'dist/client')
  : path.join(ROOT, 'dist');
const BASE = 'https://solverspro.com';

const dec = (s = '') =>
  s
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();

const sm0Path = path.join(DIST, 'sitemap-0.xml');
if (!fs.existsSync(sm0Path)) {
  console.error('❌ sitemap-0.xml not found in', DIST);
  process.exit(1);
}

const sm0 = fs.readFileSync(sm0Path, 'utf8');
const smUrls = [...sm0.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim()).sort();

const entries = [];
for (const url of smUrls) {
  const rel = url.replace(BASE, '') || '/';
  const htmlPath = rel === '/' ? path.join(DIST, 'index.html') : path.join(DIST, rel, 'index.html');
  if (!fs.existsSync(htmlPath)) continue;

  const h = fs.readFileSync(htmlPath, 'utf8');
  const head = h.split('</head>')[0] || '';
  const body = h.split('<body')[1] || '';

  const titleRaw = (head.match(/<title>([\s\S]*?)<\/title>/i) || [])[1] || rel;
  const title = dec(titleRaw).replace(/\s*\|\s*SolversPro$/i, '');

  const metaTag = (head.match(/<meta[^>]*name=["']description["'][^>]*>/i) || [])[0] || '';
  const descRaw = (metaTag.match(/content="([^"]*)"/i) || metaTag.match(/content='([^']*)'/i) || [])[1] || '';
  const desc = dec(descRaw);

  const h2s = [...body.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/gi)]
    .map((m) => dec(m[1].replace(/<[^>]+>/g, '')))
    .filter((x) => x && x.length < 90)
    .slice(0, 5);

  const segs = rel.replace(/^\/|\/$/g, '').split('/').filter(Boolean);
  let group = 'Core & Platform';
  if (segs.length === 0) group = 'Core & Platform';
  else if (segs[0] === 'blog' && segs.length > 1) group = 'Blog & Technical Guides';
  else if (segs.length === 1 && ['developer', 'pdf', 'math', 'text', 'finance', 'trades', 'network', 'health', 'qr', 'security', 'weather', 'radar'].includes(segs[0])) group = 'Category Hubs & Live Monitors';
  else if (segs.length === 1) group = 'Core & Platform';
  else group = segs[0].toUpperCase() + ' Tools';

  entries.push({ url, rel, title, desc, h2s, group });
}

const GROUP_ORDER = [
  'Core & Platform',
  'Category Hubs & Live Monitors',
  'DEVELOPER Tools',
  'PDF Tools',
  'MATH Tools',
  'FINANCE Tools',
  'NETWORK Tools',
  'TEXT Tools',
  'TRADES Tools',
  'HEALTH Tools',
  'QR Tools',
  'SECURITY Tools',
  'Blog & Technical Guides',
];

const byGroup = new Map(GROUP_ORDER.map((g) => [g, []]));
for (const e of entries) {
  if (!byGroup.has(e.group)) byGroup.set(e.group, []);
  byGroup.get(e.group).push(e);
}

const llmsLines = [
  '# SolversPro — Solve Anything. Instantly.',
  '',
  `> SolversPro (https://solverspro.com) is a privacy-first suite of ${INDEXABLE_TOOL_COUNT} free browser-based utilities, calculators, converters, PDF processors, developer tools, live weather/network monitors, and technical guides. Tools run locally in the browser using client-side JavaScript with zero sign-ups and zero file uploads.`,
  '',
  '## Platform Facts & Agent Discovery',
  `- **Canonical Root:** ${BASE}/`,
  '- **Official Chrome Web Store Extension:** https://chromewebstore.google.com/detail/solverspro-%E2%80%94-speed-test-w/pnebelbalaflklnjacncocgbhcphkmhb',
  `- **Expanded Reference:** ${BASE}/llms-full.txt`,
  `- **XML Sitemap:** ${BASE}/sitemap-index.xml`,
  `- **Agent Catalog (ARD):** ${BASE}/.well-known/ai-catalog.json`,
  `- **MCP Server Card:** ${BASE}/.well-known/mcp/server-card.json`,
  `- **OpenAPI 3.1 Spec:** ${BASE}/api/openapi.json`,
  '- **Markdown Negotiation:** All pages support `Accept: text/markdown` for clean LLM token ingestion.',
  '',
];

for (const [group, list] of byGroup) {
  if (!list.length) continue;
  llmsLines.push(`## ${group}`);
  for (const item of list) {
    llmsLines.push(`- [${item.title}](${item.url}): ${item.desc}`);
  }
  llmsLines.push('');
}

const llmsFullLines = [
  '# SolversPro — Complete Technical Directory & Guide Reference (llms-full.txt)',
  '',
  `Canonical Origin: ${BASE}/`,
  `Concise Index: ${BASE}/llms.txt`,
  `Indexable Tools: ${INDEXABLE_TOOL_COUNT}`,
  `Total Indexed Pages: ${entries.length}`,
  `Agent Discovery Endpoints: /.well-known/ai-catalog.json | /.well-known/ard.json | /.well-known/agent-card.json | /.well-known/mcp/server-card.json | /api/openapi.json`,
  '',
  '## Architecture & Privacy Model',
  'SolversPro executes PDF manipulation (pdf-lib / Canvas / Wasm), JSON/XML/YAML code generation, cryptographic hashing (Web Crypto API), financial/engineering formulas, and statistical calculations 100% locally in client memory. Network diagnostics (Bufferbloat, Jitter, IP Lookup, Radar) and Live Weather query real-time edge telemetry without storing personal files.',
  '',
];

for (const [group, list] of byGroup) {
  if (!list.length) continue;
  llmsFullLines.push(`## ${group}`);
  llmsFullLines.push('');
  for (const item of list) {
    llmsFullLines.push(`### ${item.title}`);
    llmsFullLines.push(`- URL: ${item.url}`);
    llmsFullLines.push(`- Summary: ${item.desc}`);
    if (item.h2s.length) {
      llmsFullLines.push(`- Sections: ${item.h2s.join(' | ')}`);
    }
    llmsFullLines.push('');
  }
}

const llmsTxt = llmsLines.join('\n');
const llmsFullTxt = llmsFullLines.join('\n');

for (const targetDir of [path.join(ROOT, 'public'), DIST]) {
  fs.writeFileSync(path.join(targetDir, 'llms.txt'), llmsTxt);
  fs.writeFileSync(path.join(targetDir, 'llms-full.txt'), llmsFullTxt);
}

console.log(`✅ Synchronized llms.txt (${llmsTxt.length}B) & llms-full.txt (${llmsFullTxt.length}B) across ${entries.length} sitemap URLs.`);
