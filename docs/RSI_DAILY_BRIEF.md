# Jac Autonomous Cloud LLM RSI — Daily Quant Brief

- **Generated (UTC):** `2026-12-29T13:53:10.053Z`
- **LLM Brain:** `gemini-flash-latest` (Layer 2 Research — strictly isolated from Layer 1 risk guardrails)
- **Priority Alert:** **`NONE`**

## 1. Live Ground-Truth Snapshot
| Metric | Value |
| :--- | ---: |
| Liquid Wallet | `GHS 171.52` |
| In-Play Capital (1 slips) | `GHS 10.00` |
| Book Equity / All-In Outlay | `GHS 181.52` / `GHS 262.83` |
| All-In Net P&L (ROI) | `GHS -81.31` (`-30.94%`) |
| 3F Push-Shield Record | `13W – 3L` (`+35.14 GHS`, `38.7%` ROI) |
| Empirical Circuit Breaker | `GREEN` (`U4.0` survival `93.1%` on `N=29`) |
| CLV Odds-Drift Database | `481` snapshots · `48/25` longitudinal pairs · Policy `RSI_LONGITUDINAL_NEUTRAL_30H` |

## 2. Executive Verdict
Net capital deficit stands at GHS -81.31 relative to all-in breakeven (GHS 262.83), with book equity steady at GHS 181.52 preserving a safe GHS 41.52 buffer above the GHS 140 hard equity floor. Mode-C 3F Integer Push-Shield continues as our only empirically proven engine (81.25% ticket win rate, +35.14 GHS realized profit, 38.68% ROI) with active ticket 8JVCLZ (10 GHS @ 1.75x) currently live. Discipline requires letting 8JVCLZ settle fully without vig leakage while strictly rationing entries to verified integer lines.

## 3. Critical Leaks & Blind Spots Identified
- **[MEDIUM] OVER_2_0 Market Sample Thinness and Negative Asymmetry:** OVER_2_0 sits at only 3 settled legs (1 won, 1 push, 1 lost; 66.67% survival) compared to UNDER_4_0 at 29 legs (93.10% survival rate) → *Fix:* Constrain OVER_2_0 allocation to at most 1 leg per 3F ticket, prioritizing Under 4.0 and Under 5.0 lines where empirical win rate is 85%+
- **[LOW] Cashout Leakage Trap on In-Flight Slip 8JVCLZ:** SportyBet offering 9.08 GHS cashout on 10.00 GHS stake (total odds 1.75x, potential payout 17.65 GHS) → *Fix:* Enforce Immutable Core Doctrine Section 3: sub-15x Mode-C slips must never be auto-cashed out, eliminating the 9.2% bookmaker vig bleed

## 4. CLV & Entry-Timing Insight
Longitudinal telemetry across 481 snapshots and 169 unique fixtures confirms negligible EV decay between 24h pre-kickoff and closing line (T_24_48H vs close has 0.00% avg EV delta and T_12_24H has +0.02% EV delta). Market vig drops significantly from T_72H+ (rtp 0.9453, 0% elite EV) to T_24H (rtp 0.9614, 34.21% elite EV). This empirically justifies maintaining the 1.5h to 30h entry execution window to maximize capital rotation speed without suffering premature line illiquidity.

## 5. New Edge Hypotheses to Backtest
- **First Half Asian Total Under 2.0 Integer Push-Shield** (`SportyBet 1st Half Asian Goal Line Under 2.0 (refund on exactly 2 first-half goals, win on 0 or 1)`): In elite tier-1 leagues (Premier League, Bundesliga, Serie A), 0-0, 1-0, or 0-1 represent >82% of first-half outcomes. SportyBet frequently prices 1H Asian Under 2.0 in the 1.14-1.22 band, while the push shield at 2 goals converts high-variance 1-1 / 2-0 games into a capital-preserving refund rather than an outright loss. *Backtest:* Query settled match fixture database across Premier League and Bundesliga 2024-2026 seasons: calculate exact frequency of 1H goals <= 1 (win), exactly 2 (push), and >= 3 (loss) against SportyBet opening and closing odds.

## 6. Proposed Code / Rule Upgrades (Requires Verification Before Live Merge)
- **`syndicate/autonomous_push_shield.js`**: Enforce a maximum of one OVER_2_0 leg per Mode-C 3F slip to prevent correlation risk while OVER_2_0 sample size remains under N=15 *(Expected EV impact: Reduces portfolio variance and protects ticket survival rate by anchoring slips with minimum two high-conviction Under 4.0/5.0 legs)*

## 7. Next 24h Focus
Monitor settlement of active slip 8JVCLZ without cashing out; prepare the next disjoint 3F Push-Shield combination inside the 1.5h-30h window upon capital release.
