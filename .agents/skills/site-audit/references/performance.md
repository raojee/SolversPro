# Performance & Core Web Vitals checklist

Core Web Vitals are part of Google's page experience signals. Google says good page experience
helps but does not override relevance and helpful content. Do not overstate the CWV effect on
ranking.

## Thresholds (75th percentile of real-user page loads, mobile and desktop separately)
| Metric | Good | Needs improvement | Poor |
|---|---|---|---|
| LCP (Largest Contentful Paint) | ≤ 2.5 s | ≤ 4.0 s | > 4.0 s |
| INP (Interaction to Next Paint; replaced FID in March 2024) | ≤ 200 ms | ≤ 500 ms | > 500 ms |
| CLS (Cumulative Layout Shift) | ≤ 0.1 | ≤ 0.25 | > 0.25 |

- **Field data** (CrUX, the GSC CWV report, PageSpeed Insights "Discover what your real users are experiencing") is what Google uses. **Lab data** (Lighthouse, local) only diagnoses problems. Label which one you are reporting.
- Low-traffic sites may have no field data. Say so. Do not invent field metrics.

## How to measure (ask before installing tools)
- Lab: `npx lighthouse <url> --only-categories=performance,accessibility,seo,best-practices --form-factor=mobile --output=json --output-path=audit/lh-<slug>.json` on representative templates (home, a category, a tool or article, a blog post).
- PageSpeed Insights (live URL) for field data plus lab data.
- `render-compare.mjs` gives console errors, failed requests and mobile overflow.

## LCP
- [ ] The LCP element (usually the hero image or H1 text) is in the server HTML, not injected by JS.
- [ ] The LCP image is **not** `loading="lazy"`, uses `fetchpriority="high"` where appropriate, is correctly sized, and uses a modern format (AVIF/WebP) with `srcset`/`sizes`. → `images.csv loading, fetchpriority, bytes, format`
- [ ] Fast server response (TTFB). Static or CDN cached where possible. → `pages.csv response_ms` (local only. Re-check live.)
- [ ] No render-blocking CSS or JS in `<head>`. Critical CSS is small. Fonts use `font-display: swap`/`optional`, with preload only for critical fonts.
- [ ] Few or no redirects before the document loads.

## INP
- [ ] Little main-thread work: avoid large hydration bundles (prefer islands or partial hydration), split code, defer non-critical JS.
- [ ] Third-party scripts (analytics, ads, chat, embeds) load async or deferred, and are audited for cost.
- [ ] Event handlers do not block. Heavy work goes to web workers or is chunked. Tool inputs debounce expensive calculations.

## CLS
- [ ] Images, videos, iframes and ad slots have explicit `width`/`height` or `aspect-ratio`. → `img_no_dims`
- [ ] Space is reserved for ads, embeds, cookie banners and late-loading UI. No content inserted above existing content.
- [ ] Web fonts do not cause big reflows (size-adjusted fallbacks).

## Payload & caching
- [ ] HTML, CSS and JS are compressed (br/gzip). Static assets have long cache lifetimes with hashed filenames.
- [ ] Image weight: flag images over ~200 KB, and any image much larger than its displayed size (best practice, not a Google rule). → `images.csv bytes`
- [ ] Unused JS and CSS are kept small. No duplicate libraries.
- [ ] A service worker or PWA must not serve stale HTML to crawlers or break status codes.

## Mobile layout
- [ ] Viewport meta present: `width=device-width, initial-scale=1`. → `viewport`
- [ ] No horizontal overflow at 390 px width. → `render.csv mobile_overflow_px`
- [ ] Tap targets are reasonably sized and spaced. → `small_tap_targets` (heuristic. WCAG 2.2 target size minimum is 24×24 CSS px, with exceptions.)
- [ ] Readable font sizes. Content parity with desktop.
- [ ] No intrusive interstitials covering main content on mobile.

## Sources
- Core Web Vitals & Search: https://developers.google.com/search/docs/appearance/core-web-vitals
- Page experience: https://developers.google.com/search/docs/appearance/page-experience
- Web Vitals definitions & thresholds: https://web.dev/articles/vitals
- LCP optimisation: https://web.dev/articles/optimize-lcp
- INP optimisation: https://web.dev/articles/optimize-inp
- CLS optimisation: https://web.dev/articles/optimize-cls
- PageSpeed Insights: https://pagespeed.web.dev/
- Google Images best practices: https://developers.google.com/search/docs/appearance/google-images
