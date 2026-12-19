"""Schedule approved social posts through Buffer at their approved times."""
# OMNI-SYNCED-IO-BOOTSTRAP-v1: scoped filesystem policy; args/exit remain native.
if __name__ == "__main__":
    import runpy as _omni_guard_runpy28
    _omni_guard_runpy28.run_path("C:/OmniAgent/common/synced_io_bootstrap.py")["guard_entrypoint"](__file__)
import argparse
from base64 import b64encode
from contextlib import contextmanager
from datetime import date, datetime, timezone
import hashlib
import json
import msvcrt
import os
from pathlib import Path
import re
import sys
import tempfile
import policy33
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode, urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener
from zoneinfo import ZoneInfo

HERE = Path(__file__).resolve().parent
QUEUE = Path.home() / (
    "Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/"
    "Claude outputs/boards/content/posts.json"
)
CHANNELS = {
    "facebook": "facebook", "instagram": "instagram", "linkedin": "linkedin",
    "google business": "googlebusiness", "google business profile": "googlebusiness",
}
WEBSITE = {"blog", "site update", "faq"}
FALLBACK = {"linkedin": "BUFFER_LINKEDIN_CHANNEL_ID",
            "googlebusiness": "BUFFER_GOOGLE_BUSINESS_CHANNEL_ID"}
REQUIRED = ("BUFFER_API_KEY", "BUFFER_ORGANIZATION_ID")
SETTINGS = (*REQUIRED, *FALLBACK.values(), "WP_USERNAME", "WP_APPLICATION_PASSWORD", "META_PAGE_ID", "META_IG_USER_ID", "META_PAGE_TOKEN", "META_TOKEN")
WP_POSTS = "https://omnimechusa.com/wp-json/wp/v2/posts"
API = "https://api.buffer.com"
GET_CHANNELS = """query Channels($organizationId: OrganizationId!) {
  channels(input: { organizationId: $organizationId }) {
    id service type isDisconnected isLocked isQueuePaused
  }
}"""
BEARER = re.compile(r"[A-Za-z0-9._~+/\-]+=*")
FIELDS = ("scheduledIn", "scheduleNote", "_at", "metaStatus", "metaReason", "metaVerifiedAt", "metaPublicationVerified", "publishedAt", "publishedUrl", "scheduledFor")
IMAGE_TYPES = {".jpg", ".jpeg", ".jfif", ".png", ".webp", ".heic", ".heif", ".hif", ".avif", ".gif"}
PLACEHOLDER = re.compile(r"^[a-z][a-z0-9_-]{0,127}$", re.I)
DECODER = json.JSONDecoder()
SPACE = re.compile(r"\s*")
CREATE = """mutation Schedule($input: CreatePostInput!) {
  createPost(input: $input) {
    __typename
    ... on PostActionSuccess { post { id channelId dueAt status } }
    ... on MutationError { message }
  }
}"""


class PushError(RuntimeError):
    pass


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def now():
    return datetime.now(timezone.utc)


def stamp(instant):
    return instant.astimezone(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z")


def pacific():
    return ZoneInfo("America/Los_Angeles")


def pack(value):
    return json.dumps(value, ensure_ascii=False, separators=(",", ":"))


def atomic_write(path, payload, expected=None):
    fd, name = tempfile.mkstemp(dir=path.parent, prefix="." + path.name + ".", suffix=".tmp")
    try:
        with os.fdopen(fd, "wb") as handle:
            handle.write(payload)
            handle.flush()
            os.fsync(handle.fileno())
        if expected is not None and path.read_bytes() != expected:
            return False
        os.replace(name, path)
        return True
    finally:
        Path(name).unlink(missing_ok=True)


def state_write(path, data):
    atomic_write(path, (pack(data) + "\n").encode("utf-8"))


def log(message):
    with (HERE / "contentpush.log").open("a", encoding="utf-8") as stream:
        stream.write(f"{stamp(now())} {message}\n")


@contextmanager
def exclusive_run():
    with (HERE / "contentpush.lock").open("a+b") as handle:
        handle.seek(0)
        try:
            msvcrt.locking(handle.fileno(), msvcrt.LK_NBLCK, 1)
        except OSError:
            raise PushError("Another content push is running.") from None
        try:
            yield
        finally:
            handle.seek(0)
            msvcrt.locking(handle.fileno(), msvcrt.LK_UNLCK, 1)


def object_fields(text, start):
    """Return the original value offsets for each key in a JSON object."""
    start += 1
    fields = {}
    while True:
        start = SPACE.match(text, start).end()
        if text[start] == "}":
            return fields, start
        key, end = DECODER.raw_decode(text, start)
        if key in fields:
            raise PushError("Queue contains duplicate JSON keys.")
        colon = SPACE.match(text, end).end()
        value_start = SPACE.match(text, colon + 1).end()
        _, end = DECODER.raw_decode(text, value_start)
        fields[key] = (value_start, end)
        start = SPACE.match(text, end).end()
        if text[start] != ",":
            return fields, start
        start += 1


def queue_data(raw, folder=None):
    text = raw.decode("utf-8-sig")
    doc = json.loads(text)
    if not isinstance(doc, dict) or not isinstance(doc.get("docs"), dict):
        raise PushError("posts.json is missing its docs object.")
    return text, policy33.rows(doc["docs"], folder)


def patch_queue(raw, post_id, receipt, expected_row, folder=None):
    text, rows = queue_data(raw, folder)
    row = rows.get(post_id)
    if row != expected_row:
        raise PushError(f"{post_id}: queue row changed. Check the receipt before retrying.")
    receipt_update = (str(row.get("scheduledIn", "")).startswith("meta:") and
                      str(row.get("channel", "")).casefold() in {"facebook", "instagram"} and
                      row.get("status") in {"approved", "posted"} and
                      receipt.keys() <= {"metaStatus", "metaReason", "metaVerifiedAt",
                                         "metaPublicationVerified", "publishedAt", "publishedUrl", "status"})
    if not receipt_update and (row.get("status") not in {"approved", "waiting on Meta token"} or row.get("scheduledIn")):
        raise PushError(f"{post_id}: row already scheduled or not approved.")
    top, _ = object_fields(text, SPACE.match(text).end())
    docs, _ = object_fields(text, top["docs"][0])
    start, _ = docs[post_id]
    fields, end = object_fields(text, start)
    if receipt.get("status") == "posted" and not (receipt.get("metaPublicationVerified") and receipt.get("publishedUrl")):
        raise PushError("An observed Meta post ID and URL are required.")
    if not receipt.keys() <= {*FIELDS, "status"}:
        raise PushError("Unexpected queue receipt fields.")
    replacements = [(fields[key], pack(value)) for key, value in receipt.items() if key in fields]
    added = [pack(key) + ":" + pack(value) for key, value in receipt.items() if key not in fields]
    if added:
        replacements.append(((end, end), ("," if fields else "") + ",".join(added)))
    for (lo, hi), replacement in sorted(replacements, reverse=True):
        text = text[:lo] + replacement + text[hi:]
    return (b"\xef\xbb\xbf" if raw.startswith(b"\xef\xbb\xbf") else b"") + text.encode("utf-8")


def write_receipt(path, post_id, row, receipt):
    for _ in range(3):
        raw = path.read_bytes()
        payload = patch_queue(raw, post_id, receipt, row, path.parent)
        if atomic_write(path, payload, expected=raw):
            if all(queue_data(path.read_bytes(), path.parent)[1][post_id].get(key) == value for key, value in receipt.items()):
                return
            break
    raise PushError(f"{post_id}: SharePoint did not confirm the receipt.")


def classify(rows, instant):
    planned, excluded, errors = [], [], []
    local = pacific()
    for post_id, row in rows.items():
        if not isinstance(row, dict):
            errors.append("Queue contains a non-object row.")
            continue
        if row.get("status") != "approved" and not (row.get("status") == "waiting on Meta token" and str(row.get("channel", "")).casefold() in {"facebook", "instagram"}):
            continue
        channel = row.get("channel")
        key = str(channel or "").strip().casefold()
        day, clock = row.get("date"), row.get("time")
        item = {"id":post_id, "date":day, "time":clock or "", "channel":channel}
        reason = (
            "needs the website path" if key in WEBSITE else
            "already scheduled" if row.get("scheduledIn") else
            "outside Buffer workflow" if key == "nextdoor" else
            "no date" if not day else ""
        )
        if reason:
            excluded.append({**item, "reason":reason})
            continue
        try:
            if not PLACEHOLDER.fullmatch(post_id):
                raise ValueError("invalid post ID")
            if not isinstance(day, str) or not re.fullmatch(r"\d{4}-\d{2}-\d{2}", day):
                raise ValueError("date must use YYYY-MM-DD")
            if date.fromisoformat(day) <= instant.astimezone(local).date():
                excluded.append({**item, "reason":"date is today or past"})
                continue
            if key not in CHANNELS:
                raise ValueError("channel has no configured Buffer workflow")
            if not isinstance(clock, str) or not re.fullmatch(r"\d{1,2}:\d{2} [AP]M", clock, re.I):
                raise ValueError("time must use H:MM AM/PM")
            wall = datetime.strptime(day + " " + clock, "%Y-%m-%d %I:%M %p")
            due = wall.replace(tzinfo=local)
            if due.utcoffset() != due.replace(fold=1).utcoffset():
                raise ValueError("time falls in a daylight-saving transition")
            planned.append({**item, "service":CHANNELS[key], "dueAt":stamp(due)})
        except ValueError as failure:
            errors.append(f"{post_id}: {failure}")
    planned.sort(key=lambda item: (item["dueAt"], item["id"]))
    return planned, excluded, errors


def post_content(row, folder):
    raw = row.get("body")
    if not isinstance(raw, str) or not raw.strip():
        raise PushError("Approved post has no body.")
    tags = row.get("hashtags") or ""
    if isinstance(tags, list) and all(isinstance(tag, str) for tag in tags):
        tags = " ".join(tags)
    if not isinstance(tags, str):
        raise PushError("Unsupported hashtags field.")
    link = row.get("link") or ""
    if not isinstance(link, str) or (link and urlsplit(link).scheme != "https"):
        raise PushError("Approved link is not a HTTPS URL.")
    pieces = [raw]
    if tags.strip() and tags.strip() not in raw:
        pieces.append(tags.strip())
    if link and link not in raw:
        pieces.append(link)
    photos = row.get("photos") or []
    if not isinstance(photos, list) or not all(isinstance(photo, str) and photo for photo in photos):
        raise PushError("Unsupported photos field.")
    primary = row.get("photo")
    if primary and not isinstance(primary, str):
        raise PushError("Unsupported photo field.")
    names = list(dict.fromkeys([*([primary] if primary else []), *photos]))
    root = folder.resolve()
    manifest = folder / 'photofiles.json'
    aliases = json.loads(manifest.read_text('utf-8-sig')).get('files', {}) if manifest.exists() else {}
    trace_file = folder / 'phototrace.json'
    trace = json.loads(trace_file.read_text('utf-8-sig')).get('files', {}) if trace_file.exists() else {}
    files, missing = [], []
    for name in names:
        if Path(name).name != name:
            raise PushError("Approved photo is outside the content folder.")
        key = Path(name).stem.lower()
        mapped = aliases.get(key) or (trace.get(key) or {}).get('name') or name
        if not isinstance(mapped, str) or Path(mapped).name != mapped:
            raise PushError('Approved photo mapping is outside the content folder.')
        path = (root / mapped).resolve()
        if not path.is_relative_to(root):
            raise PushError('Approved photo mapping is outside the content folder.')
        if not path.is_file():
            missing.append(name)
        elif path.suffix.lower() not in IMAGE_TYPES:
            raise PushError("An approved image has an unsupported file type.")
        elif path.stat().st_size > 10 * 1024 * 1024:
            raise PushError("An approved image exceeds Buffer's 10 MB limit.")
        else:
            files.append(path)
    return "\n\n".join(pieces), [] if missing else files, missing


def metadata(item, row, assets):
    service = item["service"]
    if service == "facebook":
        return {"facebook":{"type":"post"}}
    if service == "instagram":
        return {"instagram":{"type":"carousel" if len(assets) > 1 else "post",
                             "shouldShareToFeed":True}}
    if service == "googlebusiness":
        post = {"type":"whats_new"}
        label = str(row.get("format") or "").casefold()
        if "call now" in label:
            post["detailsWhatsNew"] = {"button":"call"}
        return {"google":post}
    return {}


def normalize_api_key(value):
    value = value.strip().strip("'\"").strip()
    value = re.sub(r"^Bearer\s+", "", value, count=1, flags=re.IGNORECASE)
    return value.strip().strip("'\"").strip()


def load_settings(path):
    values = {key:os.environ.get(key,"").strip() for key in SETTINGS}
    if path.is_file():
        for line in path.read_text("utf-8-sig").splitlines():
            key, sep, value = line.strip().partition("=")
            key = key.removeprefix("export ").strip()
            if sep and key in values:
                value = re.split(r"\s+#", value.strip(), maxsplit=1)[0].strip()
                if len(value) >= 2 and value[0] == value[-1] and value[0] in "'\"":
                    value = value[1:-1]
                values[key] = value
    values["BUFFER_API_KEY"] = normalize_api_key(values["BUFFER_API_KEY"])
    return values


def credential_problem(settings):
    if missing := [key for key in REQUIRED if not settings[key]]:
        return "Missing Buffer configuration: " + ", ".join(missing)
    if not BEARER.fullmatch(settings["BUFFER_API_KEY"]):
        return "BUFFER_API_KEY is not a single valid Bearer token. Replace it with the personal key only."
    return ""



class Buffer:
    def __init__(self, settings):
        self.settings = settings
        self.opener = build_opener(NoRedirect())

    def request(self, url, payload, headers=None):
        auth = {"Authorization": "Bearer " + self.settings["BUFFER_API_KEY"],
                "Content-Type":"application/json"}
        try:
            request = Request(url, data=payload, headers={**auth, **(headers or {})}, method="POST")
            with self.opener.open(request, timeout=75) as response:
                return json.load(response)
        except HTTPError as error:
            raise PushError(f"Buffer returned HTTP {error.code}.") from None
        except (URLError, OSError, ValueError):
            raise PushError("Buffer request failed or returned an unreadable response.") from None

    def graphql(self, query, variables):
        return self.request(API, pack({"query":query,"variables":variables}).encode("utf-8"))

    def channels(self):
        result = self.graphql(GET_CHANNELS, {"organizationId":self.settings["BUFFER_ORGANIZATION_ID"]})
        rows = (result.get("data") or {}).get("channels")
        if result.get("errors") or not isinstance(rows, list):
            raise PushError("Buffer rejected the channel query.")
        return rows

    def upload(self, source):
        org = self.settings["BUFFER_ORGANIZATION_ID"]
        payload = source.read_bytes()
        if len(payload) > 10 * 1024 * 1024:
            raise PushError("Approved image exceeds Buffer's 10 MB limit.")
        def field(key, value):
            return key + " " + b64encode(value.encode("utf-8")).decode("ascii")
        result = self.request("https://uploads.buffer.com/uploads", payload, {
            "Tus-Resumable":"1.0.0", "Content-Type":"application/offset+octet-stream",
            "Upload-Length":str(len(payload)),
            "Upload-Metadata":", ".join([field("filename", source.name), field("organizationId", org)]),
        })
        if result.get("status") != "ready" or not result.get("id"):
            raise PushError("Buffer did not confirm the approved image was ready.")
        return {"image":{"id":result["id"]}}

    def create(self, item, row, route, text, assets):
        channel = route["id"]
        data = {"text":text, "assets":assets, "channelId":channel, "dueAt":item["dueAt"],
                "mode":"customScheduled", "schedulingType":route["schedulingType"], "needsApproval":False,
                "metadata":metadata(item, row, assets)}
        result = self.graphql(CREATE, {"input":data})
        action = (result.get("data") or {}).get("createPost") or {}
        post = action.get("post") or {}
        if action.get("__typename") != "PostActionSuccess" or not post.get("id"):
            raise PushError("Buffer did not return a confirmed scheduling receipt.")
        if (post.get("status") != "scheduled" or post.get("channelId") != channel or
                stamp(datetime.fromisoformat(post.get("dueAt", ""))) != item["dueAt"]):
            raise PushError("Buffer returned an unexpected schedule. Inspect the Buffer queue before retrying.")
        return post["id"]


def discover(buffer, settings):
    try:
        if issue := credential_problem(settings):
            raise PushError(issue)
        rows = buffer.channels()
    except PushError as error:
        return ({
            service:{"id":settings[key],"schedulingType":"automatic","source":"fallback"}
            for service, key in FALLBACK.items() if settings.get(key)
        }, {"source":"fallback", "error":str(error), "available":[]})

    routes = {}
    for service in sorted(set(CHANNELS.values())):
        matches = [row for row in rows if row.get("service") == service and row.get("id") and
                   not any(row.get(key) for key in ("isDisconnected","isLocked","isQueuePaused"))]
        preferred = settings.get(FALLBACK.get(service, ""))
        chosen = next((row for row in matches if row["id"] == preferred), None)
        if chosen is None and len(matches) == 1:
            chosen = matches[0]
        if chosen is None:
            continue
        if (service, chosen.get("type")) in {("instagram","profile"),("facebook","group")}:
            continue
        routes[service] = {"id":chosen["id"],"schedulingType":"automatic","source":"api"}
    return routes, {"source":"api","available":sorted(routes)}


def run(path, settings, status, dry):
    rows = queue_data(path.read_bytes(), path.parent)[1]
    planned, excluded, errors = classify(rows, now())
    status.update(planned=planned, excluded=excluded, scheduled=[])
    buffer = Buffer(settings)
    routes, discovery = discover(buffer, settings)
    status["channelDiscovery"] = discovery
    prepared = {}
    ready = []
    status["needsChannel"] = []
    for item in planned:
        post_id = item["id"]
        try:
            if item["service"] in {"facebook", "instagram"}:
                missing_meta = [key for key in ("META_PAGE_ID", "META_IG_USER_ID", "META_PAGE_TOKEN") if not settings.get(key)]
                item["blocked"] = "waiting on Meta token" if missing_meta else "Use the dedicated Meta schedule path; Buffer is LinkedIn/Google only."
                if missing_meta and not dry:
                    write_receipt(path, post_id, rows[post_id], {"metaStatus":"waiting on Meta token", "scheduleNote":"Missing " + ", ".join(missing_meta), "_at":stamp(now())})
                status["needsChannel"].append(post_id)
                continue
            route = routes.get(item["service"])
            if discovery["source"] == "api" and item["service"] in {"facebook", "instagram"} and not route:
                status["needsChannel"].append(post_id)
                item["blocked"] = "Connect an automatic publishing channel in Buffer."
                if not dry:
                    write_receipt(path, post_id, rows[post_id], {
                        "status":"needs channel", "scheduleNote":item["blocked"], "_at":stamp(now()),
                    })
                continue
            text, media, missing = post_content(rows[post_id], path.parent)
            item.update(photoAttached=bool(media), photos=[path.name for path in media], missingPhotos=missing)
            reason = ""
            if item["service"] == "instagram" and not media:
                reason = "Instagram requires approved photo or video media."
            elif not route:
                reason = "No verified or fallback Buffer route for this service."
            if reason:
                item["blocked"] = reason
                errors.append(f"{post_id}: {reason}")
            else:
                item["route"] = route["source"]
                prepared[post_id] = (text, media, missing)
                ready.append(item)
        except PushError as error:
            item["blocked"] = str(error)
            errors.append(f"{post_id}: {error}")
    if issue := credential_problem(settings):
        errors.append(issue)
    elif discovery.get("error") == "Buffer returned HTTP 401.":
        errors.append("Buffer rejected authentication (HTTP 401). Check the personal key before scheduling.")
    if errors:
        status["planErrors"] = errors
        raise PushError("; ".join(errors))
    if dry:
        return

    journal_path = HERE / "receipts.json"
    journal = json.loads(journal_path.read_text("utf-8")) if journal_path.exists() else {}
    if any(entry.get("state") == "submitted" for entry in journal.values()):
        raise PushError("A previous Buffer request has an uncertain result. Reconcile receipts.json against the Buffer queue.")
    for item in ready:
        post_id = item["id"]
        try:
            row = queue_data(path.read_bytes(), path.parent)[1].get(post_id)
            if row != rows[post_id]:
                raise PushError("Queue row changed after the plan was read.")
            digest = hashlib.sha256(pack(row).encode("utf-8")).hexdigest()
            receipt = journal.get(post_id)
            if receipt:
                if digest != receipt["digest"]:
                    raise PushError("Approved content changed since the existing Buffer receipt.")
            else:
                text, media, missing = prepared[post_id]
                assets = [buffer.upload(source) for source in media]
                if queue_data(path.read_bytes(), path.parent)[1].get(post_id) != row or datetime.fromisoformat(item["dueAt"]) <= now():
                    raise PushError("Queue row or scheduling window changed before submitting.")
                journal[post_id] = {"state":"submitted","digest":digest,"dueAt":item["dueAt"]}
                state_write(journal_path, journal)
                if item["service"] == "instagram" and not assets:
                    raise PushError("Instagram requires approved photo or video media.")
                buffer_id = buffer.create(item, row, routes[item["service"]], text, assets)
                note = f"Scheduled in Buffer for {item['date']} {item['time']} Pacific ({item['channel']})."
                if missing:
                    note += " Scheduled as text because approved photo files were missing: " + ", ".join(missing) + "."
                receipt = {"state":"confirmed","digest":digest,"fields":{
                    "scheduledIn":buffer_id,
                    "scheduleNote":note,
                    "_at":stamp(now()),
                }}
                journal[post_id] = receipt
                state_write(journal_path, journal)
            write_receipt(path, post_id, row, receipt["fields"])
            status["scheduled"].append(post_id)
            log(f"Scheduled {post_id} for {item['dueAt']}.")
        except PushError as failure:
            raise PushError(f"{post_id}: {failure}") from None


def approved_website_posts(rows):
    for post_id, row in rows.items():
        if (row.get("status") == "approved" and not row.get("scheduledIn") and
                str(row.get("channel") or "").strip().casefold() in WEBSITE):
            yield post_id, row


def wordpress_request(url, settings, payload=None):
    credentials = settings["WP_USERNAME"] + ":" + settings["WP_APPLICATION_PASSWORD"]
    headers = {"Authorization":"Basic " + b64encode(credentials.encode()).decode("ascii"),
               "Content-Type":"application/json", "User-Agent":"OmniContentPush/1.0", "Accept":"application/json"}
    request = Request(url, data=None if payload is None else pack(payload).encode("utf-8"),
                      headers=headers, method="GET" if payload is None else "POST")
    try:
        with build_opener(NoRedirect()).open(request, timeout=35) as response:
            return json.load(response)
    except HTTPError as error:
        raise PushError(f"WordPress returned HTTP {error.code}.") from None
    except (URLError, ValueError):
        raise PushError("WordPress returned no verifiable response.") from None


def website_drafts(path, settings, status, dry):
    candidates = list(approved_website_posts(queue_data(path.read_bytes(), path.parent)[1]))
    status["websiteDrafts"] = [{"id":post_id, "date":row.get("date"), "channel":row.get("channel"),
                                "action":"WordPress draft"} for post_id, row in candidates]
    status["websiteDrafted"] = []
    if dry or not candidates:
        return
    if not all(settings[key] for key in ("WP_USERNAME", "WP_APPLICATION_PASSWORD", "META_PAGE_ID", "META_IG_USER_ID", "META_PAGE_TOKEN")):
        raise PushError("Add WP_USERNAME and WP_APPLICATION_PASSWORD to the private .env file.")
    for post_id, row in candidates:
        if not all(isinstance(row.get(key), str) and row[key].strip() for key in ("title", "body")):
            raise PushError(f"{post_id}: Approved website draft needs a title and body.")
        if queue_data(path.read_bytes(), path.parent)[1].get(post_id) != row:
            raise PushError(f"{post_id}: Queue row changed after planning.")
        slug = "omni-content-" + hashlib.sha256(post_id.encode()).hexdigest()[:24]
        query = urlencode({"slug":slug, "context":"edit", "status":"any", "_fields":"id,slug,status"})
        matches = wordpress_request(WP_POSTS + "?" + query, settings)
        if not isinstance(matches, list) or len(matches) > 1:
            raise PushError(f"{post_id}: Could not confirm the existing WordPress draft.")
        if matches:
            draft = matches[0]
        else:
            draft = wordpress_request(WP_POSTS, settings, {
                "status":"draft", "slug":slug, "title":row["title"], "content":row["body"],
            })
        if draft.get("status") != "draft" or not isinstance(draft.get("id"), int):
            raise PushError(f"{post_id}: WordPress did not confirm a draft.")
        site_id = draft["id"]
        write_receipt(path, post_id, row, {"status":"drafted on site", "scheduledIn":f"wordpress:{site_id}",
                                          "scheduleNote":"Draft in WordPress. Review in WordPress before publishing.",
                                          "_at":stamp(now())})
        status["websiteDrafted"].append(post_id)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--dry", action="store_true", help="Plan with read-only channel discovery and no uploads, schedules or queue writes.")
    mode.add_argument("--check-config", action="store_true", help="Check environment variables without requests.")
    mode.add_argument("--schedule", action="store_true", help="Schedule approved posts through Meta Business Suite (legacy task flag).")
    mode.add_argument("--schedule-meta", action="store_true", help="Schedule approved Facebook posts via Meta; report unsupported media/Instagram explicitly.")
    mode.add_argument("--draft-website", action="store_true", help="Create WordPress drafts for approved website content.")
    options = parser.parse_args()
    # R24: the existing Task Scheduler --schedule entry is Meta-only.
    if options.schedule:
        options.schedule_meta, options.schedule = True, False
    status = {"at":stamp(now()), "ok":False, "mode":"dry" if options.dry else "config" if options.check_config else "website" if options.draft_website else "meta" if options.schedule_meta else "schedule"}
    try:
        with exclusive_run():
            settings = load_settings(HERE / ".env")
            if options.check_config:
                if issue := credential_problem(settings):
                    raise PushError(issue)
            elif options.schedule_meta:
                import contentpush_meta35 as contentpush_meta
                contentpush_meta.run(sys.modules[__name__], QUEUE, settings, status, dry=False)
            elif options.draft_website:
                website_drafts(QUEUE, settings, status, dry=False)
            else:
                if options.dry:
                    website_drafts(QUEUE, settings, status, dry=True)
                    import contentpush_meta35 as contentpush_meta
                    contentpush_meta.run(sys.modules[__name__], QUEUE, settings, status, dry=True)
                run(QUEUE, settings, status, options.dry)
            status["ok"] = True
            log(f"{status['mode']} ok: {len(status.get('planned', []))} planned, {len(status.get('scheduled', []))} scheduled.")
    except Exception as error:
        status["error"] = str(error) if isinstance(error, PushError) else f"{type(error).__name__} while processing the content queue."
        log(f"{status['mode']} error: {status['error']}")
    state_write(HERE / "status.json", status)
    print(pack(status), file=sys.stdout if status["ok"] else sys.stderr)
    return 0 if status["ok"] else 1


if __name__ == "__main__":
    sys.exit(main())

