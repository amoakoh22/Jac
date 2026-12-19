# Jac Institutional Memory & Strategy Edge Audit

- **Last Audited (UTC):** `2026-12-16T20:20Z`
- **Source of Truth:** `data/syndicate_ledger.sqlite`, `data/manual_ledger_entries.json`, `data/vetted_tickets_queue.json`
- **All-In Outlay Benchmark:** `GHS 262.83` (`GHS 250.21` SportyBet deposit base + `GHS 12.62` `GITHUB* CARD VERIFY` bank overhead)
- **Live Snapshot (`2026-12-16 20:09Z`):** Liquid `GHS 122.71` | In-Play `GHS 52.00` (`4` slips, `0` losses across `51` settled legs) | Book Equity `GHS 174.71` (`-33.5%` all-in) | Mark-to-Market Equity `GHS 185.64` (`+GHS 10.93` unrealized, `-29.4%` all-in)

---

## 1. Empirical Strategy Leaderboard (Settled Slips Only, `N = 36`)

| Strategy Bucket | Record | Total Staked | Realized P&L | ROI | Verdict & Edge Status |
| :--- | :---: | ---: | ---: | ---: | :--- |
| **3F Tier-1 Football Integer Push-Shield** (`VAULT_STEP` + `EESWX1`, `AWRRTN`) | **9W – 2L** (`81.8%`) | `GHS 40.84` | **`+GHS 19.33`** | **`+47.3%`** | **PROVEN CORE EDGE (Active)** — Only consistently profitable bucket. `DXK5MS` (`GHS 10 → 17.61`) currently live at `GHS 13.77` (`+37.7%`). |
| **User-Directed `50F @ 1.01` Plays** (`C36TTY`, `C3GCWW` settled; `960QWE` ×2, `922C2U` live) | **2W – 0L** *(settled)* | `GHS 4.00` | `+GHS 1.31` | `+32.8%` | **NOT A MATHEMATICAL EDGE** — True 50-leg prob is `38.5%–52.0%` vs `1.64x` payout (`-15%` to `-37%` long-term EV). Placed strictly on explicit user request, protected by `AUTO_CASHOUT=1` (`>= 88%` equity) & `0%` overlap. |
| **Sub-1.25 Straight `1X2` Fav Accum** (`CW5HXD`) | **0W – 1L** (`0.0%`) | `GHS 15.00` | `-GHS 15.00` | `-100.0%` | **BANNED** — Bayern @ `1.17` busted the slip. Never play sub-1.25 straight `1X2` favorites without confirmed lineup & motivation edge. |
| **Legacy Blind Jackpot Scanners** (`SOLO`, `MOONSHOT`, `HARVESTER`) | **2W – 17L – 5 CO** | `GHS 53.00` | **`-GHS 42.69`** | **`-80.5%`** | **DECOMMISSIONED (Dec 7)** — Primary capital destroyer. Blind formula automation replaced by LLM-vetted queue. |

*(Pre-SQLite historical wallet variance: `-GHS 37.14`; operating overhead `GH_CARD`: `-GHS 12.62`. Total reconciled all-in book P&L: `-GHS 88.12`.)*

---

## 2. What Is Working So Far (Keep & Compound)

1. **3F Tier-1 Football Integer Push-Shield (`Under 4.0 / 5.0`, `Over 2.0`):**
   - **Updated Track Record (`Dec 19`):** **`10W – 2L` (`83.3%` WR, `+GHS 26.94`, `+53.0%` ROI)**; leg-level SQLite backtest shows `Under 4.0` at **`94.7%` survival (`17W – 1P – 1L`, `N=19`)**, beating `Under 4.5` (`83.8%`) by `+10.9%`.
   - **Why it wins:** Integer lines refund (`PUSH`) on exact 4-goal matches instead of busting like half-lines.
   - **2–3 Elite Disjoint Slot Ceiling & Hold-to-Settlement Policy (Backtested Dec 19):** Live Betradar EV audit across 58 Tier-1 weekend `Under 4.0` matches proved `0 / 58` are blindly `+EV` (`98.9%–99.3%` RTP on top 6–9 defensive matches vs `96.3%–97.1%` in open leagues like Eredivisie). Run **max 2–3 disjoint (`0%` overlap) `GHS 10.00` slots per weekend** (1–2 midweek), strictly gated on `>= 98.5%` Betradar single-leg EV and `LIQUID_CASH_FLOOR >= GHS 120.00`. **NEVER** force artificial kickoff staggering or early cashout on 3F Push-Shields: SportyBet's `5%–10%` cashout vig destroys the edge & forfeits multi-bonus, whereas simultaneous kickoffs settle in 2 hours and maximize capital velocity.
2. **LLM-Vetted & Self-Evolving Autonomous Queue (`syndicate/edge_evolution_engine.js`, `syndicate/autonomous_push_shield.js`, `syndicate/execute_vetted_queue.js`):**
   - Replaced blind formula auto-staking on Dec 7 and closed the autonomous discovery loop on Dec 19. Every live ticket is validated against empirical survival rates, circuit-breaker gated, and placed first-try on SportyBet mobile via GitHub Actions (`EESWX1`, `AWRRTN`, `DXK5MS`, `ER55VZ`, `9GN6HW`, `960QWE` ×2, `922C2U` — **100% first-try placement accuracy**).
3. **Hard Equity, Cash & Structure-Aware Cashout Guardrails:**
   - Equity-aware `PROFIT_LOCK_FLOOR` (`15%` drawdown brake from `high_water_mark_ghs`, permanently locking `>= GHS 250.00` once `GHS 262.83` all-in breakeven is crossed).
   - `LIQUID_CASH_FLOOR = GHS 120.00`, `max_single_ticket_pct = 12%`, `max_daily_vetted_stake_ghs = GHS 35.00`.
   - **Multiplier-Aware `AUTO_CASHOUT=1`:** Standard and Full-Ride slips (`total_odds < 15x` — **both 3F Push-Shields AND 50F `@ 1.01`**) **NEVER auto-cashout** (`0%` vig leak, 100% full settlement proof). Auto-cashout is strictly reserved for high-multiplier asymmetric moonshots (`>= 15x / 100x+`).
4. **Zero-VM 24/7 Cloud Pipeline & Fast Market Discovery:**
   - Google Apps Script (`JacSyndicate`) triggers `syndicate_24_7_cron.yml` every 15 minutes (`0` consecutive failures), skipping dead hours in ~10s via `check_wakeup_gate.py` and running full Playwright sync + J-Tab deploy (`https://amoakoh22.github.io/Jac/`) during active match windows.
   - Batch-querying SportyBet's `/api/gh/factsCenter/pcEvents` with `marketId` (`"18"` or `"48,49"`) scans 650+ matches across 86 tournaments in ~8 seconds with **zero rate-limiting** (replacing per-event `fetchEventDetails` loops that trigger HTTP 429 throttling).

---

## 3. What Does NOT Work (Permanent Bans & Structural Truths)

1. **Blind Formula Auto-Staking:** Handing pick selection to a cron formula destroys capital (`-80.5%` ROI on legacy scanners; `-78.4%` in Bermesi Phase 4). Automation handles infrastructure, monitoring, cashout locks, and execution of **vetted** setups only.
2. **SportyBet Multi-Bonus Arbitrage Myth:** SportyBet Ghana applies multi-bonus to **net winnings only** (`baseOdds - 1`), not stake, and Football receives a `0.50x` bonus factor. Pure-math multi-bonus arbitrage is structurally closed; edge must come from tactical selection + integer push-shield + profit-locks.
3. **Half-Line Unders & Low-RTP Traps:** `1H Under 2.5`, `Under 3.5`, `Under 4.5`, and non-Tier-1 `Over 1.5` (`< 98%` RTP) killed 6 near-miss jackpots and remain permanently banned in `data/syndicate_heuristics.json` (`v3.0.0`).
4. **Browserless Cookie Fetch:** SportyBet returns HTTP `401` to raw `fetch` with saved cookies; Playwright/Chromium is mandatory for authenticated account reads, cashouts, and placements.
