"""
Omni Follow-ups - PC run (ORG-026, Tom 11/25/26). Zero Claude tokens.
Runs weekdays 12:45 PM on DESKTOP-8GPDPU7 (Task Scheduler "Omni Follow-ups"), before the 12:50 PM Bid Board builder.
Fills Sales & Bidding > Follow-ups on the Command Centers (Tom's and Lucas's).
Rules = skill omni-bid-board-builder Step 4c (spec: Org Instructions > claude/SPEC-followups-board.md):
  - Every bid/quote sent with no customer reply that isn't won or lost.
  - Follow-ups 3, 7, 14 days after it went out (weekend -> Monday), one card at the latest due step, no stacking.
  - After 14 (and after a picked date): status ask_next. Never auto close-lost.
  - Skip: customer replied after the last Omni touch, won/lost, vendor threads, an unsent draft already waiting.
  - Lost (board button) -> one relationship note.
  - Drafts: Outlook reply-all in the proposal thread, saved to Drafts. NEVER sends.
  - Lucas's bids: body only (his mailbox isn't on this PC), Copy button on his board.
  - Match on job/quote/proposal number or bid folder name, never customer name alone.
Board fields win (the buttons write them): status skipped/snoozed/won/lost/lost_done, snooze_until, custom_next,
picks, skipped_steps, lost, relationship.state.
Reads: bids.json, followups.json, Outlook (COM), BuildOps quotes (read only, common/bo.py).
Writes ONLY: boards/proposal/followups.json, Outlook Drafts, C:\\OmniAgent\\followups\\followups.log + status.json.
The optional "one line of real context" is left to Tom (a script can't judge it); everything else is fixed text.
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

ROOT = r"C:\Users\Tom Mitchell\Omni Mechanical Inc\OmniMech - Documents"
BOARD = os.path.join(ROOT, r"Open Construction Projects\Claude outputs\boards\proposal")
BIDS = os.path.join(BOARD, "bids.json")
OUT = os.path.join(BOARD, "followups.json")
HERE = os.path.dirname(os.path.abspath(__file__))
LOG = os.path.join(HERE, "followups.log")
STATUS = os.path.join(HERE, "status.json")
sys.path.insert(0, os.path.join(os.path.dirname(HERE), "common"))
from cc_signature import draft_html
from mailgraph import GraphError, MAILBOX, open_graph, part, queue_fallback, run_with_backend, literal

STEPS = (3, 7, 14)
OMNI = re.compile(r"@omnimechusa\.com$", re.I)
VENDOR_DOMAINS = re.compile(r"(thermalsupply|gensco|jbarrow|johnsonbarrow|airreps|pacificaire|apexpowersys|quicktin|ferguson|dorse|integratesting|buildingconnected|procore|planhub)\.", re.I)
TODAY = dt.date.today()
NOW = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
DRY = "--dry" in sys.argv
GRAPH_DRY = "--graph-dry-run" in sys.argv
DRY = DRY or GRAPH_DRY
PLAN = "--plan" in sys.argv   # 12:45 PM: find what is due, no drafts (Claude adds context at 12:50)
DRAFT = "--draft" in sys.argv # 1:20 PM: make the drafts, with Claude's context_line if it set one


def log(msg):
    line = f"{dt.datetime.now().isoformat(timespec='seconds')} {msg}"
    print(line)
    if not GRAPH_DRY:
        with open(LOG, "a", encoding="utf-8") as f:
            f.write(line + "\n")


def load(path, default):
    try:
        with open(path, encoding="utf-8-sig") as f:
            return json.load(f)
    except FileNotFoundError:
        return default


def d10(s):
    try:
        return dt.date.fromisoformat(str(s)[:10])
    except (TypeError, ValueError):
        return None


def wk(d):
    return d + dt.timedelta(days={5: 2, 6: 1}.get(d.weekday(), 0))


def sent_info(b):
    p = b.get("proposal") or {}
    s = p.get("sent")
    if isinstance(s, dict):
        return d10(s.get("date")), s.get("subject") or "", s.get("to") or ""
    if isinstance(s, str) and d10(s):
        return d10(s), "", ""
    if b.get("section") in ("submitted", "sent"):
        return d10(p.get("date")), "", ""
    return None, "", ""


def is_closed(b):
    ms = str((b.get("crm") or {}).get("milestone") or "").lower()
    return (b.get("_deleted") or b.get("section") == "archived" or b.get("soldAt") or b.get("lostAt")
            or any(w in ms for w in ("won", "lost", "sold")))


def step_plan(base, done):
    """Latest due step not yet done (no stacking). Returns (step, next_date, status)."""
    age = (TODAY - base).days
    due = [n for n in STEPS if age >= n and str(n) not in done]
    if due:
        n = max(due)
        return str(n), wk(base + dt.timedelta(days=n)), "due"
    later = [n for n in STEPS if n > age and str(n) not in done]
    if later:
        n = min(later)
        return str(n), wk(base + dt.timedelta(days=n)), "waiting"
    return "14", TODAY, "ask_next"


def first_name(name, email):
    n = (name or "").strip()
    if n and "@" not in n:
        return n.split()[0].strip(",").title() if n.split()[0].isalpha() else ""
    return ""


def body_text(first, kind="follow", job=""):
    hi = f"Hi {first}," if first else "Hi,"
    if kind == "lost":
        return f"{hi}\n\nThanks again for the shot at {job}. Anything else you guys have coming up we can take a look at for you?\n\nThank you!"
    return f"{hi}\n\nAny update on {job or 'our proposal'}? Let me know if you need anything else from us!"


def html_of(text):
    return "".join(f"<p>{p.replace(chr(10), '<br>')}</p>" for p in text.split("\n\n"))


# ---------------- Outlook (COM) ----------------
class Mail:
    def __init__(self):
        import win32com.client
        self.ns = win32com.client.Dispatch("Outlook.Application").GetNamespace("MAPI")
        self.sent = self.ns.GetDefaultFolder(5)
        self.drafts = self.ns.GetDefaultFolder(16)
        # Every mailbox in the Outlook profile (11/25: the default store's Sent Items matched nothing, so look at all of them)
        self.sents, self.inboxes = [], []
        for st in self.ns.Stores:
            try:
                name = st.DisplayName
                try:
                    sf = st.GetDefaultFolder(5)
                except Exception:
                    sf = None
                try:
                    ib = st.GetDefaultFolder(6)
                except Exception:
                    ib = None
                newest = ""
                if sf is not None:
                    its = sf.Items
                    its.Sort("[SentOn]", True)
                    f = its.GetFirst()
                    newest = f"{f.SentOn} {str(f.Subject)[:40]!r}" if f is not None else "empty"
                    self.sents.append(sf)
                    if "tcm@" in name.lower():
                        self.sent = sf
                if ib is not None:
                    self.inboxes.append(ib)
                    if "tcm@" in name.lower():
                        self.drafts = st.GetDefaultFolder(16)
                log(f"store {name!r} type={getattr(st, 'ExchangeStoreType', '?')} sent={0 if sf is None else sf.Items.Count} newest_sent={newest}")
            except Exception as e:
                log(f"store skipped: {e!r}")
        self.me = (self.ns.CurrentUser.AddressEntry.GetExchangeUser().PrimarySmtpAddress or "").lower()

    @staticmethod
    def smtp(item):
        try:
            if item.SenderEmailType == "EX":
                return (item.Sender.GetExchangeUser().PrimarySmtpAddress or "").lower()
            return (item.SenderEmailAddress or "").lower()
        except Exception:
            return ""

    def sent_index(self, since):
        """One pass over Sent Items, newest first, back to `since` (Restrict date strings proved unreliable 11/25)."""
        if getattr(self, "_idx", None) is not None and self._idx_since <= since:
            return self._idx
        items = self.sent.Items
        items.Sort("[SentOn]", True)
        idx = []
        it = items.GetFirst()
        while it is not None:
            try:
                on = it.SentOn
                if on.date() < since:
                    break
                idx.append((on.date(), (it.Subject or "").lower(), it.EntryID))
            except Exception:
                pass
            it = items.GetNext()
        self._idx, self._idx_since = idx, since
        return idx

    def dasl(self, folder, phrase, since):
        """Outlook search the way award_watch does it (proven on this PC): subject LIKE, date checked in python."""
        p = (phrase or "").replace("'", "''").strip()
        if len(p) < 4:
            return []
        flt = "@SQL=\"urn:schemas:httpmail:subject\" LIKE '%" + p + "%'"
        out = []
        raw = 0
        try:
            for it in folder.Items.Restrict(flt):
                raw += 1
                try:
                    if getattr(it, "Class", 0) == 43 and it.SentOn.date() >= since:
                        out.append(it)
                except Exception:
                    continue
        except Exception as e:
            log(f"search failed in {getattr(folder, 'Name', '?')} for {p!r}: {e}")
        if raw and not out:
            log(f"search {p!r} in {getattr(folder, 'FolderPath', '?')}: {raw} subject hits, none after {since}")
        return out

    def find_sent(self, subject, when, keys, since):
        """Proposal email in Sent Items: subject phrase (re/fw stripped) or a job/proposal number, sent -3/+4 days of the bid's sent date."""
        subj = re.sub(r"^((re|fw|fwd)\s*:\s*)+", "", subject or "", flags=re.I).strip()
        best = None
        for phrase in [subj] + [str(k) for k in keys if k]:
            for it in [x for sf in (self.sents or [self.sent]) for x in self.dasl(sf, phrase[:60], when - dt.timedelta(days=3))]:
                on = it.SentOn.date()
                if on <= when + dt.timedelta(days=4) and (best is None or it.SentOn > best.SentOn):
                    best = it
            if best is not None:
                return best
        # fallback: walk tcm@'s Sent Items by date (no search engine involved)
        idx = self.sent_index(since)
        s1 = subj.lower()
        for on, s, eid in idx:
            s2 = re.sub(r"^((re|fw|fwd)\s*:\s*)+", "", s, flags=re.I).strip()
            if when - dt.timedelta(days=3) <= on <= when + dt.timedelta(days=4) and (
                    (s1 and (s1 in s2 or (s2 and s2 in s1))) or any(str(k).lower() in s for k in keys if k)):
                return self.ns.GetItemFromID(eid)
        log(f"no Sent Items match: {subj[:60]!r} {when} (walked {len(idx)} sent since {since}, newest {idx[0][0] if idx else '-'})")
        return None

    @staticmethod
    def snippet(it):
        try:
            t = re.sub(r"\s+", " ", (it.Body or "")).strip()
            t = re.split(r"(From: |-----Original|On .{5,60} wrote:)", t)[0]
            return t[:300]
        except Exception:
            return ""

    def thread(self, item):
        out = []
        try:
            conv = item.GetConversation()
            if conv is None:
                return [item]
            def walk(items):
                for it in items:
                    out.append(it)
                    walk(conv.GetChildren(it))
            walk(conv.GetRootItems())
        except Exception:
            out = [item]
        return out

    def waiting_draft(self, conv_id):
        try:
            for it in self.drafts.Items:
                if getattr(it, "ConversationID", None) == conv_id:
                    return it
        except Exception:
            pass
        return None

    def make_draft(self, newest, text):
        r = newest.ReplyAll()
        r.HTMLBody = draft_html(text, r.HTMLBody or "")
        if not DRY:
            r.Save()
        return r


# ---------------- Mail from Power Automate (works with New Outlook) ----------------
MAILDIR = os.path.join(BOARD, "mail")


class _F:
    def __init__(self, name):
        self.Name, self.FolderPath, self.Folders = name, "\\cloud\\" + name, []


class _R:
    def __init__(self, name, addr):
        self.Name, self.Address = name, addr


class _Msg:
    Class = 43
    SenderEmailType = "SMTP"
    Saved = True

    def __init__(self, m):
        self.m = m
        self.Subject = m.get("subject") or ""
        self.EntryID = m.get("id")
        self.ConversationID = m.get("conversationId")
        # Outlook COM dates use the PC's local timezone; Graph returns UTC.
        self.SentOn = dt.datetime.fromisoformat((m.get("date") or "1970-01-01T00:00:00Z").replace("Z", "+00:00")).astimezone()
        self.Sent = m.get("box") != "drafts"
        self.Body = m.get("preview") or ""
        self.SenderEmailAddress = (m.get("from") or "").lower()
        self.Parent = _F("Drafts" if m.get("box") == "drafts" else m.get("box") or "")
        self.WebLink = m.get("webLink")

    class _Recips:
        def __init__(self, lst):
            self.lst = lst

        def Item(self, i):
            r = self.lst[i - 1]
            return _R(r.get("name") or r.get("address"), r.get("address"))

    @property
    def Recipients(self):
        return _Msg._Recips(self.m.get("to") or [{}])


class CloudMail:
    """Reads the mailbox export the flow "Follow-ups - mail export" writes (Graph, so New or classic Outlook doesn't matter)
    and queues drafts for the flow "Follow-ups - make drafts". Same methods the code below uses on Outlook COM."""

    def __init__(self, max_age_h=30):
        meta = load(os.path.join(MAILDIR, "export.json"), {})
        at = meta.get("at")
        if not at:
            raise RuntimeError("no mail export yet")
        age = (dt.datetime.now(dt.timezone.utc) - dt.datetime.fromisoformat(at.replace("Z", "+00:00"))).total_seconds() / 3600
        if age > max_age_h:
            raise RuntimeError(f"mail export is {age:.0f} h old")
        msgs = []
        for box in ("sent", "recv", "drafts"):
            for m in load(os.path.join(MAILDIR, f"{box}.json"), []):
                m = dict(m)
                m["box"] = {"recv": "inbox"}.get(box, box)
                msgs.append(_Msg(m))
        self.msgs = msgs
        self.by_id = {m.EntryID: m for m in msgs}
        self.done = {}
        dd = os.path.join(MAILDIR, "draft-done")
        if os.path.isdir(dd):
            for f in os.listdir(dd):
                j = load(os.path.join(dd, f), {})
                if j.get("queue_id"):
                    self.done[j["queue_id"]] = j
        self.ns = self
        self.sent = _F("sent")
        self.drafts = _F("Drafts")
        self.sents, self.inboxes = [self.sent], [_F("inbox")]
        log(f"cloud mail: {len(msgs)} messages, export {at}")

    def GetDefaultFolder(self, n):
        return self.inboxes[0] if n == 6 else self.sent

    def GetItemFromID(self, eid):
        if str(eid).startswith("queued:"):
            q = self.done.get(eid[7:])
            if not q:
                return _Msg({"id": eid, "box": "drafts"})  # still in the queue = open
            eid = q.get("draft_id")
        m = self.by_id.get(eid)
        if m is None:
            raise KeyError(eid)
        return m

    @staticmethod
    def smtp(item):
        return item.SenderEmailAddress

    snippet = staticmethod(lambda it: re.sub(r"\s+", " ", it.Body or "")[:300])

    def dasl(self, folder, phrase, since):
        p = (phrase or "").lower().strip()
        if len(p) < 4:
            return []
        box = {"sent": "sent", "inbox": "inbox"}.get(folder.Name, folder.Name)
        return [m for m in self.msgs if m.Parent.Name.lower() in (box, box.lower()) and p in m.Subject.lower() and m.SentOn.date() >= since]

    def find_sent(self, subject, when, keys, since):
        subj = re.sub(r"^((re|fw|fwd)\s*:\s*)+", "", subject or "", flags=re.I).strip().lower()
        best = None
        for m in self.msgs:
            if m.Parent.Name != "sent":
                continue
            on = m.SentOn.date()
            if not (when - dt.timedelta(days=3) <= on <= when + dt.timedelta(days=4)):
                continue
            s2 = re.sub(r"^((re|fw|fwd)\s*:\s*)+", "", m.Subject, flags=re.I).strip().lower()
            if (subj and (subj in s2 or (s2 and s2 in subj))) or any(str(k).lower() in m.Subject.lower() for k in keys if k):
                if best is None or m.SentOn > best.SentOn:
                    best = m
        if best is None:
            log(f"no Sent Items match (cloud): {subj[:60]!r} {when}")
        return best

    def thread(self, item):
        return sorted([m for m in self.msgs if m.ConversationID == item.ConversationID], key=lambda m: m.SentOn) or [item]

    def waiting_draft(self, conv_id):
        for m in self.msgs:
            if m.Parent.Name == "Drafts" and m.ConversationID == conv_id:
                return m
        return None

    def make_draft(self, newest, text):
        qid = re.sub(r"[^A-Za-z0-9]", "", newest.EntryID)[-24:] + "-" + dt.datetime.now().strftime("%Y%m%d%H%M%S")
        if not DRY:
            os.makedirs(os.path.join(MAILDIR, "draft-queue"), exist_ok=True)
            with open(os.path.join(MAILDIR, "draft-queue", qid + ".json"), "w", encoding="utf-8") as f:
                json.dump({"queue_id": qid, "reply_to_id": newest.EntryID, "html": draft_html(text), "made_at": NOW}, f)

        class _Q:
            EntryID = "queued:" + qid
        return _Q()


class GraphMail:
    """Read the primary mailbox and Omni Sales; Outlook archives are not Graph mailboxes."""

    fields = ("id,subject,conversationId,from,toRecipients,sentDateTime,"
              "receivedDateTime,bodyPreview,webLink,isDraft")

    def __init__(self, graph, since):
        self.graph = graph
        self.ns = self
        self.sent, self.drafts = _F("sent"), _F("Drafts")
        self.sents, self.inboxes, self.msgs = [], [], []
        self.by_id = {}
        start = dt.datetime.combine(since, dt.time.min).astimezone()
        for mailbox in (MAILBOX, "Sales@omnimechusa.com"):
            for box, folder, date_field in (
                ("sent", "sentitems", "sentDateTime"),
                ("inbox", "inbox", "receivedDateTime"),
            ):
                for item in graph.search_messages(
                    mailbox, folder, start=start, date_field=date_field,
                    fields=self.fields,
                ):
                    self._add(item, box, mailbox)
            if mailbox.casefold() == MAILBOX.casefold():
                for item in graph.pages(
                    graph.user(mailbox) + "/mailFolders/drafts/messages",
                    {"$select": self.fields, "$top": 100},
                ):
                    self._add(item, "drafts", mailbox)
        self.sents = [self.sent]
        self.inboxes = [m.Parent for m in self.msgs if m.Parent.Name == "inbox"]
        log(f"Graph mail: {len(self.msgs)} messages; primary and Sales mailboxes; archives skipped")

    def _add(self, item, box, mailbox):
        sender = item.get("from") or item.get("sender") or {}
        sender = sender.get("emailAddress") or {}
        recipients = []
        for recipient in item.get("toRecipients") or []:
            address = recipient.get("emailAddress") or {}
            recipients.append({"name": address.get("name"), "address": address.get("address")})
        converted = {
            "id": item.get("id"),
            "subject": item.get("subject") or "",
            "conversationId": item.get("conversationId"),
            "date": item.get("sentDateTime") or item.get("receivedDateTime") or "1970-01-01T00:00:00Z",
            "preview": item.get("bodyPreview") or "",
            "from": sender.get("address") or "",
            "to": recipients,
            "box": box,
            "webLink": item.get("webLink"),
        }
        message = _Msg(converted)
        message.Mailbox = mailbox
        if message.EntryID:
            self.by_id[message.EntryID] = message
        self.msgs.append(message)

    def GetItemFromID(self, entry_id):
        if str(entry_id).startswith('queued:'):
            # Flow queue tokens are not mail IDs. COM cannot open them and
            # treats that saved-draft reference as no longer waiting.
            class MissingQueuedDraft:
                Saved = False
            return MissingQueuedDraft()
        try:
            return self.by_id[entry_id]
        except KeyError:
            raise KeyError("Saved Outlook item ID is not a Graph message ID") from None

    @staticmethod
    def smtp(item):
        return item.SenderEmailAddress

    snippet = staticmethod(lambda item: re.sub(r"\s+", " ", item.Body or "")[:300])

    def dasl(self, folder, phrase, since):
        phrase = str(phrase or '').casefold().strip()
        if len(phrase) < 4:return []
        return [item for item in self.msgs if item.Parent.Name == 'sent'
                and item.SentOn.date() >= since and phrase in item.Subject.casefold()]

    def sent_index(self, since):
        messages=sorted((item for item in self.msgs
                         if item.Parent.Name=='sent' and item.Mailbox.casefold()==MAILBOX.casefold()
                         and item.SentOn.date()>=since),key=lambda item:item.SentOn,reverse=True)
        return [(item.SentOn.date(),item.Subject.lower(),item.EntryID) for item in messages]

    def find_sent(self, subject, when, keys, since):
        # Preserve the original subject-first/key-fallback decision exactly.
        return Mail.find_sent(self,subject,when,keys,since)

    def thread(self, item):
        # GetConversation includes filed replies, not just today's Inbox/Sent Items.
        query={'$filter':'conversationId eq '+literal(item.ConversationID),'$select':self.fields,'$top':100}
        for source in self.graph.pages(self.graph.user(item.Mailbox)+'/messages',query):
            if source['id'] not in self.by_id:
                self._add(source,'drafts' if source.get('isDraft') else 'thread',item.Mailbox)
        messages=sorted((message for message in self.msgs
                         if message.Mailbox==item.Mailbox and message.ConversationID==item.ConversationID),
                        key=lambda message:message.SentOn) or [item]
        for message in messages:
            detail=self.graph.get_message(message.Mailbox,message.EntryID,body_type='text')
            if (detail.get('body') or {}).get('content'):message.Body=detail['body']['content']
        return messages

    def waiting_draft(self, conversation_id):
        return next((message for message in self.msgs
                     if message.Parent.Name == "Drafts"
                     and message.ConversationID == conversation_id), None)

    def make_draft(self, newest, text):
        if GRAPH_DRY:
            class _Preview:
                EntryID = "graph-dry-run"

            return _Preview()
        path = (self.graph.user(newest.Mailbox) + "/messages/"
                + part(newest.EntryID))
        draft = self.graph.request("POST", path + "/createReplyAll", payload={})
        draft_id = draft.get("id")
        if not draft_id:
            raise GraphError("Graph did not return the reply-all draft ID")
        body = (draft.get("body") or {}).get("content") or ""
        self.graph.request("PATCH", self.graph.user(newest.Mailbox) + "/messages/"
                           + part(draft_id),
                           payload={"body": {"contentType": "HTML",
                                             "content": draft_html(text, body)}})

        class _Draft:
            EntryID = draft_id

        return _Draft()


def thread_state(mail, items, sent_on):
    """last Omni touch, customer replied after it?, vendor thread?, newest item, contact."""
    msgs = []
    for it in items:
        try:
            if it.Class != 43:
                continue
            if not getattr(it, "Sent", True):
                continue  # unsent drafts are not touches
            msgs.append((it.SentOn, mail.smtp(it), it))
        except Exception:
            continue
    msgs.sort(key=lambda x: x[0])
    omni = [m for m in msgs if OMNI.search(m[1] or "")]
    other = [m for m in msgs if m[1] and not OMNI.search(m[1])]
    last_omni = omni[-1][0].date() if omni else sent_on
    replied = bool(other and other[-1][0] > (omni[-1][0] if omni else other[-1][0]))
    vendor = bool(other) and all(VENDOR_DOMAINS.search(m[1]) for m in other)
    newest = msgs[-1][2] if msgs else None
    contact = None
    try:
        src = omni[0][2] if omni else None
        if src is not None:
            rc = src.Recipients.Item(1)
            addr = ""
            try:
                addr = rc.AddressEntry.GetExchangeUser().PrimarySmtpAddress
            except Exception:
                addr = rc.Address
            contact = {"name": rc.Name, "first": first_name(rc.Name, addr), "email": addr}
    except Exception:
        pass
    omni_after = [m[0].date() for m in omni if m[0].date() > sent_on]
    recent = [{"date": m[0].date().isoformat(), "from": m[1], "text": Mail.snippet(m[2])} for m in msgs[-2:]]
    return last_omni, replied, vendor, newest, contact, omni_after, recent


# ---------------- main ----------------
def _run(graph=None, force_com=False):
    bids = load(BIDS, {"docs": {}}).get("docs", {})
    store = load(OUT, {"docs": {}})
    docs = store.setdefault("docs", {})
    counts = dict(drafted=0, due=0, waiting=0, asking=0, replied=0, vendor=0, lost_notes=0, lucas=0, no_thread=0, errors=0, quotes_seen=0)
    sents = [sent_info(b)[0] for b in bids.values() if b.get("estimator") == "Tom" and not is_closed(b)]
    since = min([x for x in sents if x] or [TODAY]) - dt.timedelta(days=4)
    mail = None
    if graph is not None:
        mail = GraphMail(graph, since)
    elif force_com:
        try:
            mail = Mail()
        except Exception as e:
            log(f"Outlook COM not available: {e}")
    else:
        try:
            mail = CloudMail()  # Power Automate export: works with New Outlook
        except Exception as e:
            log(f"cloud mail not used: {e}")
            try:
                mail = Mail()  # classic Outlook on this PC, only if it's open and synced
            except Exception as e2:
                log(f"Outlook COM not available: {e2}")

    for bid, b in bids.items():
        try:
            if b.get("estimator") not in ("Tom", "Lucas"):
                continue
            old = docs.get(bid) or {}
            # lost from the board -> relationship note (once)
            if old.get("status") == "lost" and (old.get("relationship") or {}).get("state") == "pending":
                rel = dict(old.get("relationship") or {})
                text = body_text((old.get("contact") or {}).get("first"), "lost", b.get("title") or old.get("job"))
                rel.update(body=text, state="drafted", made_at=NOW)
                if mail and b.get("estimator") == "Tom" and old.get("thread", {}).get("entry_id"):
                    try:
                        it = mail.ns.GetItemFromID(old["thread"]["entry_id"])
                        rel["entry_id"] = mail.make_draft(it, text).EntryID
                        rel["web_link"] = "https://outlook.office.com/mail/drafts"
                    except Exception as e:
                        rel["thread_note"] = f"Couldn't open the thread ({e}); copy this into a reply."
                old.update(status="lost_note", relationship=rel, updated_at=NOW, _at=NOW)
                docs[bid] = old
                counts["lost_notes"] += 1
                continue
            if is_closed(b) or old.get("status") in ("won", "lost", "lost_note", "lost_done", "closed"):
                if is_closed(b) and old and old.get("status") not in ("won", "lost", "lost_note", "lost_done", "closed"):
                    ms = str((b.get("crm") or {}).get("milestone") or "").lower()
                    old.update(status="won" if ("won" in ms or "sold" in ms or b.get("soldAt")) else "closed", updated_at=NOW, _at=NOW)
                continue
            sd, subj, to = sent_info(b)
            if not sd:
                continue
            p = b.get("proposal") or {}
            d = dict(old)
            d.update(bid_id=bid, estimator=b.get("estimator"), job_no=(b.get("crm") or {}).get("number") or p.get("number"),
                     job=b.get("sp_name") or b.get("title"), company=b.get("gc"), amount=p.get("amount"),
                     sent_date=sd.isoformat(), updated_at=NOW, _at=NOW)
            if b.get("estimator") == "Tom" and mail is None:
                continue  # no Outlook this run: leave Tom's cards exactly as they are
            done = set(map(str, (d.get("skipped_steps") or []) + (d.get("board_sent_steps") or [])))
            base = sd
            if b.get("estimator") == "Tom" and mail:
                keys = [k for k in (p.get("number"), (b.get("crm") or {}).get("number"), b.get("title")) if k]
                it = mail.find_sent(subj, sd, [str(k) for k in keys], since)
                if it is None and not d.get("thread", {}).get("entry_id"):
                    counts["no_thread"] += 1
                    if old:  # never overwrite a card made by hand or by the board
                        docs[bid] = old
                        continue
                    d["draft"] = {"body": body_text("", job=b.get("title") or b.get("job") or "our proposal"), "state": "open", "thread_note": "No proposal email found in Sent Items: copy this into a reply."}
                else:
                    if it is None:
                        if isinstance(mail, GraphMail):
                            it = mail.find_sent(d["thread"].get("subject") or subj, sd, keys, since)
                        else:
                            it = mail.ns.GetItemFromID(d["thread"]["entry_id"])
                    if it is None:
                        raise KeyError("Saved proposal thread was not found in Graph mail")
                    items = mail.thread(it)
                    last_omni, replied, vendor, newest, contact, omni_after, recent = thread_state(mail, items, sd)
                    d["recent"] = recent
                    d["thread"] = {"subject": it.Subject, "entry_id": it.EntryID, "conversation_id": it.ConversationID}
                    if contact and not d.get("contact"):
                        d["contact"] = contact
                    d["last_touch"] = {"date": last_omni.isoformat(), "by": "Tom"}
                    if vendor:
                        counts["vendor"] += 1
                        docs.pop(bid, None)
                        continue
                    if replied and not d.get("force_follow"):  # force_follow = Tom said keep following up
                        d.update(status="replied", step="", context=d.get("context") or "Customer answered after your last email.")
                        docs[bid] = d
                        counts["replied"] += 1
                        continue
                    # every Omni email after a step came due counts as that step done
                    for n in STEPS:
                        if any(x >= sd + dt.timedelta(days=n) for x in omni_after):
                            done.add(str(n))
                    if d.get("status") == "replied":  # back in the cycle: count from the last Omni email
                        base = last_omni
                    if d.get("draft") and d["draft"].get("entry_id") and d["draft"].get("state") == "open":
                        dr = None
                        try:
                            dr = mail.ns.GetItemFromID(d["draft"]["entry_id"])
                        except Exception:
                            pass
                        if dr is None and isinstance(mail, GraphMail):
                            pass
                        elif dr is None or not getattr(dr, "Saved", True) or dr.Parent.Name != mail.drafts.Name:
                            d["draft"]["state"] = "sent"
                            done.add(str(d["draft"].get("step")))
            elif b.get("estimator") == "Lucas":
                counts["lucas"] += 1
                d.setdefault("contact", {"name": "", "first": "", "email": to})
                d.setdefault("last_touch", {"date": sd.isoformat(), "by": "Lucas (proposal)"})

            # board-owned states
            if d.get("status") == "snoozed" and d.get("snooze_until") and d10(d["snooze_until"]) > TODAY:
                docs[bid] = d
                continue
            if d.get("custom_next"):
                cn = d10(d["custom_next"])
                if cn and cn > TODAY:
                    d.update(status="waiting", step="pick", next_date=cn.isoformat())
                    docs[bid] = d
                    continue
                if cn and (d.get("draft") or {}).get("state") == "sent":
                    d.update(status="ask_next", custom_next="")
                    docs[bid] = d
                    counts["asking"] += 1
                    continue
                step, nd, status = "pick", cn, "due"
            else:
                step, nd, status = step_plan(base, done)
            d.update(step=step, next_date=nd.isoformat(), status=status)
            if status == "ask_next":
                counts["asking"] += 1
            if status == "waiting":
                counts["waiting"] += 1
            if status == "due":
                counts["due"] += 1
                dr = d.get("draft") or {}
                need = not (dr.get("state") == "open" and (dr.get("id") or dr.get("entry_id") or str(dr.get("step")) == step) and dr.get("body"))
                if not need and str(dr.get("step")) != step:
                    dr["step"] = step  # one open draft per job: relabel it, never stack a second one
                if DRAFT and not d.get("draft_pending") and not need:
                    docs[bid] = d
                    continue
                if need:
                    first = (d.get("contact") or {}).get("first", "")
                    text = body_text(first, job=d.get("job") or b.get("title") or "our proposal")
                    nd_ = {"body": text, "step": step, "made_at": NOW, "state": "open"}
                    ctx = (d.get("context_line") or "").strip()
                    if ctx:
                        text = text.replace("any update on this one?", "any update on this one? " + ctx)
                        nd_["body"] = text
                    if PLAN and b.get("estimator") == "Tom":
                        d["draft_pending"] = True
                        d.setdefault("context_checked", False)
                        d["draft"] = {**(d.get("draft") or {}), "body": text, "step": step, "state": "pending"}
                        docs[bid] = d
                        continue
                    if b.get("estimator") == "Tom" and mail and d.get("thread", {}).get("conversation_id"):
                        waiting = mail.waiting_draft(d["thread"]["conversation_id"])
                        if waiting is not None:
                            nd_.update(entry_id=waiting.EntryID, web_link="https://outlook.office.com/mail/drafts", note="Draft was already waiting")
                        else:
                            items = mail.thread(mail.ns.GetItemFromID(d["thread"]["entry_id"]))
                            newest = max((x for x in items if getattr(x, "Class", 0) == 43), key=lambda x: x.SentOn)
                            r = mail.make_draft(newest, text)
                            nd_.update(entry_id=None if DRY else r.EntryID, web_link="https://outlook.office.com/mail/drafts")
                            counts["drafted"] += 1
                            d["draft_pending"] = False
                    elif b.get("estimator") == "Lucas":
                        nd_["thread_note"] = "From the Bid Board only (Lucas's mailbox isn't checked yet): make sure they haven't answered, then paste into a reply in the proposal thread."
                    d["draft"] = nd_
            docs[bid] = d
        except Exception as e:
            counts["errors"] += 1
            log(f"{bid}: {e!r}")

    # BuildOps quotes (read only): log the count of sent/pending quotes that have no Bid Board bid.
    try:
        import bo
        c, quotes = bo.pageall("quotes")
        open_q = [q for q in quotes if str(q.get("status") or q.get("quoteStatus") or "").lower() in ("sent", "pending", "sent to customer")]
        known = {str((x.get("proposal") or {}).get("number") or "") for x in bids.values()} | {str((x.get("crm") or {}).get("number") or "") for x in bids.values()}
        for q in open_q:
            no = str(q.get("quoteNumber") or q.get("number") or q.get("customIdentifier") or "")
            if not no or no in known:
                continue
            counts["quotes_seen"] += 1
            qid = "q-" + no
            old = docs.get(qid) or {}
            if old.get("status") in ("won", "lost", "lost_note", "lost_done", "closed", "skipped"):
                continue
            sd = d10(q.get("sentDate") or q.get("issuedDate") or q.get("createdDate") or q.get("createdAt"))
            if not sd:
                continue
            step, nd, status = step_plan(sd, set(map(str, (old.get("skipped_steps") or []) + (old.get("board_sent_steps") or []))))
            old.update(quote_no=no, estimator="Tom" if "tom" in str(q.get("ownerName") or q.get("owner") or "").lower() else str(q.get("ownerName") or ""),
                       job=q.get("title") or q.get("name") or ("Quote " + no), company=q.get("customerName") or "",
                       amount=q.get("totalAmount") or q.get("total"), sent_date=sd.isoformat(), step=step, next_date=nd.isoformat(),
                       status=status, updated_at=NOW, _at=NOW)
            if status == "due" and not (old.get("draft") or {}).get("body"):
                old["draft"] = {"body": body_text("", job=old.get("job") or q.get("description") or "our proposal"), "step": step, "state": "open",
                                "thread_note": "BuildOps quote (sent from BuildOps): copy this into a reply to the customer."}
            docs[qid] = old
    except Exception as e:
        log(f"BuildOps quotes skipped: {e!r}")

    if graph is not None and counts['errors']:
        raise GraphError('Follow-ups Graph plan had unresolved records; preserved prior output for fallback')
    docs["_run"] = {"at": NOW, "summary": "{drafted} drafted, {due} due, {replied} replied, {asking} asking, {lost_notes} lost notes, {lucas} Lucas, {quotes_seen} quotes".format(**counts), "_at": NOW}
    store["updatedAt"] = NOW
    if not DRY:
        tmp = OUT + ".tmp"
        with open(tmp, "w", encoding="utf-8") as f:
            json.dump(store, f, indent=1)
        os.replace(tmp, OUT)
    if not GRAPH_DRY:
        with open(STATUS, "w", encoding="utf-8") as f:
            json.dump({"at": NOW, "ok": counts["errors"] == 0, "counts": counts, "outlook_com": mail is not None, "dry": DRY}, f, indent=1)
    log("done: " + json.dumps(counts))
    if graph is not None and counts["errors"]:
        return 1
    return 0


def main():
    backend = os.environ.get("MAIL_BACKEND", "com").strip().lower()
    if backend != "graph":
        if backend != "com":
            raise ValueError("MAIL_BACKEND must be com or graph")
        return _run()
    if GRAPH_DRY:
        try:
            with open_graph(dry_run=True) as graph:
                return _run(graph=graph)
        except (GraphError, OSError) as exc:
            print(f"Follow-ups Graph dry-run failed: {exc}")
            return 1
    return run_with_backend('followups/followups.py',lambda graph:_run(graph=graph),lambda:_run(force_com=True))


if __name__ == "__main__":
    try:
        sys.exit(main() or 0)
    except Exception:
        log("FAILED: " + traceback.format_exc())
        sys.exit(1)
