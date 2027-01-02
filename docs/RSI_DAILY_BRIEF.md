# Jac Autonomous Cloud LLM RSI — Daily Quant Brief

- **Generated (UTC):** `2027-01-02T11:38:39.111Z`
- **LLM Brain:** `gemini-flash-lite-latest` (Layer 2 Research — strictly isolated from Layer 1 risk guardrails)
- **Priority Alert:** **`NONE`**

## 1. Live Ground-Truth Snapshot
| Metric | Value |
| :--- | ---: |
| Liquid Wallet | `GHS 152.83` |
| In-Play Capital (3 slips) | `GHS 30.00` |
| Book Equity / All-In Outlay | `GHS 182.83` / `GHS 262.83` |
| All-In Net P&L (ROI) | `GHS -80.00` (`-30.44%`) |
| 3F Push-Shield Record | `15W – 4L` (`+36.45 GHS`, `30.2%` ROI) |
| Empirical Circuit Breaker | `GREEN` (`U4.0` survival `91.7%` on `N=36`) |
| CLV Odds-Drift Database | `752` snapshots · `78/25` longitudinal pairs · Policy `RSI_LONGITUDINAL_NEUTRAL_30H` |
| Shadow Edge Discovery Lab | `177` shadow bets (`54` graded, `123` pending) · Promotion Ready: `NONE` |

## 2. Executive Verdict
Mode-C 3F Integer Push-Shield continues to perform exceptionally well with a 30.16% ROI across 19 settled tickets, leaving our fund at GHS 182.83 book equity against the GHS 262.83 all-in breakeven benchmark. With liquid cash at GHS 152.83 and GHS 30.00 active in 3 vetted tickets, we maintain safe compliance above our GHS 120.00 liquid floor. We will sustain disciplined execution while waiting for shadow lab sample sizes to mature.

## 3. Critical Leaks & Blind Spots Identified
- **[LOW] Shadow Lab Sample Size Maturation:** Shadow lab markets like H2 Over 1.0 show +21.5% paper ROI on N=3 graded bets, but require N>=30 to meet promotion gates. → *Fix:* Continue shadow paper-tracking across m=66 1H AH +1.0, m=88 2H AH +1.0, and m=90 2H U3.0/O1.0 until statistical significance is reached.

## 4. CLV & Entry-Timing Insight
Longitudinal CLV proof (N=78) demonstrates under 0.15% EV drift between 12-24h and close, confirming that our 1.5 to 30-hour pre-kickoff entry window preserves capital velocity without incurring vig penalty.

## 5. New Edge Hypotheses to Backtest
- **First Half Goal Line Unders in Elite Tactical Derbies** (`First Half Over/Under Market (Market ID 68)`): Elite tactical matchups in top European leagues display suppressed first-half variance, offering high survival probability at odds above 1.15. *Backtest:* Query sql repository for H1 under lines across Premier League and Bundesliga fixtures with pre-match odds between 1.15 and 1.25.
- **Late Match Goal Suppression via Second Half Under Three Point Zero** (`Second Half Over/Under Market (Market ID 90)`): Teams leading by a single goal in the second half frequently deploy conservative defensive blocks, protecting the Under 3.0 total line. *Backtest:* Analyze graded shadow bets in family H2_UNDER_3_0 to verify empirical survival rate against Betradar calibration lift.

## 6. Proposed Code / Rule Upgrades (Requires Verification Before Live Merge)
- **`syndicate/autonomous_push_shield.js`**: Refine logging for active ticket monitoring to flag cashout values strictly when >=15x moonshot thresholds are reached. *(Expected EV impact: Zero vig leak compliance and robust adherence to no-cashout rule on 3F slips.)*

## 7. Next 24h Focus
Monitor active tactical vetted slips (DH6G2S, BVF1VE, E1YEC5) through full settlement and evaluate shadow edge lab progression toward N=30 promotion gates.
