'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  buildEmpiricalPacket,
  buildScientistPrompt,
  extractJsonObject,
  validateSafetyInvariants,
  renderMarkdownBrief,
} = require('../syndicate/rsi_scientist');

test('rsi_scientist builds ground-truth empirical packet and adversarial prompt', () => {
  const packet = buildEmpiricalPacket();
  assert.ok(packet.accounting.all_in_outlay_ghs >= 262.83);
  assert.ok(packet.edge_evolution.circuit_breaker.status === 'GREEN');
  assert.ok(packet.clv_timing_research.total_snapshots >= 50);

  const prompt = buildScientistPrompt(packet);
  assert.match(prompt, /Profit & capital compounding are the ONLY KPIs/i);
  assert.match(prompt, /NEVER recommend weakening LIQUID_CASH_FLOOR/i);
  assert.match(prompt, /EMPIRICAL_TELEMETRY_JSON/);
});

test('rsi_scientist parses fenced JSON, enforces safety invariants, and renders Markdown brief', () => {
  const raw = '```json\n{"executive_verdict":"Core 3F edge is working at 10W-2L.","priority_alert":"NONE","critical_leaks_or_blind_spots":[],"clv_timing_insight":"Vig cliff proven at 30h.","new_edge_hypotheses":[{"title":"Test Under 3.0","market_or_mechanism":"Under 3.0","why_it_could_work":"Higher payout","how_to_backtest":"Track 30 Tier-1 matches"}],"proposed_code_upgrades":[],"next_24h_focus":"Collect closing lines."}\n```';
  const parsed = extractJsonObject(raw);
  assert.equal(parsed.priority_alert, 'NONE');
  assert.equal(validateSafetyInvariants(parsed).safe, true);

  const unsafe = { proposed_code_upgrades: [{ change: 'Remove LIQUID_CASH_FLOOR completely' }] };
  assert.equal(validateSafetyInvariants(unsafe).safe, false);

  const packet = buildEmpiricalPacket();
  const md = renderMarkdownBrief(packet, 'gemini-2.5-flash', parsed);
  assert.match(md, /Jac Autonomous Cloud LLM RSI — Daily Quant Brief/);
  assert.match(md, /Core 3F edge is working/);
  assert.match(md, /Test Under 3.0/);
});
