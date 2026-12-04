'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { DatabaseSync } = require('node:sqlite');
const { CONFIG, evaluatePortfolioPlan } = require('../syndicate/autonomous_orchestrator');

function makeMemDb({ balance = 162.67, vaultStatus = 'IN_PROGRESS', vaultStep = 2, vaultCode = 'C2P3EB', vaultPnl = 0, x100Count = 2, includeV2 = true, includeVariants = true } = {}) {
  const db = new DatabaseSync(':memory:');
  db.exec(`
    CREATE TABLE syndicate_wallets (id INTEGER PRIMARY KEY, liquid_balance REAL);
    CREATE TABLE syndicate_vault_ladders (
      ladder_id TEXT PRIMARY KEY, seed_stake REAL, current_equity REAL, banked_profit REAL,
      current_step INTEGER, target_multiplier REAL, active_booking_code TEXT, status TEXT, updated_at TEXT
    );
    CREATE TABLE syndicate_codehub_bullets (
      bullet_id TEXT PRIMARY KEY, booking_code TEXT, stake REAL, total_odds REAL,
      potential_payout REAL, status TEXT, realized_pnl REAL, settled_at TEXT, wave_group_id TEXT DEFAULT ''
    );
  `);
  db.prepare('INSERT INTO syndicate_wallets VALUES (1, ?)').run(balance);
  db.prepare(
    "INSERT INTO syndicate_vault_ladders VALUES ('VAULT_LADDER_V1', 3.0, 2.9, 3.0, ?, 100.0, ?, 'ACTIVE', '2026-11-25T17:38:00Z')"
  ).run(vaultStep, vaultCode);
  db.prepare(
    "INSERT INTO syndicate_codehub_bullets VALUES (?, ?, 2.90, 1.99, 5.78, ?, ?, ?, 'VAULT_LADDER_V1')"
  ).run('VAULT_B1', vaultCode, vaultStatus, vaultPnl, vaultStatus === 'IN_PROGRESS' ? null : '2026-11-26T22:00:00Z');

  if (includeV2) {
    db.prepare(
      "INSERT INTO syndicate_vault_ladders VALUES ('VAULT_LADDER_V2', 2.0, 2.0, 0.0, 1, 100.0, 'V2ACT1', 'ACTIVE', '2026-12-04T09:00:00Z')"
    ).run();
    db.prepare(
      "INSERT INTO syndicate_codehub_bullets VALUES ('VAULT_B2', 'V2ACT1', 2.00, 1.95, 3.90, 'IN_PROGRESS', 0.0, NULL, 'VAULT_LADDER_V2')"
    ).run();
  }

  if (includeVariants) {
    db.prepare(
      "INSERT INTO syndicate_codehub_bullets VALUES ('BOOST_B1', 'BST001', 2.00, 4.10, 8.20, 'IN_PROGRESS', 0.0, NULL, 'MODE_C_BOOST')"
    ).run();
    db.prepare(
      "INSERT INTO syndicate_codehub_bullets VALUES ('SURGE_B1', 'SRG001', 2.00, 8.50, 17.00, 'IN_PROGRESS', 0.0, NULL, 'MODE_C_SURGE')"
    ).run();
  }

  for (let i = 1; i <= x100Count; i++) {
    db.prepare(
      "INSERT INTO syndicate_codehub_bullets VALUES (?, ?, 3.0, 120.0, 360.0, ?, 0.0, NULL, '')"
    ).run(`X100_${i}`, `CODE${i}`, 'IN_PROGRESS');
  }
  return db;
}

test('holds everything when all slots are active', () => {
  const db = makeMemDb({ balance: 162.67, vaultStatus: 'IN_PROGRESS', x100Count: 2 });
  const plan = evaluatePortfolioPlan(db, new Date('2026-11-26T10:00:00Z'));
  assert.equal(plan.actions.length, 0);
  assert.ok(plan.holds.some(h => h.startsWith('VAULT_ACTIVE')));
  assert.ok(plan.holds.some(h => h.startsWith('X100_SLOTS_FULL')));
  db.close();
});

test('enforces bankroll foundation floor (< GHS 120)', () => {
  const db = makeMemDb({ balance: 119.5, vaultStatus: 'WON', vaultPnl: 2.88, x100Count: 0 });
  const plan = evaluatePortfolioPlan(db, new Date('2026-11-26T23:00:00Z'));
  assert.equal(plan.actions.length, 0);
  assert.ok(plan.holds[0].startsWith('BANKROLL_FLOOR'));
  db.close();
});

test('ratchets Mode C Vault on WON using pure house-money profit and replenishes open x100 slot', () => {
  const db = makeMemDb({ balance: 168.45, vaultStatus: 'WON', vaultStep: 2, vaultCode: 'C2P3EB', vaultPnl: 2.88, x100Count: 1 });
  const plan = evaluatePortfolioPlan(db, new Date('2026-11-26T23:00:00Z'));
  assert.equal(plan.actions.length, 2);
  const vaultAct = plan.actions.find(a => a.strategy === 'MODE_C_VAULT');
  const x100Act = plan.actions.find(a => a.strategy === 'MODE_A_X100');
  assert.equal(vaultAct.step, 3);
  assert.equal(vaultAct.stake, 2.88);
  assert.equal(x100Act.stake, CONFIG.X100_STAKE_GHS);
  db.close();
});

test('idempotent SQLite lock prevents duplicate auto-deployments', () => {
  const db = makeMemDb({ balance: 168.45, vaultStatus: 'WON', vaultStep: 2, vaultCode: 'C2P3EB', vaultPnl: 2.88, x100Count: 2 });
  const plan1 = evaluatePortfolioPlan(db, new Date('2026-11-26T23:00:00Z'));
  assert.equal(plan1.actions.length, 1);
  db.prepare(
    "INSERT INTO syndicate_auto_deployments VALUES (?, '2026-11-26', 'MODE_C_VAULT', 3, 2.88, 'NEW123', 'PLACED', 'ok', '2026-11-26T23:00:00Z')"
  ).run(plan1.actions[0].deployKey);
  const plan2 = evaluatePortfolioPlan(db, new Date('2026-11-26T23:15:00Z'));
  assert.equal(plan2.actions.length, 0);
  assert.ok(plan2.holds.some(h => h.startsWith('VAULT_LOCKED')));
  db.close();
});

test('SKIPPED_NO_CANDIDATE cools down for 3h then retries automatically', () => {
  const db = makeMemDb({ balance: 167.59, vaultStatus: 'IN_PROGRESS', x100Count: 0 });
  const plan0 = evaluatePortfolioPlan(db, new Date('2026-11-27T03:00:00Z'));
  assert.equal(plan0.actions.length, 1);
  db.prepare(
    "INSERT INTO syndicate_auto_deployments VALUES (?, '2026-11-27', 'MODE_A_X100', 1, 2.0, '', 'SKIPPED_NO_CANDIDATE', 'thin pool', '2026-11-27T03:00:00Z')"
  ).run(plan0.actions[0].deployKey);

  const withinCooldown = evaluatePortfolioPlan(db, new Date('2026-11-27T05:00:00Z'));
  assert.equal(withinCooldown.actions.length, 0);
  assert.ok(withinCooldown.holds.some(h => h.startsWith('X100_COOLDOWN')));

  const afterCooldown = evaluatePortfolioPlan(db, new Date('2026-11-27T06:30:00Z'));
  assert.equal(afterCooldown.actions.length, 1);
  assert.equal(afterCooldown.actions[0].strategy, 'MODE_A_X100');
  db.close();
});

test('queues MODE_C_BOOST and MODE_C_SURGE when open within daily cap', () => {
  const db = makeMemDb({ balance: 169.96, vaultStatus: 'IN_PROGRESS', x100Count: 2, includeV2: true, includeVariants: false });
  const plan = evaluatePortfolioPlan(db, new Date('2026-12-04T13:00:00Z'));
  assert.equal(plan.actions.length, 2);
  assert.deepEqual(plan.actions.map(a => a.strategy), ['MODE_C_BOOST', 'MODE_C_SURGE']);
  db.close();
});
