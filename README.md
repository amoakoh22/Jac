# Jac — Autonomous Quantitative Sports Research & Execution Engine

[![Live Public Dashboard](https://img.shields.io/badge/Live_Dashboard-GitHub_Pages-00c896?style=for-the-badge&logo=github)](https://amoakoh22.github.io/Jac/)
[![Cloud 24/7 Engine](https://img.shields.io/github/actions/workflow/status/amoakoh22/Jac/syndicate_24_7_cron.yml?label=24%2F7%20Cloud%20Engine&style=for-the-badge)](https://github.com/amoakoh22/Jac/actions/workflows/syndicate_24_7_cron.yml)
[![Cloud LLM RSI Scientist](https://img.shields.io/github/actions/workflow/status/amoakoh22/Jac/jac_rsi_scientist.yml?label=RSI%20AI%20Scientist&style=for-the-badge)](https://github.com/amoakoh22/Jac/actions/workflows/jac_rsi_scientist.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=for-the-badge)](./LICENSE)

> **Jac** is an open-source, transparent, 24/7 autonomous quantitative research and sports-market execution engine powered by a **two-layer Recursive Self-Improvement (RSI) architecture** — combining deterministic risk-guarded execution with a cloud-native AI Quant Scientist (`Gemini 3.8 Flash`), longitudinal Closing Line Value (CLV) tracking, and a real-time public transparency dashboard.

**[View the Live Public Dashboard → https://amoakoh22.github.io/Jac/](https://amoakoh22.github.io/Jac/)**

---

## Plain-English Overview (For Non-Technical Visitors)

Most sports betting bots are black boxes that hide their losses behind marketing hype. **Jac is built in public with 100% transparent accounting** — every single deposit, operating fee, open slip, win, and loss is logged in an open SQLite database and published automatically to our [Live Dashboard](https://amoakoh22.github.io/Jac/).

### How Jac Works in 3 Simple Steps
1. **Find Proven Mathematical Edges (Not Random Guesses):**
   - Jac focuses on **3-Match Integer Push-Protected Football Slips (`Under 4.0 Goals`)** across top European leagues (`LaLiga`, `Premier League`, `Serie A`, `Bundesliga`, `Championship`).
   - *Why "Push-Protected"?* If a match ends with 0–3 goals, we **WIN**. If it ends with exactly 4 goals (e.g., `2–2` or `3–1`), the stake on that leg is **refunded (PUSH)** instead of losing. Only 5+ goals loses.
   - Alongside our core 3-Match strategy, Jac also runs select **50-Match Full-Ride Slips** held to 100% settlement so every strategy is proved honestly on full payout.
2. **Protect Capital With Hard-Coded Guardrails:**
   - Jac enforces strict automated brakes that **cannot** be bypassed by AI prompts: a liquid cash floor (`GHS 120.00`), a `15%` drawdown brake from peak equity, a `12%` maximum stake per slip, and a permanent principal lock once all-in breakeven is crossed.
   - Zero early cashout fee leakage on standard `3F` and `50F` slips — cashout is strictly reserved for `15x–100x+` asymmetric moonshots.
3. **Learn & Evolve 24/7 in the Cloud (Recursive Self-Improvement):**
   - Every active cycle captures live pre-match odds snapshots to measure whether early odds or matchday odds pay better (**CLV — Closing Line Value**).
   - Twice daily, Jac's **Cloud LLM RSI Scientist** audits the entire SQLite ledger, exposes hidden leaks (such as underperforming leagues), and proposes new high-asymmetry profit innovations toward our long-term compounding mission.

---

## System Architecture

```mermaid
flowchart LR
    GAS["Google Apps Script\n(15m Trigger)"] -->|workflow_dispatch| GATE["Zero-Chromium Gate\n(check_wakeup_gate.py)"]
    GATE -->|Active Window / Open Slot| L1["Layer 1: Live Execution Engine\n(GitHub Actions + Playwright)"]
    L1 --> CLV["CLV Odds-Drift Collector\n(clv_odds_tracker.js)"]
    L1 --> EVO["Empirical Circuit Breaker\n(edge_evolution_engine.js)"]
    EVO --> PS["Autonomous 3F Push-Shield\n(autonomous_push_shield.js)"]
    PS --> EXEC["Risk-Guarded Executor\n(execute_vetted_queue.js)"]
    EXEC --> DB[("SQLite Ledger\n& JSON Telemetry")]
    DB --> PAGES["Public Live Dashboard\n(GitHub Pages)"]
    DB -->|2x Daily Audit| L2["Layer 2: Cloud LLM RSI Scientist\n(Gemini 3.8 Flash)"]
    L2 -->|Daily Quant Brief & HIGH Alerts| BRIEF["docs/RSI_DAILY_BRIEF.md\n& GitHub Issues"]
    BRIEF -.->|Verified Upgrades| L1
```

---

## Core Strategy & Transparent Ledger

All figures are audited directly from [`data/syndicate_ledger.sqlite`](data/syndicate_ledger.sqlite) and [`docs/STRATEGY_EDGE_AUDIT.md`](docs/STRATEGY_EDGE_AUDIT.md):

| Strategy Bucket | Current Role | Cashout Policy | Key Mechanism |
| :--- | :--- | :--- | :--- |
| **3F Tier-1 Integer Push-Shield** (`Under 4.0`) | **Core Proven Edge** (`10W–2L`, `+53.0%` ROI) | Hold to 100% settlement (`0%` vig leak) | Integer push immunity + `<= 30h` vig-cliff filter + `2–3` disjoint slots |
| **50F `@ 1.01` Full-Ride** | User-Directed Asymmetry Test | Hold to 100% settlement (full profit proof) | `0%` overlap with active slips; tracked transparently |
| **Legacy Blind Jackpot Scanners** | **Decommissioned (Dec 7)** | `>= 15x` profit-lock only | Replaced after `-80.5%` ROI post-mortem |

---

## Repository Map

```text
Jac/
├── .github/workflows/
│   ├── syndicate_24_7_cron.yml   # Layer 1: 24/7 execution, monitoring, CLV & dashboard sync
│   └── jac_rsi_scientist.yml     # Layer 2: 2x daily Cloud LLM RSI Scientist (Gemini 3.8 Flash)
├── syndicate/
│   ├── edge_evolution_engine.js  # Empirical survival auditor, league auto-ban & circuit breaker
│   ├── clv_odds_tracker.js       # Longitudinal pre-match odds-drift & vig-cliff collector
│   ├── autonomous_push_shield.js # Zero-overlap Tier-1 3F Push-Shield discovery engine
│   ├── execute_vetted_queue.js   # Risk-guarded SportyBet order executor
│   ├── monitor_syndicate_bets.js # Live settlement & multiplier-aware cashout monitor
│   ├── rsi_scientist.js          # Cloud LLM RSI Scientist (recursive memory & safety wall)
│   └── render_syndicate_terminal.py # Public GitHub Pages dashboard generator
├── data/                         # Public SQLite ledger, heuristics, CLV & RSI archives (0 secrets)
├── docs/                         # Edge Audit, RSI Daily Brief, Handover Runbook & Post-Mortems
├── test/                         # Automated Node.js test suite (52/52 passing)
├── SECURITY.md                   # Public security policy & secret isolation guarantee
└── LICENSE                       # MIT License
```

---

## Key Documentation

- **[Live Public Dashboard (GitHub Pages)](https://amoakoh22.github.io/Jac/)** — Plain-English live wallet, active tickets, and AI Scientist brief
- **[Cloud LLM RSI Daily Quant Brief](docs/RSI_DAILY_BRIEF.md)** — Latest autonomous adversarial audit from Gemini 3.8 Flash
- **[Strategy Edge Audit & Institutional Memory](docs/STRATEGY_EDGE_AUDIT.md)** — Empirical win rates, CLV vig-cliff proof, and permanent rules
- **[Dec 7 Post-Mortem Doctrine](docs/POST_MORTEM_REFLECTION_DEC7.md)** — The 5 non-negotiable operating laws governing Jac
- **[24/7 Handover & Cold-Start Runbook](docs/HANDOVER_RUNBOOK.md)** — Complete operations & disaster-recovery playbook

---

## Local Verification & Quickstart

```bash
git clone https://github.com/amoakoh22/Jac.git && cd Jac
npm ci
npm test                          # Runs the full unit & guardrail test suite
node syndicate/rsi_scientist.js --dry-run
node syndicate/autonomous_push_shield.js --dry-run
```

---

## Security & Responsible Research Notice

- **Zero Credentials in Git:** All account credentials, session tokens, and API keys (`SPORTYBET_PHONE`, `SPORTYBET_PASSWORD`, `JACK_AUTHENTICATED_STATE_JSON`, `GEMINI_API_KEY`) live exclusively inside encrypted GitHub Secrets. See [SECURITY.md](SECURITY.md).
- **Disclaimer:** This repository is an open-source quantitative research and software engineering project published for educational transparency. Sports betting carries real financial risk; never wager money you cannot afford to lose.
