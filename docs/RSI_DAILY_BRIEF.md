# Jac Autonomous Cloud LLM RSI — Daily Quant Brief

- **Generated (UTC):** `2026-12-25T22:52:58.819Z`
- **LLM Brain:** `gemini-flash-latest` (Layer 2 Research — strictly isolated from Layer 1 risk guardrails)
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
| CLV Odds-Drift Database | `289` snapshots · `24/25` longitudinal pairs · Policy `CROSS_SECTIONAL_VIG_CLIFF_30H` |

## 2. Executive Verdict
All-in P&L sits at -95.34 GHS with book equity at 167.49 GHS against the 262.83 GHS breakeven target, holding a 27.49 GHS buffer above the 140.00 GHS hard floor. Active position FV4BXD (10 GHS @ 1.77x) represents disciplined Mode-C execution, which remains verified with a +29.8% ROI (11W-3L) and 92.0% U4.0 survival rate. Compounding to breakeven requires steady execution of vetted 3F slips strictly inside the proven <=30h vig-cliff window while rejecting any 50F resurrection or cashout leaks.

## 3. Critical Leaks & Blind Spots Identified
- **[MEDIUM] Low Sample on Push-Shield Over 2.0 Market:** OVER_2_0 has only N=3 settled legs (1W-1P-1L, 66.7% survival) compared to UNDER_4_0 at N=25 (92.0% survival). → *Fix:* Ensure candidate selection engines in syndicate/autonomous_push_shield.js do not over-weight OVER_2_0 legs until sample reaches >=15 settled outcomes, favoring proven UNDER_4_0 lines.
- **[LOW] Exposure Stagnation Near Equity Floor Buffer:** Liquid cash is 157.49 GHS with 1 active ticket (10 GHS), leaving 17.49 GHS above the 140.00 GHS hard equity floor. → *Fix:* Maintain single ticket cap at 10 GHS and maximum 2-3 disjoint slots to prevent drawdown brake violation while allowing compounding momentum.

## 4. CLV & Entry-Timing Insight
Cross-sectional data over 289 snapshots shows SportyBet RTP improves dramatically from 0.9452 at T_72H+ (5.48% vig) to 0.9613-0.9620 inside T<=48h (3.8% vig), with elite EV leg frequency peaking at 45.45% in the T_2_6H window. Longitudinal tracking has reached 24 paired observations in T_12_24H and 41 in T_2_6H, demonstrating minimal negative drift (-0.0046 odds delta), confirming entry between 2h and 24h prior to kickoff captures optimal pricing efficiency.

## 5. New Edge Hypotheses to Backtest
- **Home Team Total Over 1.0 Integer Push-Shield on Dominant Tier-1 Hosts** (`SportyBet Home Team Total Over 1.0 (Integer Push-Shield)`): Tier-1 home favorites (Premier League, Bundesliga) scoring 0 goals occurs in <9% of home matches; a single goal guarantees a push (1.0x refund) while 2+ goals secures odds typically in the 1.15-1.28 band, mirroring Under 4.0 asymmetry with low blowout risk. *Backtest:* Query historical fixture database for top-5 league home favorites (closing 1X2 odds <= 1.45) across the last 3 seasons; evaluate exact frequency of 0 goals (loss), 1 goal (push), and 2+ goals (win) against closing TT Over 1.0 odds to compute net edge.

## 6. Proposed Code / Rule Upgrades (Requires Verification Before Live Merge)
- **`syndicate/clv_odds_tracker.js`**: Add automatic longitudinal trigger to emit a log alert when the T_12_24H paired sample reaches >=25 matches to formalize optimal window validation. *(Expected EV impact: Accelerates data-driven transition from 30h upper bound to tighter matchday execution window, minimizing margin leak by ~0.2-0.5% EV.)*

## 7. Next 24h Focus
Monitor settlement of active slip FV4BXD without triggering auto-cashout, and log the 25th paired longitudinal CLV observation to finalize the 12-24h market efficiency audit.
