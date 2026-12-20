# Jac 24/7 Disaster Recovery & Handover Runbook

> **Last Updated (UTC):** `2026-12-20T23:50Z`
>
> **Principle:** The devbox VM is 100% disposable. **GitHub (`amoakoh22/Jac` `origin/main`) + GitHub Secrets + Google Apps Script** are the single source of truth. Zero critical state lives only on a VM.
>
> **Mandatory Reading on Every Handover (Anti-Drift & Anti-Amnesia Anchor — Read First):**
> 0. [data/jac_core_doctrine.json](../data/jac_core_doctrine.json) — **Single Immutable Machine-Readable Truth** (risk floors, active bucket `3F Mode-C [U4.0/U5.0/O2.0]`, permanent `50F @ 1.01` deprecation after `960QWE` settles, No-Cashout on `<15x`, permanent bans; enforced automatically by `npm run eval`).
> 1. [POST_MORTEM_REFLECTION_DEC7.md](./POST_MORTEM_REFLECTION_DEC7.md) — **5 Permanent Operating Laws** (Profit is the ONLY KPI; zero blind formula bets; own the full loop from vetting to execution; enforce hard profit-locks; be brutally honest early).
> 2. [STRATEGY_EDGE_AUDIT.md](./STRATEGY_EDGE_AUDIT.md) — **Institutional Memory & Proven Edge Audit** (3F Mode-C Integer Push-Shield `11W–3L / +29.8% ROI`; `50F @ 1.01` formally deprecated Dec 20 after `922C2U` `-20.00 GHS`).

---

## 1. Live Production Architecture (Runs With Zero VM & Zero Chat Tokens)

1. **Scheduler (Google Apps Script — `JacSyndicate`):**
   - Triggers `POST https://api.github.com/repos/amoakoh22/Jac/actions/workflows/syndicate_24_7_cron.yml/dispatches` every **15 minutes** with `{"ref":"main","inputs":{"respect_gate":"true"}}`.
   - Uses Script Property `GH_PAT` (fine-grained PAT with `Actions: Read and write` on `amoakoh22/Jac`).
   - Source: [scripts/google_apps_script_cron.js](../scripts/google_apps_script_cron.js) | Setup: [docs/EXTERNAL_CRON_SETUP.md](./EXTERNAL_CRON_SETUP.md).
2. **Cloud Execution Engine (GitHub Actions — [syndicate_24_7_cron.yml](../.github/workflows/syndicate_24_7_cron.yml)):**
   - **Pre-Flight Gate ([syndicate/check_wakeup_gate.py](../syndicate/check_wakeup_gate.py)):** Runs in <1s before Node/Chromium. Skips dead hours in ~10s; wakes full engine on `VETTED_QUEUE_READY` (queued slip in `data/vetted_tickets_queue.json`), `ACTIVE_WINDOW` (`[-25m, +150m]` around pending kickoffs), `HEARTBEAT_4H`, or manual `workflow_dispatch`.
   - **Full Cycle:** `active_login_sentinel.js` → `AUTO_CASHOUT=1 monitor_syndicate_bets.js` → `live_api_audit.js` → `reconcile_live_audit.py` → `closed_loop_learner.py` → `capital_ledger.py` → `AUTO_DEPLOY=1 execute_vetted_queue.js --live` → `update_status.py` → `render_syndicate_terminal.py` → SQLite `PRAGMA integrity_check` → `git push origin main`.
   - **Note:** Never run a local VM daemon alongside GitHub Actions (causes SQLite git rebase races).
3. **Live KPI Terminal / J-Tab (GitHub Pages):**
   - https://amoakoh22.github.io/Jac/ (rendered to `index.html`, `docs/index.html`, and `syndicate/syndicate_terminal.html` on every active cycle; auto-reloads every 120s, shows red `STALE` banner if >45m old, `status.json` alert if `>= 3` consecutive cloud failures).
4. **Cloud LLM RSI Scientist (Layer 2 — [.github/workflows/jac_rsi_scientist.yml](../.github/workflows/jac_rsi_scientist.yml)):**
   - Runs twice daily (`06:15 & 18:15 UTC` + 12h auto-dispatcher + manual dispatch) using free-tier Google Gemini API (`GEMINI_API_KEY` GitHub Secret).
   - Audits SQLite ledger, CLV odds-drift snapshots (`syndicate/clv_odds_tracker.js`), edge evolution report, and its own prior briefs (`data/rsi_daily_brief.json`) to publish `docs/RSI_DAILY_BRIEF.md`, auto-promote test- & eval-gated bounded config upgrades, and open a GitHub Issue on `HIGH` priority leaks or breakthroughs. Strictly isolated from Layer 1 live money & risk guardrails.

---

## 2. How to Research, Vet & Execute New Slips (Full Loop)

1. **Fast Market Discovery (No Rate-Limiting):**
   - Query SportyBet's batch endpoint `POST https://www.sportybet.com/api/gh/factsCenter/pcEvents` with `api.HEADERS` from [syndicate/quant/sportybet_api.js](../syndicate/quant/sportybet_api.js) and `marketId: "18"` (Totals / `Under 4.0`). Avoid looping `fetchEventDetails` at high concurrency (triggers HTTP 429).
2. **Core Vetting Rules (3F Integer Push-Shield — 2–3 Elite Disjoint Slot Ceiling):**
   - **0% overlap** with all `IN_PROGRESS` fixtures in `data/syndicate_ledger.sqlite` and `data/vetted_tickets_queue.json`.
   - Tier-1 European leagues & UEFA club competitions (`LaLiga`, `Serie A`, `Premier League`, `Championship`, `Bundesliga`, `UEFA Champions/Europa/Conference League`), `Under 4.0 / 5.0` or `Over 2.0` integer push-shielded lines, **`>= 98.3%` Betradar single-leg EV**, **fastest capital velocity** (simultaneous kickoffs allowed & preferred when EV is equal — NEVER stagger 3F slips for cashout, and NEVER auto-cashout 3F Push-Shields; 0% cashout vig leak). Avoid banned leagues (`Ligue 1`, `Ligue 2`, `Eredivisie`, `Brazil Serie A`) and 7-day cup-rematch traps.
   - **Slot Ceiling:** Run **2–3 disjoint `GHS 10.00` slots per weekend** (1–2 midweek) autonomously via `autonomous_push_shield.js` + `edge_evolution_engine.js`. Must pass `PROFIT_LOCK_FLOOR`, `LIQUID_CASH_FLOOR >= 120.00`, `<= 12%` equity single-ticket cap, `<= GHS 35.00` daily cap.
   - **Zero New `50F @ 1.01` Slips:** Permanently deprecated on Dec 20 (`allow_new_50f_slips: false` in `rsi_strategy_config.json`, enforced by `P1_50F_DEPRECATED_ENFORCED` and `P2_50F_DEPRECATION_COMPLIANCE`).
3. **Deploy to Cloud (4 Commands):**
   ```bash
   node syndicate/execute_vetted_queue.js --dry-run
   npm test
   git add data/vetted_tickets_queue.json && git commit -m "queue: <ticket>" && git pull --rebase --autostash -X theirs origin main && git push origin main
   gh workflow run syndicate_24_7_cron.yml -R amoakoh22/Jac -f respect_gate=true
   ```
   *(Twin orders sharing the same SportyBet booking code are safely disambiguated in `reconcile_live_audit.py` by `(booking_code, stake)` via `CH_TACTICAL_SYNC_{code}_{int(round(stake*100))}`.)*

---

## 3. Current Portfolio & Accounting Snapshot (`2026-12-20T23:50Z`)

- **All-In Outlay:** `GHS 262.83` (`250.21` wallet deposit + `12.62` cloud CI overhead in `data/manual_ledger_entries.json`)
- **Liquid Wallet:** `GHS 134.49` | **In-Play Capital (2 twin slips):** `GHS 22.00` → `GHS 36.18` max payout
- **Book Equity:** `GHS 156.49` (`-40.5%` all-in) | **Mark-to-Market Equity:** `GHS 167.49`
- **Active Positions:**
  1. **`960QWE` × 2** (`Final Sunsetting 50F @ 1.01`, `GHS 22.00 → 36.18`): **`48/50 WON | 0 LOST`**, riding to 100% settlement (last 50F slip ever).
- **Risk Guardrails (`data/jac_core_doctrine.json`):** `HWM = 182.32`, `drawdown_brake = 15%` (`154.97` floor), `hard_floor = 140.00`, `LIQUID_CASH_FLOOR = 120.00`, permanent `>= 250.00` principal lock once `262.83` breakeven is crossed.

---

## 4. Persistence Inventory & Cold-Start Recovery

| Asset | Where It Lives | Backup / Recovery |
| :--- | :--- | :--- |
| Code, workflows, tests (`57/57` Node), Agent Evals (`npm run eval`), core doctrine, live RSI config | `origin/main` | `git clone https://github.com/amoakoh22/Jac.git` |
| SQLite ledger (`data/syndicate_ledger.sqlite`) & manual entries (`data/manual_ledger_entries.json`) | Committed to `origin/main` every active cycle | `PRAGMA integrity_check` gated before every push |
| SportyBet credentials & session cookies | GitHub Secrets: `SPORTYBET_PHONE`, `SPORTYBET_PASSWORD`, `JACK_AUTHENTICATED_STATE_JSON` | Auto-hydrated into `runtime/` on every GH Actions run |
| External 15m cron trigger | Google Apps Script (`script.google.com` → `JacSyndicate`) | Independent of VM and GitHub `schedule` |

**Cold-Start Recovery on Any New VM (3 Commands):**
```bash
git clone https://github.com/amoakoh22/Jac.git && cd Jac
npm ci
bash scripts/verify_cold_start.sh
```

## 5. Escalation Playbook (Only When Human Action Is Needed)
- **SportyBet CAPTCHA / 2FA on Cloud Runner:** GitHub Actions marks `status.json` failed (`alert_active: true` after 3 fails). Run `node syndicate/active_login_sentinel.js` locally, solve challenge once, and refresh `JACK_AUTHENTICATED_STATE_JSON` in GitHub Secrets.
- **GitHub PAT Expiry:** Generate a new fine-grained PAT (`Actions: Read and write` on `amoakoh22/Jac`) and update `GH_PAT` in Google Apps Script → Project Settings → Script Properties.
