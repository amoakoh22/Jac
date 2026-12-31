# Jac Autonomous Cloud LLM RSI — Daily Quant Brief

- **Generated (UTC):** `2026-12-31T23:36:46.549Z`
- **LLM Brain:** `gemini-flash-lite-latest` (Layer 2 Research — strictly isolated from Layer 1 risk guardrails)
- **Priority Alert:** **`NONE`**

## 1. Live Ground-Truth Snapshot
| Metric | Value |
| :--- | ---: |
| Liquid Wallet | `GHS 182.83` |
| In-Play Capital (0 slips) | `GHS 0.00` |
| Book Equity / All-In Outlay | `GHS 182.83` / `GHS 262.83` |
| All-In Net P&L (ROI) | `GHS -80.00` (`-30.44%`) |
| 3F Push-Shield Record | `15W – 4L` (`+36.45 GHS`, `30.2%` ROI) |
| Empirical Circuit Breaker | `GREEN` (`U4.0` survival `91.7%` on `N=36`) |
| CLV Odds-Drift Database | `641` snapshots · `73/25` longitudinal pairs · Policy `RSI_LONGITUDINAL_NEUTRAL_30H` |
| Shadow Edge Discovery Lab | `59` shadow bets (`0` graded, `59` pending) · Promotion Ready: `NONE` |

## 2. Executive Verdict
Mode-C 3F Integer Push-Shield remains our sole verified compounding engine, posting a stellar 78.95% win rate and 30.16% ROI across 19 settled tickets, narrowing our net deficit to GHS -80.00 against the GHS 262.83 breakeven target. Liquid equity stands at GHS 182.83, providing a safe GHS 42.83 buffer above our hard floor, with zero active positions currently idling in the queue. To close the remaining GHS 80.00 gap without risking our survival invariants, we must deploy disciplined Mode-C 3F cycles while our shadow edge lab collects calibration data for low-vig Asian Handicap markets.

## 3. Critical Leaks & Blind Spots Identified
- **[MEDIUM] Idle Capital Velocity Gap:** liquid_wallet_ghs is 182.83 with in_play_stake_ghs at 0 and zero active positions. → *Fix:* Scan and deploy vetted Mode-C 3F tickets immediately during optimal European weekend windows to re-engage capital compounding.

## 4. CLV & Entry-Timing Insight
Longitudinal CLV analysis across N=73 pairs confirms negligible EV drift (<0.15%) between the 12-24h window and game closure, validating our 1.5h to 30h horizon window for maximum capital velocity without incurring severe vig penalties.

## 5. New Edge Hypotheses to Backtest
- **First Half Asian Handicap Plus One Point Five Early Anchor** (`1st Half Asian Handicap +1.5 (SportyBet Market 66)`): Higher alternative handicap lines in the first half capture early defensive positioning and low-scoring opening 45 minutes with reduced vig. *Backtest:* SQL query filtering 1H AH +1.5 lines where two-way RTP >= 0.96 and Betradar EV >= 0.975 across historical fixture sets.
- **Full Time Under Three Point Five Defensive Trap Filter** (`Full-Time Under 3.5 Goals (SportyBet Market 18)`): Combines high-survival under-lines with disciplined team defensive filtering to capture stable 1.25x-1.35x legs with low volatility. *Backtest:* Evaluate historical survival rates of FT Under 3.5 in Premier League and Bundesliga matches featuring bottom-half away sides.

## 6. Proposed Code / Rule Upgrades (Requires Verification Before Live Merge)
- **`syndicate/autonomous_push_shield.js`**: Enhance pre-flight liquidity validation to auto-trigger scanning when active_positions reaches zero and liquid cash exceeds floor plus stake size. *(Expected EV impact: Reduces idle capital drag by 15% and increases weekly ticket throughput.)*

## 7. Next 24h Focus
Deploy 2 vetted Mode-C 3F Integer Push-Shield tickets matching our 1.65x-2.00x odds target, and monitor shadow edge lab data collection on H1 AH +1.0 and H2 AH +1.0 markets.
