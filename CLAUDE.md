# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

Personal learning repository (`20210322_1`). `test.txt` is a placeholder README written in Korean. The owner writes in Korean (file contents, commit messages), so match the user's language in replies.

The main project is **맑은차**, a static Korean-language site that helps people check a used car before buying. It was benchmarked against the features of a real Korean used-car report service, re-implemented as client-side tools: a **plate-number report screen** (example data only until a real source is connected), a **report builder** (cross-checks a performance-inspection record against insurance repair history), a **candidate comparison table**, a mileage-consistency checker, a saved checklist, and links to the official lookup sites. It is a personal project, not a company: there is no backend, no real plate-number lookup, and no inspection/sales service.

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

- `index.html` — the entire page (single page on purpose: the claude.ai artifact preview cannot navigate between files). Section ids (`#builder`, `#compare`, `#report` = how-to-read guide, `#mileage`, `#inspection`, `#checklist`, `#lookup`, `#faq`) are the nav anchor targets.
- `assets/styles.css` — all styling; design tokens are CSS custom properties in `:root`. Breakpoints at 900px and 520px.
- `assets/report.js` — the report builder (`#builder`). `PANELS` lists inspection-record panels; `ZONES` maps panel ids to rectangles in the SVG top view. `analyse()` compares the inspection mark per panel with insurance repair rows and yields a status per panel: `ok`, `match`, `mismatch` (record says normal but a repair exists), `typediff`, `unins` (record shows work but no insurance repair). Examples are loaded via `EXAMPLES` and the report shows an "예시" banner until the user edits anything. Form inputs are not persisted.
- `assets/lookup.js` — the plate-number report screen (`#plate-report`, filled when the hero form `#plateForm` is submitted). It reuses `window.MalgeunEngine` (exposed at the end of `report.js`, so `report.js` must load first). **There is no real data source.** Without a backend, `fetchReport()` returns one of two `EXAMPLES` (`inspected`, and `private` = a car with no inspection record) marked `isExample: true`; the screen then shows a prominent "예시 리포트 · 실제 조회 결과가 아니에요" banner with a switch between the two examples, and never presents the example car as the entered plate's car. To connect real data, set `window.MALGEUN_API_URL` before the script loads; it is called as `GET <url>?plate=<plate>` and must return JSON shaped like an `EXAMPLES` entry: `vehicle{name,grade,year,km,fuel,displacement,transmission,drive,color,firstRegistered}`, `perf` (**required key**: an object `{<panel id>: '정상'|'판금·용접'|'교환'|'부식'}`, or **`null` when the car has no inspection record**, which the UI labels "성능기록부 없음"), `repairs[{panel,type:'판금·도색'|'교환',date:'YYYY-MM-DD',cost(만원)}]`, and optional `special{total,flood,theft,rental}`, `owners[{date,type:'신규 등록'|'소유자 변경'}]`, `maintenance[{date,km,item}]`, `price{asking,low,high,trend[]}`. Panel ids are the keys of `PANELS` in `report.js`. Omit anything the API does not know; never invent it. The mocked-API, error and bad-shape paths were tested with Playwright route interception.
- No inspection record (`perf === null`): `analyse()` in `report.js` yields `repaironly`/`unknown` statuses instead of comparing, `opinion(..., noPerf=true)` explains that a direct inspection matters more, and the builder has a "성능기록부 없음" checkbox. Do not treat a missing record as "정상".
- `assets/compare.js` — the candidate table (`#compare`); entries are stored in `localStorage` under `malgeuncha-compare-v1` and re-validated on load.
- `assets/script.js` — one IIFE wiring up: mobile menu; the ARIA tab widget in `#report`; the mileage checker in `#mileage`; and the checklist in `#checklist`.
  - Mileage checker: rows are built with DOM APIs, `compute()` re-reads them on every input, sorts by date, and flags segments where mileage decreases ("역전") or the annualised pace exceeds `HIGH_PACE_KM_PER_YEAR` over spans of at least `MIN_SPAN_DAYS` ("빠름"). It also redraws the SVG chart and table. Everything runs client-side; nothing is sent anywhere.
  - Checklist: checkbox state is stored in `localStorage` under `malgeuncha-checklist-v1`, wrapped in try/catch because storage can be unavailable (e.g. the artifact sandbox). Checkbox `data-id`s are the stored keys, so keep existing ids stable when editing items.
- Wrapper gotcha: tables sit in `.table-wrap` (which is `position: relative`); without that, `.sr-only` (absolutely positioned) text inside a wide table escapes the wrapper's `overflow` clipping and causes page-level horizontal scroll on mobile.
- Not built on purpose: the reference service's inspection centre / reservations, AI listing recommendation, and plate-number lookup all depend on real data, staff or contracts. The `#lookup` section links to the official sources (자동차365, 카히스토리). A real lookup needs a server plus an approved public-data API key (공공데이터포털) — the owner has to apply for that — and then `MALGEUN_API_URL` can point at it. Market scatter plots and depreciation curves from the reference screens are not built either; they need market listing data.
- Fonts: Pretendard loaded from jsDelivr's `/npm/` path (the `/gh/` path is blocked by the artifact sandbox's CSP) with system Korean fallbacks. The cloud sandbox blocks that host, so screenshots taken there show fallback fonts.
- Artifact publishing: only `/npm/`-style jsDelivr, cdnjs, unpkg and Google Fonts hosts may be loaded, and remote images do not load.
