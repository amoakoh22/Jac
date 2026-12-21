'use strict';

/**
 * Jac Syndicate — LLM-Vetted Tactical Queue Executor (Dec 7 Pivot)
 *
 * Replaces blind formula auto-staking. Executes ONLY high-conviction slips
 * explicitly researched and queued by the LLM in `data/vetted_tickets_queue.json`.
 *
 * Hard Risk Controls:
 *   - Drawdown Brake & Hard Profit-Lock Floor (never breaches locked floor)
 *   - Max single-ticket stake <= 12% of liquid bankroll & daily vetted cap <= GHS 35
 *   - Live pre-placement odds & active status verification (>= minCombinedOdds)
 *   - Flexi / 1UP / EarlyGoals verified UNCHECKED before Confirm
 *   - Idempotent queue status (`QUEUED` -> `PLACED` | `EXPIRED` | `ABORTED`)
 *
 * Usage:
 *   node syndicate/execute_vetted_queue.js --dry-run
 *   AUTO_DEPLOY=1 node syndicate/execute_vetted_queue.js --live
 */

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { DatabaseSync } = require('node:sqlite');

const ROOT_DIR = path.resolve(__dirname, '..');
const DB_PATH = path.join(ROOT_DIR, 'data', 'syndicate_ledger.sqlite');
const QUEUE_PATH = path.join(ROOT_DIR, 'data', 'vetted_tickets_queue.json');
const RESULTS_PATH = path.join(ROOT_DIR, 'runtime', 'anointed_v4_live_results.json');

function round2(n) {
  return Math.round(Number(n) * 100) / 100;
}

function computeEffectiveFloor(rc, balance) {
  const hwm = Math.max(Number(rc.high_water_mark_ghs || 0), Number(balance || 0));
  const breakeven = Number(rc.all_in_breakeven_ghs || 262.83);
  const hardFloor = Number(rc.hard_floor_ghs || 140.0);
  const ddBrakePct = Number(rc.drawdown_brake_pct || 0.15);

  // Once HWM crosses all-in breakeven (GHS 262.83), permanently lock >= GHS 250.00 principal!
  const profitLockFloor = hwm >= breakeven ? Math.max(250.0, round2(hwm * (1 - ddBrakePct))) : round2(hwm * (1 - ddBrakePct));
  return { hwm, effectiveFloor: Math.max(hardFloor, profitLockFloor) };
}

function evaluateVettedQueue(queueObj, balance, now = new Date(), inPlayStake = 0) {
  const rc = queueObj.risk_controls || {};
  const totalEquity = round2(Number(balance || 0) + Number(inPlayStake || 0));
  const { hwm, effectiveFloor } = computeEffectiveFloor(rc, totalEquity);
  const today = now.toISOString().slice(0, 10);
  const maxDaily = Number(rc.max_daily_vetted_stake_ghs || 35.0);
  const maxPct = Number(rc.max_single_ticket_pct || 0.12);

  const tickets = Array.isArray(queueObj.tickets) ? queueObj.tickets : [];
  const spentToday = tickets
    .filter(t => t.status === 'PLACED' && String(t.placed_at || '').slice(0, 10) === today)
    .reduce((acc, t) => acc + Number(t.stake_ghs || 0), 0);

  const executable = [];
  const skipped = [];

  for (const t of tickets) {
    if (t.status !== 'QUEUED') continue;

    if (t.expires_utc && Date.parse(t.expires_utc) <= now.getTime()) {
      skipped.push({ id: t.id, reason: `EXPIRED (expires_utc=${t.expires_utc})`, markStatus: 'EXPIRED' });
      continue;
    }

    const stake = Number(t.stake_ghs || 0);
    if (stake <= 0) {
      skipped.push({ id: t.id, reason: 'INVALID_STAKE', markStatus: 'ABORTED' });
      continue;
    }

    if (!t.user_override_risk_guards) {
      if (totalEquity - stake < effectiveFloor) {
        skipped.push({
          id: t.id,
          reason: `PROFIT_LOCK_FLOOR: equity ${totalEquity.toFixed(2)} - stake ${stake.toFixed(2)} < floor ${effectiveFloor.toFixed(2)}`,
        });
        continue;
      }

      if (balance - stake < 120.0) {
        skipped.push({
          id: t.id,
          reason: `LIQUID_CASH_FLOOR: liquid ${balance.toFixed(2)} - stake ${stake.toFixed(2)} < 120.00`,
        });
        continue;
      }

      const maxAllowedSingle = round2(totalEquity * maxPct);
      if (stake > maxAllowedSingle + 0.01) {
        skipped.push({
          id: t.id,
          reason: `MAX_SINGLE_PCT: stake ${stake.toFixed(2)} > ${(maxPct * 100).toFixed(0)}% of equity (${maxAllowedSingle.toFixed(2)})`,
        });
        continue;
      }

      if (spentToday + stake > maxDaily + 0.01) {
        skipped.push({
          id: t.id,
          reason: `DAILY_CAP: spent ${spentToday.toFixed(2)} + ${stake.toFixed(2)} > daily max ${maxDaily.toFixed(2)}`,
        });
        continue;
      }
    }

    if (!Array.isArray(t.legs) || t.legs.length < 1) {
      skipped.push({ id: t.id, reason: 'NO_LEGS', markStatus: 'ABORTED' });
      continue;
    }

    executable.push(t);
  }

  return { hwm, effectiveFloor, spentToday, executable, skipped };
}

async function placeVettedTicketLive(ticket) {
  const S = require('./sportybet_session');
  const sportybetApi = require('./quant/sportybet_api');
  const { assertBetslipCheckboxesUnchecked, scrapeBetslipQuote } = require('./quant/place_quant_tickets');

  const { browser, context, page } = await S.launchBrowser();
  try {
    await page.goto('https://www.sportybet.com/gh/m/', { waitUntil: 'domcontentloaded', timeout: 35000 });
    await page.waitForTimeout(2500);
    const preSess = await S.readSession(page);
    if (!preSess || !preSess.isLogged) throw new Error('SESSION_NOT_LOGGED_IN');

    // 1. Live Pre-Placement Outcomes Verification
    const queries = ticket.legs.map(l => ({
      eventId: l.eventId,
      marketId: String(l.marketId),
      specifier: l.specifier || null,
      outcomeId: String(l.outcomeId),
    }));
    const fresh = await sportybetApi.fetchOutcomesBatch(context.request, queries, 150);
    const byKey = new Map();
    for (const f of fresh) {
      byKey.set(`${f.eventId}|${f.marketId}|${f.specifier || ''}|${f.outcomeId}`, f);
    }

    const verifiedLegs = [];
    let liveCombinedOdds = 1.0;
    for (const l of ticket.legs) {
      const k = `${l.eventId}|${l.marketId}|${l.specifier || ''}|${l.outcomeId}`;
      const f = byKey.get(k);
      if (!f || !f.isActive || !f.odds || f.odds <= 1.0) {
        throw new Error(`LEG_SUSPENDED_OR_MISSING: ${l.matchName || l.eventId} (${l.selection})`);
      }
      if (l.minOdds && f.odds < Number(l.minOdds)) {
        throw new Error(`LEG_ODDS_DRIFTED_LOW: ${l.matchName} live=${f.odds} < min=${l.minOdds}`);
      }
      liveCombinedOdds *= f.odds;
      verifiedLegs.push({
        ...l,
        odds: f.odds,
        prob: f.prob || (1 / f.odds),
        wap_item: sportybetApi.buildWapItemFromLive(f),
      });
    }

    const minCombined = Number(ticket.min_combined_odds || 1.25);
    if (liveCombinedOdds < minCombined) {
      throw new Error(`COMBINED_ODDS_LOW: live=${liveCombinedOdds.toFixed(3)} < min=${minCombined}`);
    }

    // 2. Proven SportyBet mobile betslip injection & confirmation flow
    await page.goto('https://www.sportybet.com/gh/m/sport/football/', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(2500);

    await page.evaluate((items) => {
      localStorage.setItem('wapBetslips', JSON.stringify(items));
    }, verifiedLegs.map(v => v.wap_item));
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(3500);

    await page.evaluate(() => {
      const icon = document.querySelector('.betslip-theme-icon') || document.querySelector('.m-betslip-Balls');
      if (icon) icon.click();
    });
    await page.waitForTimeout(2200);

    await assertBetslipCheckboxesUnchecked(page);
    const slipCount = await S.getSlipCount(page);
    if (slipCount > 0 && slipCount !== verifiedLegs.length) {
      throw new Error(`SLIP_COUNT_MISMATCH: got ${slipCount}, expected ${verifiedLegs.length}`);
    }

    const stakeNum = Number(ticket.stake_ghs);
    await page.evaluate(() => {
      const el = document.querySelector('[data-op="betslip-stake-amount"]')
        || document.querySelector('.m-stake-input, .stake-input, [data-op*="stake-amount"]');
      if (el) { el.scrollIntoView({ block: 'center' }); el.click(); }
    });
    await page.waitForTimeout(700);
    await S.typeStakeOnKeyboard(page, stakeNum.toFixed(2));
    await page.waitForTimeout(1400);

    const quote = await scrapeBetslipQuote(page);
    let confirmVisible = false;
    for (let attempt = 1; attempt <= 4; attempt++) {
      await page.evaluate(() => {
        const btn = document.querySelector('[data-op="betslip-placebet"]');
        if (btn) btn.click();
      });
      await page.waitForTimeout(2000);
      confirmVisible = await page.evaluate(() =>
        Array.from(document.querySelectorAll('button, div, span, a')).some(
          e => e.offsetParent !== null && (e.innerText || '').trim().toLowerCase() === 'confirm'
        )
      );
      if (confirmVisible) break;
    }
    if (!confirmVisible) throw new Error('CONFIRM_MODAL_NOT_VISIBLE');

    await assertBetslipCheckboxesUnchecked(page);
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button, div, span, a')).filter(
        e => e.offsetParent !== null && (e.innerText || '').trim().toLowerCase() === 'confirm'
      );
      if (btns.length) btns[btns.length - 1].click();
    });

    await page.waitForTimeout(6000);
    const shotPath = path.join(S.SCREENSHOT_DIR, `vetted_${ticket.id}_receipt.png`);
    await page.screenshot({ path: shotPath, fullPage: true });

    const receipt = await page.evaluate(() => {
      const full = document.body ? document.body.innerText : '';
      const idx = full.indexOf('Bet Successful');
      const text = idx >= 0 ? full.slice(idx) : full;
      const codeMatch = text.match(/Booking\s+Code[\s\S]{0,40}?\b([A-Z0-9]{6})\b/i)
        || text.match(/\b([A-Z0-9]{6})\b/)
        || full.match(/([A-Z0-9]{6})\s*Custom Code/i);
      const potMatch = text.match(/Potential\s*Win[\s\S]{0,30}?([0-9,]+\.[0-9]{2})/i);
      return {
        success: /Bet Successful|Submission Successful/i.test(full),
        booking_code: codeMatch ? codeMatch[1] : null,
        potential_win: potMatch ? parseFloat(potMatch[1].replace(/,/g, '')) : null,
      };
    });

    await page.waitForTimeout(1500);
    const postSess = await S.readSession(page);
    await S.persistState(context);

    if (!receipt || !receipt.success || !receipt.booking_code) {
      throw new Error(`PLACEMENT_UNCONFIRMED: ${JSON.stringify(receipt || {}).slice(0, 200)}`);
    }

    const finalStake = stakeNum;
    const finalPotWin = receipt.potential_win || quote.potentialWin || round2(finalStake * liveCombinedOdds);
    const dateTag = new Date().toISOString().slice(0, 10).replace(/-/g, '');

    fs.writeFileSync(RESULTS_PATH, JSON.stringify({
      executedAt: new Date().toISOString(),
      balanceBefore: preSess.balance,
      balanceAfter: postSess.balance,
      tickets: [{
        bulletId: `CH_TACTICAL_${dateTag}_${receipt.booking_code}`,
        sourceTag: `LLM_VETTED_${ticket.id}`,
        title: ticket.title || `LLM-Vetted Tactical Slip (${ticket.id})`,
        role: 'TACTICAL_VETTED',
        waveGroupId: 'TACTICAL_VETTED',
        stake: finalStake,
        baseOdds: +liveCombinedOdds.toFixed(2),
        effectiveMultiplier: +(finalPotWin / finalStake).toFixed(2),
        trueExpectedRtp: Number(ticket.estimated_ev || 1.05),
        potentialWin: finalPotWin,
        folds: verifiedLegs.length,
        success: true,
        booking_code: receipt.booking_code,
        screenshotPath: path.join(S.SCREENSHOT_DIR, `vetted_${ticket.id}_receipt.png`),
        legs: verifiedLegs.map(({ wap_item, ...rest }) => rest),
      }],
    }, null, 2));

    const rec = spawnSync('python3', ['syndicate/record_anointed_v4.py'], { cwd: ROOT_DIR, encoding: 'utf8' });
    if (rec.stdout) console.log(rec.stdout.trim());
    if (rec.status !== 0 || rec.stderr) {
      console.error(`[VettedQueue] record_anointed_v4.py exit=${rec.status}:`, (rec.stderr || '').trim());
    }
    return {
      booking_code: receipt.booking_code,
      potential_win: finalPotWin,
      live_odds: +liveCombinedOdds.toFixed(2),
      balance_after: postSess.balance,
    };
  } finally {
    await browser.close();
  }
}

async function main() {
  if (!fs.existsSync(QUEUE_PATH)) {
    console.log('[VettedQueue] No vetted_tickets_queue.json found — nothing to do.');
    return;
  }

  const isLive = process.argv.includes('--live') && process.env.AUTO_DEPLOY === '1';
  const queueObj = JSON.parse(fs.readFileSync(QUEUE_PATH, 'utf8'));

  const db = new DatabaseSync(DB_PATH);
  const wRow = db.prepare('SELECT liquid_balance FROM syndicate_wallets WHERE id = 1').get();
  const ipRow = db.prepare("SELECT COALESCE(SUM(stake), 0) AS ip FROM syndicate_codehub_bullets WHERE status = 'IN_PROGRESS'").get();
  db.close();
  const balance = wRow ? Number(wRow.liquid_balance || 0) : 0;
  const inPlay = ipRow ? Number(ipRow.ip || 0) : 0;

  const evalRes = evaluateVettedQueue(queueObj, balance, new Date(), inPlay);
  let dirty = false;

  if (evalRes.hwm > Number(queueObj.risk_controls?.high_water_mark_ghs || 0)) {
    queueObj.risk_controls.high_water_mark_ghs = round2(evalRes.hwm);
    dirty = true;
  }

  console.log(`[VettedQueue | ${isLive ? 'LIVE' : 'DRY-RUN'}] Balance: GHS ${balance.toFixed(2)} | HWM: GHS ${evalRes.hwm.toFixed(2)} | Floor: GHS ${evalRes.effectiveFloor.toFixed(2)} | Queued: ${evalRes.executable.length}`);

  for (const s of evalRes.skipped) {
    console.log(`  [SKIP] ${s.id}: ${s.reason}`);
    if (s.markStatus && isLive) {
      const target = queueObj.tickets.find(x => x.id === s.id);
      if (target) {
        target.status = s.markStatus;
        target.result_note = s.reason;
        dirty = true;
      }
    }
  }

  for (const t of evalRes.executable) {
    console.log(`  [VETTED] ${t.id} | ${t.title} | Stake=GHS ${Number(t.stake_ghs).toFixed(2)} | ${t.legs.length}F`);
    if (!isLive) {
      console.log(`  [DRY-RUN] Would place ${t.id} live.`);
      continue;
    }
    try {
      const res = await placeVettedTicketLive(t);
      t.status = 'PLACED';
      t.booking_code = res.booking_code;
      t.placed_at = new Date().toISOString();
      t.live_odds = res.live_odds;
      t.potential_win = res.potential_win;
      t.result_note = `Placed ${res.booking_code} @ ${res.live_odds}x -> GHS ${res.potential_win}`;
      dirty = true;
      console.log(`  [PLACED] ${t.id} -> ${res.booking_code} (PotWin GHS ${res.potential_win})`);
    } catch (err) {
      t.status = 'ABORTED';
      t.result_note = String(err.message || err).slice(0, 240);
      dirty = true;
      console.error(`  [ABORTED] ${t.id}: ${t.result_note}`);
    }
  }

  if (dirty) {
    fs.writeFileSync(QUEUE_PATH, JSON.stringify(queueObj, null, 2) + '\n');
  }
}

if (require.main === module) {
  main().catch(err => {
    console.error('[VettedQueue FATAL]', err);
    process.exit(1);
  });
}

module.exports = { computeEffectiveFloor, evaluateVettedQueue };
