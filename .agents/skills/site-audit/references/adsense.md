# AdSense readiness checklist

AdSense approval is Google's discretion. Never guarantee it. Base every finding on the **current**
AdSense Program Policies, Google Publisher Policies and Publisher Restrictions. Fetch them at audit
time; help-centre URLs and wording change.

## What "Low value content" means in practice
The site-review rejection reason "Low value content" points to the Publisher Policies' requirement
for valuable inventory and publisher content. Common documented causes:
- Not enough original, useful content, or content that adds little value (thin, templated, auto-generated, scraped or copied)
- Pages that are mainly navigation, tools without explanatory content, or "under construction"
- Content duplicated from other sources, or mass-produced pages with little unique value
Map each cause to specific pages from the content-quality review (`pages.csv` verdict `weak`/`fail`).

## Eligibility & site setup
- [ ] **[Req]** The applicant owns or controls the site and can edit its HTML. The publisher meets the age and account requirements (ask the user. You cannot verify this).
- [ ] **[Req]** The site is accessible to Google's crawler: no login wall, no password, not blocked in robots.txt for `Mediapartners-Google` (the AdSense crawler). → `site.json.robotsTxt.homeBlockedFor["mediapartners-google"]`
- [ ] **[Req]** The site URL submitted is the live domain, resolves over HTTPS, and the AdSense code or verification snippet (or ads.txt method) is present if required by the current flow.
- [ ] **[Rec]** `ads.txt` at the root domain with the correct line `google.com, pub-XXXXXXXXXXXXXXXX, DIRECT, f08c47fec0942fa0`. Missing or incorrect ads.txt triggers an "Earnings at risk" warning after approval. → `site.json.files["ads.txt"]`
  - Check the publisher ID matches the account (ask the user; do not guess). No malformed lines. One file per root domain (subdomains are covered by the root unless the `subdomain=` setup is used).

## Content & experience (Publisher Policies)
- [ ] **[Req]** Pages that will carry ads have **publisher content**. No ads on pages without content, or with content that is unoriginal or low value, thank-you/error/login/exit pages, or pages used mainly for navigation or alerts.
- [ ] **[Req]** No under-construction, placeholder or empty pages on the site. → `placeholder_flags`
- [ ] **[Req]** Content complies with restrictions (no dangerous, derogatory, sexually explicit, copyright-infringing, misleading or deceptive content, etc.). Review each page category.
- [ ] **[Req]** No deceptive behaviour: no ads disguised as content or navigation, no inducing clicks ("click the ads"), no misleading headlines, no impersonation.
- [ ] **[Req]** Copyrighted material is used with rights. No scraped or republished articles, images or embeds presented as the site's own.
- [ ] **[Rec / BP]** Clear navigation, working links, a consistent menu, a useful 404 page.
- [ ] **[BP]** Trust pages exist and are accurate: About, Contact, Privacy Policy, Terms.
- [ ] **[Req]** The Privacy Policy discloses the use of cookies and Google's ad technology (third-party vendors, personalised ads and how to opt out), and is consistent with consent requirements where applicable (EEA/UK/Switzerland need a Google-certified CMP for personalised ads). Verify the current requirement text.

## Ad / affiliate balance
- [ ] **[Req]** Ads do not push the main content off the first screen or exceed the content. No pop-ups or interstitials that violate Better Ads Standards.
- [ ] **[BP]** Affiliate links are disclosed and marked `rel="sponsored"`. Affiliate-heavy pages add original value (Google spam policy: thin affiliate content). → `ad_signals`, `links.csv rel`
- [ ] **[Req]** Do not place ads in a way that leads to accidental clicks (next to buttons, download links, tool controls).

## Readiness rubric (used in report.md)
| Verdict | Conditions |
|---|---|
| **Not ready** | Any Critical issue. Placeholder or under-construction pages. Core trust pages missing. A significant share of indexable pages `weak`/`fail`. Likely policy violation. Site not crawlable by Mediapartners-Google. |
| **Risky** | No Critical issues, but templated or near-duplicate clusters, many tool pages without explanatory content, unclear ownership, heavy ads or affiliates, or open High issues. |
| **Ready** | No Critical or High content or policy issues. All indexable pages `ok`/`strong`. Trust pages complete and accurate. Navigation clean. Still "approval is Google's decision". |

## After a rejection
- [ ] Map the stated reason to the evidence and pages. Fix the root cause across the site, not only sample pages.
- [ ] Reapply only after the fixes are live, crawled and indexed. Do not promise a timeline.

## Sources (verify at audit time)
- AdSense Program policies: https://support.google.com/adsense/answer/48182
- Google Publisher Policies: search "Google Publisher Policies" on support.google.com/publisherpolicies
- Google Publisher Restrictions: search "Google Publisher Restrictions" on support.google.com/publisherpolicies
- AdSense eligibility requirements: https://support.google.com/adsense/answer/9724
- Site review / "Low value content" & "Site down or unavailable": search "AdSense site approval low value content" on support.google.com/adsense
- Ads.txt guide: search "AdSense ads.txt guide" on support.google.com/adsense
- Required content (privacy disclosures): search "AdSense required content privacy policy" on support.google.com/adsense
- Better Ads Standards: https://www.betterads.org/standards/
- Spam policies (thin affiliate, scraped content): https://developers.google.com/search/docs/essentials/spam-policies
