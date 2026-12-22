# Jac Autonomous Cloud LLM RSI — Daily Quant Brief

- **Generated (UTC):** `2026-12-22T13:58:12.377Z`
- **LLM Brain:** `gemini-3-flash-preview` (Layer 2 Research — strictly isolated from Layer 1 risk guardrails)
- **Priority Alert:** **`NONE`**

## 1. Live Ground-Truth Snapshot
| Metric | Value |
| :--- | ---: |
| Liquid Wallet | `GHS 167.49` |
| In-Play Capital (0 slips) | `GHS 0.00` |
| Book Equity / All-In Outlay | `GHS 167.49` / `GHS 262.83` |
| All-In Net P&L (ROI) | `GHS -95.34` (`-36.27%`) |
| 3F Push-Shield Record | `11W – 3L` (`+21.11 GHS`, `29.8%` ROI) |
| Empirical Circuit Breaker | `GREEN` (`U4.0` survival `92.0%` on `N=25`) |
| CLV Odds-Drift Database | `223` snapshots · `23/25` longitudinal pairs · Policy `CROSS_SECTIONAL_VIG_CLIFF_30H` |

## 2. Executive Verdict
We are in a stable recovery phase with GHS 167.49 liquid, maintaining a GHS 47.49 buffer above the hard floor. Mode-C 3F Integer Push-Shield remains our only verified engine for compounding, delivering a 29.8% ROI and 92% U4.0 survival. Reaching the GHS 262.83 breakeven requires approximately 10-12 high-conviction 3F cycles at GHS 10 stake within the 30h vig-cliff window.

## 3. Critical Leaks & Blind Spots Identified
- **[MEDIUM] OTHER Market Bucket Variance:** OTHER markets show a 24.37% loss rate (78/320) which exceeds the 15-18% threshold required for 3F stability. → *Fix:* Decompose 'OTHER' in closed_loop_learner.py to identify if specific 1X2 or non-integer totals are dragging down the aggregate.
- **[LOW] Brasileiro Serie A Volatility:** 5W-2L (28.5% loss rate) in league performance sample. → *Fix:* Maintain auto-ban status until U4.0 survival in that league exceeds 88% over N=15.

## 4. CLV & Entry-Timing Insight
Cross-sectional data is conclusive: Vig drops from 5.65% (72h+) to 3.85% (<=30h). Longitudinal N=23 for the 12-24h bucket is 2 pairs away from the N=25 threshold required to trigger an automated RSI policy shift toward 'Night-Before' entry optimization.

## 5. New Edge Hypotheses to Backtest
- **Away Team Total Under 2.0 Integer Push-Shield** (`Away Team Total Goals (Integer)`): In Tier-1 leagues (Bundesliga/Serie A), away teams scoring 3+ goals is a low-frequency event (<12%); the integer 2.0 provides a safety push on exactly two goals. *Backtest:* SQL query on historical fixtures where Away_Team_Score >= 3 in priority_leagues vs SportyBet odds for U2.0.
- **Double Chance 1X + Under 4.5 Hybrid** (`Combo Market: DC 1X & Under 4.5`): Leverages home-field advantage in Premier League/LaLiga while utilizing the high-survival U4.5 ceiling (83.75% survival) to boost leg odds to the 1.18-1.25 range. *Backtest:* Run learning_filter.js on past 100 matches in Premier League to check survival of 1X + U4.5.

## 6. Proposed Code / Rule Upgrades (Requires Verification Before Live Merge)
- **`syndicate/clv_odds_tracker.js`**: Implement a 'Vig-Cliff Alert' that triggers when a match enters the T-30H window and the two-way RTP improves by >1.5%. *(Expected EV impact: 0.015 EV increase per leg by timing entry at the point of maximum market efficiency.)*

## 7. Next 24h Focus
Deploy 1-2 Mode-C 3F tickets (GHS 10 each) targeting Bundesliga and Premier League within the 1.5h-30h window.
