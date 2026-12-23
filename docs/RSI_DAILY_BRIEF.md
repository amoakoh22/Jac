# Jac Autonomous Cloud LLM RSI — Daily Quant Brief

- **Generated (UTC):** `2026-12-23T11:08:03.815Z`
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
| CLV Odds-Drift Database | `228` snapshots · `24/25` longitudinal pairs · Policy `CROSS_SECTIONAL_VIG_CLIFF_30H` |

## 2. Executive Verdict
All-in P&L stands at -95.34 GHS with liquid wallet equity at 167.49 GHS, providing a healthy 27.49 GHS cushion above the 140.00 GHS hard floor. Mode-C 3F Integer Push-Shield remains our sole validated engine (+21.11 GHS realized, 29.8% ROI, 78.6% ticket win rate), requiring disciplined execution within the <=30h vig cliff to bridge the remaining gap to the 262.83 GHS breakeven target.

## 3. Critical Leaks & Blind Spots Identified
- **[MEDIUM] Sub-optimal Longitudinal Snapshot Sample Size:** Longitudinal pairing count is at 24 pairs (below the 25-pair minimum threshold for auto-shifting from 12-24h to matchday <=6h windows). → *Fix:* Accelerate CLV odds tracker scans across active fixtures to reach >=25 paired matches for optimal matchday timing calibration.

## 4. CLV & Entry-Timing Insight
Cross-sectional data confirms SportyBet vig drops from 5.65% at 72h+ out down to 3.85% inside the <=30h window. Longitudinal pairing currently sits at 24 pairs, requiring just 1 more paired fixture to unlock automated shift policies between night-before and matchday windows.

## 5. New Edge Hypotheses to Backtest
- **Away Team Total Under 2.0 Integer Push-Shield** (`SportyBet Away Team Total Goals (Integer lines Under 2.0 / Under 3.0)`): Lower-tier visiting sides in high-discipline leagues (Bundesliga/Premier League) frequently suppress away goal counts, creating asymmetric integer push protection. *Backtest:* Query historical fixture databases via syndicate/quant/index.js for away team scoring distributions under 2.0 goals in elite leagues.

## 6. Proposed Code / Rule Upgrades (Requires Verification Before Live Merge)
- **`syndicate/clv_odds_tracker.js`**: Increase polling frequency during peak fixture pre-kickoff windows (6h-12h) to accelerate longitudinal pairing count from 24 to 30+. Realized EV impact: tighter entry timing precision. *(Expected EV impact: +0.4% yield improvement on 3F entry timing)*

## 7. Next 24h Focus
Execute Mode-C 3F Integer Push-Shield tickets within the approved <=30h horizon across Bundesliga, Premier League, and UEFA leagues while maintaining strict adherence to the 12% single ticket cap and 120 GHS liquid cash floor.
