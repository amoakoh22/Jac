# Jac Autonomous Cloud LLM RSI — Daily Quant Brief

- **Generated (UTC):** `2026-12-21T09:38:00.634Z`
- **LLM Brain:** `gemini-3.8-flash` (Layer 2 Research — strictly isolated from Layer 1 risk guardrails)
- **Priority Alert:** **`MEDIUM`**

## 1. Live Ground-Truth Snapshot
| Metric | Value |
| :--- | ---: |
| Liquid Wallet | `GHS 134.49` |
| In-Play Capital (2 slips) | `GHS 22.00` |
| Book Equity / All-In Outlay | `GHS 156.49` / `GHS 262.83` |
| All-In Net P&L (ROI) | `GHS -106.34` (`-40.46%`) |
| 3F Push-Shield Record | `11W – 3L` (`+21.11 GHS`, `29.8%` ROI) |
| Empirical Circuit Breaker | `GREEN` (`U4.0` survival `92.0%` on `N=25`) |
| CLV Odds-Drift Database | `210` snapshots · `20/25` longitudinal pairs · Policy `CROSS_SECTIONAL_VIG_CLIFF_30H` |

## 2. Executive Verdict
The syndicate sits at an all-in deficit of -106.34 GHS (-40.46% ROI) against the GHS 262.83 breakeven threshold, with liquid wallet (GHS 134.49) safely GHS 14.49 above the GHS 120.00 cash floor. Mode-C 3F Integer Push-Shield remains our sole validated profit engine, delivering +GHS 21.11 profit (+29.8% ROI, 78.6% ticket win rate, 92.0% Under 4.0 survival on N=25). Compounding back to breakeven requires strictly riding 960QWE to full settlement without premature cashout vig leak, while deploying liquid buffer into vetted 3F push-shield tickets within the <=30h vig cliff.

## 3. Critical Leaks & Blind Spots Identified
- **[MEDIUM] Sub-optimal Cash Buffer Bottleneck:** Liquid wallet is GHS 134.49 with a hard floor of GHS 120.00, permitting exactly one GHS 10 ticket (remaining liquid would be GHS 124.49) before hitting the floor brake. → *Fix:* Enforce strict single-ticket execution (max 1 active midweek slot) until 960QWE settles or current liquid cash surpasses GHS 140.00, preventing accidental rejection spikes.
- **[HIGH] Temptation of 960QWE Cashout:** Active 50F slip 960QWE currently offers GHS 33.00 cashout on GHS 22.00 staked (potential GHS 36.18 payout), but doctrine mandates hold to settlement. → *Fix:* Maintain zero-cashout invariant; taking GHS 33.00 surrenders GHS 3.18 in expected edge on surviving legs and violates TRAP_05 sub-15x full-ride rule.

## 4. CLV & Entry-Timing Insight
Cross-sectional data across 210 snapshots unequivocally confirms the vig cliff: two-way vig collapses from 5.71% at T_72H_PLUS (RTP 0.9429) to ~3.8% inside T_24_48H (RTP 0.9612) and T_12_24H (RTP 0.9618). In longitudinal paired tracking against close, T_12_24H holds 20 pairs (target >= 25 pairs). Early-vs-close odds deltas remain minimal (-0.0105 odds delta), showing market stability, but elite EV density spikes to 52.0% in T_24_48H and 41.7% in T_12_24H, validating our current 1.5h-30h entry policy window.

## 5. New Edge Hypotheses to Backtest
- **Clean Sheet Away Team No (Opponent Team Total Over 0.5) in Bundesliga/Championship** (`Away Clean Sheet = No (Home Team Total Over 0.5) priced between 1.14 and 1.25`): High-scoring leagues like Bundesliga and Championship feature heavy home scoring rates (>81% matches feature home goals). When combined with integer under 4.0/5.0 push shields, this market offers low variance decorrelated legs. *Backtest:* Query historical database in syndicate/db_manager.py for home team goals >= 1 in Bundesliga & Championship across 2024-2026 seasons to verify survival rate >= 85% at odds >= 1.18.
- **First Half Asian Total Under 2.0 Integer Shield** (`1st Half Total Under 2.0 (Push on exactly 2 goals, win on 0 or 1)`): Tier-1 European clashes average <1.2 goals in 1H. An Under 2.0 integer line provides complete push defense against high-variance late first-half goals, converting near-miss losses into capital preservations. *Backtest:* Filter historical SportyBet match data in closed_loop_learner.py for 1H totals across UEFA Champions League and Premier League matches to test if survival + push rate exceeds 94% at odds >= 1.15.

## 6. Proposed Code / Rule Upgrades (Requires Verification Before Live Merge)
- **`syndicate/autonomous_push_shield.js`**: Enforce dynamic midweek concurrency restriction: if liquid_wallet_ghs - stake_ghs < 125, restrict concurrent active tickets to 1 regardless of max_slots_midweek. *(Expected EV impact: Prevents failed placement transactions and preserves inviolable GHS 120 liquid cash floor under marginal buffer conditions.)*
- **`syndicate/heuristics_engine.js`**: Add candidate selector for 'Away Team Clean Sheet = No' in priority leagues as an exploratory low-vig test market when integer totals offer sub-threshold EV. *(Expected EV impact: Expands qualified leg inventory during low-volume midweek slates while maintaining expected survival > 85%.)*

## 7. Next 24h Focus
Hold active 50F ticket 960QWE to full settlement without cashout, and accumulate the remaining 5 longitudinal CLV snapshot pairs in the T_12_24H window to reach the N=25 threshold.
