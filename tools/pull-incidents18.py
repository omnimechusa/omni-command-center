"""Read incident evidence on Tom's PC. Store one short record per repeating error."""
from collections import Counter
from datetime import datetime, timedelta, timezone
from hashlib import sha256
import json
import os
from pathlib import Path
import re
import sys
from zoneinfo import ZoneInfo

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "common"))
from mailgraph import GraphError, MAILBOX, open_graph, run_with_backend

HOME = Path.home()
OUTPUT = HOME / "Omni Mechanical Inc" / "OmniMech - Documents" / "Open Construction Projects" / "Claude outputs"
BOARD = OUTPUT / "boards"
LOGS = Path(r"C:\OmniAgent")
FEED = BOARD / "cc" / "incidents-feed.json"
LOCAL = ZoneInfo("America/Los_Angeles")
NOW = datetime.now(timezone.utc)
SINCE = NOW - timedelta(days=14)
LIMIT = 200_000
FAIL = re.compile(r"\b(?:ERROR|Traceback|CRASHED|FAILED|FAILURE|BROKE|timed out|unhealthy|stalled|stale|blocked|missed run)\b", re.I)
NOISE = re.compile(r"^\s*(?:re|fw|fwd):|\b(?:newsletter|receipt|digest|marketing report)\b", re.I)
AUTO = re.compile(r"power automate|watchdog|microsoft flow|system alert|automation|scheduler|flow failed|workflow failed", re.I)
CLOCK = re.compile(r"\b(20\d\d-\d\d-\d\d[ T]\d\d:\d\d(?::\d\d(?:\.\d+)?)?(?:Z|[+-]\d\d:\d\d)?)\b")
# Only flag overdue status files whose regular schedule is known.
SCHEDULE_HOURS = {"leadtime/status.json": 97, "finance/scorecard/status.json": 97}
stats = Counter()
events = {}


def stamp(value):
    return value.astimezone(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z")


def parse(value):
    try:
        if not isinstance(value, datetime):
            value = datetime.fromisoformat(str(value).replace("Z", "+00:00"))
        return (value if value.tzinfo else value.replace(tzinfo=LOCAL)).astimezone(timezone.utc)
    except (ValueError, TypeError, OverflowError):
        return None


def clean(value):
    value = " ".join(str(value or "").split())
    value = re.sub(r"(?i)\b(?:authorization|bearer|api[_ -]?key|token|secret|password)\s*[:=]?\s*['\"]?[^\s,;]+", "[redacted]", value)
    value = re.sub(r"(https?://[^\s?]+)\?[^\s]+", r"\1?[redacted]", value)
    return value[:300]


def add(source, name, when, subject, line="", link=""):
    stats["found"] += 1
    if not when or not SINCE <= when <= NOW + timedelta(minutes=5) or NOISE.search(str(subject)) or not FAIL.search(f"{subject} {line}"):
        stats["dropped"] += 1
        return
    name, subject, line = clean(name), clean(subject), clean(line or subject)
    fingerprint = re.sub(r"\b[0-9a-f]{8}-[0-9a-f-]{27}\b|\b\d{6,}\b", "#", line.lower())
    fingerprint = CLOCK.sub("#", fingerprint)
    key = sha256((source + "|" + name.casefold() + "|" + fingerprint).encode()).hexdigest()[:20]
    previous = events.get(key)
    at = stamp(when)
    if previous:
        previous["count"] += 1
        previous["firstSeen"] = min(previous["firstSeen"], at)
        previous["lastSeen"] = max(previous["lastSeen"], at)
    else:
        events[key] = {"id": key, "source": source, "system": name, "firstSeen": at, "lastSeen": at, "count": 1,
                       "subject": subject[:180], "errorLine": line, "artifact": name, "link": clean(link),
                       "status": "unjudged"}


def folders(root):
    for folder in root.Folders:
        yield folder
        yield from folders(folder)


def outlook_com():
    import win32com.client
    namespace = win32com.client.Dispatch("Outlook.Application").GetNamespace("MAPI")
    inbox = namespace.GetDefaultFolder(6)
    problem = next((folder for folder in folders(inbox.Parent) if folder.Name.casefold() == "claude problems"), None)
    for folder in (inbox, problem):
        if folder is None:
            continue
        items = folder.Items
        items.Sort("[ReceivedTime]", True)
        for index in range(1, min(items.Count, 2500) + 1):
            try:
                mail = items.Item(index)
                when = parse(mail.ReceivedTime)
                if not when or when < SINCE:
                    continue
                subject = str(mail.Subject or "")
                sender = str(getattr(mail, "SenderEmailAddress", "") or "")
                if folder is inbox and not AUTO.search(subject + " " + sender):
                    stats["found"] += 1
                    stats["dropped"] += 1
                    continue
                if not FAIL.search(subject) or NOISE.search(subject):
                    stats["found"] += 1
                    stats["dropped"] += 1
                    continue
                line = next((text for text in str(mail.Body or "").splitlines() if FAIL.search(text)), subject)
                system = "Power Automate" if re.search("flow|power automate", subject + sender, re.I) else "Outlook automation"
                link = "outlook:" + str(mail.EntryID) if mail.EntryID else ""
                add("outlook", system, when, subject, line, link)
            except (AttributeError, TypeError):
                continue
    return str(problem.FolderPath) if problem is not None else None


def outlook_graph(mail):
    inbox = mail.folder(MAILBOX, "inbox")
    problem = inbox
    names = [inbox["displayName"]]
    for name in ("Company Emails", "Claude Problems"):
        problem = next((folder for folder in mail.children(MAILBOX, problem["id"])
                        if folder["displayName"].casefold() == name.casefold()), None)
        if problem is None:
            raise GraphError("Expected Inbox/Company Emails/Claude Problems was not found")
        names.append(problem["displayName"])

    selected = []
    dropped = 0
    for folder in (inbox, problem):
        for item in mail.search_messages(MAILBOX, folder["id"], start=SINCE, limit=2500):
            when = parse(item.get("receivedDateTime"))
            if not when or when < SINCE:
                continue
            subject = str(item.get("subject") or "")
            sender = ((item.get("sender") or {}).get("emailAddress") or {}).get("address", "")
            if (folder is inbox and not AUTO.search(subject + " " + sender)) or not FAIL.search(subject) or NOISE.search(subject):
                dropped += 1
                continue
            message_id = item["id"]
            body = mail.get_message(MAILBOX, message_id, body_type="text")["body"]["content"]
            line = next((text for text in body.splitlines() if FAIL.search(text)), subject)
            system = "Power Automate" if re.search("flow|power automate", subject + sender, re.I) else "Outlook automation"
            selected.append((system, when, subject, line, message_id))
    original_ids = mail.outlook_entry_ids(list(dict.fromkeys(row[-1] for row in selected)))
    # Apply the Graph snapshot only after the entire read has succeeded.
    stats["found"] += dropped
    stats["dropped"] += dropped
    for system, when, subject, line, message_id in selected:
        add("outlook", system, when, subject, line, "outlook:" + original_ids[message_id])
    return "\\\\" + MAILBOX + "\\" + "\\".join(names)


def outlook(dry_run=False):
    if dry_run and os.environ.get("MAIL_BACKEND", "com").strip().lower() == "graph":
        with open_graph() as mail:
            return outlook_graph(mail)
    return run_with_backend("incidents/pull_incidents.py", outlook_graph, outlook_com, dry_run=dry_run)


def logs():
    for path in sorted(LOGS.rglob("*.log")):
        if path.name == "incidents.log" or path.stat().st_mtime < SINCE.timestamp():
            continue
        with path.open("rb") as stream:
            stream.seek(max(0, path.stat().st_size - 1024 * 1024))
            text = stream.read().decode("utf-8", errors="replace")
        when = None
        for line in text.splitlines():
            match = CLOCK.search(line)
            if match:
                when = parse(match[1])
            if FAIL.search(line):
                error = CLOCK.sub("", line, count=1).strip(" []|-")
                add("pc-log", path.name, when, path.stem + " error", error)


def status_files():
    watchdog = OUTPUT / "_system" / "watchdog.json"
    sources = list(BOARD.rglob("status.json")) + list(BOARD.rglob("*-status.json"))
    sources.extend(BOARD.rglob("watchdog.json"))
    if watchdog.is_file():
        sources.append(watchdog)
    for path in sources:
        if not (path.name == "status.json" or path.name.endswith("-status.json") or path.name == "watchdog.json"):
            continue
        key = path.relative_to(BOARD if path.is_relative_to(BOARD) else OUTPUT).as_posix()
        try:
            value = json.loads(path.read_text(encoding="utf-8-sig"))
        except (OSError, ValueError):
            continue
        if not isinstance(value, dict):
            continue
        last = parse(value.get("ranAt") or value.get("checkedAt") or value.get("updatedAt")) or datetime.fromtimestamp(path.stat().st_mtime, timezone.utc)
        statuses = [value]
        if path.name == "watchdog.json":
            for candidate in ("checks", "jobs", "tasks", "systems"):
                children = value.get(candidate, [])
                if isinstance(children, dict):
                    children = [{"name": name, **entry} for name, entry in children.items() if isinstance(entry, dict)]
                if isinstance(children, list):
                    statuses.extend(entry for entry in children if isinstance(entry, dict))
        for status in statuses:
            if status.get("ok") is False or str(status.get("status", "")).lower() in {"failed", "error", "unhealthy", "stale"}:
                add("watchdog" if path.name == "watchdog.json" else "status", str(status.get("name") or key),
                    parse(status.get("ranAt") or status.get("updatedAt")) or last, key + " failed",
                    status.get("error") or status.get("reason") or status.get("message") or "Status reports a failure")
            elif key in SCHEDULE_HOURS and NOW - last > timedelta(hours=SCHEDULE_HOURS[key]):
                add("status", key, NOW, key + " stale", "Last scheduled run " + stamp(last))


def scheduled_tasks18():
    import subprocess
    command = "Get-ScheduledTask | Where-Object {$_.TaskName -like 'Omni*'} | ForEach-Object {$i=$_ | Get-ScheduledTaskInfo; [pscustomobject]@{name=$_.TaskName;result=$i.LastTaskResult;last=$i.LastRunTime.ToUniversalTime().ToString('o')}} | ConvertTo-Json -Compress"
    try:
        run=subprocess.run(['powershell','-NoProfile','-NonInteractive','-Command',command],
                           capture_output=True,text=True,timeout=45,creationflags=0x08000000)
        records=json.loads(run.stdout or '[]')
        for task in records if isinstance(records,list) else [records]:
            if task.get('result') not in (0,267009,267011):
                add('task-scheduler',task['name'],parse(task['last']),task['name']+' failed',
                    'Task Scheduler exit code '+str(task.get('result')))
    except (ValueError, OSError, subprocess.TimeoutExpired):
        stats['taskSchedulerUnavailable']+=1


def flow_failures18():
    path=BOARD/'cc/flow-failures.json'
    if not path.exists():
        stats['flowFailureExportMissing']+=1
        return
    try:
        for row in json.loads(path.read_text(encoding='utf-8-sig')).get('docs',{}).values():
            add('power-automate',row.get('flowName','Power Automate'),parse(row.get('at')),
                row.get('flowName','Flow')+' failed',row.get('cause') or row.get('error','Failure'))
    except (ValueError,OSError):
        stats['flowFailureExportUnavailable']+=1


def main():
    dry_run = "--dry-run" in sys.argv
    log = LOGS / "incidents.log"
    problems_path = None
    try:
        problems_path = outlook(dry_run)
    except GraphError as error:
        stats["outlookUnavailable"] += 1
        add("collector", "Incident mailbox read", NOW, "Mailbox read failed", type(error).__name__)
    except Exception as error:
        stats["outlookUnavailable"] += 1
        print(type(error).__name__)
    logs()
    status_files()
    scheduled_tasks18()
    flow_failures18()
    try:
        old = json.loads(FEED.read_text(encoding="utf-8-sig")).get("docs", {})
    except FileNotFoundError:
        old = {}
    for key, previous in old.items():
        if previous.get("_deleted") or not parse(previous.get("lastSeen")) or parse(previous["lastSeen"]) < SINCE:
            continue
        if key not in events:
            events[key] = previous
        else:
            for field in ("status", "recommendation", "proposedFix", "fixedAt", "judgedAt"):
                if field in previous:
                    events[key][field] = previous[field]
    # Prioritize judged cards, then recent evidence. Count groups left out of the compact view.
    ordered = sorted(events.values(), key=lambda x: (x.get("status") in {"needs-tom", "fixed"}, x["lastSeen"]), reverse=True)
    result = {"updatedAt": stamp(NOW), "docs": {}}
    for item in ordered:
        item.setdefault('cause',item.get('errorLine') or 'Execution failed at the named source')
        item.setdefault('proposedFix','Open '+item.get('system','the named job')+
                        ', inspect the last failed step, repair its dependency, then rerun read-only.')
        result["docs"][item["id"]] = item
        if len(json.dumps(result, ensure_ascii=False).encode()) > LIMIT:
            result["docs"].pop(item["id"])
            stats["overSize"] += 1
    text = json.dumps(result, ensure_ascii=False)
    if dry_run:
        print(json.dumps(result, ensure_ascii=True))
        return 0
    temp = FEED.with_suffix(".tmp")
    temp.write_text(text, encoding="utf-8")
    os.replace(temp, FEED)
    if FEED.read_text(encoding="utf-8") != text:
        raise OSError("Incident feed read-back failed")
    status = {"at": stamp(NOW), **stats, "grouped": len(events), "published": len(result["docs"]),
              "bytes": FEED.stat().st_size, "problemsFolder": problems_path}
    line = json.dumps(status)
    with log.open("a", encoding="utf-8") as stream:
        stream.write(line + "\n")
    print(line)


if __name__ == "__main__":
    sys.exit(main())
