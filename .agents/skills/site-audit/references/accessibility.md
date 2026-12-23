# Accessibility checklist (WCAG 2.2 AA baseline)

Accessibility is not a direct Google ranking requirement. Label findings **[WCAG]** (with the success
criterion) or **[BP]**. Several items overlap with SEO (alt text, headings, link text, lang).
Automated tools catch only part of the issues. Combine them with manual checks.

## How to check
- Lighthouse accessibility category, or axe (`npx @axe-core/cli <url>`). Ask before installing.
- Manual: keyboard-only pass (Tab/Shift+Tab/Enter/Space/Esc), 200% zoom, 390 px width, screen-reader spot check of the main templates.

## Text alternatives & media
- [ ] **[WCAG 1.1.1]** Meaningful images have alt text describing their purpose. Decorative images use `alt=""` (or CSS backgrounds). Alt text is not stuffed with keywords and is not the filename. → `images.csv alt_state, alt`
- [ ] **[WCAG 1.1.1]** Icon-only buttons and links have an accessible name (`aria-label` or visually hidden text). SVG icons are `aria-hidden="true"` when decorative.
- [ ] **[WCAG 1.2.x]** Video has captions. Audio has transcripts.

## Structure & semantics
- [ ] **[WCAG 1.3.1]** Landmarks used: `header`, `nav`, `main` (exactly one), `footer`. One H1, no skipped heading levels. Lists use list markup. Data tables use `<th>`/`scope`.
- [ ] **[WCAG 3.1.1]** `<html lang>` is set correctly. → `pages.csv lang`
- [ ] **[WCAG 2.4.2]** Each page has a descriptive, unique `<title>`.
- [ ] **[WCAG 2.4.4]** Link text makes sense in context. No bare "click here" or "read more" without context. → `links.csv anchor`
- [ ] **[WCAG 2.4.1]** A skip link to the main content (or equivalent landmarks).

## Forms & tools (critical for calculator/tool sites)
- [ ] **[WCAG 1.3.1 / 3.3.2 / 4.1.2]** Every input has a programmatic label (`<label for>` or `aria-labelledby`). Placeholders are not used as labels. Units are announced.
- [ ] **[WCAG 3.3.1 / 3.3.3]** Errors are identified in text, linked to the field, with a suggested fix.
- [ ] **[WCAG 4.1.3]** Results that update dynamically are announced (`aria-live="polite"` region, or a status role).
- [ ] Custom controls (sliders, tabs, toggles, dropdowns, file drop zones) are keyboard-operable with correct roles and states. Native elements are preferred.

## Keyboard & focus
- [ ] **[WCAG 2.1.1 / 2.1.2]** All functions work by keyboard. No keyboard traps (modals return focus and close with Esc).
- [ ] **[WCAG 2.4.7 / 2.4.11]** A visible focus indicator that is not hidden by sticky headers or banners.
- [ ] **[WCAG 2.4.3]** Logical focus order.

## Visual
- [ ] **[WCAG 1.4.3]** Text contrast ≥ 4.5:1 (≥ 3:1 for large text). **[WCAG 1.4.11]** UI components and focus indicators ≥ 3:1. Check both light and dark themes.
- [ ] **[WCAG 1.4.4 / 1.4.10]** Content works at 200% zoom and reflows at 320 CSS px without horizontal scrolling (except data tables, code and maps). → `render.csv mobile_overflow_px`
- [ ] **[WCAG 1.4.1]** Colour is not the only way information is shown.
- [ ] **[WCAG 2.5.8]** Target size is at least 24×24 CSS px or has enough spacing. → `small_tap_targets` (heuristic)
- [ ] **[WCAG 2.3.3 / BP]** `prefers-reduced-motion` is respected for non-essential animation.

## Sources
- WCAG 2.2: https://www.w3.org/TR/WCAG22/
- Understanding WCAG 2.2: https://www.w3.org/WAI/WCAG22/Understanding/
- WAI-ARIA Authoring Practices: https://www.w3.org/WAI/ARIA/apg/
- Lighthouse accessibility scoring: https://developer.chrome.com/docs/lighthouse/accessibility/scoring
