# Content quality & low-value content checklist

Google's position: rank content made **for people**, regardless of how it was produced. There is
**no minimum word count**. Length is never the problem itself. Lack of original value is. Use
`words_main`, `unique_ratio` and `dup_score` only as *signals* that tell you which pages to read
first. Every verdict must come from reading the page.

## Per-page scoring (0–3 each, total /12)
Base these on Google's "helpful, reliable, people-first content" self-assessment questions.

| Dimension | Ask |
|---|---|
| **Originality** | Does it give original information, reporting, research, data, analysis or examples, beyond rewording other sources or the site's own template? |
| **Depth** | Does it cover the topic substantially and completely for its intent: method, edge cases, limits, interpretation? |
| **Usefulness** | Would a visitor leave satisfied without needing to search again? Is the main content easy to find and use? |
| **Experience** | Is there evidence of first-hand use, testing or expertise (real examples, screenshots, measured results, the author's background)? Never fabricate it. If none exists, score it low and recommend adding *real* experience. |

Verdict mapping (a guide, adjust with reasoning): 0–4 `fail`, 5–6 `weak`, 7–9 `ok`, 10–12 `strong`.
Any page with placeholder content, or that duplicates another page, is `fail` regardless of the sum.

## Red flags to detect (each needs evidence)
- [ ] **Thin:** little or no main content beyond navigation, boilerplate, a widget or ads.
- [ ] **Duplicated:** same or near-same text as another internal page (`dup_of`) or an external source. Spot-check by searching distinctive sentences.
- [ ] **Templated / mass-generated:** identical skeleton with swapped keyword or entity, generic intros, same FAQ on many pages. This is a possible **scaled content abuse** risk (spam policy) when the pages are made mainly to rank and add little value.
- [ ] **Scraped or spun:** copied or lightly rewritten from other sites, including feeds or embeds with no added value.
- [ ] **AI or auto-generated with no added value:** generic statements, no specifics, factual errors, hallucinated sources. (AI use itself is not against policy. Low value is.)
- [ ] **Placeholder / under construction / coming soon / lorem ipsum / TODO.** → `placeholder_flags`
- [ ] **Empty or near-empty listing pages:** categories, tags, archives, search results, pagination with 0–1 items. Internal search results pages should normally be noindexed.
- [ ] **Doorway-like:** many near-identical pages for cities, keywords or variants that funnel to the same place.
- [ ] **Stale or inaccurate:** outdated facts, broken examples, wrong formulas, expired offers.
- [ ] **Site reputation abuse / unrelated third-party content** hosted to exploit the site's signals.
- [ ] **Misleading:** titles or headings that promise what the page does not deliver. Fake "updated" dates.

## Tool / app / calculator pages (beyond the widget)
A tool page needs page content that helps people, not only an interactive element. Check each one for:
- [ ] What the tool does and who it is for, in the first paragraph (also serves AEO)
- [ ] How to use it (steps), with inputs and outputs explained, units and accepted formats
- [ ] How it works: formula, algorithm, standard or data source, with assumptions and limitations
- [ ] Worked example(s) with real numbers, and interpretation of results ("what does this mean / what next")
- [ ] Accuracy and privacy notes where relevant (for example "runs in your browser, files are not uploaded"). These must be true; verify in code.
- [ ] Specific, non-generic FAQs from real user questions, visible on the page
- [ ] Links to related tools and guides. The tool works without errors (test it), and the main content is not JS-only.
- [ ] Not a near-clone of sibling tool pages with only the name swapped

## Site-level trust pages
- [ ] **About:** who runs the site (a real person or organisation), purpose, expertise, contact path. No invented team members or credentials.
- [ ] **Contact:** a working method (form that submits, or an email address). Test the form if possible.
- [ ] **Privacy Policy:** matches actual data practices, and discloses cookies, analytics and ads (including Google's use of cookies when AdSense runs) plus any consent mechanism required in the user's regions. Verify against the scripts actually loaded.
- [ ] **Terms of Service** (best practice), **editorial / methodology** page for YMYL topics (finance, health, legal).
- [ ] **Navigation:** clear menu, working links, every important section reachable, a useful 404 page.
- [ ] **Author and date information** where users expect it (articles, guides): bylines linking to real author pages, visible published and updated dates that are accurate.
- [ ] **YMYL** (health, finance, safety): stricter accuracy, sources and qualifications. Add disclaimers where appropriate, but they do not replace accuracy.

## Recommendation per weak page (choose one, give the reason)
| Action | When |
|---|---|
| **Improve** | The page has a real purpose or demand and can gain original depth (method, examples, data, experience) |
| **Merge** | Several pages serve the same intent. Combine into the strongest URL and 301 the rest. |
| **Noindex** | Useful to users but not as a search landing page (internal search, filters, thin utility, account pages) |
| **Delete (404/410)** | No user value, no demand, placeholder, or obsolete with no good merge target |

## Rules
- Never recommend filler text to reach a length, fake reviews, fake authors, invented experience, or hidden text.
- Recommend specific additions (for example "add a worked example for a 30-year mortgage at 6.5%"), not "add more content".

## Sources
- Creating helpful, reliable, people-first content: https://developers.google.com/search/docs/fundamentals/creating-helpful-content
- Spam policies (scaled content abuse, scraping, doorways, site reputation abuse, thin affiliate): https://developers.google.com/search/docs/essentials/spam-policies
- Using generative AI content: https://developers.google.com/search/docs/fundamentals/using-gen-ai-content
- Ranking systems guide: https://developers.google.com/search/docs/appearance/ranking-systems-guide
- Publication dates: https://developers.google.com/search/docs/appearance/publication-dates
- Search Quality Rater Guidelines (context only; not ranking factors): https://guidelines.raterhub.com/searchqualityevaluatorguidelines.pdf
