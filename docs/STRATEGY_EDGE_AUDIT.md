# Jac Strategy Profitability & Statistical Edge Audit

- **Audited UTC:** `2026-12-02T15:34Z`
- **Source of Truth:** `data/syndicate_ledger.sqlite` (`syndicate_codehub_bullets`, `syndicate_creator_anchor_ledger`)
- **Liquid Wallet:** `GHS 169.96` (`FT55K3` Vault Step 2 live @ `1/3 WON`, cashout `GHS 2.31`)

## 1. Verified Strategy Leaderboard (Settled Slips Only)

| Plan / Strategy | Record (N) | Total Staked | Net PnL | ROI | Statistical Edge Assessment |
| :--- | :---: | ---: | ---: | ---: | :--- |
| **Mode C: 3F Integer Push Vault** (`ELVXWA`, `C2P3EB`, `C24RYD`, `BVM57R`) | **3W – 1L** (`N=4`) | `GHS 10.77` | **`+GHS 3.36`** | **`+31.2%`** | **Strongest live candidate** — profitable and structurally sound (`>=98.0%` RTP + integer push shield + 3% multi-bonus), but `N=4` is too small for statistical proof (`N >= 30–50` required). |
| **Mode B: `@1.01` Fortress** (`C36TTY`, `C3GCWW`) | **2W – 0L** (`N=2`) | `GHS 4.00` | **`+GHS 1.31`** | **`+32.8%`** | **Not a real edge** — lucky outcome on `-14.5%` EV (`0.9870^50 = 51.98%` × `1.64x = 0.855`); banned under `rule_30`. Low-vig Team Total markets (`99.69%` avg RTP) are worth porting to `1.20+` lines. |
| **Early Cashout / Low-Odds Multiples** | 0W – 0L – 4 CO (`N=4`) | `GHS 4.00` | `GHS 0.00` | `0.0%` | Break-even. |
| **Mode A / CodeHub Mega-Jackpots (`25x–64,000x`)** | **0W – 17L – 1 CO** (`N=18`) | `GHS 45.00` | **`-GHS 44.00`** | **`-97.8%`** | **Primary loss driver.** Six near-miss slips (`9121S3`, `F9QK8B`, `D40MWN`, `FDT8WA`, `BKJ0JX`, `F4JQ4M`) won 10–17 legs and busted on 1–3 fragile legs (`1H Under 2.5`, `Under 4.5`, `Under 3.5`, low-RTP `Over 1.5`). |

## 2. Re-Engineering Controls Deployed
- **Mode C Vault Integrity (`240a5f8`):** Appended UTC date tag to `bulletId` in `syndicate/deploy_mode_c_vault.js` so ladder resets never overwrite prior winning steps (`ELVXWA` and `C2P3EB` restored in SQLite).
- **Near-Miss Armor (`b560cee`):** Added `SOLO` mid-flight profit-lock (`>= 3.5x` stake when no leg is live) in `syndicate/monitor_syndicate_bets.js`, plus `25x+` Sweet-Spot Mid-Jackpot fallback and 3h `SKIPPED_NO_CANDIDATE` retry cooldown in `syndicate/autonomous_orchestrator.js`.
- **Expanded Scanner (`c9e4b5d`):** Widened Mode A odds band to `[1.20, 1.85]` while keeping `min_betradar_rtp = 0.98` and all Hermes market bans strictly enforced; bumped settled history `pageSize` to `30`.
