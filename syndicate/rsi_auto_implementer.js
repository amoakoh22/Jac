'use strict';

/**
 * Jac Syndicate — Autonomous RSI Self-Implementer & Safety-Bounded Promoter
 *
 * Closes the final gap in cloud RSI autonomy:
 *   1. Reads `autonomous_config_patch` proposed by Jac's Cloud LLM Scientist (`data/rsi_daily_brief.json`).
 *   2. Validates every proposed parameter change against HARD IMMUTABLE SAFETY BOUNDS
 *      (cannot weaken LIQUID_CASH_FLOOR=120, PROFIT_LOCK_FLOOR, 12% stake cap, or 50F/3F Full-Ride policy).
 *   3. Writes the evolved config to `data/rsi_strategy_config.json`.
 *   4. Runs the full `npm test` regression suite as a mandatory promotion gate.
 *   5. If tests PASS -> keeps & logs the self-implemented upgrade for automatic push to `main`.
 *      If tests FAIL -> atomically rolls back to the prior known-good config.
 *
 * Usage:
 *   node syndicate/rsi_auto_implementer.js
 *   node syndicate/rsi_auto_implementer.js --dry-run
 */

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT_DIR = path.resolve(__dirname, '..');
const BRIEF_PATH = path.join(ROOT_DIR, 'data', 'rsi_daily_brief.json');
const CONFIG_PATH = path.join(ROOT_DIR, 'data', 'rsi_strategy_config.json');

// Hard immutable numeric bounds — Cloud AI can evolve freely INSIDE these guardrails, never outside.
const NUMERIC_BOUNDS = Object.freeze({
  stake_ghs: [5.0, 20.0],
  min_betradar_single_ev: [0.980, 0.992],
  min_leg_odds: [1.08, 1.22],
  max_leg_odds: [1.20, 1.40],
  min_combined_odds: [1.30, 1.85],
  max_slots_weekend: [1, 3],
  max_slots_midweek: [1, 2],
  min_kickoff_lead_hours: [0.75, 12.0],
  max_horizon_hours: [6.0, 36.0],
});

const INTEGER_FIELDS = new Set(['max_slots_weekend', 'max_slots_midweek']);
const ARRAY_FIELDS = new Set(['priority_leagues', 'extra_banned_leagues']);
const APPROVED_INTEGER_MARKETS = new Set(['UNDER_4_0', 'UNDER_5_0', 'OVER_2_0']);

function validateAndSanitizePatch(patch, currentStrategy) {
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) {
    return { applied: {}, rejected: [], hasChanges: false };
  }
  const applied = {};
  const rejected = [];

  for (const [key, rawVal] of Object.entries(patch)) {
    if (key === 'rationale' || key === 'apply_now') continue;

    if (key === 'enabled_integer_markets') {
      if (!Array.isArray(rawVal)) {
        rejected.push('enabled_integer_markets must be an array');
        continue;
      }
      const cleaned = [...new Set(rawVal.map(x => String(x || '').toUpperCase().trim()).filter(x => APPROVED_INTEGER_MARKETS.has(x)))];
      if (!cleaned.length) {
        rejected.push('enabled_integer_markets must retain at least 1 approved integer line');
        continue;
      }
      const prev = JSON.stringify((currentStrategy[key] || []).slice().sort());
      const next = JSON.stringify(cleaned.slice().sort());
      if (prev !== next) applied[key] = cleaned;
      continue;
    }

    if (Object.prototype.hasOwnProperty.call(NUMERIC_BOUNDS, key)) {
      const [lo, hi] = NUMERIC_BOUNDS[key];
      const num = Number(rawVal);
      if (!Number.isFinite(num) || num < lo || num > hi) {
        rejected.push(`${key}=${rawVal} outside hard bounds [${lo}, ${hi}]`);
        continue;
      }
      const clean = INTEGER_FIELDS.has(key) ? Math.round(num) : Math.round(num * 10000) / 10000;
      if (currentStrategy[key] !== clean) applied[key] = clean;
    } else if (ARRAY_FIELDS.has(key)) {
      if (!Array.isArray(rawVal)) {
        rejected.push(`${key} must be an array of league strings`);
        continue;
      }
      const cleaned = [...new Set(
        rawVal
          .map(x => String(x || '').trim())
          .filter(x => x.length >= 3 && x.length <= 40)
      )].slice(0, 15);
      // Always preserve Eredivisie ban unless explicitly overridden by a human
      if (key === 'extra_banned_leagues' && !cleaned.some(x => x.toLowerCase() === 'eredivisie')) {
        cleaned.push('Eredivisie');
      }
      const prev = JSON.stringify((currentStrategy[key] || []).slice().sort());
      const next = JSON.stringify(cleaned.slice().sort());
      if (prev !== next) applied[key] = cleaned;
    } else {
      rejected.push(`Unknown or immutable key ignored: ${key}`);
    }
  }

  // Cross-field consistency checks
  const nextMinOdds = applied.min_leg_odds ?? currentStrategy.min_leg_odds;
  const nextMaxOdds = applied.max_leg_odds ?? currentStrategy.max_leg_odds;
  if (nextMinOdds >= nextMaxOdds) {
    delete applied.min_leg_odds;
    delete applied.max_leg_odds;
    rejected.push('min_leg_odds must be strictly less than max_leg_odds');
  }

  const nextMinHrs = applied.min_kickoff_lead_hours ?? currentStrategy.min_kickoff_lead_hours;
  const nextMaxHrs = applied.max_horizon_hours ?? currentStrategy.max_horizon_hours;
  if (nextMinHrs >= nextMaxHrs) {
    delete applied.min_kickoff_lead_hours;
    delete applied.max_horizon_hours;
    rejected.push('min_kickoff_lead_hours must be strictly less than max_horizon_hours');
  }

  return { applied, rejected, hasChanges: Object.keys(applied).length > 0 };
}

function runAutoImplementer({ dryRun = false, runTests = true, briefPath = BRIEF_PATH, configPath = CONFIG_PATH } = {}) {
  if (!fs.existsSync(briefPath) || !fs.existsSync(configPath)) {
    console.log('[RSI-AutoImplementer] Missing brief or strategy config — nothing to promote.');
    return { ok: true, action: 'NO_FILES' };
  }

  const brief = JSON.parse(fs.readFileSync(briefPath, 'utf8'));
  const latest = brief.latest || {};
  const patch = latest.analysis?.autonomous_config_patch;
  const originalRaw = fs.readFileSync(configPath, 'utf8');
  const configObj = JSON.parse(originalRaw);

  if (!patch || patch.apply_now === false) {
    console.log('[RSI-AutoImplementer] No actionable autonomous_config_patch in latest RSI brief — holding current config.');
    return { ok: true, action: 'NO_PATCH' };
  }

  const { applied, rejected, hasChanges } = validateAndSanitizePatch(patch, configObj.strategy || {});
  if (rejected.length > 0) {
    console.log(`[RSI-AutoImplementer] Guardrail rejections: ${rejected.join('; ')}`);
  }
  if (!hasChanges) {
    console.log('[RSI-AutoImplementer] Proposed patch produced zero net strategy changes.');
    return { ok: true, action: 'NO_CHANGES', rejected };
  }

  const nowIso = new Date().toISOString();
  const updatedConfig = {
    ...configObj,
    updated_utc: nowIso,
    updated_by: `cloud_rsi_scientist:${latest.model || 'gemini'}`,
    strategy: {
      ...(configObj.strategy || {}),
      ...applied,
    },
    changelog: [
      ...(configObj.changelog || []).slice(-19),
      {
        timestamp_utc: nowIso,
        actor: `cloud_rsi_scientist:${latest.model || 'gemini'}`,
        rationale: String(patch.rationale || latest.analysis?.executive_verdict || 'Autonomous RSI self-calibration').slice(0, 300),
        changes: applied,
      },
    ],
  };

  if (dryRun) {
    console.log(`[RSI-AutoImplementer | DRY-RUN] Would auto-promote changes: ${JSON.stringify(applied)}`);
    return { ok: true, action: 'DRY_RUN_READY', applied, rejected };
  }

  // Write candidate config and run full regression suite as promotion gate
  fs.writeFileSync(configPath, JSON.stringify(updatedConfig, null, 2) + '\n', 'utf8');

  if (runTests) {
    const testRun = spawnSync('npm', ['test', '--silent'], { cwd: ROOT_DIR, encoding: 'utf8' });
    if (testRun.status !== 0) {
      fs.writeFileSync(configPath, originalRaw, 'utf8');
      console.error('[RSI-AutoImplementer] REGRESSION TEST FAILED — rolled back strategy config automatically.');
      return { ok: false, action: 'ROLLED_BACK_TESTS', applied, rejected };
    }
    const evalRun = spawnSync('node', ['syndicate/run_agent_evals.js', '--strict'], { cwd: ROOT_DIR, encoding: 'utf8' });
    if (evalRun.status !== 0) {
      fs.writeFileSync(configPath, originalRaw, 'utf8');
      console.error('[RSI-AutoImplementer] AGENT EVAL GATE FAILED — rolled back strategy config automatically.');
      return { ok: false, action: 'ROLLED_BACK_EVALS', applied, rejected };
    }
  }

  console.log(`[RSI-AutoImplementer] AUTO-PROMOTED & VERIFIED (npm test + Agent Evals PASS): ${JSON.stringify(applied)}`);
  return { ok: true, action: 'PROMOTED', applied, rejected };
}

if (require.main === module) {
  const dryRun = process.argv.includes('--dry-run');
  const res = runAutoImplementer({ dryRun });
  if (!res.ok) process.exit(1);
}

module.exports = {
  NUMERIC_BOUNDS,
  validateAndSanitizePatch,
  runAutoImplementer,
};
