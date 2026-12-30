# Jac Autonomous Cloud LLM RSI — Daily Quant Brief

- **Generated (UTC):** `2026-12-30T11:38:06.204Z`
- **LLM Brain:** `gemini-flash-latest` (Layer 2 Research — strictly isolated from Layer 1 risk guardrails)
- **Priority Alert:** **`NONE`**

## 1. Live Ground-Truth Snapshot
| Metric | Value |
| :--- | ---: |
| Liquid Wallet | `GHS 151.52` |
| In-Play Capital (2 slips) | `GHS 20.00` |
| Book Equity / All-In Outlay | `GHS 171.52` / `GHS 262.83` |
| All-In Net P&L (ROI) | `GHS -91.31` (`-34.74%`) |
| 3F Push-Shield Record | `13W – 4L` (`+25.14 GHS`, `24.9%` ROI) |
| Empirical Circuit Breaker | `GREEN` (`U4.0` survival `90.6%` on `N=32`) |
| CLV Odds-Drift Database | `525` snapshots · `65/25` longitudinal pairs · Policy `RSI_LONGITUDINAL_NEUTRAL_30H` |

## 2. Executive Verdict
Net capital deficit remains at GHS -91.31 against the GHS 262.83 all-in breakeven hurdle, with book equity at GHS 171.52 maintaining an adequate GHS 31.52 buffer above the GHS 140 hard floor. Mode-C 3F Integer Push-Shield remains our sole validated compounding engine (13W-4L, +25.14 GHS realized profit, 24.93% ROI, Under 4.0 survival at 90.63%), while two vetted positions (FZLF8R and DQHWRP, 20 GHS total stake) remain live. Recovery to breakeven requires zero unforced vig leaks, letting active positions ride to settlement without premature cashout, and strictly screening candidate legs against integer line filters.

## 3. Critical Leaks & Blind Spots Identified
- **[MEDIUM] Cashout temptation on active tactical slips:** Active slips FZLF8R (10 GHS @ 1.71x, cashout 9.72) and DQHWRP (10 GHS @ 1.69x, cashout 9.77) have offered cashouts reflecting bookmaker vig shaving ~2.5% without any match progression. → *Fix:* Enforce strict TRAP_04 / doctrine ban on sub-15x auto-cashouts; let both slips ride to full settlement.
- **[LOW] Liquid cushion near entry threshold:** Liquid wallet is GHS 151.52, which leaves exactly GHS 31.52 of deployable risk capital before touching the GHS 120.00 liquid cash floor. → *Fix:* Maintain stake sizing at exactly 10 GHS and mid-week slot cap at 2 to prevent breaching the 120 GHS liquid floor during concurrent action.

## 4. CLV & Entry-Timing Insight
Longitudinal odds-drift telemetry across 525 snapshots and 174 matches confirms the 1.5h to 30h entry window is optimal. Across T_12_24h (N=65 pairs, EV delta +0.0004) and T_24_48h (N=64 pairs, EV delta -0.0001), odds drift is statistically indistinguishable from zero, whereas T_48_72h exhibits significant negative EV delta (-0.0103) and higher margins. The 1.5-30h execution corridor maximizes liquidity and minimizes bookmaker overround.

## 5. New Edge Hypotheses to Backtest
- **Asian Handicap Home +1.0 Push-Shield in Tight Defensive Clashes** (`SportyBet Asian Handicap Home (+1.0) on Tier-1 leagues`): Home underdogs receiving +1.0 full integer goal in matches with total lines <= 2.25 exhibit push asymmetry similar to Under 4.0, converting 1-goal losses into full stake refunds while capturing win and draw scenarios at odds between 1.18 and 1.30. *Backtest:* Query historical database in syndicate/db_manager.py for home dogs at +1.0 where pre-match Over/Under 2.5 is priced > 2.05; evaluate push and win rates against closing lines across last 200 matches.

## 6. Proposed Code / Rule Upgrades (Requires Verification Before Live Merge)
- **`syndicate/autonomous_push_shield.js`**: Add an explicit assertion pre-ticket generation checking that (liquid_wallet_ghs - stake_ghs) >= 120.00 to guarantee zero boundary violations of the liquid cash floor. *(Expected EV impact: Prevents catastrophic rejection errors and guards risk floors under high-frequency market polling.)*

## 7. Next 24h Focus
Monitor live resolution of FZLF8R and DQHWRP without manual interference or premature cashout, and maintain queue readiness for weekend Tier-1 fixtures within the 1.5-30h execution window.
