# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

Personal learning repository (`20210322_1`). `test.txt` is a placeholder README written in Korean. The owner writes in Korean (file contents, commit messages), so match the user's language in replies.

The main project is **맑은차**, a static Korean-language site that helps people check a used car before buying: a mileage-consistency checker, a saved pre-purchase checklist, and short explainers. It is a personal project, not a company: there is no backend, no vehicle-history lookup, and no inspection/sales service.

**Content rules (the owner wants a "real" site, not a fake one):**
- Do not add invented testimonials, statistics, listings, promotions, company details, or services the site does not actually provide. Anything illustrative must be visibly labelled "예시".
- The page was modelled on the structure of a real Korean used-car report service. Do not copy that service's name, copy, taglines, figures, or branding.
- The owner plans to publish publicly (e.g. GitHub Pages) only at the very end, when the site is finished. Do not enable Pages or change repo visibility before they say so. A private preview exists as a claude.ai artifact published from these same files.

## Running and checking

No build step, package manager, linter, or test suite. Vanilla HTML/CSS/JS.

```bash
python3 -m http.server 8000   # then open http://localhost:8000/ (opening index.html via file:// also works)
```

There are no automated tests; verify UI changes in a browser (Playwright/Chromium is available in the cloud environment).

## Structure

- `index.html` — the entire page. Section ids (`#report`, `#mileage`, `#inspection`, `#checklist`, `#faq`) are the nav anchor targets.
- `assets/styles.css` — all styling; design tokens are CSS custom properties in `:root`. Breakpoints at 900px and 520px.
- `assets/script.js` — one IIFE wiring up: mobile menu; the ARIA tab widget in `#report`; the mileage checker in `#mileage`; and the checklist in `#checklist`.
  - Mileage checker: rows are built with DOM APIs, `compute()` re-reads them on every input, sorts by date, and flags segments where mileage decreases ("역전") or the annualised pace exceeds `HIGH_PACE_KM_PER_YEAR` over spans of at least `MIN_SPAN_DAYS` ("빠름"). It also redraws the SVG chart and table. Everything runs client-side; nothing is sent anywhere.
  - Checklist: checkbox state is stored in `localStorage` under `malgeuncha-checklist-v1`, wrapped in try/catch because storage can be unavailable (e.g. the artifact sandbox). Checkbox `data-id`s are the stored keys, so keep existing ids stable when editing items.
- Fonts: Pretendard loaded from jsDelivr's `/npm/` path (the `/gh/` path is blocked by the artifact sandbox's CSP) with system Korean fallbacks. The cloud sandbox blocks that host, so screenshots taken there show fallback fonts.
- Artifact publishing: only `/npm/`-style jsDelivr, cdnjs, unpkg and Google Fonts hosts may be loaded, and remote images do not load.
