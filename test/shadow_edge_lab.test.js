'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');
const {
  ensureShadowSchema,
  teamsMatch,
  parseEspnHalfScores,
  gradeShadowOutcome,
  buildShadowEdgeReport,
} = require('../syndicate/shadow_edge_lab');

test('parseEspnHalfScores splits 1H (incl 45+2 stoppage) vs 2H (46+) and rejects mismatched totals', () => {
  const validComp = {
    status: { type: { name: 'STATUS_FULL_TIME' } },
    competitors: [
      { homeAway: 'home', score: '2', team: { id: '10', displayName: 'Arsenal' } },
      { homeAway: 'away', score: '1', team: { id: '20', displayName: 'Fulham' } },
    ],
    details: [
      { scoringPlay: true, team: { id: '10' }, clock: { displayValue: "14'" } },
      { scoringPlay: true, team: { id: '20' }, clock: { displayValue: "45'+2'" } },
      { scoringPlay: true, team: { id: '10' }, clock: { displayValue: "68'" } },
      { scoringPlay: false, team: { id: '20' }, clock: { displayValue: "70'" } },
    ],
  };
  const parsed = parseEspnHalfScores(validComp);
  assert.deepEqual(parsed, {
    homeTeam: 'Arsenal',
    awayTeam: 'Fulham',
    h1Home: 1,
    h1Away: 1,
    h2Home: 1,
    h2Away: 0,
    ftHome: 2,
    ftAway: 1,
  });

  // Mismatched details vs final score must be rejected (null)
  const brokenComp = {
    ...validComp,
    details: [{ scoringPlay: true, team: { id: '10' }, clock: { displayValue: "14'" } }],
  };
  assert.equal(parseEspnHalfScores(brokenComp), null);
});

test('gradeShadowOutcome grades exact integer WIN / PUSH / LOST across 1H/2H AH and Totals', () => {
  // Match: H1 0-1 (total 1), H2 2-1 (total 3), FT 2-2 (total 4)
  const scores = { h1Home: 0, h1Away: 1, h2Home: 2, h2Away: 1, ftHome: 2, ftAway: 2 };

  // H1 Home +1.0 -> trailing 0-1 at HT -> exact PUSH (1.00x, 0.00 PnL)
  assert.deepEqual(gradeShadowOutcome('H1_AH_PLUS_1', 'HOME', 1.18, scores), {
    status: 'PUSH', realizedMult: 1, paperPnl10: 0,
  });
  // H1 Away +1.0 -> leading 1-0 at HT -> WON
  assert.deepEqual(gradeShadowOutcome('H1_AH_PLUS_1', 'AWAY', 1.15, scores), {
    status: 'WON', realizedMult: 1.15, paperPnl10: 1.5,
  });
  // H1 Under 2.0 -> 1 goal -> WON
  assert.equal(gradeShadowOutcome('H1_UNDER_2_0', 'UNDER', 1.22, scores).status, 'WON');
  // H2 Under 3.0 -> exact 3 goals -> PUSH
  assert.equal(gradeShadowOutcome('H2_UNDER_3_0', 'UNDER', 1.14, scores).status, 'PUSH');
  // H2 Over 1.0 -> 3 goals -> WON
  assert.equal(gradeShadowOutcome('H2_OVER_1_0', 'OVER', 1.25, scores).status, 'WON');
  // FT Under 4.0 -> exact 4 goals -> PUSH
  assert.equal(gradeShadowOutcome('FT_UNDER_4_0', 'UNDER', 1.20, scores).status, 'PUSH');

  // Blowout H1 0-2 -> H1 Home +1.0 LOST (-10.00)
  const blowout = { h1Home: 0, h1Away: 2, h2Home: 0, h2Away: 0, ftHome: 0, ftAway: 2 };
  assert.deepEqual(gradeShadowOutcome('H1_AH_PLUS_1', 'HOME', 1.18, blowout), {
    status: 'LOST', realizedMult: 0, paperPnl10: -10,
  });
});

test('teamsMatch normalizes SportyBet vs ESPN club names accurately', () => {
  assert.equal(teamsMatch('AFC Bournemouth', 'Bournemouth'), true);
  assert.equal(teamsMatch('Millwall FC', 'Millwall'), true);
  assert.equal(teamsMatch('Wolves', 'Wolverhampton Wanderers'), true);
  assert.equal(teamsMatch('Man Utd', 'Manchester United'), true);
  assert.equal(teamsMatch('Man City', 'Manchester City'), true);
  assert.equal(teamsMatch('Man Utd', 'Manchester City'), false);
  assert.equal(teamsMatch('Inter', 'Internazionale'), true);
  assert.equal(teamsMatch('AC Milan', 'Internazionale'), false);
  assert.equal(teamsMatch('Sporting', 'Sporting CP'), true);
  assert.equal(teamsMatch('Athletic Bilbao', 'Athletic Club'), true);
  assert.equal(teamsMatch('RC Deportivo de A Coruna', 'Deportivo La Coruña'), true);
  assert.equal(teamsMatch('Brighton', 'Brighton & Hove Albion'), true);
  assert.equal(teamsMatch('Preston North End', 'Preston North End'), true);
  assert.equal(teamsMatch('Arsenal', 'Chelsea'), false);
});

test('buildShadowEdgeReport enforces N>=30 promotion gate & computes calibration lift accurately', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'jac-shadow-'));
  const dbPath = path.join(tmpDir, 'shadow.sqlite');
  const db = new DatabaseSync(dbPath);
  ensureShadowSchema(db);
  const ins = db.prepare(`
    INSERT INTO syndicate_shadow_edge_bets (
      event_id, match_name, league, country, kickoff_utc, captured_utc, lead_hours,
      market_family, market_id, specifier, outcome_id, side, selection,
      odds, opp_odds, betradar_prob, betradar_ev, two_way_rtp,
      status, h1_home, h1_away, ft_home, ft_away, realized_mult, paper_pnl_10ghs, graded_utc
    ) VALUES (?, ?, 'Premier League', 'England', '2027-01-01T15:00:00Z', '2026-12-31T10:00:00Z', 29.0,
      'H1_AH_PLUS_1', '66', 'hcp=-1', '1715', 'AWAY', '1H Asian Handicap: Away (+1.0)',
      1.20, 4.90, 0.815, 0.978, 0.964,
      ?, 0, 0, 1, 1, ?, ?, '2027-01-01T17:00:00Z')
  `);
  // Insert 32 graded bets: 26 WON (+2.00 each = +52), 4 PUSH (0), 2 LOST (-20) -> net +32 on 320 staked (+10% ROI, 93.75% surv)
  for (let i = 0; i < 26; i++) ins.run(`ev_w_${i}`, `Home${i} vs Away${i}`, 'WON', 1.20, 2.0);
  for (let i = 0; i < 4; i++)  ins.run(`ev_p_${i}`, `HomeP${i} vs AwayP${i}`, 'PUSH', 1.00, 0.0);
  for (let i = 0; i < 2; i++)  ins.run(`ev_l_${i}`, `HomeL${i} vs AwayL${i}`, 'LOST', 0.00, -10.0);
  db.close();

  const rep = buildShadowEdgeReport(dbPath, new Date('2027-01-02T00:00:00Z'));
  const h1 = rep.leaderboard.find(x => x.family === 'H1_AH_PLUS_1');
  assert.equal(h1.graded, 32);
  assert.equal(h1.paper_pnl_ghs, 32.0);
  assert.equal(h1.paper_roi, 0.1);
  assert.equal(h1.survival_rate, 0.9375);
  assert.ok(h1.calibration_lift > 0.10, `Expected positive calibration lift, got ${h1.calibration_lift}`);
  assert.equal(h1.promotion_verdict, 'PROMOTION_READY');
  assert.deepEqual(rep.totals.promotion_ready_markets, ['H1_AH_PLUS_1']);

  fs.rmSync(tmpDir, { recursive: true, force: true });
});
