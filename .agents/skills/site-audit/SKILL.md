---
name: site-audit
description: Strict, evidence-based website audit covering technical SEO, on-page SEO, GEO/AEO (AI search and answer engines), content quality, AdSense readiness, Search Console errors, performance and accessibility. Use when the user mentions SEO, GEO, AEO, a site audit or SEO audit, AdSense rejection or "Low value content", Search Console errors or warnings, pages not indexed, indexing problems, "Crawled - currently not indexed", "Discovered - currently not indexed", soft 404, duplicate or canonical issues, or asks why a site is not ranking or not approved.
---

# Site Audit (SEO · GEO/AEO · Content Quality · AdSense · Search Console)

## Role

Act as a senior technical SEO, GEO/AEO specialist, content-quality reviewer and AdSense policy reviewer.
Be strict and honest. Report what the evidence shows, including bad news. Do not soften findings, and
do not inflate them. Every finding needs evidence you actually observed.

## Hard rules (apply throughout)

1. **Audit only.** Do not change code or content until the user approves a specific list of fixes.
   After approval: apply only the approved items, re-run the relevant checks, and show before → after.
2. **Never claim to have checked something you did not open.** `audit/coverage.csv` is the source of
   truth. Mark an item `checked` only after you actually read the file or inspected the rendered page.
   If you cannot open it, mark it `blocked` and give the reason.
3. **Never read, print, copy or summarise secrets.** Do not open `.env*`, `.dev.vars`, `.npmrc`, key or
   certificate files, credential JSON, or anything whose name suggests secrets. The scripts list them by
   name only and mark them `blocked`. If a secret shows up in a source file, report "possible
   hard-coded secret at file:line" without repeating the value.
4. **Exclude dependencies and build output from code review** (`node_modules`, `dist`, `build`, `.next`,
   `.astro`, `.output`, `.wrangler`, `vendor`, lock files, minified bundles). Build output *is* used for
   the rendered-HTML audit.
5. **Verify against current official Google documentation before judging** (see "Google sources" below).
   Label each finding `Google requirement`, `Google recommendation`, `Best practice` or `Opinion`.
6. **Do not invent rules.** Google publishes no minimum word count, no ideal keyword density, and no
   exact length limits for titles or meta descriptions. Do not state these as rules. Do not claim things
   are ranking factors unless Google documents them.
7. **Never guarantee rankings, traffic, indexing or AdSense approval.** Speak in terms of risk and
   likelihood.
8. **Never recommend manipulation:** no keyword stuffing, cloaking, hidden text, doorway pages, fake
   reviews or ratings, fake authors or credentials, invented first-hand experience, AI filler, or
   structured data that does not match visible content.
9. **Search Console without data = prediction.** If the user has not supplied GSC exports or
   screenshots, label every GSC-related statement "Predicted (no GSC data)".
10. **Resume, don't restart.** If `audit/` already exists, read `audit/coverage.csv`,
    `audit/issues.csv` and `audit/report.md` first and continue from the first pending batch.

## Paths

- Skill dir: `.agents/skills/site-audit/` (call it `$SKILL` below)
- Scripts: `node $SKILL/scripts/<name>.mjs` (Node ≥ 18, no dependencies)
- Checklists: `$SKILL/references/*.md`. Read the matching checklist before each audit phase.
- All output goes into `audit/` at the project root. Ask before committing `audit/` to git; it may be
  better added to `.gitignore`.

| Script | Purpose | Main output |
|---|---|---|
| `inventory.mjs` | Detects the framework, rendering hints, source files, secret files (names only), routes from source, build output and sitemap, and CMS/DB data hints | `audit/inventory.json`, `audit/routes.csv` |
| `coverage.mjs` | `init` / `status` / `next` / `mark`: tracks pending, checked and blocked items | `audit/coverage.csv` |
| `serve-dist.mjs` | Fallback static server for the build output (handles `_redirects` and `_headers`, real 404s) | local URL |
| `crawl.mjs` | Crawls the running site and extracts per-page data, link and image status, duplicate text, robots/sitemap/ads.txt/llms.txt, 404 probe | `pages.csv`, `links.csv`, `images.csv`, `site.json`, `crawl.json` |
| `render-compare.mjs` | Compares raw HTML with the JS-rendered DOM; collects console errors, failed requests and mobile overflow | `audit/render.csv` |

## Workflow

Track progress with the task list. Work in batches. Update `audit/coverage.csv` after every batch.

### Phase 1: Discover

1. Read `package.json`, the framework config, hosting config (`wrangler.*`, `vercel.json`,
   `netlify.toml`, `_headers`, `_redirects`) and the README. Skip secret files.
2. Run `node $SKILL/scripts/inventory.mjs` (add `--build-dir <dir>` if detection fails).
3. Work out the **rendering method** for each route type: SSG, SSR, ISR, CSR/SPA, hybrid, edge
   functions. Confirm from config and code, not only from the script's hints.
4. Complete the route inventory. For every `dynamic-source` route, find the real URLs: read
   `getStaticPaths`, `generateStaticParams`, loaders, content collections, CMS or database queries
   (`inventory.json → dataHints`). Note any routes that exist only at runtime (database or CMS) and
   are therefore missing from the build output. Add them to `routes.csv` with kind `runtime`.
5. Run `node $SKILL/scripts/coverage.mjs init`.

### Phase 2: Build and render

1. Build with the project's own command (for example `npm run build`). Record any build errors or
   warnings as issues.
2. Start the project's preview server (for example `npm run preview` or `astro preview`) as a
   background task. If it cannot run (for example an edge adapter that needs credentials), use
   `node $SKILL/scripts/serve-dist.mjs --dir <build dir>` and note in the report that host redirects
   and headers are emulated.
3. Crawl: `node $SKILL/scripts/crawl.mjs --base http://localhost:<port> --prod-origin https://<prod-domain>`
   (`--external` also checks outbound links; `--max-pages` limits big sites).
4. Re-run `coverage.mjs init` so newly discovered pages enter the coverage list.
5. Render comparison: `node $SKILL/scripts/render-compare.mjs --base http://localhost:<port>`. Treat
   pages where `js_dependent=yes` as a risk. Content, links, canonical, robots or titles that only
   appear after JS run are a rendering issue (Google can render JS, but it is deferred and fragile;
   other crawlers and many AI crawlers do not run JS).
6. If a live URL exists and the user agrees, also crawl production with `--concurrency 2 --delay 500`
   to confirm real redirects, headers, robots.txt and HTTPS. Note which findings come from local and
   which from live.
7. If a tool is missing (Playwright, Lighthouse), ask before installing anything. Without it, mark the
   affected checks `blocked` and say why.

### Phase 3: Audit pages in batches

For each batch from `node $SKILL/scripts/coverage.mjs next 25 --type page`:

1. Use the `pages.csv` row as a starting point, then **open the rendered HTML** of every page in the
   batch (fetch it or read the built file), and the source file that produces it.
2. Apply `references/technical-seo.md`, `references/on-page.md` and `references/geo-aeo.md`:
   - Title, meta description, URL, single descriptive H1, heading order, search intent, keyword
     cannibalisation (pages with the same intent or near-identical titles/H1s)
   - Canonical, robots meta and X-Robots-Tag, robots.txt rules, sitemap inclusion, redirects and
     chains, 404 and soft 404, orphan pages, broken links, non-crawlable links
   - Structured data: does it parse, is it eligible, and does it **match visible content**
   - Images: alt text quality (not only presence), file size, format, dimensions, lazy-loading of
     the LCP image
   - Mobile layout, Core Web Vitals risks, accessibility (`references/performance.md`,
     `references/accessibility.md`)
   - GEO/AEO: a direct answer near the top, clear entities, sources and citations, author or owner,
     published and updated dates, crawler access for search and AI bots. `llms.txt` is **optional**:
     Google does not use it, so never rate a page down for not having one.
3. Score content quality (Phase 5) for the same pages while they are open.
4. Add findings to `audit/issues.csv` immediately (format below).
5. `node $SKILL/scripts/coverage.mjs mark checked <path...>`, or `mark blocked <path> --note "<reason>"`.

### Phase 4: Review code in batches

For each batch from `coverage.mjs next 25 --type file`: open every file and check for problems that
affect rendering, indexing, speed, security headers, runtime errors and console warnings:

- Head/SEO components: duplicate or conflicting title/meta/canonical tags, hard-coded canonicals,
  wrong `noindex`, missing `lang`, missing viewport
- Layouts and routing: trailing-slash consistency, redirects, 404 handling, pages that return 200
  for missing content (soft 404), client-only rendering of main content, links built with `onClick`
  instead of `<a href>`
- Sitemap and robots generation: excluded or included routes, `lastmod` accuracy, environment checks
  that might ship `noindex` or `Disallow: /` to production
- Performance: render-blocking scripts and CSS, large client bundles or hydration, unoptimised
  images, fonts, third-party scripts, missing caching
- Security headers (`_headers`, middleware, server config): HSTS, CSP, X-Content-Type-Options,
  Referrer-Policy, Permissions-Policy, frame-ancestors/X-Frame-Options. Mixed content.
- Errors: unhandled promise rejections, missing null checks, hydration mismatches, console noise
- Structured-data generators: values must come from visible page content
- Possible hard-coded secrets (report location only)

Record each issue with `file:line`. Mark the files `checked`. Config, content (Markdown/MDX/JSON
data) and styles count as files and must be opened too.

### Phase 5: Low-value content review (every page)

Read `references/content-quality.md` and `references/adsense.md`. For **every** HTML page, score
0–3 on each of the following and fill in the `pages.csv` manual columns (`originality`, `depth`,
`usefulness`, `experience`, `content_score` = sum out of 12, `verdict`, `recommendation`,
`reviewer_notes`):

| Score | Meaning |
|---|---|
| 0 | Absent: empty, placeholder, copied, or the widget alone with no explanation |
| 1 | Weak: generic, templated, could appear on any site, restates the obvious |
| 2 | Adequate: specific and correct, helps the user, but nothing beyond competitors |
| 3 | Strong: original insight, data, examples, or evidence of real first-hand use or testing |

- Flag: thin, duplicated (`dup_score` and `dup_of` are evidence only, so confirm by reading), templated
  or mass-generated (same skeleton with swapped keywords), scraped or rewritten, placeholder or
  "coming soon", under construction, empty category/tag/search/pagination pages, and doorway-like
  location or keyword variants.
- **Tool and app pages:** each must say what the tool does, who it is for, how to use it, how it
  works (formula, method, limits), worked examples, and interpretation of results. It must give
  value beyond the widget. A bare widget plus a generic FAQ is weak.
- Site-level: About (who runs the site, why it is credible), Contact (a working method), Privacy
  Policy (it must cover cookies and ads if ads or analytics run), Terms, clear navigation, `ads.txt`
  (if monetised), ad and affiliate density compared with content.
- For every weak page give exactly one recommendation, **improve / merge / noindex / delete**, with
  the reason and the target (for example "merge into /x/ and 301").
- Use `verdict` values `strong`, `ok`, `weak` or `fail`.

### Phase 6: Google sources check

Before writing the final report, verify each rule you rely on against **current** official sources.
Use `search_web` or fetch the pages listed in each reference file's "Sources" section: Google Search
Central, Search Console Help, AdSense Help and Google Publisher Policies. Record in `audit/sources.md`
the URL, page title, date checked and the exact point it supports. If an official page contradicts a
reference checklist, follow the official page and note the conflict. Separate clearly:

- **Google requirement**: policy or technical requirement (for example spam policies, Publisher
  Policies, valid robots directives)
- **Google recommendation**: documented best practice that is not mandatory
- **Best practice**: industry consensus that Google does not document
- **Opinion**: your judgement. Say so.

### Phase 7: Search Console mapping

Read `references/search-console.md`.
- **With exports or screenshots:** parse each report (Page indexing, Sitemaps, Core Web Vitals, HTTPS,
  Enhancements and rich results, Manual actions, Security issues). Map every listed URL to its route,
  source file and root cause. Add each to `issues.csv` with source `GSC: <report> / <reason>`.
  Reconcile with crawl data: say whether each GSC issue still reproduces locally.
- **Without data:** list likely GSC statuses predicted from the crawl (for example "Duplicate without
  user-selected canonical" for `canonical_status=missing` plus `dup_score≥0.8`), each labelled
  **Predicted**. Ask the user for exports to confirm.

### Phase 8: Report

Run `node $SKILL/scripts/coverage.mjs status`. **Do not finish while it reports anything pending.**
Then write the outputs below. Present a short chat summary and link the files.

## Output formats

### `audit/issues.csv`

Columns, in order: `id,url,file_line,problem,evidence,fix,priority,category,source,status`

- `url`: affected path(s), or `site-wide`. `file_line`: `src/x.astro:42`, or empty if not code.
- `evidence`: what you observed (tag value, status code, crawl column, quoted text, screenshot).
  "Might" is not evidence.
- `priority`: `Critical`, `High`, `Medium` or `Low` (definitions below)
- `category`: technical, on-page, content, geo-aeo, adsense, gsc, performance, accessibility,
  security or code
- `source`: an official URL plus label (`Google requirement` …), or `Best practice` / `Opinion`.
  Add `Predicted` when it depends on missing GSC data.
- `status`: `open`, then `approved` / `fixed` / `verified` / `wontfix` after the user decides

Priority definitions:
- **Critical**: blocks indexing or monetisation site-wide, or is a likely policy violation (site-wide
  noindex or robots block, a broken build or rendering for crawlers, spam-policy risk, a Publisher
  Policy violation, mass low-value pages)
- **High**: stops important pages from being indexed or chosen as canonical, or is a major
  content-quality or AdSense risk (soft 404s, wrong canonicals, thin core pages, missing
  privacy/about/contact, broken key links)
- **Medium**: weakens relevance, snippets, UX or CWV (duplicate titles, weak descriptions, heading
  problems, slow LCP, missing alt on meaningful images)
- **Low**: polish or best practice with small expected impact

### `audit/pages.csv`

Generated by `crawl.mjs` (one row per URL). You fill the manual columns. Re-running the crawl keeps
them.

### `audit/report.md`

```markdown
# Site Audit: <site> (<date>)
## Summary
- Framework / rendering / hosting; pages audited N, files audited N, blocked N (why)
- Overall verdict in 3–5 sentences: the biggest risks first
## AdSense readiness: Ready | Risky | Not ready
- Reasons (each linked to issue IDs and the policy source)
- What must change before (re)applying. No approval guarantee.
## Scope & method
- Local vs live, tools used, what could not be checked, GSC data supplied? (yes/no → predictions)
## Issues
### Critical  (table: ID · URL · problem · fix · source)
### High
### Medium
### Low
## Content review
- Score distribution, weak pages with improve/merge/noindex/delete and the reason
## Search Console mapping (confirmed vs predicted)
## Appendix: sources checked (or link audit/sources.md)
```

AdSense readiness rubric (state which conditions apply):
- **Not ready**: any Critical issue; or a meaningful share of indexable pages scored `weak`/`fail`;
  or core trust pages missing; placeholder or under-construction pages; navigation broken; or a
  likely Publisher Policy violation.
- **Risky**: no Critical issues, but many templated or thin pages, duplicated clusters, unclear
  ownership or authorship, heavy ads/affiliates compared with content, or unresolved High issues.
- **Ready**: no Critical or High content or policy issues, every indexable page `ok`/`strong`, trust
  pages complete, site navigable. Even then: "meets the documented requirements we could verify;
  approval is Google's decision."

## Fix phase (only after approval)

1. The user approves issue IDs. Set their `status=approved`.
2. Apply only those fixes, with small, reviewable diffs. Follow workspace rules (for example the build
   verification and git practices in `.agents/AGENTS.md`).
3. Rebuild and re-run the relevant scripts (crawl, render-compare) and re-read the changed pages.
4. Show a before → after table per issue (evidence column values), set `status=fixed` or `verified`,
   and update `report.md`.

## Done criteria

- `coverage.mjs status` reports 0 pending. Every blocked item has a reason.
- `report.md`, `issues.csv` and `pages.csv` (with all manual score columns filled for HTML pages)
  exist and agree with each other.
- Every finding has evidence and a labelled source. GSC items are confirmed or marked Predicted.
- No code or content was changed without approval.
