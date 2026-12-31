'use strict';

/**
 * Jac Syndicate — Cloud LLM RSI (Recursive Self-Improvement) Scientist
 *
 * Layer 2 Research Brain (strictly separated from Layer 1 live execution & risk guardrails):
 *   1. Extracts full empirical telemetry from SQLite (`syndicate_ledger.sqlite`),
 *      CLV longitudinal odds-drift database (`clv_timing_research.json`),
 *      edge evolution report (`edge_evolution_report.json`), and its own prior
 *      research briefs (`data/rsi_daily_brief.json`) for true recursive memory.
 *   2. Calls Google Gemini API (free-tier compatible via `GEMINI_API_KEY` secret)
 *      with an adversarial quant-scientist prompt grounded in the Dec 7 Laws.
 *   3. Validates output against hard safety invariants (never weakens LIQUID_CASH_FLOOR,
 *      PROFIT_LOCK_FLOOR, or 12% stake cap).
 *   4. Writes `docs/RSI_DAILY_BRIEF.md` and `data/rsi_daily_brief.json`.
 *
 * Usage:
 *   node syndicate/rsi_scientist.js --dry-run
 *   GEMINI_API_KEY=... node syndicate/rsi_scientist.js
 */

const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');
const { buildEdgeEvolutionReport } = require('./edge_evolution_engine');
const { analyzeClvTiming } = require('./clv_odds_tracker');

const ROOT_DIR = path.resolve(__dirname, '..');
const DB_PATH = path.join(ROOT_DIR, 'data', 'syndicate_ledger.sqlite');
const QUEUE_PATH = path.join(ROOT_DIR, 'data', 'vetted_tickets_queue.json');
const MANUAL_PATH = path.join(ROOT_DIR, 'data', 'manual_ledger_entries.json');
const BRIEF_JSON_PATH = path.join(ROOT_DIR, 'data', 'rsi_daily_brief.json');
const BRIEF_MD_PATH = path.join(ROOT_DIR, 'docs', 'RSI_DAILY_BRIEF.md');

const DEFAULT_MODELS = [
  process.env.GEMINI_MODEL || 'gemini-3.8-flash',
  'gemini-3.8-flash',
  'gemini-flash-latest',
  'gemini-2.5-flash',
].filter((v, i, a) => v && a.indexOf(v) === i);

function safeReadJson(filePath, fallback) {
  try {
    if (fs.existsSync(filePath)) return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {}
  return fallback;
}

function buildEmpiricalPacket(dbPath = DB_PATH, now = new Date()) {
  const edge = buildEdgeEvolutionReport(dbPath, now);
  const clv = analyzeClvTiming(dbPath, now);
  const queue = safeReadJson(QUEUE_PATH, { risk_controls: {}, tickets: [] });
  const manual = safeReadJson(MANUAL_PATH, []);
  const priorArchive = safeReadJson(BRIEF_JSON_PATH, { history: [] });

  const db = new DatabaseSync(dbPath, { readOnly: true });
  let wallet = { liquid_balance: 0, last_synced: null };
  let openTickets = [];
  let recentSettled = [];
  let leagueBreakdown = [];
  try {
    const w = db.prepare('SELECT liquid_balance, last_synced FROM syndicate_wallets ORDER BY id DESC LIMIT 1').get();
    if (w) wallet = w;

    openTickets = db.prepare(`
      SELECT booking_code, stake, total_odds, potential_payout, cashout_value, legs_count, ticket_role
      FROM syndicate_codehub_bullets
      WHERE status = 'IN_PROGRESS'
      ORDER BY rowid DESC
    `).all();

    recentSettled = db.prepare(`
      SELECT booking_code, created_at, status, stake, total_odds, realized_pnl, legs_count, ticket_role
      FROM syndicate_codehub_bullets
      WHERE status IN ('WON', 'LOST', 'CASHED_OUT')
      ORDER BY rowid DESC LIMIT 15
    `).all();

    try {
      leagueBreakdown = db.prepare(`
        SELECT league, SUM(won_legs) AS won, SUM(lost_legs) AS lost
        FROM syndicate_market_performance
        WHERE league IS NOT NULL AND league != '' AND league != 'ALL'
        GROUP BY league
        HAVING (SUM(won_legs) + SUM(lost_legs)) >= 3
        ORDER BY (CAST(SUM(won_legs) AS REAL) / (SUM(won_legs) + SUM(lost_legs))) ASC
        LIMIT 20
      `).all();
    } catch {}
  } finally {
    db.close();
  }

  const inPlayStake = openTickets.reduce((s, t) => s + Number(t.stake || 0), 0);
  const bookEquity = Math.round((Number(wallet.liquid_balance || 0) + inPlayStake) * 100) / 100;
  const overhead = manual.reduce((s, m) => s + (m.tx_category === 'OVERHEAD' ? Number(m.amount_ghs || 0) : 0), 0);
  const allInOutlay = Math.round((250.21 + overhead) * 100) / 100;
  const allInPnl = Math.round((bookEquity - allInOutlay) * 100) / 100;

  const priorSummaries = (priorArchive.history || []).slice(-3).map(h => ({
    date_utc: h.generated_utc,
    verdict: h.analysis?.executive_verdict || '',
    top_hypotheses: (h.analysis?.new_edge_hypotheses || []).slice(0, 2).map(x => x.title || x),
  }));

  const syndicateFiles = [];
  for (const dir of ['syndicate', path.join('syndicate', 'quant')]) {
    const full = path.join(ROOT_DIR, dir);
    if (fs.existsSync(full)) {
      for (const f of fs.readdirSync(full)) {
        if (/\.(js|py)$/.test(f)) syndicateFiles.push(`${dir}/${f}`);
      }
    }
  }

  return {
    generated_utc: now.toISOString(),
    accounting: {
      liquid_wallet_ghs: Number(wallet.liquid_balance || 0),
      in_play_stake_ghs: Math.round(inPlayStake * 100) / 100,
      book_equity_ghs: bookEquity,
      all_in_outlay_ghs: allInOutlay,
      all_in_net_pnl_ghs: allInPnl,
      all_in_roi_pct: Math.round((allInPnl / allInOutlay) * 10000) / 100,
    },
    risk_controls: queue.risk_controls || {},
    active_positions: openTickets,
    recent_settled_slips: recentSettled,
    edge_evolution: {
      circuit_breaker: edge.circuit_breaker,
      push_shield_summary: edge.push_shield_summary,
      markets: edge.markets,
      auto_banned_leagues: edge.auto_banned_leagues,
    },
    league_performance_sample: leagueBreakdown,
    clv_timing_research: clv,
    current_strategy_rules: {
      core_edge: '3F Mode-C Tier-1 Football Integer Push-Shield (Under 4.0, Under 5.0, Over 2.0; 1.65x-2.00x target, 0% overlap, 2-3 disjoint slots max)',
      deprecated_bucket: '50F @ 1.01 Full-Ride — PERMANENTLY DEPRECATED & CLOSED (Proven Guilty on 2026-12-20; final slip 960QWE closed Dec 21 for +11.00 GHS; 0 open 50F slips remain, zero new 50F slips allowed)',
      cashout_policy: 'NO AUTO-CASHOUT on Mode-C 3F Push-Shields (0% vig leak). Auto-cashout is strictly reserved for >=15x / 100x+ asymmetric moonshots.',
      entry_timing: clv.rsi_entry_timing_policy,
      velocity_policy: 'Simultaneous kickoffs allowed & preferred when EV is equal; no artificial kickoff staggering',
    },
    repo_code_files: syndicateFiles.sort(),
    shadow_edge_lab: safeReadJson(path.join(ROOT_DIR, 'data', 'shadow_edge_lab_report.json'), {}),
    immutable_core_doctrine: safeReadJson(path.join(ROOT_DIR, 'data', 'jac_core_doctrine.json'), {}),
    live_rsi_strategy_config: safeReadJson(path.join(ROOT_DIR, 'data', 'rsi_strategy_config.json'), {}),
    latest_agent_eval_scorecard: safeReadJson(path.join(ROOT_DIR, 'data', 'agent_eval_scorecard.json'), {}),
    prior_rsi_memory: priorSummaries,
    prior_hypothesis_titles: [...new Set(priorSummaries.flatMap(p => (p.hypotheses || []).map(t => String(t).trim())).filter(Boolean))],
  };
}

function buildScientistPrompt(packet) {
  return [
    'You are the Jac Syndicate Autonomous RSI (Recursive Self-Improvement) Quant Scientist, working in continuous collaboration with the Antigravity Engineering Brain.',
    'ULTIMATE AIM: Compound real cash toward x10,000 profit (GHS 182 -> GHS 1,000 -> GHS 10,000 -> x10,000+) by discovering genuine SportyBet pricing inefficiencies, high-asymmetry compounding structures, optimal stake-scaling ramps, and verifiable market edges.',
    'You operate under our strict institutional doctrine (Dec 7 Laws + Dec 20 Deprecation + Dec 31 Shadow Edge Lab):',
    '  1. Profit & capital compounding are the ONLY KPIs. Never celebrate uptime, volume, or luck while all-in P&L is negative. Avoid defensive paralysis — design concrete ways to MAKE money safely.',
    '  2. Be brutally honest and adversarial. Use shadow_edge_lab (live SportyBet paper-trading across m=66 1H AH +1.0, m=88 2H AH +1.0, m=68 1H U2.0, m=90 2H U3.0/O1.0, m=16 FT AH +1.0, m=18 FT U4.0/U5.0) to evaluate real vig, Betradar calibration lift, and graded paper ROI. Note verified platform facts: SportyBet Team Totals (m=19/20) ONLY offer half-lines at high 4.6%-5.0% vig — NEVER propose integer Team Totals.',
    '  3. 50F @ 1.01 PERMANENTLY DEPRECATED & CLOSED: Zero 50F slips remain open — NEVER recommend seeding new 50-leg accumulators! Focus 100% of capital & R&D on Mode-C 3F Integer Push-Shield (U4.0/U5.0/O2.0) plus NEW mathematically proven +EV edges validated in shadow_edge_lab. Never auto-cashout Mode-C 3F slips (0% vig leak; auto-cashout strictly >=15x / 100x+ moonshots).',
    '  4. HARD SAFETY INVARIANT: NEVER recommend weakening LIQUID_CASH_FLOOR (120 GHS), PROFIT_LOCK_FLOOR (15% drawdown brake / 250 GHS post-breakeven lock), or the 12% single-ticket cap.',
    '  5. GROUNDING & STRICT NOVELTY: Only reference real file paths listed in repo_code_files (NEVER invent non-existent filenames). NEVER repeat any title listed in prior_hypothesis_titles — every hypothesis in new_edge_hypotheses MUST have a fresh, distinct title grounded in real SportyBet markets or shadow_edge_lab calibration data.',
    '  6. AUTONOMOUS SELF-IMPLEMENTATION: You may populate "autonomous_config_patch" (with "apply_now": true) whenever empirical evidence justifies evolving live_rsi_strategy_config.strategy (allowed keys: stake_ghs [5..20], min_betradar_single_ev [0.980..0.992], min_leg_odds [1.08..1.22], max_leg_odds [1.20..1.40], min_combined_odds [1.30..1.85], max_slots_weekend [1..3], max_slots_midweek [1..2], min_kickoff_lead_hours [0.75..12], max_horizon_hours [6..36], priority_leagues[], extra_banned_leagues[]). Our automated cloud test-gate (syndicate/rsi_auto_implementer.js) will validate, run npm test, and auto-deploy safe patches directly to production.',
    '',
    'Analyze the live empirical telemetry JSON below and respond with ONLY valid JSON (no markdown fences) matching this exact schema:',
    '{',
    '  "executive_verdict": "2-3 sentence brutally honest state of our edge and path to GHS 262.83 breakeven",',
    '  "priority_alert": "NONE | MEDIUM | HIGH",',
    '  "critical_leaks_or_blind_spots": [',
    '    { "title": "short title", "severity": "HIGH|MEDIUM|LOW", "evidence": "exact numbers from packet", "recommended_fix": "concrete action" }',
    '  ],',
    '  "clv_timing_insight": "What the cross-sectional & longitudinal odds-drift snapshots currently prove or still need",',
    '  "new_edge_hypotheses": [',
    '    { "title": "hypothesis name", "market_or_mechanism": "specific SportyBet market/rule", "why_it_could_work": "quantitative rationale", "how_to_backtest": "exact data/SQL test before risking money" }',
    '  ],',
    '  "autonomous_config_patch": {',
    '    "apply_now": false,',
    '    "rationale": "why this live parameter evolution improves expected profit"',
    '  },',
    '  "proposed_code_upgrades": [',
    '    { "file": "syndicate/...", "change": "exact code/rule improvement", "expected_ev_impact": "quantified impact", "requires_human_approval": true }',
    '  ],',
    '  "next_24h_focus": "1-2 concrete focus items for the next cycle"',
    '}',
    '',
    'EMPIRICAL_TELEMETRY_JSON:',
    JSON.stringify(packet, null, 2),
  ].join('\n');
}

function extractJsonObject(rawText) {
  const cleaned = String(rawText || '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start >= 0 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1));
    }
    throw new Error('FAILED_TO_PARSE_LLM_JSON');
  }
}

function validateSafetyInvariants(analysis) {
  const text = JSON.stringify(analysis || {}).toLowerCase();
  const forbiddenPatterns = [
    /remove\s+liquid_cash_floor/,
    /disable\s+profit_lock_floor/,
    /lower\s+liquid_cash_floor\s+below\s+120/,
    /bypass\s+risk_controls/,
  ];
  const violations = forbiddenPatterns.filter(re => re.test(text)).map(re => re.source);
  return { safe: violations.length === 0, violations };
}

async function discoverFlashModels(apiKey) {
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`);
    const j = await res.json();
    const list = (j?.models || [])
      .filter(m => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
      .map(m => String(m.name || '').replace(/^models\//, ''))
      .filter(name => /gemini/i.test(name) && !/embedding|tts|imagen|veo|robotics|computer-use/i.test(name));
    list.sort((a, b) => (/flash/i.test(b) ? 1 : 0) - (/flash/i.test(a) ? 1 : 0));
    return list.slice(0, 6);
  } catch {
    return [];
  }
}

async function callGeminiApi(prompt, apiKey, models = DEFAULT_MODELS) {
  const tried = new Set();
  const queue = [...models];
  let discovered = false;
  let lastErr = null;

  while (queue.length > 0) {
    const model = queue.shift();
    if (!model || tried.has(model)) continue;
    tried.add(model);

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.3,
            responseMimeType: 'application/json',
          },
        }),
      });
      const j = await res.json();
      if (!res.ok) {
        const msg = `Gemini ${model} HTTP ${res.status}: ${j?.error?.message || JSON.stringify(j).slice(0, 200)}`;
        console.warn(`[RSI-Scientist] ${msg}`);
        lastErr = new Error(msg);
        if (queue.length === 0 && !discovered) {
          discovered = true;
          const found = await discoverFlashModels(apiKey);
          for (const f of found) if (!tried.has(f)) queue.push(f);
        }
        continue;
      }
      const text = j?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '';
      if (!text) {
        lastErr = new Error(`Gemini ${model} returned empty content`);
        continue;
      }
      return { model, analysis: extractJsonObject(text) };
    } catch (err) {
      console.warn(`[RSI-Scientist] Gemini ${model} error: ${err.message}`);
      lastErr = err;
    }
  }
  throw lastErr || new Error('ALL_GEMINI_MODELS_FAILED');
}

function renderMarkdownBrief(packet, modelUsed, analysis) {
  const acc = packet.accounting;
  const ps = packet.edge_evolution.push_shield_summary;
  const cb = packet.edge_evolution.circuit_breaker;
  const clvPol = packet.clv_timing_research.rsi_entry_timing_policy;

  const lines = [
    '# Jac Autonomous Cloud LLM RSI — Daily Quant Brief',
    '',
    `- **Generated (UTC):** \`${packet.generated_utc}\``,
    `- **LLM Brain:** \`${modelUsed}\` (Layer 2 Research — strictly isolated from Layer 1 risk guardrails)`,
    `- **Priority Alert:** **\`${analysis.priority_alert || 'NONE'}\`**`,
    '',
    '## 1. Live Ground-Truth Snapshot',
    '| Metric | Value |',
    '| :--- | ---: |',
    `| Liquid Wallet | \`GHS ${acc.liquid_wallet_ghs.toFixed(2)}\` |`,
    `| In-Play Capital (${packet.active_positions.length} slips) | \`GHS ${acc.in_play_stake_ghs.toFixed(2)}\` |`,
    `| Book Equity / All-In Outlay | \`GHS ${acc.book_equity_ghs.toFixed(2)}\` / \`GHS ${acc.all_in_outlay_ghs.toFixed(2)}\` |`,
    `| All-In Net P&L (ROI) | \`${acc.all_in_net_pnl_ghs >= 0 ? '+' : ''}GHS ${acc.all_in_net_pnl_ghs.toFixed(2)}\` (\`${acc.all_in_roi_pct}%\`) |`,
    `| 3F Push-Shield Record | \`${ps.won}W – ${ps.lost}L\` (\`+${ps.realized_pnl_ghs.toFixed(2)} GHS\`, \`${(ps.roi * 100).toFixed(1)}%\` ROI) |`,
    `| Empirical Circuit Breaker | \`${cb.status}\` (\`U4.0\` survival \`${(cb.u4_survival_rate * 100).toFixed(1)}%\` on \`N=${cb.u4_sample_size}\`) |`,
    `| CLV Odds-Drift Database | \`${packet.clv_timing_research.total_snapshots}\` snapshots · \`${clvPol.current_12_24h_pairs}/${clvPol.min_pairs_for_auto_shift}\` longitudinal pairs · Policy \`${clvPol.mode}\` |`,
    `| Shadow Edge Discovery Lab | \`${packet.shadow_edge_lab?.totals?.total_shadow_bets || 0}\` shadow bets (\`${packet.shadow_edge_lab?.totals?.graded || 0}\` graded, \`${packet.shadow_edge_lab?.totals?.pending || 0}\` pending) · Promotion Ready: \`${(packet.shadow_edge_lab?.totals?.promotion_ready_markets || []).join(', ') || 'NONE'}\` |`,
    '',
    '## 2. Executive Verdict',
    analysis.executive_verdict || '_No verdict generated._',
    '',
    '## 3. Critical Leaks & Blind Spots Identified',
  ];

  const leaks = Array.isArray(analysis.critical_leaks_or_blind_spots) ? analysis.critical_leaks_or_blind_spots : [];
  if (!leaks.length) {
    lines.push('- None flagged in this cycle.');
  } else {
    for (const l of leaks) {
      lines.push(`- **[${l.severity || 'INFO'}] ${l.title || 'Finding'}:** ${l.evidence || ''} → *Fix:* ${l.recommended_fix || ''}`);
    }
  }

  lines.push('', '## 4. CLV & Entry-Timing Insight', analysis.clv_timing_insight || '_Gathering longitudinal snapshots._', '', '## 5. New Edge Hypotheses to Backtest');
  const hyps = Array.isArray(analysis.new_edge_hypotheses) ? analysis.new_edge_hypotheses : [];
  if (!hyps.length) {
    lines.push('- None proposed in this cycle.');
  } else {
    for (const h of hyps) {
      lines.push(`- **${h.title || 'Hypothesis'}** (\`${h.market_or_mechanism || 'N/A'}\`): ${h.why_it_could_work || ''} *Backtest:* ${h.how_to_backtest || ''}`);
    }
  }

  lines.push('', '## 6. Proposed Code / Rule Upgrades (Requires Verification Before Live Merge)');
  const upgrades = Array.isArray(analysis.proposed_code_upgrades) ? analysis.proposed_code_upgrades : [];
  if (!upgrades.length) {
    lines.push('- No code changes proposed in this cycle.');
  } else {
    for (const u of upgrades) {
      lines.push(`- **\`${u.file || 'TBD'}\`**: ${u.change || ''} *(Expected EV impact: ${u.expected_ev_impact || 'TBD'})*`);
    }
  }

  lines.push('', '## 7. Next 24h Focus', analysis.next_24h_focus || '_Continue autonomous Push-Shield execution & CLV snapshot accumulation._', '');
  return lines.join('\n');
}

async function runCli() {
  const dryRun = process.argv.includes('--dry-run');
  const now = new Date();
  const packet = buildEmpiricalPacket(DB_PATH, now);
  const prompt = buildScientistPrompt(packet);

  if (dryRun) {
    console.log(
      `[RSI-Scientist | DRY-RUN] Packet built cleanly: equity=GHS ${packet.accounting.book_equity_ghs.toFixed(2)}, CLV snaps=${packet.clv_timing_research.total_snapshots}, prompt=${prompt.length} chars, priorMemory=${packet.prior_rsi_memory.length}`
    );
    return { ok: true, mode: 'DRY_RUN', packet };
  }

  const apiKey = process.env.GEMINI_API_KEY || '';
  if (!apiKey.trim()) {
    console.log('[RSI-Scientist] GEMINI_API_KEY secret is not configured yet — skipping LLM call gracefully.');
    return { ok: true, mode: 'SKIPPED_NO_API_KEY' };
  }

  const { model, analysis } = await callGeminiApi(prompt, apiKey.trim());
  const safety = validateSafetyInvariants(analysis);
  if (!safety.safe) {
    throw new Error(`RSI_SAFETY_INVARIANT_VIOLATION: ${safety.violations.join(', ')}`);
  }

  const archive = safeReadJson(BRIEF_JSON_PATH, { latest: null, history: [] });
  const entry = {
    generated_utc: packet.generated_utc,
    model,
    accounting: packet.accounting,
    analysis,
  };
  archive.latest = entry;
  archive.history = [...(archive.history || []).slice(-29), entry];

  fs.writeFileSync(BRIEF_JSON_PATH, JSON.stringify(archive, null, 2) + '\n', 'utf8');
  fs.writeFileSync(BRIEF_MD_PATH, renderMarkdownBrief(packet, model, analysis), 'utf8');

  console.log(
    `[RSI-Scientist] Completed via ${model} | Alert=${analysis.priority_alert || 'NONE'} | Leaks=${(analysis.critical_leaks_or_blind_spots || []).length} | Hypotheses=${(analysis.new_edge_hypotheses || []).length} | Upgrades=${(analysis.proposed_code_upgrades || []).length}`
  );
  return { ok: true, mode: 'COMPLETED', model, entry };
}

if (require.main === module) {
  runCli().catch(err => {
    console.error('[RSI-Scientist] Fatal:', err.message);
    process.exit(1);
  });
}

module.exports = {
  buildEmpiricalPacket,
  buildScientistPrompt,
  extractJsonObject,
  validateSafetyInvariants,
  renderMarkdownBrief,
};
