# Jac Autonomous Cloud LLM RSI — Daily Quant Brief

- **Generated (UTC):** `2027-01-01T14:57:08.499Z`
- **LLM Brain:** `gemini-3.8-flash` (Layer 2 Research — strictly isolated from Layer 1 risk guardrails)
- **Priority Alert:** **`NONE`**

## 1. Live Ground-Truth Snapshot
| Metric | Value |
| :--- | ---: |
| Liquid Wallet | `GHS 172.83` |
| In-Play Capital (1 slips) | `GHS 10.00` |
| Book Equity / All-In Outlay | `GHS 182.83` / `GHS 262.83` |
| All-In Net P&L (ROI) | `GHS -80.00` (`-30.44%`) |
| 3F Push-Shield Record | `15W – 4L` (`+36.45 GHS`, `30.2%` ROI) |
| Empirical Circuit Breaker | `GREEN` (`U4.0` survival `91.7%` on `N=36`) |
| CLV Odds-Drift Database | `679` snapshots · `74/25` longitudinal pairs · Policy `RSI_LONGITUDINAL_NEUTRAL_30H` |
| Shadow Edge Discovery Lab | `120` shadow bets (`0` graded, `120` pending) · Promotion Ready: `NONE` |

## 2. Executive Verdict
Mode-C 3F Integer Push-Shield maintains a strong empirical 30.16% ROI across 19 settled tickets, leaving the fund GHS 80.00 away from the GHS 262.83 all-in breakeven benchmark. Liquid equity of GHS 172.83 and total equity of GHS 182.83 remain comfortably clear of the GHS 120.00 liquid floor and GHS 140.00 hard floor. The active vetted slip E1YEC5 (GHS 10 at 1.65x) is live, but capital rotation must be kept steady within approved daily limits to close the deficit without taking excessive drawdowns.

## 3. Critical Leaks & Blind Spots Identified
- **[MEDIUM] Shadow Edge Lab Grading Latency:** 120 shadow bets captured across candidate families (m=66, m=88, m=68, m=90, m=16, m=18) but 0 graded legs recorded, delaying statistical validation against the N>=30 promotion threshold. → *Fix:* Ensure syndicate/shadow_edge_lab.js result grading routine runs alongside post-match reconciliation to resolve finished fixtures and compute calibration lift.
- **[LOW] Sub-Optimal Concurrent Position Utilization:** Only 1 position in flight (GHS 10) against an equity base of GHS 182.83 and a daily vetted cap of GHS 35.00, yielding lower compounding velocity than allowable under doctrine (2-3 disjoint slots). → *Fix:* Allow syndicate/autonomous_orchestrator.js to scan for a second disjoint Mode-C 3F slot when qualifying Tier-1 matches meet EV >= 0.983 criteria.

## 4. CLV & Entry-Timing Insight
Longitudinal odds-drift analysis across 74 paired matches in the T_12_24H window demonstrates negligible EV drift (+0.0002) and minimal odds delta (-0.0009) relative to closing lines. Early 24-48h snapshots show the highest elite EV proportion (41.03%) with 0.9819 average EV, confirming the 1.5h to 30h entry window safely captures maximum market efficiency without premature closing vig penalties.

## 5. New Edge Hypotheses to Backtest
- **First Half Under 2.0 Push Shield in Low-Variance League Clashes** (`Market ID 68 (1st Half Over/Under: Under 2.0)`): Verified platform data reveals m=68 offers 0.9618 two-way RTP and an 82.6% Tier-1 baseline survival rate. The integer 2.0 line provides complete push protection on a 2-goal opening half, suppressing early variance in defensively disciplined priority leagues. *Backtest:* Query database for all priority league matches across the 2026-2027 season, calculating conditional survival, push frequency, and paper ROI on m=68 Under 2.0 at odds between 1.14 and 1.25.
- **Second Half Under 3.0 Game-State Preservation Anchor** (`Market ID 90 (2nd Half Over/Under: Under 3.0)`): Observed platform RTP on m=90 is 0.9615 with a 90.6% historical survival rate in Tier-1 competitions. A 3-goal second half refunds the stake, creating an asymmetric tail barrier against late wild scoring spikes while paying ~1.17 average odds. *Backtest:* Simulate 2H goal distributions against Betradar Poisson rates on completed matches in Premier League, Bundesliga, and Serie A to evaluate push-adjusted expected value.

## 6. Proposed Code / Rule Upgrades (Requires Verification Before Live Merge)
- **`syndicate/shadow_edge_lab.js`**: Integrate automated match settlement verification by polling finished match scores from sportybet_api or live fixture harvester to transition pending paper legs to graded status upon full-time whistle. *(Expected EV impact: Accelerates time-to-promotion for candidate edge markets (m=66, m=88, m=68, m=90), unblocking empirical diversification of integer push shields.)*

## 7. Next 24h Focus
Monitor settlement of active ticket E1YEC5 and execute automated grading for pending shadow edge lab fixtures to advance candidate markets toward promotion evaluation.
