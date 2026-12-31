# Jac Autonomous Cloud LLM RSI — Daily Quant Brief

- **Generated (UTC):** `2026-12-31T10:02:24.233Z`
- **LLM Brain:** `gemini-3-flash-preview` (Layer 2 Research — strictly isolated from Layer 1 risk guardrails)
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
| CLV Odds-Drift Database | `589` snapshots · `73/25` longitudinal pairs · Policy `RSI_LONGITUDINAL_NEUTRAL_30H` |
| Shadow Edge Discovery Lab | `58` shadow bets (`0` graded, `58` pending) · Promotion Ready: `NONE` |

## 2. Executive Verdict
Mode-C 3F Integer Push-Shield remains our only verified compounding engine, delivering a robust 30.16% ROI and narrowing the breakeven gap to GHS 80.00. We are currently GHS 42.83 above the hard equity floor, allowing for continued tactical execution without risk-floor violation. The path to GHS 262.83 requires approximately 8-10 successful 1.70x cycles while maintaining the current 79% win rate.

## 3. Critical Leaks & Blind Spots Identified
- **[MEDIUM] O2.0 Sample Deficiency:** n=3 for OVER_2_0 market vs n=36 for UNDER_4_0 → *Fix:* Prioritize O2.0 legs in shadow_edge_lab to validate survival rates before increasing weight in live Mode-C slips.
- **[HIGH] Half-Line Vig Leak Risk:** Verified platform facts confirm 4.6%-5.0% vig on m=19/20 half-lines → *Fix:* Hard-code a rejection filter in autonomous_push_shield.js for any market_id 19 or 20 to prevent accidental high-vig exposure.

## 4. CLV & Entry-Timing Insight
Longitudinal data (N=73) confirms the 12-24H window as the optimal entry point, showing an elite EV percentage of 32.47% and negligible (-0.001) odds drift relative to closing. This validates our RSI_LONGITUDINAL_NEUTRAL_30H policy as the peak efficiency zone for capital velocity.

## 5. New Edge Hypotheses to Backtest
- **H1 Asian Handicap +1.0 Defensive Anchor** (`Market 66 (1st Half Asian Handicap +1.0)`): Shadow lab data shows 0.9652 RTP, significantly higher than standard 1x2 markets, providing a push-shield on the most common 1-0/0-1 half-time scores. *Backtest:* SQL query on shadow_edge_lab graded results for market_id 66 where home/away dog is +1.0; target survival > 88%.
- **H2 Under 3.0 Late-Game Shield** (`Market 90 (2nd Half Over/Under 3.0)`): Historical Tier-1 survival at 90.6% and 0.9615 RTP; provides a deep buffer against late-game variance in high-scoring matches. *Backtest:* Cross-reference market_id 90 survival against matches where FT score was > 4.5 to see if H2 U3.0 preserved the push.

## 6. Proposed Code / Rule Upgrades (Requires Verification Before Live Merge)
- **`syndicate/autonomous_push_shield.js`**: Add market_id 66 and 88 to allowed_integer_markets once shadow_edge_lab grades reach N=30. *(Expected EV impact: Increase in available +EV legs by 15% without increasing vig leak.)*

## 7. Next 24h Focus
Execute 2-3 Mode-C 3F cycles within the 12-24h window. Monitor shadow_edge_lab for first batch of graded results on H1 AH +1.0.
