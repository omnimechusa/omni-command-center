"""Merge the two delegated Claude Recents exports into the legacy dashboard tuple format.

Use: chats_merge.py <boards/cc directory>
Each chats-{tcm,eng}.json contains {"updatedAt": "<ISO UTC>", "chats":
[[id, title, updatedAt, project?], ...]}. Existing Claude pull tasks can still use
the legacy three arguments; each seat in that payload updates only its own export.
"""
from datetime import datetime, timedelta, timezone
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
    if len(args) == 3:
        directory = Path(args[2])
        payload = json.loads(Path(args[1]).read_text(encoding="utf-8-sig"))
        for key, label in SEATS.items():
            if label in payload:
                save(directory / f"chats-{key}.json", {"updatedAt": now.isoformat(), "chats": payload[label]})
    elif len(args) == 1:
        directory = Path(args[0])
    else:
        raise SystemExit(__doc__)
    old = {}
    prior = directory / "chats.json"
    if prior.exists():
        old = {r[0]: r for r in json.loads(prior.read_text(encoding="utf-8-sig")) if isinstance(r, list) and len(r) > 2}
    dates, by_title = {}, {}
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
            project = next(iter(rest), "") or (old.get(chat_id) or ["", "", ""])[2]
            tag = "personal" if project == "Personal Command" or PERSONAL.search(name) else ""
            index = title_key(name) or chat_id
            existing = by_title.get(index)
            if existing is None:
                by_title[index] = (when, [chat_id, name, project, when.isoformat(), label, tag], {label})
            else:
                existing[2].add(label)
                if when > existing[0]:
                    by_title[index] = (when, [chat_id, name, project, when.isoformat(), label, tag], existing[2])
    if not dates:
        print("No seat exports yet. Existing aggregate preserved.")
        return
    rows = [row + [sorted(seats)] for _, row, seats in sorted(by_title.values(), key=lambda e: e[0], reverse=True)]
    save(directory / "chats.json", rows[:250])
    save(directory / "chats-meta.json", {"updated": max(dates.values()), "seatUpdatedAt": dates, "chats": len(rows[:250])})
    print(len(rows[:250]), "merged chats", sorted(dates))


if __name__ == "__main__":
    main(sys.argv[1:])
