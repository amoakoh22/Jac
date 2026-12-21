# Jac Autonomous Cloud LLM RSI — Daily Quant Brief

- **Generated (UTC):** `2026-12-21T15:15:19.626Z`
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
| CLV Odds-Drift Database | `214` snapshots · `20/25` longitudinal pairs · Policy `CROSS_SECTIONAL_VIG_CLIFF_30H` |

## 2. Executive Verdict
All-in P&L stands at -95.34 GHS (-36.27% ROI) against the GHS 262.83 breakeven target, with book equity and liquid wallet fully unlocked at GHS 167.49 following the successful settlement of 960QWE (+11.00 GHS across both tranches). With zero open positions and liquid reserves GHS 47.49 above the GHS 120.00 floor, Mode-C 3F Integer Push-Shield (+21.11 GHS, 29.8% ROI, 78.6% ticket win rate) is now our sole capital deployment engine. We have clear clearance for 1-2 vetted GHS 10 tickets inside the 1.5-30h entry window without touching capital floors.

## 3. Critical Leaks & Blind Spots Identified
- **[MEDIUM] Zero In-Play Capital Velocity Post-Settlement:** in_play_stake_ghs is 0.00 and active_positions is empty, leaving GHS 47.49 of deployable buffer idle above the GHS 120 liquid floor. → *Fix:* Trigger autonomous fixture harvest in execute_vetted_queue.js to assemble 1 vetted midweek Mode-C 3F slip from priority leagues (Bundesliga/UEFA/Premier League) within the 1.5h-30h vig cliff.
- **[LOW] Low Sample Push Shield Under 5.0 and Over 2.0 Inefficiency:** OVER_2_0 has only 3 settled legs (66.7% survival) and UNDER_5_0 has 6 legs (83.3% survival) vs UNDER_4_0 at 25 legs (92.0% survival). → *Fix:* Enforce minimum EV constraint >= 0.983 Betradar and require at least two legs per slip to be UNDER_4_0 until UNDER_5_0 and OVER_2_0 reach N >= 15 legs.

## 4. CLV & Entry-Timing Insight
Cross-sectional data across 214 snapshots validates a sharp vig collapse inside 30h (RTP jumps from 94.29% at T_72H+ to 96.12%-96.20% between 2h and 48h, with elite EV rate rising from 0% to 52%). In longitudinal paired tracking, T_12_24H and T_6_12H vs Close now possess 20 and 22 pairs respectively (close to the 25-pair auto-shift threshold), showing SportyBet prices lengthen slightly closer to kickoff (close odds higher in 43-50% of matches by ~0.01). The 1.5h to 30h window remains optimal, capturing the lower vig while avoiding sub-1h liquidity drops.

## 5. New Edge Hypotheses to Backtest
- **Second Half Asian Total Under 2.0 Integer Push-Shield** (`SportyBet 2nd Half Goal Line (Asian Total Under 2.0 at odds 1.18 - 1.28)`): Second halves in top European leagues (Premier League, Bundesliga, Serie A) feature severe game-state drag when favorites lead. Total goals exceeding 2 in the second half alone occur in < 8% of competitive league fixtures, offering exact-2 goal push safety and >92% unpenalized survival. *Backtest:* Query historical Betradar/SportyBet 2H goal distributions across 2024-2026 for Premier League and Bundesliga; calculate empirical push/win/loss frequencies at line 2.0 against 1.20 average market odds.
- **European Home Underdog +2.0 Asian Handicap Push-Shield** (`SportyBet Asian Handicap Home +2.0 (odds 1.16 - 1.26) against Tier-1 European Away Favorites`): Elite away favorites (e.g., in Champions League or Premier League away fixtures) rarely win by 3+ clear goals due to game management and conservative subs, granting a 2-goal loss push shield and 90%+ ticket survival. *Backtest:* Select all league and UEFA fixtures from 2023-2026 where home team had +2.0 AH at 1.16-1.28 odds; compute net ROI, push rate, and loss rate against closing lines.

## 6. Proposed Code / Rule Upgrades (Requires Verification Before Live Merge)
- **`syndicate/autonomous_push_shield.js`**: Add an integer line mix balance check ensuring each 3F ticket contains at least two UNDER_4_0 lines until UNDER_5_0 and OVER_2_0 reach N >= 15 legs in edge_evolution telemetry. *(Expected EV impact: Stabilizes ticket win rate above 78% by concentrating exposure in our most validated line (92% survival on N=25).)*

## 7. Next 24h Focus
Execute fixture harvest and deploy 1 vetted midweek Mode-C 3F Push-Shield ticket (GHS 10 stake, odds 1.65-1.95x, 0% overlap) across approved UEFA/Bundesliga/Premier League fixtures within the 1.5-30h horizon, preserving all capital floors.
