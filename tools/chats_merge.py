"""Merge the two delegated Claude Recents exports into the legacy dashboard tuple format.

Use: chats_merge.py <boards/cc directory>
Each chats-{tcm,eng}.json contains {"updatedAt": "<ISO UTC>", "chats":
[[id, title, updatedAt, project?], ...]}. Existing Claude pull tasks can still use
the legacy three arguments; each seat in that payload updates only its own export.
"""
from datetime import datetime, timedelta, timezone
from collections import Counter
import json
import os
from pathlib import Path
import re
import sys

SEATS = {"tcm": "tcm@", "eng": "engineering@"}
PERSONAL = re.compile(r"christmas|picks and lineups|lineup|sleeper|snacks|lifting|dividend|trading bot|workout|diet", re.I)


def utc(value, reference):
    value = str(value or "").strip()
    try:
        parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
        return (parsed if parsed.tzinfo else parsed.replace(tzinfo=timezone.utc)).astimezone(timezone.utc)
    except ValueError:
        relative = re.fullmatch(r"(\d+|an?|one) (minute|hour|day|week)s? ago", value, re.I)
        if relative:
            count, unit = relative.groups()
            return reference - timedelta(**{unit.lower() + "s": int(count) if count.isdigit() else 1})
        if value.lower() in {"now", "just now"}:
            return reference
        if value.lower() == "yesterday":
            return (reference - timedelta(days=1)).replace(hour=20, minute=0, second=0, microsecond=0)
        try:
            month_day = datetime.strptime(f"{value} 2000", "%b %d %Y")
            year = reference.year - ((month_day.month, month_day.day) > (reference.month, reference.day))
            return month_day.replace(year=year, hour=20, tzinfo=timezone.utc)
        except ValueError:
            pass
        return None


def save(path, data):
    temp = path.with_suffix(".tmp")
    rendered = json.dumps(data, ensure_ascii=False, indent=1)
    temp.write_text(rendered, encoding="utf-8")
    os.replace(temp, path)
    if path.read_text(encoding="utf-8") != rendered:
        raise OSError(f"Could not verify {path.name}")


def title_key(name):
    name = re.sub(r"\[eng clone\]|\(continued[^)]*\)|^\s*(done|holding)\s*[-:]\s*", "", name.lower())
    return re.sub(r"[^a-z0-9]+", " ", name).strip()


def main(args):
    now = datetime.now(timezone.utc)
    prior_arg = None
    if len(args) == 3:
        directory = Path(args[2])
        prior_arg = Path(args[0]) if args[0] != "-" else None
        payload = json.loads(Path(args[1]).read_text(encoding="utf-8-sig"))
        for key, label in SEATS.items():
            if label in payload:
                save(directory / f"chats-{key}.json", {"updatedAt": now.isoformat(), "chats": payload[label]})
    elif len(args) == 1:
        directory = Path(args[0])
    else:
        raise SystemExit(__doc__)
    old = {}
    prior = prior_arg if prior_arg is not None and prior_arg.is_file() else directory / "chats.json"
    if prior.exists():
        old = {r[0]: r for r in json.loads(prior.read_text(encoding="utf-8-sig")) if isinstance(r, list) and len(r) > 2}
    dates, by_title = {}, {}

    def add(when, row, seats):
        index = title_key(row[1]) or row[0]
        existing = by_title.get(index)
        if existing:
            seats = existing[2] | seats
            if existing[0] >= when:
                row, when = existing[1], existing[0]
        by_title[index] = (when, row, seats)

    for key, label in SEATS.items():
        path = directory / f"chats-{key}.json"
        if not path.exists():
            continue
        payload = json.loads(path.read_text(encoding="utf-8-sig"))
        pulled = utc(payload.get("updatedAt"), now)
        if not pulled or not isinstance(payload.get("chats"), list):
            raise ValueError(f"Bad chat export: {path.name}")
        dates[label] = pulled.isoformat()
        for data in payload["chats"]:
            if not isinstance(data, list) or len(data) < 3:
                continue
            chat_id, name, updated, *rest = data
            when = utc(updated, pulled)
            if not when or when <= now - timedelta(days=14) or not isinstance(name, str):
                continue
            prev = old.get(chat_id, [])
            project = next(iter(rest), "") or (prev[2] if prev else "")
            personal = project == "Personal Command" or PERSONAL.search(name) or prev[5:6] == ["personal"]
            project = project or ("Personal Command" if personal else "")
            add(when, [chat_id, name, project, when.isoformat(), label, "personal" if personal else ""], {label})
    if not dates:
        print("No seat exports yet. Existing aggregate preserved.")
        return
    for row in old.values():
        if len(row) < 5 or row[4] in dates or row[4] not in SEATS.values():
            continue
        when = utc(row[3], now)
        if when and now - timedelta(days=14) < when <= now:
            add(when, (row + [""])[:6], {row[4]})
    rows = [row + [sorted(seats)] for _, row, seats in sorted(by_title.values(), key=lambda e: e[0], reverse=True)[:250]]
    save(directory / "chats.json", rows)
    save(directory / "chats-meta.json", {"updated": max(dates.values()), "seatUpdatedAt": dates,
         "chats": len(rows), "seats": dict(Counter(seat for row in rows for seat in row[6])),
         "new": sum(row[0] not in old for row in rows), "by": "Command Center chat refresh"})
    print(len(rows), "merged chats", sorted(dates))


if __name__ == "__main__":
    main(sys.argv[1:])
