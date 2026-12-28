/**
 * Single source of truth for per-URL lastmod dates, noindex exclusions,
 * and verified indexable tool counts across astro.config.mjs, BaseLayout.astro,
 * and scripts/generate-llms.mjs.
 *
 * Rules:
 *   - Only indexable URLs belong in LASTMOD_MAP (noindexed pages are pruned).
 *   - Pages modified in Phase 4 (2026-12-29) carry '2026-12-29'.
 *   - INDEXABLE_TOOL_COUNT = 77 (75 indexable entries in src/data/tools.ts
 *     including speed.solverspro.com and /radar/, plus /free-ai-solver/ and /weather/).
 */

export const INDEXABLE_TOOL_COUNT = 77;

export const LASTMOD_MAP = {
  // ── Static / Informational ──────────────────────────────────────────────
  'https://solverspro.com/':                              '2026-12-29',
  'https://solverspro.com/all-tools/':                   '2026-12-29',
  'https://solverspro.com/about/':                       '2026-12-29',
  'https://solverspro.com/docs/':                        '2026-12-29',
  'https://solverspro.com/faq/':                         '2026-12-29',
  'https://solverspro.com/privacy/':                     '2026-12-09',
  'https://solverspro.com/terms/':                       '2026-12-29',
  'https://solverspro.com/contact/':                     '2026-12-09',
  'https://solverspro.com/free-ai-solver/':              '2026-12-29',

  // ── Category Hubs ───────────────────────────────────────────────────────
  'https://solverspro.com/developer/':                   '2026-12-29',
  'https://solverspro.com/pdf/':                         '2026-12-29',
  'https://solverspro.com/math/':                        '2026-12-29',
  'https://solverspro.com/text/':                        '2026-12-29',
  'https://solverspro.com/finance/':                     '2026-12-29',
  'https://solverspro.com/trades/':                      '2026-12-29',
  'https://solverspro.com/network/':                     '2026-12-29',
  'https://solverspro.com/health/':                      '2026-12-29',
  'https://solverspro.com/security/':                    '2026-12-29',
  'https://solverspro.com/weather/':                     '2026-12-29',
  'https://solverspro.com/radar/':                       '2026-12-29',
  'https://solverspro.com/blog/':                        '2026-12-29',

  // ── Developer Tools (25 indexable) ──────────────────────────────────────
  'https://solverspro.com/developer/json-tools/':        '2026-12-04',
  'https://solverspro.com/developer/json-csv/':          '2026-12-04',
  'https://solverspro.com/developer/json-yaml/':         '2026-12-04',
  'https://solverspro.com/developer/json-to-typescript/':'2026-12-04',
  'https://solverspro.com/developer/json-to-java/':      '2026-12-29',
  'https://solverspro.com/developer/json-to-python/':    '2026-12-04',
  'https://solverspro.com/developer/json-to-csharp/':    '2026-12-29',
  'https://solverspro.com/developer/json-to-go/':        '2026-12-29',
  'https://solverspro.com/developer/json-diff/':         '2026-12-04',
  'https://solverspro.com/developer/xml-tools/':         '2026-12-04',
  'https://solverspro.com/developer/base64-converter/':  '2026-12-04',
  'https://solverspro.com/developer/code-minifier/':     '2026-12-04',
  'https://solverspro.com/developer/color-converter/':   '2026-12-04',
  'https://solverspro.com/developer/css-beautifier/':    '2026-12-04',
  'https://solverspro.com/developer/hash-generator/':    '2026-12-04',
  'https://solverspro.com/developer/html-beautifier/':   '2026-12-04',
  'https://solverspro.com/developer/js-beautifier/':     '2026-12-04',
  'https://solverspro.com/developer/jwt-decoder/':       '2026-12-04',
  'https://solverspro.com/developer/markdown-to-html/':  '2026-12-04',
  'https://solverspro.com/developer/number-base/':       '2026-12-04',
  'https://solverspro.com/developer/regex-tester/':      '2026-12-04',
  'https://solverspro.com/developer/slug-generator/':    '2026-12-04',
  'https://solverspro.com/developer/text-diff/':         '2026-12-26',
  'https://solverspro.com/developer/timestamp-converter/':'2026-12-04',
  'https://solverspro.com/developer/uuid-generator/':    '2026-12-04',

  // ── PDF Tools (11 indexable) ────────────────────────────────────────────
  'https://solverspro.com/pdf/pdf-merger/':              '2026-12-04',
  'https://solverspro.com/pdf/pdf-split-range/':         '2026-12-26',
  'https://solverspro.com/pdf/pdf-split-pages/':         '2026-12-29',
  'https://solverspro.com/pdf/pdf-compose/':             '2026-12-26',
  'https://solverspro.com/pdf/pdf-protect/':             '2026-12-04',
  'https://solverspro.com/pdf/pdf-remove-password/':     '2026-12-04',
  'https://solverspro.com/pdf/pdf-flatten/':             '2026-12-26',
  'https://solverspro.com/pdf/pdf-to-text/':             '2026-12-04',
  'https://solverspro.com/pdf/pdf-to-images/':           '2026-12-04',
  'https://solverspro.com/pdf/pdf-to-html/':             '2026-12-04',
  'https://solverspro.com/pdf/images-to-pdf/':           '2026-12-04',

  // ── Math Tools (9 indexable) ────────────────────────────────────────────
  'https://solverspro.com/math/random-number-generator/':'2026-12-04',
  'https://solverspro.com/math/scientific-calculator/':  '2026-12-04',
  'https://solverspro.com/math/quadratic-solver/':       '2026-12-26',
  'https://solverspro.com/math/matrix-calculator/':      '2026-12-26',
  'https://solverspro.com/math/percentage-calculator/':  '2026-12-04',
  'https://solverspro.com/math/age-calculator/':         '2026-12-04',
  'https://solverspro.com/math/unit-converter/':         '2026-12-04',
  'https://solverspro.com/math/geometry-calculator/':    '2026-12-04',
  'https://solverspro.com/math/statistics-calculator/':  '2026-12-04',

  // ── Text Tools (6 indexable) ────────────────────────────────────────────
  'https://solverspro.com/text/number-to-words/':        '2026-12-29',
  'https://solverspro.com/text/word-counter/':           '2026-12-04',
  'https://solverspro.com/text/morse-code/':             '2026-12-29',
  'https://solverspro.com/text/url-encoder/':            '2026-12-04',
  'https://solverspro.com/text/case-converter/':         '2026-12-04',
  'https://solverspro.com/text/lorem-ipsum/':            '2026-12-29',

  // ── Finance Tools (7 indexable) ─────────────────────────────────────────
  'https://solverspro.com/finance/currency-converter/':  '2026-12-04',
  'https://solverspro.com/finance/tip-calculator/':       '2026-12-04',
  'https://solverspro.com/finance/compound-interest/':   '2026-12-04',
  'https://solverspro.com/finance/cash-on-cash-return/': '2026-12-29',
  'https://solverspro.com/finance/simple-interest/':     '2026-12-26',
  'https://solverspro.com/finance/mortgage-calculator/': '2026-12-26',
  'https://solverspro.com/finance/roi-calculator/':      '2026-12-04',

  // ── Trades Tools (5 indexable) ──────────────────────────────────────────
  'https://solverspro.com/trades/concrete-slab/':        '2026-12-04',
  'https://solverspro.com/trades/wire-size/':            '2026-12-04',
  'https://solverspro.com/trades/solar-panel/':          '2026-12-04',
  'https://solverspro.com/trades/board-feet/':           '2026-12-04',
  'https://solverspro.com/trades/paint-calculator/':     '2026-12-26',

  // ── Network Tools (5 on-domain + /radar/ above) ─────────────────────────
  'https://solverspro.com/network/ip-subnet-calculator/':'2026-12-04',
  'https://solverspro.com/network/my-ip/':               '2026-12-04',
  'https://solverspro.com/network/ip-lookup/':           '2026-12-04',
  'https://solverspro.com/network/bufferbloat-test/':    '2026-12-04',
  'https://solverspro.com/network/jitter-test/':         '2026-12-26',

  // ── Health Tools (3 indexable) ──────────────────────────────────────────
  'https://solverspro.com/health/tdee-calculator/':      '2026-12-26',
  'https://solverspro.com/health/bmi-calculator-adult/': '2026-12-04',
  'https://solverspro.com/health/bmi-calculator-child/': '2026-12-04',

  // ── QR Tools (1 indexable) ──────────────────────────────────────────────
  'https://solverspro.com/qr/qr-generator/':             '2026-12-26',

  // ── Security Tools (1 indexable) ────────────────────────────────────────
  'https://solverspro.com/security/password-generator/': '2026-12-04',

  // ── Blog Posts (15 indexable) ───────────────────────────────────────────
  'https://solverspro.com/blog/how-to-calculate-roi-and-cash-on-cash-return/':                '2026-12-29',
  'https://solverspro.com/blog/essential-network-tools-ip-subnet-calculator/':                '2026-12-29',
  'https://solverspro.com/blog/10-developer-tools-every-frontend-engineer-should-bookmark/': '2026-12-29',
  'https://solverspro.com/blog/how-to-merge-split-and-protect-pdfs-online/':                  '2026-12-29',
  'https://solverspro.com/blog/how-to-convert-json-to-python-java-go-csharp/':                '2026-12-29',
  'https://solverspro.com/blog/bmi-vs-tdee-understanding-your-health-metrics/':               '2026-12-29',
  'https://solverspro.com/blog/mortgage-vs-simple-vs-compound-interest-calculators/':         '2026-12-29',
  'https://solverspro.com/blog/how-to-convert-currency-accurately/':                           '2026-12-29',
  'https://solverspro.com/blog/how-to-calculate-board-feet-for-lumber-projects/':             '2026-12-29',
  'https://solverspro.com/blog/concrete-slab-calculator-how-much-concrete-do-you-need/':     '2026-12-29',
  'https://solverspro.com/blog/introducing-solverspro-network-radar/':                        '2026-12-29',
  'https://solverspro.com/blog/best-financial-calculator-vendors-for-smbs/':                  '2026-12-29',
  'https://solverspro.com/blog/live-weather-radar-jitter-and-bufferbloat-tools/':             '2026-12-29',
  'https://solverspro.com/blog/top-5-free-online-pdf-tools/':                                 '2026-12-29',
  'https://solverspro.com/blog/developer-and-math-solver-tools-guide/':                       '2026-12-29',
};

// Pages carrying robots="noindex, follow" must be excluded from XML sitemaps
export const NOINDEX_PATHS = new Set([
  '/dashboard/',
  '/404/',
  // Self-promotional / release-note blog posts excluded from search indexation
  '/blog/how-solverspro-is-optimized-for-ai-search-geo/',
  '/blog/80-free-online-tools-in-one-place/',
  '/blog/solverspro-update-speed-test-and-pdf-tools/',
  // Micro-variant utility clones kept accessible to users via navigation, excluded from search index
  '/developer/csv-escape/',
  '/developer/html-escape/',
  '/developer/json-escape/',
  '/developer/sql-escape/',
  '/developer/xml-escape/',
  '/developer/xml-csv/',
  '/developer/xml-yaml/',
  '/developer/xml-diff/',
  '/pdf/pdf-preflight/',
]);

/**
 * Look up the per-page lastmod date from LASTMOD_MAP.
 * @param {string} urlOrPath - Full URL or pathname
 * @param {string} [fallback] - Optional fallback date if URL is not in LASTMOD_MAP
 * @returns {string | undefined}
 */
export function getLastMod(urlOrPath, fallback) {
  if (!urlOrPath) return fallback;
  const full = urlOrPath.startsWith('http')
    ? urlOrPath
    : `https://solverspro.com${urlOrPath.startsWith('/') ? '' : '/'}${urlOrPath}`;
  const withSlash = full.endsWith('/') ? full : `${full}/`;
  return LASTMOD_MAP[full] ?? LASTMOD_MAP[withSlash] ?? fallback;
}
