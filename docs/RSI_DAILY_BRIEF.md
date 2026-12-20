# Jac Autonomous Cloud LLM RSI — Daily Quant Brief

- **Generated (UTC):** `2026-12-20T21:35:23.868Z`
- **LLM Brain:** `gemini-flash-latest` (Layer 2 Research — strictly isolated from Layer 1 risk guardrails)
- **Priority Alert:** **`NONE`**

## 1. Live Ground-Truth Snapshot
| Metric | Value |
| :--- | ---: |
| Liquid Wallet | `GHS 134.49` |
| In-Play Capital (2 slips) | `GHS 22.00` |
| Book Equity / All-In Outlay | `GHS 156.49` / `GHS 262.83` |
| All-In Net P&L (ROI) | `GHS -106.34` (`-40.46%`) |
| 3F Push-Shield Record | `11W – 3L` (`+21.11 GHS`, `29.8%` ROI) |
| Empirical Circuit Breaker | `GREEN` (`U4.0` survival `92.0%` on `N=25`) |
| CLV Odds-Drift Database | `206` snapshots · `20/25` longitudinal pairs · Policy `CROSS_SECTIONAL_VIG_CLIFF_30H` |

## 2. Executive Verdict
All-in P&L sits at -106.34 GHS (-40.46% ROI) against the GHS 262.83 breakeven target, but liquid reserves have improved to GHS 134.49 following the settlement of slip 9GN6HW (+4.17 GHS). Liquid capital now sits GHS 14.49 above the unbreachable GHS 120.00 floor, restoring limited dry powder for one vetted GHS 10 ticket within doctrine. Book equity stands at GHS 156.49 with GHS 22 locked across active 50F slip 960QWE, which must ride to full resolution without premature cashout.

## 3. Critical Leaks & Blind Spots Identified
- **[MEDIUM] League String Fragmentation in Edge Accounting:** Telemetry splits records between 'Bundesliga' (3W-2L, auto-banned) and 'Germany - Bundesliga' (18W-2L), as well as 'Ligue 1' (9W-4L) and 'France - Ligue 1' (16W-8L). → *Fix:* Enforce strict provider league name canonicalization in syndicate/edge_evolution_engine.js so performance samples and auto-bans map to unified league entities.
- **[LOW] Tight Liquid Headroom Above Floor:** Liquid wallet is GHS 134.49; deploying a single GHS 10 vetted slip leaves GHS 124.49, only GHS 4.49 above the GHS 120.00 liquid floor. → *Fix:* Maintain stake at strictly GHS 10 with max 1 concurrent unfilled slot until slip 960QWE (potential payout GHS 36.18) resolves.

## 4. CLV & Entry-Timing Insight
Cross-sectional data across 206 snapshots confirms the vig cliff: bookmaker margin drops from 5.68% (RTP 0.9432) at 72h+ to 3.83% (RTP 0.9617) inside 30h. Longitudinal paired samples at T_12_24h vs CLOSE stand at 20 pairs (target 25), with close odds showing slight lengthening (+0.0105 average odds delta), confirming that the 1.5h to 30h entry corridor captures peak efficiency without premature vig penalty.

## 5. New Edge Hypotheses to Backtest
- **UEFA Tier-1 Matchday Under 4.0 Dominance** (`SportyBet Alternate Integer Goals (Under 4.0 / Under 5.0) in UEFA Club Competitions`): Empirical league telemetry indicates Champions League (19W-3L, 86.4%), Europa League (21W-4L, 84.0%), and Conference League (15W-2L, 88.2%) have sustained elite survival rates under the 30h vig cliff where integer Under 4.0/5.0 lines offer optimal push-shield protection against high-leverage late-stage variance. *Backtest:* SELECT league, market_name, count(*), sum(case when outcome='WON' then 1 else 0 end) as wins, sum(case when outcome='PUSH' then 1 else 0 end) as pushes, sum(case when outcome='LOST' then 1 else 0 end) as losses FROM settled_legs WHERE league LIKE '%UEFA%' AND market_name IN ('UNDER_4_0', 'UNDER_5_0') GROUP BY league, market_name;
- **Market 101 Disjoint Parlay Asymmetry on Heavy Home Favorites** (`SportyBet Market 101 (Win Both Halves - NO)`): Win Both Halves - NO at 1.01-1.02 exhibits a 99.04% empirical survival rate (103W-1L across 104 legs). Pairing these exclusively across disjoint, uncorrelated fixtures provides compounding yield without introducing match-level multi-leg dependency. *Backtest:* SELECT fixture_id, home_odds, away_odds, survival_rate FROM historical_mkt101 WHERE home_win_both_halves_no_odds BETWEEN 1.01 AND 1.03 AND kickoff_lead_hours <= 30;

## 6. Proposed Code / Rule Upgrades (Requires Verification Before Live Merge)
- **`syndicate/edge_evolution_engine.js`**: Add alias mapping table to canonicalize disparate SportyBet league strings (e.g., 'Germany - Bundesliga' -> 'Bundesliga', 'France - Ligue 1' -> 'Ligue 1') prior to computing league win rates and auto-bans. *(Expected EV impact: Prevents wrongful banning of high-performing cohorts and ensures toxic leagues are comprehensively filtered across all provider string variations.)*

## 7. Next 24h Focus
Monitor resolution of active 50F position 960QWE (full ride, no cashout) and harvest 5 additional paired snapshots in syndicate/clv_odds_tracker.js to reach the 25-pair milestone for longitudinal CLV validation.
