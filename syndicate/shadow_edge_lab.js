'use strict';

/**
 * Jac Syndicate — Autonomous Multi-Market Shadow Edge Discovery & Grading Laboratory
 *
 * Zero-Chromium, zero-real-capital shadow paper-trading engine that continuously discovers,
 * logs, and auto-grades new SportyBet integer push-shield markets against real HT/FT scores:
 *
 *   1. Batch-scans 6 real SportyBet low-vig market IDs (`18`, `66`, `88`, `68`, `90`, `16`)
 *      across 13 Tier-1 European leagues & UEFA cups (~5s total, zero HTTP 429).
 *   2. Captures live SportyBet odds, two-way RTP (vig), and Betradar single-leg EV inside
 *      the proven <= 36h window into SQLite (`syndicate_shadow_edge_bets`).
 *   3. Auto-grades every finished shadow bet to exact WON / PUSH / LOST using ESPN's free
 *      scoring-play API with 100% mathematical HT+2H == FT verification.
 *   4. Measures empirical survival, paper ROI, Betradar Calibration Lift
 *      (empirical P(Win|!Push) - Betradar implied P(Win|!Push)), and binomial p-value,
 *      flagging a market family PROMOTION_READY only after N >= 30 graded legs with
 *      paper ROI >= +3.0%, survival >= 82.0%, and avg two-way RTP >= 95.8%.
 *
 * Usage:
 *   node syndicate/shadow_edge_lab.js
 *   node syndicate/shadow_edge_lab.js --analyze-only
 */

const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');
const api = require('./quant/sportybet_api');
const { buildEdgeEvolutionReport } = require('./edge_evolution_engine');

const ROOT_DIR = path.resolve(__dirname, '..');
const DB_PATH = path.join(ROOT_DIR, 'data', 'syndicate_ledger.sqlite');
const REPORT_PATH = path.join(ROOT_DIR, 'data', 'shadow_edge_lab_report.json');
const STRATEGY_CONFIG_PATH = path.join(ROOT_DIR, 'data', 'rsi_strategy_config.json');

const TRACKED_TOURNAMENTS = [
  'sr:tournament:17',    // Premier League
  'sr:tournament:18',    // Championship
  'sr:tournament:23',    // Serie A
  'sr:tournament:8',     // LaLiga
  'sr:tournament:35',    // Bundesliga
  'sr:tournament:238',   // Liga Portugal
  'sr:tournament:21',    // EFL Cup
  'sr:tournament:328',   // Coppa Italia
  'sr:tournament:329',   // Copa del Rey
  'sr:tournament:7',     // UEFA Champions League
  'sr:tournament:679',   // UEFA Europa League
  'sr:tournament:34480', // UEFA Conference League
];

const LEAGUE_TO_ESPN_SLUG = {
  'premier league': 'eng.1',
  'championship': 'eng.2',
  'laliga': 'esp.1',
  'la liga': 'esp.1',
  'serie a': 'ita.1',
  'bundesliga': 'ger.1',
  'liga portugal': 'por.1',
  'primeira liga': 'por.1',
  'efl cup': 'eng.league_cup',
  'copa del rey': 'esp.copa_del_rey',
  'coppa italia': 'ita.coppa_italia',
  'uefa champions league': 'uefa.champions',
  'uefa europa league': 'uefa.europa',
  'uefa conference league': 'uefa.europa.conf',
};

const MARKET_IDS_TO_SCAN = ['18', '66', '88', '68', '90', '16'];

// Exact SportyBet market/specifier/outcome definitions verified against live Ghana factsCenter API
const SHADOW_MARKET_SPECS = [
  {
    family: 'H1_AH_PLUS_1',
    label: '1st Half Asian Handicap +1.0',
    marketId: '66',
    role: 'CANDIDATE_EDGE',
    variants: [
      { specifier: 'hcp=1', outcomeId: '1714', oppOutcomeId: '1715', side: 'HOME', selection: '1H Asian Handicap: Home (+1.0)' },
      { specifier: 'hcp=-1', outcomeId: '1715', oppOutcomeId: '1714', side: 'AWAY', selection: '1H Asian Handicap: Away (+1.0)' },
    ],
  },
  {
    family: 'H2_AH_PLUS_1',
    label: '2nd Half Asian Handicap +1.0',
    marketId: '88',
    role: 'CANDIDATE_EDGE',
    variants: [
      { specifier: 'hcp=1', outcomeId: '1714', oppOutcomeId: '1715', side: 'HOME', selection: '2H Asian Handicap: Home (+1.0)' },
      { specifier: 'hcp=-1', outcomeId: '1715', oppOutcomeId: '1714', side: 'AWAY', selection: '2H Asian Handicap: Away (+1.0)' },
    ],
  },
  {
    family: 'H1_UNDER_2_0',
    label: '1st Half Over/Under: Under 2.0',
    marketId: '68',
    role: 'CANDIDATE_EDGE',
    variants: [
      { specifier: 'total=2', outcomeId: '13', oppOutcomeId: '12', side: 'UNDER', selection: '1H Over/Under: Under 2.0' },
    ],
  },
  {
    family: 'H2_UNDER_3_0',
    label: '2nd Half Over/Under: Under 3.0',
    marketId: '90',
    role: 'CANDIDATE_EDGE',
    variants: [
      { specifier: 'total=3', outcomeId: '13', oppOutcomeId: '12', side: 'UNDER', selection: '2H Over/Under: Under 3.0' },
    ],
  },
  {
    family: 'H2_OVER_1_0',
    label: '2nd Half Over/Under: Over 1.0',
    marketId: '90',
    role: 'CANDIDATE_EDGE',
    variants: [
      { specifier: 'total=1', outcomeId: '12', oppOutcomeId: '13', side: 'OVER', selection: '2H Over/Under: Over 1.0' },
    ],
  },
  {
    family: 'FT_AH_PLUS_1',
    label: 'Full-Time Asian Handicap +1.0',
    marketId: '16',
    role: 'BENCHMARK_CONTROL',
    variants: [
      { specifier: 'hcp=1', outcomeId: '1714', oppOutcomeId: '1715', side: 'HOME', selection: 'FT Asian Handicap: Home (+1.0)' },
      { specifier: 'hcp=-1', outcomeId: '1715', oppOutcomeId: '1714', side: 'AWAY', selection: 'FT Asian Handicap: Away (+1.0)' },
    ],
  },
  {
    family: 'FT_UNDER_4_0',
    label: 'Full-Time Under 4.0 (Live Control)',
    marketId: '18',
    role: 'LIVE_PROVEN_CONTROL',
    variants: [
      { specifier: 'total=4', outcomeId: '13', oppOutcomeId: '12', side: 'UNDER', selection: 'FT Over/Under: Under 4.0' },
    ],
  },
  {
    family: 'FT_UNDER_5_0',
    label: 'Full-Time Under 5.0 (Live Control)',
    marketId: '18',
    role: 'LIVE_PROVEN_CONTROL',
    variants: [
      { specifier: 'total=5', outcomeId: '13', oppOutcomeId: '12', side: 'UNDER', selection: 'FT Over/Under: Under 5.0' },
    ],
  },
];

// Explicit empirical market structure facts verified against live SportyBet Ghana API (Dec 31, 2026)
const VERIFIED_PLATFORM_FACTS = {
  verified_utc: '2026-12-31T09:56:00Z',
  falsified_markets: [
    {
      hypothesis: 'Home Team Total Over 1.0 / Away Team Total Under 2.0 (Integer Push-Shield)',
      sportybet_market_ids: ['19', '20'],
      verdict: 'FALSIFIED_DOES_NOT_EXIST_AS_INTEGER',
      evidence: 'SportyBet Ghana markets 19 & 20 ONLY offer half-lines (0.5, 1.5, 2.5, 3.5) with high 4.6%-5.0% vig (95.0%-95.4% 2-way RTP, 96.9%-97.5% single-leg EV). Do NOT propose integer Team Totals.',
    },
  ],
  lowest_vig_push_shield_markets: [
    { family: 'H1_AH_PLUS_1', market_id: '66', observed_2way_rtp: 0.9652, dec_2026_tier1_n138_survival: '89.1%-91.3%' },
    { family: 'H2_AH_PLUS_1', market_id: '88', observed_2way_rtp: 0.9639, dec_2026_tier1_n138_survival: '83.3%-85.5%' },
    { family: 'FT_UNDER_4_0', market_id: '18', observed_2way_rtp: 0.9639, dec_2026_tier1_n138_survival: '77.5% blind / 91.7% vetted' },
    { family: 'H1_UNDER_2_0', market_id: '68', observed_2way_rtp: 0.9618, dec_2026_tier1_n138_survival: '82.6%' },
    { family: 'H2_UNDER_3_0', market_id: '90', observed_2way_rtp: 0.9615, dec_2026_tier1_n138_survival: '90.6%' },
  ],
};

function round4(n) {
  return Math.round(Number(n) * 10000) / 10000;
}

function round2(n) {
  return Math.round(Number(n) * 100) / 100;
}

function ensureShadowSchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS syndicate_shadow_edge_bets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_id TEXT NOT NULL,
      match_name TEXT NOT NULL,
      league TEXT NOT NULL,
      country TEXT DEFAULT '',
      kickoff_utc TEXT NOT NULL,
      captured_utc TEXT NOT NULL,
      lead_hours REAL NOT NULL,
      market_family TEXT NOT NULL,
      market_id TEXT NOT NULL,
      specifier TEXT NOT NULL,
      outcome_id TEXT NOT NULL,
      side TEXT NOT NULL,
      selection TEXT NOT NULL,
      odds REAL NOT NULL,
      opp_odds REAL NOT NULL,
      betradar_prob REAL NOT NULL,
      betradar_ev REAL NOT NULL,
      two_way_rtp REAL NOT NULL,
      status TEXT NOT NULL DEFAULT 'PENDING',
      h1_home INTEGER,
      h1_away INTEGER,
      ft_home INTEGER,
      ft_away INTEGER,
      realized_mult REAL,
      paper_pnl_10ghs REAL,
      graded_utc TEXT,
      UNIQUE(event_id, market_family)
    );
    CREATE INDEX IF NOT EXISTS idx_shadow_status_ko ON syndicate_shadow_edge_bets(status, kickoff_utc);
    CREATE INDEX IF NOT EXISTS idx_shadow_family ON syndicate_shadow_edge_bets(market_family, status);
  `);
}

function loadBannedLeagues(dbPath = DB_PATH) {
  const banned = new Set(['eredivisie', 'ligue 1', 'ligue 2', 'brazil - brasileiro serie a', 'youth', 'women', 'reserve', 'amateur', 'u19', 'u20', 'u21', 'u23']);
  try {
    const rep = buildEdgeEvolutionReport(dbPath);
    for (const b of (rep.static_banned_leagues || [])) banned.add(String(b).toLowerCase());
    for (const b of (rep.auto_banned_leagues || [])) banned.add(String(b).toLowerCase());
  } catch {}
  try {
    if (fs.existsSync(STRATEGY_CONFIG_PATH)) {
      const cfg = JSON.parse(fs.readFileSync(STRATEGY_CONFIG_PATH, 'utf8'));
      for (const b of (cfg?.strategy?.extra_banned_leagues || [])) banned.add(String(b).toLowerCase());
    }
  } catch {}
  return banned;
}

function isLeagueBanned(league, country, bannedSet) {
  const comb = `${country} ${league}`.toLowerCase();
  for (const b of bannedSet) {
    if (b && comb.includes(b)) return true;
  }
  return false;
}

const TEAM_ALIAS_RULES = [
  [/\b(manchester united|man utd|man united)\b/, 'manchester_united'],
  [/\b(manchester city|man city)\b/, 'manchester_city'],
  [/\b(wolverhampton|wolves)\b/, 'wolverhampton'],
  [/\b(athletic bilbao|athletic club)\b/, 'athletic_bilbao'],
  [/\b(sporting cp|sporting lisbon|sporting clube de portugal)\b|^sporting$/, 'sporting_cp'],
  [/\b(inter milan|internazionale|fc internazionale)\b|^inter$/, 'inter_milan'],
  [/\b(ac milan)\b|^milan$/, 'ac_milan'],
  [/\b(atletico madrid|atletico de madrid)\b/, 'atletico_madrid'],
  [/\b(real madrid)\b/, 'real_madrid'],
  [/\b(real sociedad)\b/, 'real_sociedad'],
  [/\b(real betis)\b|^betis$/, 'real_betis'],
  [/\b(celta vigo|celta de vigo|rc celta)\b|^celta$/, 'celta_vigo'],
  [/\b(deportivo.*coruna)\b/, 'deportivo_coruna'],
  [/\b(deportivo alaves)\b|^alaves$/, 'alaves'],
  [/\b(vitoria.*guimaraes)\b/, 'vitoria_guimaraes'],
  [/\b(santa clara)\b/, 'santa_clara'],
  [/\b(academico.*viseu)\b/, 'academico_viseu'],
  [/\b(tottenham|spurs)\b/, 'tottenham'],
  [/\b(queens park rangers|qpr)\b/, 'queens_park_rangers'],
  [/\b(west bromwich|west brom)\b/, 'west_bromwich'],
  [/\b(nottingham forest|nottm forest)\b/, 'nottingham_forest'],
  [/\b(sheffield united|sheff utd)\b/, 'sheffield_united'],
  [/\b(sheffield wednesday|sheff wed)\b/, 'sheffield_wednesday'],
  [/\b(brighton)\b/, 'brighton'],
  [/\b(paris saint germain|paris sg|psg)\b/, 'psg'],
  [/\b(bayern munich|bayern munchen)\b/, 'bayern_munich'],
  [/\b(borussia dortmund|dortmund)\b/, 'borussia_dortmund'],
  [/\b(monchengladbach|gladbach)\b/, 'monchengladbach'],
  [/\b(bayer leverkusen|leverkusen)\b/, 'bayer_leverkusen'],
  [/\b(hellas verona)\b|^verona$/, 'verona'],
];

function normalizeTeamName(name) {
  const cleaned = String(name || '')
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return '';
  for (const [pattern, canonical] of TEAM_ALIAS_RULES) {
    if (pattern.test(cleaned)) return canonical;
  }
  return cleaned
    .replace(/\b(fc|cf|afc|sc|ac|as|us|fk|sk|bk|ca|cd|ud|sd|rc|rcd|ssc|ss|sv|vfl|tsg|rb|fsv|bsc|real|club|sporting|athletic|united|city|town|rovers|wanderers|albion|hotspur|county|calcio|1907|1894|de|la|del)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function teamsMatch(a, b) {
  const na = normalizeTeamName(a);
  const nb = normalizeTeamName(b);
  if (!na || !nb) return false;
  if (na === nb) return true;
  // Canonical underscore keys must match exactly (prevents manchester_united matching manchester_city)
  if (na.includes('_') || nb.includes('_')) return false;
  if (na.length >= 4 && nb.includes(na)) return true;
  if (nb.length >= 4 && na.includes(nb)) return true;
  const tokA = new Set(na.split(' ').filter(t => t.length >= 3));
  const tokB = new Set(nb.split(' ').filter(t => t.length >= 3));
  if (!tokA.size || !tokB.size) return false;
  let shared = 0;
  for (const t of tokA) if (tokB.has(t)) shared++;
  return shared >= 1 && shared / Math.min(tokA.size, tokB.size) >= 0.5;
}

/**
 * Parse exact 1st-Half and 2nd-Half goals from an ESPN competition object.
 * Verifies h1Home + h2Home === ftHome AND h1Away + h2Away === ftAway before returning.
 */
function parseEspnHalfScores(comp) {
  if (!comp || !String(comp?.status?.type?.name || '').includes('FULL_TIME')) return null;
  const home = (comp.competitors || []).find(c => c.homeAway === 'home');
  const away = (comp.competitors || []).find(c => c.homeAway === 'away');
  if (!home || !away) return null;

  const ftHome = parseInt(home.score, 10);
  const ftAway = parseInt(away.score, 10);
  if (Number.isNaN(ftHome) || Number.isNaN(ftAway)) return null;

  let h1Home = 0;
  let h1Away = 0;
  let h2Home = 0;
  let h2Away = 0;
  const homeId = String(home.team?.id || '');

  for (const d of (comp.details || [])) {
    if (!d.scoringPlay) continue;
    const clk = String(d.clock?.displayValue || '').trim();
    const minMatch = clk.match(/^(\d+)/);
    if (!minMatch) return null;
    const minute = parseInt(minMatch[1], 10);
    // In football, 45' and 45'+X' are 1st Half; 46'+ are 2nd Half
    const isFirstHalf = minute <= 45;
    const isHomeScore = String(d.team?.id || '') === homeId;
    if (isFirstHalf) {
      if (isHomeScore) h1Home++;
      else h1Away++;
    } else {
      if (isHomeScore) h2Home++;
      else h2Away++;
    }
  }

  if (h1Home + h2Home !== ftHome || h1Away + h2Away !== ftAway) {
    return null; // Reject any mismatch rather than corrupting empirical data
  }

  return {
    homeTeam: home.team?.displayName || home.team?.name || '',
    awayTeam: away.team?.displayName || away.team?.name || '',
    h1Home,
    h1Away,
    h2Home,
    h2Away,
    ftHome,
    ftAway,
  };
}

/**
 * Exact integer push-shield grading for all shadow market families.
 * Returns { status: 'WON'|'PUSH'|'LOST', realizedMult, paperPnl10 }.
 */
function gradeShadowOutcome(marketFamily, side, odds, scores) {
  const { h1Home, h1Away, h2Home, h2Away, ftHome, ftAway } = scores;
  const h1Total = h1Home + h1Away;
  const h2Total = h2Home + h2Away;
  const ftTotal = ftHome + ftAway;
  let status = null;

  if (marketFamily === 'FT_UNDER_4_0') {
    status = ftTotal < 4 ? 'WON' : (ftTotal === 4 ? 'PUSH' : 'LOST');
  } else if (marketFamily === 'FT_UNDER_5_0') {
    status = ftTotal < 5 ? 'WON' : (ftTotal === 5 ? 'PUSH' : 'LOST');
  } else if (marketFamily === 'H1_UNDER_2_0') {
    status = h1Total < 2 ? 'WON' : (h1Total === 2 ? 'PUSH' : 'LOST');
  } else if (marketFamily === 'H2_UNDER_3_0') {
    status = h2Total < 3 ? 'WON' : (h2Total === 3 ? 'PUSH' : 'LOST');
  } else if (marketFamily === 'H2_OVER_1_0') {
    status = h2Total > 1 ? 'WON' : (h2Total === 1 ? 'PUSH' : 'LOST');
  } else if (marketFamily === 'H1_AH_PLUS_1') {
    const diff = side === 'HOME' ? (h1Home - h1Away) : (h1Away - h1Home);
    status = diff >= 0 ? 'WON' : (diff === -1 ? 'PUSH' : 'LOST');
  } else if (marketFamily === 'H2_AH_PLUS_1') {
    const diff = side === 'HOME' ? (h2Home - h2Away) : (h2Away - h2Home);
    status = diff >= 0 ? 'WON' : (diff === -1 ? 'PUSH' : 'LOST');
  } else if (marketFamily === 'FT_AH_PLUS_1') {
    const diff = side === 'HOME' ? (ftHome - ftAway) : (ftAway - ftHome);
    status = diff >= 0 ? 'WON' : (diff === -1 ? 'PUSH' : 'LOST');
  } else {
    throw new Error(`Unsupported shadow market family: ${marketFamily}`);
  }

  const realizedMult = status === 'WON' ? Number(odds) : (status === 'PUSH' ? 1.0 : 0.0);
  const paperPnl10 = round2(10.0 * (realizedMult - 1.0));
  return { status, realizedMult: round4(realizedMult), paperPnl10 };
}

async function captureShadowCandidates(dbPath = DB_PATH, now = new Date()) {
  const db = new DatabaseSync(dbPath);
  ensureShadowSchema(db);
  const bannedSet = loadBannedLeagues(dbPath);
  const nowMs = now.getTime();
  const capturedUtc = now.toISOString();

  // Map eventId -> { meta, marketsById }
  const eventMap = new Map();

  for (const marketId of MARKET_IDS_TO_SCAN) {
    for (let i = 0; i < TRACKED_TOURNAMENTS.length; i += 4) {
      const chunk = TRACKED_TOURNAMENTS.slice(i, i + 4);
      const body = chunk.map(tid => ({ sportId: 'sr:sport:1', marketId, tournamentId: [[tid]] }));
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
          if (isLeagueBanned(league, country, bannedSet)) continue;
          for (const ev of (t.events || [])) {
            if (!ev?.eventId || ev.status !== 0) continue;
            if (api.isSrlOrVirtual(ev, league, country)) continue;
            const st = Number(ev.estimateStartTime || 0);
            const leadHours = (st - nowMs) / 3600000;
            // Capture strictly inside the proven low-vig corridor [1.0h .. 36.0h]
            if (leadHours < 1.0 || leadHours > 36.0) continue;
            if (!eventMap.has(ev.eventId)) {
              eventMap.set(ev.eventId, {
                eventId: ev.eventId,
                matchName: `${ev.homeTeamName} vs ${ev.awayTeamName}`,
                league,
                country,
                kickoffUtc: new Date(st).toISOString().replace(/\.\d+Z$/, 'Z'),
                leadHours: round2(leadHours),
                markets: [],
              });
            }
            const entry = eventMap.get(ev.eventId);
            for (const m of (ev.markets || [])) {
              if (String(m.id) === marketId && m.status === 0) entry.markets.push(m);
            }
          }
        }
      } catch {
        // Non-fatal chunk error
      }
    }
  }

  const upsert = db.prepare(`
    INSERT INTO syndicate_shadow_edge_bets (
      event_id, match_name, league, country, kickoff_utc, captured_utc, lead_hours,
      market_family, market_id, specifier, outcome_id, side, selection,
      odds, opp_odds, betradar_prob, betradar_ev, two_way_rtp, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING')
    ON CONFLICT(event_id, market_family) DO UPDATE SET
      captured_utc = CASE WHEN status = 'PENDING' THEN excluded.captured_utc ELSE captured_utc END,
      lead_hours   = CASE WHEN status = 'PENDING' THEN excluded.lead_hours ELSE lead_hours END,
      specifier    = CASE WHEN status = 'PENDING' THEN excluded.specifier ELSE specifier END,
      outcome_id   = CASE WHEN status = 'PENDING' THEN excluded.outcome_id ELSE outcome_id END,
      side         = CASE WHEN status = 'PENDING' THEN excluded.side ELSE side END,
      selection    = CASE WHEN status = 'PENDING' THEN excluded.selection ELSE selection END,
      odds         = CASE WHEN status = 'PENDING' THEN excluded.odds ELSE odds END,
      opp_odds     = CASE WHEN status = 'PENDING' THEN excluded.opp_odds ELSE opp_odds END,
      betradar_prob= CASE WHEN status = 'PENDING' THEN excluded.betradar_prob ELSE betradar_prob END,
      betradar_ev  = CASE WHEN status = 'PENDING' THEN excluded.betradar_ev ELSE betradar_ev END,
      two_way_rtp  = CASE WHEN status = 'PENDING' THEN excluded.two_way_rtp ELSE two_way_rtp END
  `);

  let upserted = 0;
  try {
    for (const ev of eventMap.values()) {
      for (const spec of SHADOW_MARKET_SPECS) {
        let best = null;
        for (const v of spec.variants) {
          const mkt = ev.markets.find(m => String(m.id) === spec.marketId && m.specifier === v.specifier);
          if (!mkt) continue;
          const pick = (mkt.outcomes || []).find(o => String(o.id) === v.outcomeId && o.isActive === 1);
          const opp = (mkt.outcomes || []).find(o => String(o.id) === v.oppOutcomeId && o.isActive === 1);
          if (!pick || !opp) continue;
          const odds = parseFloat(pick.odds);
          const oppOdds = parseFloat(opp.odds);
          const prob = parseFloat(pick.probability || 0);
          if (!(odds >= 1.10 && odds <= 1.38 && oppOdds > 1.0 && prob > 0 && prob < 1)) continue;
          const betradarEv = round4(odds * prob);
          const twoWayRtp = round4(1 / ((1 / odds) + (1 / oppOdds)));
          if (betradarEv < 0.970) continue;
          if (!best || betradarEv > best.betradarEv) {
            best = {
              specifier: v.specifier,
              outcomeId: v.outcomeId,
              side: v.side,
              selection: v.selection,
              odds,
              oppOdds,
              prob: round4(prob),
              betradarEv,
              twoWayRtp,
            };
          }
        }
        if (best) {
          upsert.run(
            ev.eventId, ev.matchName, ev.league, ev.country, ev.kickoffUtc, capturedUtc, ev.leadHours,
            spec.family, spec.marketId, best.specifier, best.outcomeId, best.side, best.selection,
            best.odds, best.oppOdds, best.prob, best.betradarEv, best.twoWayRtp
          );
          upserted++;
        }
      }
    }
  } finally {
    db.close();
  }
  return { eventsScanned: eventMap.size, upserted };
}

async function gradePendingShadowBets(dbPath = DB_PATH, now = new Date()) {
  const db = new DatabaseSync(dbPath);
  ensureShadowSchema(db);
  const cutoffIso = new Date(now.getTime() - 2.5 * 3600 * 1000).toISOString().replace(/\.\d+Z$/, 'Z');
  const pending = db.prepare(`
    SELECT id, event_id, match_name, league, kickoff_utc, market_family, side, odds
    FROM syndicate_shadow_edge_bets
    WHERE status = 'PENDING' AND kickoff_utc <= ?
    ORDER BY kickoff_utc ASC
  `).all(cutoffIso);

  if (!pending.length) {
    db.close();
    return { checked: 0, graded: 0 };
  }

  // Group ESPN fetches by (slug, YYYYMMDD)
  const fetchKeys = new Set();
  for (const row of pending) {
    const slug = LEAGUE_TO_ESPN_SLUG[String(row.league || '').toLowerCase().trim()];
    if (!slug) continue;
    const d = new Date(row.kickoff_utc);
    if (Number.isNaN(d.getTime())) continue;
    for (const offsetDays of [0, -1, 1]) {
      const dd = new Date(d.getTime() + offsetDays * 86400000).toISOString().slice(0, 10).replace(/-/g, '');
      fetchKeys.add(`${slug}|${dd}`);
    }
  }

  const espnMatchesBySlug = new Map();
  for (const fk of fetchKeys) {
    const [slug, ymd] = fk.split('|');
    try {
      const res = await fetch(`https://site.api.espn.com/apis/site/v2/sports/soccer/${slug}/scoreboard?dates=${ymd}`);
      const j = await res.json();
      if (!espnMatchesBySlug.has(slug)) espnMatchesBySlug.set(slug, []);
      const bucket = espnMatchesBySlug.get(slug);
      for (const ev of (j.events || [])) {
        const parsed = parseEspnHalfScores(ev.competitions?.[0]);
        if (parsed) bucket.push(parsed);
      }
    } catch {
      // Non-fatal scoreboard fetch error
    }
  }

  const updateStmt = db.prepare(`
    UPDATE syndicate_shadow_edge_bets
    SET status = ?, h1_home = ?, h1_away = ?, ft_home = ?, ft_away = ?,
        realized_mult = ?, paper_pnl_10ghs = ?, graded_utc = ?
    WHERE id = ?
  `);

  const gradedUtc = now.toISOString();
  let graded = 0;
  try {
    for (const row of pending) {
      const slug = LEAGUE_TO_ESPN_SLUG[String(row.league || '').toLowerCase().trim()];
      const pool = slug ? (espnMatchesBySlug.get(slug) || []) : [];
      const parts = String(row.match_name || '').split(/\s+vs\.?\s+/i);
      if (parts.length !== 2) continue;
      const [hName, aName] = parts;
      const found = pool.find(m => teamsMatch(m.homeTeam, hName) && teamsMatch(m.awayTeam, aName));
      if (!found) continue;

      const g = gradeShadowOutcome(row.market_family, row.side, row.odds, found);
      updateStmt.run(
        g.status, found.h1Home, found.h1Away, found.ftHome, found.ftAway,
        g.realizedMult, g.paperPnl10, gradedUtc, row.id
      );
      graded++;
    }
  } finally {
    db.close();
  }
  return { checked: pending.length, graded };
}

function logFactorial(n) {
  let s = 0;
  for (let i = 2; i <= n; i++) s += Math.log(i);
  return s;
}

function binomialUpperTailP(n, k, p0) {
  if (n <= 0 || p0 <= 0 || p0 >= 1) return 1.0;
  let total = 0;
  const lfN = logFactorial(n);
  for (let i = k; i <= n; i++) {
    const logP = lfN - logFactorial(i) - logFactorial(n - i) + i * Math.log(p0) + (n - i) * Math.log(1 - p0);
    total += Math.exp(logP);
  }
  return round4(Math.min(1.0, total));
}

function buildShadowEdgeReport(dbPath = DB_PATH, now = new Date()) {
  const db = new DatabaseSync(dbPath);
  ensureShadowSchema(db);
  let rows = [];
  try {
    rows = db.prepare(`
      SELECT market_family, status, odds, betradar_prob, betradar_ev, two_way_rtp, paper_pnl_10ghs, league
      FROM syndicate_shadow_edge_bets
    `).all();
  } finally {
    db.close();
  }

  const byFamily = {};
  for (const spec of SHADOW_MARKET_SPECS) {
    byFamily[spec.family] = {
      family: spec.family,
      label: spec.label,
      market_id: spec.marketId,
      role: spec.role,
      total_captured: 0,
      pending: 0,
      graded: 0,
      won: 0,
      push: 0,
      lost: 0,
      _sumOdds: 0,
      _sumProb: 0,
      _sumEv: 0,
      _sumRtp: 0,
      _sumPnl: 0,
      _sumGradedProb: 0,
      _sumGradedOdds: 0,
    };
  }

  for (const r of rows) {
    const b = byFamily[r.market_family];
    if (!b) continue;
    b.total_captured++;
    b._sumOdds += Number(r.odds || 0);
    b._sumProb += Number(r.betradar_prob || 0);
    b._sumEv += Number(r.betradar_ev || 0);
    b._sumRtp += Number(r.two_way_rtp || 0);
    if (r.status === 'PENDING') {
      b.pending++;
    } else if (r.status === 'WON' || r.status === 'PUSH' || r.status === 'LOST') {
      b.graded++;
      if (r.status === 'WON') b.won++;
      else if (r.status === 'PUSH') b.push++;
      else b.lost++;
      b._sumPnl += Number(r.paper_pnl_10ghs || 0);
      b._sumGradedProb += Number(r.betradar_prob || 0);
      b._sumGradedOdds += Number(r.odds || 0);
    }
  }

  const leaderboard = Object.values(byFamily).map(b => {
    const nCap = b.total_captured;
    const nGr = b.graded;
    const decisive = b.won + b.lost;
    const avgOdds = nCap > 0 ? round4(b._sumOdds / nCap) : null;
    const avgProb = nCap > 0 ? round4(b._sumProb / nCap) : null;
    const avgEv = nCap > 0 ? round4(b._sumEv / nCap) : null;
    const avgRtp = nCap > 0 ? round4(b._sumRtp / nCap) : null;

    const survivalRate = nGr > 0 ? round4((b.won + b.push) / nGr) : null;
    const empCondWin = decisive > 0 ? round4(b.won / decisive) : null;
    const avgGradedProb = nGr > 0 ? round4(b._sumGradedProb / nGr) : null;
    const calibrationLift = (empCondWin !== null && avgGradedProb !== null)
      ? round4(empCondWin - avgGradedProb)
      : null;

    const paperStaked = round2(nGr * 10.0);
    const paperPnl = round2(b._sumPnl);
    const paperRoi = paperStaked > 0 ? round4(paperPnl / paperStaked) : null;
    const avgGradedOdds = nGr > 0 ? b._sumGradedOdds / nGr : 0;
    const breakevenCondWin = avgGradedOdds > 1 ? 1 / avgGradedOdds : 0.85;
    const pValueVsBreakeven = decisive >= 10 ? binomialUpperTailP(decisive, b.won, breakevenCondWin) : null;

    let promotionVerdict = 'COLLECTING_DATA';
    if (b.role === 'LIVE_PROVEN_CONTROL') {
      promotionVerdict = 'LIVE_ACTIVE_CONTROL';
    } else if (nGr >= 30) {
      if (paperRoi >= 0.03 && survivalRate >= 0.82 && (avgRtp || 0) >= 0.958) {
        promotionVerdict = 'PROMOTION_READY';
      } else if (paperRoi < -0.03) {
        promotionVerdict = 'REJECTED_NEGATIVE_EV';
      } else {
        promotionVerdict = 'INCONCLUSIVE_HOLD';
      }
    }

    return {
      family: b.family,
      label: b.label,
      market_id: b.market_id,
      role: b.role,
      total_captured: nCap,
      pending: b.pending,
      graded: nGr,
      won: b.won,
      push: b.push,
      lost: b.lost,
      avg_odds: avgOdds,
      avg_two_way_rtp: avgRtp,
      avg_betradar_ev: avgEv,
      survival_rate: survivalRate,
      emp_cond_win_rate: empCondWin,
      betradar_cond_win_rate: avgGradedProb,
      calibration_lift: calibrationLift,
      paper_staked_ghs: paperStaked,
      paper_pnl_ghs: paperPnl,
      paper_roi: paperRoi,
      p_value_vs_breakeven: pValueVsBreakeven,
      promotion_verdict: promotionVerdict,
    };
  });

  // Sort by live paper ROI if graded >= 10, else by avg two-way RTP / Betradar EV
  leaderboard.sort((a, b) => {
    const scoreA = (a.graded >= 10 ? (a.paper_roi || 0) + 1 : (a.avg_betradar_ev || 0));
    const scoreB = (b.graded >= 10 ? (b.paper_roi || 0) + 1 : (b.avg_betradar_ev || 0));
    return scoreB - scoreA;
  });

  const promotionCandidates = leaderboard.filter(x => x.promotion_verdict === 'PROMOTION_READY').map(x => x.family);

  return {
    updated_utc: now.toISOString(),
    promotion_gate: {
      min_graded_legs: 30,
      min_paper_roi: 0.03,
      min_survival_rate: 0.82,
      min_two_way_rtp: 0.958,
    },
    totals: {
      total_shadow_bets: rows.length,
      pending: rows.filter(r => r.status === 'PENDING').length,
      graded: rows.filter(r => r.status !== 'PENDING').length,
      promotion_ready_markets: promotionCandidates,
    },
    leaderboard,
    verified_platform_facts: VERIFIED_PLATFORM_FACTS,
  };
}

async function runCli() {
  const analyzeOnly = process.argv.includes('--analyze-only');
  const now = new Date();
  let cap = { eventsScanned: 0, upserted: 0 };
  let grd = { checked: 0, graded: 0 };
  if (!analyzeOnly) {
    cap = await captureShadowCandidates(DB_PATH, now);
    grd = await gradePendingShadowBets(DB_PATH, now);
  }
  const report = buildShadowEdgeReport(DB_PATH, now);
  fs.writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2) + '\n', 'utf8');
  console.log(
    `[ShadowEdgeLab] Scanned=${cap.eventsScanned} events | Upserted=${cap.upserted} shadow bets | Graded=${grd.graded}/${grd.checked} | Total=${report.totals.total_shadow_bets} (Pending=${report.totals.pending}, Graded=${report.totals.graded}) | PromotionReady=${report.totals.promotion_ready_markets.join(',') || 'NONE'}`
  );
}

if (require.main === module) {
  runCli().catch(err => {
    console.error('[ShadowEdgeLab] Fatal:', err.message);
    process.exit(1);
  });
}

module.exports = {
  SHADOW_MARKET_SPECS,
  VERIFIED_PLATFORM_FACTS,
  ensureShadowSchema,
  normalizeTeamName,
  teamsMatch,
  parseEspnHalfScores,
  gradeShadowOutcome,
  captureShadowCandidates,
  gradePendingShadowBets,
  buildShadowEdgeReport,
  REPORT_PATH,
};
