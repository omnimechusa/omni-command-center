// Port of the v61 C:/OmniAgent/service/jobs-index.py build(), including legacy null fields.
const get=(o,k)=>o[k]??null;
function localStamp(value){
  if(typeof value!=='number')return String(value||'');
  const date=new Date(value*(value>1e11?1:1000));
  const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'America/Los_Angeles',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23',timeZoneName:'longOffset'}).formatToParts(date).map(p=>[p.type,p.value]));
  const offset=parts.timeZoneName.replace('GMT','')||'+00:00';
  const fraction=date.getUTCMilliseconds()?'.'+String(date.getUTCMilliseconds()*1000).padStart(6,'0'):'';
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:${parts.second}${fraction}${offset}`;
}
function pythonJSON(value){
  if(Array.isArray(value))return '['+value.map(pythonJSON).join(', ')+']';
  if(value&&typeof value==='object')return '{'+Object.entries(value).map(([k,v])=>pythonJSON(k)+': '+pythonJSON(v)).join(', ')+'}';
  return JSON.stringify(value).replace(/[\u007f-\uffff]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0'));
}
export function buildServiceIndex({jobs,visits,scorecard={},updatedAt}){
  const grouped=new Map();for(const visit of visits){const key=visit.jobId; if(!grouped.has(key))grouped.set(key,[]);grouped.get(key).push(visit);}
  const result=[],reports=[];
  for(const job of jobs){
    const number=String(job.customIdentifier||'');if(!number||!job.id)continue;
    const sourceDepartment=(job.departments||[])[0]?.name||'',name=job.jobTypeName||'';
    const maintenance=!!job.serviceAgreementId||name.includes('Maintenance Member')||sourceDepartment==='Maintenance'||name.includes('On Maintenance');
    const jobType=maintenance?'maintenance':sourceDepartment.includes('Service')||!sourceDepartment?'service':'construction';
    const item={jobNumber:number,jobId:job.id,projectId:get(job,'projectId'),department:scorecard[number]||sourceDepartment,jobType,buildOpsJobType:get(job,'jobTypeName'),customer:get(job,'customerName'),property:get(job,'customerPropertyName'),visitDates:[],reportIds:[]};
    for(const visit of grouped.get(job.id)||[]){
      const day=localStamp(visit.startTime||visit.scheduledFor||visit.submittedDate||'').slice(0,10);
      if(day)item.visitDates.push(day);if(visit.id)item.reportIds.push(visit.id);
      const text=visit.technicianReport||visit.notes||'',url=visit.techReport||'';
      if(text||url)reports.push({id:get(visit,'id'),jobId:job.id,jobNumber:number,date:day,author:visit.technicianName||visit.submittedBy||'',text:typeof text==='string'?text:pythonJSON(text),url,kind:'visit'});
    }
    item.visitDates=[...new Set(item.visitDates)].sort();result.push(item);
  }
  return {updatedAt,source:'BuildOps Public API (GET only)',jobs:result,reports};
}
