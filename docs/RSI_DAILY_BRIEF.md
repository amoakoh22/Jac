# Jac Autonomous Cloud LLM RSI — Daily Quant Brief

- **Generated (UTC):** `2026-12-31T14:30:28.178Z`
- **LLM Brain:** `gemini-3.8-flash` (Layer 2 Research — strictly isolated from Layer 1 risk guardrails)
- **Priority Alert:** **`MEDIUM`**

## 1. Live Ground-Truth Snapshot
| Metric | Value |
| :--- | ---: |
| Liquid Wallet | `GHS 182.83` |
| In-Play Capital (0 slips) | `GHS 0.00` |
| Book Equity / All-In Outlay | `GHS 182.83` / `GHS 262.83` |
| All-In Net P&L (ROI) | `GHS -80.00` (`-30.44%`) |
| 3F Push-Shield Record | `15W – 4L` (`+36.45 GHS`, `30.2%` ROI) |
| Empirical Circuit Breaker | `GREEN` (`U4.0` survival `91.7%` on `N=36`) |
| CLV Odds-Drift Database | `601` snapshots · `73/25` longitudinal pairs · Policy `RSI_LONGITUDINAL_NEUTRAL_30H` |
| Shadow Edge Discovery Lab | `58` shadow bets (`0` graded, `58` pending) · Promotion Ready: `NONE` |

## 2. Executive Verdict
Mode-C 3F Integer Push-Shield continues to compound reliably (+36.45 GHS, 30.16% ROI, 78.95% win rate), reducing the all-in net deficit to -80.00 GHS against the 262.83 GHS breakeven target. Liquid equity stands at 182.83 GHS, comfortably maintaining a 42.83 GHS buffer above the 140.00 GHS hard floor, but capital is currently idle with 0 active positions in play. Closing the remaining 80.00 GHS gap requires executing 8 to 11 consecutive 10 GHS Mode-C vetted cycles without introducing unvetted edge drift.

## 3. Critical Leaks & Blind Spots Identified
- **[MEDIUM] Zero In-Play Capital Velocity Lag:** in_play_stake_ghs is 0.00 GHS while liquid wallet holds 182.83 GHS, leaving capital unallocated despite GREEN circuit breaker and favorable 1.5-30h entry horizons. → *Fix:* Ensure autonomous_push_shield.js scans upcoming priority league fixtures to queue eligible vetted 10 GHS Mode-C tickets within the 35 GHS daily vetted limit.
- **[LOW] Shadow Edge Lab Pending Settlement Stagnation:** 58 shadow bets recorded across 8 low-vig families remain 100% pending (0 graded), preventing empirical progress toward the N>=30 promotion threshold. → *Fix:* Automate fixture grading reconciliation in shadow_edge_lab.js post-match to begin scoring paper ROI and empirical calibration lift.

## 4. CLV & Entry-Timing Insight
Longitudinal odds-drift analysis across N=73 paired matches in the 12-24h window proves near-zero EV drift (+0.03% EV delta) relative to close, confirming that the current 1.5h to 30h window captures mature liquidity without premature line penalties. Conversely, T_48_72H snapshots carry a -1.11% EV disadvantage (0.9741 vs 0.9818) and higher vig (94.8% RTP), confirming that entries earlier than 30h remain mathematically suboptimal.

## 5. New Edge Hypotheses to Backtest
- **First Half Asian Handicap +1.0 Underdog Fortress in Cross-Tier Midweek Fixtures** (`SportyBet m=66 (1st Half Asian Handicap +1.0)`): Shadow Edge Lab data indicates m=66 operates at the highest 2-way RTP on the platform (0.9621 average, up to 0.9652 in Tier-1), with an 89.1%-91.3% historical survival rate in Dec 2026. A +1.0 first-half shield cushions an underdog that concedes exactly one goal by pushing rather than losing, offering asymmetric survival at odds between 1.15 and 1.22. *Backtest:* Query shadow_edge_lab tracking database once pending m=66 samples grade, evaluating conditional survival rate and paper ROI across >=30 matches against the 85.3% breakeven requirement.
- **Second Half Asian Handicap +1.0 Home Push Protection in Stretched Second Halves** (`SportyBet m=88 (2nd Half Asian Handicap +1.0)`): Second half handicap markets exhibit tight 3.9% vig (0.9610 RTP) and Dec 2026 historical survival of 83.3%-85.5% at average odds of 1.226. Home underdogs trailing or level at half-time experience tactical game-state urgency, making a full +1.0 second-half goal buffer resilient against blowout risk. *Backtest:* Analyze historical Tier-1 second-half goal differentials for home underdogs where m=88 (+1.0) odds fell in the 1.18-1.25 band, calculating push-adjusted yield over a minimum 50-game sample.

## 6. Proposed Code / Rule Upgrades (Requires Verification Before Live Merge)
- **`syndicate/shadow_edge_lab.js`**: Implement auto-reconciliation loop to fetch final scores for completed matches, transitioning shadow bets from pending to graded and computing empirical ROI. *(Expected EV impact: Accelerates edge discovery and statistical validation for candidate markets (m=66, m=88) to reach the promotion gate without capital risk.)*
- **`syndicate/autonomous_push_shield.js`**: Add telemetry warning when liquid cash exceeds 160 GHS and zero in-play positions exist during active European matchday windows. *(Expected EV impact: Prevents idle bankroll drag and maintains optimal capital turnover toward the 262.83 GHS breakeven target.)*

## 7. Next 24h Focus
Execute match result grading for the 58 pending Shadow Edge Lab slips, and queue vetted Mode-C 3F Push-Shield tickets across upcoming priority league fixtures to resume capital compounding from GHS 182.83 toward GHS 262.83.
