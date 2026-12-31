# Jac

[![Live Dashboard](https://img.shields.io/badge/Dashboard-Live-10b981?style=flat-square&logo=github)](https://amoakoh22.github.io/Jac/)
[![24/7 Cloud Engine](https://img.shields.io/github/actions/workflow/status/amoakoh22/Jac/syndicate_24_7_cron.yml?label=Cloud%20Engine&style=flat-square)](https://github.com/amoakoh22/Jac/actions/workflows/syndicate_24_7_cron.yml)
[![RSI Scientist](https://img.shields.io/github/actions/workflow/status/amoakoh22/Jac/jac_rsi_scientist.yml?label=RSI%20Scientist&style=flat-square)](https://github.com/amoakoh22/Jac/actions/workflows/jac_rsi_scientist.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-3b82f6?style=flat-square)](./LICENSE)

**Autonomous quantitative sports research and execution engine with a public audited ledger, Closing Line Value (CLV) tracker, and cloud-native Recursive Self-Improvement (RSI) loop.**

[Live Dashboard](https://amoakoh22.github.io/Jac/) · [Daily AI Quant Brief](docs/RSI_DAILY_BRIEF.md) · [Strategy Edge Audit](docs/STRATEGY_EDGE_AUDIT.md) · [Security Policy](SECURITY.md)

---

## Overview

Jac runs 24/7 on GitHub Actions to research European football markets, execute risk-guarded positions, track pre-match odds movement, and publish every deposit, fee, active slip, and settled outcome transparently to an open SQLite ledger and live dashboard.

- **Transparent Accounting:** Every transaction — including initial deposits and cloud billing overhead — is recorded in [`data/syndicate_ledger.sqlite`](data/syndicate_ledger.sqlite) and rendered live at [amoakoh22.github.io/Jac](https://amoakoh22.github.io/Jac/).
- **Hard Risk Guardrails:** Enforces an immutable liquid cash floor (`GHS 120.00`), a `15%` equity drawdown brake, a permanent `GHS 250.00` principal lock after breakeven, a `12%` single-slip stake cap, and `0%` match overlap across concurrent slips.
- **Automated Self-Calibration, Shadow Lab & Evals:** Collects longitudinal pre-match odds snapshots (`588+`), runs a zero-risk Shadow Edge Discovery Lab paper-trading & auto-grading 8 low-vig integer push-shield market families (`1H/2H AH +1.0`, `1H U2.0`, `2H U3.0/O1.0`, `FT U4.0/U5.0`) against live ESPN HT/FT results, runs a twice-daily Cloud LLM Quant Scientist (`Gemini`), and gates every change through `61` unit tests + a 4-pillar Agent Eval suite with automatic rollback.

---

## Architecture

```mermaid
flowchart TD
    GAS["Google Apps Script 15m Trigger"] --> GATE["Zero-Chromium Wakeup Gate"]
    GATE --> L1["Layer 1: 24/7 Cloud Execution Engine"]
    L1 --> CLV["CLV Pre-Match Odds Tracker"]
    L1 --> SHD["Shadow Edge Discovery Lab (HT/FT Paper Grading)"]
    L1 --> EVO["Empirical Circuit Breaker & League Filter"]
    EVO --> PS["Mode-C 3F Push-Shield Scanner"]
    PS --> EXEC["Risk-Guarded Order Executor"]
    EXEC --> DB[("Public SQLite Ledger")]
    SHD --> DB
    DB --> PAGES["Live GitHub Pages Dashboard"]
    DB --> L2["Layer 2: 2x Daily Cloud LLM RSI Scientist"]
    L2 --> IMP["Bounded Auto-Implementer & 4-Pillar Evals"]
    IMP --> CFG["Live Strategy Config"]
    CFG --> PS
```

---

## Active Strategies

| Bucket | Structure | Markets | Settlement Policy | Status |
| :--- | :--- | :--- | :--- | :--- |
| **Mode-C 3F Push-Shield** | 3-match European Tier-1 slips (`1.65x–2.00x`) | Integer lines: `Under 4.0`, `Under 5.0`, `Over 2.0` (exact line refunds) | Hold to 100% settlement (`0%` cashout fee leak) | **Primary Core Edge** (`15W–4L`, `+30.2%` ROI) |
| **Shadow Edge Discovery Lab** | Zero-risk forward paper-trading & automated HT/FT grading | `1H/2H Asian Handicap +1.0`, `1H U2.0`, `2H U3.0/O1.0`, `FT AH +1.0` | Promotion gate: `N >= 30`, `ROI >= +3%`, `Surv >= 82%` | **Active R&D** (`58+` live paper bets) |
| **50F Full-Ride (`@ 1.01`)** | 50-match low-odds football slips (`~1.64x`) | `Underdog to Win Both Halves: No @ 1.01` | Closed Dec 21 (`960QWE` locked `+11.00 GHS`) | **Deprecated (Dec 20)** — proved unviable on `922C2U` (`-20.00 GHS`) |
| **Asymmetric Moonshots** | High-multiplier slips (`>= 15x / 100x+`) | Strict `>= 98%` RTP filter | Profit-lock cashout enabled (`>= 3.5x` stake) | **Decommissioned** (Dec 7 doctrine pivot) |

---

## Repository Structure

```text
Jac/
├── .github/workflows/
│   ├── syndicate_24_7_cron.yml      # Layer 1: 24/7 monitoring, CLV, Shadow Lab, execution & Pages sync
│   └── jac_rsi_scientist.yml        # Layer 2: 2x daily Cloud LLM RSI audit, auto-promoter & evals
├── data/
│   ├── jac_core_doctrine.json       # Immutable risk floors & strategy rules (anti-drift anchor)
│   ├── rsi_strategy_config.json     # Live bounded strategy parameters evolved by Cloud RSI
│   ├── agent_eval_scorecard.json    # Latest 4-pillar Agent Eval & anti-drift scorecard
│   ├── clv_timing_research.json     # Cross-sectional & longitudinal pre-match vig/CLV study
│   ├── shadow_edge_lab_report.json  # Live Shadow Edge Discovery Lab leaderboard & calibration lift
│   └── syndicate_ledger.sqlite      # Public audited SQLite ledger
├── syndicate/
│   ├── autonomous_push_shield.js    # Mode-C 3F integer push-shield discovery engine
│   ├── execute_vetted_queue.js      # Hard-guarded order placement executor
│   ├── monitor_syndicate_bets.js    # Live settlement & multiplier-aware cashout monitor
│   ├── clv_odds_tracker.js          # Zero-Chromium pre-match odds-drift collector
│   ├── shadow_edge_lab.js           # Multi-market shadow paper-trader & automated HT/FT grader
│   ├── edge_evolution_engine.js     # Empirical survival auditor & circuit breaker
│   ├── rsi_scientist.js             # Cloud LLM Quant Scientist (Gemini API)
│   ├── rsi_auto_implementer.js      # Test- & eval-gated parameter promoter with atomic rollback
│   ├── run_agent_evals.js           # 4-pillar Agent Evals & adversarial trap benchmark
│   └── render_syndicate_terminal.py # Static HTML generator for GitHub Pages
├── docs/                            # Strategy Audit, RSI Daily Brief, Post-Mortem & Runbook
└── test/                            # Automated Node.js unit & eval test suite
```

---

## Quickstart

```bash
git clone https://github.com/amoakoh22/Jac.git
cd Jac
npm ci
npm test                 # Run unit & guardrail tests
npm run eval:strict      # Run 4-pillar Agent Evals & anti-drift suite
```

Dry-run the scanners locally without placing live orders:

```bash
node syndicate/autonomous_push_shield.js --dry-run
node syndicate/rsi_scientist.js --dry-run
```

---

## Documentation

- [Live Audited Dashboard](https://amoakoh22.github.io/Jac/)
- [Daily Cloud AI Quant Brief](docs/RSI_DAILY_BRIEF.md)
- [Strategy Edge Audit](docs/STRATEGY_EDGE_AUDIT.md)
- [Dec 7 Post-Mortem Doctrine](docs/POST_MORTEM_REFLECTION_DEC7.md)
- [24/7 Operations & Handover Runbook](docs/HANDOVER_RUNBOOK.md)
- [Contributing Guide](CONTRIBUTING.md)

---

## Security & Disclaimer

All credentials, session states, and API keys are stored exclusively in encrypted GitHub Actions Secrets and never committed to git. See [SECURITY.md](SECURITY.md).

This repository is an open-source quantitative research and software engineering project published for transparency. Sports wagering carries real financial risk; never risk capital you cannot afford to lose.
