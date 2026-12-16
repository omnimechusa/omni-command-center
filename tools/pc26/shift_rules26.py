"""Parse the bottom JOB LIST in SharePoint shift-rules.txt, never a duplicate roster."""
import re,hashlib,copy
from datetime import datetime
DAY={'Mon':0,'Tue':1,'Wed':2,'Thu':3,'Fri':4,'Sat':5,'Sun':6}
ALIASES={'pe-drift':'proposal-drift-check','pricer':'pricer-judgment','closeout-weekly':'closeout-check-builder','closeout-builder':'closeout-check-builder'}

def days(rule):
 if rule=='Jan/Apr/Jul/Oct 5th':return {'days':list(range(7)),'months':[1,4,7,10],'month_day':5}
 if '-' in rule:
  first,last=rule.split('-');start=DAY[first];end=DAY[last];return {'days':[(start+i)%7 for i in range((end-start)%7+1)]}
 return {'days':[DAY[name] for name in rule.split('/')]}

def parse(text,prior):
 markers=list(re.finditer(r'^=+\s*JOB LIST\b.*$',text,re.M))
 if not markers:raise ValueError('shift-rules JOB LIST missing; previous plan retained')
 section=text[markers[-1].end():].split('NOT SCHEDULED',1)[0]
 old={r['job']:r for r in prior.get('jobs',[])};jobs=[];shifts={};shift=None
 def add(name,rule,procedure,order,suborder=0):
  previous=old.get(name) or old.get(ALIASES.get(name,'')) or {}
  job={k:v for k,v in previous.items() if k not in ['job','shift','days','months','month_day','procedure','anchor_rank','deadline','anchor_time']}
  job.update(job=name,shift=shift,procedure='gate/procedures/'+procedure,order=order,suborder=suborder,dayRule=rule,**days(rule))
  if not job.get('gate'):job['scheduled_work']=True
  jobs.append(job)
 for line in section.splitlines():
  heading=re.match(r'^(MORNING|MIDDAY|EVENING)\s*\((\d{1,2}):(\d{2})\s*(AM|PM)',line)
  if heading:
   shift=heading[1].lower();hour=int(heading[2])%12+(12 if heading[4]=='PM' else 0);shifts[shift]=f'{hour:02}:{int(heading[3]):02}';continue
  entry=re.match(r'^\s*(\d+)\.\s+(.+)',line)
  if not entry:continue
  if not shift:raise ValueError('JOB LIST entry before its shift heading')
  order=int(entry[1]);body=entry[2]
  special=list(re.finditer(r'(Mon|Tue|Wed|Thu|Fri|Sat|Sun)\s+FIRST\s+([a-z][a-z0-9-]+)\s*\(([a-z0-9-]+\.txt)',body))
  if special:
   for part in special:add(part[2],part[1],part[3],order)
   continue
  split=re.split(r'\.{2,}',body,maxsplit=1)
  if len(split)!=2:raise ValueError('Unrecognized JOB LIST line: '+str(order)+' '+shift)
  header,tail=split
  match=re.match(r'^(Jan/Apr/Jul/Oct\s+5th|(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)(?:[-/](?:Mon|Tue|Wed|Thu|Fri|Sat|Sun))*)\s+(?:FIRST\s+)?([a-z][a-z0-9-]+)(.*)$',header.strip())
  if not match:raise ValueError('Unrecognized day rule in JOB LIST: '+header.strip())
  rule=re.sub(r'\s+',' ',match[1]);names=[match[2]]
  following=re.search(r'\bthen\s+([a-z][a-z0-9-]+)',match[3])
  if following:names.append(following[1])
  procedures=list(dict.fromkeys(re.findall(r'([a-z][a-z0-9-]*\.txt)',tail)))
  if len(procedures)<len(names):raise ValueError('JOB LIST procedure missing for '+', '.join(names))
  for index,name in enumerate(names):add(name,rule,procedures[index],order,index)
 if set(shifts)!={'morning','midday','evening'} or not jobs:raise ValueError('Incomplete shift JOB LIST')
 identities=[(r['shift'],r['job']) for r in jobs]
 if len(set(identities))!=len(identities):raise ValueError('Duplicate shift/job entry in JOB LIST')
 config={**copy.deepcopy(prior),'shifts':shifts,'jobs':jobs,'jobListSource':'gate/procedures/shift-rules.txt#JOB-LIST','jobListSHA256':hashlib.sha256(section.encode()).hexdigest()}
 return config

def applicable(job,reference):
 return reference.weekday() in job['days'] and (not job.get('months') or reference.month in job['months']) and (not job.get('month_day') or reference.day==job['month_day'])
