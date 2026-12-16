# ACA MAGI Calculator & 400% FPL Subsidy Cliff Checker (2026–2027)

Free calculator for 2026 and 2027 ACA coverage: builds ACA MAGI (Form 8962 line 2a = AGI + tax-exempt interest + nontaxable Social Security + foreign earned income/housing exclusion), shows % of the Federal Poverty Level (2025 HHS guidelines for 2026 coverage, 2026 guidelines for 2027 coverage, 48 states / Alaska / Hawaii), checks the returned 400% FPL premium tax credit cliff, computes the premium tax credit with the 2026 (2.10%–9.96%, Rev. Proc. 2025-25) or 2027 (2.15%–10.22%, Rev. Proc. 2026-26) applicable percentage table, and finds the minimum extra pre-tax 401(k)/403(b)/457(b) or HSA contribution that brings MAGI back under the cliff — using the 2026/2027 IRS limits and age catch-ups. No sign-up.

Live: https://looda0608-art.github.io/aca-magi-cliff/

- `index.html` — page, SEO meta, FAQ JSON-LD, GA4 (G-T49T0RE5WC)
- `engine.js` — pure calculation engine (browser + Node)
- `app.js` — UI, share URL, PNG result card
- `style.css` — styles
- `tests/test_engine.js` — 155 engine assertions (Node)
- `tests/crosscheck.py` — independent Python recomputation (16 scenarios, 400 checks)
- `tests/verify_browser.py` — headless Chromium desktop + mobile live verification
- `tests/make_og.py` — 1200×675 OG image render

Not tax or insurance advice.
