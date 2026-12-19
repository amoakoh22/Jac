'use strict';

/**
 * Jac Syndicate — Autonomous Edge Evolution Engine
 *
 * Continuously audits `data/syndicate_ledger.sqlite` on every active cloud cycle to:
 *   1. Compute empirical leg-level survival rates (WON + VOID push) across every market & league.
 *   2. Enforce an automatic Empirical Circuit Breaker: pauses autonomous Push-Shield deployment
 *      if `UNDER_4_0` leg survival drops below 75% (on N >= 15 settled legs).
 *   3. Auto-blacklist any league whose settled leg survival drops below 75% (on N >= 4).
 *   4. Persist `data/edge_evolution_report.json` so `autonomous_push_shield.js` self-calibrates
 *      from Jac's own live empirical performance with zero human intervention.
 */

const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

const ROOT_DIR = path.resolve(__dirname, '..');
const DB_PATH = path.join(ROOT_DIR, 'data', 'syndicate_ledger.sqlite');
const REPORT_PATH = path.join(ROOT_DIR, 'data', 'edge_evolution_report.json');

const STATIC_BANNED_LEAGUES = [
  'Eredivisie',
  'Eerste Divisie',
  'U19',
  'U20',
  'U21',
  'U23',
  'Youth',
  'Primavera',
  'Women',
  'Reserve',
  'Amateur',
  'National League',
];

function classifyMarket(selection) {
  const s = String(selection || '').toLowerCase();
  if (/under\s*4(\.0)?(\s|@|$)/.test(s) && !/4\.5/.test(s)) return 'UNDER_4_0';
  if (/under\s*5(\.0)?(\s|@|$)/.test(s) && !/5\.5/.test(s)) return 'UNDER_5_0';
  if (/over\s*2(\.0)?(\s|@|$)/.test(s) && !/2\.5/.test(s)) return 'OVER_2_0';
  if (/under\s*3(\.0)?(\s|@|$)/.test(s) && !/3\.5/.test(s)) return 'UNDER_3_0';
  if (/under\s*4\.5/.test(s)) return 'UNDER_4_5';
  if (/under\s*3\.5/.test(s)) return 'UNDER_3_5';
  if (/over\s*1\.5/.test(s)) return 'OVER_1_5';
  if (/win both halves:\s*no/.test(s)) return 'WIN_BOTH_HALVES_NO_101';
  return 'OTHER';
}

function buildEdgeEvolutionReport(dbPath = DB_PATH, now = new Date()) {
  const db = new DatabaseSync(dbPath, { readOnly: true });
  try {
    const legRows = db.prepare(`
      SELECT selection, status, source_code
      FROM syndicate_creator_anchor_ledger
      WHERE status IN ('WON', 'LOST', 'VOID')
    `).all();

    const markets = {};
    for (const r of legRows) {
      const mKey = classifyMarket(r.selection);
      if (!markets[mKey]) markets[mKey] = { n: 0, won: 0, push: 0, lost: 0, survival_rate: 0 };
      markets[mKey].n += 1;
      if (r.status === 'WON') markets[mKey].won += 1;
      else if (r.status === 'VOID') markets[mKey].push += 1;
      else if (r.status === 'LOST') markets[mKey].lost += 1;
    }
    for (const m of Object.values(markets)) {
      m.survival_rate = m.n > 0 ? Math.round(((m.won + m.push) / m.n) * 10000) / 10000 : 0;
    }

    // Check league performance from syndicate_market_performance if populated
    const autoBannedLeagues = new Set();
    try {
      const perfRows = db.prepare(`
        SELECT league, SUM(won_legs) AS w, SUM(lost_legs) AS l
        FROM syndicate_market_performance
        WHERE league IS NOT NULL AND league != '' AND league != 'ALL'
        GROUP BY league
      `).all();
      for (const r of perfRows) {
        const total = Number(r.w || 0) + Number(r.l || 0);
        if (total >= 4) {
          const wr = Number(r.w || 0) / total;
          if (wr < 0.75) autoBannedLeagues.add(String(r.league));
        }
      }
    } catch {
      // Table optional in test fixtures
    }

    // Check Push-Shield ticket-level stats
    const pushTickets = db.prepare(`
      SELECT booking_code, stake, realized_pnl, status, ticket_role
      FROM syndicate_codehub_bullets
      WHERE status IN ('WON', 'LOST')
        AND (ticket_role = 'VAULT_STEP' OR booking_code IN ('EESWX1', 'AWRRTN', 'DXK5MS', 'ER55VZ', '9GN6HW'))
    `).all();

    let psW = 0;
    let psL = 0;
    let psStaked = 0;
    let psPnl = 0;
    for (const t of pushTickets) {
      if (t.status === 'WON') psW += 1;
      else if (t.status === 'LOST') psL += 1;
      psStaked += Number(t.stake || 0);
      psPnl += Number(t.realized_pnl || 0);
    }

    const u4 = markets.UNDER_4_0 || { n: 0, won: 0, push: 0, lost: 0, survival_rate: 0 };
    const circuitBreakerTripped = u4.n >= 15 && u4.survival_rate < 0.75;
    const circuitBreakerReason = circuitBreakerTripped
      ? `UNDER_4_0 empirical survival ${(u4.survival_rate * 100).toFixed(1)}% < 75.0% floor (N=${u4.n})`
      : 'OK';

    // Preserve prior autonomous scan timestamp if report already exists
    let lastAutoScanUtc = null;
    let lastAutoScanNote = null;
    try {
      if (fs.existsSync(REPORT_PATH)) {
        const prev = JSON.parse(fs.readFileSync(REPORT_PATH, 'utf8'));
        lastAutoScanUtc = prev.last_auto_scan_utc || null;
        lastAutoScanNote = prev.last_auto_scan_note || null;
      }
    } catch {}

    return {
      updated_utc: now.toISOString(),
      circuit_breaker: {
        active: circuitBreakerTripped,
        status: circuitBreakerTripped ? 'PAUSED' : 'GREEN',
        reason: circuitBreakerReason,
        u4_sample_size: u4.n,
        u4_survival_rate: u4.survival_rate,
      },
      push_shield_summary: {
        settled_tickets: psW + psL,
        won: psW,
        lost: psL,
        win_rate: (psW + psL) > 0 ? Math.round((psW / (psW + psL)) * 10000) / 10000 : 0,
        total_staked_ghs: Math.round(psStaked * 100) / 100,
        realized_pnl_ghs: Math.round(psPnl * 100) / 100,
        roi: psStaked > 0 ? Math.round((psPnl / psStaked) * 10000) / 10000 : 0,
      },
      markets,
      static_banned_leagues: STATIC_BANNED_LEAGUES,
      auto_banned_leagues: [...autoBannedLeagues].sort(),
      last_auto_scan_utc: lastAutoScanUtc,
      last_auto_scan_note: lastAutoScanNote,
    };
  } finally {
    db.close();
  }
}

function runCli() {
  const report = buildEdgeEvolutionReport(DB_PATH, new Date());
  fs.writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2) + '\n', 'utf8');
  const ps = report.push_shield_summary;
  console.log(
    `[EdgeEvolution] Circuit=${report.circuit_breaker.status} | U4.0 Survival=${(report.circuit_breaker.u4_survival_rate * 100).toFixed(1)}% (N=${report.circuit_breaker.u4_sample_size}) | Push-Shield=${ps.won}W-${ps.lost}L (+GHS ${ps.realized_pnl_ghs.toFixed(2)}, ${(ps.roi * 100).toFixed(1)}% ROI) | AutoBannedLeagues=${report.auto_banned_leagues.length}`
  );
  return report;
}

if (require.main === module) {
  runCli();
}

module.exports = {
  classifyMarket,
  buildEdgeEvolutionReport,
  STATIC_BANNED_LEAGUES,
  REPORT_PATH,
};
