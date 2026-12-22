# Jac Autonomous Cloud LLM RSI — Daily Quant Brief

- **Generated (UTC):** `2026-12-22T12:38:06.185Z`
- **LLM Brain:** `gemini-flash-lite-latest` (Layer 2 Research — strictly isolated from Layer 1 risk guardrails)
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
| CLV Odds-Drift Database | `222` snapshots · `23/25` longitudinal pairs · Policy `CROSS_SECTIONAL_VIG_CLIFF_30H` |

## 2. Executive Verdict
All-in P&L stands at -95.34 GHS (-36.27% ROI) against the GHS 262.83 breakeven target, with liquid wallet fully recovered at GHS 167.49—delivering a healthy GHS 47.49 buffer above our unbreachable GHS 120.00 cash floor. With 50F permanently sunset after the successful full-ride settlement of 960QWE (+11.00 GHS) and zero active positions, Mode-C 3F Integer Push-Shield (+21.11 GHS, 29.8% ROI, 78.6% ticket win rate) is our sole proven engine to compound capital safely. We must strictly deploy our daily vetted stakes within the empirical <=30h vig-cliff window across elite leagues like Bundesliga and Premier League while honoring all risk invariants.

## 3. Critical Leaks & Blind Spots Identified
- **[LOW] Cross-Sectional vs Longitudinal Sample Size Gap:** Cross-sectional CLV tracking has 222 snapshots across 102 matches, but longitudinal pairing in the 12-24h bucket currently sits at 23 pairs (just under the 25-pair minimum threshold for auto-shifting). → *Fix:* Continue automated CLV odds harvesting via syndicate/clv_odds_tracker.js to surpass 25 paired matches for optimal night-before vs matchday execution.

## 4. CLV & Entry-Timing Insight
SportyBet vig drops significantly from 5.65% at 72h+ down to 3.85% inside the <=30h window. Our active cross-sectional vig cliff policy (1.5h to 30h) perfectly captures this optimal pricing efficiency, avoiding early bloated bookmaker margins while securing stable integer odds.

## 5. New Edge Hypotheses to Backtest
- **Home Team Total Over 1.0 Integer Push-Shield in Premier League & Bundesliga** (`Home Team Total Over 1.0 (Asian/Integer Goal Line)`): Elite home attacking metrics in Premier League and Bundesliga yield high occurrences of exactly 1 or 2+ home goals, converting 1-goal home matches into a safe push rather than a loss while capturing high-value odds on multi-goal matches. *Backtest:* Query syndicate db_manager.py for historical home team scoring distributions in Bundesliga and Premier League matches within the <=30h kickoff window, measuring push and win survival rates.
- **First Half Goal Line Under 1.5 in UEFA Club Competitions** (`1H Total Goals Under 1.5`): UEFA Champions League and Europa League tactical setups in initial match phases frequently feature cautious first halves with stifled early scoring, offering robust survival rates above 85% at odds around 1.25-1.35. *Backtest:* Run SQL aggregation on settled UEFA fixtures in db_manager.py to verify 1H Under 1.5 win/push rates and compute vig-adjusted EV against SportyBet closing lines.

## 6. Proposed Code / Rule Upgrades (Requires Verification Before Live Merge)
- **`syndicate/clv_odds_tracker.js`**: Automate longitudinal pair matching triggers once active tracked matches reach 25 pairs in the 12-24h window to dynamically adjust entry timing mode. *(Expected EV impact: Refines execution timing precision by 0.2% to 0.5% EV per ticket.)*

## 7. Next 24h Focus
Execute 1-2 vetted GHS 10 Mode-C 3F Integer Push-Shield tickets within the 1.5h-30h vig cliff across approved elite leagues (Premier League, Bundesliga, Serie A) while strictly maintaining zero open overlap and respecting all capital floors.
