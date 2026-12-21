"""
Jac Syndicate - Reconcile live API audit (runtime/live_api_audit_latest.json) into SQLite.
Handles BOTH:
  - Open bets: updates settled leg statuses (WON/LOST/VOID) + live cashout offers.
  - Settled bets: marks bullet status (LOST/WON), settled_at, realized_pnl, cashout_value=0,
    and updates all settled legs (WON/LOST/VOID) in syndicate_creator_anchor_ledger so
    closed_loop_learner.py immediately ingests every busted leg.
"""
import json, os, re, sqlite3, datetime

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DB = os.path.join(BASE, "data", "syndicate_ledger.sqlite")
AUDIT = os.path.join(BASE, "runtime", "live_api_audit_latest.json")


def norm(s):
    s = s.lower()
    s = re.sub(r"\b(fc|cf|afc|sc|ac|1|istanbul|city|pr|pa|ca)\b", " ", s)
    return re.sub(r"[^a-z0-9]", "", s)


def update_legs(c, code, selections, now):
    rows = c.execute(
        "SELECT ledger_id, match_name, source_code FROM syndicate_creator_anchor_ledger WHERE booking_code=?", (code,)
    ).fetchall()
    for x in selections or []:
        st = {1: "WON", 2: "LOST", 3: "VOID"}.get(x.get("status"))
        tourn = (x.get("tournament") or x.get("tournamentName") or "").strip()
        if not st and not tourn:
            continue
        h, a = norm(x.get("home", "")), norm(x.get("away", ""))
        for lid, mn, cur_src in rows:
            parts = re.split(r"\s+vs?\s+", mn, maxsplit=1)
            if len(parts) != 2:
                continue
            ph, pa = norm(parts[0]), norm(parts[1])
            if (ph in h or h in ph) and (pa in a or a in pa):
                new_src = tourn if (tourn and (not cur_src or re.fullmatch(r"[A-Z0-9]{6}", cur_src.strip()))) else cur_src
                if st:
                    c.execute(
                        "UPDATE syndicate_creator_anchor_ledger SET status=?, source_code=?, updated_at=? WHERE ledger_id=?",
                        (st, new_src or "", now, lid),
                    )
                elif new_src != cur_src:
                    c.execute(
                        "UPDATE syndicate_creator_anchor_ledger SET source_code=?, updated_at=? WHERE ledger_id=?",
                        (new_src, now, lid),
                    )
                break


def main():
    d = json.load(open(AUDIT))
    c = sqlite3.connect(DB, timeout=15.0)
    c.execute("PRAGMA busy_timeout=15000;")
    now = datetime.datetime.utcnow().isoformat()

    # 1. Open bets (also auto-ingest any placed slip missing from SQLite)
    open_bets = (d.get("open") or {}).get("data", {}).get("cashAbleBets") or []
    for b in open_bets:
        code = b.get("shareCode")
        if not code:
            continue
        co = (b.get("cashOut") or {}).get("maxCashOutAmount")
        b_stake = float(b.get("stake") or b.get("originStake") or 0.0)
        exists = c.execute(
            "SELECT bullet_id FROM syndicate_codehub_bullets WHERE booking_code=? AND (ABS(stake - ?) < 0.05 OR ? = 0)",
            (code, b_stake, b_stake),
        ).fetchone()
        if not exists and b_stake > 0:
            sels = b.get("selections") or []
            pot = float(b.get("potentialWinnings") or b.get("maxWin") or b.get("totalPotentialWin") or 0.0)
            tot_odds = round(pot / b_stake, 2) if pot > 0 else 1.0
            bid = f"CH_TACTICAL_SYNC_{code}_{int(round(b_stake * 100))}"
            c.execute(
                """INSERT OR IGNORE INTO syndicate_codehub_bullets
                   (bullet_id, derived_from_code, stake, total_odds, potential_payout, legs_count, status,
                    booking_code, created_at, settled_at, realized_pnl, cashout_value, wave_group_id, ticket_role, pair_total_stake, wave_plan_json)
                   VALUES (?, 'LIVE_OPEN_SYNC', ?, ?, ?, ?, 'IN_PROGRESS', ?, ?, '', 0.0, ?, 'TACTICAL_VETTED', 'TACTICAL_VETTED', 0.0, '')""",
                (bid, b_stake, tot_odds, pot, len(sels), code, now, float(co or 0.0)),
            )
            for idx, x in enumerate(sels, 1):
                h, a = x.get("home") or "", x.get("away") or ""
                mn = f"{h} vs {a}".strip()
                sel_txt = f"{x.get('marketDesc','')}: {x.get('outcomeDesc','')} @{x.get('odds','')}".strip()
                est = x.get("estimateStartTime") or x.get("startTime") or x.get("matchStartTime")
                ko = datetime.datetime.utcfromtimestamp(est / 1000.0).strftime("%Y-%m-%d %H:%M") if est else ""
                st = {1: "WON", 2: "LOST", 3: "VOID"}.get(x.get("status"), "IN_PROGRESS")
                c.execute(
                    """INSERT OR IGNORE INTO syndicate_creator_anchor_ledger
                       (ledger_id, bullet_id, booking_code, creator_name, source_code, match_name, selection, kickoff_gmt, status, updated_at)
                       VALUES (?, ?, ?, 'LLM-Vetted Tactical', ?, ?, ?, ?, ?, ?)""",
                    (f"{bid}_L{idx:02d}", bid, code, x.get("tournament") or "", mn, sel_txt, ko, st, now),
                )
        if co is not None:
            if b_stake > 0:
                c.execute(
                    "UPDATE syndicate_codehub_bullets SET cashout_value=? WHERE booking_code=? AND ABS(stake - ?) < 0.05",
                    (float(co), code, b_stake),
                )
            else:
                c.execute("UPDATE syndicate_codehub_bullets SET cashout_value=? WHERE booking_code=?", (float(co), code))
        update_legs(c, code, b.get("selections"), now)

    # 2. Settled bets (disambiguate Twin orders like FK88QC by booking_code + stake)
    settled_bets = (d.get("settled") or {}).get("data", {}).get("entityList") or []
    for s in settled_bets:
        code = s.get("shareCode")
        if not code:
            continue
        s_stake = float(s.get("totalStake") or s.get("stake") or s.get("originStake") or 0.0)
        row = None
        if s_stake > 0:
            row = c.execute(
                "SELECT bullet_id, stake, status FROM syndicate_codehub_bullets WHERE booking_code=? AND ABS(stake - ?) < 0.05",
                (code, s_stake),
            ).fetchone()
        if not row:
            row = c.execute(
                "SELECT bullet_id, stake, status FROM syndicate_codehub_bullets WHERE booking_code=?",
                (code,),
            ).fetchone()
        if not row:
            continue
        bid, stake, cur_status = row
        ws = s.get("winningStatus")
        # SportyBet winningStatus: 20 = WON, 30 = LOST, 40 = VOID/CASHED (or orderStatus/isCashOut)
        is_cashed = bool(s.get("isCashOut") or s.get("cashOutAmount") or ws == 40)
        new_status = "CASHED_OUT" if is_cashed else {20: "WON", 30: "LOST", 40: "CASHED_OUT"}.get(ws)
        if new_status and cur_status == "IN_PROGRESS":
            win_amt = float(s.get("cashOutAmount") or s.get("totalWinnings") or s.get("actualReturn") or 0.0)
            pnl = round(win_amt - float(stake or 0.0), 2)
            c.execute(
                "UPDATE syndicate_codehub_bullets SET status=?, settled_at=?, realized_pnl=?, cashout_value=0.0 WHERE bullet_id=?",
                (new_status, now, pnl, bid),
            )
            print(f"[SETTLED] {code} ({bid}, stake={stake:.2f}) -> {new_status} | Win: {win_amt:.2f} | PnL: {pnl:+.2f} GHS")
        update_legs(c, code, s.get("selections"), now)

    c.commit()
    print("\n--- Active / Recently Updated Tickets ---")
    for r in c.execute(
        "SELECT b.bullet_id, b.booking_code, b.stake, b.status, b.cashout_value, b.realized_pnl, "
        "SUM(CASE WHEN l.status='WON' THEN 1 ELSE 0 END) as w, "
        "SUM(CASE WHEN l.status='LOST' THEN 1 ELSE 0 END) as l, "
        "SUM(CASE WHEN l.status='IN_PROGRESS' THEN 1 ELSE 0 END) as p "
        "FROM syndicate_codehub_bullets b "
        "LEFT JOIN syndicate_creator_anchor_ledger l ON b.booking_code = l.booking_code "
        "WHERE b.booking_code IN ('FK88QC','ELVXWA','F9QK8B','9121S3','C36TTY','C3GCWW') "
        "GROUP BY b.bullet_id "
        "ORDER BY b.bullet_id"
    ):
        print(r)


if __name__ == "__main__":
    main()
