#!/usr/bin/env python3
"""Omni assistant tools (Tom Mitchell). Deterministic parts of the To Do keeper and texts read,
so scheduled runs spend tokens only on judgment calls.

Usage (python3 -I assistant_tools.py <cmd> ...):
  todo  <snapshot.json> <history.json> <outdir> [--today YYYY-MM-DD] [--rollover]
        Tracks Tom's pushes, flags 2+ push items, and (with --rollover) rolls overdue in-scope
        tasks to the next business day and gives undated in-scope tasks a date.
        Writes action files to <outdir>/actions/, the updated history to <outdir>/todo-history.json,
        log lines to <outdir>/log.md and a summary to <outdir>/summary.json (for the brief / Claude).
  texts <parts_dir> <since_rowid> <out.json>
        Joins sms.part01.. per manifest.json, checks size, reads new messages with sqlite3
        (decodes attributedBody), writes [{rowid,time,from_me,who,chat,text}], retains a reusable joined raw DB under C:/OmniAgent/local/iphone/texts-joined.
Rules baked in (Tom): only "Tom Current To Do", "Personal", "Projects To Work On" carry due dates.
A push = Tom moving a date out more than 7 calendar days in one change; Claude's own dates never count.
"""
import json, os, sys, glob, sqlite3, datetime as dt

SCOPE = {"Tom Current To Do", "Personal", "Projects To Work On"}
MAIN = "Tom Current To Do"


def nbd(d):
    d += dt.timedelta(days=1)
    while d.weekday() >= 5:
        d += dt.timedelta(days=1)
    return d


def due_of(t):
    v = (t.get("dueDateTime") or {}).get("dateTime")
    return v[:10] if v else None


def lists_of(snap):
    return snap["lists"] if isinstance(snap, dict) else snap


def cmd_todo(snap_p, hist_p, outdir, today=None, rollover=False):
    today = dt.date.fromisoformat(today) if today else dt.date.today()
    snap = json.load(open(snap_p))
    hist = json.load(open(hist_p)) if os.path.exists(hist_p) else {"tasks": {}}
    tasks_h = hist.setdefault("tasks", {})
    os.makedirs(os.path.join(outdir, "actions"), exist_ok=True)
    stamp = dt.datetime.now().strftime("%Y%m%d-%H%M%S")
    n, log, summary = 0, [], {"asOf": snap.get("asOf") if isinstance(snap, dict) else None,
                              "overdue": [], "today": [], "pushed": [], "move_candidates": [], "changes": []}

    def act(a):
        nonlocal n
        n += 1
        json.dump(a, open(os.path.join(outdir, "actions", f"{stamp}-{n}.json"), "w"))

    for e in lists_of(snap):
        L = e["list"]; name = L["displayName"]
        if name not in SCOPE:
            continue
        for t in e.get("tasks") or []:
            if t.get("status") == "completed":
                continue
            tid, title, due = t["id"], t["title"], due_of(t)
            h = tasks_h.setdefault(tid, {"taskId": tid, "title": title, "list": name, "pushes": 0,
                                         "lastDue": due, "history": []})
            # Tom's push: date moved out >7 days and not set by Claude
            last = h.get("lastDue")
            if due and last and due != last and h.get("claudeSet") != due:
                gap = (dt.date.fromisoformat(due) - dt.date.fromisoformat(last)).days
                if gap > 7:
                    h["pushes"] = h.get("pushes", 0) + 1
                    h["history"].append({"date": str(today), "from": last, "to": due, "by": "tom"})
                    log.append(f"- {today} | push #{h['pushes']} | {name} | {title[:70]} | {last} -> {due}")
            h["lastDue"], h["title"], h["list"] = due, title, name
            if h.get("pushes", 0) >= 1:
                summary["pushed"].append({"title": title, "pushes": h["pushes"], "due": due, "list": name})
            if h.get("pushes", 0) >= 2 and name == MAIN:
                summary["move_candidates"].append({"taskId": tid, "listId": L["id"], "title": title,
                                                   "pushes": h["pushes"], "due": due})
            if due and due < str(today):
                summary["overdue"].append({"title": title, "due": due, "list": name})
            elif due == str(today):
                summary["today"].append({"title": title, "list": name})
            if not rollover:
                continue
            new, why = None, None
            if not due and name == MAIN:  # other lists: only dates Claude set, never Tom's undated items
                new, why = nbd(today), "no due date"
            elif due < str(today):
                new, why = nbd(today - dt.timedelta(days=1)), f"rollover from {due} (not a push)"
            if new:
                new = str(new)
                act({"action": "update", "listId": L["id"], "taskId": tid, "due": new + "T17:00:00"})
                h["lastDue"], h["claudeSet"] = new, new
                h["history"].append({"date": str(today), "from": due, "to": new, "by": "claude", "why": why})
                line = f"- {today} | {name} | {title[:70]} | {due or 'none'} -> {new} | {why}"
                log.append(line); summary["changes"].append(line)
    hist["updated"] = dt.datetime.now().isoformat(timespec="minutes")
    json.dump(hist, open(os.path.join(outdir, "todo-history.json"), "w"), indent=1)
    open(os.path.join(outdir, "log.md"), "w").write("\n".join(log) + ("\n" if log else ""))
    json.dump(summary, open(os.path.join(outdir, "summary.json"), "w"), indent=1)
    print(json.dumps({"actions": n, "log_lines": len(log), "overdue": len(summary["overdue"]),
                      "move_candidates": len(summary["move_candidates"])}))


def _typedstream_text(blob):
    if not blob:
        return None
    b = bytes(blob)
    i = b.find(b"NSString")
    if i < 0:
        return None
    j = b.find(b"\x2b", i)  # '+' marks the string
    if j < 0:
        return None
    ln = b[j + 1]
    k = j + 2
    if ln == 0x81:
        ln = int.from_bytes(b[k:k + 2], "little"); k += 2
    elif ln == 0x82:
        ln = int.from_bytes(b[k:k + 4], "little"); k += 4
    return b[k:k + ln].decode("utf-8", "replace")


def cmd_texts(parts_dir, since, out):
    # Keep legacy CLI arguments; resolver maps only the old working root to local C:.
    import importlib.util
    helper = r"C:/OmniAgent/common/split_texts_local28.py"
    spec = importlib.util.spec_from_file_location("split_texts_local28", helper)
    local = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(local)
    with local.joined_database(parts_dir) as (db, man):
        con = sqlite3.connect(db.resolve().as_uri() + "?mode=ro&immutable=1", uri=True)
        try:
            rows = con.execute("""
                SELECT m.ROWID, datetime(m.date/1000000000 + 978307200,'unixepoch','localtime'), m.is_from_me,
                       h.id, c.display_name, c.chat_identifier, m.text, m.attributedBody
                FROM message m
                LEFT JOIN handle h ON h.ROWID = m.handle_id
                LEFT JOIN chat_message_join cmj ON cmj.message_id = m.ROWID
                LEFT JOIN chat c ON c.ROWID = cmj.chat_id
                WHERE m.ROWID > ? ORDER BY m.ROWID""", (int(since),)).fetchall()
            res = [{"rowid": r[0], "time": r[1], "from_me": r[2], "who": r[3],
                    "chat": r[4] or r[5], "text": r[6] or _typedstream_text(r[7])} for r in rows]
            with open(out, "w") as output:
                json.dump({"backupTime": man.get("backupTime"), "last_rowid": res[-1]["rowid"] if res else int(since),
                           "messages": res}, output, indent=1)
            print(json.dumps({"messages": len(res), "last_rowid": res[-1]["rowid"] if res else int(since)}))
        finally:
            con.close()



if __name__ == "__main__":
    a = sys.argv[1:]
    if not a:
        sys.exit(__doc__)
    if a[0] == "todo":
        today = a[a.index("--today") + 1] if "--today" in a else None
        cmd_todo(a[1], a[2], a[3], today, "--rollover" in a)
    elif a[0] == "texts":
        cmd_texts(a[1], a[2], a[3])
    else:
        sys.exit(__doc__)
