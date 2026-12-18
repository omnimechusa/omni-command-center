"""Local-only discovery and synchronization for unplaced Lead Times needs."""
from datetime import date, datetime, timedelta, timezone
from hashlib import sha256
from pathlib import Path
import csv
import json
import re
import zipfile
import shutil
from xml.etree import ElementTree
from urllib.parse import quote

from openpyxl import Workbook, load_workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter
from pypdf import PdfReader
from pypdf.errors import PyPdfError
import warnings
SOURCE_BATCH_LIMIT = 100

HEADERS = ("Item", "Qty", "Vendor", "Needed by", "Quote #", "PO #", "Ordered", "ETA", "Received", "Notes")
HEADER_FILL = "006B3C"
JOB_NUMBER = re.compile(r"(?<![A-Z0-9])(?:SA[- ]?)?\d{5,8}(?:-\d+)?(?![A-Z0-9])", re.I)
ORDER_LANGUAGE = re.compile(
    r"\b(?:need(?:s)? to order|please order|need(?:s)?|order(?:ing)?)\s+"
    r"(?P<item>[^.!?\n;]{3,120}?)(?=(?:\s+by\b|\s+from\b|\s+for\b|[.!?;]|$))",
    re.I,
)
PRODUCT_WORDS = re.compile(
    r"\b(?:fans?|filters?|thermostats?|duct(?:work)?|fittings?|equipment|units?|motors?|pumps?|actuators?|panels?|"
    r"dampers?|valves?|belts?|coils?|grilles?|compressors?|sensors?|line sets?|controllers?|boxes|box|"
    r"mixing box|transformer|switch|vav|rtu|vrf|vrv)\b",
    re.I,
)
VENDORS = ("ACI", "Gensco", "QuickTin", "Thermal", "Kele", "Dorse", "Airtec", "CED",
           "Able", "CaptiveAire", "AutomationDirect", "Connect-Air", "Bigfoot")


def _norm(value):
    return " ".join(str(value or "").casefold().split())


def _same_job(left, right):
    left_number, right_number = _job_from_text(left), _job_from_text(right)
    if left_number or right_number:
        return bool(left_number and right_number and _norm(left_number) == _norm(right_number))
    return _norm(left) == _norm(right)


def _po_key(value):
    value=re.sub(r"^(?:po[\s#-]*)", "", _norm(value)).replace(" ", "")
    if re.fullmatch(r"(?:\d{5}|9\d{6})-\d{4,}",value):return value.rsplit('-',1)[1]
    return value.replace('-', '')


def fingerprint(candidate):
    parts = (_norm(candidate.get("job")), _norm(candidate.get("item")), _norm(candidate.get("vendor")),
             _norm(candidate.get("quoteOrPO")))
    return sha256("|".join(parts).encode("utf-8")).hexdigest()


def source_link(path, root):
    try:
        relative = path.resolve().relative_to(root.resolve()).as_posix()
    except ValueError:
        return path.resolve().as_uri()
    return "https://omnimechusa.sharepoint.com/sites/OmniMech/Shared%20Documents/" + quote(relative, safe="/")


def _job_from_text(value):
    match = JOB_NUMBER.search(str(value or ""))
    return match.group(0).replace(" ", "") if match else ""


def _extract_docx(path):
    with zipfile.ZipFile(path) as archive:
        data = archive.read("word/document.xml")
    root = ElementTree.fromstring(data)
    return "\n".join("".join(node.itertext()).strip() for node in root.iter()
                     if node.tag.endswith("}p") and "".join(node.itertext()).strip())


def _extract_xlsx(path):
    book = load_workbook(path, read_only=True, data_only=True)
    try:
        return "\n".join(" | ".join(str(value) for value in row if value is not None)
                         for sheet in book.worksheets for row in sheet.iter_rows(values_only=True)
                         if any(value is not None for value in row))
    finally:
        book.close()


def extract_text(path):
    suffix = path.suffix.casefold()
    if suffix in {".txt", ".vtt"}:
        return path.read_text(encoding="utf-8-sig", errors="replace")
    if suffix == ".pdf":
        return "\n".join(page.extract_text() or "" for page in PdfReader(str(path)).pages)
    if suffix == ".docx":
        return _extract_docx(path)
    if suffix == ".xlsx":
        return _extract_xlsx(path)
    if suffix == ".json":
        value = json.loads(path.read_text(encoding="utf-8-sig"))
        texts = []

        def walk(node, key=""):
            if isinstance(node, dict):
                for child_key, child in node.items():
                    if child_key.casefold() in {"bodytext", "text", "notes", "description", "content", "transcript"}:
                        if isinstance(child, str):
                            texts.append(child)
                        else:
                            walk(child, child_key)
                    elif child_key.casefold() in {"texts", "reports", "docs", "items", "visits"}:
                        walk(child, child_key)
            elif isinstance(node, list):
                for child in node:
                    walk(child, key)
            elif isinstance(node, str) and key.casefold() in {"texts", "reports", "docs", "items", "visits"}:
                texts.append(node)

        walk(value)
        return "\n".join(texts)
    return ""


def _sentences(text):
    for match in re.finditer(r"[^.!?\n]+(?:[.!?]+(?=\s|$)|$)", text):
        sentence = match.group(0).strip()
        if sentence:
            yield sentence


def _parse_needed_by(sentence):
    match = re.search(r"\b(?:needed\s+by|need\s+by|required\s+by|by)\s+"
                      r"(\d{4}-\d{2}-\d{2}|\d{1,2}/\d{1,2}(?:/\d{2,4})?)\b", sentence, re.I)
    if not match:
        return ""
    value = match.group(1)
    try:
        return date.fromisoformat(value).isoformat()
    except ValueError:
        for fmt in ("%m/%d/%Y", "%m/%d/%y", "%m/%d"):
            try:
                parsed = datetime.strptime(value, fmt).date()
                if fmt == "%m/%d":
                    parsed = parsed.replace(year=date.today().year)
                return parsed.isoformat()
            except ValueError:
                continue
    return ""


def local_candidates(records, open_jobs):
    """Conservative extraction without sending source text to a remote model."""
    jobs = {_norm(job): str(job) for job in open_jobs if job}
    by_number = {_job_from_text(job): str(job) for job in open_jobs if _job_from_text(job)}
    result = []
    for record in records:
        text = record.get("text", "")
        job = str(record.get("job") or "")
        if not job:
            number = _job_from_text(text)
            job = by_number.get(number, "")
        if job and _norm(job) not in jobs:
            continue
        for sentence in _sentences(text):
            match = ORDER_LANGUAGE.search(sentence)
            if not match:
                continue
            item = " ".join(match.group("item").strip(" ,:-").split())
            if not item or not PRODUCT_WORDS.search(item):
                continue
            qty_match = re.search(r"\b(\d+(?:\.\d+)?)\s*(?:x|ea(?:ch)?|pcs?|units?)?\b", sentence, re.I)
            vendor = next((name for name in VENDORS if re.search(r"\b" + re.escape(name) + r"\b", sentence, re.I)), "")
            po = re.search(r"\bPO\s*#?\s*([A-Z0-9-]+)\b", sentence, re.I)
            quote = re.search(r"\bquote\s*#?\s*([A-Z0-9-]+)\b", sentence, re.I)
            result.append({
                "job": job, "item": item, "qty": qty_match.group(1) if qty_match else "",
                "vendor": vendor, "neededBy": _parse_needed_by(sentence), "whoAsked": "",
                "quoteOrPO": ("PO " + po.group(1)) if po else ("Quote " + quote.group(1) if quote else ""),
                "sourceQuote": sentence,
                "source": {key: record.get(key, "") for key in ("type", "link", "path", "date")},
            })
    return result


def validate_candidate(candidate, source_text, open_jobs):
    if not isinstance(candidate, dict):
        return False
    if not all(isinstance(candidate.get(key), str) for key in ("job", "item", "sourceQuote")):
        return False
    quote_text = candidate["sourceQuote"].strip()
    if not candidate["item"].strip() or not quote_text or quote_text not in source_text:
        return False
    job = _norm(candidate["job"])
    return not job or job in {_norm(value) for value in open_jobs}


def ensure_order_books(project_root, open_jobs):
    created = []
    problems = []
    for folder in sorted(project_root.iterdir(), key=lambda p: p.name.casefold()):
        if not folder.is_dir() or not _job_from_text(folder.name):
            continue
        number = _job_from_text(folder.name)
        if number not in {_job_from_text(job) for job in open_jobs}:
            continue
        target = folder / "Orders.xlsx"
        if target.exists():
            continue
        book = Workbook()
        sheet = book.active
        sheet.title = "Orders"
        sheet.append(HEADERS)
        sheet.freeze_panes = "A2"
        sheet.auto_filter.ref = f"A1:{get_column_letter(len(HEADERS))}1"
        for cell in sheet[1]:
            cell.fill = PatternFill("solid", fgColor=HEADER_FILL)
            cell.font = Font(color="FFFFFF", bold=True)
            cell.alignment = Alignment(vertical="center")
        sheet.row_dimensions[1].height = 24
        for index, width in enumerate((34, 10, 24, 16, 16, 16, 16, 16, 16, 50), 1):
            sheet.column_dimensions[get_column_letter(index)].width = width
        try:
            book.save(target)
            created.append(str(target))
        except OSError as error:
            problems.append({"path": str(target), "error": type(error).__name__})
        finally:
            book.close()
    return created, problems


def read_order_books(project_root, open_jobs):
    rows = []
    problems = []
    job_numbers = {_job_from_text(job): str(job) for job in open_jobs if _job_from_text(job)}
    for folder in project_root.iterdir():
        if not folder.is_dir():
            continue
        job = _job_from_text(folder.name)
        if not job or job not in job_numbers:
            continue
        path = folder / "Orders.xlsx"
        if not path.is_file():
            continue
        try:
            book = load_workbook(path, read_only=True, data_only=True)
            try:
                if "Orders" not in book.sheetnames:
                    raise ValueError("Orders worksheet is missing")
                sheet = book["Orders"]
                headers = [str(value or "").strip() for value in next(sheet.iter_rows(min_row=1, max_row=1, values_only=True))]
                positions = {header: index for index, header in enumerate(headers)}
                if any(header not in positions for header in HEADERS):
                    raise ValueError("Orders worksheet headers do not match the template")
                for values in sheet.iter_rows(min_row=2, values_only=True):
                    row = {header: (values[index] if index < len(values) else None)
                           for header, index in positions.items() if header in HEADERS}
                    if row.get("Item"):
                        for field in ('Needed by','Ordered','ETA','Received'):
                            if isinstance(row.get(field),datetime):row[field]=row[field].date().isoformat()
                            elif isinstance(row.get(field),date):row[field]=row[field].isoformat()
                        rows.append({"job": job_numbers[job], "path": str(path), **row})
            finally:
                book.close()
        except (OSError, ValueError, zipfile.BadZipFile) as error:
            problems.append({"path": str(path), "error": type(error).__name__})
    return rows, problems


def scan_source_files(outputs_root, project_root, open_jobs, since, previous_hashes, extra_roots=()):
    since_dt = None
    if since:
        try:
            since_dt = datetime.fromisoformat(str(since).replace("Z", "+00:00"))
            if since_dt.tzinfo is None:
                since_dt = since_dt.replace(tzinfo=timezone.utc)
        except ValueError:
            since_dt = None
    paths = set()
    mail_root = outputs_root / "boards" / "leadtime" / "mail"
    if mail_root.is_dir():
        paths.update(mail_root.rglob("*.json"))
    for path in (outputs_root / "boards" / "cc" / "fieldreports-media.json",
                 outputs_root / "boards" / "field" / "reports.json"):
        if path.is_file():
            paths.add(path)
    job_numbers = {_job_from_text(job): str(job) for job in open_jobs if _job_from_text(job)}
    for folder in project_root.iterdir():
        if not folder.is_dir():
            continue
        job_number = _job_from_text(folder.name)
        if job_number not in job_numbers:
            continue
        for path in folder.rglob("*"):
            if path.is_file() and path.suffix.casefold() in {".pdf", ".docx", ".xlsx", ".txt", ".vtt"}:
                if path.name.casefold() != 'orders.xlsx' and (path.suffix.casefold() in {'.txt','.docx','.vtt'} or re.search(r'scope|proposal|quote|material|order|meeting|minutes|notes|field|check.?in',str(path.relative_to(folder)),re.I)):
                    paths.add(path)
    transcript_dirs = []
    for root in extra_roots:
        if not root.is_dir():
            continue
        for directory in root.rglob("*"):
            if directory.is_dir() and re.search(r"(?:transcript|recording|meeting|zoom|teams)", directory.name, re.I):
                transcript_dirs.append(directory)
    for directory in transcript_dirs:
        paths.update(path for path in directory.rglob("*")
                     if path.is_file() and path.suffix.casefold() in {".vtt", ".docx", ".txt"})
    records, hashes = [], dict(previous_hashes or {})
    for path in sorted(paths, key=lambda p: str(p).casefold()):
        try:
            if len(records)>=SOURCE_BATCH_LIMIT:
                if hashes.get(str(path)) is None:hashes[str(path)]='deferred'
                continue
            previous=hashes.get(str(path))
            modified=datetime.fromtimestamp(path.stat().st_mtime,timezone.utc)
            if since_dt and modified<=since_dt and not previous:continue
            raw=path.read_bytes()
            digest=sha256(raw).hexdigest()
            if previous==digest:continue
            text = extract_text(path)
            if not text.strip():
                hashes[str(path)] = digest
                continue
            job = job_numbers.get(_job_from_text(str(path)), "")
            if not job:
                job = job_numbers.get(_job_from_text(text), "")
            root = project_root.parent
            source_type = "email" if mail_root in path.parents else (
                "field-report" if path.name.casefold() in {"fieldreports-media.json", "reports.json"} else
                "scope" if project_root in path.parents else "transcript")
            records.append({
                "job": job, "text": text[:200000], "path": str(path),
                "type": source_type, "link": source_link(path, root),
                "date": datetime.fromtimestamp(path.stat().st_mtime, timezone.utc).date().isoformat(),
            })
            hashes[str(path)] = digest
        except (OSError, ValueError, zipfile.BadZipFile, KeyError, PyPdfError) as error:
            # Retain the previous hash; an unreadable source is never marked scanned.
            warnings.warn('Lead Times source skipped; last good data retained: '+str(path)+' ('+type(error).__name__+': '+str(error)[:180]+')',RuntimeWarning)
            continue
    return records, hashes


def visit_note_records(visits, open_jobs):
    open_by_number = {_job_from_text(job): str(job) for job in open_jobs if _job_from_text(job)}
    records = []

    def note_text(value):
        if isinstance(value, str):
            return value
        if isinstance(value, list):
            return "\n".join(filter(None, (note_text(child) for child in value)))
        if isinstance(value, dict):
            return "\n".join(filter(None, (
                note_text(child) for key, child in value.items()
                if key.casefold() in {"note", "notes", "text", "message", "description", "summary", "comment"}
            )))
        return ""

    for visit in visits:
        job_number = _job_from_text(visit.get("jobNumber") or visit.get("serviceAgreementVisitNumber")
                                    or visit.get("projectNumber") or visit.get("jobId") or visit.get("job"))
        job = open_by_number.get(job_number)
        if not job:
            continue
        text = note_text(visit)
        if not text.strip():
            continue
        visit_id = str(visit.get("id") or job_number)
        records.append({
            "job": job, "text": text, "type": "buildops-visit",
            "path": f"BuildOps GET /v1/service-agreement-visits/{visit_id}",
            "link": "", "date": str(visit.get("date") or visit.get("createdAt") or "")[:10],
        })
    return records


def merge_order_rows(data, rows, timestamp, board_for):
    docs = data.setdefault("docs", {})
    applied = 0
    for row in rows:
        po = str(row.get("PO #") or "").strip()
        job = str(row.get("job") or "").strip()
        item = str(row.get("Item") or "").strip()
        vendor = str(row.get("Vendor") or "").strip()
        if not item:
            continue
        matches = []
        if po:
            matches = [(key, value) for key, value in docs.items()
                       if not value.get("_deleted") and _po_key(value.get("po")) == _po_key(po)]
        if not matches:
            matches = [(key, value) for key, value in docs.items()
                       if not value.get("_deleted") and _same_job(value.get("jobId") or value.get("job"), job)
                       and _norm(value.get("vendor")) == _norm(vendor)
                       and _norm(value.get("item")) == _norm(item)]
        if len(matches) > 1:
            continue
        key, old = matches[0] if matches else ("lt-orders-" + sha256((job + "|" + vendor + "|" + item).encode()).hexdigest()[:16], {})
        update = {
            "item": item, "job": job, "jobId": _job_from_text(job), "vendor": vendor,
            "board": board_for({"job": job, "jobId": _job_from_text(job)}),
            "qty": row.get("Qty"), "neededBy": str(row.get("Needed by") or ""),
            "quote": str(row.get("Quote #") or ""), "po": po,
            "orderedAt": str(row.get("Ordered") or ""), "eta": str(row.get("ETA") or ""),
            "deliveredAt": str(row.get("Received") or ""),
            "stage": "delivered" if row.get("Received") else "ordered" if po else "requested",
            "status": "DELIVERED" if row.get("Received") else "NOT RECEIVED" if po else "NOT ORDERED",
            "source": "Orders.xlsx", "sourcePath": row.get("path", ""),
        }
        if row.get("Notes"):
            update["detail"] = str(row["Notes"])
        if old:
            if old.get('po') and _job_from_text(old.get('jobId') or old.get('job')):
                for field in ('job','jobId','board'):
                    if old.get(field):update[field]=old[field]
            if old.get('stage') in ('delivered','cancelled') and not row.get('Received'):
                for field in ('stage','status','deliveredAt'):
                    if old.get(field) is not None:update[field]=old[field]
            changed = {field: value for field, value in update.items()
                       if value not in (None, "") and old.get(field) != value}
            if changed:
                old.update(changed, _at=timestamp, _by="Lead Times Orders.xlsx")
                applied += 1
        else:
            docs[key] = {**update, "addedAt": timestamp, "_at": timestamp,
                         "_by": "Lead Times Orders.xlsx"}
            applied += 1
        data["updatedAt"] = timestamp
    return data, applied


def apply_candidates(data, candidates, timestamp, board_for):
    docs = data.setdefault("docs", {})
    dismissed = {value.get("dismissedFingerprint") for value in docs.values() if value.get("dismissedFingerprint")}
    created, matched, dropped = [], 0, 0
    for candidate in candidates:
        digest = fingerprint(candidate)
        if digest in dismissed:
            dropped += 1
            continue
        quote_or_po = str(candidate.get("quoteOrPO") or "").strip()
        po_match = re.fullmatch(r"(?:PO[\s#-]*)?(\d[\d-]*)", quote_or_po, re.I)
        po = po_match.group(1) if po_match else ""
        job, vendor, item = (str(candidate.get(key) or "").strip() for key in ("job", "vendor", "item"))
        existing = []
        if po:
            existing = [(key, value) for key, value in docs.items()
                        if not value.get("_deleted") and _po_key(value.get("po")) == _po_key(po)]
        if not existing and job and vendor and item:
            existing = [(key, value) for key, value in docs.items()
                        if not value.get("_deleted") and _same_job(value.get("jobId") or value.get("job"), job)
                        and _norm(value.get("vendor")) == _norm(vendor) and _norm(value.get("item")) == _norm(item)]
        source = candidate.get("source") or {}
        note = {"text": "Source: " + str(candidate.get("sourceQuote") or ""), "at": timestamp,
                "source": source}
        if len(existing) == 1:
            row = existing[0][1]
            row.setdefault("notes", [])
            if not any(isinstance(old, dict) and old.get("source") == source for old in row["notes"]):
                row["notes"].append(note)
                row["_at"], row["_by"] = timestamp, "Lead Times Needs"
                matched += 1
            continue
        if existing:
            dropped += 1
            continue
        key = "lt-need-" + digest[:20]
        if key in docs:
            continue
        job_number = _job_from_text(job)
        board = board_for({"job": job, "jobId": job_number})
        docs[key] = {
            "item": item, "qty": candidate.get("qty"), "vendor": vendor, "job": job,
            "jobId": job_number, "needsJobNumber": not bool(job_number),
            "neededBy": candidate.get("neededBy") or "", "quote": candidate.get("quoteOrPO") or "",
            "po": "", "stage": "requested", "status": "NEEDS REVIEW", "board": board,
            "source": {**source, "quote": candidate.get("sourceQuote") or ""},
            "candidateFingerprint": digest, "addedAt": timestamp, "_at": timestamp,
            "_by": "Lead Times Needs",
        }
        created.append(key)
    if created or matched:
        data["updatedAt"] = timestamp
    return data, {"new": len(created), "matched": matched, "dismissed": dropped, "ids": created}


def write_preview(path, candidates, timestamp):
    preview = {"createdAt": timestamp, "candidateCount": len(candidates),
               "candidates": candidates[:20]}
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_suffix(path.suffix + ".tmp")
    temporary.write_text(json.dumps(preview, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    temporary.replace(path)
    return preview


def write_closed_job_csv(path, items, purchase_orders, evidence):
    indexed = {_po_key(row.get("po")): row for row in purchase_orders}
    bills = evidence[0] if evidence else {}
    rows = []
    for item in items.get("docs", {}).values():
        if not item.get("closedAssumed"):
            continue
        po_number = str(item.get("canonicalPo") or item.get("po") or "").strip()
        po = indexed.get(_po_key(po_number), {})
        billed = sum((line.get("amount", 0) for line in bills.get(_po_key(po_number), [])), 0)
        rows.append((po_number, item.get("vendor") or po.get("vendor") or "",
                     item.get("job") or po.get("job") or "", po.get("total") or "",
                     str(billed), po.get("date") or ""))
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8-sig", newline="") as stream:
        writer = csv.writer(stream)
        writer.writerow(("PO", "Vendor", "Job", "PO total", "Billed so far", "PO date"))
        writer.writerows(sorted(rows, key=lambda row: (row[0], row[2])))
    return len(rows)


def prune_mail(mail_root, today=None, keep_days=21, protected_paths=()):
    today = today or date.today()
    cutoff = today - timedelta(days=keep_days)
    removed = 0
    if not mail_root.is_dir():
        return removed
    for path in mail_root.rglob("*.json"):
        try:
            day = date.fromisoformat(path.parent.name)
        except ValueError:
            continue
        if day < cutoff and str(path) not in protected_paths and 'archive' not in path.relative_to(mail_root).parts:
            target=mail_root/'archive'/path.relative_to(mail_root)
            if not target.resolve().is_relative_to(mail_root.resolve()):raise ValueError('Archive escapes mail root')
            target.parent.mkdir(parents=True,exist_ok=True)
            if target.exists():continue
            shutil.move(str(path),str(target))
            removed+=1
    return removed
