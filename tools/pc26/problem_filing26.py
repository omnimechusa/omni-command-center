"""File only self-generated Claude/system-problem notices. Never sends/deletes.

Called by the existing Parking Ingest hook. Business mail is explicitly excluded.
"""
from datetime import datetime,timedelta,timezone
import re,sys

def is_problem(row,mailbox):
 subject=str(row.get('subject','')).strip()
 sender=(row.get('from') or row.get('sender') or {}).get('emailAddress',{}).get('address','').lower()
 if sender!=mailbox.lower():return False
 if re.search(r'^(?:re|fw|fwd):|wrap.?up|lead.?times?|close.?out|proposal|invoice|receipt|purchase order',subject,re.I):return False
 return bool(re.search(r'^(?:COM cutover\s*-|Omni PC WATCHDOG\s*-|Content (?:engine )?watchdog\b|Claude (?:problem|system error|automation failure)\b)',subject,re.I))

def file_problems(mail,mailbox,apply=False):
 inbox=mail.folder(mailbox,'inbox');target=inbox
 for name in ['Company Emails','Claude Problems']:
  target=next((f for f in mail.children(mailbox,target['id']) if f.get('displayName','').casefold()==name.casefold()),None)
  if not target:raise RuntimeError('Expected Inbox/Company Emails/Claude Problems is missing; no messages moved')
 rows=list(mail.search_messages(mailbox,inbox['id'],start=datetime.now(timezone.utc)-timedelta(days=14),limit=2500))
 selected=[r for r in rows if is_problem(r,mailbox)];confirmed=0
 if apply:
  for row in selected:
   result=mail.move_message(mailbox,row['id'],target['id'])
   if result.get('parentFolderId')!=target['id']:raise RuntimeError('Problem filing move read-back did not confirm the target folder')
   confirmed+=1
 return {'checkedAt':datetime.now(timezone.utc).isoformat(),'scanned':len(rows),'selected':len(selected),'confirmedMoves':confirmed,'apply':apply,'sent':0,'deleted':0,'destination':'Inbox/Company Emails/Claude Problems'}

def run(apply=True):
 sys.path.insert(0,'C:/OmniAgent/common')
 from mailgraph import open_graph,MAILBOX
 with open_graph(dry_run=not apply,job='R26 Claude-problem-only filing') as mail:return file_problems(mail,MAILBOX,apply)
