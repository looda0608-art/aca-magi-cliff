# ACA MAGI Calculator & 400% FPL Subsidy Cliff Checker (2026–2027)

Free calculator for 2026 and 2027 ACA coverage: builds ACA MAGI (Form 8962 line 2a = AGI + tax-exempt interest + nontaxable Social Security + foreign earned income/housing exclusion), shows % of the Federal Poverty Level (2025 HHS guidelines for 2026 coverage, 2026 guidelines for 2027 coverage, 48 states / Alaska / Hawaii), checks the returned 400% FPL premium tax credit cliff, computes the premium tax credit with the 2026 (2.10%–9.96%, Rev. Proc. 2025-25) or 2027 (2.15%–10.22%, Rev. Proc. 2026-26) applicable percentage table, and finds the minimum extra pre-tax 401(k)/403(b)/457(b) or HSA contribution that brings MAGI back under the cliff — using the 2026/2027 IRS limits and age catch-ups. No sign-up.

Live: https://loodatools.com/aca-magi-cliff/

- `index.html` — page, SEO meta, FAQ JSON-LD, GA4 (G-T49T0RE5WC)
- `engine.js` — pure calculation engine (browser + Node)
- `app.js` — UI, share URL, PNG result card
- `style.css` — styles
- `tests/test_engine.js` — 155 engine assertions (Node)
- `tests/crosscheck.py` — independent Python recomputation (16 scenarios, 400 checks)
- `tests/verify_browser.py` — headless Chromium desktop + mobile live verification
- `tests/make_og.py` — 1200×675 OG image render

Not tax or insurance advice.

---

## Live tool & hubs

**https://loodatools.com/aca-magi-cliff/** — free, no sign-up. Every calculation runs in your browser: the figures you type are never uploaded or stored on a server.

Part of [LoodaTools](https://loodatools.com/) — free, browser-local calculators and file tools. [English hub](https://loodatools.com/en/) · [한국어 허브](https://loodatools.com/) · [About](https://loodatools.com/about.html) · [Privacy](https://loodatools.com/privacy.html)

## Related calculators

| Calculator | Live | What it pairs with |
|---|---|---|
| PlanCliff — health plan cost curve | https://loodatools.com/plancliff/ | what the premium does across the whole subsidy range |
| CliffMap — every 2026 federal tax cliff | https://loodatools.com/cliffmap/ | every other cliff on the same MAGI axis |
| Roth conversion + IRMAA optimizer | https://loodatools.com/roth-irmaa-optimizer/ | a conversion raises MAGI — check the subsidy before converting |
| Tax-loss harvesting | https://loodatools.com/tax-harvest/ | realized gains also raise MAGI |
| 529 K-12 + §25F credit | https://loodatools.com/529-sgo-checker/ | the family MAGI test from the savings side |

## Keywords

**English:** ACA MAGI calculator 2026 2027, 400% FPL subsidy cliff, premium tax credit repayment, marketplace subsidy calculator, ACA MAGI build-up, 401k contribution to lower MAGI, HSA MAGI reduction, applicable percentage table 2026, no sign-up tax calculator

**한국어:** ACA 보조금 계산기, 미국 건강보험 보조금 절벽, 400% FPL, 프리미엄 택스 크레딧, MAGI 계산, 401k HSA 절세, 무가입 계산기
