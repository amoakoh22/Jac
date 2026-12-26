# Jac Autonomous Cloud LLM RSI — Daily Quant Brief

- **Generated (UTC):** `2026-12-26T12:59:28.720Z`
- **LLM Brain:** `gemini-3.8-flash` (Layer 2 Research — strictly isolated from Layer 1 risk guardrails)
- **Priority Alert:** **`NONE`**

## 1. Live Ground-Truth Snapshot
| Metric | Value |
| :--- | ---: |
| Liquid Wallet | `GHS 157.49` |
| In-Play Capital (1 slips) | `GHS 10.00` |
| Book Equity / All-In Outlay | `GHS 167.49` / `GHS 262.83` |
| All-In Net P&L (ROI) | `GHS -95.34` (`-36.27%`) |
| 3F Push-Shield Record | `11W – 3L` (`+21.11 GHS`, `29.8%` ROI) |
| Empirical Circuit Breaker | `GREEN` (`U4.0` survival `92.0%` on `N=25`) |
| CLV Odds-Drift Database | `329` snapshots · `27/25` longitudinal pairs · Policy `RSI_LONGITUDINAL_NEUTRAL_30H` |

## 2. Executive Verdict
All-in P&L remains at -95.34 GHS with equity at 167.49 GHS against the 262.83 GHS breakeven target, backed by a 27.49 GHS buffer over the 140.00 GHS hard equity floor. Mode-C 3F Integer Push-Shield remains our proven compounding vehicle (+29.8% ROI, 11W-3L, 92.0% U4.0 survival across N=25), with active slip FV4BXD (10 GHS @ 1.77x) correctly held to full maturity. Compounding out of the 95.34 GHS deficit demands strict continuation of disjoint 3F tickets within the empirically verified 1.5h to 30h vig-cliff window without cashout attrition.

## 3. Critical Leaks & Blind Spots Identified
- **[MEDIUM] Cashout temptation on active slip FV4BXD:** Slip FV4BXD currently displays a SportyBet cashout offer of 9.15 GHS on a 10.00 GHS stake (negative expected value buyback with bookmaker margin haircut). → *Fix:* Strictly enforce the Immutable Core Doctrine rule banning auto-cashout on Mode-C 3F push-shield slips (<15x total odds) to avoid leaking vig back to the house.
- **[LOW] Low sample size on OVER_2_0 and UNDER_5_0 markets:** OVER_2_0 has N=3 (1W-1P-1L, 66.7% survival) and UNDER_5_0 has N=6 (4W-1P-1L, 83.3% survival), compared to UNDER_4_0 at N=25 (92.0% survival). → *Fix:* Maintain UNDER_4_0 as the mandatory primary anchor (>=2 legs per 3F ticket) until OVER_2_0 and UNDER_5_0 reach at least N=15 settled legs.

## 4. CLV & Entry-Timing Insight
Longitudinal CLV tracking across 329 snapshots and 127 unique matches confirms minimal EV decay (-0.0004 to +0.0006) between 1.5h and 30h pre-match, whereas fixtures beyond 48h exhibit significant vig expansion (RTP drops from 96.1% to 94.5% at T_72H+). The empirical 1.5h-30h window remains fully validated for capital velocity and pricing efficiency.

## 5. New Edge Hypotheses to Backtest
- **First Half Under 1.5 Integer-Equivalent (Asian Under 1.5) in Defensive Mid-Table Clashes** (`SportyBet 1st Half Total Goals - Under 1.5 (or Under 1.0 Asian when offered) in Tier-1 leagues`): Tier-1 European clashes between defensively structured mid-table teams exhibit first-half goal rates below 0.85 per match, creating potential positive expectation at odds >= 1.25 with lower correlation to late-game red cards or frantic garbage-time scoring. *Backtest:* Query historical odds and half-time settlement data from db_manager.py for Premier League, Serie A, and LaLiga matches over the past 24 months, filtering for matches where Full-Time Under 2.5 was priced between 1.65 and 1.95, measuring HT Under 1.5 survival rate and realized closing line EV.

## 6. Proposed Code / Rule Upgrades (Requires Verification Before Live Merge)
- **`syndicate/autonomous_push_shield.js`**: Enforce that at least 2 out of 3 legs in any generated Mode-C ticket must be UNDER_4_0 until UNDER_5_0 and OVER_2_0 each achieve N >= 15 settled empirical observations. *(Expected EV impact: Stabilizes ticket survival rate near the empirically verified 92.0% U4.0 level while continuing to collect sample on secondary integer lines without excess variance.)*

## 7. Next 24h Focus
Monitor slip FV4BXD to full settlement with zero manual cashout intervention, and deploy next qualifying disjoint Mode-C 3F ticket (10 GHS stake) from approved priority leagues within the 1.5h-30h kickoff horizon.
