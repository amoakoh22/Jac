'use strict';

/**
 * Jac Syndicate — Mode C-Boost (5F-7F) & Mode C-Surge (8F-10F) Full-Bonus +EV Deployer
 *
 * Exploits SportyBet's 1.00x Full-Bonus sports (Basketball, Tennis, Ice Hockey, Table Tennis),
 * which earn DOUBLE Football's multi-bonus rate (+12%..+33% at 5F..10F), turning >=98% RTP
 * legs into strictly +EV (101%..109% True Expected RTP) without needing fragile 25F slips.
 *
 * Variants:
 *   - boost: 5F-7F, >= 3.0x effective multiplier, strictly TrueEV >= 1.010
 *   - surge: 8F-10F, >= 6.5x effective multiplier, strictly TrueEV >= 1.040
 *
 * Usage:
 *   node syndicate/deploy_mode_c_variants.js --variant=boost --stake=2.00 --dry-run
 *   node syndicate/deploy_mode_c_variants.js --variant=surge --stake=2.00 --live
 */

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const S = require('./sportybet_session');
const sportybetApi = require('./quant/sportybet_api');
const bonusModel = require('./quant/bonus_model');
const learningFilter = require('./quant/learning_filter');
const modeA = require('./quant/mode_a_x100_builder');
const { scanMultiSportCandidates, verifyAndPlaceTicket } = require('./quant/place_quant_tickets');

const FULL_BONUS_MIN_RTP = bonusModel.sportAwareMinLegRtp('sr:sport:2');

const VARIANT_SPECS = Object.freeze({
  boost: {
    key: 'MODE_C_BOOST',
    label: 'Mode C-Boost (5F-7F Full-Bonus +EV)',
    minFolds: 5,
    maxFolds: 7,
    minMultiplier: 3.0,
    minTicketEv: 1.045,
    minLegRtp: FULL_BONUS_MIN_RTP,
  },
  surge: {
    key: 'MODE_C_SURGE',
    label: 'Mode C-Surge (8F-10F Full-Bonus +EV)',
    minFolds: 8,
    maxFolds: 10,
    minMultiplier: 6.5,
    minTicketEv: 1.045,
    minLegRtp: FULL_BONUS_MIN_RTP,
  },
});

function getArg(name, fallback) {
  const pref = `--${name}=`;
  const hit = process.argv.find(a => a.startsWith(pref));
  return hit ? hit.slice(pref.length) : fallback;
}

function loadActiveEventIds() {
  const active = new Set();
  const p = path.join(S.ROOT_DIR, 'runtime', 'live_api_audit_latest.json');
  if (fs.existsSync(p)) {
    try {
      const d = JSON.parse(fs.readFileSync(p, 'utf8'));
      for (const b of (d?.open?.data?.cashAbleBets || [])) {
        for (const s of (b.selections || [])) if (s.eventId) active.add(s.eventId);
      }
      for (const b of (d?.unsettled?.data?.entityList || [])) {
        for (const s of (b.selections || [])) if (s.eventId) active.add(s.eventId);
      }
    } catch (_) {}
  }
  return active;
}

async function runVariant({ variant = 'boost', stake = 2.0, live = false } = {}) {
  const spec = VARIANT_SPECS[String(variant).toLowerCase()];
  if (!spec) throw new Error(`Unknown Mode C variant: ${variant}`);

  const dbPath = path.join(S.ROOT_DIR, 'data', 'syndicate_ledger.sqlite');
  const resultsPath = path.join(S.ROOT_DIR, 'runtime', 'anointed_v4_live_results.json');
  const learningCtx = learningFilter.loadLearningContext({ dbPath });
  const excludeEventIds = loadActiveEventIds();

  const { browser, context, page } = await S.launchBrowser();
  try {
    await page.goto('https://www.sportybet.com/gh/m/', { waitUntil: 'domcontentloaded', timeout: 35000 });
    await page.waitForTimeout(2000);
    const sess = await S.readSession(page);
    if (live && (!sess || !sess.isLogged)) {
      throw new Error(`SportyBet session unauthenticated during ${spec.key} deploy`);
    }

    let bonusPlan = bonusModel.getDefaultBonusPlan();
    try {
      const rawPlans = await sportybetApi.fetchBonusPlans(context.request);
      const parsed = bonusModel.parseBonusPlan(rawPlans);
      if (parsed) bonusPlan = parsed;
    } catch (_) {}

    const scanRes = await scanMultiSportCandidates(context.request, { maxEventsPerSport: 60, maxHoursAhead: 72 });
    const allCands = Array.isArray(scanRes) ? scanRes : (scanRes?.modeACandidates || []);
    // Strictly 1.00x full-bonus sports only (never diluted by Football 0.50x)
    const fullBonusCands = allCands.filter(c => bonusModel.getSportFactor(c.sportId, c.tournamentId, bonusPlan) >= 0.999);

    const builtRes = modeA.buildX100PlusEvTicket(fullBonusCands, bonusPlan, learningCtx, {
      minMultiplier: spec.minMultiplier,
      minFolds: spec.minFolds,
      maxFolds: spec.maxFolds,
      minTicketEv: spec.minTicketEv,
      minLegRtp: spec.minLegRtp,
      minStake: stake,
      maxStake: stake,
      excludeEventIds,
    });

    if (!builtRes || !builtRes.ok || !builtRes.ticket || !builtRes.ticket.legs) {
      const diag = builtRes?.diagnostics ? JSON.stringify(builtRes.diagnostics).slice(0, 160) : 'none';
      return {
        placed: false,
        reason: `No qualifying ${spec.label} (fullBonusCands=${fullBonusCands.length}, diag=${diag})`,
      };
    }

    const mp = builtRes.ticket.mathProof || {};
    const dateTag = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const builtTicket = {
      ...builtRes.ticket,
      recommendedStakeGhs: stake,
      minEffectiveMultiplier: spec.minMultiplier,
      name: `${spec.label} (${dateTag})`,
    };

    if (!live) {
      return {
        placed: false,
        dryRun: true,
        reason: `DRY-RUN qualified ${spec.label}: ${builtTicket.legs.length}F @ ${Number(mp.effectiveMultiplier || 0).toFixed(2)}x (TrueEV=${(Number(mp.trueExpectedRtp || 0) * 100).toFixed(2)}%)`,
        ticket: builtTicket,
      };
    }

    const receipt = await verifyAndPlaceTicket(context, page, builtTicket, bonusPlan, 1);
    const balAfter = (await S.readSession(page))?.balance ?? null;
    await S.persistState(context);

    if (!receipt || !receipt.success || !receipt.booking_code) {
      return { placed: false, reason: `Unconfirmed receipt for ${spec.key}: ${JSON.stringify(receipt || {}).slice(0, 180)}` };
    }

    const bulletId = `CH_${spec.key}_${dateTag}_${receipt.booking_code}`;
    fs.writeFileSync(resultsPath, JSON.stringify({
      generatedAt: new Date().toISOString(),
      balanceAfter: balAfter,
      tickets: [{
        title: builtTicket.name,
        bulletId,
        role: 'SOLO',
        waveGroupId: spec.key,
        stake: receipt.stake || stake,
        legs: receipt.legs || builtTicket.legs,
        baseOdds: receipt.baseOdds || mp.baseOdds || 0,
        effectiveMultiplier: receipt.effectiveMultiplier || mp.effectiveMultiplier || 0,
        trueExpectedRtp: receipt.trueExpectedRtp || mp.trueExpectedRtp || 0,
        success: true,
        booking_code: receipt.booking_code,
        potentialWin: receipt.potentialWin || +(stake * (receipt.effectiveMultiplier || mp.effectiveMultiplier || spec.minMultiplier)).toFixed(2),
        folds: receipt.folds || builtTicket.legs.length,
        screenshotPath: receipt.screenshotPath || '',
      }],
    }, null, 2));

    const rec = spawnSync('python3', ['syndicate/record_anointed_v4.py'], { cwd: S.ROOT_DIR, encoding: 'utf8' });
    if (rec.status !== 0) {
      console.warn(`[${spec.key}] record_anointed_v4.py warning:`, rec.stderr || rec.stdout);
    }

    return {
      placed: true,
      bookingCode: receipt.booking_code,
      reason: `Placed ${spec.label} ${receipt.folds || builtTicket.legs.length}F (${receipt.booking_code}) @ ${Number(receipt.effectiveMultiplier || mp.effectiveMultiplier || 0).toFixed(2)}x (TrueEV=${(Number(receipt.trueExpectedRtp || mp.trueExpectedRtp || 0) * 100).toFixed(2)}%)`,
    };
  } finally {
    await browser.close();
  }
}

if (require.main === module) {
  const variant = getArg('variant', 'boost');
  const stake = parseFloat(getArg('stake', '2.00'));
  const live = process.argv.includes('--live');
  runVariant({ variant, stake, live })
    .then(res => {
      console.log(`[ModeCVariant | ${variant.toUpperCase()}]`, JSON.stringify({ placed: res.placed, bookingCode: res.bookingCode || '', reason: res.reason }));
    })
    .catch(err => {
      console.error('[ModeCVariant ERROR]', err.message || err);
      process.exit(1);
    });
}

module.exports = { VARIANT_SPECS, runVariant };
