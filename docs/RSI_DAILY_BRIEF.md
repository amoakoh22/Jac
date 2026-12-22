# Jac Autonomous Cloud LLM RSI — Daily Quant Brief

- **Generated (UTC):** `2026-12-22T23:04:50.179Z`
- **LLM Brain:** `gemini-3.8-flash` (Layer 2 Research — strictly isolated from Layer 1 risk guardrails)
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
All-in P&L sits at -95.34 GHS (-36.27% ROI), but book equity of 167.49 GHS maintains an unbreached 27.49 GHS margin over the 140.00 GHS hard equity floor. Mode-C 3F Integer Push-Shield (+21.11 GHS, 29.8% ROI, 78.6% ticket win rate) remains our sole empirically confirmed engine to compound capital toward the 262.83 GHS breakeven target. With zero active tickets in play, the system must deploy disciplined 10 GHS vetted slips into high-RTP <=30h windows across prioritized leagues without risking capital stagnation.

## 3. Critical Leaks & Blind Spots Identified
- **[MEDIUM] Capital Stagnation Inactivity Window:** Liquid wallet is 167.49 GHS with 0 GHS in play while all-in net P&L remains -95.34 GHS despite green circuit breaker (92% U4.0 survival). → *Fix:* Queue vetted Mode-C 3F slips up to the max daily vetted limit (35 GHS) inside the <=30h vig cliff window to sustain compounding velocity.
- **[LOW] Thin Sample Asymmetry in OVER_2_0 and UNDER_5_0:** OVER_2_0 has N=3 (66.7% survival, 1W-1P-1L) and UNDER_5_0 has N=6 (83.3% survival), compared to UNDER_4_0 at N=25 (92% survival). → *Fix:* Prioritize UNDER_4_0 as the anchor leg and restrict OVER_2_0 to high-scoring leagues (Bundesliga) until sample exceeds N>=15.

## 4. CLV & Entry-Timing Insight
Longitudinal tracking has accumulated 24 paired matches in the T_12_24H vs CLOSE bucket, exactly one observation away from the 25-pair policy trigger. Cross-sectional vig data confirms a dramatic fee reduction from 5.55% vig at 72h+ down to 3.81%-3.88% at <=30h (RTP 96.15%-96.20%), validating that entries within 1.5h to 30h capture near-closing RTP with negligible odds slippage (-0.0092 delta).

## 5. New Edge Hypotheses to Backtest
- **Home Team Total Over 1.0 Integer Push-Shield in Bundesliga & Premier League** (`SportyBet Home Team Total Over 1.0 Integer Line (push on exactly 1 goal)`): Home teams in top tiers exceed 1 goal in >74% of fixtures and push on 1 goal in >18%, yielding a >92% survival band at odds 1.18-1.28 with Betradar EV >= 0.985. *Backtest:* Query match_feed SQLite DB for Bundesliga and Premier League matches over the last 24 months, simulating 3-leg slips combining Home TT Over 1.0 with Under 4.0.
- **First Half Asian Under 1.5 in Midweek European Club Competitions** (`SportyBet 1st Half Total Goals Under 1.5 (distinct from banned 1H Under 2.5 accumulator legs)`): UCL and UEL group/knockout matches exhibit tactical caginess in opening halves, yielding >78% first-half U1.5 outcomes at odds 1.25-1.35, outperforming regular domestic variance. *Backtest:* Filter historical UEFA match events in the database to calculate empirical first-half goal distributions vs published closing odds.

## 6. Proposed Code / Rule Upgrades (Requires Verification Before Live Merge)
- **`syndicate/autonomous_push_shield.js`**: Enforce league goal-rate filter before selecting OVER_2_0 lines, requiring league match goal average >= 2.80 to mitigate thin-sample variance. *(Expected EV impact: Prevents low-sample draw-downs in low-scoring leagues, protecting the 29.8% Mode-C ROI.)*
- **`syndicate/clv_odds_tracker.js`**: Add an automated console notification and event trigger once longitudinal bucket T_12_24H reaches >= 25 paired observations. *(Expected EV impact: Accelerates autonomous transition to optimal entry-lead timing without manual polling latency.)*

## 7. Next 24h Focus
Capture the 25th paired longitudinal CLV observation in T_12_24H to finalize timing policy, and construct 1-2 vetted 10 GHS Mode-C 3F Push-Shield slips within the <=30h window.
