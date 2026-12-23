# GEO / AEO checklist (AI search, answer engines, AI Overviews)

Be honest about what is known. Google states there are **no extra requirements** to appear in AI
Overviews or AI Mode beyond normal Search eligibility (indexed, eligible for a snippet) and its
general SEO guidance. Other engines (ChatGPT search, Perplexity, Copilot, Claude) publish limited
guidance. Label everything not in official docs as **[BP]** or **[Opinion]**. Never promise
inclusion or citation in AI answers.

## Access & eligibility
- [ ] **[Req – Google]** The page is indexable and snippet-eligible: no `nosnippet`, no restrictive `max-snippet`, and not blocked by robots.txt. (`nosnippet` and `max-snippet` also restrict use in AI features.)
- [ ] **[Rec]** Main content is in server HTML. Many AI crawlers do not run JavaScript. → `render.csv js_dependent`
- [ ] Crawler policy is **deliberate**, documented in robots.txt, and reported to the user as a business decision, not a defect. → `site.json.robotsTxt.homeBlockedFor`
  - `Googlebot`: Search and AI Overviews (blocking it removes you from Search)
  - `Google-Extended`: a control token for Gemini model training and grounding. It does **not** affect Google Search ranking or inclusion.
  - `OAI-SearchBot` (ChatGPT search), `GPTBot` (OpenAI training), `ChatGPT-User` (user-triggered fetches)
  - `PerplexityBot`, `ClaudeBot` / `Claude-SearchBot` / `Claude-User`, `Bingbot` (also powers Copilot), `CCBot` (Common Crawl)
  - Verify current user-agent names in each vendor's docs before advising.
- [ ] CDN or WAF bot protection (for example Cloudflare "Block AI bots") matches the robots.txt intent. Ask the user. It cannot be seen from the code alone.

## Answerability (extractable, quotable content)
- [ ] **[BP]** A direct answer at the top: the first paragraph after the H1 states in one self-contained sentence what the page or tool is and does, and the key fact or result.
- [ ] **[BP]** Question-shaped H2/H3s where natural, each followed immediately by a concise answer, then the detail.
- [ ] **[BP]** Citable units: tables with clear headers, step lists, definitions, formulas, specs, comparisons, concrete numbers with units.
- [ ] **[Rec]** Clear entities: the page names the things it is about unambiguously (product, standard, formula, organisation). Consistent naming across the site.
- [ ] **[BP]** Facts are sourced. Outbound links go to primary or authoritative sources (standards bodies, official docs, datasets).
- [ ] **[Rec]** Who and when: visible author or responsible organisation, and accurate published and updated dates where users expect them. Never fabricated.
- [ ] **[Req – SD policies]** Structured data (Organization, WebSite, Article, WebApplication, Breadcrumb …) matches visible content. It helps machines understand entities. It is not a guaranteed AI-visibility lever.

## Entity & brand signals
- [ ] **[Rec]** Organization markup with `name`, `url`, `logo` and `sameAs` (real profiles only) on the homepage or About page.
- [ ] **[BP]** A consistent site name, logo and description across the site, social profiles and directories.
- [ ] **[BP]** The About page explains who is behind the site and why it is credible.

## llms.txt (optional)
- [ ] Treat `/llms.txt` as an **optional, unofficial proposal**. Google does not use it for Search or AI Overviews. Never rate a site down for lacking it.
- [ ] If present: it returns 200 `text/plain`, is accurate, lists only live canonical URLs, and does not contradict robots.txt. → `site.json.files["llms.txt"]`
- [ ] If the workspace has its own GEO conventions (for example `.agents/rules/geo-agent.md`), report compliance with them separately as "project convention", not as a Google requirement.

## What not to do
- No content written for bots and hidden from users (cloaking), no prompt-injection text aimed at AI crawlers, no fake statistics or invented citations, no FAQ markup for questions that are not visible.

## Sources
- AI features and your website (Google): https://developers.google.com/search/docs/appearance/ai-features
- Google crawlers & user-agent tokens (incl. Google-Extended): https://developers.google.com/search/docs/crawling-indexing/overview-google-crawlers
- Robots meta (nosnippet, max-snippet): https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag
- Helpful content: https://developers.google.com/search/docs/fundamentals/creating-helpful-content
- OpenAI crawlers: https://platform.openai.com/docs/bots
- Anthropic crawlers: search "Anthropic ClaudeBot robots.txt" on support.anthropic.com
- Perplexity crawlers: https://docs.perplexity.ai/guides/bots
- Bing Webmaster Guidelines: https://www.bing.com/webmasters/help/webmaster-guidelines-30fba23a
- llms.txt proposal (unofficial): https://llmstxt.org/
