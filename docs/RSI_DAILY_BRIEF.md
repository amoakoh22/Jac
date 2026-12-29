# Jac Autonomous Cloud LLM RSI — Daily Quant Brief

- **Generated (UTC):** `2026-12-29T14:59:30.903Z`
- **LLM Brain:** `gemini-flash-lite-latest` (Layer 2 Research — strictly isolated from Layer 1 risk guardrails)
- **Priority Alert:** **`NONE`**

## 1. Live Ground-Truth Snapshot
| Metric | Value |
| :--- | ---: |
| Liquid Wallet | `GHS 171.52` |
| In-Play Capital (1 slips) | `GHS 10.00` |
| Book Equity / All-In Outlay | `GHS 181.52` / `GHS 262.83` |
| All-In Net P&L (ROI) | `GHS -81.31` (`-30.94%`) |
| 3F Push-Shield Record | `13W – 3L` (`+35.14 GHS`, `38.7%` ROI) |
| Empirical Circuit Breaker | `GREEN` (`U4.0` survival `93.1%` on `N=29`) |
| CLV Odds-Drift Database | `485` snapshots · `48/25` longitudinal pairs · Policy `RSI_LONGITUDINAL_NEUTRAL_30H` |

## 2. Executive Verdict
Book equity is currently GHS 181.52 with an active GHS 10 tactical ticket (8JVCLZ), leaving an all-in net deficit of -81.31 GHS against the GHS 262.83 breakeven target. Mode-C 3F Integer Push-Shield maintains an outstanding 81.25% ticket win rate (13W-3L, +35.14 GHS realized profit, 38.68% ROI) and a 93.1% Under 4.0 survival rate. We will continue compounding exclusively through disciplined Mode-C 3F execution while respecting all risk floors and no-cashout mandates.

## 3. Critical Leaks & Blind Spots Identified
- **[LOW] Stale Horizon / Kickoff Lead Drift Risk:** 48 paired CLV snapshots show minimal EV drift (<0.15%) between 12-24h and close, but straying outside the 1.5h-30h window risks liquidity and vig cliffs. → *Fix:* Enforce strict adherence to the 1.5h to 30h kickoff lead window to maximize capital velocity without entering high-vig closing zones.

## 4. CLV & Entry-Timing Insight
Longitudinal CLV research (N=48 paired matches) proves minimal EV drift (<0.15%) between the 12-24h window and kickoff close. Maintaining the 1.5h to 30h entry window optimally balances execution liquidity with vig avoidance.

## 5. New Edge Hypotheses to Backtest
- **First Half Asian Total Under 2.0 Integer Push-Shield** (`First Half Asian Total Under 2.0 in Top-4 Leagues and Bundesliga`): Early-game tactical probing in elite leagues frequently results in scoreless or single-goal first halves, providing high survival rates and favorable integer push-shield protection. *Backtest:* Query settled fixture datasets for 1H U2.0 outcomes across Premier League, LaLiga, Bundesliga, and Serie A to calculate exact push frequencies and EV yield.

## 6. Proposed Code / Rule Upgrades (Requires Verification Before Live Merge)
- **`syndicate/autonomous_push_shield.js`**: Refine fixture filtering logic to ensure strict adherence to priority league arrays and 30-hour max horizon caps. *(Expected EV impact: Prevents accidental selection of non-compliant fixtures, protecting the 38.68% ROI edge.)*

## 7. Next 24h Focus
Monitor active ticket 8JVCLZ through to full settlement without interference and scout upcoming Premier League and Bundesliga slates for compliant Mode-C 3F opportunities.
