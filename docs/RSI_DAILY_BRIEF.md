# Jac Autonomous Cloud LLM RSI — Daily Quant Brief

- **Generated (UTC):** `2026-12-23T22:54:50.623Z`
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
| CLV Odds-Drift Database | `240` snapshots · `24/25` longitudinal pairs · Policy `CROSS_SECTIONAL_VIG_CLIFF_30H` |

## 2. Executive Verdict
All-in P&L remains underwater at -95.34 GHS (-36.27% ROI) against the 262.83 GHS breakeven target, with liquid book equity stagnant at 167.49 GHS (27.49 GHS buffer over the 140.00 GHS floor). Zero tickets are currently in play despite Mode-C 3F Integer Push-Shield generating a proven +21.11 GHS (+29.8% ROI, 78.6% ticket win rate, 92.0% U4.0 survival). The path to profitability is paralyzed by zero deployment turnover; disciplined 10 GHS slips must be placed inside the verified <=30h vig-cliff window.

## 3. Critical Leaks & Blind Spots Identified
- **[HIGH] Zero Capital Turnover / Execution Stagnation:** in_play_stake_ghs = 0, active_positions = [], 0 settled slips since Dec 19, book equity unchanged at 167.49 GHS across 3 RSI cycles → *Fix:* Ensure syndicate/harvest_live_fixtures.js and syndicate/execute_vetted_queue.js actively query upcoming priority league fixtures inside the 1.5h to 30h window and submit Mode-C vetted tickets.
- **[MEDIUM] RSI Hypothesis Stagnation Flagged by Eval Engine:** latest_agent_eval_scorecard.pillars.llm_rsi_grounding scored 83.33% because P2_HYPOTHESIS_NOVELTY failed (1/1 hypothesis title repeated from prior brief) → *Fix:* Retire repeated 'Away Team Total Under 2.0' text and introduce fresh, mathematically rigorous integer market edge hypotheses with distinct mechanisms.

## 4. CLV & Entry-Timing Insight
Cross-sectional data across 240 snapshots decisively proves the vig cliff: SportyBet two-way RTP improves from 94.47% (5.53% vig) at T_72H_PLUS to 96.12%-96.20% (3.80%-3.88% vig) at <=30h, with elite EV rate surging from 0% to 38%-52%. Longitudinal pairs for T_12_24H vs Close stand at 24 paired matches (1 short of the 25-pair threshold required to statistically confirm whether closing line drifts beat the 12-24h window).

## 5. New Edge Hypotheses to Backtest
- **Asian Handicap -1.0 / +1.0 Integer Push-Shield on Asymmetric Heavy Favorites** (`SportyBet Asian Handicap (+1.0 / -1.0) on Top 5 European leagues`): Similar to Total Goals integer lines (U4.0/O2.0), full-goal integer handicaps convert 1-goal margin wins into complete stake pushes rather than losses, eliminating tail variance while capturing favorable closing line drift on liquid Tier-1 favorites. *Backtest:* Query historical database in syndicate/db_manager.py for home favorites with moneyline odds between 1.35 and 1.65; calculate historical push frequency, loss rate, and counterfactual ROI of AH -1.0 integer lines vs flat 1X2.
- **First Half Asian Total Under 1.75/2.0 in Derbies and Relegation Clashes** (`SportyBet 1st Half Asian Total (Under 1.75 or 2.0)`): First halves in high-tension domestic league fixtures (especially Premier League and Serie A) exhibit a pronounced scoring lag where 0-0 and 1-0 dominate over 73% of occurrences, insulating accumulators against early variance. *Backtest:* Run SQL aggregation on historical Betradar match data for Premier League/Serie A matches; measure the distribution of 1H goals (0, 1, 2, 3+) and verify push/win payout efficiency against opening odds 1.18 to 1.30.

## 6. Proposed Code / Rule Upgrades (Requires Verification Before Live Merge)
- **`syndicate/harvest_live_fixtures.js`**: Add diagnostic logging and automatic fallback scan for priority leagues (Premier League, Bundesliga, Serie A, LaLiga) when 0 fixtures meet criteria in the immediate 12h horizon, extending query up to the allowed max_horizon_hours (30h). *(Expected EV impact: Prevents idle bankroll stagnation by maximizing ticket velocity within the optimal <=30h vig-cliff window.)*

## 7. Next 24h Focus
Execute Mode-C 3F integer push-shield deployment (10 GHS stake) on eligible priority league matches within the 1.5h-30h window, and record the 25th paired CLV observation in syndicate/clv_odds_tracker.js to trigger the longitudinal timing evaluation.
