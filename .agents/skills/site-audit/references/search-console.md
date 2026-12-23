# Search Console checklist

Without user-supplied exports or screenshots, every item here is **Predicted (no GSC data)**.
Never present a prediction as a confirmed GSC error.

## Inputs to request from the user
- Page indexing report: overview plus each "Why pages aren't indexed" reason, exported (CSV/Sheets) with example URLs
- Sitemaps report (submitted sitemaps, status, discovered URLs)
- Core Web Vitals (mobile and desktop) issue groups with example URLs
- HTTPS report, Enhancements / rich result reports, Manual actions, Security issues
- URL Inspection results for key URLs (Google-selected canonical, last crawl, rendered HTML screenshot)
- Performance report (queries/pages) if cannibalisation or traffic drops are in scope

## Page indexing reasons → likely causes → what to check
| GSC reason | Typical causes | Check in audit data / code |
|---|---|---|
| Server error (5xx) | Crashes, timeouts, edge function errors | Crawl `status` 5xx/0, server logs, SSR code |
| Redirect error | Loops, chains too long, empty or bad Location header | `redirect_chain`, host config, middleware |
| Blocked by robots.txt | Disallow rule matches | `robots_txt_blocked`, robots.txt source |
| Blocked due to unauthorized request (401) / access forbidden (403) / other 4xx | Auth walls, WAF or bot rules, geo-blocks | Live response with a Googlebot UA is not reproducible locally. Ask about the WAF. |
| Not found (404) | Deleted pages still linked or in the sitemap, typos in internal links | `links.csv status=404`, sitemap entries |
| Soft 404 | 200 status with empty, error-like or "no results" content, or redirects to irrelevant pages | `placeholder_flags`, low `words_main`, `site.json.notFoundProbe` |
| Excluded by 'noindex' tag | Intended, or an accidental template or environment noindex | `robots_meta`, `x_robots_tag`, head component |
| Alternate page with proper canonical tag | Intended duplicates (usually fine) | `canonical_status=other` |
| Duplicate without user-selected canonical | No canonical on duplicate pages | `canonical_status=missing` + high `dup_score` |
| Duplicate, Google chose different canonical than user | Canonical conflicts with content similarity, internal links, sitemap or redirects | `dup_of`, inconsistent URL forms, sitemap vs canonical |
| Page with redirect | URL redirects (fine if it is not in the sitemap or internal links) | `redirect_chain`, links pointing to redirects |
| Crawled – currently not indexed | Google judged it not worth indexing *now*: often thin, duplicate or low-value content, or weak internal linking | Content score, `dup_score`, `inlinks`. Do not promise a fix. |
| Discovered – currently not indexed | Not crawled yet: crawl budget or server capacity, weak internal links, too many low-value URLs | `inlinks`, sitemap, URL count vs quality |
| Indexed, though blocked by robots.txt | Blocked URL still indexed via links | Remove the block and use noindex, or accept |

Notes:
- "Validate fix" only after the fix is live. Validation can take a long time; do not promise dates.
- Not every non-indexed URL is a problem. Separate intended exclusions (noindex, alternates, redirects) from real issues.
- Mobile Usability report and Mobile-Friendly Test were retired (December 2023). Use Lighthouse or Chrome DevTools for mobile checks.

## Other reports
- [ ] **Sitemaps:** "Couldn't fetch" or "Has errors". Discovered count vs submitted. Sitemap URLs that end up non-indexed.
- [ ] **Core Web Vitals (field data, CrUX):** groups by LCP, INP and CLS status. Map example URLs to templates. Lab tests cannot confirm field data.
- [ ] **HTTPS:** non-HTTPS URLs. Map to links, sitemap and canonicals using http://.
- [ ] **Enhancements / rich results:** invalid items. Map to the JSON-LD generator file and line. Check that the markup matches visible content.
- [ ] **Manual actions:** any active action is **Critical**. Quote the type exactly and map it to the spam policy.
- [ ] **Security issues:** any entry is **Critical**.

## Mapping procedure (with data)
1. Normalise each GSC URL to a path. Join with `pages.csv` and `routes.csv` to get the source file.
2. Reproduce locally (status, canonical, robots, content). Mark it `confirmed`, `not reproducible locally` (live-only, so check host and WAF), or `fixed since export`.
3. Group URLs by root cause and template. Add one issue per root cause to `issues.csv`, listing affected URLs (or a count plus examples), with source `GSC: <report> / <reason>`.

## Sources
- Page indexing report: https://support.google.com/webmasters/answer/7440203
- URL Inspection tool: https://support.google.com/webmasters/answer/9012289
- Sitemaps report: https://support.google.com/webmasters/answer/7451001
- Core Web Vitals report: https://support.google.com/webmasters/answer/9205520
- Manual actions report: https://support.google.com/webmasters/answer/9044175
- Security issues report: https://support.google.com/webmasters/answer/9044101
- Rich result status reports: https://support.google.com/webmasters/answer/7552505
