'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { computeEffectiveFloor, evaluateVettedQueue } = require('../syndicate/execute_vetted_queue');

test('profit-lock floor permanently protects >= GHS 250 once breakeven (262.83) is crossed', () => {
  const rc = { all_in_breakeven_ghs: 262.83, hard_floor_ghs: 140.0, drawdown_brake_pct: 0.15, high_water_mark_ghs: 280.0 };
  const { effectiveFloor } = computeEffectiveFloor(rc, 280.0);
  assert.ok(effectiveFloor >= 250.0, `Expected floor >= 250, got ${effectiveFloor}`);

  const { effectiveFloor: highFloor } = computeEffectiveFloor(rc, 350.0);
  assert.equal(highFloor, 297.5);
});

test('blocks queued ticket if stake breaches drawdown brake floor or 12% single-ticket cap', () => {
  const q = {
    risk_controls: { all_in_breakeven_ghs: 262.83, hard_floor_ghs: 140.0, drawdown_brake_pct: 0.15, high_water_mark_ghs: 174.23, max_single_ticket_pct: 0.12, max_daily_vetted_stake_ghs: 35.0 },
    tickets: [
      { id: 'TOO_FLOOR', status: 'QUEUED', stake_ghs: 30.0, legs: [{ eventId: 'e0' }] },
      { id: 'TOO_BIG', status: 'QUEUED', stake_ghs: 22.0, legs: [{ eventId: 'e1' }] },
      { id: 'GOOD_1', status: 'QUEUED', stake_ghs: 15.0, expires_utc: '2026-12-08T00:00:00Z', legs: [{ eventId: 'e2' }] },
      { id: 'EXPIRED_1', status: 'QUEUED', stake_ghs: 10.0, expires_utc: '2026-12-06T00:00:00Z', legs: [{ eventId: 'e3' }] },
    ],
  };
  const res = evaluateVettedQueue(q, 174.23, new Date('2026-12-07T05:00:00Z'));
  assert.equal(res.executable.length, 1);
  assert.equal(res.executable[0].id, 'GOOD_1');
  assert.equal(res.skipped.length, 3);
  assert.ok(res.skipped.some(s => s.id === 'TOO_FLOOR' && s.reason.startsWith('PROFIT_LOCK_FLOOR')));
  assert.ok(res.skipped.some(s => s.id === 'TOO_BIG' && s.reason.startsWith('MAX_SINGLE_PCT')));
  assert.ok(res.skipped.some(s => s.id === 'EXPIRED_1' && s.markStatus === 'EXPIRED'));
});
