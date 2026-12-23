#!/usr/bin/env node
// Discover framework, rendering hints, every source file and every route.
// Usage: node inventory.mjs [--root .] [--out audit] [--build-dir dist/client]
// Writes: <out>/inventory.json, <out>/routes.csv
// Never opens files whose names look like secrets (.env, .dev.vars, keys, ...).
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { parseArgs, writeCsv, writeJson, isSecretFile, parseSitemapXml } from './lib/util.mjs';

const args = parseArgs();
const root = path.resolve(args.root || '.');
const out = path.resolve(root, args.out || 'audit');
const rel = (p) => path.relative(root, p).split(path.sep).join('/');

const EXCLUDE_DIRS = new Set(['node_modules', '.git', 'dist', 'build', 'out', '.next', '.nuxt', '.output', '.astro', '.svelte-kit',
  '.wrangler', '.vercel', '.netlify', '.cache', '.turbo', '.parcel-cache', 'coverage', 'vendor', 'bower_components', '.venv',
  'venv', '__pycache__', '.agents', '.gemini', '.idea', '.vscode', 'audit', 'storybook-static', '_site', 'public/build']);
const EXCLUDE_FILES = /(^|\/)(package-lock\.json|yarn\.lock|pnpm-lock\.yaml|bun\.lockb?|composer\.lock|Gemfile\.lock|poetry\.lock)$|\.min\.(js|css)$|\.map$/i;
const SOURCE_EXT = /\.(astro|mdx?|markdown|html?|njk|liquid|hbs|ejs|pug|vue|svelte|jsx?|tsx?|mjs|cjs|mts|cts|css|scss|sass|less|json|jsonc|ya?ml|toml|xml|txt|py|php|rb|go|rs|java|kt|cs|sql|graphql|gql|sh|ps1)$|(^|\/)(_headers|_redirects|Dockerfile|\.htaccess|vercel\.json|netlify\.toml)$/i;

// ---- 1. list files (prefer git, which honours .gitignore)
function listFiles() {
  try {
    const raw = execSync('git ls-files -co --exclude-standard', { cwd: root, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] });
    return raw.split(/\r?\n/).filter(Boolean);
  } catch {
    const outList = [];
    const walk = (dir) => {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) { if (!EXCLUDE_DIRS.has(e.name)) walk(p); }
        else outList.push(rel(p));
      }
    };
    walk(root);
    return outList;
  }
}
const all = listFiles().filter((f) => {
  const parts = f.split('/');
  return !parts.slice(0, -1).some((d) => EXCLUDE_DIRS.has(d) || /^dist(-|$)/.test(d)) && fs.existsSync(path.join(root, f));
});
const secretFiles = all.filter(isSecretFile);
const sourceFiles = all.filter((f) => !isSecretFile(f) && !EXCLUDE_FILES.test(f) && SOURCE_EXT.test(f));
const assetFiles = all.filter((f) => !isSecretFile(f) && !sourceFiles.includes(f) && !EXCLUDE_FILES.test(f));
// Also flag secret-looking files that exist but are git-ignored (names only, never opened).
for (const name of fs.readdirSync(root)) if (isSecretFile(name) && !secretFiles.includes(name)) secretFiles.push(name);

// ---- 2. framework detection
let pkg = {};
try { pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')); } catch {}
const deps = { ...pkg.dependencies, ...pkg.devDependencies };
const has = (d) => Object.keys(deps).some((k) => k === d || k.startsWith(d));
const exists = (p) => fs.existsSync(path.join(root, p));
const framework =
  has('astro') ? 'astro' : has('next') ? 'next' : has('nuxt') ? 'nuxt' : has('@sveltejs/kit') ? 'sveltekit' :
  has('@remix-run') || has('@react-router/dev') ? 'remix/react-router' : has('gatsby') ? 'gatsby' : has('@angular/core') ? 'angular' :
  has('@11ty/eleventy') ? 'eleventy' : has('vitepress') ? 'vitepress' : has('@docusaurus/core') ? 'docusaurus' :
  exists('hugo.toml') || exists('config.toml') && exists('content') ? 'hugo' : exists('_config.yml') ? 'jekyll' :
  has('vite') && (has('react') || has('vue') || has('svelte')) ? 'vite-spa' : exists('index.html') ? 'static-html' : 'unknown';

const configFiles = all.filter((f) => /(^|\/)(astro|next|nuxt|svelte|vite|gatsby-config|remix|react-router|angular|docusaurus)\.config\.|^(wrangler\.(toml|jsonc?)|vercel\.json|netlify\.toml|_config\.yml|hugo\.toml|tsconfig\.json|package\.json)$|(^|\/)(_headers|_redirects|robots\.txt|ads\.txt|llms\.txt|\.htaccess)$/.test(f));
const renderingHints = [];
for (const f of configFiles.filter((c) => /\.config\./.test(c))) {
  const src = fs.readFileSync(path.join(root, f), 'utf8');
  const m = src.match(/output\s*:\s*['"](\w+)['"]/); if (m) renderingHints.push(`${f}: output='${m[1]}'`);
  const ad = src.match(/adapter\s*:\s*(\w+)/); if (ad) renderingHints.push(`${f}: adapter=${ad[1]}`);
  if (/trailingSlash\s*:\s*['"]?(\w+)/.test(src)) renderingHints.push(`${f}: trailingSlash=${src.match(/trailingSlash\s*:\s*['"]?(\w+)/)[1]}`);
  if (/site\s*:\s*['"]([^'"]+)/.test(src)) renderingHints.push(`${f}: site=${src.match(/site\s*:\s*['"]([^'"]+)/)[1]}`);
}

// ---- 3. source routes
const PAGE_DIRS = {
  astro: [['src/pages', /\.(astro|mdx?|html|[jt]s)$/]],
  next: [['app', /(^|\/)(page|route)\.(jsx?|tsx?|mdx?)$/], ['src/app', /(^|\/)(page|route)\.(jsx?|tsx?|mdx?)$/], ['pages', /\.(jsx?|tsx?|mdx?)$/], ['src/pages', /\.(jsx?|tsx?|mdx?)$/]],
  nuxt: [['pages', /\.vue$/], ['app/pages', /\.vue$/], ['server/routes', /\.[jt]s$/]],
  sveltekit: [['src/routes', /\+(page|server)\.(svelte|[jt]s)$/]],
  'remix/react-router': [['app/routes', /\.(jsx?|tsx?|mdx?)$/]],
  gatsby: [['src/pages', /\.(jsx?|tsx?|mdx?)$/]],
};
const routes = new Map(); // path -> row
const addRoute = (p, row) => {
  const prev = routes.get(p);
  if (prev) { prev.kinds = [...new Set([...prev.kinds, ...row.kinds])]; prev.source_file ||= row.source_file; prev.notes = [prev.notes, row.notes].filter(Boolean).join('; '); }
  else routes.set(p, { path: p, kinds: row.kinds, source_file: row.source_file || '', notes: row.notes || '' });
};
for (const [dir, re] of PAGE_DIRS[framework] || []) {
  for (const f of sourceFiles.filter((s) => s.startsWith(dir + '/') && re.test(s))) {
    let r = f.slice(dir.length).replace(/\.(astro|mdx?|html|jsx?|tsx?|vue|svelte)$/, '');
    r = r.replace(/\/\+(page|server)(\.(svelte|[jt]s))?$/, '').replace(/\/(page|route)$/, '').replace(/\/index$/, '').replace(/\/_index$/, '');
    r = r.replace(/\/\([^)]+\)/g, ''); // route groups
    const segs = r.split('/').filter(Boolean);
    if (segs.some((s) => s.startsWith('_') && framework !== 'remix/react-router')) continue; // private/partial
    const isEndpoint = /\.(m?[jt]s)$/.test(f) && framework === 'astro' || /\/(route|\+server)\.[jt]s$/.test(f) || f.startsWith('server/');
    const dynamic = /\[|\$|:/.test(r);
    addRoute(('/' + segs.join('/') + (segs.length ? '/' : '')).replace(/\/+$/, '/') || '/', {
      kinds: [isEndpoint ? 'endpoint' : dynamic ? 'dynamic-source' : 'static-source'], source_file: f,
      notes: dynamic ? 'dynamic: resolve real URLs from getStaticPaths/loader/CMS/DB, build output and sitemap' : '',
    });
  }
}

// ---- 4. built output
const candidates = [args['build-dir'], 'dist/client', 'dist', 'out', 'build', '.output/public', '.vercel/output/static', '_site', 'public'].filter(Boolean);
const buildDir = candidates.find((d) => exists(path.join(d, 'index.html')));
const builtSitemapUrls = [];
if (buildDir) {
  const walk = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (/\.html?$/i.test(e.name)) {
        let r = '/' + path.relative(path.join(root, buildDir), p).split(path.sep).join('/');
        const isErr = /^\/(404|500|50x)(\.html|\/index\.html)$/.test(r);
        r = r.replace(/index\.html?$/, '').replace(/\.html?$/, '');
        addRoute(r, { kinds: [isErr ? 'error-page' : 'built-html'], notes: '' });
      } else if (/^sitemap.*\.xml$/i.test(e.name)) {
        const sm = parseSitemapXml(fs.readFileSync(p, 'utf8'));
        if (!sm.isIndex) builtSitemapUrls.push(...sm.locs);
      }
    }
  };
  walk(path.join(root, buildDir));
}
for (const u of builtSitemapUrls) {
  try { addRoute(new URL(u).pathname, { kinds: ['sitemap'] }); } catch {}
}

// ---- 5. data-source hints (CMS / DB / content collections)
const DATA_PATTERNS = [
  ['content-collections', /getCollection\(|defineCollection\(|getEntry\(/], ['getStaticPaths', /getStaticPaths|generateStaticParams|entries\s*\(/],
  ['cms', /contentful|sanity|storyblok|prismic|strapi|wp-json|wordpress|directus|payload|hygraph|datocms|ghost/i],
  ['database', /prisma|drizzle|supabase|firebase|mongoose|knex|kysely|env\.DB\b|D1Database|pg\b|mysql/i],
  ['remote-fetch-at-build', /await fetch\(\s*['"`]https?:/],
];
const dataHints = [];
for (const f of sourceFiles) {
  if (!/\.(astro|[jt]sx?|mjs|vue|svelte|mdx)$/.test(f)) continue;
  let src = '';
  try { src = fs.readFileSync(path.join(root, f), 'utf8'); } catch { continue; }
  const hits = DATA_PATTERNS.filter(([, re]) => re.test(src)).map(([k]) => k);
  if (hits.length) dataHints.push({ file: f, hints: hits });
}

// ---- write
const routeRows = [...routes.values()].sort((a, b) => a.path.localeCompare(b.path)).map((r) => ({ ...r, kinds: r.kinds.join('+') }));
writeCsv(path.join(out, 'routes.csv'), routeRows, ['path', 'kinds', 'source_file', 'notes']);
writeJson(path.join(out, 'inventory.json'), {
  generated: new Date().toISOString(), root, framework, renderingHints, buildDir: buildDir || null,
  counts: { sourceFiles: sourceFiles.length, assetFiles: assetFiles.length, secretFiles: secretFiles.length, routes: routeRows.length, sitemapUrls: builtSitemapUrls.length },
  configFiles, secretFiles, sourceFiles, assetFiles, dataHints,
  routesNotBuilt: routeRows.filter((r) => /static-source/.test(r.kinds) && !/built-html/.test(r.kinds)).map((r) => r.path),
  builtNotInSitemap: routeRows.filter((r) => /built-html/.test(r.kinds) && !/sitemap/.test(r.kinds)).map((r) => r.path),
  sitemapNotBuilt: routeRows.filter((r) => /sitemap/.test(r.kinds) && !/built-html/.test(r.kinds)).map((r) => r.path),
});
console.log(`framework=${framework} buildDir=${buildDir || 'none (run the build first)'}`);
console.log(`source files=${sourceFiles.length} assets=${assetFiles.length} secret files (not opened)=${secretFiles.length}`);
console.log(`routes=${routeRows.length} (sitemap URLs=${builtSitemapUrls.length}) -> ${rel(path.join(out, 'routes.csv'))}`);
if (renderingHints.length) console.log('rendering hints:\n  ' + renderingHints.join('\n  '));
