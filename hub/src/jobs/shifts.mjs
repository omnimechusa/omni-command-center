import {JobBlocked} from './errors.mjs';
import {sha256} from './runtime.mjs';
const fresh=(stamp,at,maxMs)=>Number.isFinite(Date.parse(stamp))&&Date.parse(stamp)<=at&&at-Date.parse(stamp)<maxMs;
export function gateStatus(gate,now){
  if(gate===null||gate===undefined)return {has_work:true,items:[],reason:'missing_or_unreadable',blocked:true};
  if(typeof gate!=='object'||Array.isArray(gate))return {has_work:true,items:[],reason:'invalid_gate',blocked:true};
  const isFresh=gate&&fresh(gate.checked_at,Date.parse(now),7200000),items=Array.isArray(gate?.items)?gate.items:[];
  const empty=isFresh&&gate.complete===true&&gate.blocked!==true&&gate.has_work===false;
  return {has_work:!empty,items,reason:empty?'fresh_complete_empty':'work_or_fail_open',blocked:!isFresh||gate?.blocked===true||gate?.complete!==true,source_checked_at:gate?.checked_at??null,item_count:gate?.item_count??items.length,truncated:gate?.truncated??false};
}
export function detectChanges(current,previous){
  if(!current||current.complete!==true||!Array.isArray(current.files))throw new JobBlocked('change_source_incomplete');
  const next={},changes=[];
  for(const row of current.files){if(!row.id||typeof row.fingerprint!=='string'||Object.hasOwn(next,row.id))throw new JobBlocked('change_metadata_invalid');next[row.id]=row.fingerprint;if(previous?.[row.id]!==row.fingerprint)changes.push({kind:Object.hasOwn(previous||{},row.id)?'modified':'added',id:row.id,fingerprint:row.fingerprint});}
  for(const id of Object.keys(previous||{}))if(!Object.hasOwn(next,id))changes.push({kind:'removed',id,fingerprint:previous[id]});
  return {changes,next};
}
export function gateFromSources({sources,baseline={},now,itemCap=100}){
  if(!sources.length||sources.some(s=>!s.complete||!fresh(s.checkedAt,Date.parse(now),s.maxAgeMs??7200000)))return {gate:{checked_at:now,has_work:true,items:[],complete:false,blocked:true,reason:'source_missing_stale_or_incomplete'},baseline};
  const next={},all=[];for(const source of sources){if(!source.id||Object.hasOwn(next,source.id))throw new JobBlocked('duplicate_gate_source');const result=detectChanges(source,baseline[source.id]);next[source.id]=result.next;all.push(...result.changes.map(c=>({...c,source:source.id})));}
  return {gate:{checked_at:now,has_work:!!all.length,items:all.slice(0,itemCap),item_count:all.length,truncated:all.length>itemCap,complete:true},baseline:next};
}
export function buildDayplan(config,gates,now){
  if(config.timezone!=='America/Los_Angeles'||!Array.isArray(config.jobs)||!config.shifts)throw new JobBlocked('dayplan_config_missing');
  const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:config.timezone,year:'numeric',month:'2-digit',day:'2-digit',weekday:'short'}).formatToParts(new Date(now)).map(p=>[p.type,p.value]));
  const date=parts.year+'-'+parts.month+'-'+parts.day,weekday=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].indexOf(parts.weekday),shiftOrder=Object.keys(config.shifts);
  const jobs=config.jobs.filter(j=>j.days.includes(weekday)&&(!j.months?.length||j.months.includes(Number(parts.month)))&&(!j.month_day||j.month_day===Number(parts.day))).map(j=>{
    const status=j.gate?gateStatus(gates[j.gate],now):j.scheduled_work===true?{has_work:true,items:[],reason:'scheduled_work_due',blocked:false}:null;
    if(!status)throw new JobBlocked('job_requires_gate_or_schedule');
    return {...j,...status,anchor_time:j.anchor_time??null};
  }).sort((a,b)=>shiftOrder.indexOf(a.shift)-shiftOrder.indexOf(b.shift)||(a.order??a.anchor_rank??2)-(b.order??b.anchor_rank??2)||(a.suborder??0)-(b.suborder??0)||String(a.deadline??'99:99').localeCompare(b.deadline??'99:99')||a.job.localeCompare(b.job));
  return {date,checked_at:now,timezone:config.timezone,shifts:config.shifts,jobs,jobListSource:config.jobListSource??null,jobListSHA256:config.jobListSHA256??null};
}
export const shiftSplit=[
 ['bid-refresh-evening','scan/due-date delta and alert candidate data','mail scope and filing/CRM business-write approval required'],
 ['bid-refresh','scan/due-date/alert data','bid card judgment stays Claude'],
 ['lucas-filing','folder plan only','mailbox app policy required; no actual moves in this task'],
 ['folder-manual-watch','exact source fingerprint delta','complete shared folder source required'],
 ['closeout-weekly','status/list/completion table data','approved status order and list schema required'],
 ['closeout-builder','data/table assembly','browser/PDF source provenance and judgment retained'],
 ['tool-purchase','employee purchase synchronization data','existing source/approval schema required'],
 ['quarterly-financing','read-only fixed-template finance tables','no sends; existing send route remains'],
 ['fk-sync','file/change delta manifest','no project push/procedure removal in this worker'],
 ['sop-sync','fingerprint drift detection','Claude writes a fix only if actual drift'],
 ['pe-drift','fingerprint drift detection','Claude writes a fix only if actual drift'],
 ['wrapup-mtw','legacy tables and sections','narrative/evidence judgment stays; no source inference'],
 ['wrapup-thu','legacy tables and sections','same Thursday schedule/recipient; no sends'],
 ['wrapup-fri','legacy tables and sections','same Friday schedule/recipient; no sends']
].map(([job,code,retained])=>({job,code,retained,actualPublishedMatches:0,removeFromProcedure:false}));
export const judgmentGates=['permit-check','bid-builder','content-nightly','content-weekly','city-pages','site-check-chrome','systems-review','pricer'];
export function changedSourceKey(rows){return sha256(Buffer.from(JSON.stringify(rows)));}
