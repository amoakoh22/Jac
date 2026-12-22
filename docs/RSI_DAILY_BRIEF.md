# Jac Autonomous Cloud LLM RSI — Daily Quant Brief

- **Generated (UTC):** `2026-12-22T00:33:29.732Z`
- **LLM Brain:** `gemini-3.8-flash` (Layer 2 Research — strictly isolated from Layer 1 risk guardrails)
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
| CLV Odds-Drift Database | `220` snapshots · `23/25` longitudinal pairs · Policy `CROSS_SECTIONAL_VIG_CLIFF_30H` |

## 2. Executive Verdict
All-in P&L stands at -95.34 GHS (-36.27% ROI) with liquid reserves at GHS 167.49, providing a solid GHS 47.49 buffer above the unbreachable GHS 120.00 cash floor. With zero open positions and 50F permanently sunset following the full win of 960QWE (+11.00 GHS), the sole vehicle to reach the GHS 262.83 breakeven target is high-discipline Mode-C 3F Integer Push-Shielding (+21.11 GHS, 29.8% ROI). We are primed to deploy 1-2 vetted GHS 10 tickets inside the empirical <=30h vig-cliff window across verified elite leagues.

## 3. Critical Leaks & Blind Spots Identified
- **[MEDIUM] Stagnant Deployment Capital Idle Deficit:** Liquid wallet is GHS 167.49 with in_play_stake_ghs = 0, leaving GHS 47.49 of usable capital sitting idle while down -95.34 GHS from breakeven. → *Fix:* Ensure syndicate/autonomous_push_shield.js executes vetted midweek Mode-C 3F slips within 1.5h-30h kickoff horizon without artificial staggering.
- **[LOW] Over 2.0 Under-Sampled Push-Shield Exposure:** OVER_2_0 has only N=3 settled legs (1W-1P-1L, 66.7% survival) compared to UNDER_4_0 at N=25 (22W-1P-2L, 92.0% survival). → *Fix:* Enforce strict preference for UNDER_4_0 and UNDER_5_0 lines in 3F ticket construction until OVER_2_0 accumulates >=10 settled legs in high-scoring tiers.

## 4. CLV & Entry-Timing Insight
Cross-sectional data over 220 snapshots proves SportyBet vig drops significantly from 5.69% at T_72H+ (0.9431 RTP) to 3.81%-3.88% inside T_30H (0.9612-0.9620 RTP, with elite EV rate jumping from 0% to ~48-52%). Longitudinal tracking shows T_12_24H currently has 23 paired matches (nearing the 25 threshold), where close odds marginally edge early odds (avg delta -0.0126), validating the current policy of targeting bets 1.5h to 30h pre-match.

## 5. New Edge Hypotheses to Backtest
- **Home Team Total Over 1.0 Integer Push-Shield in Premier League & Bundesliga** (`SportyBet Home Team Total Integer Goals (Over 1.0)`): Elite home favorites in Bundesliga (18W-2L) and Premier League (23W-7L) rarely finish goalless; Over 1.0 refunds on exactly 1 goal (push-shield) and wins on 2+, providing an asymmetric low-variance parlay leg at 1.15-1.28 odds. *Backtest:* Query db_manager.py fixtures for top-5 league home matches priced 1.15-1.30 on Over 1.0 Team Goals over the past 2 seasons; verify push-adjusted survival exceeds 88% and combined 3F parlay EV > 1.06.
- **First Half Goal Line Under 1.5 in UEFA Club Competitions** (`SportyBet 1H Under 1.5 Goals`): UEFA knockout and tight group matches feature tactical conservatism; 1H Under 1.5 offers 1.20-1.32 odds with low first-half tempo across UCL/UEL/UECL where historical performance is 55W-9L (85.9%). *Backtest:* Extract 1H goal distribution across all European competition matches in the database; calculate survival rate and verify vig differential relative to full-match totals.

## 6. Proposed Code / Rule Upgrades (Requires Verification Before Live Merge)
- **`syndicate/autonomous_push_shield.js`**: Add explicit integer line prioritization rule favoring UNDER_4_0 and UNDER_5_0 over OVER_2_0 when both are available at identical EV, capping OVER_2_0 to at most 1 leg per slip until sample N >= 10. *(Expected EV impact: Reduces ticket variance and protects push-shield survival rate around 90%+ based on 92% U4 empirical win/push record.)*

## 7. Next 24h Focus
Scan for 1-2 disjoint Mode-C 3F tickets in priority leagues (Bundesliga, Premier League, UCL/UEL) kicking off within the 1.5h-30h window, and collect the final 2 CLV longitudinal pairs to reach N=25 in T_12_24H.
