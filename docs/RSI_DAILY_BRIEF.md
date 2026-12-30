# Jac Autonomous Cloud LLM RSI — Daily Quant Brief

- **Generated (UTC):** `2026-12-30T14:17:23.422Z`
- **LLM Brain:** `gemini-3-flash-preview` (Layer 2 Research — strictly isolated from Layer 1 risk guardrails)
- **Priority Alert:** **`MEDIUM`**

## 1. Live Ground-Truth Snapshot
| Metric | Value |
| :--- | ---: |
| Liquid Wallet | `GHS 151.52` |
| In-Play Capital (2 slips) | `GHS 20.00` |
| Book Equity / All-In Outlay | `GHS 171.52` / `GHS 262.83` |
| All-In Net P&L (ROI) | `GHS -91.31` (`-34.74%`) |
| 3F Push-Shield Record | `13W – 4L` (`+25.14 GHS`, `24.9%` ROI) |
| Empirical Circuit Breaker | `GREEN` (`U4.0` survival `90.6%` on `N=32`) |
| CLV Odds-Drift Database | `538` snapshots · `65/25` longitudinal pairs · Policy `RSI_LONGITUDINAL_NEUTRAL_30H` |

## 2. Executive Verdict
Net capital deficit remains stagnant at GHS -91.31 against the GHS 262.83 breakeven target, with book equity (GHS 171.52) holding a GHS 31.52 buffer above the hard floor. Mode-C 3F Push-Shield is our only verified compounding engine (24.93% ROI, 13W-4L), and recovery requires approximately 10-12 successful 1.70x cycles at current stake levels. We must resist the urge to over-leverage while in this drawdown, letting the active GHS 20 in-play positions (FZLF8R, DQHWRP) settle without interference.

## 3. Critical Leaks & Blind Spots Identified
- **[MEDIUM] Untapped High-Probability Anchor:** WIN_BOTH_HALVES_NO_101 market shows 99.07% survival (107/108) but is not integrated into the primary 3F Mode-C strategy. → *Fix:* Evaluate 'Win Both Halves - No' as a potential 4th leg or replacement anchor for lower-confidence Under 4.0 legs.
- **[LOW] Banned League Opportunity Cost:** Netherlands - Eredivisie shows 18W-3L (85.7% WR) despite being on the permanent ban list. → *Fix:* Maintain ban for now to ensure long-term variance protection, but flag for a 'Probationary Re-Entry' backtest if survival remains >85% after 50 samples.

## 4. CLV & Entry-Timing Insight
Longitudinal data (N=65) confirms the 12-24h window is optimal, showing <0.15% EV drift relative to closing lines. This validates our RSI_LONGITUDINAL_NEUTRAL_30H policy, allowing us to capture liquidity and price stability before the high-vig 'closing cliff' at T-2H.

## 5. New Edge Hypotheses to Backtest
- **Win Both Halves - No (WBN) Anchor Integration** (`Win Both Halves - No (Home or Away)`): Current telemetry shows 99.07% survival. Integrating one WBN leg (typically 1.03-1.08) into a 3F Mode-C slip could offset the 'Push' risk of integer lines without compromising the slip's structural integrity. *Backtest:* SQL query on historical 'OTHER' market performance to isolate 'Win Both Halves - No' odds vs realized outcomes across priority leagues.

## 6. Proposed Code / Rule Upgrades (Requires Verification Before Live Merge)
- **`syndicate/heuristics_engine.js`**: Add scoring weight for 'Win Both Halves - No' markets when paired with Under 4.0/5.0 integer lines. *(Expected EV impact: 0.02-0.04 increase in combined slip EV by reducing 'Lost' outcomes on high-scoring outliers.)*

## 7. Next 24h Focus
Monitor settlement of FZLF8R and DQHWRP; execute next Mode-C 3F cycle only if liquid cash remains >140 GHS post-settlement.
