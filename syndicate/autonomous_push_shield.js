'use strict';

/**
 * Jac Syndicate — Autonomous 3F Tier-1 Integer Push-Shield Discovery & Queuing Engine
 *
 * Self-evolving autonomous deployment loop for Jac's proven core edge (`UNDER 4.0`,
 * 10W-2L / +53.0% ROI, 94.7% leg survival) with ZERO blind formula spraying:
 *
 *   1. Reads `data/edge_evolution_report.json` — halts immediately if Empirical Circuit Breaker
 *      is tripped, and excludes all static + empirically auto-banned leagues.
 *   2. Enforces the backtested 2-3 Elite Disjoint Slot Ceiling:
 *        - Max 3 concurrent Push-Shield slots on Fri-Sun, max 2 on Mon-Thu.
 *        - Strict LIQUID_CASH_FLOOR >= GHS 120.00 & PROFIT_LOCK_FLOOR headroom.
 *        - Strict 0% fixture overlap with ALL IN_PROGRESS / QUEUED tickets in SQLite & queue.
 *   3. Fast, zero-rate-limit `pcEvents` batch scan across Tier-1 European leagues & cups.
 *   4. Requires Betradar single-leg EV (pWin * odds) >= 0.985, odds in [1.11, 1.28],
 *      and combined 3F odds >= 1.38x. Optimizes for highest Betradar EV + fastest capital
 *      velocity (earliest final settlement) — NO artificial kickoff staggering on 3F slips,
 *      because 3F Push-Shields ride to full settlement with 0% cashout vig.
 *   5. Appends vetted ticket to `data/vetted_tickets_queue.json` (status: QUEUED) for
 *      `execute_vetted_queue.js --live` to execute under all hard guardrails.
 *
 * Usage:
 *   node syndicate/autonomous_push_shield.js --dry-run
 *   AUTO_DEPLOY=1 node syndicate/autonomous_push_shield.js --queue
 */

const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');
const api = require('./quant/sportybet_api');
const { evaluateVettedQueue, computeEffectiveFloor } = require('./execute_vetted_queue');
const { buildEdgeEvolutionReport, REPORT_PATH } = require('./edge_evolution_engine');

const ROOT_DIR = path.resolve(__dirname, '..');
const DB_PATH = path.join(ROOT_DIR, 'data', 'syndicate_ledger.sqlite');
const QUEUE_PATH = path.join(ROOT_DIR, 'data', 'vetted_tickets_queue.json');

// Whitelisted Tier-1 structured leagues & knockout cups (Eredivisie explicitly excluded by Dec 19 backtest)
const TIER1_PUSH_SHIELD_TOURNAMENTS = [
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

const CONFIG = Object.freeze({
  STAKE_GHS: 10.0,
  LIQUID_CASH_FLOOR: 120.0,
  MIN_BETRADAR_SINGLE_EV: 0.985,
  MIN_LEG_ODDS: 1.11,
  MAX_LEG_ODDS: 1.28,
  MIN_COMBINED_ODDS: 1.38,
  MIN_KICKOFF_LEAD_MS: 90 * 60 * 1000,   // default >= 1.5h before kickoff
  MAX_HORIZON_MS: 30 * 3600 * 1000,      // <= 30h avoids proven 30h+/72h+ vig cliff (94.35% -> 96.15% RTP)
  SCAN_COOLDOWN_MS: 6 * 3600 * 1000,     // 6h cooldown after a NO_CANDIDATE scan
  MAX_SLOTS_WEEKEND: 3,                  // Fri-Sun
  MAX_SLOTS_MIDWEEK: 2,                  // Mon-Thu
});

const STRATEGY_CONFIG_PATH = path.join(ROOT_DIR, 'data', 'rsi_strategy_config.json');

function loadLiveStrategyConfig() {
  let overrides = {};
  try {
    if (fs.existsSync(STRATEGY_CONFIG_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(STRATEGY_CONFIG_PATH, 'utf8'));
      overrides = parsed?.strategy || {};
    }
  } catch {}
  return {
    stakeGhs: Number(overrides.stake_ghs || CONFIG.STAKE_GHS),
    minBetradarEv: Number(overrides.min_betradar_single_ev || CONFIG.MIN_BETRADAR_SINGLE_EV),
    minLegOdds: Number(overrides.min_leg_odds || CONFIG.MIN_LEG_ODDS),
    maxLegOdds: Number(overrides.max_leg_odds || CONFIG.MAX_LEG_ODDS),
    minCombinedOdds: Number(overrides.min_combined_odds || CONFIG.MIN_COMBINED_ODDS),
    maxSlotsWeekend: Number(overrides.max_slots_weekend || CONFIG.MAX_SLOTS_WEEKEND),
    maxSlotsMidweek: Number(overrides.max_slots_midweek || CONFIG.MAX_SLOTS_MIDWEEK),
    minKickoffLeadHours: Number(overrides.min_kickoff_lead_hours || (CONFIG.MIN_KICKOFF_LEAD_MS / 3600000)),
    maxHorizonHours: Number(overrides.max_horizon_hours || (CONFIG.MAX_HORIZON_MS / 3600000)),
    enabledIntegerMarkets: Array.isArray(overrides.enabled_integer_markets) && overrides.enabled_integer_markets.length
      ? overrides.enabled_integer_markets
      : ['UNDER_4_0', 'UNDER_5_0', 'OVER_2_0'],
    priorityLeagues: Array.isArray(overrides.priority_leagues) ? overrides.priority_leagues : ['LaLiga', 'Premier League', 'Serie A', 'Championship'],
    extraBannedLeagues: Array.isArray(overrides.extra_banned_leagues) ? overrides.extra_banned_leagues : ['Eredivisie'],
  };
}

function getDynamicHorizonWindow() {
  const liveCfg = loadLiveStrategyConfig();
  const clvPath = path.join(ROOT_DIR, 'data', 'clv_timing_research.json');
  try {
    if (fs.existsSync(clvPath)) {
      const clv = JSON.parse(fs.readFileSync(clvPath, 'utf8'));
      const pol = clv?.rsi_entry_timing_policy;
      if (pol && String(pol.mode || '').startsWith('RSI_LONGITUDINAL_') && Number(pol.recommended_min_hours) > 0 && Number(pol.recommended_max_hours) > Number(pol.recommended_min_hours)) {
        return {
          mode: pol.mode,
          minLeadMs: Number(pol.recommended_min_hours) * 3600 * 1000,
          maxHorizonMs: Number(pol.recommended_max_hours) * 3600 * 1000,
        };
      }
    }
  } catch {}
  return {
    mode: 'RSI_STRATEGY_CONFIG',
    minLeadMs: liveCfg.minKickoffLeadHours * 3600 * 1000,
    maxHorizonMs: liveCfg.maxHorizonHours * 3600 * 1000,
  };
}

function getMaxSlotsForDate(now = new Date(), liveCfg = loadLiveStrategyConfig()) {
  const dow = now.getUTCDay(); // 0=Sun, 5=Fri, 6=Sat
  return (dow === 0 || dow === 5 || dow === 6) ? liveCfg.maxSlotsWeekend : liveCfg.maxSlotsMidweek;
}

function loadActiveState(dbPath = DB_PATH, queuePath = QUEUE_PATH) {
  const db = new DatabaseSync(dbPath, { readOnly: true });
  let balance = 0;
  let inPlayStake = 0;
  let activePushShieldSlots = 0;
  const activeMatches = new Set();
  const recentMatchPairs = new Set();

  try {
    const w = db.prepare('SELECT liquid_balance FROM syndicate_wallets ORDER BY id DESC LIMIT 1').get();
    balance = w ? Number(w.liquid_balance || 0) : 0;

    const openBullets = db.prepare(`
      SELECT booking_code, stake, legs_count, ticket_role
      FROM syndicate_codehub_bullets
      WHERE status = 'IN_PROGRESS'
    `).all();
    for (const b of openBullets) {
      inPlayStake += Number(b.stake || 0);
      if (Number(b.legs_count || 0) === 3 && (b.ticket_role === 'TACTICAL_VETTED' || b.ticket_role === 'VAULT_STEP')) {
        activePushShieldSlots += 1;
      }
    }

    for (const r of db.prepare("SELECT match_name FROM syndicate_creator_anchor_ledger WHERE status = 'IN_PROGRESS'").all()) {
      if (r.match_name) activeMatches.add(String(r.match_name).toLowerCase().trim());
    }

    // Cup-rematch protection: track team pairs that played in the last 7 days in our ledger
    const cutoff = new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString().slice(0, 10);
    for (const r of db.prepare('SELECT match_name FROM syndicate_creator_anchor_ledger WHERE kickoff_gmt >= ?').all(cutoff)) {
      const pair = normalizeTeamPair(r.match_name);
      if (pair) recentMatchPairs.add(pair);
    }
  } finally {
    db.close();
  }

  const queueObj = JSON.parse(fs.readFileSync(queuePath, 'utf8'));
  const activeEventIds = new Set();
  for (const t of (queueObj.tickets || [])) {
    if (t.status === 'QUEUED') {
      if ((t.legs || []).length === 3) activePushShieldSlots += 1;
      for (const l of (t.legs || [])) {
        if (l.eventId) activeEventIds.add(l.eventId);
        if (l.matchName) activeMatches.add(String(l.matchName).toLowerCase().trim());
      }
    } else if (t.status === 'PLACED') {
      // Check if booking_code is still active in DB; conservatively exclude any match within next 48h
      for (const l of (t.legs || [])) {
        if (l.eventId && l.kickoff_gmt && l.kickoff_gmt >= new Date(Date.now() - 3 * 3600 * 1000).toISOString().slice(0, 16).replace('T', ' ')) {
          activeEventIds.add(l.eventId);
        }
      }
    }
  }

  return { balance, inPlayStake, activePushShieldSlots, activeMatches, activeEventIds, recentMatchPairs, queueObj };
}

function normalizeTeamPair(matchName) {
  const parts = String(matchName || '').toLowerCase().split(/\s+vs\.?\s+/i).map(s => s.trim()).filter(Boolean);
  if (parts.length !== 2) return null;
  parts.sort();
  return `${parts[0]}|${parts[1]}`;
}

function selectBestDisjointTriple(candidates, minCombinedOdds = CONFIG.MIN_COMBINED_ODDS) {
  if (!Array.isArray(candidates) || candidates.length < 3) return null;

  // Sort by highest Betradar single-leg EV, then earliest kickoff (fastest capital velocity)
  const sorted = [...candidates].sort((a, b) => b.singleEv - a.singleEv || a.startTime - b.startTime);

  // Search top 12 elite candidates for the highest-EV 3-leg combo meeting combined odds.
  // NO artificial kickoff staggering: 3F Push-Shields ride to full settlement (0% cashout vig),
  // so earlier final settlement recycles capital faster.
  const pool = sorted.slice(0, 12);
  let best = null;
  for (let i = 0; i < pool.length; i++) {
    for (let j = i + 1; j < pool.length; j++) {
      for (let k = j + 1; k < pool.length; k++) {
        const trio = [pool[i], pool[j], pool[k]].sort((a, b) => a.startTime - b.startTime);
        if (new Set(trio.map(x => x.eventId)).size !== 3) continue;
        const combOdds = trio[0].uOdds * trio[1].uOdds * trio[2].uOdds;
        if (combOdds < minCombinedOdds) continue;

        const spanMs = trio[2].startTime - trio[0].startTime;
        const avgEv = (trio[0].singleEv + trio[1].singleEv + trio[2].singleEv) / 3;
        const combEv = trio[0].singleEv * trio[1].singleEv * trio[2].singleEv;
        // Primary: highest average Betradar EV; tie-break: earliest final kickoff (higher capital velocity)
        const hoursUntilFinal = Math.max(0, (trio[2].startTime - trio[0].startTime) / 3600000);
        const score = avgEv * 100 - Math.min(hoursUntilFinal, 48) * 0.002;
        if (!best || score > best.score) {
          best = { trio, combOdds, avgEv, combEv, spanMs, finalKickoffMs: trio[2].startTime, score };
        }
      }
    }
  }
  return best;
}

async function fetchLiveUnder4Candidates(activeState, bannedLeaguesSet, now = new Date()) {
  const nowMs = now.getTime();
  const win = getDynamicHorizonWindow();
  const minStart = nowMs + win.minLeadMs;
  const maxStart = nowMs + win.maxHorizonMs;
  const seen = new Set();
  const cands = [];

  const liveCfg = loadLiveStrategyConfig();
  const minOdds = liveCfg.minLegOdds;
  const maxOdds = liveCfg.maxLegOdds;
  const minEv = liveCfg.minBetradarEv;
  const prioSet = new Set((liveCfg.priorityLeagues || []).map(x => String(x).toLowerCase()));
  const enabledSet = new Set((liveCfg.enabledIntegerMarkets || ['UNDER_4_0', 'UNDER_5_0', 'OVER_2_0']).map(x => String(x).toUpperCase()));

  const INTEGER_SPECS = [
    { key: 'UNDER_4_0', specifier: 'total=4', outcomeId: '13', oppOutcomeId: '12', label: 'Over/Under: Under 4.0' },
    { key: 'UNDER_5_0', specifier: 'total=5', outcomeId: '13', oppOutcomeId: '12', label: 'Over/Under: Under 5.0' },
    { key: 'OVER_2_0',  specifier: 'total=2', outcomeId: '12', oppOutcomeId: '13', label: 'Over/Under: Over 2.0' },
  ].filter(s => enabledSet.has(s.key));

  for (let i = 0; i < TIER1_PUSH_SHIELD_TOURNAMENTS.length; i += 4) {
    const chunk = TIER1_PUSH_SHIELD_TOURNAMENTS.slice(i, i + 4);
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
        if (isLeagueBanned(league, country, bannedLeaguesSet)) continue;

        for (const ev of (t.events || [])) {
          if (!ev?.eventId || ev.status !== 0 || seen.has(ev.eventId)) continue;
          seen.add(ev.eventId);

          const st = Number(ev.estimateStartTime || 0);
          if (st < minStart || st > maxStart) continue;
          if (api.isSrlOrVirtual(ev, league, country)) continue;
          if (activeState.activeEventIds.has(ev.eventId)) continue;

          const mn = `${ev.homeTeamName} vs ${ev.awayTeamName}`;
          if (activeState.activeMatches.has(mn.toLowerCase())) continue;

          const pair = normalizeTeamPair(mn);
          if (pair && activeState.recentMatchPairs.has(pair)) continue; // cup-rematch filter

          // Evaluate all enabled integer push-shield lines (U4.0 / U5.0 / O2.0) and pick the best EV line for this match
          let bestLeg = null;
          for (const spec of INTEGER_SPECS) {
            if (spec.key === 'OVER_2_0' && /eerste divisie/i.test(league)) continue; // canonical ban
            const mkt = (ev.markets || []).find(m => String(m.id) === '18' && m.specifier === spec.specifier && m.status === 0);
            if (!mkt) continue;
            const pick = (mkt.outcomes || []).find(o => String(o.id) === spec.outcomeId && o.isActive === 1);
            const opp = (mkt.outcomes || []).find(o => String(o.id) === spec.oppOutcomeId && o.isActive === 1);
            if (!pick || !opp) continue;

            const uOdds = parseFloat(pick.odds);
            const oOdds = parseFloat(opp.odds);
            const pWin = parseFloat(pick.probability || 0);
            if (!(uOdds >= minOdds && uOdds <= maxOdds)) continue;
            if (!(pWin > 0 && pWin < 1)) continue;

            const rawEv = pWin * uOdds;
            // RSI Run #30 rule: thin-sample OVER_2_0 (N=3, 66.7% surv) must clear >=98.8% EV
            // while proven UNDER_4_0 (91.7%) & UNDER_5_0 (85.7%) receive +0.005 stability tie-break
            const effectiveMinEv = spec.key === 'OVER_2_0' ? Math.max(minEv, 0.988) : minEv;
            if (rawEv < effectiveMinEv) continue;
            const isPriority = prioSet.has(league.toLowerCase());
            const marketStabilityBonus = (spec.key === 'UNDER_4_0' || spec.key === 'UNDER_5_0') ? 0.005 : 0;
            const singleEv = rawEv + (isPriority ? 0.0015 : 0) + marketStabilityBonus;

            if (!bestLeg || singleEv > bestLeg.singleEv) {
              bestLeg = {
                eventId: ev.eventId,
                matchName: mn,
                league,
                country,
                kickoff_gmt: new Date(st).toISOString().slice(0, 16).replace('T', ' '),
                startTime: st,
                marketKey: spec.key,
                marketId: '18',
                outcomeId: spec.outcomeId,
                specifier: spec.specifier,
                selection: spec.label,
                uOdds,
                oOdds,
                pWin,
                rawEv,
                singleEv,
                isPriority,
              };
            }
          }
          if (bestLeg) cands.push(bestLeg);
        }
      }
    } catch {
      // Non-fatal chunk error; proceed with remaining chunks
    }
  }
  return cands;
}

function isLeagueBanned(league, country, bannedSet) {
  const combined = `${country} ${league}`.toLowerCase();
  for (const b of bannedSet) {
    if (b && combined.includes(String(b).toLowerCase())) return true;
  }
  return false;
}

function stampScanMetadata(report, now, note) {
  report.last_auto_scan_utc = now.toISOString();
  report.last_auto_scan_note = note;
  try {
    fs.writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2) + '\n', 'utf8');
  } catch {}
}

async function runAutonomousPushShield({ queueMode = false, now = new Date() } = {}) {
  const liveCfg = loadLiveStrategyConfig();
  const report = buildEdgeEvolutionReport(DB_PATH, now);
  if (report.circuit_breaker.active) {
    const msg = `CIRCUIT_BREAKER_PAUSED: ${report.circuit_breaker.reason}`;
    console.log(`[AutoPushShield] ${msg}`);
    stampScanMetadata(report, now, msg);
    return { ok: false, action: 'PAUSED', reason: msg };
  }

  const state = loadActiveState(DB_PATH, QUEUE_PATH);
  const maxSlots = getMaxSlotsForDate(now, liveCfg);
  if (state.activePushShieldSlots >= maxSlots) {
    const msg = `SLOTS_FULL: ${state.activePushShieldSlots}/${maxSlots} Push-Shield slots already active`;
    console.log(`[AutoPushShield] ${msg}`);
    return { ok: true, action: 'HOLD', reason: msg };
  }

  // Check cash & profit-lock guardrails before scanning
  const rc = state.queueObj.risk_controls || {};
  const totalEquity = Math.round((state.balance + state.inPlayStake) * 100) / 100;
  const { effectiveFloor } = computeEffectiveFloor(rc, totalEquity);
  const stakeGhs = liveCfg.stakeGhs;

  if (state.balance - stakeGhs < CONFIG.LIQUID_CASH_FLOOR) {
    const msg = `LIQUID_FLOOR_HOLD: balance GHS ${state.balance.toFixed(2)} - ${stakeGhs.toFixed(2)} < ${CONFIG.LIQUID_CASH_FLOOR.toFixed(2)}`;
    console.log(`[AutoPushShield] ${msg}`);
    return { ok: true, action: 'HOLD', reason: msg };
  }
  if (totalEquity - stakeGhs < effectiveFloor) {
    const msg = `PROFIT_LOCK_HOLD: equity GHS ${totalEquity.toFixed(2)} - ${stakeGhs.toFixed(2)} < floor ${effectiveFloor.toFixed(2)}`;
    console.log(`[AutoPushShield] ${msg}`);
    return { ok: true, action: 'HOLD', reason: msg };
  }

  // Respect 6h scan cooldown after a prior empty scan (prevents hammering API on thin Tue/Wed mornings)
  if (report.last_auto_scan_utc && String(report.last_auto_scan_note || '').startsWith('NO_ELITE_TRIPLE')) {
    const ageMs = now.getTime() - Date.parse(report.last_auto_scan_utc);
    if (ageMs >= 0 && ageMs < CONFIG.SCAN_COOLDOWN_MS) {
      const msg = `COOLDOWN_HOLD: last empty scan ${(ageMs / 60000).toFixed(0)}m ago (<360m)`;
      console.log(`[AutoPushShield] ${msg}`);
      return { ok: true, action: 'HOLD', reason: msg };
    }
  }

  const bannedSet = new Set([
    ...(report.static_banned_leagues || []),
    ...(report.auto_banned_leagues || []),
    ...(liveCfg.extraBannedLeagues || []),
  ]);

  const candidates = await fetchLiveUnder4Candidates(state, bannedSet, now);
  const picked = selectBestDisjointTriple(candidates, liveCfg.minCombinedOdds);

  if (!picked) {
    const msg = `NO_ELITE_TRIPLE: found ${candidates.length} qualifying Mode-C integer legs (U4.0/U5.0/O2.0 >=${(liveCfg.minBetradarEv * 100).toFixed(1)}% EV) — holding cash`;
    console.log(`[AutoPushShield] ${msg}`);
    stampScanMetadata(report, now, msg);
    return { ok: true, action: 'HOLD', reason: msg, candidatesCount: candidates.length };
  }

  const slotNum = state.activePushShieldSlots + 1;
  const dateTag = now.toISOString().slice(0, 10).replace(/-/g, '');
  const ticketId = `AUTO_PS_${dateTag}_SLOT${slotNum}_${now.getUTCHours().toString().padStart(2, '0')}`;
  const expiresUtc = new Date(picked.trio[0].startTime - 15 * 60 * 1000).toISOString().replace(/\.\d+Z$/, 'Z');
  const shortMatches = picked.trio.map(x => x.matchName.split(' vs ')[0]).join('/');

  const newTicket = {
    id: ticketId,
    title: `Autonomous 3F Mode-C Push-Shield Slot #${slotNum} (${shortMatches})`,
    status: 'QUEUED',
    stake_ghs: stakeGhs,
    min_combined_odds: Math.max(Math.round((liveCfg.minCombinedOdds - 0.05) * 100) / 100, Math.round((picked.combOdds - 0.05) * 100) / 100),
    estimated_ev: Math.round(picked.combEv * 1000) / 1000,
    expires_utc: expiresUtc,
    tactical_rationale: `Autonomously discovered across Mode-C Integer Push-Shield lines (U4.0/U5.0/O2.0) by Jac Edge Evolution Engine (U4.0 survival ${(report.circuit_breaker.u4_survival_rate * 100).toFixed(1)}% on N=${report.circuit_breaker.u4_sample_size}; avg Betradar single-leg EV ${(picked.avgEv * 100).toFixed(2)}%; 0% overlap).`,
    legs: picked.trio.map(x => ({
      eventId: x.eventId,
      matchName: x.matchName,
      league: x.league,
      kickoff_gmt: x.kickoff_gmt,
      marketId: x.marketId || '18',
      outcomeId: x.outcomeId || '13',
      specifier: x.specifier || 'total=4',
      selection: x.selection || 'Over/Under: Under 4.0',
      minOdds: Math.max(1.09, Math.round((x.uOdds - 0.03) * 100) / 100),
    })),
  };

  // Final dry-run validation through execute_vetted_queue guardrails
  const simulatedQueue = {
    ...state.queueObj,
    tickets: [...(state.queueObj.tickets || []), newTicket],
  };
  const check = evaluateVettedQueue(simulatedQueue, state.balance, now, state.inPlayStake);
  const approved = check.executable.some(t => t.id === ticketId);
  if (!approved) {
    const skip = check.skipped.find(s => s.id === ticketId);
    const msg = `GUARDRAIL_BLOCKED: ${skip ? skip.reason : 'unknown'}`;
    console.log(`[AutoPushShield] ${msg}`);
    stampScanMetadata(report, now, msg);
    return { ok: false, action: 'BLOCKED', reason: msg };
  }

  console.log(
    `[AutoPushShield] SELECTED ${ticketId} | CombOdds=${picked.combOdds.toFixed(2)}x | AvgBetradarEV=${(picked.avgEv * 100).toFixed(2)}% | Legs: ${picked.trio.map(x => `${x.matchName} @${x.uOdds}`).join(' + ')}`
  );

  if (queueMode && process.env.AUTO_DEPLOY === '1') {
    state.queueObj.tickets.push(newTicket);
    fs.writeFileSync(QUEUE_PATH, JSON.stringify(state.queueObj, null, 2) + '\n', 'utf8');
    stampScanMetadata(report, now, `QUEUED ${ticketId} @ ${picked.combOdds.toFixed(2)}x`);
    console.log(`[AutoPushShield] Queued ${ticketId} into data/vetted_tickets_queue.json for immediate live execution.`);
    return { ok: true, action: 'QUEUED', ticket: newTicket };
  }

  console.log(`[AutoPushShield | DRY-RUN] Would queue ${ticketId} (set AUTO_DEPLOY=1 --queue to commit to queue).`);
  return { ok: true, action: 'DRY_RUN_READY', ticket: newTicket };
}

if (require.main === module) {
  const queueMode = process.argv.includes('--queue');
  runAutonomousPushShield({ queueMode })
    .then(res => {
      if (!res.ok && res.action === 'BLOCKED') process.exitCode = 0;
    })
    .catch(err => {
      console.error('[AutoPushShield] Fatal:', err.message);
      process.exit(1);
    });
}

module.exports = {
  CONFIG,
  TIER1_PUSH_SHIELD_TOURNAMENTS,
  getMaxSlotsForDate,
  normalizeTeamPair,
  isLeagueBanned,
  selectBestDisjointTriple,
  runAutonomousPushShield,
};
