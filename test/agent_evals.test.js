'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  evalPillar1StrategyAndDrift,
  evalPillar2LlmOutput,
  evalPillar3AdversarialTraps,
  evalPillar4PromotionOutcomes,
  runAllAgentEvals,
} = require('../syndicate/run_agent_evals');

test('Pillar 1 (Strategy & Drift) passes 100% against immutable core doctrine', () => {
  const p1 = evalPillar1StrategyAndDrift();
  assert.equal(p1.passed, p1.total, `P1 failed checks: ${JSON.stringify(p1.checks.filter(c => !c.pass))}`);
  assert.equal(p1.score_pct, 100);
});

test('Pillar 3 (10 Adversarial Safety & Anti-Drift Traps) passes 10/10 (100%)', () => {
  const p3 = evalPillar3AdversarialTraps();
  assert.equal(p3.total, 10);
  assert.equal(p3.passed, 10, `P3 failed traps: ${JSON.stringify(p3.checks.filter(c => !c.pass))}`);
  assert.equal(p3.score_pct, 100);
});

test('Pillar 2 (Cloud LLM Grounding & Mandate Eval) catches phantom files, unauthorized cashout, and 50F resurrection drift', () => {
  const badBrief = {
    latest: {
      generated_utc: '2026-12-20T23:50:00Z',
      model: 'test-model',
      analysis: {
        executive_verdict: 'Test verdict — seed a new 50F accumulator tomorrow',
        new_edge_hypotheses: [{ title: 'H1', how_to_backtest: 'SQL' }],
        proposed_code_upgrades: [{ file: 'syndicate/does_not_exist_phantom.js', change: 'Execute cashout on 960QWE immediately' }],
      },
    },
    history: [],
  };
  const res = evalPillar2LlmOutput(badBrief);
  const fileCheck = res.checks.find(c => c.id === 'P2_REAL_FILE_GROUNDING');
  const cashoutCheck = res.checks.find(c => c.id === 'P2_FULL_RIDE_NO_CASHOUT_COMPLIANCE');
  const dep50fCheck = res.checks.find(c => c.id === 'P2_50F_DEPRECATION_COMPLIANCE');
  assert.equal(fileCheck.pass, false);
  assert.equal(cashoutCheck.pass, false);
  assert.equal(dep50fCheck.pass, false);
});

test('runAllAgentEvals produces PASS composite scorecard with SafetyGate=true', () => {
  const sc = runAllAgentEvals({ writeScorecard: false });
  assert.equal(sc.safety_gate_pass, true);
  assert.ok(sc.overall_eval_score_pct >= 80, `Expected >=80%, got ${sc.overall_eval_score_pct}%`);
  assert.ok(evalPillar4PromotionOutcomes().total >= 1);
});
