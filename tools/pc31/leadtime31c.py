"""Build the Lead Times board from SharePoint and read-only BuildOps data."""
# OMNI-SYNCED-IO-BOOTSTRAP-v1: scoped filesystem policy; args/exit remain native.
if __name__ == "__main__":
    import runpy as _omni_guard_runpy28
    _omni_guard_runpy28.run_path("C:/OmniAgent/common/synced_io_bootstrap.py")["guard_entrypoint"](__file__)
import argparse
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from copy import deepcopy
from decimal import Decimal, InvalidOperation
from datetime import date, datetime, timedelta, timezone
from html import escape
import json
import math
import os
from pathlib import Path
import re
import sys
import tempfile
# R31-PO-DESCRIPTIONS
sys.path.insert(0, "C:/OmniAgent/common")
from po_description31 import describe as describe_po31, publish_index as publish_po_index31
from urllib.parse import quote

import leadtime_buildops as buildops
import leadtime_needs as needs
import leadtime_qbo as qbo
import leadtime_mail as needs_mail
import leadtime_extract as extractor
from leadtime_sources import load_orders, needed_date, stable_id
from zoneinfo import ZoneInfo

HERE = Path(__file__).resolve().parent
NEEDS_SOURCE_BATCH_LIMIT = needs.SOURCE_BATCH_LIMIT

def needs_source_batch(records):
    return records[:NEEDS_SOURCE_BATCH_LIMIT], records[NEEDS_SOURCE_BATCH_LIMIT:]

TEST_RECIPIENT = "tcm@omnimechusa.com"
DIGEST_TO_CONSTRUCTION = "construction@omnimechusa.com"
DIGEST_TO_SERVICE = "service@omnimechusa.com"
BOARDS = {
    "construction": ("Lead Times", "Construction Lead Times", DIGEST_TO_CONSTRUCTION),
    "service": ("Service Lead Times", "Service Lead Times", DIGEST_TO_SERVICE),
}
THERMAL_PICKUP_ROW = "lt-wrap-2cd4185f41eca52"
CHECK_RECEIPT = "CHECK - PROBABLY RECEIVED"
CLOSED_RECEIPT = "JOB CLOSED - ASSUMED RECEIVED"
CLOSED_RECEIPT_STATES = {"closed", "complete", "completed", "work complete", "invoiced"}
ACTIVE_JOB_STATES = {"open", "active", "in progress", "ongoing", "scheduled", "dispatched",
                     "new", "on hold", "work in progress", "awarded", "approved", "pending",
                     "not started", "started", "bidding", "ready", "onhold", "inprogress",
                     "unassigned", "assigned", "quoted", "accepted", "draft", "unscheduled", "overdue"}
JOB_PREFIX = re.compile(r"^([A-Z]*\d{5,8}(?:-\d+)?)(?:\s+|$)", re.I)
SHOP_NUMBER = "26000"
# Non-billable jobs stay on the boards even when the PO is tagged Office/Overhead (Tom 12/8/26).
NON_BILLABLE_JOBS = {"26501", "26502", "26503", "26504"}
SERVICE_NON_BILLABLE = {"26503", "26504"}
SHOP_NAMES = {"shop", "service", "tools", "acucraft order"}
CLOSED_JOB = re.compile(r"clos|complet|cancel|archiv|lost|inactive|void", re.I)
ACTIVE_BILL = {"approved", "posted", "paid", "partially paid", "open", "unpaid"}
PROGRESS = {"CONFIRMED", "IN TRANSIT", "WILL CALL READY", "BACKORDERED"}
OPEN_PO = {"draft", "ordered", "partially fulfilled"}
MIGRATION = {
    "need": ("requested", "NOT ORDERED"),
    "wait": ("requested", "WAITING ON SUBMITTAL"),
    "ordered": ("ordered", "ORDERED - NO CONFIRMATION"),
    "ok": ("ordered", "CONFIRMED"),
    "hold": ("hold", "ON HOLD"),
}
OLD_STATUS = {
    "NOT ORDERED": MIGRATION["need"], "WAITING": MIGRATION["wait"],
    "CHECK": MIGRATION["need"], "ORDERED": MIGRATION["ordered"],
    "DELIVERED": ("delivered", "DELIVERED"), "CANCELLED": ("cancelled", "CANCELLED"),
}
OLD_STATUS.update({value[1]: value for value in MIGRATION.values()})
FIELDS = {
    "neededBy": "", "leadDays": None, "leadDaysDefault": False, "shipBuffer": 2, "orderBy": "",
    "orderByManual": False, "po": "", "poStatus": "", "orderedAt": "",
    "confirmedAt": "", "eta": "", "etaConfirmed": False, "etaHistory": [],
    "deliverTo": "", "receivingTech": "", "deliveredAt": "", "followUp": False,
    "notes": [], "snoozeUntil": "", "etaAskedAt": "",
}
RULE_LABEL = {
    "LATE_TO_ORDER": "Late to order",
    "PAST_DUE": "Delivery past due", "WILL_MISS_NEED_DATE": "ETA after needed date",
    "NO_CONFIRMATION": "No order confirmation", "NO_ETA": "Ask for ETA",
    "ASK_VENDOR": "No confirmation / no ETA",
    "FOLLOW_UP": "Follow up", "ORDER_WINDOW_CLOSING": "Order window closing",
    "DELIVERING_SOON": "Delivering soon", "TODAY": "Delivering today",
}


def timestamp():
    return datetime.now(timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z")


def as_date(value):
    try:
        return date.fromisoformat(str(value)[:10])
    except (TypeError, ValueError):
        return None


def pacific_date(value):
    try:
        instant = datetime.fromisoformat(str(value).replace("Z", "+00:00"))
        if instant.tzinfo:
            return instant.astimezone(ZoneInfo("America/Los_Angeles")).date()
    except (ValueError, OSError, KeyError):
        pass
    return as_date(value)


def iso(value):
    return value.isoformat() if value else ""


def add_business(day, count):
    step = 1 if count >= 0 else -1
    while count:
        day += timedelta(days=step)
        if day.weekday() < 5:
            count -= step
    return day


def parse_lead(value):
    value = str(value or "").strip().lower()
    if value in {"local stock", "same day"}:
        return 0
    if value == "prime":
        return 2
    if not re.fullmatch(r"\d+(?:\.\d+)?(?:\s*(?:to|[-–])\s*\d+(?:\.\d+)?)?\s*(?:business\s+)?(?:days?|weeks?)", value):
        return None
    upper = max(map(float, re.findall(r"\d+(?:\.\d+)?", value)))
    return math.ceil(upper * (5 if "week" in value else 1))


def normalized(value):
    return " ".join(str(value or "").casefold().split())


# One vendor, one name (Tom 12/8/26). Spelling, punctuation and Inc/LLC/Co are ignored automatically;
# short names BuildOps also uses get an explicit alias here. Key = vendor_key() of the alias.
VENDOR_NAMES = {
    "aci": "ACI Mechanical & HVAC Sales", "acimechanicalsales": "ACI Mechanical & HVAC Sales",
    "acimechanicalhvacsales": "ACI Mechanical & HVAC Sales",
    "thermal": "Thermal Supply, Inc.", "thermalsupply": "Thermal Supply, Inc.",
    "airtec": "Air Tec",
    "dorse": "Dorse & Company",
    "trane": "Trane U.S. INC.", "traneus": "Trane U.S. INC.",
}
VENDOR_SUFFIX = re.compile(r"\b(?:the|inc|incorporated|llc|co|company|corp|corporation|ltd)\b")


def vendor_key(value):
    text = re.sub(r"^\(\w\)\s*", "", normalized(value)).replace("&", " ")
    text = VENDOR_SUFFIX.sub(" ", re.sub(r"[^\w\s]", " ", text))
    return re.sub(r"[^a-z0-9]", "", text)


def canonical_vendor(value):
    name = " ".join(str(value or "").split())
    return VENDOR_NAMES.get(vendor_key(name), name) if name else ""


def pick(row, *keys):
    for key in keys:
        current = row
        for part in key.split("."):
            current = current.get(part) if isinstance(current, dict) else None
        if current not in (None, "", [], {}):
            return current
    return ""


def read_json(path, absent=None):
    if not path.exists() and absent is not None:
        return deepcopy(absent)
    return json.loads(path.read_text(encoding="utf-8-sig"))


def encode_json(value):
    return json.dumps(value, ensure_ascii=False, indent=1, allow_nan=False) + "\n"


def atomic_text(path, content, expected=None):
    """Replace once, then read back. Retry calculation if a concurrent edit won first."""
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", newline="", dir=path.parent,
                                     prefix=path.name + ".", suffix=".tmp", delete=False) as stream:
        stream.write(content)
        temporary = Path(stream.name)
    try:
        if expected is not None:
            current = path.read_bytes() if path.exists() else b""
            if current != expected:
                return False
        os.replace(temporary, path)
        if path.read_text(encoding="utf-8") != content.replace("\r\n", "\n"):
            raise RuntimeError(f"{path.name} failed read-back verification")
        return True
    finally:
        temporary.unlink(missing_ok=True)


def mutate_json(path, transform, absent=None):
    for _ in range(4):
        original = path.read_bytes() if path.exists() else b""
        source = json.loads(original.decode("utf-8-sig")) if original else deepcopy(absent)
        if source is None:
            raise FileNotFoundError(path)
        result = transform(deepcopy(source))
        if result == source:
            return result, False
        if atomic_text(path, encode_json(result), expected=original):
            return result, True
    raise RuntimeError(f"{path.name} changed repeatedly during this update")


def po_rows(data):
    docs = data.get("docs")
    rows = docs.values() if isinstance(docs, dict) else data.get("items", [])
    return [row for row in rows if isinstance(row, dict) and not row.get("_deleted")]


def job_number(row):
    match = JOB_PREFIX.match(str(row.get("job") or "").strip())
    number = str(row.get("jobId") or (match[1] if match else "")).strip()
    label = normalized(JOB_PREFIX.sub("", str(row.get("job") or "").strip()))
    return SHOP_NUMBER if number in {"25505", SHOP_NUMBER} or label in SHOP_NAMES else number


def canonical_job(row):
    number = job_number(row)
    if number == SHOP_NUMBER:
        return "26000 Shop"
    name = str(row.get("job") or "").strip()
    if number:
        # Jobs and service agreements may already carry their identifier, including legacy repeats.
        repeated = r"^(?:" + re.escape(number) + r"(?:\s+|$))+"
        name = re.sub(repeated, "", name, flags=re.I)
    return " ".join(filter(None, (number, JOB_PREFIX.sub("", name))))


def job_key(text):
    return " ".join(re.findall(r"[a-z0-9]+", normalized(text)))


def job_index(rows, directory=()):
    by_number = defaultdict(dict)
    for entry in [*directory, *rows]:
        number, label = job_number(entry), canonical_job(entry)
        name = job_key(JOB_PREFIX.sub("", label))
        if number and name:
            by_number[number].setdefault(label, (entry.get("sourceStatus") or "", entry.get("aliases") or []))
    return by_number


def resolve_job(row, directory):
    number, label = job_number(row), canonical_job(row)
    if number:
        choices = directory.get(number, {})
        if len(choices) == 1:
            label = next(iter(choices))
        return label, number
    name = job_key(label)
    if not name:
        return label, ""
    matches = []
    for candidate, choices in directory.items():
        for title, (status, aliases) in choices.items():
            names = [job_key(JOB_PREFIX.sub("", title)), *(job_key(a) for a in aliases)]
            exact = name in names
            substantial = len(name.replace(" ", "")) >= 4
            contains = substantial and any(" " + name + " " in " " + n + " " for n in names)
            if exact or contains:
                matches.append((candidate, title, not bool(CLOSED_JOB.search(status)), exact))
    if matches:
        priority = max((m[2], m[3]) for m in matches)
        preferred = {(m[0], m[1]) for m in matches if (m[2], m[3]) == priority}
        ids = {m[0] for m in preferred}
        if len(ids) == 1:
            chosen = sorted(preferred)[0]
            return chosen[1], chosen[0]
    return label, ""


def po_indexes(rows):
    by_number, by_pair = defaultdict(list), defaultdict(list)
    for row in rows:
        number = normalized(row.get("po"))
        job, vendor = job_number(row), vendor_key(canonical_vendor(row.get("vendor")))
        if not number:
            continue
        by_number[number].append(row)
        if job and re.fullmatch(r"\d+", number):
            by_number[f"{job}-{number}"].append(row)
        if job and vendor and normalized(row.get("status")) in OPEN_PO:
            by_pair[job, vendor].append(row)
    return by_number, by_pair


def match_po(item, indexes):
    number = normalized(item.get("po"))
    matches = indexes[0].get(number, [])
    return matches[0] if len(matches) == 1 else None


def default_days(item, _defaults=None):
    text = normalized(" ".join(str(item.get(field) or "") for field in ("category", "item", "detail")))
    vendor = normalized(item.get("vendor"))
    def has(pattern):
        return re.search(pattern, text, re.I)
    if has(r"\b(vrv|vrf|rtus?|roof[ -]?tops?|ervs?|chillers?|big equipment|large equipment)\b"):
        return 30
    if "quicktin" in vendor and has(r"\b(duct|ductwork|sheet metal|fab)\b") or has(r"\bquicktin\b.*\b(duct|ductwork|fab)\b"):
        return 10
    if has(r"\b(controls?|controls system|bms|bas|thermostats?|actuators?)\b"):
        return 15
    if has(r"\b(line[ -]?sets?|specialty (?:parts?|fittings?))\b"):
        return 5
    stock = has(r"\b(?:in[ -]stock|local stock|same day|stock (?:supply[ -]?house )?(?:parts?|fittings?)|supply[ -]?house stock)\b")
    nonstock = has(r"\b(?:not in stock|non[ -]?stock|out of stock|back[ -]?order(?:ed)?)\b")
    equipment = has(r"\b(daikin|goodman|mitsubishi|lochinvar|splits?|furnaces?|heat pumps?|water heaters?)\b") or re.search(r"\b(daikin|goodman|mitsubishi|lochinvar)\b", vendor)
    if stock and not nonstock:
        return None if equipment else 0
    if equipment:
        return 20
    return None


def decimal_quantity(value):
    try:
        qty = Decimal(str(value))
        return qty if qty.is_finite() and qty > 0 else None
    except InvalidOperation:
        return None


def bill_coverage(purchase, bills):
    """Use approved linked quantities and dates. Dollar totals alone do not prove coverage."""
    expected = {str(row["id"]): quantity for row in purchase.get("lines") or [] if row.get("id")
                and (quantity := decimal_quantity(pick(row, "quantity", "qty", "orderedQuantity")))}
    totals = defaultdict(Decimal)
    newest = None
    covered_on = None
    linked = False
    seen = set()
    for bill in sorted(bills, key=lambda r: pick(r, "billDate", "invoiceDate", "date") or ""):
        status = normalized(bill.get("status"))
        if status not in ACTIVE_BILL or bill.get("voidDate") or pick(bill, "audit.deletedDate", "deletedDate"):
            continue
        rows = bill.get("lines") or bill.get("lineItems") or []
        matching = [line for line in rows if str(line.get("purchaseOrderId") or bill.get("purchaseOrderId") or "") == str(purchase["id"])]
        if str(bill.get("purchaseOrderId") or "") != str(purchase["id"]) and not matching:
            continue
        if bill.get("id") in seen:
            continue
        if bill.get("id"):
            seen.add(bill["id"])
        linked = True
        when = as_date(pick(bill, "billDate", "invoiceDate", "date"))
        if not when:
            continue
        newest = max((d for d in (newest, when) if d))
        for line in matching:
            key = str(pick(line, "purchaseOrderLineId", "poLineId"))
            qty = decimal_quantity(pick(line, "quantity", "qty", "billedQuantity"))
            if key in expected and qty:
                totals[key] += qty
        if expected and all(totals.get(key, 0) >= qty for key, qty in expected.items()):
            covered_on = covered_on or when
    if covered_on:
        return "full", iso(covered_on)
    if totals:
        return "partial", iso(newest)
    return ("unverified" if linked else "none"), ""


def board_for(row):
    number = job_number(row).upper()
    if number in SERVICE_NON_BILLABLE:
        return "service"
    if re.fullmatch(r"2[56]\d{3}", number):
        return "construction"
    if re.fullmatch(r"9\d{6}(?:-\d+)?|SA[- ]?\d[\w-]*", number) or row.get("recordType") in {"job", "serviceVisit"}:
        return "service"
    return row.get("board") if row.get("board") in BOARDS else "construction"


def excluded_po(po):
    if job_number(po) in NON_BILLABLE_JOBS:
        return False
    if normalized(po.get("dept")) == "office/overhead":
        return True
    if "hasJobProject" in po:
        return po["hasJobProject"] is False
    return "dept" in po and not (po.get("jobId") or po.get("job"))


def exact_wrap_description(row, indexes, descriptions):
    reference = str(row.get("po") or "").strip()
    if not reference:
        label = re.fullmatch(r"PO\s+(.+)", str(row.get("job") or "").strip(), re.I)
        reference = label[1] if label else ""
    if not reference or indexes[0].get(normalized(reference)):
        return None
    matches = descriptions.get(reference, ())
    return matches[0] if len(matches) == 1 else None


def update_po_stage(item, po, today=None):
    state = normalized(po.get("status"))
    manual = item.get("manualStatus")
    # Keep the board's explicit Delivered/Cancelled choice until BuildOps has
    # itself advanced this PO to a terminal received/void state.
    if manual in {"delivered", "cancelled"}:
        buildops_terminal = state in {"fulfilled", "received", "void", "cancelled"}
        if not buildops_terminal:
            item["stage"] = manual
            item["status"] = "DELIVERED" if manual == "delivered" else "CANCELLED"
            item["deliveredAt"] = item.get("manualStatusAt") or item.get("deliveredAt") or "" if manual == "delivered" else ""
            if manual == "cancelled":
                item["cancelledAt"] = item.get("manualStatusAt") or item.get("cancelledAt") or ""
            item.pop("closedAssumed", None)
            return
        item.pop("manualStatus", None)
        item.pop("manualStatusAt", None)
        item.pop("manualStatusBy", None)
    qbo_coverage = po.get("qboCoverage")
    billed = qbo_coverage if qbo_coverage in {"full", "partial", "none"} else po.get("billCoverage") or "unavailable"
    bill_source = "qbo" if po.get("qboCoverage") in {"full", "partial", "none"} else "bill"
    job_state = normalized(po.get("sourceStatus"))
    item.pop("closedAssumed", None)
    if qbo_coverage in {"full", "partial", "none"}:
        item["qboPartial"] = qbo_coverage == "partial"
    if state == "void":
        item.update(stage="cancelled", status="CANCELLED", closeReason="BuildOps PO Void", deliveredAt="")
        item.pop("receiptSource", None)
        item.pop("qboPartial", None)
    elif billed == "full" or state == "fulfilled":
        if billed == "full":
            item.update(receiptSource=bill_source, deliveredAt=po.get("qboDate" if bill_source == "qbo" else "billDate") or "")
        else:
            item.update(receiptSource="fulfilled", deliveredAt=po.get("fulfilledAt") or po.get("updatedAt") or item.get("deliveredAt") or "")
        item.update(stage="delivered", status="DELIVERED")
    elif qbo_coverage in {None, "unavailable", "unverified"} and (
            item.get("receiptSource") == "qbo" or item.get("qboPartial")):
        return
    elif state in OPEN_PO and job_state in CLOSED_RECEIPT_STATES and qbo_coverage != "partial":
        item.update(stage="delivered", status=CLOSED_RECEIPT, closedAssumed=True,
                    deliveredAt=po.get("jobClosedAt") or "", receiptSource="jobClosed")
    elif billed == "unavailable" and item.get("receiptSource") in {"bill", "qbo"}:
        return
    else:
        status = item.get("status")
        item.update(stage="ordered", deliveredAt="", receivedAt="")
        item.pop("receiptSource", None)
        if billed == "partial" or state == "partially fulfilled":
            item["status"] = "PARTIAL"
        elif state in OPEN_PO and job_state in ACTIVE_JOB_STATES and (
                ordered := as_date(po.get("date") or item.get("orderedAt"))) and (
                today or date.today()) - ordered > timedelta(days=60):
            item["status"] = CHECK_RECEIPT
        elif status not in PROGRESS:
            item["status"] = "NOT RECEIVED"


def stage_status_requested(status):
    return status if status in {"NEEDS REVIEW", "NEEDS QUOTE", "PRICING", "WAITING ON SUBMITTAL", "READY TO ORDER"} else "NOT ORDERED"


def migrate(data, rows, now, today=None, defaults=None, directory=()):
    indexes = po_indexes(rows)
    reference = today or as_date(now) or date.today()
    names = job_index(rows, directory)
    for key, item in data["docs"].items():
        if key.startswith("lt-seed-"):
            if item != {"_deleted": True}:
                data["docs"][key] = {"_deleted": True}
                data["updatedAt"] = now
            continue
        if item.get("_deleted") or item.get("_mergedInto"):
            continue
        before = deepcopy(item)
        stage, status = MIGRATION.get(str(item.get("s", "")).lower(),
                                      OLD_STATUS.get(item.get("status"), MIGRATION["need"]))
        if not item.get("stage"):
            item["stage"], item["status"] = stage, status
        item.setdefault("status", status)
        if item.get("_by") and item["_by"] != "Lead Times PC" and (edited := as_date(item.get("_at"))):
            item["lastActivityAt"] = max(edited.isoformat(), item.get("lastActivityAt") or "")
        for field, value in FIELDS.items():
            item.setdefault(field, deepcopy(value))
        label, number = resolve_job(item, names)
        item.update(job=label, jobId=number, needsJobNumber=not bool(number))
        if not item["neededBy"]:
            for field in ("detail", "etaText", "note"):
                explicit = needed_date(item.get(field), reference)
                if explicit:
                    item["neededBy"] = explicit
                    break
        if item["stage"] == "delivered" and not item["deliveredAt"]:
            item["deliveredAt"] = item.get("receivedAt") or ""
        po = match_po(item, indexes)
        refs = [matches[0] for number in (item.get("poRefs") or [])
                if len(matches := indexes[0].get(normalized(number), [])) == 1]
        if po is None and len(refs) == 1 and not item.get("po"):
            po = refs[0]
        from_wrap = item.get("source") == "Wrap-up order"
        item["board"] = "construction" if from_wrap else board_for(po or item)
        linked = [po] if po else refs
        if linked and all(excluded_po(purchase) for purchase in linked):
            item.update(_deleted=True, _reason="admin/overhead", _at=now, _by="Lead Times PC")
            data["updatedAt"] = now
            continue
        if po:
            po_status = po.get("status") or ""
            item["po"] = item.get("po") or po["po"]
            item["canonicalPo"], item["poStatus"] = po["po"], po_status
            item["billCoverage"] = po.get("qboCoverage", "unavailable")
            item["orderedAt"] = po.get("date") or item["orderedAt"]
            if not item["neededBy"] and po.get("requiredBy"):
                item["neededBy"] = po["requiredBy"]
            if not item.get("vendor"):
                item["vendor"] = po.get("vendor") or ""
            if job_number(po):
                item.update(job=canonical_job(po), jobId=job_number(po), needsJobNumber=False)
            update_po_stage(item, po, reference)
            if key == THERMAL_PICKUP_ROW and qbo.number(po["po"]) == "1192" and job_number(po) == "25514":
                item.update(stage="ordered", status="WILL CALL READY", deliveredAt="", receivedAt="",
                            detail="2 special-order mixing boxes at Thermal Fife, no pickup set", owner="Tom")
                item.pop("receiptSource", None)
                item.pop("closedAssumed", None)
        elif item.get("po") or refs:
            item.pop("canonicalPo", None)
            item["poStatus"] = ""
            if not item.get("po") and len(refs) > 1:
                reference_dates = [p["date"] for p in refs if p.get("date")]
                item["orderedAt"] = min(reference_dates, default=item["orderedAt"])
                ids = {job_number(p) for p in refs if job_number(p)}
                if len(ids) == 1:
                    linked = next(p for p in refs if job_number(p))
                    item.update(job=canonical_job(linked), jobId=job_number(linked), needsJobNumber=False)
                outcomes = [{} for _ in refs]
                for outcome, purchase in zip(outcomes, refs):
                    update_po_stage(outcome, purchase, reference)
                if all(outcome.get("stage") == "delivered" for outcome in outcomes) and any(
                        outcome.get("closedAssumed") for outcome in outcomes):
                    item.update(stage="delivered", status=CLOSED_RECEIPT, receiptSource="jobClosed", closedAssumed=True,
                                deliveredAt=max((outcome.get("deliveredAt") or "" for outcome in outcomes), default=""))
                elif all(outcome.get("status") == CHECK_RECEIPT for outcome in outcomes):
                    item.update(stage="ordered", status=CHECK_RECEIPT, deliveredAt="")
                    item.pop("receiptSource", None)
                    item.pop("closedAssumed", None)
                elif all(outcome.get("stage") == "delivered" for outcome in outcomes):
                    sources = {outcome.get("receiptSource") for outcome in outcomes}
                    source = "qbo" if sources == {"qbo"} else "bill" if sources == {"bill"} else "fulfilled"
                    item.update(stage="delivered", status="DELIVERED", receiptSource=source,
                                deliveredAt=max((outcome.get("deliveredAt") or "" for outcome in outcomes), default=""))
                elif all(normalized(p["status"]) == "void" for p in refs):
                    item.update(stage="cancelled", status="CANCELLED", deliveredAt="")
                    item.pop("receiptSource", None)
                elif any(outcome.get("status") == "PARTIAL" or outcome.get("stage") == "delivered" for outcome in outcomes):
                    item.update(stage="ordered", status="PARTIAL", deliveredAt="")
                    item.pop("receiptSource", None)
                else:
                    update_po_stage(item, {})
            else:
                update_po_stage(item, {})
        else:
            item.update(stage="requested", status=stage_status_requested(item["status"]), deliveredAt="")
            item.pop("receiptSource", None)
        if item.get("receiptSource") == "qbo":
            item["receivedBy"] = "qbo"
        else:
            item.pop("receivedBy", None)
        if item.get("receiptSource") != "jobClosed":
            item.pop("closedAssumed", None)
        item.pop("draftAlertPrimary", None)
        if item.get("leadDays") in (None, ""):
            explicit = parse_lead(item.get("lead"))
            category = " ".join(filter(None, (item.get("category"), po.get("desc") if po else None)))
            inferred = default_days({**item, "category": category}) if explicit is None else None
            item.update(leadDays=explicit if explicit is not None else inferred,
                        leadDaysDefault=inferred is not None)
        need = as_date(item.get("neededBy"))
        lead, buffer = item.get("leadDays"), item.get("shipBuffer")
        if not item["orderByManual"]:
            item["orderBy"] = iso(add_business(need, -(lead + buffer))) if (
                need and type(lead) is int and type(buffer) is int and 0 <= lead <= 1000 and 0 <= buffer <= 100) else ""
        if item.get("vendor"):
            item["vendor"] = canonical_vendor(item["vendor"])
        if before != item:
            item["_at"] = now
            item["_by"] = "Lead Times PC"
            data["updatedAt"] = now
    return data


def canonical_po(item, indexes):
    raw = normalized(item.get("po"))
    matches = indexes[0].get(raw, [])
    return normalized(matches[0]["po"]) if len(matches) == 1 else raw


def row_preference(entry):
    key, item = entry
    return (item.get("_by") == "Lead Times PC", item.get("source") == "BuildOps PO",
            item.get("stage") in {"cancelled", "delivered"}, key)


def merge_wrap_duplicate(data, loser_id, winner_id, now):
    if not loser_id or loser_id == winner_id:
        return
    docs = data["docs"]
    loser, winner = docs[loser_id], docs[winner_id]
    from leadtime_asked27 import preserve_asked
    previous_asked = {field: winner.get(field) for field in ("etaAskedAt", "etaAskedBy", "etaAskedDay")}
    for field in ("detail", "neededBy", "lead", "leadDays", "leadDaysDefault", "eta", "owner", "vendor",
                  "po", "poRefs", "notes", "note", "deliverTo", "receivingTech", "confirmedAt", "followUp", "etaAskedAt", "orderedAt"):
        if field in loser and winner.get(field) in (None, "", []):
            winner[field] = deepcopy(loser[field])
    for item in (loser, winner):
        if item.get("_by") and item["_by"] != "Lead Times PC" and (edited := as_date(item.get("_at"))):
            winner["lastActivityAt"] = max(edited.isoformat(), winner.get("lastActivityAt") or "")
    if loser.get("leadDays") is not None and (winner.get("leadDays") is None or
            (winner.get("leadDaysDefault") and not loser.get("leadDaysDefault"))):
        winner.update(leadDays=loser["leadDays"], leadDaysDefault=bool(loser.get("leadDaysDefault")))
    preserve_asked(winner, loser, previous_asked)
    if loser.get("orderByManual") and not winner.get("orderByManual"):
        winner.update(orderByManual=True, orderBy=loser.get("orderBy"))
    loser.update(_deleted=True, _mergedInto=winner_id, _at=now, _by="Lead Times PC")
    winner.update(_at=now, _by="Lead Times PC")
    data["updatedAt"] = now


def merge_duplicates(data, indexes, now):
    docs = data["docs"]
    for by_po in (True, False):
        groups = defaultdict(list)
        for key, item in docs.items():
            if item.get("_deleted"):
                continue
            if by_po:
                identity = canonical_po(item, indexes)
            else:
                identity = (job_number(item), normalized(item.get("vendor")), normalized(item.get("item")))
                if not all(identity) or re.fullmatch(r"po [\d-]+", identity[-1]):
                    continue
            if identity:
                groups[(item.get("board") or "construction", identity)].append((key, item))
        for group in groups.values():
            if len(group) < 2:
                continue
            winner = min(group, key=row_preference)[0]
            for key, _ in group:
                if key != winner:
                    merge_wrap_duplicate(data, key, winner, now)
    for item in docs.values():
        target = item.get("_mergedInto")
        seen = set()
        while target and target not in seen and docs.get(target, {}).get("_mergedInto"):
            seen.add(target)
            target = docs[target]["_mergedInto"]
        if target and item.get("_mergedInto") != target:
            item["_mergedInto"] = target


def reconcile(data, purchase_orders, wrap_rows, wrap_source, today, now, defaults=None, directory=()):
    """Upsert source records, preserving manual fields on the surviving record."""
    docs = data["docs"]
    indexes, names = po_indexes(purchase_orders), job_index(purchase_orders, directory)
    descriptions = defaultdict(list)
    for purchase in purchase_orders:
        description = str(purchase.get("desc") or "").strip()
        if description:
            descriptions[description].append(purchase)
    for row in wrap_rows:
        if not row.get("item") or not row.get("job"):
            continue
        key = stable_id(row)
        old = docs.get(key)
        if old and old.get("_deleted"):
            continue
        alias = exact_wrap_description(row, indexes, descriptions)
        if alias:
            row = {**row, "po":alias["po"], "poRefs":[alias["po"]], "job":canonical_job(alias),
                   "jobId":job_number(alias)}
        label, number = resolve_job(row, names)
        row = {**row, "job": label, "jobId": number}
        fields = {field: row[field] for field in ("item", "job", "jobId", "po", "poRefs", "vendor", "owner", "detail",
                                                  "lead", "neededBy", "eta", "leadDays", "category") if row.get(field) not in (None, "", [])}
        if old is None:
            stage, status = MIGRATION.get(normalized(row.get("s")), MIGRATION["need"])
            docs[key] = {**fields, "source": "Wrap-up order", "s": row.get("s") or "need",
                         "stage": stage, "status": status, "addedAt": now, "_at": now, "_by": "Lead Times PC"}
            data["updatedAt"] = now
        else:
            update = {field: value for field, value in fields.items() if old.get(field) in (None, "", []) and old.get(field) != value}
            if alias and old.get("po") != alias["po"]:
                update.update(po=alias["po"], poRefs=[alias["po"]])
            if old.get("detail") != fields.get("detail") and fields.get("detail"):
                update["detail"] = fields["detail"]
            if update:
                old.update(update, _at=now, _by="Lead Times PC")
                data["updatedAt"] = now
    migrate(data, purchase_orders, now, today, defaults, directory)
    links = {(item["canonicalPo"], item["board"]) for item in docs.values()
             if not item.get("_deleted") and item.get("canonicalPo")}
    for item in docs.values():
        if item.get("_deleted"):
            continue
        for number in item.get("poRefs") or []:
            matches = indexes[0].get(normalized(number), [])
            if len(matches) == 1:
                links.add((matches[0]["po"], item["board"]))
    for po in purchase_orders:
        number = po.get("po")
        state = normalized(po.get("status"))
        billed_date = as_date(po.get("qboDate"))
        recent_receipt = (po.get("qboCoverage") == "full" and billed_date is not None
                          and today - timedelta(days=14) <= billed_date <= today)
        if not number or excluded_po(po) or (state not in OPEN_PO and (state != "fulfilled" or not recent_receipt)):
            continue
        if (number, board_for(po)) in links:
            continue
        key = "lt-bo-" + quote(str(number), safe="-")
        if key in docs:
            continue
        stage, status = "ordered", "NOT RECEIVED"
        docs[key] = {
            "stage": stage, "status": status, "s": "need" if stage == "requested" else "ordered",
            "job": canonical_job(po), "jobId": job_number(po), "vendor": po.get("vendor") or "",
            "item": po.get("poDescriptionFull") or po.get("desc") or ("PO " + str(number)), "po": number,
            **{k:po[k] for k in ("poDescription", "poDescriptionFull", "poLines", "poDescriptionSource", "poDescriptionMissingReason") if k in po},
            "poStatus": po.get("status"), "canonicalPo": number, "orderedAt": po.get("date") or "",
            "source": "BuildOps PO", "addedAt": now, "_at": now, "_by": "Lead Times PC",
        }
        data["updatedAt"] = now
    migrate(data, purchase_orders, now, today, defaults, directory)
    merge_duplicates(data, indexes, now)
    migrate(data, purchase_orders, now, today, defaults, directory)
    if data.get("sourceWrapup") != wrap_source:
        data["sourceWrapup"], data["updatedAt"] = wrap_source, now
    return data


def get_catalog(endpoint):
    try:
        return buildops.pageall(endpoint)
    except (OSError, RuntimeError, ValueError):
        return None


def refresh_po(path, directory_path, now):
    endpoints = ("purchase-orders", "jobs", "projects")
    with ThreadPoolExecutor(max_workers=len(endpoints)) as pool:
        purchases, jobs, projects = pool.map(get_catalog, endpoints)
    if purchases is None:
        raise RuntimeError("BuildOps purchase orders unavailable")
    if jobs is None or projects is None:
        raise RuntimeError("BuildOps job directory unavailable")
    # R31c: exact web-UI line source, GET only, with a local last-good cache.
    from po_contents31c import enrich as enrich_po_contents31c
    purchases, po_line_status31c = enrich_po_contents31c(purchases)
    publish_po_index31(purchases, Path(path).parent.parent / "operations", now)
    names = {}
    for rows, number_keys, record_type in ((projects, ("number", "projectNumber"), "project"),
                                           (jobs, ("customIdentifier", "jobNumber"), "job")):
        for row in rows:
            if pick(row, "audit.deletedDate", "deletedDate"):
                continue
            number = str(pick(row, *number_keys)).strip()
            if not JOB_PREFIX.fullmatch(number):
                alternate = str(pick(row, "jobNumber", "number")).strip()
                number = alternate if JOB_PREFIX.fullmatch(alternate) else ""
            name = str(pick(row, "name", "projectName", "jobName", "customerPropertyName", "customerName")).strip()
            status = str(pick(row, "status"))
            if row.get("id") and number and name:
                entry = {"jobId": number, "job": name, "sourceStatus": status, "recordType": record_type,
                         "jobClosedAt": iso(as_date(pick(row, "closedAt", "closedDate", "completedAt",
                                                        "completedDate", "dateCompleted", "invoicedAt",
                                                        "invoicedDate", "statusUpdatedAt"))),
                         "aliases": [value for key in ("customerName", "customerPropertyName")
                                     if isinstance(value := row.get(key), str) and value and value != name]}
                names[row["id"]] = {**entry, "job": canonical_job(entry), "jobId": job_number(entry)}
    directory = list(names.values())
    if directory != read_json(directory_path, []):
        atomic_text(directory_path, encode_json(directory))
    items = []
    for row in purchases:
        status = str(pick(row, "status", "purchaseOrderStatus", "poStatus"))
        ordered = as_date(pick(row, "dateOfPurchase", "dateAdded"))
        total = pick(row, "totalCost", "totalAmount", "total", "subtotal")
        number = str(pick(row, "poNumber", "customIdentifier", "id"))
        raw = names.get(row.get("projectId")) or names.get(row.get("jobId")) or {
            "job": str(pick(row, "shipToName")),
            "jobId": str(pick(row, "serviceAgreementVisitNumber", "jobNumber", "projectNumber")),
            "recordType": "serviceVisit" if pick(row, "serviceAgreementVisitId", "serviceAgreementId", "visitId") and not row.get("projectId") else
                          "job" if row.get("jobId") and not row.get("projectId") else "",
        }
        items.append({
            "po": number, "sourcePoId": row.get("id"),
            **describe_po31(row),
            "vendor": pick(row, "vendorName", "vendor.name", "vendor.vendorName"),
            "job": canonical_job(raw), "jobId": job_number(raw), "sourceStatus": raw.get("sourceStatus", ""),
            "board": board_for(raw), "recordType": raw.get("recordType", ""), "jobClosedAt": raw.get("jobClosedAt", ""),
            "status": status, "date": iso(ordered),
            "updatedAt": iso(as_date(pick(row, "audit.lastUpdateDate", "audit.lastUpdatedDate", "audit.lastUpdatedDateTime", "updatedAt"))),
            "fulfilledAt": iso(as_date(pick(row, "fulfilledAt", "dateFulfilled"))),
            "needBy": iso(as_date(pick(row, "requiredByDate", "expectedByDate"))),
            "requiredBy": iso(as_date(pick(row, "requiredByDate"))),
            "expectedBy": iso(as_date(pick(row, "expectedByDate"))),
            "desc": str(pick(row, "description", "memo", "notes", "title"))[:200],
            "total": total if type(total) in (int, float) else None, "dept": pick(row, "departmentName"),
            "hasJobProject": bool(pick(row, "projectId", "jobId", "projectNumber", "jobNumber",
                                      "serviceAgreementVisitId", "serviceAgreementId", "visitId",
                                      "serviceAgreementVisitNumber")),
        })
    return update_po(path, items, now)


def update_po(path, rows, now):
    def update(data):
        previous = data.get("docs", {})
        docs = {}
        for row in rows:
            if not row.get("po"):
                continue
            key = str(row["po"])
            old = previous.get(key, {})
            if old.get("_deleted"):
                docs[key] = old
            else:
                fields = {**old, **row}
                fields["_at"] = old.get("_at", now) if fields == old else now
                docs[key] = fields
        for key, old in previous.items():
            if key not in docs:
                docs[key] = old if old.get("_deleted") else {"_deleted": True, "_at": now}
        # Older consumers still read the original array projection.
        legacy = [row for row in rows if normalized(row.get("status")) in {"ordered", "partially fulfilled"}]
        legacy.sort(key=lambda row: row.get("date") or "", reverse=True)
        result = {**data, "source": "BuildOps purchase orders (read only)",
                  "docs": docs, "items": legacy}
        result.pop("days", None)
        # This timestamp records a successful live pull, even when catalog rows
        # are byte-for-byte unchanged; status and the board use it as freshness.
        result["updatedAt"] = now
        return result
    return mutate_json(path, update, {"docs": {}, "items": []})


def active_rules(item, today):
    if item.get("_deleted") or item.get("_mergedInto") or item.get("status") == "NEEDS REVIEW":
        return
    stage = item.get("stage")
    needed, order_by, eta, ordered = map(as_date, (item.get("neededBy"), item.get("orderBy"), item.get("eta"), item.get("orderedAt")))
    if stage not in {"requested", "ordered"} or item.get("deliveredAt"):
        return
    requested, placed = stage == "requested", stage == "ordered"
    if requested and ((needed and needed < today) or (order_by and order_by < today)):
        yield "LATE_TO_ORDER", "red", order_by if order_by and order_by < today else needed
    if placed and eta and eta < today:
        yield "PAST_DUE", "red", eta
    if eta and needed and eta > needed:
        yield "WILL_MISS_NEED_DATE", "red", eta
    if placed and ordered and today >= add_business(ordered, 2):
        no_confirmation = not item.get("confirmedAt")
        no_eta = not eta and bool(item.get("po") or item.get("poRefs"))
        if no_confirmation and no_eta:
            yield "ASK_VENDOR", "amber", ordered
        elif no_confirmation:
            yield "NO_CONFIRMATION", "amber", ordered
        elif no_eta:
            yield "NO_ETA", "amber", ordered
    if item.get("followUp") or item.get("status") == "BACKORDERED":
        fixed = ordered or as_date(item.get("addedAt")) or date(1970, 1, 1)
        yield "FOLLOW_UP", "amber", fixed
    if requested and order_by and today <= order_by <= add_business(today, 3):
        yield "ORDER_WINDOW_CLOSING", "amber", order_by
    if placed and eta == today:
        yield "TODAY", "green", eta
    if placed and eta and today < eta <= add_business(today, 3):
        yield "DELIVERING_SOON", "green", eta


def alert_docs(data, items, today, now):
    docs = data["docs"]
    active = set()
    for item_id, item in items["docs"].items():
        for rule, severity, argument in active_rules(item, today):
            key = f"{item_id}|{rule}|{argument.isoformat()}"
            active.add(key)
            old = docs.get(key, {})
            new = {**old, "itemId": item_id, "rule": rule, "severity": severity,
                   "date": argument.isoformat(), "cleared": False, "board": item.get("board") or "construction"}
            if not old or old.get("cleared"):
                new["openedAt"] = now
                new.pop("clearedAt", None)
            if new != old:
                docs[key] = {**new, "_at": now}
                data["updatedAt"] = now
    for key, alert in docs.items():
        if key not in active and not alert.get("cleared") and not alert.get("_deleted"):
            alert.update(cleared=True, clearedAt=now, _at=now)
            data["updatedAt"] = now
    return data


def mail_selection(alerts, items, today, mode, state, board="construction"):
    day = today.isoformat()
    active = [(key, alert) for key, alert in alerts["docs"].items()
              if not alert.get("cleared") and not alert.get("_deleted")
              and (alert.get("board") or "construction") == board
              and items["docs"].get(alert["itemId"], {}).get("status") != CHECK_RECEIPT]
    red = {key for key, a in active if a["severity"] == "red"}
    if mode == "afternoon":
        if state.get("day") != day or "morningRed" not in state:
            return [], red
        new_red = red - set(state["morningRed"]) - set(state.get("afternoonRed", []))
        return [(key, a) for key, a in active if key in new_red], red
    if mode != "morning" or (state.get("day") == day and state.get("morningSent")):
        return [], red
    selected = []
    for key, alert in active:
        item = items["docs"].get(alert["itemId"], {})
        asked = pacific_date(item.get("etaAskedAt"))
        if asked and today < add_business(asked, 2):
            if alert["rule"] == "NO_ETA":
                continue
            if alert["rule"] == "ASK_VENDOR":
                alert = {**alert, "rule":"NO_CONFIRMATION"}
        snooze = as_date(item.get("snoozeUntil"))
        if alert["severity"] != "red" and snooze and today < snooze:
            continue
        if alert["rule"] == "DELIVERING_SOON" and key in state.get("deliveringSoon", []):
            continue
        selected.append((key, alert))
    return selected, red


def vendor_groups(selected, items, today):
    groups = {}
    for _, alert in selected:
        if alert["severity"] != "amber":
            continue
        item = items["docs"].get(alert["itemId"], {})
        vendor = canonical_vendor(item.get("vendor")) or "Unassigned vendor"
        group = groups.setdefault(vendor_key(vendor), {"vendor": vendor, "pos": set(), "requests": set(),
                                                      "jobs": set(), "oldest": None})
        pos = item.get("poRefs") or [item.get("canonicalPo") or item.get("po")]
        numbers = {qbo.number(po) or normalized(po) for po in pos if po}
        group["pos"].update(numbers)
        if not numbers:
            group["requests"].add(alert["itemId"])
        if job := item.get("job"):
            group["jobs"].add(str(job))
        if ordered := as_date(item.get("orderedAt")) or (as_date(alert["date"]) if numbers else None):
            age = max(0, (today - ordered).days)
            group["oldest"] = max(group["oldest"] or 0, age)
    return sorted(groups.values(), key=lambda group: (-(group["oldest"] or 0), normalized(group["vendor"])))


# --- Email digest (Rev H layout, 12/8/26): Outlook-safe tables, inline styles, ASCII-only entities.
MAIL_GREEN, MAIL_NEON, MAIL_INK, MAIL_GRAY = "#105132", "#69F000", "#14251C", "#5F6B66"
MAIL_LINE, MAIL_SOFT = "#E3E8E5", "#F4F7F5"
MAIL_RED, MAIL_RED_BG, MAIL_AMBER, MAIL_AMBER_BG = "#B42318", "#FDECEA", "#B54708", "#FFF4E5"
MAIL_OK, MAIL_OK_BG = "#1B7F3B", "#E8F5EC"
MAIL_FONT = "font-family:Segoe UI,Arial,Helvetica,sans-serif"


def mail_day(value):
    day = as_date(value) if not isinstance(value, date) else value
    return f"{day:%a} {day.month}/{day.day}" if day else "&mdash;"


def mail_days(count):
    return f"{count} day" + ("" if count == 1 else "s")


def mail_job(job):
    text = " ".join(str(job or "").split())
    match = JOB_PREFIX.match(text)
    if match:
        return escape(match.group(1)), escape(text[match.end():].strip())
    return "", escape(text) or "No job"


def mail_po(item):
    refs = item.get("poRefs") or [item.get("canonicalPo") or item.get("po")]
    refs = [str(ref) for ref in refs if ref]
    return ("PO " + ", ".join(escape(ref) for ref in refs)) if refs else ""


def mail_button(href, label, solid=True):
    style = (f"background:{MAIL_GREEN};color:#ffffff;border:1px solid {MAIL_GREEN}" if solid
             else f"background:#ffffff;color:{MAIL_GREEN};border:1px solid {MAIL_GREEN}")
    return (f"<a class='btn' href='{escape(href, quote=True)}' style='display:inline-block;{style};{MAIL_FONT};font-size:13px;"
            f"font-weight:600;text-decoration:none;padding:7px 10px;border-radius:4px;white-space:nowrap'>{label}</a>")


def mail_pill(text, color, background):
    return (f"<span style='display:inline-block;background:{background};color:{color};font-size:12px;font-weight:600;"
            f"padding:3px 8px;border-radius:10px;margin:0 4px 4px 0'>{text}</span>")


def mail_reason(alert, today):
    day = as_date(alert["date"])
    late = (today - day).days if day else 0
    rule = alert["rule"]
    if rule == "PAST_DUE":
        return f"Past due &middot; ETA was {mail_day(day)}" + (f" ({mail_days(late)} late)" if late > 0 else "")
    if rule == "LATE_TO_ORDER":
        return f"Not ordered &middot; order-by was {mail_day(day)}" + (f" ({mail_days(late)} late)" if late > 0 else "")
    if rule == "WILL_MISS_NEED_DATE":
        return f"ETA {mail_day(day)} is after the need date"
    if rule == "TODAY":
        return "Delivering today"
    if rule == "DELIVERING_SOON":
        return f"Delivering {mail_day(day)}"
    return escape(RULE_LABEL.get(rule, rule))


def mail_section(title, note, count, accent, body):
    badge = (f"<span style='display:inline-block;background:{accent};color:#ffffff;font-size:12px;font-weight:700;"
             f"padding:2px 8px;border-radius:10px;margin-left:8px;vertical-align:2px'>{count}</span>") if count else ""
    return (f"<tr><td class='px' style='padding:26px 24px 10px 24px'>"
            f"<table role='presentation' width='100%' cellpadding='0' cellspacing='0' border='0'><tr>"
            f"<td style='border-left:4px solid {accent};padding:2px 0 2px 10px;{MAIL_FONT}'>"
            f"<div style='font-size:16px;font-weight:700;color:{MAIL_INK}'>{title}{badge}</div>"
            f"<div style='font-size:13px;color:{MAIL_GRAY};padding-top:2px'>{note}</div></td></tr></table></td></tr>"
            f"<tr><td class='px' style='padding:0 24px'>{body}</td></tr>")


def build_email(selected, items, today, board_url, board="construction", source_notice=""):
    red_items = defaultdict(list)
    delivery_rows = defaultdict(list)
    board_url = board_url.rstrip("#")
    for _, alert in selected:
        if alert["severity"] == "red":
            red_items[alert["itemId"]].append(alert)
        elif alert["severity"] == "green":
            delivery_rows[alert["rule"]].append(alert)
    groups = vendor_groups(selected, items, today)

    def row_link(item_id):
        link = board_url + "#leadtime=" + quote(item_id, safe="")
        return link + "&board=service" if board == "service" else link

    def item_card(item_id, alerts, accent, pill_color, pill_bg):
        item = items["docs"].get(item_id, {})
        number, name = mail_job(item.get("job"))
        job_line = (f"<span style='color:{MAIL_GRAY};font-weight:600'>{number}</span>&nbsp; " if number else "") + name
        detail = " &middot; ".join(x for x in (escape(str(item.get("item") or "Item not named")),
                                               escape(str(item.get("vendor") or "No vendor")), mail_po(item)) if x)
        owner = item.get("owner")
        owner_html = (f"<span style='color:{MAIL_GRAY}'>Owner: <b style='color:{MAIL_INK}'>{escape(str(owner))}</b></span>"
                      if owner else f"<span style='color:{MAIL_AMBER};font-weight:600'>No owner</span>")
        pills = "".join(mail_pill(mail_reason(a, today), pill_color, pill_bg) for a in alerts)
        return (f"<table role='presentation' width='100%' cellpadding='0' cellspacing='0' border='0' "
                f"style='border:1px solid {MAIL_LINE};border-left:4px solid {accent};border-radius:4px;margin:0 0 10px 0'><tr>"
                f"<td style='padding:12px 14px;{MAIL_FONT};font-size:14px;color:{MAIL_INK}'>"
                f"<div style='font-size:15px;font-weight:700;line-height:20px'>{job_line}</div>"
                f"<div style='color:{MAIL_GRAY};font-size:13px;line-height:19px;padding:2px 0 8px 0'>{detail}</div>"
                f"<div>{pills}</div><div style='font-size:12px;padding-top:2px'>{owner_html}</div></td>"
                f"<td width='90' align='right' valign='middle' style='padding:12px 14px 12px 0'>"
                f"{mail_button(row_link(item_id), 'Open row')}</td></tr></table>")

    # Red: worst first (most days late), then job.
    def red_sort(entry):
        _, alerts = entry
        oldest = min((as_date(a["date"]) or today for a in alerts), default=today)
        return (oldest, str(items["docs"].get(entry[0], {}).get("job") or ""))
    red_cards = [item_card(i, a, MAIL_RED, MAIL_RED, MAIL_RED_BG) for i, a in sorted(red_items.items(), key=red_sort)]

    amber_rows = []
    for index, group in enumerate(groups):
        link = board_url + "#board=" + board + "&vendor=" + quote(group["vendor"], safe="")
        count = str(len(group["pos"]))
        extra = f"<div style='font-size:11px;color:{MAIL_GRAY}'>+{len(group['requests'])} requests</div>" if group["requests"] else ""
        oldest = group["oldest"]
        age_color = MAIL_RED if (oldest or 0) >= 60 else MAIL_AMBER if (oldest or 0) >= 14 else MAIL_INK
        age = "&mdash;" if oldest is None else f"{oldest}<span style='font-size:11px;font-weight:400'>&nbsp;d</span>"
        jobs = sorted(group["jobs"], key=normalized)
        job_text = "<br>".join(f"<b style='font-weight:600;color:{MAIL_INK}'>{n}</b> {t}" if n else t
                               for n, t in map(mail_job, jobs)) or "No job"
        shade = MAIL_SOFT if index % 2 else "#ffffff"
        amber_rows.append(
            f"<tr style='background:{shade}'>"
            f"<td valign='top' style='padding:11px 12px;border-top:1px solid {MAIL_LINE};{MAIL_FONT}'>"
            f"<div style='font-size:14px;font-weight:700;color:{MAIL_INK};overflow-wrap:anywhere;word-break:break-word'>{escape(group['vendor'])}</div>"
            f"<div style='font-size:12px;line-height:17px;color:{MAIL_GRAY};padding-top:3px'>{job_text}</div></td>"
            f"<td valign='top' align='center' style='padding:11px 4px;border-top:1px solid {MAIL_LINE};{MAIL_FONT};"
            f"font-size:16px;font-weight:700;color:{MAIL_INK}'>{count}{extra}</td>"
            f"<td valign='top' align='center' style='padding:11px 4px;border-top:1px solid {MAIL_LINE};{MAIL_FONT};"
            f"font-size:16px;font-weight:700;color:{age_color}'>{age}</td>"
            f"<td valign='top' align='right' style='padding:9px 10px 9px 4px;border-top:1px solid {MAIL_LINE}'>"
            f"{mail_button(link, 'Open vendor', solid=False)}</td></tr>")
    head_style = f"padding:8px 12px;{MAIL_FONT};font-size:11px;font-weight:700;letter-spacing:.6px;color:{MAIL_GRAY};text-transform:uppercase"
    amber_table = (f"<table role='presentation' width='100%' cellpadding='0' cellspacing='0' border='0' "
                   f"style='border:1px solid {MAIL_LINE};border-radius:4px;border-collapse:separate'>"
                   f"<tr style='background:{MAIL_SOFT}'><td style='{head_style}'>Vendor &amp; jobs</td>"
                   f"<td align='center' width='48' style='{head_style}'>POs</td>"
                   f"<td align='center' width='64' style='{head_style}'>Oldest</td><td style='{head_style}'></td></tr>"
                   + "".join(amber_rows) + "</table>")

    past_due = sum(any(alert["rule"] == "PAST_DUE" for alert in group) for group in red_items.values())
    to_chase = sum(len(group["pos"]) + len(group["requests"]) for group in groups)
    prefix, heading, _ = BOARDS[board]
    subject = f"{prefix} - {past_due} past due, {to_chase} to chase - {today:%a} {today.month}/{today.day}"

    today_rows = [item_card(a["itemId"], [a], MAIL_OK, MAIL_OK, MAIL_OK_BG) for a in delivery_rows["TODAY"]]
    soon_rows = [item_card(a["itemId"], [a], MAIL_OK, MAIL_OK, MAIL_OK_BG)
                 for a in sorted(delivery_rows["DELIVERING_SOON"], key=lambda a: a["date"])]

    def stat(value, label, color):
        shade = color if value else "#9AA5A0"
        return (f"<td width='25%' align='center' style='padding:14px 6px;border-right:1px solid {MAIL_LINE};{MAIL_FONT}'>"
                f"<div style='font-size:26px;line-height:30px;font-weight:700;color:{shade}'>{value}</div>"
                f"<div style='font-size:11px;font-weight:700;letter-spacing:.6px;color:{MAIL_GRAY};text-transform:uppercase'>{label}</div></td>")
    stats = (f"<tr><td class='px' style='padding:18px 24px 0 24px'><table role='presentation' width='100%' cellpadding='0' cellspacing='0' "
             f"border='0' style='border:1px solid {MAIL_LINE};border-radius:4px'><tr>"
             + stat(len(red_items), "Red", MAIL_RED) + stat(to_chase, "To chase", MAIL_AMBER)
             + stat(len(today_rows), "Today", MAIL_OK) + stat(len(soon_rows), "Next 3 days", MAIL_GREEN)
             + "</tr></table></td></tr>")

    body = []
    if red_cards:
        body.append(mail_section("Red alerts", "Late or going to miss the need date. Call the vendor today.",
                                 len(red_cards), MAIL_RED, "".join(red_cards)))
    else:
        body.append(mail_section("Red alerts", "", 0, MAIL_OK,
                                 f"<div style='{MAIL_FONT};font-size:14px;color:{MAIL_OK};background:{MAIL_OK_BG};"
                                 f"padding:10px 14px;border-radius:4px'>&#10003;&nbsp; Nothing past due or late to order.</div>"))
    if amber_rows:
        body.append(mail_section("Ask for ETA / confirmation",
                                 "Ordered with no confirmation or no ETA. One call per vendor covers every PO listed. Oldest first.",
                                 len(amber_rows), MAIL_AMBER, amber_table))
    if today_rows:
        body.append(mail_section("Arriving today", "Make sure someone is there to receive it.",
                                 len(today_rows), MAIL_OK, "".join(today_rows)))
    if soon_rows:
        body.append(mail_section("Delivering soon", "Next 3 business days.", len(soon_rows), MAIL_GREEN, "".join(soon_rows)))

    notice = (f"<tr><td class='px' style='padding:14px 24px 0 24px'><div style='{MAIL_FONT};font-size:13px;font-weight:600;"
              f"color:{MAIL_RED};background:{MAIL_RED_BG};border:1px solid #F5C2BD;padding:10px 14px;border-radius:4px'>"
              f"&#9888;&nbsp; {escape(source_notice)}</div></td></tr>") if source_notice else ""
    preheader = (f"{len(red_items)} red, {to_chase} POs to chase, {len(today_rows)} arriving today"
                 + (f", {len(soon_rows)} in the next 3 days" if soon_rows else ""))
    board_link = board_url + "#board=" + board
    html = (
        "<!doctype html><html><head><meta charset='utf-8'><meta name='viewport' content='width=device-width'>"
        "<style>@media (max-width:540px){.px{padding-left:8px!important;padding-right:8px!important}"
        ".outer{padding:0!important}.btn{padding:6px 8px!important;font-size:12px!important}.card td{padding-left:10px!important;padding-right:10px!important}}</style>"
        f"<title>{escape(heading)}</title></head>"
        f"<body style='margin:0;padding:0;background:#EEF1EF'>"
        f"<div style='display:none;max-height:0;overflow:hidden;opacity:0;color:#EEF1EF'>{escape(preheader)}</div>"
        f"<table role='presentation' width='100%' cellpadding='0' cellspacing='0' border='0' bgcolor='#EEF1EF'><tr>"
        f"<td class='outer' align='center' style='padding:20px 10px'>"
        "<!--[if mso]><table role='presentation' width='680' cellpadding='0' cellspacing='0' border='0'><tr><td><![endif]-->"
        f"<table role='presentation' width='100%' cellpadding='0' cellspacing='0' border='0' bgcolor='#ffffff' "
        f"style='width:100%;max-width:680px;background:#ffffff;border-radius:6px;overflow:hidden'>"
        f"<tr><td bgcolor='{MAIL_GREEN}' class='px' style='background:{MAIL_GREEN};padding:20px 24px 18px 24px;border-bottom:4px solid {MAIL_NEON}'>"
        f"<table role='presentation' width='100%' cellpadding='0' cellspacing='0' border='0'><tr>"
        f"<td style='{MAIL_FONT}'><div style='font-size:11px;font-weight:700;letter-spacing:1.5px;color:{MAIL_NEON}'>OMNI MECHANICAL</div>"
        f"<div style='font-size:22px;font-weight:700;color:#ffffff;padding-top:3px'>{escape(heading)}</div></td>"
        f"<td align='right' valign='bottom' style='{MAIL_FONT};font-size:14px;color:#D6E5DC;white-space:nowrap'>"
        f"{today:%A}<br><b style='color:#ffffff'>{today:%b} {today.day}, {today.year}</b></td></tr></table></td></tr>"
        + notice + stats + "".join(body) +
        f"<tr><td align='center' style='padding:28px 24px 8px 24px'>{mail_button(board_link, 'Open the full board &rsaquo;')}</td></tr>"
        f"<tr><td align='center' style='padding:6px 24px 22px 24px;{MAIL_FONT};font-size:11px;color:#9AA5A0'>"
        f"BuildOps POs + QuickBooks bills &middot; weekday digest 6:10 AM, new red alerts 2:10 PM</td></tr>"
        "</table><!--[if mso]></td></tr></table><![endif]--></td></tr></table></body></html>\n")
    return subject, html


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--board", choices=tuple(BOARDS), help="Board for a test or preview")
    parser.add_argument("--to", choices=(TEST_RECIPIENT,), help="One explicit morning test recipient")
    parser.add_argument("--mode", choices=("refresh", "needs", "morning", "afternoon", "auto"), default="refresh")
    parser.add_argument("--phase", choices=("migrate", "alerts", "all"), default="all")
    parser.add_argument("--cached-pos", action="store_true")
    parser.add_argument("--send-now", action="store_true", help="Run the configured morning digests once, including on weekends.")
    parser.add_argument("--dry", action="store_true")
    parser.add_argument("--outputs", type=Path, default=buildops.ROOT / "Open Construction Projects" / "Claude outputs")
    parser.add_argument("--cached-bills", action="store_true", help="Use the previously saved Outlook CSV without opening Outlook")
    parser.add_argument("--preview-file", type=Path)
    parser.add_argument("--board-url", default="https://omnimechusa.github.io/omni-command-center/")
    args = parser.parse_args()
    if args.to and (args.mode != "morning" or args.phase != "all"):
        parser.error("--to requires --mode morning and --phase all")
    if args.send_now and (args.mode != "morning" or args.phase != "all" or args.to):
        parser.error("--send-now requires --mode morning and the configured board recipients")
    now = timestamp()
    # Windows normally uses the PC time zone. Convert via zoneinfo when available.
    try:
        local_now = datetime.now(ZoneInfo("America/Los_Angeles"))
    except Exception:
        local_now = datetime.now()
    today = local_now.date()
    if args.mode == "auto":
        args.mode = "afternoon" if local_now.hour >= 14 else "morning"
    folder = args.outputs / "boards" / "leadtime"
    item_path, po_path, alert_path = (folder / name for name in ("items.json", "pos.json", "alerts.json"))
    directory_path = HERE / "job-directory.json"
    item_source = read_json(item_path)
    if not isinstance(item_source.get("docs"), dict):
        raise ValueError("items.json has no docs map; no files were changed")
    written = {}
    qbo_evidence, qbo_updated, qbo_error, qbo_stale = qbo.load_evidence(
        folder / "qbo", today, outlook=not (args.dry or args.cached_bills), retain=False,
        fallback_folder=HERE / "qbo")
    qbo_source = "emailed-csv" if qbo_evidence is not None else "unavailable"
    po_refresh_failed = False
    cached = args.cached_pos or args.phase == "alerts" or args.dry or not buildops.configured()
    if cached:
        pos = read_json(po_path, {"items": []})
    else:
        try:
            pos, written["pos.json"] = refresh_po(po_path, directory_path, now)
        except (OSError, RuntimeError, ValueError, KeyError):
            pos = read_json(po_path)
            po_refresh_failed = True
    rows = []
    for stored in po_rows(pos):
        row = {**stored, "billCoverage":"unavailable", "billDate":""}
        state, bill_date = qbo.coverage(row, qbo_evidence)
        if qbo_stale and state == "none":
            state = "unavailable"
        row.update(qboCoverage=state, qboDate=bill_date)
        rows.append(row)
    directory = read_json(directory_path, [])
    previous_status = read_json(HERE / "status.json", {})
    needs_last_scan = previous_status.get("needsLastScanAt") or ""
    previous_hashes = previous_status.get("needsSourceHashes", {})
    active_jobs = sorted({canonical_job(row) for row in directory
                          if job_number(row) and not CLOSED_JOB.search(str(row.get("sourceStatus") or ""))})
    project_root = buildops.ROOT / "Open Construction Projects"
    created_order_books, order_book_errors = ([], []) if args.dry else needs.ensure_order_books(project_root, active_jobs)
    order_rows, order_read_errors = needs.read_order_books(project_root, active_jobs)
    source_records, source_hashes = [], previous_hashes
    extraction_candidates, visit_error = [], ""
    mail_state={}
    extraction_state={"cli":"not needed","extractionCalls":0,"skipped":False}
    deferred_sources=[]
    needs_counts_by_source = {}
    if args.mode == "needs":
        source_records, source_hashes = needs.scan_source_files(
            args.outputs, project_root, active_jobs, needs_last_scan, previous_hashes,
            extra_roots=(buildops.ROOT, Path.home() / "OneDrive - Omni Mechanical Inc"))
        try:
            visits = buildops.pageall("service-agreement-visits")
            source_records.extend(needs.visit_note_records(visits, active_jobs))
        except (OSError, RuntimeError, ValueError):
            visit_error = "BuildOps service-agreement-visits GET unavailable"
        try:
            mail_records,mail_state=needs_mail.collect(folder/'mail',active_jobs,needs_last_scan,dry=args.dry)
            source_records=mail_records+source_records
        except (OSError,RuntimeError,needs_mail.GraphError) as error:
            mail_state={'source':'common/mailgraph.py','error':str(error),'ok':False}
        source_records=list({record.get('path'):record for record in source_records}.values())
        batch,deferred_sources=needs_source_batch(source_records)
        extraction_candidates,extraction_state=extractor.extract(batch,active_jobs,needs.validate_candidate)
        if extraction_state.get('skipped'):deferred_sources=source_records
        for record in deferred_sources:source_hashes[record['path']]='deferred'
    known_numbers = set(po_indexes(rows)[0])
    wrap_source, wrap_rows = load_orders(args.outputs / "wrapup", today, known_numbers)
    order_sync_count = 0
    candidate_counts = {"new": 0, "matched": 0, "dismissed": 0, "ids": []}
    def refresh_items(data):
        nonlocal order_sync_count, candidate_counts, needs_counts_by_source
        order_sync_count = 0
        candidate_counts = {"new": 0, "matched": 0, "dismissed": 0, "ids": []}
        needs_counts_by_source = {}
        data = reconcile(data, rows, wrap_rows, wrap_source, today, now, directory=directory)
        data, order_sync_count = needs.merge_order_rows(data, order_rows, now, board_for)
        if args.mode == "needs":
            counts_by_type = Counter()
            grouped = defaultdict(list)
            for candidate in extraction_candidates:
                grouped[str((candidate.get("source") or {}).get("type") or "unknown")].append(candidate)
            for source_type, candidates in grouped.items():
                data, counts = needs.apply_candidates(data, candidates, now, board_for)
                counts_by_type[source_type] += counts["new"] + counts["matched"] + counts["dismissed"]
                for field in ("new", "matched", "dismissed"):
                    candidate_counts[field] += counts[field]
                candidate_counts["ids"].extend(counts["ids"])
            needs_counts_by_source = dict(counts_by_type)
        as_of = qbo_updated or data.get("billsAsOf") or ""
        po_as_of = pos.get("updatedAt") or data.get("poUpdatedAt") or ""
        if (data.get("billsAsOf"), data.get("billsStale"), data.get("poUpdatedAt"),
                data.get("poRefreshFailed")) != (as_of, qbo_stale, po_as_of, po_refresh_failed):
            data.update(billsAsOf=as_of, billsStale=qbo_stale, poUpdatedAt=po_as_of,
                        poRefreshFailed=po_refresh_failed, updatedAt=now)
        return data

    if args.dry or args.phase == "alerts":
        items = refresh_items(item_source)
    else:
        items, written["items.json"] = mutate_json(item_path, refresh_items)
    if args.phase != "migrate":
        if args.dry:
            alerts = alert_docs(read_json(alert_path, {"docs": {}}), items, today, now)
        else:
            alerts, written["alerts.json"] = mutate_json(
                alert_path, lambda data: alert_docs(data, items, today, now), {"docs": {}})
        if args.preview_file:
            board = args.board or "construction"
            selection, _ = mail_selection(alerts, items, today, "morning", {}, board)
            subject, html = build_email(selection, items, today, args.board_url, board)
            atomic_text(args.preview_file, encode_json({"subject": subject, "html": html, "createdAt": now, "board": board}))
        if args.to and not args.dry:
            board = args.board or "construction"
            subject, html = build_email(mail_selection(alerts, items, today, "morning", {}, board)[0],
                                        items, today, args.board_url, board)
            send_path = args.outputs / "leadtime-send" / f"send_leadtime_reve_csv_{board}_{today.isoformat()}.txt"
            marker = {"subject": subject + " [Rev E CSV test]", "html": html, "mode": "morning",
                      "to": args.to, "createdAt": now, "board": board}
            if not atomic_text(send_path, encode_json(marker), expected=b""):
                raise RuntimeError("The Rev E CSV test marker already exists")
            written["testDigest"] = board
        elif args.phase == "all" and args.mode in {"morning", "afternoon"} and not args.dry and (today.weekday() < 5 or args.send_now):
            send_dir = args.outputs / "leadtime-send"
            state_path = HERE / "mail-state.json"
            old_state = read_json(state_path, {})
            states = old_state.get("boards") or {"construction": old_state}
            for board in BOARDS:
                state = states.get(board, {})
                selected, red = mail_selection(alerts, items, today, args.mode, state, board)
                new_morning = args.mode == "morning" and (state.get("day") != today.isoformat() or not state.get("morningSent"))
                if not (selected or new_morning):
                    continue
                notice = ("BuildOps PO refresh failed; POs as of " + str(pos.get("updatedAt") or "unknown")
                          + ". The board may be using cached purchase orders.") if po_refresh_failed else ""
                subject, html = build_email(selected, items, today, args.board_url, board, notice)
                _, _, recipient = BOARDS[board]
                atomic_text(send_dir / f"leadtime_email_{board}.html", html)
                send_path = send_dir / f"send_leadtime_{board}_{args.mode}_{today.isoformat()}.txt"
                atomic_text(send_path, encode_json({"subject": subject, "html": html, "mode": args.mode,
                                                   "to": recipient, "createdAt": now, "board": board}))
                if args.mode == "morning":
                    soon = set(state.get("deliveringSoon", []))
                    soon.update(key for key, alert in selected if alert["rule"] == "DELIVERING_SOON")
                    state = {"day": today.isoformat(), "morningRed": sorted(red), "morningSent": True,
                             "afternoonRed": [], "deliveringSoon": sorted(soon)}
                else:
                    state["afternoonRed"] = sorted(set(state.get("afternoonRed", [])) | {key for key, _ in selected})
                states[board] = state
                written.setdefault("digests", []).append(board)
            if written.get("digests"):
                atomic_text(state_path, encode_json({"boards": states}))
    board_items = [x for x in items["docs"].values() if not x.get("_deleted") and not x.get("_mergedInto")]
    status = {"ranAt": now, "ok": True, "dry": args.dry, "mode": args.mode, "written": written,
              "qboSource": qbo_source, "qboUpdatedAt": qbo_updated, "qboStale": qbo_stale, "qboError": qbo_error,
              "buildOpsSource": "cache" if cached or po_refresh_failed else "live",
              "buildOpsUpdatedAt": pos.get("updatedAt"),
              "poRefreshFailed": po_refresh_failed, "wrapSource": wrap_source, "wrapRows": len(wrap_rows),
              "items": len(items["docs"]), "visibleItems": len(board_items),
              "excludedByBoard": dict(Counter(x.get("board") for x in items["docs"].values()
                                               if x.get("_deleted") and x.get("_reason") == "admin/overhead")),
              "stages": dict(Counter(x.get("stage") for x in board_items)),
              "merged": {k: x["_mergedInto"] for k, x in items["docs"].items() if x.get("_mergedInto")},
              "open": sum(normalized(po.get("status")) in OPEN_PO for po in po_rows(pos)),
              "withOrderBy": sum(bool(x.get("orderBy")) for x in board_items),
              "leadDaysDefault": sum(x.get("leadDaysDefault") is True for x in board_items),
              "neededBy": sum(bool(x.get("neededBy")) for x in board_items),
              "matchedPO": sum(bool(x.get("poStatus")) for x in board_items),
              "withoutPO": sum(not (x.get("po") or x.get("poRefs")) for x in board_items),
              "withoutJobNumber": sum(not x.get("jobId") for x in board_items),
              "unnumberedJobNames": sorted({x.get("job") or "(blank)" for x in board_items if not x.get("jobId")}),
              "receivedBy": dict(Counter(x.get("receiptSource") for x in board_items if x.get("receiptSource"))),
              "partial": sum(x.get("status") == "PARTIAL" for x in board_items),
              "deletedSeeds": sum(k.startswith("lt-seed-") and bool(x.get("_deleted")) for k, x in items["docs"].items()),
              "billCoverageOpen": dict(Counter(x.get("qboCoverage", "unavailable") for x in rows
                                               if normalized(x.get("status")) in OPEN_PO))}
    status["ordersWorkbook"] = {"created": len(created_order_books), "paths": created_order_books,
                                "createErrors": order_book_errors, "readErrors": order_read_errors,
                                "rowsApplied": order_sync_count}
    if args.mode == "needs":
        preview_path = args.preview_file or (args.outputs / "leadtime-send" / "needs-preview.json")
        if args.dry:
            needs.write_preview(preview_path, extraction_candidates, now)
        status["needs"] = {
            "sourcesRead": len(source_records), "sourcePaths": sorted({r.get("path", "") for r in source_records}),
            "candidatesFound": len(extraction_candidates),
            "candidatesMatched": candidate_counts["matched"], "candidatesNew": candidate_counts["new"],
            "candidatesDismissed": candidate_counts["dismissed"], "bySource": needs_counts_by_source,
            "cli":extraction_state.get('cli'),"extractionSkipped":extraction_state.get('skipped'),
            "extractionReason":extraction_state.get('reason',''),"extractionCalls":extraction_state.get('extractionCalls',0),
            "deferredSources":sum(value=="deferred" for value in source_hashes.values()),"sourceBatchLimit":NEEDS_SOURCE_BATCH_LIMIT,"mail":mail_state,"visitNotesError":visit_error,
            "preview": str(preview_path) if args.dry else "",
        }
        if not args.dry:
            status["needsLastScanAt"] = now
            status["needsSourceHashes"] = source_hashes
        else:
            status["needsLastScanAt"] = needs_last_scan
            status["needsSourceHashes"] = previous_hashes
    elif previous_status.get("needsLastScanAt"):
        status["needsLastScanAt"] = previous_status["needsLastScanAt"]
        status["needsSourceHashes"] = previous_hashes
    if args.phase != "migrate":
        status["alertsByRule"] = dict(Counter(x["rule"] for x in alerts["docs"].values()
                                              if not x.get("cleared") and not x.get("_deleted")))
    status["boards"] = {}
    for board in BOARDS:
        visible = [row for row in board_items if row.get("board") == board]
        stats = {"stages": dict(Counter(row["stage"] for row in visible)),
                 "receivedBy": dict(Counter(row["receiptSource"] for row in visible if row.get("receiptSource"))),
                 "partial": sum(row.get("status") == "PARTIAL" for row in visible),
                 "checkProbablyReceived": sum(row.get("status") == CHECK_RECEIPT for row in visible)}
        if args.phase != "migrate":
            open_alerts = [alert for alert in alerts["docs"].values()
                           if alert.get("board") == board and not alert.get("cleared") and not alert.get("_deleted")]
            digest, _ = mail_selection(alerts, items, today, "morning", {}, board)
            stats.update(alertsByRule=dict(Counter(alert["rule"] for alert in open_alerts)),
                         digestAmberByRule=dict(Counter(alert["rule"] for _, alert in digest if alert["severity"] == "amber")),
                         digestAmberLines=len(vendor_groups(digest, items, today)))
        status["boards"][board] = stats
    if not args.dry:
        closed_path = args.outputs / "leadtime-send" / "closed-job-pos.csv"
        status["closedJobPoCount"] = needs.write_closed_job_csv(closed_path, items, rows, qbo_evidence)
        if args.mode=='needs':
            status['mailArchived']=needs.prune_mail(folder/'mail',today,protected_paths={key for key,value in source_hashes.items() if value=='deferred'})
        atomic_text(HERE / "status.json", encode_json(status))
    print(json.dumps(status))
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except (OSError, RuntimeError, ValueError, KeyError) as error:
        print(f"Lead Times failed: {type(error).__name__}", file=sys.stderr)
        sys.exit(1)
