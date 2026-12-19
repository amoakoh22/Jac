# Jac Autonomous Cloud LLM RSI — Daily Quant Brief

- **Generated (UTC):** `2026-12-19T13:42:15.000Z`
- **LLM Brain:** `gemini-3.8-flash` (Layer 2 Research — strictly isolated from Layer 1 risk guardrails)
- **Priority Alert:** **`HIGH`**

## 1. Live Ground-Truth Snapshot
| Metric | Value |
| :--- | ---: |
| Liquid Wallet | `GHS 120.32` |
| In-Play Capital (5 slips) | `GHS 62.00` |
| Book Equity / All-In Outlay | `GHS 182.32` / `GHS 262.83` |
| All-In Net P&L (ROI) | `GHS -80.51` (`-30.63%`) |
| 3F Push-Shield Record | `10W – 2L` (`+26.94 GHS`, `53.0%` ROI) |
| Empirical Circuit Breaker | `GREEN` (`U4.0` survival `94.7%` on `N=19`) |
| CLV Odds-Drift Database | `69` snapshots · `0/25` longitudinal pairs · Policy `CROSS_SECTIONAL_VIG_CLIFF_30H` |

## 2. Executive Verdict
The syndicate remains deeply underwater at -80.51 GHS (-30.63% ROI) toward the 262.83 GHS breakeven target, with liquid cash at 120.32 GHS hovering a razor-thin 0.32 GHS above the uncompromised 120.00 GHS LIQUID_CASH_FLOOR. Capital preservation is acutely endangered by 42.00 GHS tied up in 50-leg ultra-low-margin slips (922C2U, 960QWE) that violate our stated 3F core doctrine and concentrate 23.0% of total book equity in accumulator tail risk. Zero further bets can be deployed until active positions resolve or liquid balances rise safely above 140 GHS.

## 3. Critical Leaks & Blind Spots Identified
- **[HIGH] Liquid Cash Floor Boundary Breach Threat:** Liquid wallet sits at 120.32 GHS against hard floor of 120.00 GHS (buffer is 0.32 GHS), while in-play stake is 62.00 GHS across 5 active positions. → *Fix:* Enforce a hard placement gate in code: reject all new ticket generation when liquid_wallet_ghs <= 125.00 GHS to prevent breaching the 120.00 GHS institutional floor.
- **[HIGH] Rogue 50-Leg Mega-Accumulators Staked at Scale:** Tickets 922C2U (20 GHS, cashout 0 GHS), 960QWE (20 GHS, cashout 27.55 GHS), and 960QWE (2 GHS) comprise 42 GHS across 50 legs at 1.64-1.65 total odds, violating the 3F Integer Push-Shield mandate. → *Fix:* Execute cashout immediately on 960QWE (27.55 + 2.76 GHS = 30.31 GHS locked liquid) per the >=10F marathon equity lock rule (locking >88% of payout) to immediately replenish liquid wallet to ~150.63 GHS.
- **[MEDIUM] Metadata Leakage in League Telemetry:** 431 settled leg outcomes are cataloged under league 'UNKNOWN' (383 won, 48 lost), blinding league-specific EV filtering. → *Fix:* Patch the ingestion pipeline to parse SportyBet category/tournament names into canonical league identifiers before ledger write.

## 4. CLV & Entry-Timing Insight
Cross-sectional data across 69 snapshots proves SportyBet vig compresses from 5.66% at T_72H_PLUS (RTP 0.9434) to 3.81% at T_2_6H (RTP 0.9619), with peak edge observed in T_24_48H (avg EV 0.9849, 63.16% elite EV). However, longitudinal paired tracking is almost nonexistent (0 pairs for T_12_24H and T_24_48H vs close, 10 pairs for T_2_6H showing flat delta -0.002). We cannot mathematically confirm true CLV beat vs closing line until the >=25 pair threshold is reached.

## 5. New Edge Hypotheses to Backtest
- **Win Both Halves - NO (Market 101) Disjoint Parlay** (`SportyBet Market 101: 'Will Either Team Win Both Halves? - NO'`): Empirical survival rate is 80/80 (100.0%) across settled slips with lower compounding variance than multi-goal totals in defensive fixtures. *Backtest:* SELECT league, COUNT(*), SUM(CASE WHEN result='WON' THEN 1 ELSE 0 END) * 1.0 / COUNT(*) FROM historical_legs WHERE market='WIN_BOTH_HALVES_NO_101' GROUP BY league HAVING COUNT(*) >= 30
- **T-30H Vig-Cliff Execution on Under 4.0 Push-Shield** (`Alternative Goal Totals (Under 4.0 Push-Shield)`): Under 4.0 has a 94.74% survival rate (n=19, 1 push, 1 loss) and captures maximum pricing efficiency in the 12-30h entry window where RTP stabilizes above 96.1%. *Backtest:* SELECT match_id, odds_open, odds_30h, odds_close, outcome FROM sporty_odds_history WHERE market='UNDER_4_0' AND hours_to_kickoff BETWEEN 12 AND 30

## 6. Proposed Code / Rule Upgrades (Requires Verification Before Live Merge)
- **`syndicate/risk/guards.py`**: Add pre-commit assert: if liquid_wallet_ghs - pending_stake < 120.0: raise LiquidFloorViolationException; reject any ticket with legs_count > 5 unless explicitly flagged as EXPERIMENTAL_PAPER. *(Expected EV impact: Prevents liquidation events and halts unvetted 50-leg accumulator leaks that risk 42 GHS of book capital.)*
- **`syndicate/settlement/cashout_bot.py`**: Enforce mandatory cashout trigger for marathons (legs >= 10) when available cashout exceeds 85% of potential payout during non-live leg intervals. *(Expected EV impact: Immediately locks +7.55 GHS profit on active 960QWE slip and unlocks 30.31 GHS of critical liquid cash.)*

## 7. Next 24h Focus
Execute partial or full cashout on 960QWE (20 GHS & 2 GHS slips) to lift liquid wallet safely above 150 GHS, and freeze all new ticket entry until the liquid buffer over the 120 GHS floor is reinforced.
