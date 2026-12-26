# Jac Autonomous Cloud LLM RSI — Daily Quant Brief

- **Generated (UTC):** `2026-12-26T11:08:11.408Z`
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
| CLV Odds-Drift Database | `328` snapshots · `27/25` longitudinal pairs · Policy `RSI_LONGITUDINAL_NEUTRAL_30H` |

## 2. Executive Verdict
All-in P&L remains static at -95.34 GHS with book equity at 167.49 GHS against the 262.83 GHS breakeven target, retaining a 27.49 GHS safety margin above the 140.00 GHS hard floor. Active tactical vetted position FV4BXD (10 GHS @ 1.77x) carries our proven Mode-C edge (11W-3L, +29.8% ROI, 92% U4.0 survival) and must ride without cashout intervention. Sustained capital velocity via clean, disjoint 3F slips within the empirical 1.5-30h kickoff window remains the only mathematical path to closing the 95.34 GHS deficit.

## 3. Critical Leaks & Blind Spots Identified
- **[MEDIUM] Low Capital Velocity and Single Slip Bottleneck:** Only 1 position active (FV4BXD, 10 GHS stake) with 157.49 GHS sitting idle in liquid cash, well above the 120 GHS liquid floor and 140 GHS hard floor. → *Fix:* Deploy up to 2-3 disjoint tactical vetted slots over the weekend as permitted by doctrine, utilizing 20-30 GHS total deployed stake without violating single-ticket 12% equity cap (~20.09 GHS max per slip).
- **[LOW] Cashout Leak Temptation on Running Position FV4BXD:** FV4BXD cashout value is currently 9.47 GHS on a 10.00 GHS stake (total odds 1.77x). → *Fix:* Enforce strict TRAP_04 / doctrine compliance: zero auto-cashouts on sub-15x Mode-C 3F push-shield slips to avoid giving away bookmaker vig.

## 4. CLV & Entry-Timing Insight
Longitudinal odds-drift analysis across 127 unique matches (N=27 for 12-24h vs Close, N=44 for 2-6h vs Close) shows delta EV is negligible (+0.03% to +0.06%), with two-way RTP holding steady at ~96.1%. Early entries beyond 48h show inferior EV (0.9744 vs 0.9831 at close), confirming that the current policy window of 1.5h to 30.0h avoids the vig cliff while maximizing market liquidity and pricing stability.

## 5. New Edge Hypotheses to Backtest
- **Away Team Total Under 1.0 Integer Push-Shield Against Elite Defensive Hosts** (`SportyBet Away Team Total Integer Line (Away Under 1.0 Goals)`): Tier-1 home favorites with strong defensive records (e.g., Premier League and Serie A top-4) concede zero goals at high frequencies (>50%), with exactly 1 goal triggering a push shield, minimizing outright loss probability and yielding odds between 1.18 and 1.30. *Backtest:* Query historical settled match data in SQLite/quant db for Tier-1 home teams with xGA < 0.90 per home match; test profit factor and push frequency for Away Under 1.0 across the last 3 seasons.

## 6. Proposed Code / Rule Upgrades (Requires Verification Before Live Merge)
- **`syndicate/heuristics_engine.js`**: Incorporate automated check to prevent duplicate team selection across concurrent tickets to ensure 100% disjoint exposure across Mode-C slips. *(Expected EV impact: Eliminates correlated variance risk, preventing joint drawdown spikes across open slips.)*

## 7. Next 24h Focus
Monitor FV4BXD settlement to full term without cashout leak, and scan weekend fixtures across prioritized leagues (EPL, LaLiga, Serie A, Bundesliga) to queue disjoint 3F push-shield slips within the 1.5h-30h kickoff window.
