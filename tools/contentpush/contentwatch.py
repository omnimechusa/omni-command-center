"""Omni content watchdog (ORG-057, Tom 12/5/26).

Why it exists: posting stopped on 11/27 because the nightly scheduler quit on 11/25 and
nothing noticed for nine days. This checks every day and publishes status when posting stalls.

Task Scheduler runs this script and writes alerts to files and the board.

  py contentwatch.py            normal daily run (file and board status)
  py contentwatch.py --dry      check and print, never email
  py contentwatch.py --test     force a file/board notice

Writes contentwatch.log, status.json here, and watchdog-status.json into the synced
SharePoint content folder so the cloud side can see this machine is alive.
"""
# OMNI-SYNCED-IO-BOOTSTRAP-v1: scoped filesystem policy; args/exit remain native.
if __name__ == "__main__":
    import runpy as _omni_guard_runpy28
    _omni_guard_runpy28.run_path("C:/OmniAgent/common/synced_io_bootstrap.py")["guard_entrypoint"](__file__)

import datetime as dt
import json
import os
import re
import sys
import traceback
from pathlib import Path

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(os.path.dirname(HERE), "common"))
CONTENT = (r"C:\Users\Tom Mitchell\Omni Mechanical Inc\OmniMech - Documents"
           r"\Open Construction Projects\Claude outputs\boards\content")
POSTS = os.path.join(CONTENT, "posts.json")
TO = "tcm@omnimechusa.com"
OUTBOX = (r"C:\Users\Tom Mitchell\Omni Mechanical Inc\OmniMech - Documents"
          r"\Open Construction Projects\Claude outputs\outbox")

# Thresholds. Change these numbers and nothing else.
MAX_DAYS_SINCE_POST = 3     # alert if nothing has actually gone out in this many days
MIN_RUNWAY_DAYS = 5         # alert if approved posts run out within this many days
MAX_FILE_AGE_DAYS = 3       # alert if posts.json itself has not been touched
HEARTBEAT_WEEKDAY = 0       # Monday: send one all-clear so silence is never ambiguous


def log(msg):
    line = "%s  %s" % (dt.datetime.now().strftime("%Y-%m-%d %H:%M:%S"), msg)
    print(line)
    try:
        with open(os.path.join(HERE, "contentwatch.log"), "a", encoding="utf-8") as fh:
            fh.write(line + "\n")
    except Exception:
        pass


def as_date(value):
    try:
        return dt.date.fromisoformat(str(value)[:10])
    except Exception:
        return None


def check():
    """Return (problems, facts). problems is a list of plain sentences for Tom."""
    today = dt.date.today()
    problems, facts = [], {"at": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")}

    if not os.path.exists(POSTS):
        problems.append("posts.json is missing at %s - the content queue cannot be read." % POSTS)
        facts["readable"] = False
        return problems, facts

    with open(POSTS, encoding="utf-8") as fh:
        data = json.load(fh)
    docs = data.get("docs", {})
    facts["readable"] = True
    facts["items"] = len(docs)

    # 1. Has the file itself gone stale? That means the producer stopped.
    updated = as_date(data.get("updatedAt"))
    facts["fileUpdated"] = str(updated) if updated else None
    if updated:
        age = (today - updated).days
        facts["fileAgeDays"] = age
        if age > MAX_FILE_AGE_DAYS:
            problems.append(
                "The content queue has not been written to in %d days (last %s). "
                "The weekly or nightly run has probably stopped." % (age, updated))

    # A queue date or a legacy "posted" label is not a publication receipt.
    import policy33
    docs = policy33.rows(docs, Path(CONTENT))
    published, queued, approved_ahead, pending = [], [], [], 0
    legacy_unverified = 0
    for item in docs.values():
        status = item.get("status")
        when = as_date(item.get("date"))
        receipt = policy33.publication(item)
        if receipt and as_date(receipt["at"]) <= today:
            published.append(as_date(receipt["at"]))
        elif item.get("scheduledIn") and when and when >= today and ("scheduled" in str(item.get("metaStatus", "")).lower() or "scheduled" in str(item.get("scheduledIn", "")).lower()):
            queued.append(when)
        elif status == "posted":
            legacy_unverified += 1
        if status == "approved" and not item.get("scheduledIn"):
            approved_ahead.append(when or today)
        elif status in ("pending", "new"):
            pending += 1
    facts["legacyPublicationUnverified"] = legacy_unverified
    facts["scheduledConfirmed"] = len(queued)
    try:
        import importlib.util
        module_path = Path(__file__).parent.parent / 'contentpush' / 'contentpush.py'
        spec = importlib.util.spec_from_file_location('omni_content_settings33', module_path)
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        settings = module.load_settings(module_path.parent / '.env')
        facts['metaMissing'] = [key for key in ('META_TOKEN',) if not settings.get(key)]  # page and IG ids are found from the token
    except (OSError, ValueError, ImportError, AttributeError):
        facts['metaConfigurationUnchecked'] = True
    try:
        import website33
        facts["website"] = website33.check()
    except Exception as error:
        previous = Path(CONTENT) / "watchdog-status.json"
        try:
            last_good = json.loads(previous.read_text("utf-8-sig")).get("website", {})
        except (OSError, ValueError):
            last_good = {}
        facts["website"] = {**last_good, "error": type(error).__name__ + ": publication metadata could not be read; showing last-good receipts."}

    # 2. When did something last actually go out?
    if published:
        last = max(published)
        gap = (today - last).days
        facts["lastPublished"] = str(last)
        facts["daysSincePost"] = gap
        if gap > MAX_DAYS_SINCE_POST:
            problems.append("Nothing has actually gone out in %d days. Last post was %s."
                            % (gap, last))
    else:
        facts["lastPublished"] = None
        facts["daysSincePost"] = None
        problems.append("No verified social publication time/link is recorded. Check Meta Planner; legacy posted labels are not proof.")

    # 3. Is anything actually sitting in Buffer waiting to go out?
    facts["queuedInBuffer"] = len(queued)
    facts["approvedNotScheduled"] = len(approved_ahead)
    if not queued:
        problems.append("No future platform-confirmed schedule is recorded. %d approved posts are waiting to be "
                        "scheduled - the scheduling step has stopped."
                        % len(approved_ahead))

    # 4. How far ahead does the feed hold up?
    ahead = queued + approved_ahead
    if ahead:
        runway_end = max(ahead)
        runway = (runway_end - today).days
        facts["runwayDays"] = runway
        facts["coveredThrough"] = str(runway_end)
        if runway < MIN_RUNWAY_DAYS:
            problems.append("Only %d days of posts are lined up (through %s). Approve more."
                            % (runway, runway_end))
    else:
        facts["runwayDays"] = 0
        facts["coveredThrough"] = None
        problems.append("Nothing is lined up at all. The feed goes quiet after today.")

    # 5. Approved posts whose date came and went.
    missed = [key for key, item in docs.items() if item.get("status") == "approved" and not item.get("scheduledIn")
              and as_date(item.get("date")) and as_date(item.get("date")) < today]
    facts["approvedPastDue"] = missed
    if missed:
        problems.append("%d approved posts missed their date and never went out: %s." % (len(missed), ", ".join(missed[:5])))

    # 6. Is anybody still writing new ones?
    made = [as_date(item.get("created") or item.get("createdAt")) for item in docs.values()]
    made = [d for d in made if d]
    if made:
        facts["lastNewPost"] = str(max(made))
        if (today - max(made)).days > 7:
            problems.append("No new post has been written in %d days. The weekly content run did not make any." % (today - max(made)).days)

    facts["pendingApproval"] = pending
    return problems, facts


def body_text(problems, facts):
    lines = []
    if problems:
        lines.append("Omni content posting needs attention:")
        lines.append("")
        for p in problems:
            lines.append("  - " + p)
    else:
        lines.append("Omni content posting is healthy.")
    lines.append("")
    lines.append("Where things stand:")
    lines.append("  Last post that went out:  %s (%s days ago)"
                 % (facts.get("lastPublished"), facts.get("daysSincePost")))
    lines.append("  Confirmed schedules:         %s" % facts.get("queuedInBuffer"))
    lines.append("  Approved, not scheduled:  %s" % facts.get("approvedNotScheduled"))
    lines.append("  Covered through:          %s (%s days)"
                 % (facts.get("coveredThrough"), facts.get("runwayDays")))
    lines.append("  Waiting on your OK:       %s" % facts.get("pendingApproval"))
    lines.append("  Queue last written:       %s" % facts.get("fileUpdated"))
    lines.append("")
    lines.append("Content Queue: https://claude.ai/artifact/4dyRbZHfhxZ4t8FAckH3dn")
    lines.append("")
    lines.append("Checked by C:\\OmniAgent\\contentwatch on %s. No AI was used."
                 % os.environ.get("COMPUTERNAME", "this PC"))
    return "\n".join(lines)


def send(subject, body):
    """Publish scheduled watchdog notices to files and the incidents board."""
    from job_notifications import notify
    return notify('contentwatch',subject,body,blocked={} if 'all clear' in subject else {'reason':body})


def drop_alert(subject, body):
    """Belt and braces: whatever happens to email, leave the alert where it syncs to
    SharePoint, so it is visible from the phone and the cloud side."""
    try:
        path = os.path.join(CONTENT, "watchdog-alerts.log")
        with open(path, "a", encoding="utf-8") as fh:
            fh.write("\n==== %s ====\n%s\n%s\n"
                     % (dt.datetime.now().strftime("%Y-%m-%d %H:%M"), subject, body))
        log("Alert written to watchdog-alerts.log")
    except Exception as exc:
        log("Could not write the alert file: %s" % exc)


def main():
    dry = "--dry" in sys.argv
    test = "--test" in sys.argv
    status = {"ok": False, "emailed": False}
    try:
        problems, facts = check()
        status.update(facts)
        status["problems"] = problems
        status["ok"] = not problems

        if problems:
            log("PROBLEM: " + " | ".join(problems))
        else:
            log("All clear. Last out %s, %s confirmed schedules, covered through %s."
                % (facts.get("lastPublished"), facts.get("queuedInBuffer"),
                   facts.get("coveredThrough")))

        heartbeat = dt.date.today().weekday() == HEARTBEAT_WEEKDAY
        should_email = bool(problems) or heartbeat or test
        if should_email and not dry:
            if not problems:
                subject = "Omni content - all clear"
            elif facts.get("queuedInBuffer") == 0:
                subject = "Omni content - no confirmed schedule"
            else:
                subject = ("Omni content - nothing posted in %s days"
                           % facts.get("daysSincePost"))
            text = body_text(problems, facts)
            if problems:
                drop_alert(subject, text)       # written first: never lost if mail fails
            try:
                status["emailed"] = send(subject, text)
            except Exception as exc:
                status["emailError"] = str(exc)
                log("EMAIL FAILED: %s" % exc)
                if not problems:
                    drop_alert(subject, text)
        elif dry:
            log("Dry run, no email. Would send: %s" % ("yes" if should_email else "no"))
            print("")
            print(body_text(problems, facts))

    except Exception:
        status["ok"] = False
        status["error"] = traceback.format_exc(limit=3)
        log("ERROR\n" + status["error"])
        if not dry:
            try:
                msg = ("The watchdog itself errored, so posting is unchecked today.\n\n"
                       + status["error"])
                drop_alert("Omni content watchdog FAILED", msg)
                status["emailed"] = send("Omni content watchdog FAILED", msg)
            except Exception:
                log("Could not send the failure email either.")

    for path in (os.path.join(HERE, "status.json"),
                 os.path.join(CONTENT, "watchdog-status.json")):
        try:
            with open(path, "w", encoding="utf-8") as fh:
                json.dump(status, fh, indent=1)
        except Exception as exc:
            log("Could not write %s: %s" % (path, exc))

    return 0 if status.get("ok") else 1


if __name__ == "__main__":
    sys.exit(main())
