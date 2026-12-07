"""Wake the existing Claude routine for an eligible Command Center inbox request."""
import argparse
from datetime import datetime, timezone
import json
import logging
import os
from pathlib import Path
import re
import sys
import tempfile
from urllib.error import HTTPError, URLError
from urllib.request import HTTPRedirectHandler, Request, build_opener

HERE = Path(__file__).resolve().parent
BOARDS = Path.home() / (
    "Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/"
    "Claude outputs/boards/cc"
)
SEATS = {"tcm@":"TCM","engineering@":"ENGINEERING"}


def load_local_settings():
    path = HERE / ".env"
    if not path.is_file():
        return
    for line in path.read_text(encoding="utf-8-sig").splitlines():
        key, sep, value = line.partition("=")
        if sep and re.fullmatch(r"OMNI_CC_(?:TCM|ENGINEERING)_ROUTINE_(?:ID|TOKEN)", key.strip()):
            os.environ.setdefault(key.strip(), value.strip().strip("'\""))


def read(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def eligible(queue, seen, now, seat):
    for key, row in queue["docs"].items():
        if not isinstance(row, dict) or row.get("status") != "new" or row.get("_deleted") or row.get("kind") == "pickup":
            continue
        if row.get("seat") and row.get("seat") != seat:
            continue
        try:
            age = now - datetime.fromisoformat(row["createdAt"].replace("Z","+00:00")).timestamp()
        except (KeyError, ValueError, TypeError, AttributeError):
            continue
        if (15 if row.get("instant") else 60) <= age < 3*86400 and seen.get(key,0) < 2:
            yield key, bool(row.get("instant"))


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def fire(seat, count):
    name = SEATS[seat]
    routine = os.environ.get(f"OMNI_CC_{name}_ROUTINE_ID","")
    token = os.environ.get(f"OMNI_CC_{name}_ROUTINE_TOKEN","")
    if not re.fullmatch(r"trig_[A-Za-z0-9]+", routine) or not token or any(c.isspace() for c in token):
        raise ValueError(f"Missing routine API settings for the {name} seat.")
    url = f"https://api.anthropic.com/v1/claude_code/routines/{routine}/fire"
    payload = {"text":f"Queue check from the Command Center PC bridge: {count} eligible item(s). Process status-new inbox items for your seat under the existing rules."}
    headers = {"Authorization":"Bearer " + token,"Content-Type":"application/json",
               "anthropic-version":"2023-06-01","anthropic-beta":"experimental-cc-routine-2026-04-01"}
    try:
        request = Request(url, data=json.dumps(payload).encode(), headers=headers, method="POST")
        with build_opener(NoRedirect()).open(request, timeout=30) as response:
            if not 200 <= response.status < 300:
                raise ValueError("Claude routine did not accept the wake.")
    except HTTPError as error:
        raise ValueError(f"Claude routine rejected the wake (HTTP {error.code}).") from None
    except URLError:
        raise ValueError("Claude routine wake could not be confirmed.") from None


def save(path, state):
    fd, temporary = tempfile.mkstemp(dir=path.parent, prefix="cc-queue-",suffix=".tmp")
    try:
        with os.fdopen(fd,"w",encoding="utf-8") as stream:
            json.dump(state,stream)
            stream.flush()
            os.fsync(stream.fileno())
        os.replace(temporary,path)
    finally:
        Path(temporary).unlink(missing_ok=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--boards", type=Path, default=BOARDS)
    parser.add_argument("--log", type=Path)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--check",action="store_true",help="Read the inbox and count eligible requests without firing a routine.")
    mode.add_argument("--once",action="store_true",help="Wake the configured routine once if needed.")
    args = parser.parse_args()
    if args.log:
        args.log.parent.mkdir(parents=True, exist_ok=True)
        logging.basicConfig(filename=args.log, encoding="utf-8", level=logging.INFO,
                            format="%(asctime)s %(message)s")
    state_path = HERE / "wake-state.json"
    try:
        if args.check:
            seat = read(args.boards/"active.json").get("primary")
            pending = list(eligible(read(args.boards/"inbox.json"),{},datetime.now(timezone.utc).timestamp(),seat))
            print(json.dumps({"seat":seat,"eligible":len(pending),"fired":False}))
            return 0
        import msvcrt
        load_local_settings()
        with (HERE/"wake.lock").open("a+b") as lock:
            lock.seek(0)
            msvcrt.locking(lock.fileno(),msvcrt.LK_NBLCK,1)
            seat = read(args.boards/"active.json").get("primary")
            if seat not in SEATS:
                raise ValueError("Active queue seat is unknown.")
            name = SEATS[seat]
            if not os.environ.get(f"OMNI_CC_{name}_ROUTINE_TOKEN"):
                logging.info("no token (%s)", name) if args.log else print("no token")
                return 0
            queue = read(args.boards/"inbox.json")
            states = read(state_path) if state_path.exists() else {}
            previous = states.get(seat,{})
            seen = {key:n for key,n in previous.get("seen",{}).items()
                    if queue["docs"].get(key,{}).get("status") == "new"}
            now = datetime.now(timezone.utc).timestamp()
            pending = list(eligible(queue,seen,now,seat))
            gap = 60 if any(instant for _,instant in pending) else 300
            if pending and now - previous.get("attemptedAt",0) >= gap:
                if not os.environ.get(f"OMNI_CC_{name}_ROUTINE_ID") or not os.environ.get(f"OMNI_CC_{name}_ROUTINE_TOKEN"):
                    raise ValueError(f"Missing routine API settings for the {name} seat.")
                for key,_ in pending:
                    seen[key] = seen.get(key,0) + 1
                states[seat] = {"attemptedAt":now,"seen":seen}
                # A lost response may already have started the routine.
                save(state_path,states)
                fire(seat,len(pending))
                logging.info("wake accepted for %s (%d eligible)", name, len(pending))
                print(json.dumps({"seat":seat,"eligible":len(pending),"fired":True}))
            else:
                print(json.dumps({"seat":seat,"eligible":len(pending),"fired":False}))
        return 0
    except (OSError, KeyError, ValueError) as error:
        message = str(error) if type(error) is ValueError else type(error).__name__
        if args.log:
            logging.error("Queue bridge: %s", message)
        print("Queue bridge: " + message, file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
