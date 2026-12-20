# Jac Autonomous Cloud LLM RSI — Daily Quant Brief

- **Generated (UTC):** `2026-12-20T02:52:20.014Z`
- **LLM Brain:** `gemini-3.8-flash` (Layer 2 Research — strictly isolated from Layer 1 risk guardrails)
- **Priority Alert:** **`MEDIUM`**

## 1. Live Ground-Truth Snapshot
| Metric | Value |
| :--- | ---: |
| Liquid Wallet | `GHS 120.32` |
| In-Play Capital (4 slips) | `GHS 52.00` |
| Book Equity / All-In Outlay | `GHS 172.32` / `GHS 262.83` |
| All-In Net P&L (ROI) | `GHS -90.51` (`-34.44%`) |
| 3F Push-Shield Record | `10W – 3L` (`+16.94 GHS`, `27.8%` ROI) |
| Empirical Circuit Breaker | `GREEN` (`U4.0` survival `90.9%` on `N=22`) |
| CLV Odds-Drift Database | `131` snapshots · `0/25` longitudinal pairs · Policy `CROSS_SECTIONAL_VIG_CLIFF_30H` |

## 2. Executive Verdict
The syndicate sits at an all-in deficit of -90.51 GHS (-34.44% ROI) with liquid wallet (120.32 GHS) parked exactly 0.32 GHS above the unbreachable 120.00 GHS floor. With GHS 52 locked in play across 4 active tickets, all new capital deployment is strictly constrained by cash-floor mechanics until returns settle. Breakeven at 262.83 GHS requires letting active positions ride to full settlement while harvesting positive EV under the 30h vig cliff.

## 3. Critical Leaks & Blind Spots Identified
- **[HIGH] Razor-Thin Liquid Cash Clearance:** Liquid wallet is 120.32 GHS against the immutable liquid floor of 120.00 GHS; available deployable buffer is 0.32 GHS while in-play stake is 52.00 GHS. → *Fix:* Enforce strict deployment pause until active tickets (9GN6HW, 922C2U, 960QWE) settle and reconstitute liquid cash above the operational minimum stake threshold.
- **[MEDIUM] Longitudinal Close CLV Data Scarcity:** 0 paired longitudinal matches tracked for T_12_24H, T_24_48H, and T_48_72H against close; only 19 total paired observations exist (17 in T_2_6H, 2 in T_6_12H). → *Fix:* Maintain automated cron tracking in syndicate/clv_odds_tracker.js to log closing odds at match kickoff to build the minimum 25 paired samples required for data-backed entry window shifts.

## 4. CLV & Entry-Timing Insight
Cross-sectional data firmly proves a sharp vig cliff: two-way RTP improves from 94.36% at T_72H+ (5.64% vig) to 96.10%-96.19% within 30 hours (3.81%-3.90% vig), while elite EV share jumps from 0% to >56%. However, longitudinal CLV data vs closing odds remains too sparse (n=19 total pairs, n=0 in 12-24h window) to empirically differentiate whether 2-6h matchday execution beats 12-24h night-before pricing.

## 5. New Edge Hypotheses to Backtest
- **Championship and LaLiga Isolated Push-Shield Boost** (`SportyBet Integer Totals (Under 4.0, Under 5.0) in England Championship & Spain LaLiga`): Empirical league telemetry indicates England Championship (17W-2L, 89.5% win rate) and LaLiga (8W-1L, 88.9% win rate) display superior structural under-trend resilience compared to broader league averages, reducing push/loss probability while clearing the 1.65x parlay target. *Backtest:* Query settled tickets database in syndicate/db_manager.py: SELECT league, COUNT(*), SUM(CASE WHEN status='WON' THEN 1 ELSE 0 END) FROM ticket_legs WHERE market IN ('UNDER_4_0', 'UNDER_5_0') GROUP BY league HAVING COUNT(*) >= 10.
- **Sub-30h Lead Window EV Maximization** (`Dynamic entry gating between 1.5h and 12h kickoff horizon on Under 4.0 lines`): Empirical snapshot telemetry reveals T_6_12H yields the peak average U4 EV (0.9857) and highest proportion of elite EV lines (63.64%), outperforming T_0_2H (0.9824 EV, 30.43% elite) and avoiding pre-match margin compression. *Backtest:* Analyze clv_odds_tracker snapshots in syndicate/clv_odds_tracker.js: calculate mean EV and closing line drift grouped by 6h lead buckets across all matches with n >= 50 completed settlements.

## 6. Proposed Code / Rule Upgrades (Requires Verification Before Live Merge)
- **`syndicate/clv_odds_tracker.js`**: Add an automated paired closing-odds logger that triggers at exact kickoff time (T_0) for any fixture monitored in early snapshots (T_12_24H, T_6_12H) to resolve the longitudinal sample deficiency. *(Expected EV impact: Accelerates reaching the 25-pair threshold required to statistically prove whether T_6_12H or T_0_2H yields superior CLV beat rates.)*

## 7. Next 24h Focus
1. Monitor pending slips 9GN6HW, 922C2U, and 960QWE to 100% settlement without premature cashout, tracking leg-level outcomes. 2. Accumulate paired longitudinal kickoff snapshots in clv_odds_tracker.js to expand the paired sample toward the n=25 auto-shift gate.
