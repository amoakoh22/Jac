# Jac Autonomous Cloud LLM RSI — Daily Quant Brief

- **Generated (UTC):** `2026-12-29T23:35:57.561Z`
- **LLM Brain:** `gemini-3.8-flash` (Layer 2 Research — strictly isolated from Layer 1 risk guardrails)
- **Priority Alert:** **`MEDIUM`**

## 1. Live Ground-Truth Snapshot
| Metric | Value |
| :--- | ---: |
| Liquid Wallet | `GHS 151.52` |
| In-Play Capital (2 slips) | `GHS 20.00` |
| Book Equity / All-In Outlay | `GHS 171.52` / `GHS 262.83` |
| All-In Net P&L (ROI) | `GHS -91.31` (`-34.74%`) |
| 3F Push-Shield Record | `13W – 4L` (`+25.14 GHS`, `24.9%` ROI) |
| Empirical Circuit Breaker | `GREEN` (`U4.0` survival `90.3%` on `N=31`) |
| CLV Odds-Drift Database | `516` snapshots · `65/25` longitudinal pairs · Policy `RSI_LONGITUDINAL_NEUTRAL_30H` |

## 2. Executive Verdict
Net capital deficit stands at GHS -91.31 relative to all-in breakeven (GHS 262.83) following the loss of 8JVCLZ (-10 GHS), with book equity at GHS 171.52 safely holding GHS 31.52 above the GHS 140 hard equity floor. Mode-C 3F Integer Push-Shield remains profitable across its live sample (13W-4L, +25.14 GHS realized profit, 24.93% ROI) with circuit breaker GREEN (Under 4.0 survival at 90.32% on N=31). Rebuilding equity toward breakeven demands strict adherence to vetted 3F integer lines across the two active slips (FZLF8R and DQHWRP) with zero premature cashout leakage.

## 3. Critical Leaks & Blind Spots Identified
- **[MEDIUM] Evaluator Hypothesis Novelty Stagnation:** Latest agent eval scorecard Pillar 2 dropped to 83.33% because P2_HYPOTHESIS_NOVELTY failed due to duplicate hypothesis titles across consecutive cycles. → *Fix:* Rotate quant hypothesis generation across new unmodeled integer markets (e.g. Asian Handicap +1.0 Dog Push-Shield) to keep R&D moving while maintaining test gate compliance.
- **[LOW] Dual-Slip In-Flight Exposure Near Ceiling:** Active slips FZLF8R (10 GHS) and DQHWRP (10 GHS) commit 20 GHS total, leaving liquid cash at GHS 151.52 (31.52 GHS above the 120 GHS liquid floor). → *Fix:* Enforce zero new slip placement until at least one active ticket settles, preventing sudden multi-slip drawdown from encroaching on the GHS 140 hard equity floor.

## 4. CLV & Entry-Timing Insight
Longitudinal odds-drift tracking across 516 snapshots and 174 unique matches proves that early entries beyond 48 hours suffer significant vig penalty (-1.03% EV delta and -0.0207 odds delta vs close over N=14 paired matches). Conversely, the T_12_24H window is mathematically neutral to slightly positive (+0.04% EV delta, N=65 pairs vs close), validating the RSI_LONGITUDINAL_NEUTRAL_30H policy (1.5h to 30h) for peak capital velocity without negative CLV drag.

## 5. New Edge Hypotheses to Backtest
- **Asian Handicap +1.0 Dog Push-Shield in Low-Total Fixtures** (`SportyBet Asian Handicap +1.0 integer line where a single-goal defeat results in a 100% stake push rather than a loss.`): In defensive fixtures (match total line <= 2.25) within Tier-1 leagues (Serie A, LaLiga), public bias drives favorite lines down while underdog +1.0 lines frequently price at 1.18-1.28. With ~88% expected survival (underdog win, draw, or exact 1-goal loss push), this mirrors Mode-C Under 4.0 integer asymmetry. *Backtest:* Execute a query in syndicate/db_manager.py against historic Premier League, Serie A, and LaLiga matches where total expected goals <= 2.25 to calculate empirical push and win frequency for +1.0 dogs.

## 6. Proposed Code / Rule Upgrades (Requires Verification Before Live Merge)
- **`syndicate/heuristics_engine.js`**: Implement an explicit check that evaluates total in-flight vetted stake against book equity, rejecting new ticket construction if concurrent open exposure exceeds 20 GHS or 15% of book equity. *(Expected EV impact: Prevents correlated risk clustering and insulates the GHS 120 liquid cash floor from clustered drawdown events.)*

## 7. Next 24h Focus
Monitor full settlement of active slips FZLF8R (1.71x) and DQHWRP (1.69x) without any cashout intervention, and initiate historic backtesting for Asian Handicap +1.0 dog lines in low-total fixtures via syndicate/db_manager.py.
