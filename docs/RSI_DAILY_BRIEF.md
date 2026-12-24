# Jac Autonomous Cloud LLM RSI — Daily Quant Brief

- **Generated (UTC):** `2026-12-24T11:08:06.810Z`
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
| CLV Odds-Drift Database | `240` snapshots · `24/25` longitudinal pairs · Policy `CROSS_SECTIONAL_VIG_CLIFF_30H` |

## 2. Executive Verdict
All-in P&L remains at -95.34 GHS with liquid wallet equity at 167.49 GHS, maintaining a safe 27.49 GHS buffer above our 140 GHS hard floor. Mode-C 3F Integer Push-Shield is fully operational and proven (+29.8% ROI), but capital velocity must increase to bridge the GHS 262.83 breakeven target without violating any risk invariants.

## 3. Critical Leaks & Blind Spots Identified
- **[MEDIUM] Capital Deployment Inactivity:** 0 active positions in play while liquid wallet sits at 167.49 GHS, delaying compounding toward breakeven. → *Fix:* Execute daily vetted Mode-C 3F tickets up to the max daily stake cap within the <=30h vig-cliff window.

## 4. CLV & Entry-Timing Insight
Cross-sectional snapshots demonstrate SportyBet vig drops from 5.65% at 72h+ down to 3.85% inside the <=30h window. Maintaining max_horizon_hours at 30h ensures optimal pricing efficiency.

## 5. New Edge Hypotheses to Backtest
- **Away Team Total Under 2.0 Integer Push-Shield** (`SportyBet Away Team Total Goals (Integer lines Under 2.0)`): Lower variance on away goal distributions in top European leagues provides favorable push/win asymmetry similar to match Under 4.0/5.0. *Backtest:* Query settled fixture datasets for away team scoring distributions in Premier League and LaLiga matches under 30h kickoff lead.

## 6. Proposed Code / Rule Upgrades (Requires Verification Before Live Merge)
- **`syndicate/autonomous_push_shield.js`**: Refine automated ticket execution frequency to maintain steady 3F slot utilization without exceeding daily caps. *(Expected EV impact: Accelerates turnover and compounding velocity toward breakeven.)*

## 7. Next 24h Focus
Deploy disciplined 10 GHS Mode-C 3F Integer Push-Shield tickets within the <=30h vig cliff and monitor settlement outcomes.
