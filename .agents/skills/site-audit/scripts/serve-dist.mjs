#!/usr/bin/env node
// Fallback static server for a built site when the framework's own preview cannot run.
// Emulates common static-host behaviour: index.html directories, trailing-slash redirects,
// 404.html with a real 404 status, simple _redirects and _headers (Cloudflare Pages / Netlify style).
// Usage: node serve-dist.mjs [--dir dist/client] [--port 4399] [--trailing-slash always|never|ignore]
// NOTE: this is an approximation. Confirm redirects/headers on the real host before reporting them as facts.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from './lib/util.mjs';

const args = parseArgs();
const dir = path.resolve(args.dir || ['dist/client', 'dist', 'out', 'build', '_site'].find((d) => fs.existsSync(path.join(d, 'index.html'))) || 'dist');
const port = +(args.port || 4399);
const slash = args['trailing-slash'] || 'always';
const TYPES = { html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript', mjs: 'text/javascript', json: 'application/json', xml: 'application/xml', txt: 'text/plain; charset=utf-8', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', avif: 'image/avif', ico: 'image/x-icon', woff: 'font/woff', woff2: 'font/woff2', pdf: 'application/pdf', webmanifest: 'application/manifest+json', wasm: 'application/wasm' };

const toRe = (p) => new RegExp('^' + p.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '(.*)').replace(/:(\w+)/g, '([^/]+)') + '$');
const redirects = [];
if (fs.existsSync(path.join(dir, '_redirects'))) {
  for (const line of fs.readFileSync(path.join(dir, '_redirects'), 'utf8').split(/\r?\n/)) {
    const [from, to, code] = line.replace(/#.*/, '').trim().split(/\s+/);
    if (from && to) redirects.push({ re: toRe(from), to, code: +(code || 301) });
  }
}
const headerRules = [];
if (fs.existsSync(path.join(dir, '_headers'))) {
  let cur = null;
  for (const line of fs.readFileSync(path.join(dir, '_headers'), 'utf8').split(/\r?\n/)) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    if (!/^\s/.test(line)) { cur = { re: toRe(line.trim().replace(/^https?:\/\/[^/]+/, '')), headers: [] }; headerRules.push(cur); }
    else if (cur) { const i = line.indexOf(':'); if (i > 0) cur.headers.push([line.slice(0, i).trim(), line.slice(i + 1).trim()]); }
  }
}

function send(res, status, file, extra = {}, reqPath = '/') {
  const headers = { ...extra };
  for (const r of headerRules) if (r.re.test(reqPath)) for (const [k, v] of r.headers) headers[k] = v;
  if (file) {
    headers['content-type'] = TYPES[path.extname(file).slice(1).toLowerCase()] || 'application/octet-stream';
    res.writeHead(status, headers); fs.createReadStream(file).pipe(res);
  } else { res.writeHead(status, headers); res.end(); }
}

http.createServer((req, res) => {
  const url = new URL(req.url, `http://localhost:${port}`);
  let p;
  try { p = decodeURIComponent(url.pathname); } catch { return send(res, 400); }
  for (const r of redirects) {
    const m = p.match(r.re);
    if (m) {
      const target = r.to.replace(':splat', m[1] || '');
      if (r.code === 200) { p = target; break; }
      return send(res, r.code, null, { location: target + url.search }, p);
    }
  }
  const abs = path.join(dir, p);
  if (!abs.startsWith(dir)) return send(res, 403);
  const isFile = (f) => fs.existsSync(f) && fs.statSync(f).isFile();
  if (isFile(abs)) return send(res, 200, abs, {}, p);
  if (fs.existsSync(abs) && fs.statSync(abs).isDirectory() && isFile(path.join(abs, 'index.html'))) {
    if (!p.endsWith('/') && slash === 'always') return send(res, 301, null, { location: p + '/' + url.search }, p);
    return send(res, 200, path.join(abs, 'index.html'), {}, p);
  }
  if (p.endsWith('/') && slash === 'never' && isFile(abs.replace(/[\\/]$/, '') + '.html')) return send(res, 301, null, { location: p.slice(0, -1) + url.search }, p);
  if (isFile(abs + '.html')) return send(res, 200, abs + '.html', {}, p);
  const nf = path.join(dir, '404.html');
  return isFile(nf) ? send(res, 404, nf, {}, p) : send(res, 404, null, {}, p);
}).listen(port, () => console.log(`serving ${dir} on http://localhost:${port} (trailing-slash=${slash}, ${redirects.length} redirects, ${headerRules.length} header rules)`));
