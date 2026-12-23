# Technical SEO checklist

Label each finding: **[Req]** Google requirement · **[Rec]** Google recommendation · **[BP]** best practice.
Re-check the Sources at audit time, because documentation changes.

## Crawlability
- [ ] **[Req]** `robots.txt` at the root of each host returns 200 (or a 404, which means "no restrictions"). A 5xx can stop Google crawling the site. Check for an accidental `Disallow: /`, rules that block CSS/JS needed for rendering, and staging rules shipped to production. → `site.json.robotsTxt`
- [ ] **[Req]** Do not block a page in robots.txt *and* expect `noindex` to work. Google cannot see a noindex on a page it may not crawl. Blocked URLs can still be indexed without content ("Indexed, though blocked by robots.txt").
- [ ] **[Rec]** The `Sitemap:` line in robots.txt is an absolute URL.
- [ ] **[Req]** Links are crawlable: `<a href="…">` with a resolvable URL. Links that only work through `onclick`, `href="#"`, `javascript:` or buttons are not followed. → `links.csv type=non-crawlable`
- [ ] **[BP]** Internal links reach every indexable page within a few clicks of the homepage. Orphans (no inlinks) → `site.json.summary.orphansFromSeeds`
- [ ] **[BP]** Faceted, filter, sort and session parameters do not create unbounded crawl spaces.

## Indexability
- [ ] **[Req]** `noindex` in the robots meta tag or `X-Robots-Tag` is only on pages that should not appear in Search. Check templates for environment-dependent noindex. → `pages.csv robots_meta, x_robots_tag`
- [ ] **[Req]** Pages that should rank return **200**. Missing pages return **404/410**, not 200 (soft 404) and not a redirect to the homepage. → `site.json.notFoundProbe`
- [ ] **[Rec]** Soft-404 check: pages with a 200 status that are empty, "no results", "coming soon" or error-like. → `placeholder_flags`, low `words_main`
- [ ] **[Req]** Server errors (5xx) and timeouts are absent from the crawl.

## Canonicalisation & duplicates
- [ ] **[Rec]** Every indexable page has one absolute, self-referencing `rel=canonical` in `<head>`. → `canonical_status` (self / other / missing / multiple / relative / cross-domain)
- [ ] **[Rec]** Canonical targets return 200, are indexable, and are not redirected.
- [ ] **[Rec]** Canonical is a *signal*, not a directive. Google may choose another URL if content or other signals disagree (internal links, sitemap, redirects, hreflang).
- [ ] **[Rec]** Consistent signals: internal links, sitemap URLs, canonical and hreflang all use the same preferred URL form (https, host, trailing slash, lowercase).
- [ ] **[Rec]** One preferred host: http→https and www/non-www variants 301 to the preferred origin in a single hop. → `site.json.hostVariants`
- [ ] **[BP]** Trailing-slash policy is consistent: the other form redirects or canonicalises, and is never served as a duplicate 200.
- [ ] Near-duplicate pages (`dup_score` ≥ 0.8) are confirmed by reading them. Decide whether to consolidate.

## Redirects
- [ ] **[Rec]** Permanent moves use 301/308. Temporary ones use 302/307. No chains longer than one hop where avoidable, and no loops. → `redirect_chain`
- [ ] **[Rec]** No internal links point at redirecting URLs. Update the links to the final URL.
- [ ] **[Rec]** Meta refresh and JS redirects are only used when server redirects are impossible.

## Sitemaps
- [ ] **[Req]** Valid XML. ≤ 50,000 URLs and ≤ 50 MB uncompressed per file. Use a sitemap index beyond that. → `site.json.sitemaps`
- [ ] **[Rec]** Contains only canonical, indexable, 200 URLs. → `summary.sitemapNon200OrNonIndexable`
- [ ] **[Rec]** Includes every indexable page you want found. → `summary.indexableNotInSitemap`
- [ ] **[Rec]** `lastmod` reflects real significant changes. Google ignores `priority` and `changefreq`. Do not flag their absence.
- [ ] Submitted in Search Console (ask the user; it cannot be verified locally).

## JavaScript rendering
- [ ] **[Rec]** Main content, links, title, meta description, canonical and robots are in the server HTML, or at least render reliably. → `render.csv js_dependent`, `*_changed`
- [ ] **[Rec]** Robots meta is not changed by JS (Google may skip rendering a page whose raw HTML says `noindex`).
- [ ] **[Rec]** Use the History API, not `#fragment` routes, for distinct pages.
- [ ] **[BP]** No hydration errors or console errors on key templates. → `render.csv console_errors`

## International (only if multilingual)
- [ ] **[Rec]** `hreflang` annotations are reciprocal, use valid ISO 639-1 (plus optional ISO 3166-1 alpha-2) codes, include a self-reference, and use `x-default` where relevant. → `pages.csv hreflang`
- [ ] **[Rec]** Each language version is canonical to itself, not to another language.
- [ ] **[Rec]** `<html lang>` matches the content language. → `lang`

## HTTPS & security headers
- [ ] **[Rec]** HTTPS everywhere, a valid certificate, no mixed content.
- [ ] **[BP]** Headers: `Strict-Transport-Security`, `Content-Security-Policy` (or at least `frame-ancestors`), `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`. → `site.json.homeHeaders`. When local (emulated), confirm on live.
- [ ] **[Req – Security issues report]** No hacked content, malware, or deceptive pages.

## Site-level signals
- [ ] **[Rec]** Favicon is crawlable and follows the favicon guidelines. `WebSite` structured data plus a consistent site name for site names in Search.
- [ ] **[Rec]** The mobile version has the same content, links, metadata and structured data as desktop (mobile-first indexing).

## Sources (verify current versions)
- Search Essentials: https://developers.google.com/search/docs/essentials
- robots.txt: https://developers.google.com/search/docs/crawling-indexing/robots/intro
- Robots meta / X-Robots-Tag: https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag
- Block indexing (noindex): https://developers.google.com/search/docs/crawling-indexing/block-indexing
- Canonicalisation: https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls
- Redirects: https://developers.google.com/search/docs/crawling-indexing/301-redirects
- HTTP status / soft 404: https://developers.google.com/search/docs/crawling-indexing/http-network-errors
- Sitemaps: https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap
- Crawlable links: https://developers.google.com/search/docs/crawling-indexing/links-crawlable
- JavaScript SEO: https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics
- Mobile-first indexing: https://developers.google.com/search/docs/crawling-indexing/mobile/mobile-sites-mobile-first-indexing
- Localized versions / hreflang: https://developers.google.com/search/docs/specialty/international/localized-versions
- Site names: https://developers.google.com/search/docs/appearance/site-names
- Favicon: https://developers.google.com/search/docs/appearance/favicon-in-search
