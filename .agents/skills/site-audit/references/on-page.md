# On-page SEO checklist

Google publishes **no** character limits for titles or descriptions, and no keyword-density targets.
Length notes below are about display truncation (best practice), not rules.

## Title (`<title>`)
- [ ] **[Rec]** Every page has exactly one `<title>`. → `title_count`
- [ ] **[Rec]** Unique across the site. → `title_dup` > 0 means duplicates
- [ ] **[Rec]** Descriptive and concise. Names the page's specific topic or task first, and the brand at most once. No boilerplate repeated across pages, no keyword lists.
- [ ] **[BP]** Usually roughly 50–60 characters before truncation in results. This is a display note, never a defect on its own.
- [ ] Note: Google may rewrite title links when the title is vague, stuffed, stale, or does not match the H1 or main heading. Mismatches between title and H1 are worth flagging.

## Meta description
- [ ] **[Rec]** Present, unique, and summarises *this* page specifically. → `desc_count`, `desc_dup`
- [ ] **[Rec]** Not a list of keywords. It can include concrete facts (price free, inputs, output, limits).
- [ ] **[BP]** Roughly 120–160 characters often displays fully. Google may show other page text as the snippet anyway.
- [ ] Not a ranking factor. Its value is the snippet and click-through. Do not overstate it.

## URL
- [ ] **[Rec]** Readable, descriptive words, hyphens between words, lowercase, stable. No session IDs.
- [ ] **[BP]** Folder structure reflects the site hierarchy. Same trailing-slash style everywhere.
- [ ] Do not recommend changing existing ranking URLs unless the gain clearly outweighs the redirect cost.

## Headings
- [ ] **[BP]** One visible H1 describing the page's main topic. → `h1_count`, `h1_dup`
- [ ] **[BP]** Logical order with no skipped levels for structure (this also matters for accessibility). → `heading_skips`, `heading_outline`
- [ ] **[Rec]** Headings describe the sections that follow. Not used only for styling, and no hidden headings.

## Search intent & cannibalisation
- [ ] For each indexable page, write its primary intent in one line (informational / tool-task / commercial / navigational).
- [ ] The content type matches the intent. For example, a "calculator" query expects a working tool *plus* an explanation of the method.
- [ ] **Cannibalisation:** group pages by primary topic (title, H1, main query). Flag groups where two or more pages target the same intent with similar content. Recommend one of: merge + 301, differentiate the intent, or canonical/noindex the weaker page. List the conflicts. Never change other pages without approval.
- [ ] Check subdomains and sibling routes for the same keyword target.

## Content structure
- [ ] **[Rec]** Main content is easy to find above the fold, not pushed down by ads or interstitials.
- [ ] **[Rec]** Descriptive internal link anchor text (not "click here"). Related pages are linked contextually. → `links.csv anchor`
- [ ] **[BP]** Breadcrumbs on deep pages (visible, plus BreadcrumbList if used).
- [ ] **[Req]** No hidden text or links, keyword stuffing, or doorway pages (spam policies).

## Structured data (on-page match)
- [ ] **[Req – SD policies]** Markup describes content that is **visible** on the page, and is accurate and current. Never mark up FAQs, reviews, ratings, prices or authors that users cannot see.
- [ ] **[Req]** JSON-LD parses. → `jsonld_errors`
- [ ] **[Rec]** Use types Google supports for the intended feature, with required properties. Validate key templates with the Rich Results Test (needs a public URL or pasted code).
- [ ] Note the current eligibility limits and check them at audit time. FAQ rich results are shown only for well-known, authoritative government and health sites. HowTo rich results were deprecated. Google has retired several other features since 2025. Markup can stay valid, but do not promise rich results.
- [ ] Organization/WebSite markup on the homepage. `WebApplication`/`SoftwareApplication` for tools only if the visible content supports the claimed properties (for example no `aggregateRating` without real visible ratings).

## Open Graph / social (not Google ranking)
- [ ] **[BP]** `og:title`, `og:description`, `og:image` (absolute URL, loads with 200), `og:url` = canonical, `og:type`, `twitter:card`. → `og_*`, `twitter_card`

## Sources
- SEO Starter Guide: https://developers.google.com/search/docs/fundamentals/seo-starter-guide
- Title links: https://developers.google.com/search/docs/appearance/title-link
- Snippets & meta description: https://developers.google.com/search/docs/appearance/snippet
- URL structure: https://developers.google.com/search/docs/crawling-indexing/url-structure
- Links & anchor text: https://developers.google.com/search/docs/crawling-indexing/links-crawlable
- Spam policies: https://developers.google.com/search/docs/essentials/spam-policies
- Structured data general guidelines: https://developers.google.com/search/docs/appearance/structured-data/sd-policies
- Search gallery (supported types): https://developers.google.com/search/docs/appearance/structured-data/search-gallery
- Rich Results Test: https://search.google.com/test/rich-results
