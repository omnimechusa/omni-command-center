// Port of C:/OmniAgent/maint/dispatch19.py. No author/audit inference.
function truth(value){return !!value&&(typeof value!=='object'||Object.keys(value).length>0);}
export function assignment(detail){
  if(!Object.hasOwn(detail,'primaryTechnician')||!Object.hasOwn(detail,'extraTechnicians'))return ['unknown',null,'unknown'];
  const primary=detail.primaryTechnician,extras=detail.extraTechnicians??[];
  if(!truth(primary)&&!truth(extras))return ['unassigned',null,'unassigned'];
  if(!Array.isArray(extras))return ['unknown',null,'unknown'];
  const names=[],ids=[];for(const row of [...(truth(primary)?[primary]:[]),...extras]){
    if(!row||typeof row!=='object'||Array.isArray(row))return ['unknown',null,'unknown'];
    const name=row.name||row.displayName||row.fullName||[row.firstName,row.lastName].filter(Boolean).join(' ');
    if(!name)return ['unknown',null,'unknown'];names.push(name);if(row.id||row.employeeId)ids.push(row.id||row.employeeId);
  }
  return names.length?[names.join('; '),ids.join(';')||null,'assigned']:['unassigned',null,'unassigned'];
}
function ptDay(value){
  if(typeof value==='string'&&!/(Z|[+-]\d{2}:\d{2})$/i.test(value))return /^\d{4}-\d{2}-\d{2}/.test(value)?value.slice(0,10):null;
  const date=typeof value==='number'?new Date(value*(value>1e11?1:1000)):new Date(value);
  if(!Number.isFinite(date.getTime())||!value)return null;
  const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'America/Los_Angeles',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(date).map(p=>[p.type,p.value]));return parts.year+'-'+parts.month+'-'+parts.day;
}
export async function enrichVisits(visits,get,now,{concurrency=4}={}){
  const today=ptDay(now),tomorrow=new Date(Date.parse(today+'T12:00:00Z')+86400000).toISOString().slice(0,10),window=new Set([today,tomorrow]);
  const audit={window:[today,tomorrow],detailReads:0,assigned:0,unassigned:0,unknown:0,failedReads:0};
  const selected=visits.filter(v=>window.has(ptDay(v.scheduledFor)));let cursor=0;
  await Promise.all(Array.from({length:Math.min(concurrency,selected.length)},async()=>{while(cursor<selected.length){const visit=selected[cursor++];audit.detailReads++;let value;try{value=await get('/v1/visits/'+encodeURIComponent(visit.id)+'?include=technicians');}catch{audit.failedReads++;}
    const [name,id,state]=value&&typeof value==='object'?assignment(value):['unknown',null,'unknown'];
    Object.assign(visit,{technicianName:name,technicianId:id,assignmentStatus:state,assignmentSource:'GET /v1/visits/{id}?include=technicians'+(state==='unknown'?' \u00b7 assigned technician not returned':'')});audit[state]++;
  }}));return audit;
}
