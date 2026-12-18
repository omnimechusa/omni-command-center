"""Read-only source readers for Spend Watch."""
from __future__ import annotations

import csv
import importlib.util
import json
import logging
import re
import sys
import warnings
from collections import defaultdict
from datetime import date, datetime, timedelta
from decimal import Decimal, InvalidOperation
from pathlib import Path

HERE = Path(__file__).resolve().parent
COMMON = Path(r"C:\OmniAgent\common")
BO_HELPER = COMMON / "bo.py"
ROOT = Path(r"C:\Users\Tom Mitchell\Omni Mechanical Inc\OmniMech - Documents")
BOARD_ROOT = ROOT / "Open Construction Projects" / "Claude outputs"
LEAD_QBO = BOARD_ROOT / "boards" / "leadtime" / "qbo"
AP_ROOT = ROOT / "Accounting" / "AP" / "INVOICES" / "ENTERED"
SPEND_BOARD = BOARD_ROOT / "boards" / "spend"

POR = re.compile(r"\bPOR:\s*([0-9]+)-([0-9]+)", re.I)
VDN = re.compile(r"\bVDN:\s*([A-Za-z0-9][A-Za-z0-9._/-]*)", re.I)
VENDOR_HEADER = re.compile(r"^\(V\)\s*(.*?)\s*\(\d+\)\s*$", re.I)
RECEIPT_NAME = re.compile(
    r"^(?P<date>\d{4}\.\d{2}\.\d{2})\s+(?P<doc>[^\s(]+)"
    r"(?:\s+\((?P<po>[^)]+)\))?\s+(?P<vendor>.+?)\s+\$(?P<amount>-?[0-9][0-9,]*(?:\.[0-9]+)?)\.pdf$",
    re.I,
)


def timestamp() -> str:
    return datetime.now().astimezone().isoformat(timespec="seconds")


def money(value) -> Decimal | None:
    if value is None:
        return None
    text = str(value).strip().replace(",", "").replace("$", "")
    if text.startswith("(") and text.endswith(")"):
        text = "-" + text[1:-1]
    try:
        result = Decimal(text)
        return result if result.is_finite() else None
    except InvalidOperation:
        return None


def parse_date(value) -> date | None:
    text = str(value or "").strip()
    for fmt in ("%Y-%m-%d", "%m/%d/%Y", "%m/%d/%y"):
        try:
            return datetime.strptime(text, fmt).date()
        except ValueError:
            pass
    return None


def as_dict(value):
    return value if isinstance(value, dict) else {}


def read_json(path: Path, absent=None):
    if not path.exists():
        return absent
    return json.loads(path.read_text(encoding="utf-8-sig"))


def encode_json(value) -> str:
    return json.dumps(value, ensure_ascii=False, indent=1, allow_nan=False) + "\n"


def write_json(path: Path, value) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_name(path.name + ".tmp")
    temporary.write_text(encode_json(value), encoding="utf-8")
    temporary.replace(path)


def load_buildops_purchase_orders() -> tuple[list[dict], str]:
    if not BO_HELPER.is_file():
        raise OSError("Shared BuildOps helper C:\\OmniAgent\\common\\bo.py is unavailable")
    spec = importlib.util.spec_from_file_location("spendwatch_shared_bo", BO_HELPER)
    if spec is None or spec.loader is None:
        raise OSError("Could not load the shared BuildOps helper")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    if not hasattr(module, "get"):
        raise OSError("The shared BuildOps helper does not expose read-only get")

    rows: list[dict] = []
    page = 0
    total = None
    asof = timestamp()
    while True:
        status, payload = module.get(f"/v1/purchase-orders?page={page}&page_size=100")
        if status != 200 or not isinstance(payload, dict):
            raise RuntimeError(f"BuildOps purchase-order read failed with HTTP {status}")
        total = int(payload.get("totalCount", 0)) if total is None else total
        items = payload.get("items")
        if not isinstance(items, list):
            raise RuntimeError("BuildOps purchase-order response has no items array")
        rows.extend(item for item in items if isinstance(item, dict))
        if len(rows) >= total or not items:
            break
        page += 1
    catalogs={}
    for route in ('projects','jobs'):
        page=0;received=0
        while True:
            paging='limit=100' if route=='jobs' else 'page_size=100'
            status,payload=module.get(f'/v1/{route}?page={page}&{paging}')
            if status!=200 or not isinstance(payload,dict):raise RuntimeError(f'BuildOps {route} catalog read failed with HTTP {status}')
            values=payload.get('items',[])
            received+=len(values)
            for value in values:
                number=value.get('number') or value.get('jobNumber')
                name=value.get('name') or value.get('customerPropertyName') or value.get('customerName')
                catalogs[str(value.get('id'))]={'id':str(value.get('id')),'number':str(number or ''),'name':str(name or ''),'kind':route,'department':value.get('department'),'departments':value.get('departments',[])}
            if not values or received>=int(payload.get('totalCount',0)):break
            page+=1
    # SA visits and archived jobs are absent from the default list. Read their
    # exact IDs rather than substituting the PO department or a person's role.
    from concurrent.futures import ThreadPoolExecutor
    missing={(route,str(row[field])) for row in rows for route,field in [('projects','projectId'),('jobs','jobId')] if row.get(field) and str(row[field]) not in catalogs}
    def detail(pair):
        route,ident=pair
        status,value=module.get('/v1/'+route+'/'+ident)
        if status!=200 or not isinstance(value,dict):return ident,None
        number=value.get('number') or value.get('jobNumber') or value.get('customIdentifier')
        return ident,{'id':ident,'number':str(number or ''),'name':str(value.get('name') or value.get('customerPropertyName') or ''),'kind':route,'department':value.get('department'),'departments':value.get('departments',[])}
    with ThreadPoolExecutor(max_workers=4) as pool:
        for ident,value in pool.map(detail,sorted(missing)):
            if value:catalogs[ident]=value
    write_json(HERE/'jobs-cache.json',{'asOf':asof,'items':list(catalogs.values()),'unresolvedIds':sorted({ident for _,ident in missing if ident not in catalogs})})
    for row in rows:
        match=catalogs.get(str(row.get('projectId'))) or catalogs.get(str(row.get('jobId')))
        if match:
            row['_jobNumber'],row['_jobName']=match['number'],match['name']
            row['_jobRecord']=match
    # R31c: cache real web PO lines before normalizing descriptions.
    from po_contents31c import enrich as enrich_po_contents31c
    rows, po_line_status31c = enrich_po_contents31c(rows)
    write_json(HERE/"purchase-orders-cache.json",{"asOf":asof,"items":rows})
    return rows, asof


# R31-PO-DESCRIPTIONS
import sys as _sys31
_sys31.path.insert(0,"C:/OmniAgent/common")
from po_description31 import describe as describe_po31

def normalize_po(row: dict) -> dict:
    audit = as_dict(row.get("audit"))
    created = as_dict(audit.get("createdBy"))
    po_number = str(row.get("poNumber") or row.get("purchaseOrderNumber") or
                    row.get("number") or row.get("customIdentifier") or
                    row.get("po") or row.get("id") or "").strip()
    total = row.get("totalCost")
    if not isinstance(total, (int, float, Decimal)):
        total = row.get("totalAmount", row.get("total"))
    try:
        total_decimal = Decimal(str(total)) if total is not None else None
    except (InvalidOperation, ValueError):
        total_decimal = None
    date_value = row.get("dateOfPurchase") or row.get("dateAdded") or ""
    created_stamp=audit.get('createDate') or row.get('dateAdded') or ''
    try:
        created_day=datetime.fromisoformat(str(created_stamp).replace('Z','+00:00')).astimezone().date().isoformat()
    except (ValueError,TypeError):created_day=''
    return {
        "createdDate":created_day,"createdDateSource":"audit.createDate" if audit.get('createDate') else "dateAdded fallback",
        "po": po_number,
        **describe_po31(row),
        "vendor": str(row.get("vendorName") or as_dict(row.get("vendor")).get("name") or "").strip(),
        "job": (str(row.get("_jobNumber") or "")+" "+str(row.get("_jobName") or "")).strip(),
        "jobId": str(row.get("_jobNumber") or row.get("jobNumber") or row.get("projectNumber") or "").strip(),
        "date": str(date_value)[:10],
        "total": float(total_decimal) if total_decimal is not None else None,
        "buyer": str(created.get("username") or "").strip(),
        "buyerEvidence": "audit.createdBy.username" if created.get("username") else "not found in PO audit",
        "desc": str(row.get("description") or row.get("memo") or row.get("notes") or "").strip(),
        "raw": row,
    }


def newest_qbo_csv() -> tuple[Path | None, str]:
    candidates = sorted(LEAD_QBO.glob("bills-*.csv"), key=lambda path: path.name, reverse=True)
    if candidates:
        return candidates[0], "leadtime cache"
    return None, "no cache"


def read_outlook_qbo_csv(cache_dir=None) -> tuple[Path | None, str]:
    sys.path.insert(0,str(COMMON))
    from mailgraph import open_graph,MAILBOX
    from datetime import timezone
    try:
        with open_graph(dry_run=True) as graph:
            query={'$filter':"subject eq 'Lead Times - QBO bills by PO (auto)' and hasAttachments eq true",'$select':'id,receivedDateTime,subject','$top':100}
            messages=sorted(graph.pages(graph.user(MAILBOX)+'/messages',query),key=lambda x:x.get('receivedDateTime',''),reverse=True)
            for message in messages:
                for attachment in graph.attachments(MAILBOX,message['id']):
                    if not str(attachment.get('name','')).lower().endswith('.csv'):continue
                    day=message['receivedDateTime'][:10]
                    target=(cache_dir or LEAD_QBO)/('bills-'+day+'.csv')
                    if not target.exists():
                        target.parent.mkdir(parents=True,exist_ok=True)
                        target.write_bytes(graph.attachment_bytes(MAILBOX,message['id'],attachment['id']))
                    return target,'common/mailgraph.py'
        return None,'Graph has no matching export'
    except Exception as error:
        return None,'Graph unavailable: '+type(error).__name__


def load_qbo() -> tuple[list[dict], dict]:
    newest, source = newest_qbo_csv()
    if newest is None:
        newest, source = read_outlook_qbo_csv()
    if newest is None:
        candidates = sorted(LEAD_QBO.glob("bills-*.csv"), key=lambda path: path.name, reverse=True)
        newest = candidates[0] if candidates else None
        source = "last cache" if newest else "unavailable"
    if newest is None or not newest.exists():
        return [], {"source": source, "path": "", "asof": None, "rowCount": 0}

    # A cloud placeholder can open successfully then fail partway through a read.
    # Fetch the existing mailbox export with Graph into a local cache on that failure.
    try:payload=newest.read_bytes()
    except OSError:
        replacement,replacement_source=read_outlook_qbo_csv(HERE/'qbo-cache')
        if replacement is None:raise RuntimeError('QBO CSV unreadable; Graph export unavailable; retaining last good Spend Watch')
        payload=replacement.read_bytes();newest=replacement;source=replacement_source+' (local cache; synced source unreadable)'
    import io
    rows: list[dict] = []
    header = None
    vendor = ""
    with io.StringIO(payload.decode('utf-8-sig'),newline="") as stream:
        for cells in csv.reader(stream):
            cells = [cell.strip() for cell in cells]
            labels = [cell.casefold() for cell in cells]
            if {"date", "transaction type", "num", "memo", "account full name", "amount"}.issubset(set(labels)):
                header = {key: labels.index(key) for key in (
                    "date", "transaction type", "num", "memo", "account full name", "amount"
                )}
                for label in ('customer:job','customer/job'):
                    if label in labels:header['customerJob']=labels.index(label);break
                vendor = ""
                continue
            if header is None or not any(cells):
                continue
            if cells[0].casefold().startswith(("total for ", "total")):
                vendor = ""
                continue
            if cells[0] and not any(cells[1:]):
                match = VENDOR_HEADER.fullmatch(cells[0])
                if match:
                    vendor = match.group(1).strip()
                else:
                    vendor = re.sub(r"^\(V\)\s*", "", cells[0], flags=re.I).strip()
                continue
            if len(cells) <= max(header.values()):
                continue
            row = {key: cells[index] for key, index in header.items()}
            kind = row["transaction type"].casefold()
            if kind not in {"bill", "expense", "check", "credit card expense", "vendor credit"}:
                continue
            day = parse_date(row["date"])
            amount = money(row["amount"])
            if day is None or amount is None:
                continue
            credit = kind == "vendor credit"
            amount = -abs(amount) if credit else abs(amount)
            refs = [{"po": po, "release": release} for po, release in POR.findall(row["memo"])]
            invoice = VDN.findall(row["memo"])
            memo_hint = ""
            if re.search(r"(?i)jeff tools|laptop|phone|vehicle|charger", row["memo"]):
                memo_hint = row["memo"].strip()
            rows.append({
                "date": day.isoformat(),
                "vendor": vendor,
                "kind": kind,
                "docNumber": row["num"].strip(),
                "memo": row["memo"].strip(),
                "memoHint": memo_hint,
                "customerJob":row.get('customerJob',''),
                "account": row["account full name"].strip(),
                "amount": float(amount),
                "refs": refs,
                "invoiceNumbers": invoice,
            })
    stat = newest.stat()
    asof = datetime.fromtimestamp(stat.st_mtime).astimezone().isoformat(timespec="seconds")
    return rows, {"source": source, "path": str(newest), "asof": asof, "rowCount": len(rows), "exportDate":newest.stem.replace("bills-",""), "stale":bool(parse_date(newest.stem.replace("bills-","")) and (date.today()-parse_date(newest.stem.replace("bills-",""))).days>2)}


def receipt_name(path: Path) -> dict:
    match = RECEIPT_NAME.match(path.name)
    if not match:
        return {"date": "", "docNumber": "", "po": "", "vendor": "", "amount": None}
    amount = Decimal(match.group("amount").replace(",", ""))
    return {
        "date": match.group("date").replace(".", "-"),
        "docNumber": match.group("doc"),
        "po": match.group("po") or "",
        "vendor": match.group("vendor").strip(),
        "amount": float(amount),
    }


def index_receipts() -> tuple[list[dict], str]:
    warnings.filterwarnings("ignore")
    if not AP_ROOT.exists():
        return [], timestamp()
    try:
        from pypdf import PdfReader
        logging.getLogger("pypdf").setLevel(logging.CRITICAL)
    except Exception:
        PdfReader = None
    old=read_json(SPEND_BOARD/'receipts-index.json',{'receipts':[]})
    cached={row.get('path'):row for row in old.get('receipts',[])}
    entries = []
    for path in AP_ROOT.rglob("*.pdf"):
        stat=path.stat();signature=[stat.st_mtime_ns,stat.st_size]
        previous=cached.get(str(path))
        if previous and previous.get('_signature')==signature:
            entries.append(previous);continue
        try:
            relative = path.relative_to(AP_ROOT)
        except ValueError:
            relative = path.name
        parsed = receipt_name(path)
        text = ""
        if PdfReader is not None:
            try:
                reader = PdfReader(str(path), strict=False)
                chunks = []
                for page in reader.pages[:25]:
                    chunks.append(page.extract_text() or "")
                text = "\n".join(chunks).strip()
            except Exception as exc:
                text = ""
                parsed["_textError"] = type(exc).__name__
        entries.append({
            **parsed,
            "path": str(path),
            "relativePath": str(relative), "_signature": signature,
            "text": text,
        })
    entries.sort(key=lambda item: (item["date"], item["docNumber"]), reverse=True)
    return entries, timestamp()


def read_outlook_90_days() -> tuple[list[dict], str]:
    sys.path.insert(0,str(COMMON))
    from mailgraph import open_graph,MAILBOX
    from datetime import timezone
    from html.parser import HTMLParser
    class Text(HTMLParser):
        def __init__(self):super().__init__();self.parts=[]
        def handle_data(self,data):self.parts.append(data)
    found=[]
    cached=read_json(HERE/'mail-cache.json',{'messages':{}}).get('messages',{})
    try:
        with open_graph(dry_run=True) as graph:
            cutoff=(datetime.now(timezone.utc)-timedelta(days=90)).isoformat()
            query={'$filter':"receivedDateTime ge "+cutoff+" and (contains(subject,'order') or contains(subject,'quote') or contains(subject,'invoice'))",'$select':'id,subject,receivedDateTime,toRecipients,from,webLink,bodyPreview','$top':100}
            for item in graph.pages(graph.user(MAILBOX)+'/messages',query):
                if item['id'] in cached:
                    found.append(cached[item['id']]);continue
                body=graph.get_message(MAILBOX,item['id'],body_type='text').get('body') or {}
                text=body.get('content','')
                if body.get('contentType','').lower()=='html':
                    parser=Text();parser.feed(text);text=' '.join(parser.parts)
                found.append({'id':item['id'],'date':item.get('receivedDateTime','')[:10],'subject':item.get('subject',''),'body':text[:30000],
                              'sender':(item.get('from') or {}).get('emailAddress',{}).get('address',''),
                              'account':'; '.join(x.get('emailAddress',{}).get('address','') for x in item.get('toRecipients',[])),
                              'recipientNames':[x.get('emailAddress',{}).get('name','') for x in item.get('toRecipients',[])],
                              'link':item.get('webLink','')})
        write_json(HERE/'mail-cache.json',{'asOf':timestamp(),'messages':{row['id']:row for row in found if row.get('id')}})
        return found,'common/mailgraph.py live 90-day GET'
    except Exception as error:
        return [],'Graph unavailable: '+type(error).__name__
