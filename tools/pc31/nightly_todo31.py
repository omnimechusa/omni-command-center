#!/usr/bin/env python3
r"""OmniAgent nightly To Do rollover (Tom 11/24/26: "if this can be automated with a script on my
computer, do that instead to save usage"). Runs from Task Scheduler on DESKTOP-8GPDPU7 at 2:05 AM.
No Claude. Uses assistant_tools.py (same folder) for the math:
  - rolls every open in-scope task due before today to the next business day (not a push)
  - dates undated tasks on Tom Current To Do
  - counts Tom's pushes, lists 2+ push move candidates for the morning brief
  - writes ..\todo-donecheck-queue.json: all open done-check tasks regardless of due date,
    with any proof this script could find in Outlook attached to each entry
Writes action files into ..\todo-actions\ (the flow "Assistant - To Do actions" applies them),
saves ..\todo-history.json, appends to ..\assistant-log.md, writes ..\nightly-todo-status.json.

DONE-CHECK HANDOFF (Tom 12/3/26 "tasks arent being checked off, its just moving everything to the
next day"). This script rolls overdue tasks to TODAY at 2:05 AM. The 2:17 AM cloud run used to look
for tasks "due before today" to done-check - by then there were none, so the done-check ran on an
empty list every night and nothing was ever checked off (173 rollovers, 0 check-offs by 12/2).
Scope fix (December 9): check every open Tom Current To Do task, plus Claude-added open
Personal and Projects To Work On tasks. Rollover has a separate overdue-only list.
todo-history.json stores lastCheckedAt, lastResult, lastCheckedTitle and lastCheckedDue.
Only unchanged NONE results up to 72 hours old skip evidence searches; HARD/SOFT recheck.

DONE-CHECK (December 8, 2026): search all tcm mailbox folders via common/mailgraph.py,
since each task's full createdDateTime, including incoming mail and attachment filenames.
HARD proof queues completion and removes its staged date update. SOFT evidence goes to
..\maybe-done.md; NONE rolls normally. Compound tasks can never auto-complete.
BuildOps catalogs are pulled once via common/bo.py and matched in memory; totalCost,
status and audit fields are proof, not the API's empty lines arrays. Remote business data
is read-only (only existing authentication exchanges use POST). A dry run writes a private review report:
  python nightly_todo.py --dry-run --baseline-queue <last-queue.json> --report-dir <private-dir>
Without --baseline-queue, --dry-run uses the full current scope and the history guard.
The scheduled run writes hardProof / softProof / autoCompleted / maybeDone / rolled and
checkBroken in nightly-todo-status.json. No change to assistant_tools.py date/push math,
nbd(), holiday dates, or the To Do action JSON schema.
"""
# OMNI-SYNCED-IO-BOOTSTRAP-v1: scoped filesystem policy; args/exit remain native.
if __name__ == "__main__":
    import runpy as _omni_guard_runpy28
    _omni_guard_runpy28.run_path("C:/OmniAgent/common/synced_io_bootstrap.py")["guard_entrypoint"](__file__)
import datetime as dt, json, os, re, shutil, sys, tempfile, traceback
from pathlib import Path

sys.path.insert(0,'C:/OmniAgent/common')
from rollover_publish31 import publish_rollover

TOOLS = os.path.dirname(os.path.abspath(__file__))
A = os.path.dirname(TOOLS)
sys.path.insert(0, TOOLS)
import assistant_tools as at  # noqa: E402

# Existing bid reminder recognition and first-move dates are retained. The new
# HARD-only completion rule also gates a reminder's former automatic expiration.
REMINDER = re.compile(r"^\s*BID\s+(3\s+WORKING\s+DAYS|1\s+WEEK)\s+OUT", re.I)
QUEUE = "todo-donecheck-queue.json"
RECHECK_DAYS = 3

# Bid ladder (Tom 12/3/26). Steps 1-4 are the Bid Board's own to-dos; step 5 had no owner, which
# is the gap this fills. Steps 6 (follow up) and 7 (win/lose) belong to the Follow-ups board
# (ORG-026: 3/7/14-day drafts on the 12:50 PM builder, with Won/Lost buttons), so NO to-do is
# created for them - a second reminder for work another system already tracks is worse than none.
BID_DUE = re.compile(r"^\s*BID\s+DUE\s*-\s*[\d\-]+\s*(.+)$", re.I)


def next_step(title):
    """The follow-on to-do when finishing this one opens the next step. None = nothing follows."""
    m = BID_DUE.match(title)
    if m:
        return f"CLOSE OUT - {m.group(1).strip()} (bid sent; omni-bid-closeout)"
    return None

# No-work days on top of weekends (Omni closed). Add next year's when they post.
HOLIDAYS = {"2026-11-26", "2026-11-27", "2026-12-25", "2027-01-01", "2027-05-31", "2027-07-05",
            "2027-09-06", "2027-11-25", "2027-11-26", "2027-12-24", "2027-12-31"}


def nbd(d):
    d += dt.timedelta(days=1)
    while d.weekday() >= 5 or str(d) in HOLIDAYS:
        d += dt.timedelta(days=1)
    return d


at.nbd = nbd
TODAY = sys.argv[sys.argv.index("--today") + 1] if "--today" in sys.argv else None  # testing only

# ---------------------------------------------------------------- read-only evidence pass
import todo_donecheck as dc


def in_done_scope(li, task, hist):
    if task.get('status') == 'completed':
        return False
    if li['displayName'] == at.MAIN:
        return True
    if li['displayName'] not in at.SCOPE:
        return False
    h = hist.get('tasks', {}).get(task['id'], {})
    return (any(a.get('taskId') == task['id'] and a.get('by') == 'claude'
                for a in hist.get('claudeAdds', []))
            or any(re.search(r'\b(?:added|created) by claude\b', x.get('why', ''), re.I)
                   for x in h.get('history', [])))


def check_queue(snapshot, hist):
    return [{'taskId': t['id'], 'listId': e['list']['id'],
             'list': e['list']['displayName'], 'title': t['title'], 'due': at.due_of(t),
             'currentDue': (t.get('dueDateTime') or {}).get('dateTime'),
             'created': t.get('createdDateTime'),
             'rolls': sum(x.get('by') == 'claude' for x in hist.get('tasks', {}).get(t['id'], {}).get('history', []))}
            for e in snapshot['lists'] for t in e.get('tasks') or []
            if in_done_scope(e['list'], t, hist)]


def select_checks(queue, hist, now):
    evaluate, skipped = [], []
    for row in queue:
        h = hist.get('tasks', {}).get(row['taskId'], {})
        try:
            last = dt.datetime.fromisoformat(h['lastCheckedAt'])
            if last.tzinfo is None:
                last = last.astimezone()
            hours = (now.astimezone(dt.timezone.utc) - last).total_seconds() / 3600
        except (KeyError, ValueError, TypeError):
            hours = None
        if (hours is None or hours < 0 or hours > 72 or h.get('lastResult') != 'NONE'
                or h.get('lastCheckedTitle') != row['title']
                or h.get('lastCheckedDue') != row['currentDue']):
            evaluate.append(row)
        else:
            skipped.append({**row, 'reason': f'skipped (checked {hours:.1f}h ago)'})
    return evaluate, skipped


def check_faults(queue_count, open_count, checked, auto_completed, maybe_done):
    faults = []
    if queue_count == 0 and open_count:
        faults.append('zero_queue_with_open_in_scope_tasks')
    if checked >= 20 and auto_completed == 0 and maybe_done == 0:
        faults.append('20_plus_checked_without_completion_or_maybe_done')
    if checked == 0:
        faults.append('no_tasks_checked')
    if checked and maybe_done * 2 > checked:
        faults.append('soft_over_50_percent_of_checked')
    return faults


def outlook_evidence(rows, me="tcm@omnimechusa.com"):
    results, diagnostics = dc.search(rows, A)
    return {tid: value["evidence"] for tid, value in results.items()}, "Graph all folders"


# ---------------------------------------------------------------- queue file


def log(lines):
    with open(os.path.join(A, "assistant-log.md"), "a", encoding="utf-8") as f:
        for ln in lines:
            f.write(ln.rstrip("\n") + "\n")


def write_queue(rows, today, rolled_to, evidence, ol_status, autos=(), results=None, hist=None, now=None):
    """Hand the full open scope, excluding staged completions, to the cloud reader.

    rows: [{taskId, listId, list, title, due, created, rolls}] captured BEFORE the roll.
    History is authoritative for the check timestamp and result; legacy fields stay readable.
    """
    p = os.path.join(A, QUEUE)
    prev = {}
    if os.path.exists(p):
        try:
            prev = {t["taskId"]: t for t in json.load(open(p, encoding="utf-8")).get("tasks", [])}
        except Exception:
            prev = {}
    out = []
    for r in rows:
        o = prev.get(r["taskId"], {})
        out.append({"taskId": r["taskId"], "listId": r["listId"], "list": r["list"],
                    "title": r["title"],
                    "originalDue": o.get("originalDue") or r["due"],
                    "dueBeforeRoll": r["due"], "rolledTo": rolled_to,
                    "created": r.get("created"), "rolls": r.get("rolls", 0),
                    "checks": o.get("checks", 0) + int(r["taskId"] in (results or {})),
                    "lastChecked": (hist or {}).get('tasks', {}).get(r["taskId"], {}).get('lastCheckedAt', o.get("lastChecked")),
                    "lastResult": (hist or {}).get('tasks', {}).get(r["taskId"], {}).get('lastResult'),
                    "note": o.get("note", ""),
                    "pcOutlook": ol_status,
                    "pcEvidence": evidence.get(r["taskId"], []),
                    "pcClassification": (results or {}).get(r["taskId"], {}).get("classification", "NONE"),
                    "pcNote": (results or {}).get(r["taskId"], {}).get("note", "")})
    # oldest-checked first, and anything the PC found proof for first of all
    out.sort(key=lambda t: (not t["pcEvidence"], t["lastChecked"] or "", t["originalDue"] or ""))
    due_now, _ = select_checks(rows, hist or {}, now or dt.datetime.now())
    # Tom 12/3/26: "i dont want to loose long range things off the list entirely if there is
    # something i need to pick up next". A task this script closed is gone from `tasks`, so the
    # 2:17 run would never see it and could never add its next step. Hand those over too: it
    # decides whether anything follows (this script only knows the bid ladder).
    closed = [{"taskId": r["taskId"], "listId": r["listId"], "list": r["list"],
               "title": r["title"], "nextStepAdded": next_step(r["title"]),
               "proof": f"{e['kind']} {e['when']} {e['subject'][:70]}"} for r, e in autos]
    json.dump({"writtenAt": dt.datetime.now().isoformat(timespec="seconds"), "forDate": today,
               "rolledTo": rolled_to, "recheckDays": RECHECK_DAYS, "outlook": ol_status,
               "withEvidence": sum(1 for t in out if t["pcEvidence"]),
               "dueForCheck": len(due_now), "autoClosed": closed, "tasks": out},
              open(p, "w", encoding="utf-8"), indent=1)
    return len(out), len(due_now), sum(1 for t in out if t["pcEvidence"])


def main(dry_run=False, baseline_queue=None, report_dir=None):
    if baseline_queue and not dry_run:
        raise ValueError('--baseline-queue is dry-run only')
    now = dt.datetime.now()
    stamp = now.strftime("%Y-%m-%d %H:%M")
    status = {"ranAt": now.isoformat(timespec="seconds"), "ok": False,
              "hardProof": 0, "softProof": 0, "autoCompleted": 0, "maybeDone": 0, "rolled": [],
              "checkBroken": True, "checkFaults": ["check_not_run"],
              "doneCheckQueue": 0, "doneCheckChecked": 0, "doneCheckSkipped": 0}
    snap = os.path.join(A, "todo-snapshot.json")
    s = json.load(open(snap, encoding="utf-8"))
    # R22: file-only board projection; no task action or schedule change.
    if not dry_run:
        from todo_mirror22 import publish as publish_todo_mirror22
        try:
            publish_todo_mirror22(Path(A).parent)
        except Exception as mirror_error22:
            log([f"- {stamp} | To Do mirror: {type(mirror_error22).__name__}; last good mirror retained"])
    as_of = dt.datetime.fromisoformat(s["asOf"][:19]).replace(tzinfo=dt.timezone.utc)
    age_h = (dt.datetime.now(dt.timezone.utc) - as_of).total_seconds() / 3600
    status["snapshotAgeHours"] = round(age_h, 2)
    if age_h > 2 and not dry_run:
        log([f"- {stamp} (PC nightly rollover) | SKIPPED: todo-snapshot.json is {age_h:.1f} h old (flow 'Assistant - To Do snapshot' not writing)"])
        status["skipped"] = "stale snapshot"
        return status
    out = tempfile.mkdtemp(prefix="omni-todo-")
    try:
        today = TODAY or str(dt.date.today())
        hp = os.path.join(A, "todo-history.json")
        hist = json.load(open(hp, encoding="utf-8")) if os.path.exists(hp) else {"tasks": {}}
        th = hist.setdefault("tasks", {})
        os.makedirs(os.path.join(out, "actions"), exist_ok=True)
        rem, rlog, rollover_queue = [], [], []
        open_count = sum(in_done_scope(e['list'], t, hist)
                         for e in s['lists'] for t in e.get('tasks') or [])
        queue = check_queue(s, hist)
        snapshot_tasks = {(e['list']['id'], t['id']): (e['list'], t) for e in s['lists'] for t in e.get('tasks') or []}
        for e in s["lists"]:
            L = e["list"]
            if L["displayName"] not in at.SCOPE:
                continue
            keep = []
            for t in e.get("tasks") or []:
                due = at.due_of(t)
                overdue = t.get("status") != "completed" and due and due < today
                if overdue:  # full timestamp is retained for the complete request
                    h = th.get(t["id"]) or {}
                    rollover_queue.append({"taskId": t["id"], "listId": L["id"], "list": L["displayName"],
                                  "title": t["title"], "due": due,
                                  "currentDue": (t.get('dueDateTime') or {}).get('dateTime'),
                                  "created": t.get("createdDateTime"),
                                  "rolls": sum(1 for x in h.get("history", []) if x.get("by") == "claude")})
                if overdue and REMINDER.match(t["title"]):
                    h = th.setdefault(t["id"], {"taskId": t["id"], "title": t["title"], "list": L["displayName"],
                                                "pushes": 0, "lastDue": due, "history": []})
                    if h.get("reminderMoved"):
                        # Completion now requires HARD proof, including old reminder requests.
                        new = str(nbd(dt.date.fromisoformat(today) - dt.timedelta(days=1)))
                        a = {"action": "update", "listId": L["id"], "taskId": t["id"], "due": new + "T17:00:00"}
                        h.update(lastDue=new, claudeSet=new)
                        h["history"].append({"date": today, "from": due, "to": new, "by": "claude", "why": "bid reminder: awaiting hard completion proof"})
                        rlog.append(f"- {stamp} | update | {L['displayName']} | {t['title'][:70]} | {due} -> {new} | hard proof required (PC nightly rollover)")
                    else:
                        new = str(nbd(dt.date.fromisoformat(today) - dt.timedelta(days=1)))
                        a = {"action": "update", "listId": L["id"], "taskId": t["id"], "due": new + "T17:00:00"}
                        h.update(reminderMoved=True, lastDue=new, claudeSet=new)
                        h["history"].append({"date": today, "from": due, "to": new, "by": "claude", "why": "bid reminder: one move"})
                        rlog.append(f"- {stamp} | update | {L['displayName']} | {t['title'][:70]} | {due} -> {new} | bid reminder, its one move (PC nightly rollover)")
                    rem.append(a)
                    continue
                # Undated secondary-list tasks have no rollover work; the independent
                # done-check queue above still includes Claude-added ones.
                if due or L['displayName'] == at.MAIN or t.get('status') == 'completed':
                    keep.append(t)
            e["tasks"] = keep
        fs, fh = os.path.join(out, "snap.json"), os.path.join(out, "hist.json")
        json.dump(s, open(fs, "w")); json.dump(hist, open(fh, "w"))
        at.cmd_todo(fs, fh, out, TODAY, True)
        for i, a in enumerate(rem, 1):
            json.dump(a, open(os.path.join(out, "actions", f"zz-rem-{i:03d}.json"), "w"))
        dest = os.path.join(A, "todo-actions")
        summ = json.load(open(os.path.join(out, "summary.json")))
        lines = [f"{ln} (PC nightly rollover)" for ln in open(os.path.join(out, "log.md")).read().splitlines() if ln]
        mc = summ.get("move_candidates") or []
        # A failed evidence/log/queue write must leave only the original roll plan.
        rollover_actions = os.path.join(out, 'rollover-actions')
        shutil.copytree(os.path.join(out, 'actions'), rollover_actions)
        rollover_history = Path(out, 'todo-history.json').read_bytes()
        rollover_lines, rollover_rlog = list(lines), list(rlog)
        status.update(doneCheckQueue=len(queue), doneCheckDue=0, doneCheckEvidence=0,
                      doneCheckChecked=0, doneCheckSkipped=0, openInScope=open_count)
        try:  # search finishes BEFORE any request becomes visible to the flow
            rolled_to = str(nbd(dt.date.fromisoformat(today) - dt.timedelta(days=1)))
            status['rolled'] = [{"taskId": r['taskId'], "listId": r['listId'], "title": r['title'],
                                 "oldDue": r['due'], "newDue": rolled_to} for r in rollover_queue]
            evaluate, skipped = select_checks(queue, hist, now)
            if baseline_queue:
                if not dry_run:
                    raise ValueError('--baseline-queue is dry-run only')
                evaluate = []
                for previous in json.load(open(baseline_queue, encoding='utf-8-sig'))['tasks']:
                    pair = snapshot_tasks.get((previous['listId'], previous['taskId']))
                    r = {**previous, 'due': previous.get('dueBeforeRoll') or previous.get('originalDue')}
                    if pair:
                        li, task = pair
                        r.update(title=task['title'], created=task.get('createdDateTime'),
                                 currentDue=(task.get('dueDateTime') or {}).get('dateTime'),
                                 snapshotStatus=task.get('status'), listId=li['id'])
                        r['actionEligible'] = task.get('status') != 'completed' and bool(at.due_of(task)) and at.due_of(task) <= today
                    else:
                        r.update(actionEligible=False, snapshotStatus='absent from snapshot')
                    evaluate.append(r)
                skipped = []
            status.update(doneCheckChecked=0, doneCheckSkipped=len(skipped),
                          doneCheckDue=len(evaluate), skippedTasks=skipped)
            results, diagnostics = dc.search(evaluate, A) if evaluate else ({}, [])
            status['doneCheckChecked'] = len(evaluate)
            ev = {tid: value['evidence'] for tid, value in results.items()}
            ol = 'Graph all folders (GET only)'
            split = dc.outcomes(evaluate, results)
            softs = [r for r in evaluate if results[r['taskId']]['classification'] == 'SOFT']
            maybe_text, maybe_brief = dc.maybe_done(evaluate, results, now.astimezone(dt.timezone.utc))
            eligible = [r for r in evaluate if r.get('actionEligible', True)]
            autos = dc.apply_plan(os.path.join(out, 'actions'), eligible, results, now.strftime('%Y%m%d-%H%M%S'))
            alog, nxt_due = [], str(nbd(dt.date.fromisoformat(today)))
            for i, (r, e) in enumerate(autos, 1):
                line = (f"- {stamp} (PC auto done-check) | COMPLETE | {r['title'][:90]} | "
                        f"HARD proof: {dc.evidence_line(e)}")
                nxt = next_step(r["title"])
                if nxt:  # closing this one opens the next step: queue it so nothing falls through
                    json.dump({"action": "add", "listId": r["listId"], "title": nxt,
                               "due": nxt_due + "T17:00:00"},
                              open(os.path.join(out, 'actions', f"{now:%Y%m%d-%H%M%S}-pczn{i}.json"), "w"))
                    line += f" | next step added: \"{nxt[:70]}\" due {nxt_due}"
                alog.append(line)
            done_ids = {r["taskId"] for r, _ in autos}
            # Revert only the staged rollover's history/log entries for completed tasks.
            staged_history_path = os.path.join(out, 'todo-history.json')
            staged_hist = json.load(open(staged_history_path))
            original_hist = json.load(open(hp, encoding='utf-8')) if os.path.exists(hp) else {'tasks': {}}
            for tid in done_ids:
                if tid in original_hist.get('tasks', {}):
                    staged_hist['tasks'][tid] = original_hist['tasks'][tid]
                else:
                    staged_hist['tasks'].pop(tid, None)
            for r in evaluate:
                h = staged_hist['tasks'].setdefault(r['taskId'], {
                    'taskId': r['taskId'], 'title': r['title'], 'list': r['list'],
                    'pushes': 0, 'lastDue': r['due'], 'history': []})
                h.update(lastCheckedAt=now.astimezone(dt.timezone.utc).isoformat(timespec='seconds'),
                         lastResult=results[r['taskId']]['classification'],
                         lastCheckedTitle=r['title'], lastCheckedDue=r['currentDue'])
            json.dump(staged_hist, open(staged_history_path, 'w'), indent=1)
            completed_titles = [r['title'][:70] for r, _ in autos]
            lines = [ln for ln in lines if not any(f'| {title} |' in ln for title in completed_titles)]
            rlog = [ln for ln in rlog if not any(f'| {title} |' in ln for title in completed_titles)]
            handoff_queue = [r for r in queue if r["taskId"] not in done_ids]
            faults = check_faults(len(queue), open_count, len(evaluate), len(autos), len(softs))
            status.update(hardProof=split['HARD'], softProof=split['SOFT'], maybeDone=len(softs),
                          autoCompleted=len(autos), split=split, diagnostics=diagnostics,
                          buildOps=next((d for d in diagnostics if d.get('source') == 'BuildOps'), None),
                          checkBroken=bool(faults), checkFaults=faults)
            check_line = (f"- {stamp} (PC nightly rollover) | done-check queue={len(queue)} "
                          f"checked={len(evaluate)} skipped={len(skipped)} "
                          f"HARD={split['HARD']} SOFT={split['SOFT']} NONE={split['NONE']} "
                          f"autoCompleted={len(autos)} maybeDone={len(softs)} "
                          f"checkBroken={bool(faults)} faults={','.join(faults) or 'none'}")
            lines.append(check_line)
            lines.extend(f"- {stamp} | {r['title']} | {r['reason']}" for r in skipped)
            status['doneCheckLog'] = check_line
            if dry_run:
                report = Path(report_dir) if report_dir else Path(tempfile.mkdtemp(prefix='omni-todo-proof-'))
                report.mkdir(parents=True, exist_ok=True)
                details = [{**r, **results[r['taskId']]} for r in evaluate]
                # Body text is not needed in the report; retain named proof, IDs and filenames.
                for detail in details:
                    for e in detail['evidence']:
                        e.pop('body', None)
                        e.pop('actionBody', None)
                        e.pop('lines', None)
                status.update(ok=True, dryRun=True, evaluated=len(evaluate), reportDir=str(report),
                              actionsPublished=0, wouldComplete=len(autos), autoCompleted=0,
                              maybeDoneBrief=maybe_brief)
                (report / 'maybe-done.md').write_text(maybe_text, encoding='utf-8')
                (report / 'split.json').write_text(json.dumps({'status': status, 'tasks': details}, indent=2), encoding='utf-8')
                table = ['# To Do done-check dry run', '', f"Snapshot: {s['asOf']}. No action files published.", '',
                         check_line, '',
                         f"HARD {split['HARD']} / SOFT {split['SOFT']} / NONE {split['NONE']} ({len(evaluate)} tasks).", '',
                         '| Task | Classification | Current state | Proof / reason |', '|---|---|---|---|']
                for detail in details:
                    proof = dc.evidence_line(detail['evidence'][0]) if detail['evidence'] else 'no hit'
                    state = detail.get('snapshotStatus', 'open')
                    if not detail.get('actionEligible', True):
                        state += '; no action eligible'
                    values = [detail['title'], detail['classification'], state, detail['note'] + ' ' + proof]
                    table.append('| ' + ' | '.join(' '.join(v.split()).replace('|', '/') for v in values) + ' |')
                (report / 'DRY-RUN.md').write_text('\n'.join(table) + '\n', encoding='utf-8')
                print(json.dumps(status))
                return status
            Path(A, 'maybe-done.md').write_text(maybe_text, encoding='utf-8')
            if alog:
                log(alog)
            qn, qdue, qev = write_queue(handoff_queue, today, rolled_to, ev, ol, autos, results,
                                       staged_hist, now)
            status.update(doneCheckEvidence=qev,
                          autoCompleted=len(autos), outlook=ol)
            lines.append(f"- {stamp} (PC nightly rollover) | done-check handoff: {qn} open tasks, "
                         f"{qdue} due for a check at 2:17, {qev} with Outlook evidence, "
                         f"{len(autos)} auto-completed here (Outlook: {ol})")
        except Exception as e:
            if dry_run:
                raise  # never turn a failed dry search into production output
            shutil.rmtree(os.path.join(out, 'actions'))
            shutil.copytree(rollover_actions, os.path.join(out, 'actions'))
            Path(out, 'todo-history.json').write_bytes(rollover_history)
            lines, rlog = rollover_lines, rollover_rlog
            autos = []
            status.update(autoCompleted=0, maybeDone=0, hardProof=0, softProof=0)
            status["queueError"] = f"{type(e).__name__}: {e}"
            status['checkBroken'] = True
            status['checkFaults'] = ['evidence_check_failed']
            Path(A, 'maybe-done.md').write_text('Done-check unavailable: ' + status['queueError'] + '\n', encoding='utf-8')
            lines.append(f"- {stamp} (PC nightly rollover) | done-check queue={len(queue)} "
                         f"checked={status['doneCheckChecked']} skipped={status['doneCheckSkipped']} "
                         f"checkBroken=True faults=evidence_check_failed: {status['queueError']}")
        acts = sorted(os.listdir(os.path.join(out, "actions")))
        os.makedirs(dest, exist_ok=True)
        for row, proof in autos:
            # Also cancel an earlier pending rollover, if its flow hasn't consumed it.
            for path in Path(dest).glob('*.json'):
                try:
                    action = json.loads(path.read_text(encoding='utf-8-sig'))
                except (OSError, ValueError):
                    continue
                if action.get('action') == 'update' and action.get('due') and action.get('taskId') == row['taskId'] and action.get('listId') == row['listId']:
                    path.unlink()  # only a request file, NEVER the task
        for i, f in enumerate(acts, 1):
            target = Path(dest, f"{now:%Y%m%d-%H%M%S}-pc{i}.json")
            # Atomic visibility to the flow; no partially written JSON can be consumed.
            publish_rollover(os.path.join(out, "actions", f),target,A)
        publish_rollover(os.path.join(out, "todo-history.json"), os.path.join(A, "todo-history.json"), A)
        log(rlog)
        lines.append(f"- {stamp} (PC nightly rollover) | {len(acts)} date changes, "
                     f"{len(mc)} move candidates (2+ pushes){': ' + '; '.join(m['title'][:50] for m in mc) if mc else ''}")
        log(lines)
        status.update(ok=True, actions=len(acts), moveCandidates=mc)
        return status
    finally:
        shutil.rmtree(out, ignore_errors=True)


if __name__ == "__main__":
    from pathlib import Path
    dry = '--dry-run' in sys.argv
    baseline = sys.argv[sys.argv.index('--baseline-queue') + 1] if '--baseline-queue' in sys.argv else None
    report = sys.argv[sys.argv.index('--report-dir') + 1] if '--report-dir' in sys.argv else None
    try:
        st = main(dry, baseline, report)
    except Exception as e:
        st = {"ranAt": dt.datetime.now().isoformat(timespec="seconds"), "ok": False,
              "error": f"{type(e).__name__}: {e}", "trace": traceback.format_exc()[-1500:]}
        try:
            if dry:
                raise RuntimeError('dry run: production log disabled')
            log([f"- {dt.datetime.now():%Y-%m-%d %H:%M} (PC nightly rollover) | ERROR {st['error']}"])
        except Exception:
            pass
    if not dry:
        json.dump(st, open(os.path.join(A, "nightly-todo-status.json"), "w"), indent=1)
    elif not st.get('ok'):
        print(json.dumps(st))
    sys.exit(0 if st.get('ok') else 1)
