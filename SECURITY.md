# Security Policy

## Public Repository Isolation Guarantee

`amoakoh22/Jac` is a **public open-source repository** (including its live GitHub Pages dashboard at https://amoakoh22.github.io/Jac/). To ensure the account and infrastructure remain strictly protected:

1. **Zero Secrets Committed to Git:**
   - All authentication credentials, session cookies, and API keys (`SPORTYBET_PHONE`, `SPORTYBET_PASSWORD`, `JACK_AUTHENTICATED_STATE_JSON`, `GEMINI_API_KEY`) are stored exclusively in encrypted **GitHub Actions Secrets** and hydrated at runtime into the gitignored `runtime/` directory.
   - External scheduling tokens (`GH_PAT`) are scoped strictly to `Actions: Read and write` on this repository and stored only in Google Apps Script Properties.
2. **Zero Personal Banking or Identity PII:**
   - Public ledger files (`data/syndicate_ledger.sqlite`, `data/manual_ledger_entries.json`, `index.html`) record only anonymized trading metrics, match selections, and aggregate operating overhead — never bank account numbers, personal phone numbers, or personal bank balances.
3. **Layer 1 / Layer 2 AI Safety Isolation:**
   - The Cloud LLM RSI Scientist (`syndicate/rsi_scientist.js`) has **read-only research scope** and cannot weaken hard-coded risk floors (`LIQUID_CASH_FLOOR`, `PROFIT_LOCK_FLOOR`, `12%` stake cap) or directly execute live orders without passing automated tests and Layer 1 guardrails.
4. **Database Integrity Gate:**
   - Every automated commit runs `sqlite3 data/syndicate_ledger.sqlite "PRAGMA integrity_check;"` before pushing to `main`.

## Reporting a Security Issue

If you discover a leaked secret, PII exposure, or workflow permission vulnerability in this repository:
- **Do not** open a public issue containing sensitive details.
- Report it privately via GitHub's **Security → Advisories → Report a vulnerability** tab on `amoakoh22/Jac`, or contact the repository owner directly.
