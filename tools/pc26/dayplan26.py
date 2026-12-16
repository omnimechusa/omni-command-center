"""Publish a current plan plus an explicitly provisional next-day plan.

Preserves tonight's active day rules; never dates a source check in the future.
No Claude trigger or schedule change occurs here.
"""
from datetime import timedelta,datetime,timezone
import json,hashlib,copy

def publish(plan,config,reference,gate_dir,out,make_plan,atomic):
 current=copy.deepcopy(plan)
 future=make_plan(config,reference+timedelta(days=1),gate_dir)
 future['checked_at']=reference.isoformat()
 future['generatedAt']=datetime.now(timezone.utc).isoformat()
 future['provisional']=True
 future['note']='Next-day day rules generated now; actual next-day gate freshness is not yet known. Re-evaluate at the next normal plan run.'
 # Future gate checks cannot be claimed fresh from today's gate snapshots.
 for job in future['jobs']:
  if job.get('gate'):
   job.update(has_work=True,blocked=True,reason='next_day_gate_not_yet_checked')
 target='dayplans/'+future['date']+'.json'
 encoded=json.dumps(future,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()
 current['generatedAt']=datetime.now(timezone.utc).isoformat()
 current['nextDayPlan']={'date':future['date'],'path':'gate/'+target,'generatedAt':future['generatedAt'],'provisional':True,'contentSHA256':hashlib.sha256(encoded).hexdigest()}
 atomic(out/'dayplans'/(future['date']+'.json'),future)
 atomic(out/'dayplans'/(current['date']+'.json'),current)
 atomic(out/'dayplan.json',current)
 return current,future
