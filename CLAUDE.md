# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

Personal learning repository (`20210322_1`). `test.txt` is a placeholder README written in Korean. The owner writes in Korean (file contents, commit messages), so match the user's language in replies.

The main project is **맑은차**, a static demo landing page for a used-car history-report service, built in the style of a used-car "매물 리포트" site. It is a **learning demo with an invented brand**: all vehicles, reviews, and figures are fake sample data and are labelled as such on the page. Do not add the real reference site's name, company details, statistics, or real-looking testimonials.

## Running and checking

No build step, package manager, linter, or test suite. Vanilla HTML/CSS/JS.

```bash
python3 -m http.server 8000   # then open http://localhost:8000/ (opening index.html via file:// also works)
```

There are no automated tests; verify UI changes in a browser (Playwright/Chromium is available in the cloud environment).

## Structure

- `index.html` — the entire page (header, hero, report tabs, AI recommendation, inspection comparison, reviews, FAQ, footer). Section ids (`#report`, `#ai`, `#inspection`, `#reviews`, `#faq`) are the nav anchor targets.
- `assets/styles.css` — all styling; design tokens are CSS custom properties in `:root`. Single breakpoints at 900px and 520px.
- `assets/script.js` — one IIFE wiring up: mobile menu, the hero plate form (validates Korean plate format; **demo only, sends nothing**), the ARIA tab widget in `#report`, and the `#ai` section, which filters the in-file `CARS` sample array and re-renders `#carList` with DOM APIs (no `innerHTML` for data).
- Fonts: Pretendard loaded from the jsDelivr CDN with system Korean fallbacks. Note the cloud sandbox blocks that host, so screenshots taken there show fallback fonts.
