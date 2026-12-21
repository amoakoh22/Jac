/**
 * Jac Syndicate - Explicit User-Authorized One-Shot Cashout Executor
 *
 * Strictly executes cashout ONLY on booking codes explicitly passed via
 * FORCE_CASHOUT_CODES (e.g. FORCE_CASHOUT_CODES=960QWE).
 * Never runs automatically during scheduled 24/7 cron cycles.
 *
 * Verifies every target order against SportyBet's live v2 openbets API
 * before and after clicking Cashout + Confirm on /gh/m/my_accounts/open_bets.
 */
'use strict';

const S = require('./sportybet_session');

const API_HEADERS = {
  clientid: 'wap',
  operid: '3',
  platform: 'wap',
  'accept-language': 'en',
};

async function fetchOpenBets(context) {
  const url = `https://www.sportybet.com/api/gh/realSportsGame/openbets?version=v2&pageSize=20&_t=${Date.now()}`;
  const res = await context.request.get(url, { headers: API_HEADERS });
  const j = await res.json();
  if (!j || j.bizCode !== 10000) {
    throw new Error(`openbets API failed: bizCode=${j?.bizCode} msg=${j?.message || ''}`);
  }
  return Array.isArray(j.data?.cashAbleBets) ? j.data.cashAbleBets : [];
}

async function clickCashoutForOrder(page, order) {
  const shareCode = String(order.shareCode || '').toUpperCase();
  const stakeStr = Number(order.stake || order.originStake || 0).toFixed(2);
  const coAmt = Number(order.cashOut?.maxCashOutAmount || 0);
  const coStr = coAmt > 0 ? coAmt.toFixed(2) : '';
  const sampleHome = String(order.selections?.[0]?.home || '').trim();
  const sampleAway = String(order.selections?.[0]?.away || '').trim();

  await page.goto('https://www.sportybet.com/gh/m/my_accounts/open_bets', {
    waitUntil: 'domcontentloaded',
    timeout: 35000,
  });
  await page.waitForTimeout(4000);

  // Scroll down slightly to ensure all cards render
  for (let i = 0; i < 3; i++) {
    await page.evaluate(() => window.scrollBy(0, 400));
    await page.waitForTimeout(300);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(500);

  // Inspect clickable cashout buttons and pick the one matching this exact order
  const step1 = await page.evaluate(({ shareCode, stakeStr, coStr, sampleHome, sampleAway }) => {
    const allEls = Array.from(document.querySelectorAll('button, div, span, a'));
    const cashoutBtns = allEls.filter(el => {
      if (!el.offsetParent) return false;
      const txt = (el.innerText || '').replace(/\s+/g, ' ').trim();
      if (!txt || txt.length > 60) return false;
      if (!/cashout/i.test(txt)) return false;
      // Exclude parent wrappers that contain a smaller Cashout button child
      const hasInner = Array.from(el.querySelectorAll('button, div, span, a')).some(
        child => child !== el && child.offsetParent && /cashout/i.test((child.innerText || '').trim())
      );
      return !hasInner;
    });

    const summaries = cashoutBtns.map((btn, idx) => {
      let card = btn.parentElement;
      for (let d = 0; d < 8 && card; d++) {
        const ct = (card.innerText || '').replace(/\s+/g, ' ').trim();
        if (ct.includes('Stake') || ct.includes('Potential') || ct.includes(stakeStr) || (shareCode && ct.includes(shareCode))) {
          break;
        }
        card = card.parentElement;
      }
      const cardText = card ? (card.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 600) : '';
      const btnText = (btn.innerText || '').replace(/\s+/g, ' ').trim();
      let score = 0;
      if (coStr && (btnText.includes(coStr) || cardText.includes(coStr))) score += 5;
      if (stakeStr && cardText.includes(stakeStr)) score += 3;
      if (shareCode && cardText.includes(shareCode)) score += 4;
      if (sampleHome && sampleHome.length >= 4 && cardText.includes(sampleHome)) score += 2;
      if (sampleAway && sampleAway.length >= 4 && cardText.includes(sampleAway)) score += 2;
      return { idx, btnText, score, cardSnippet: cardText.slice(0, 220) };
    });

    summaries.sort((a, b) => b.score - a.score);
    const best = summaries[0];
    if (!best || best.score < 3) {
      return { clicked: false, summaries, bodyHead: (document.body?.innerText || '').slice(0, 500) };
    }
    const targetBtn = cashoutBtns[best.idx];
    targetBtn.scrollIntoView({ block: 'center' });
    targetBtn.click();
    return { clicked: true, chosen: best, totalBtns: cashoutBtns.length };
  }, { shareCode, stakeStr, coStr, sampleHome, sampleAway });

  console.log(`[ForceCashout | ${shareCode} | stake=${stakeStr}] Step 1 (Cashout button):`, JSON.stringify(step1));
  if (!step1.clicked) return false;

  await page.waitForTimeout(2000);

  // Step 2: Click SportyBet's Cashout confirmation button (Confirm Cashout / Confirm / Cashout GHS X.XX)
  const step2 = await page.evaluate(({ coStr }) => {
    const visible = Array.from(document.querySelectorAll('button, .es-dialog-btn, .m-btn, [class*="confirm"], [class*="cashout"], div, span'))
      .filter(el => {
        if (!el.offsetParent) return false;
        const t = (el.innerText || '').replace(/\s+/g, ' ').trim();
        if (!t || t.length > 55) return false;
        const hasInner = Array.from(el.querySelectorAll('button, div, span')).some(
          c => c !== el && c.offsetParent && /^(confirm|confirm cashout|cashout\s+ghs|yes|ok)/i.test((c.innerText || '').trim())
        );
        if (hasInner) return false;
        return /^(confirm(\s+cashout)?|cashout\s+(ghs\s*)?[0-9.,]+|yes|ok)$/i.test(t) ||
          (coStr && /confirm/i.test(t) && t.includes(coStr));
      })
      .map(el => ({ el, text: (el.innerText || '').replace(/\s+/g, ' ').trim(), rect: el.getBoundingClientRect() }))
      .filter(x => x.rect.width > 40 && x.rect.height > 20);

    // Prefer explicit "Confirm Cashout" / "Confirm", otherwise bottom-most matching modal button
    const explicitConfirm = visible.filter(x => /confirm/i.test(x.text));
    const chosen = explicitConfirm.length > 0
      ? explicitConfirm[explicitConfirm.length - 1]
      : visible[visible.length - 1];

    if (!chosen) {
      return { confirmed: false, visibleBtns: visible.map(v => v.text), bodyTail: (document.body?.innerText || '').slice(-400) };
    }
    chosen.el.scrollIntoView({ block: 'center' });
    chosen.el.click();
    return { confirmed: true, clickedText: chosen.text, candidateTexts: visible.map(v => v.text) };
  }, { coStr });

  console.log(`[ForceCashout | ${shareCode} | stake=${stakeStr}] Step 2 (Confirm modal):`, JSON.stringify(step2));
  await page.waitForTimeout(3500);

  // Some SportyBet builds show an extra "Confirm" dialog after the inline cashout drawer
  const step3 = await page.evaluate(() => {
    const dialogs = Array.from(document.querySelectorAll('.es-dialog button, .es-dialog .es-dialog-btn, [class*="dialog"] button, [class*="modal"] button'))
      .filter(el => el.offsetParent && /^(confirm|ok|yes|confirm cashout)$/i.test((el.innerText || '').trim()));
    if (dialogs.length > 0) {
      const btn = dialogs[dialogs.length - 1];
      btn.click();
      return { extraConfirmClicked: true, text: (btn.innerText || '').trim() };
    }
    return { extraConfirmClicked: false };
  });
  if (step3.extraConfirmClicked) {
    console.log(`[ForceCashout | ${shareCode} | stake=${stakeStr}] Step 3 (Extra dialog):`, JSON.stringify(step3));
    await page.waitForTimeout(3000);
  }

  return step2.confirmed;
}

async function run() {
  const rawCodes = String(process.env.FORCE_CASHOUT_CODES || '').trim();
  if (!rawCodes) {
    console.log('[ForceCashout] No FORCE_CASHOUT_CODES provided — skipping.');
    return;
  }
  const targetCodes = new Set(
    rawCodes.split(',').map(s => s.trim().toUpperCase()).filter(Boolean)
  );
  console.log(`[ForceCashout] User-authorized cashout targets: ${[...targetCodes].join(', ')}`);

  const { browser, context, page } = await S.launchBrowser();
  try {
    await page.goto('https://www.sportybet.com/gh/m/', { waitUntil: 'domcontentloaded', timeout: 35000 });
    await page.waitForTimeout(2500);
    const beforeSess = await S.readSession(page);
    if (!beforeSess.isLogged) {
      throw new Error('SportyBet session not logged in — cannot execute cashout.');
    }
    console.log(`[ForceCashout] Starting Balance: GHS ${Number(beforeSess.balance || 0).toFixed(2)}`);

    const initialOrders = await fetchOpenBets(context);
    const matchingInitial = initialOrders.filter(o => targetCodes.has(String(o.shareCode || '').toUpperCase()));
    console.log(`[ForceCashout] Found ${matchingInitial.length} open order(s) matching target code(s).`);

    for (let attempt = 0; attempt < matchingInitial.length + 2; attempt++) {
      const openNow = await fetchOpenBets(context);
      const remaining = openNow.filter(o => targetCodes.has(String(o.shareCode || '').toUpperCase()));
      if (remaining.length === 0) {
        console.log('[ForceCashout] All target orders cleared from openbets!');
        break;
      }
      const nextOrder = remaining[0];
      const coAmt = Number(nextOrder.cashOut?.maxCashOutAmount || 0);
      console.log(`[ForceCashout] Executing cashout on ${nextOrder.shareCode} (id=${nextOrder.id}, stake=GHS ${nextOrder.stake}, offer=GHS ${coAmt.toFixed(2)})...`);
      await clickCashoutForOrder(page, nextOrder);
    }

    const finalOrders = await fetchOpenBets(context);
    const stillOpen = finalOrders.filter(o => targetCodes.has(String(o.shareCode || '').toUpperCase()));
    await page.goto('https://www.sportybet.com/gh/m/', { waitUntil: 'domcontentloaded', timeout: 35000 });
    await page.waitForTimeout(2500);
    const afterSess = await S.readSession(page);
    console.log(`[ForceCashout] Ending Balance: GHS ${Number(afterSess.balance || 0).toFixed(2)} | Remaining target open orders: ${stillOpen.length}`);
    await S.persistState(context);

    if (stillOpen.length > 0) {
      throw new Error(`Cashout incomplete: ${stillOpen.length} target order(s) still open`);
    }
  } finally {
    await browser.close();
  }
}

if (require.main === module) {
  run().catch(err => {
    console.error('[ForceCashout] ERROR:', err.message);
    process.exit(1);
  });
}
