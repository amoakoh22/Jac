# Contributing to Jac

Thank you for your interest in **Jac** — an open-source, profit-first quantitative research and autonomous execution engine.

## Ground Rules for Every Contribution

1. **Evidence Over Hype:** Every strategy change or new betting market hypothesis must include backtested or live empirical math (sample size `N`, hit rate, vig/RTP, and expected value).
2. **Never Weaken Risk Guardrails:** Pull requests must never weaken `LIQUID_CASH_FLOOR`, `PROFIT_LOCK_FLOOR`, the `12%` single-ticket cap, or `0%` cross-ticket correlation checks.
3. **Zero Secrets or PII:** Never commit files under `runtime/`, `.env`, phone numbers, session states, or banking identifiers.
4. **Tests Required:** All changes must pass the automated test suite before merge:
   ```bash
   npm test
   ```

## Collaboration Loop With the Cloud LLM RSI Scientist

Jac's Cloud AI Scientist publishes automated research briefs twice daily to [`docs/RSI_DAILY_BRIEF.md`](docs/RSI_DAILY_BRIEF.md) and opens GitHub Issues on `HIGH`-priority leaks or edge discoveries. Contributors can pick up any verified hypothesis from the brief, build a backtest under `test/`, and open a Pull Request.
