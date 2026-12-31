# Jac Institutional Memory & Strategy Edge Audit

- **Last Audited (UTC):** `2026-12-31T10:00Z`
- **Source of Truth:** `data/syndicate_ledger.sqlite`, `data/jac_core_doctrine.json`, `data/rsi_strategy_config.json`, `data/shadow_edge_lab_report.json`
- **All-In Outlay Benchmark:** `GHS 262.83` (`GHS 250.21` trading deposit base + `GHS 12.62` cloud CI overhead)
- **Live Snapshot (`2026-12-31 08:08Z`):** Liquid `GHS 182.83` (100% cash, **new post-pivot HWM**) | In-Play `GHS 0.00` | Book Equity `GHS 182.83` (`-30.4%` all-in)

---

## 1. Empirical Strategy Leaderboard (Settled Slips Only)

| Strategy Bucket | Record | Total Staked | Realized P&L | ROI | Verdict & Edge Status |
| :--- | :---: | ---: | ---: | ---: | :--- |
| **Mode-C 3F Integer Push-Shield** (`U4.0 / U5.0 / O2.0`) | **15W – 4L** (`78.95%`) | `GHS 120.84` | **`+GHS 36.45`** | **`+30.2%`** | **PROVEN CORE EDGE (Active)** — `4W–1L` (`+30.7%` ROI) autonomous Dec 25–30; `U4.0` survival `91.7%` (`N=36`). |
| **Shadow Edge Discovery Lab** (`1H/2H AH +1.0`, `1H U2.0`, `2H U3.0/O1.0`, `FT AH +1.0`) | **58 live paper bets** | `GHS 0.00` *(zero risk)* | `Pending HT/FT grade` | — | **ACTIVE R&D** — `1H AH +1.0` (`m=66`) leads live SportyBet vig (`96.19%–96.52%` 2-way RTP); promotion gate `N>=30, ROI>=+3%, Surv>=82%`. |
| **50F `@ 1.01` Full-Ride** (`C36TTY`, `C3GCWW`, `960QWE` won; `922C2U` lost) | **3W – 1L** *(settled)* | `GHS 46.00` | **`-GHS 7.69`** | **`-16.7%`** | **DEPRECATED & CLOSED (Dec 20–21)** — `922C2U` (`-20.00`) proved razor-thin EV unviable; `960QWE` locked `+11.00` on Dec 21; `0` open slips remain. |
| **Sub-1.25 Straight `1X2` Fav Accum** (`CW5HXD`) | **0W – 1L** (`0.0%`) | `GHS 15.00` | `-GHS 15.00` | `-100.0%` | **BANNED** — Bayern @ `1.17` busted the slip. Never play sub-1.25 straight `1X2` favorites without confirmed lineup & motivation edge. |
| **Legacy Blind Jackpot Scanners** (`SOLO`, `MOONSHOT`, `HARVESTER`) | **2W – 17L – 5 CO** | `GHS 53.00` | **`-GHS 42.69`** | **`-80.5%`** | **DECOMMISSIONED (Dec 7)** — Primary capital destroyer. Blind formula automation replaced by LLM-vetted queue. |

*(Pre-SQLite historical wallet variance: `-GHS 37.14`; operating overhead `GH_CARD`: `-GHS 12.62`.)*

---

## 2. What Is Working So Far (Keep & Compound)

1. **3F Tier-1 Football Integer Push-Shield (`Under 4.0 / 5.0`, `Over 2.0`):**
   - **Updated Track Record (`Dec 31`):** **`15W – 4L` (`78.95%` WR, `+GHS 36.45`, `+30.2%` ROI)**; leg-level SQLite backtest shows `Under 4.0` at **`91.7%` survival (`N=36`)**, beating `Under 4.5` (`83.8%`) by `+7.9%`.
   - **Why it wins:** Integer lines refund (`PUSH`) on exact 4-goal matches instead of busting like half-lines (e.g., `Fulham vs Brighton` on `FV4BXD` and `Newcastle vs Forest` on `DQHWRP`).
   - **2–3 Elite Disjoint Slot Ceiling & Hold-to-Settlement Policy:** Run **max 2–3 disjoint (`0%` overlap) `GHS 10.00` slots per weekend** (1–2 midweek), strictly gated on `>= 98.3%` Betradar single-leg EV (`>= 98.8%` for thin-sample `OVER_2_0`), `1.5–30h` CLV-verified window (`N=73` longitudinal pairs), and `LIQUID_CASH_FLOOR >= GHS 120.00`. **NEVER** force artificial kickoff staggering or early cashout on 3F Push-Shields.
2. **LLM-Vetted & Self-Evolving Autonomous Queue (`syndicate/edge_evolution_engine.js`, `syndicate/autonomous_push_shield.js`, `syndicate/execute_vetted_queue.js`):**
   - Replaced blind formula auto-staking on Dec 7 and closed the autonomous discovery loop on Dec 19. Every live ticket is validated against empirical survival rates, canonicalized league filters (`Serie A 95.1%`, `LaLiga 93.9%`, `UEFA Conference 92.6%`, `Championship 87.1%`, `UEFA Europa 85.7%`, `Premier League 84.0%`, `Bundesliga 84.0%`), circuit-breaker gated, and placed first-try on SportyBet mobile via GitHub Actions.
3. **Hard Equity, Cash & Structure-Aware Cashout Guardrails:**
   - Equity-aware `PROFIT_LOCK_FLOOR` (`15%` drawdown brake from `high_water_mark_ghs`, permanently locking `>= GHS 250.00` once `GHS 262.83` all-in breakeven is crossed).
   - `LIQUID_CASH_FLOOR = GHS 120.00`, `max_single_ticket_pct = 12%`, `max_daily_vetted_stake_ghs = GHS 35.00`.
   - **Multiplier-Aware `AUTO_CASHOUT=1`:** Standard slips (`total_odds < 15x` — Mode-C 3F Push-Shields and the final sunsetting `960QWE` slip) **NEVER auto-cashout** (`0%` vig leak). Auto-cashout is strictly reserved for high-multiplier asymmetric moonshots (`>= 15x / 100x+`).
4. **Zero-VM 24/7 Cloud Pipeline & Fast Market Discovery:**
   - Google Apps Script (`JacSyndicate`) triggers `syndicate_24_7_cron.yml` every 15 minutes (`0` consecutive failures), skipping dead hours in ~10s via `check_wakeup_gate.py` and running full Playwright sync + J-Tab deploy (`https://amoakoh22.github.io/Jac/`) during active match windows.
   - Batch-querying SportyBet's `/api/gh/factsCenter/pcEvents` with `marketId` (`"18"` or `"48,49"`) scans 650+ matches across 86 tournaments in ~8 seconds with **zero rate-limiting** (replacing per-event `fetchEventDetails` loops that trigger HTTP 429 throttling).

---

## 3. What Does NOT Work (Permanent Bans & Structural Truths)

1. **Blind Formula Auto-Staking:** Handing pick selection to a cron formula destroys capital (`-80.5%` ROI on legacy scanners; `-78.4%` in Bermesi Phase 4). Automation handles infrastructure, monitoring, cashout locks, and execution of **vetted** setups only.
2. **SportyBet Multi-Bonus Arbitrage Myth:** SportyBet Ghana applies multi-bonus to **net winnings only** (`baseOdds - 1`), not stake, and Football receives a `0.50x` bonus factor. Pure-math multi-bonus arbitrage is structurally closed; edge must come from tactical selection + integer push-shield + profit-locks.
3. **Half-Line Unders & Low-RTP Traps:** `1H Under 2.5`, `Under 3.5`, `Under 4.5`, and non-Tier-1 `Over 1.5` (`< 98%` RTP) killed 6 near-miss jackpots and remain permanently banned in `data/syndicate_heuristics.json` (`v3.0.0`).
4. **Browserless Cookie Fetch:** SportyBet returns HTTP `401` to raw `fetch` with saved cookies; Playwright/Chromium is mandatory for authenticated account reads, cashouts, and placements.
