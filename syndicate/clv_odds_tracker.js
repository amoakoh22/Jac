'use strict';

/**
 * Jac Syndicate — RSI Closing Line Value (CLV) & Pre-Match Odds-Drift Tracker
 *
 * Autonomously builds a longitudinal time-series database in SQLite (`syndicate_odds_drift_snapshots`)
 * tracking Tier-1 Football `Under 4.0` odds, Over 4.0 odds, two-way RTP (vig), and Betradar EV
 * across 7 lead-time horizons for the exact same match:
 *   T_72H_PLUS -> T_48_72H -> T_24_48H -> T_12_24H -> T_6_12H -> T_2_6H -> T_0_2H_CLOSE
 *
 * Uses SportyBet's zero-Chromium `pcEvents` batch API (~4s total).
 * Generates `data/clv_timing_research.json` with:
 *   1. Cross-sectional vig/EV curve by lead-time bucket
 *   2. Longitudinal same-match CLV drift (earlier bucket vs closing line T_0_2H_CLOSE)
 *   3. Automated RSI entry-window recommendation once N >= 25 paired matches accumulate
 *
 * Usage:
 *   node syndicate/clv_odds_tracker.js
 *   node syndicate/clv_odds_tracker.js --analyze-only
 */

const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');
const api = require('./quant/sportybet_api');

const ROOT_DIR = path.resolve(__dirname, '..');
const DB_PATH = path.join(ROOT_DIR, 'data', 'syndicate_ledger.sqlite');
const RESEARCH_PATH = path.join(ROOT_DIR, 'data', 'clv_timing_research.json');

const TRACKED_TOURNAMENTS = [
  'sr:tournament:17',    // Premier League
  'sr:tournament:18',    // Championship
  'sr:tournament:23',    // Serie A
  'sr:tournament:8',     // LaLiga
  'sr:tournament:35',    // Bundesliga
  'sr:tournament:34',    // Ligue 1
  'sr:tournament:238',   // Liga Portugal
  'sr:tournament:21',    // EFL Cup
  'sr:tournament:328',   // Coppa Italia
  'sr:tournament:329',   // Copa del Rey
  'sr:tournament:7',     // UEFA Champions League
  'sr:tournament:679',   // UEFA Europa League
  'sr:tournament:34480', // UEFA Conference League
];

const BUCKET_ORDER = [
  'T_72H_PLUS',
  'T_48_72H',
  'T_24_48H',
  'T_12_24H',
  'T_6_12H',
  'T_2_6H',
  'T_0_2H_CLOSE',
];

function classifyLeadTimeBucket(hoursToKickoff) {
  if (hoursToKickoff <= 2) return 'T_0_2H_CLOSE';
  if (hoursToKickoff <= 6) return 'T_2_6H';
  if (hoursToKickoff <= 12) return 'T_6_12H';
  if (hoursToKickoff <= 24) return 'T_12_24H';
  if (hoursToKickoff <= 48) return 'T_24_48H';
  if (hoursToKickoff <= 72) return 'T_48_72H';
  return 'T_72H_PLUS';
}

function ensureClvSchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS syndicate_odds_drift_snapshots (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_id TEXT NOT NULL,
      league TEXT NOT NULL,
      country TEXT DEFAULT '',
      match_name TEXT NOT NULL,
      kickoff_utc TEXT NOT NULL,
      captured_at_utc TEXT NOT NULL,
      hours_to_kickoff REAL NOT NULL,
      time_bucket TEXT NOT NULL,
      u4_odds REAL NOT NULL,
      o4_odds REAL NOT NULL,
      u4_prob REAL NOT NULL,
      two_way_rtp REAL NOT NULL,
      u4_ev REAL NOT NULL,
      UNIQUE(event_id, time_bucket)
    );
    CREATE INDEX IF NOT EXISTS idx_clv_event_bucket ON syndicate_odds_drift_snapshots(event_id, time_bucket);
    CREATE INDEX IF NOT EXISTS idx_clv_kickoff ON syndicate_odds_drift_snapshots(kickoff_utc);
  `);
}

function round4(n) {
  return Math.round(Number(n) * 10000) / 10000;
}

async function captureLiveSnapshots(dbPath = DB_PATH, now = new Date()) {
  const db = new DatabaseSync(dbPath);
  ensureClvSchema(db);
  const nowMs = now.getTime();
  const capturedIso = now.toISOString();
  const seen = new Set();
  let upserted = 0;

  const stmt = db.prepare(`
    INSERT INTO syndicate_odds_drift_snapshots (
      event_id, league, country, match_name, kickoff_utc, captured_at_utc,
      hours_to_kickoff, time_bucket, u4_odds, o4_odds, u4_prob, two_way_rtp, u4_ev
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(event_id, time_bucket) DO UPDATE SET
      captured_at_utc = excluded.captured_at_utc,
      hours_to_kickoff = excluded.hours_to_kickoff,
      u4_odds = excluded.u4_odds,
      o4_odds = excluded.o4_odds,
      u4_prob = excluded.u4_prob,
      two_way_rtp = excluded.two_way_rtp,
      u4_ev = excluded.u4_ev
  `);

  try {
    for (let i = 0; i < TRACKED_TOURNAMENTS.length; i += 4) {
      const chunk = TRACKED_TOURNAMENTS.slice(i, i + 4);
      const body = chunk.map(tid => ({ sportId: 'sr:sport:1', marketId: '18', tournamentId: [[tid]] }));
      try {
        const res = await fetch(`${api.BASE_URL}/api/gh/factsCenter/pcEvents`, {
          method: 'POST',
          headers: api.HEADERS,
          body: JSON.stringify(body),
        });
        const text = await res.text();
        if (!text.startsWith('{')) continue;
        const j = JSON.parse(text);

        for (const t of (j?.data || [])) {
          const league = String(t.name || '');
          const country = String(t.categoryName || '');
          for (const ev of (t.events || [])) {
            if (!ev?.eventId || ev.status !== 0 || seen.has(ev.eventId)) continue;
            seen.add(ev.eventId);
            if (api.isSrlOrVirtual(ev, league, country)) continue;

            const st = Number(ev.estimateStartTime || 0);
            const hrs = (st - nowMs) / 3600000;
            if (hrs < 0.1 || hrs > 14 * 24) continue;

            const u4 = (ev.markets || []).find(m => String(m.id) === '18' && m.specifier === 'total=4' && m.status === 0);
            if (!u4) continue;
            const over = (u4.outcomes || []).find(o => String(o.id) === '12' && o.isActive === 1);
            const under = (u4.outcomes || []).find(o => String(o.id) === '13' && o.isActive === 1);
            if (!over || !under) continue;

            const uOdds = parseFloat(under.odds);
            const oOdds = parseFloat(over.odds);
            const uProb = parseFloat(under.probability || 0);
            if (!(uOdds > 1.0 && oOdds > 1.0 && uProb > 0 && uProb < 1)) continue;

            const twoWayRtp = 1 / ((1 / uOdds) + (1 / oOdds));
            const uEv = uProb * uOdds;
            const bucket = classifyLeadTimeBucket(hrs);
            const kickoffIso = new Date(st).toISOString().replace(/\.\d+Z$/, 'Z');
            const matchName = `${ev.homeTeamName} vs ${ev.awayTeamName}`;

            stmt.run(
              ev.eventId, league, country, matchName, kickoffIso, capturedIso,
              Math.round(hrs * 100) / 100, bucket,
              uOdds, oOdds, round4(uProb), round4(twoWayRtp), round4(uEv)
            );
            upserted += 1;
          }
        }
      } catch {
        // Non-fatal chunk error
      }
    }
  } finally {
    db.close();
  }

  return { captured_at_utc: capturedIso, upserted };
}

function analyzeClvTiming(dbPath = DB_PATH, now = new Date()) {
  const db = new DatabaseSync(dbPath);
  ensureClvSchema(db);
  try {
    const rows = db.prepare(`
      SELECT event_id, league, match_name, kickoff_utc, time_bucket, hours_to_kickoff,
             u4_odds, o4_odds, u4_prob, two_way_rtp, u4_ev
      FROM syndicate_odds_drift_snapshots
    `).all();

    // 1. Cross-sectional stats by bucket
    const byBucket = {};
    for (const b of BUCKET_ORDER) byBucket[b] = [];
    const byEvent = new Map();

    for (const r of rows) {
      if (byBucket[r.time_bucket]) byBucket[r.time_bucket].push(r);
      if (!byEvent.has(r.event_id)) byEvent.set(r.event_id, {});
      byEvent.get(r.event_id)[r.time_bucket] = r;
    }

    const crossSectional = {};
    for (const b of BUCKET_ORDER) {
      const arr = byBucket[b];
      if (!arr.length) {
        crossSectional[b] = { n: 0 };
        continue;
      }
      const avg = (fn) => arr.reduce((s, x) => s + fn(x), 0) / arr.length;
      const eliteCount = arr.filter(x => x.u4_ev >= 0.985).length;
      crossSectional[b] = {
        n: arr.length,
        avg_u4_odds: round4(avg(x => x.u4_odds)),
        avg_two_way_rtp: round4(avg(x => x.two_way_rtp)),
        avg_u4_ev: round4(avg(x => x.u4_ev)),
        elite_ev_pct: round4(eliteCount / arr.length),
      };
    }

    // 2. Longitudinal same-match CLV drift vs T_0_2H_CLOSE
    const comparisons = {};
    const earlierBuckets = ['T_48_72H', 'T_24_48H', 'T_12_24H', 'T_6_12H', 'T_2_6H'];
    for (const eb of earlierBuckets) {
      const pairs = [];
      for (const snaps of byEvent.values()) {
        const early = snaps[eb];
        const close = snaps.T_0_2H_CLOSE;
        if (!early || !close) continue;
        pairs.push({
          odds_diff_early_minus_close: early.u4_odds - close.u4_odds,
          ev_diff_early_minus_close: early.u4_ev - close.u4_ev,
          rtp_diff_early_minus_close: early.two_way_rtp - close.two_way_rtp,
        });
      }
      if (!pairs.length) {
        comparisons[`${eb}_vs_CLOSE`] = { paired_matches: 0 };
        continue;
      }
      const avg = (fn) => pairs.reduce((s, x) => s + fn(x), 0) / pairs.length;
      const earlyBetterOdds = pairs.filter(p => p.odds_diff_early_minus_close > 0.0001).length;
      const closeBetterOdds = pairs.filter(p => p.odds_diff_early_minus_close < -0.0001).length;
      comparisons[`${eb}_vs_CLOSE`] = {
        paired_matches: pairs.length,
        avg_odds_delta_early_minus_close: round4(avg(p => p.odds_diff_early_minus_close)),
        avg_ev_delta_early_minus_close: round4(avg(p => p.ev_diff_early_minus_close)),
        avg_rtp_delta_early_minus_close: round4(avg(p => p.rtp_diff_early_minus_close)),
        early_higher_odds_pct: round4(earlyBetterOdds / pairs.length),
        close_higher_odds_pct: round4(closeBetterOdds / pairs.length),
      };
    }

    // 3. Automated RSI entry-window recommendation
    // Default (proven cross-sectionally): <= 30h avoids the 30h+ / 72h+ vig cliff (94.35% -> 96.15% RTP).
    // Once N >= 25 longitudinal pairs exist for T_12_24H_vs_CLOSE or T_2_6H_vs_CLOSE,
    // automatically adapt min/max entry horizon if matchday beats night-before (or vice versa) by >= +0.15% EV.
    let policyMode = 'CROSS_SECTIONAL_VIG_CLIFF_30H';
    let recommendedMinHours = 1.5;
    let recommendedMaxHours = 30.0;
    let rationale = 'Cross-sectional proof: SportyBet vig drops from 5.65% (72h+) to 3.85% inside <=30h. Gathering >=25 same-match longitudinal pairs to optimize Matchday (<=6h) vs Night-Before (12-30h).';

    const p12 = comparisons.T_12_24H_vs_CLOSE || { paired_matches: 0 };
    if (p12.paired_matches >= 25) {
      if (p12.avg_ev_delta_early_minus_close <= -0.0015) {
        policyMode = 'RSI_LONGITUDINAL_MATCHDAY_OPTIMAL';
        recommendedMinHours = 1.0;
        recommendedMaxHours = 8.0;
        rationale = `Longitudinal CLV proof (N=${p12.paired_matches}): Matchday (0-8h) beats 12-24h early by +${(Math.abs(p12.avg_ev_delta_early_minus_close) * 100).toFixed(2)}% EV. Auto-shifted entry window to Matchday (1-8h).`;
      } else if (p12.avg_ev_delta_early_minus_close >= 0.0015) {
        policyMode = 'RSI_LONGITUDINAL_EARLY_OPTIMAL';
        recommendedMinHours = 6.0;
        recommendedMaxHours = 30.0;
        rationale = `Longitudinal CLV proof (N=${p12.paired_matches}): 12-24h early beats closing line by +${(p12.avg_ev_delta_early_minus_close * 100).toFixed(2)}% EV (sharps steam Under 4.0 down). Auto-prioritizing 6-30h early window.`;
      } else {
        policyMode = 'RSI_LONGITUDINAL_NEUTRAL_30H';
        recommendedMinHours = 1.5;
        recommendedMaxHours = 30.0;
        rationale = `Longitudinal CLV proof (N=${p12.paired_matches}): <0.15% EV drift between 12-24h and Close. Keeping full 1.5-30h window for maximum capital velocity.`;
      }
    }

    return {
      updated_utc: now.toISOString(),
      total_snapshots: rows.length,
      unique_matches_tracked: byEvent.size,
      cross_sectional_by_bucket: crossSectional,
      longitudinal_clv_vs_close: comparisons,
      rsi_entry_timing_policy: {
        mode: policyMode,
        recommended_min_hours: recommendedMinHours,
        recommended_max_hours: recommendedMaxHours,
        min_pairs_for_auto_shift: 25,
        current_12_24h_pairs: p12.paired_matches,
        rationale,
      },
    };
  } finally {
    db.close();
  }
}

async function runCli() {
  const analyzeOnly = process.argv.includes('--analyze-only');
  let cap = { upserted: 0 };
  if (!analyzeOnly) {
    cap = await captureLiveSnapshots(DB_PATH, new Date());
  }
  const report = analyzeClvTiming(DB_PATH, new Date());
  fs.writeFileSync(RESEARCH_PATH, JSON.stringify(report, null, 2) + '\n', 'utf8');
  const pol = report.rsi_entry_timing_policy;
  console.log(
    `[CLV-RSI] Upserted=${cap.upserted} | TotalSnaps=${report.total_snapshots} (${report.unique_matches_tracked} matches) | Policy=${pol.mode} [${pol.recommended_min_hours}h..${pol.recommended_max_hours}h] | LongitudinalPairs(12-24h->Close)=${pol.current_12_24h_pairs}/${pol.min_pairs_for_auto_shift}`
  );
  return report;
}

if (require.main === module) {
  runCli().catch(err => {
    console.error('[CLV-RSI] Fatal:', err.message);
    process.exit(1);
  });
}

module.exports = {
  BUCKET_ORDER,
  classifyLeadTimeBucket,
  ensureClvSchema,
  captureLiveSnapshots,
  analyzeClvTiming,
  RESEARCH_PATH,
};
