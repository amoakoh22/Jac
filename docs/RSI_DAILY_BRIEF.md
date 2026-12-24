# Jac Autonomous Cloud LLM RSI — Daily Quant Brief

- **Generated (UTC):** `2026-12-24T22:52:21.412Z`
- **LLM Brain:** `gemini-flash-lite-latest` (Layer 2 Research — strictly isolated from Layer 1 risk guardrails)
- **Priority Alert:** **`MEDIUM`**

## 1. Live Ground-Truth Snapshot
| Metric | Value |
| :--- | ---: |
| Liquid Wallet | `GHS 167.49` |
| In-Play Capital (0 slips) | `GHS 0.00` |
| Book Equity / All-In Outlay | `GHS 167.49` / `GHS 262.83` |
| All-In Net P&L (ROI) | `GHS -95.34` (`-36.27%`) |
| 3F Push-Shield Record | `11W – 3L` (`+21.11 GHS`, `29.8%` ROI) |
| Empirical Circuit Breaker | `GREEN` (`U4.0` survival `92.0%` on `N=25`) |
| CLV Odds-Drift Database | `264` snapshots · `24/25` longitudinal pairs · Policy `CROSS_SECTIONAL_VIG_CLIFF_30H` |

## 2. Executive Verdict
All-in P&L remains underwater at -95.34 GHS against the GHS 262.83 breakeven target with liquid book equity at 167.49 GHS and zero active positions. While Mode-C 3F Integer Push-Shield maintains a strong +29.8% ROI (11W-3L) and 92.0% U4.0 survival rate, capital deployment velocity is currently zero, stalling our compounding progress. We must safely resume disciplined 10 GHS ticket generation within the proven <=30h vig-cliff window.

## 3. Critical Leaks & Blind Spots Identified
- **[HIGH] Zero Deployment Velocity:** Liquid wallet is 167.49 GHS with 0 active positions and zero tickets placed in recent evaluation cycles despite a +29.8% ROI edge in Mode-C 3F. → *Fix:* Execute automated scanner runs in syndicate/autonomous_push_shield.js to populate vetted 3F slips matching the active config.
- **[LOW] Longitudinal CLV Sample Size Limit:** Current 12-24h longitudinal pairs stand at 24, just below the 25-pair threshold required for automated timing optimization. → *Fix:* Continue harvesting cross-sectional CLV snapshots in syndicate/clv_odds_tracker.js to surpass the 25-pair requirement.

## 4. CLV & Entry-Timing Insight
Cross-sectional data confirms SportyBet vig drops significantly from 5.65% at 72h+ down to 3.85% inside the <=30h window. Longitudinal tracking currently holds 24 paired matches in the 12-24h bucket, nearing our 25-pair threshold to finalize the optimal entry timing shift between night-before and matchday windows.

## 5. New Edge Hypotheses to Backtest
- **Away Team Total Under 2.0 Integer Push-Shield on Tier-1 Dominant Home Favorites** (`SportyBet Away Team Total Under 2.0 (Integer Push-Shield)`): Elite home defenses in Premier League, LaLiga, and Bundesliga restrict visiting sides to low scoring outputs, offering a natural integer push barrier when away goals land exactly on 2. *Backtest:* Query syndicate/db_manager.py for historical away team scoring distributions in top 4 leagues where home odds range between 1.40 and 1.70.

## 6. Proposed Code / Rule Upgrades (Requires Verification Before Live Merge)
- **`syndicate/autonomous_push_shield.js`**: Ensure automated scanner actively queues 2-3 disjoint Mode-C 3F tickets whenever liquid cash exceeds the 120 GHS floor and daily stake caps permit. *(Expected EV impact: +29.8% ROI compounding velocity toward GHS 262.83 breakeven)*

## 7. Next 24h Focus
Execute automated fixture scanning to deploy disciplined 10 GHS Mode-C 3F Push-Shield slips within the <=30h vig cliff while strictly adhering to all risk invariants and cashout restrictions.
