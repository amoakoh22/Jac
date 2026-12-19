'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { classifyMarket, buildEdgeEvolutionReport } = require('../syndicate/edge_evolution_engine');
const {
  getMaxSlotsForDate,
  normalizeTeamPair,
  isLeagueBanned,
  selectBestDisjointTriple,
} = require('../syndicate/autonomous_push_shield');
const { evaluateAutoCashoutDecision } = require('../syndicate/monitor_syndicate_bets');

test('classifyMarket separates integer push-shield lines from half-lines', () => {
  assert.equal(classifyMarket('Over/Under: Under 4 @1.2100'), 'UNDER_4_0');
  assert.equal(classifyMarket('Over/Under: Under 4.0'), 'UNDER_4_0');
  assert.equal(classifyMarket('Over/Under: Under 4.5 @1.15'), 'UNDER_4_5');
  assert.equal(classifyMarket('Over/Under: Under 5.0 @1.10'), 'UNDER_5_0');
  assert.equal(classifyMarket('Over/Under: Over 2.0 @1.22'), 'OVER_2_0');
  assert.equal(classifyMarket('Away Team to Win Both Halves: No @1.0100'), 'WIN_BOTH_HALVES_NO_101');
});

test('getMaxSlotsForDate enforces 3 slots on Fri-Sun and 2 slots on Mon-Thu', () => {
  assert.equal(getMaxSlotsForDate(new Date('2026-12-19T10:00:00Z')), 3); // Sat
  assert.equal(getMaxSlotsForDate(new Date('2026-12-20T10:00:00Z')), 3); // Sun
  assert.equal(getMaxSlotsForDate(new Date('2026-12-18T10:00:00Z')), 3); // Fri
  assert.equal(getMaxSlotsForDate(new Date('2026-12-16T10:00:00Z')), 2); // Wed
  assert.equal(getMaxSlotsForDate(new Date('2026-12-21T10:00:00Z')), 2); // Mon
});

test('normalizeTeamPair and isLeagueBanned enforce rematch & Eredivisie exclusions', () => {
  assert.equal(
    normalizeTeamPair('Crystal Palace vs Sunderland AFC'),
    normalizeTeamPair('Sunderland AFC vs Crystal Palace')
  );
  const banned = new Set(['Eredivisie', 'Youth']);
  assert.equal(isLeagueBanned('Eredivisie', 'Netherlands', banned), true);
  assert.equal(isLeagueBanned('LaLiga', 'Spain', banned), false);
});

test('selectBestDisjointTriple allows simultaneous kickoffs and prefers highest EV + fastest settlement', () => {
  const base = Date.parse('2026-12-19T15:00:00Z');
  const cands = [
    { eventId: 'e1', matchName: 'A vs B', uOdds: 1.13, singleEv: 0.992, startTime: base },
    { eventId: 'e2', matchName: 'C vs D', uOdds: 1.13, singleEv: 0.990, startTime: base },
    { eventId: 'e3', matchName: 'E vs F', uOdds: 1.11, singleEv: 0.993, startTime: base },
    { eventId: 'e4', matchName: 'G vs H', uOdds: 1.25, singleEv: 0.986, startTime: base + 24 * 3600 * 1000 },
  ];
  const picked = selectBestDisjointTriple(cands, 1.38);
  assert.ok(picked);
  assert.deepEqual(picked.trio.map(x => x.eventId).sort(), ['e1', 'e2', 'e3']);
  assert.equal(picked.spanMs, 0);
  assert.ok(picked.combOdds >= 1.41);
});

test('evaluateAutoCashoutDecision NEVER cashes out 3F Push-Shields (0% vig leak) but DOES lock 50F at >=88%', () => {
  // 3F Push-Shield (9GN6HW / ER55VZ): even at 89% equity, must HOLD to full settlement!
  const ps3f = { kind: 'BULLET', role: 'TACTICAL_VETTED', number: 3, stake: 10.0, total_odds: 1.42, potential_payout: 14.17 };
  assert.equal(evaluateAutoCashoutDecision(ps3f, { cashoutOffer: 12.60, anyLiveLeg: false, autoCashout: true }).trigger, false);
  assert.equal(evaluateAutoCashoutDecision(ps3f, { cashoutOffer: 12.60, anyLiveLeg: true, autoCashout: true }).trigger, false);

  // 50F @ 1.01 marathon (960QWE): auto-locks profit at >= 88% equity when no leg is live
  const f50 = { kind: 'BULLET', role: 'TACTICAL_VETTED', number: 50, stake: 20.0, total_odds: 1.64, potential_payout: 32.89 };
  assert.equal(evaluateAutoCashoutDecision(f50, { cashoutOffer: 27.55, anyLiveLeg: false, autoCashout: true }).trigger, false); // 83.8% -> hold
  assert.equal(evaluateAutoCashoutDecision(f50, { cashoutOffer: 29.10, anyLiveLeg: true, autoCashout: true }).trigger, false);  // live leg -> wait
  assert.equal(evaluateAutoCashoutDecision(f50, { cashoutOffer: 29.10, anyLiveLeg: false, autoCashout: true }).trigger, true);  // 88.5% -> lock!

  // High-odds SOLO (>=15x): mid-flight harvest at >= 3.5x stake
  const solo = { kind: 'BULLET', role: 'SOLO', number: 15, stake: 3.0, total_odds: 90.0, potential_payout: 270.0 };
  assert.equal(evaluateAutoCashoutDecision(solo, { cashoutOffer: 11.0, anyLiveLeg: false, autoCashout: true }).trigger, true);
});

test('buildEdgeEvolutionReport audits live SQLite ledger with GREEN circuit breaker', () => {
  const report = buildEdgeEvolutionReport();
  assert.equal(report.circuit_breaker.status, 'GREEN');
  assert.equal(report.circuit_breaker.active, false);
  assert.ok(report.circuit_breaker.u4_sample_size >= 15);
  assert.ok(report.circuit_breaker.u4_survival_rate >= 0.90);
});

test('clv_odds_tracker classifies lead-time buckets and auto-shifts RSI entry window at N>=25 pairs', () => {
  const os = require('os');
  const path = require('path');
  const fs = require('fs');
  const { DatabaseSync } = require('node:sqlite');
  const { classifyLeadTimeBucket, ensureClvSchema, analyzeClvTiming } = require('../syndicate/clv_odds_tracker');

  assert.equal(classifyLeadTimeBucket(1.2), 'T_0_2H_CLOSE');
  assert.equal(classifyLeadTimeBucket(4.5), 'T_2_6H');
  assert.equal(classifyLeadTimeBucket(10.0), 'T_6_12H');
  assert.equal(classifyLeadTimeBucket(18.0), 'T_12_24H');
  assert.equal(classifyLeadTimeBucket(36.0), 'T_24_48H');
  assert.equal(classifyLeadTimeBucket(60.0), 'T_48_72H');
  assert.equal(classifyLeadTimeBucket(96.0), 'T_72H_PLUS');

  // Synthetic DB with 26 matches where Matchday Close beats 12-24h Early by +0.40% EV
  const tmpDb = path.join(os.tmpdir(), `jac_clv_test_${Date.now()}.sqlite`);
  try {
    const db = new DatabaseSync(tmpDb);
    ensureClvSchema(db);
    const ins = db.prepare(`
      INSERT INTO syndicate_odds_drift_snapshots (
        event_id, league, country, match_name, kickoff_utc, captured_at_utc,
        hours_to_kickoff, time_bucket, u4_odds, o4_odds, u4_prob, two_way_rtp, u4_ev
      ) VALUES (?, 'LaLiga', 'Spain', 'A vs B', '2026-12-20T15:00:00Z', '2026-12-19T15:00:00Z', ?, ?, ?, 5.5, 0.84, 0.96, ?)
    `);
    for (let i = 0; i < 26; i++) {
      ins.run(`ev_${i}`, 18.0, 'T_12_24H', 1.17, 0.9820);
      ins.run(`ev_${i}`, 1.0, 'T_0_2H_CLOSE', 1.18, 0.9860);
    }
    db.close();

    const rep = analyzeClvTiming(tmpDb);
    assert.equal(rep.rsi_entry_timing_policy.mode, 'RSI_LONGITUDINAL_MATCHDAY_OPTIMAL');
    assert.equal(rep.rsi_entry_timing_policy.recommended_max_hours, 8.0);
  } finally {
    if (fs.existsSync(tmpDb)) fs.unlinkSync(tmpDb);
  }
});
