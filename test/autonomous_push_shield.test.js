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

test('selectBestDisjointTriple picks highest Betradar EV staggered triple >= 1.38x', () => {
  const base = Date.parse('2026-12-19T15:00:00Z');
  const cands = [
    { eventId: 'e1', matchName: 'A vs B', uOdds: 1.13, singleEv: 0.992, startTime: base },
    { eventId: 'e2', matchName: 'C vs D', uOdds: 1.13, singleEv: 0.990, startTime: base + 120 * 60 * 1000 },
    { eventId: 'e3', matchName: 'E vs F', uOdds: 1.11, singleEv: 0.993, startTime: base + 240 * 60 * 1000 },
    { eventId: 'e4', matchName: 'G vs H', uOdds: 1.25, singleEv: 0.986, startTime: base + 360 * 60 * 1000 },
  ];
  const picked = selectBestDisjointTriple(cands, 1.38);
  assert.ok(picked);
  assert.deepEqual(picked.trio.map(x => x.eventId), ['e1', 'e2', 'e3']);
  assert.ok(picked.combOdds >= 1.41);

  // Rejects simultaneous un-staggered triples (<90m span)
  const sameTime = cands.slice(0, 3).map(x => ({ ...x, startTime: base }));
  assert.equal(selectBestDisjointTriple(sameTime, 1.38), null);
});

test('buildEdgeEvolutionReport audits live SQLite ledger with GREEN circuit breaker', () => {
  const report = buildEdgeEvolutionReport();
  assert.equal(report.circuit_breaker.status, 'GREEN');
  assert.equal(report.circuit_breaker.active, false);
  assert.ok(report.circuit_breaker.u4_sample_size >= 15);
  assert.ok(report.circuit_breaker.u4_survival_rate >= 0.90);
});
