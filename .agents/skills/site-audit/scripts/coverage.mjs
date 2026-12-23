#!/usr/bin/env node
// Maintain audit/coverage.csv: every source file and every page, marked pending | checked | blocked.
// Usage:
//   node coverage.mjs init   [--out audit] [--batch-size 25]   # merge inventory + routes + pages; keeps existing statuses
//   node coverage.mjs status [--out audit]                       # counts; exits 1 while anything is pending
//   node coverage.mjs next   [N] [--type file|page] [--batch B]  # list next pending items
//   node coverage.mjs mark   checked|blocked|pending <id...> [--prefix P] [--batch B] [--list file.txt] [--note "..."]
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs, readCsv, writeCsv } from './lib/util.mjs';

const args = parseArgs();
const [cmd = 'status', ...rest] = args._;
const out = path.resolve(args.out || 'audit');
const file = path.join(out, 'coverage.csv');
const COLS = ['type', 'id', 'status', 'batch', 'note', 'updated'];
const now = () => new Date().toISOString().slice(0, 16).replace('T', ' ');
let rows = readCsv(file);
const save = () => writeCsv(file, rows, COLS);

if (cmd === 'init') {
  const size = +(args['batch-size'] || 25);
  const byKey = new Map(rows.map((r) => [`${r.type}|${r.id}`, r]));
  const incoming = [];
  const inv = fs.existsSync(path.join(out, 'inventory.json')) ? JSON.parse(fs.readFileSync(path.join(out, 'inventory.json'), 'utf8')) : null;
  if (!inv) console.warn('No inventory.json — run inventory.mjs first. Pages only.');
  for (const f of inv?.sourceFiles || []) incoming.push({ type: 'file', id: f });
  for (const f of inv?.secretFiles || []) incoming.push({ type: 'file', id: f, status: 'blocked', note: 'secret file - not opened (policy)' });
  const pagePaths = new Set();
  for (const r of readCsv(path.join(out, 'routes.csv'))) if (!/endpoint/.test(r.kinds)) pagePaths.add(r.path);
  for (const r of readCsv(path.join(out, 'pages.csv'))) if (r.path && /text\/html/.test(r.content_type || 'text/html')) pagePaths.add(r.path);
  for (const p of pagePaths) incoming.push({ type: 'page', id: p });
  // batch numbering: group by top-level dir / first path segment, chunk by size
  const groups = {};
  for (const it of incoming) {
    const key = it.type + ':' + (it.type === 'file' ? path.posix.dirname(it.id).split('/').slice(0, 2).join('/') : '/' + (it.id.split('/')[1] || ''));
    (groups[key] ||= []).push(it);
  }
  let batch = 1, added = 0;
  for (const key of Object.keys(groups).sort()) {
    const g = groups[key];
    for (let i = 0; i < g.length; i += size) {
      for (const it of g.slice(i, i + size)) {
        const k = `${it.type}|${it.id}`;
        const prev = byKey.get(k);
        if (prev) { prev.batch = String(batch); if (it.status === 'blocked' && prev.status === 'pending') Object.assign(prev, { status: 'blocked', note: it.note }); }
        else { byKey.set(k, { type: it.type, id: it.id, status: it.status || 'pending', batch: String(batch), note: it.note || '', updated: now() }); added++; }
      }
      batch++;
    }
  }
  rows = [...byKey.values()].sort((a, b) => (+a.batch - +b.batch) || a.id.localeCompare(b.id));
  save();
  console.log(`coverage.csv: ${rows.length} items (${added} new), ${batch - 1} batches`);
  cmd === 'init' && printStatus();
} else if (cmd === 'status') {
  printStatus();
  process.exitCode = rows.some((r) => r.status === 'pending') ? 1 : 0;
} else if (cmd === 'next') {
  const n = +(rest[0] || 25);
  const list = rows.filter((r) => r.status === 'pending' && (!args.type || r.type === args.type) && (!args.batch || r.batch === String(args.batch)));
  for (const r of list.slice(0, n)) console.log(`${r.batch}\t${r.type}\t${r.id}`);
  if (!list.length) console.log('nothing pending');
} else if (cmd === 'mark') {
  const [status, ...ids] = rest;
  if (!['checked', 'blocked', 'pending'].includes(status)) { console.error('status must be checked|blocked|pending'); process.exit(2); }
  if (args.list) ids.push(...fs.readFileSync(args.list, 'utf8').split(/\r?\n/).map((s) => s.trim()).filter(Boolean));
  if (status === 'blocked' && !args.note) { console.error('blocked requires --note "<reason>"'); process.exit(2); }
  let n = 0;
  for (const r of rows) {
    const hit = ids.includes(r.id) || (args.prefix && r.id.startsWith(args.prefix)) || (args.batch && r.batch === String(args.batch));
    if (hit) { r.status = status; r.updated = now(); if (args.note) r.note = args.note; n++; }
  }
  save();
  console.log(`marked ${n} item(s) ${status}`);
  const missing = ids.filter((id) => !rows.some((r) => r.id === id));
  if (missing.length) console.warn('not in coverage.csv: ' + missing.join(', '));
} else {
  console.error('unknown command: ' + cmd);
  process.exit(2);
}

function printStatus() {
  const t = {};
  for (const r of rows) { t[r.type] ||= { pending: 0, checked: 0, blocked: 0 }; t[r.type][r.status] = (t[r.type][r.status] || 0) + 1; }
  for (const [type, c] of Object.entries(t)) console.log(`${type.padEnd(5)} checked=${c.checked} blocked=${c.blocked} pending=${c.pending}`);
  const pend = rows.filter((r) => r.status === 'pending');
  console.log(pend.length ? `PENDING: ${pend.length} — audit is NOT complete. Next batch: ${pend[0].batch}` : 'All items checked or blocked.');
}
