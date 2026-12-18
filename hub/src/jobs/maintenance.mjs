import {catalog} from './catalogs.mjs';
import {enrichVisits} from './dispatch-enrichment.mjs';
import {JobBlocked} from './errors.mjs';
const get=(row,key)=>row[key]??null;
function day(value){
 if(typeof value==='number'&&value){const result=new Date(value*1000);if(!Number.isFinite(result.getTime()))throw new JobBlocked('maintenance_timestamp_invalid');return result.toISOString().slice(0,10);}
 if(typeof value==='string'&&/^\d{4}/.test(value)){const d=value.slice(0,10);return /^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))?d:null;}return null;
}
const diff=(a,b)=>(Date.parse(a+'T00:00:00Z')-Date.parse(b+'T00:00:00Z'))/86400000;
const quarter=d=>d?d.slice(0,4)+'Q'+(Math.floor((Number(d.slice(5,7))-1)/3)+1):null;
export function buildMaintenance({jobs,visits,agreements,agreementTypes,purchaseOrders,today,updatedAt}){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(today))throw new JobBlocked('maintenance_today_required');
 const TYPE=new Map(agreementTypes.map(r=>[r.id,r.name||r.tagName||null])),AGR=new Map(agreements.map(r=>[r.id,r])),byVisit=new Map(),byPO=new Map();
 for(const v of visits){if(!byVisit.has(v.jobId))byVisit.set(v.jobId,[]);byVisit.get(v.jobId).push(v);}
 for(const p of purchaseOrders)if(p.jobId){if(!byPO.has(p.jobId))byPO.set(p.jobId,[]);byPO.get(p.jobId).push(p);}
 const trips={},lanes={};
 for(const job of jobs){const aid=job.serviceAgreementId;if(!aid)continue;const agreement=AGR.get(aid)||{},vs=[...(byVisit.get(job.id)||[])].sort((a,b)=>(a.scheduledFor||0)-(b.scheduledFor||0)),dates=vs.filter(v=>v.scheduledFor).map(v=>day(v.scheduledFor));
   if(dates.some(d=>!d))throw new JobBlocked('maintenance_visit_date_invalid');
   const next=dates.filter(d=>d>=today).sort()[0]??null,last=dates.filter(d=>d<today).sort().at(-1)??null,due=day(job.dueDate)||next||last,status=get(job,'status'),pos=byPO.get(job.id)||[],livePO=pos.filter(p=>!['Void','Voided'].includes(p.status));
   const lane=['Canceled','Cancelled'].includes(status)?'canceled':status==='Skipped'?'skipped':['Complete','Closed'].includes(status)?'done':status==='Overdue'||due&&diff(today,due)>10&&['Unscheduled','Scheduled','Open','Overdue','In Progress'].includes(status)?'late':status==='Unscheduled'||!next?'unscheduled':'scheduled';
   const needsOrder=['scheduled','unscheduled','late'].includes(lane)&&!livePO.length&&(!next||diff(next,today)<=21||lane!=='scheduled');
   trips[job.id]={job:job.customIdentifier||get(job,'jobNumber'),jobId:job.id,agreementId:aid,agreementNo:get(agreement,'agreementNumber'),agreement:get(agreement,'agreementName'),plan:TYPE.get(agreement.serviceAgreementTypeId)??null,kind:get(job,'jobTypeName'),customer:get(job,'customerName'),property:get(job,'customerPropertyName'),status,lane,next,last,due,quarter:quarter(due),inThisQ:!!due&&quarter(due)===quarter(today),visits:vs.map(v=>({n:get(v,'visitNumber'),status:get(v,'status'),date:day(v.scheduledFor)||'',tech:v.submittedBy&&typeof v.submittedBy==='object'?v.submittedBy.username??null:null})),pos:pos.map(p=>({po:get(p,'poNumber'),status:get(p,'status'),vendor:get(p,'vendorName'),expectedBy:day(p.expectedByDate)||'',total:get(p,'totalCost'),visitId:get(p,'visitId')})),needsOrder,ordered:!!livePO.length};lanes[lane]=(lanes[lane]||0)+1;
 }
 const ags={};for(const a of agreements){const mine=Object.values(trips).filter(t=>t.agreementId===a.id),start=day(a.startDate),end=day(a.endDate),fut=mine.filter(t=>['scheduled','unscheduled','late'].includes(t.lane)),done=mine.filter(t=>t.lane==='done'&&t.inThisQ),lastVisit=mine.map(t=>t.last).filter(Boolean).sort().at(-1)??null;
   ags[a.id]={no:get(a,'agreementNumber'),name:get(a,'agreementName'),plan:TYPE.get(a.serviceAgreementTypeId)??null,customerId:get(a,'customerId'),start,end,created:day(a.audit?.createdDate)||'',trips:mine.length,openTrips:fut.length,doneThisQ:done.length,lastVisit,isNew:!!start&&diff(today,start)<=45&&start<=today,expiring:!!end&&diff(end,today)>=0&&diff(end,today)<=60,noTripsEver:!mine.length,nothingAhead:!fut.length};
 }
 return {trips:{updatedAt,docs:trips},agreements:{updatedAt,docs:ags},lanes};
}
export function quoteProjection({jobs,quotes,updatedAt}){
 const departments=new Set(jobs.flatMap(j=>(j.departments||[]).filter(d=>/Service|Maintenance/i.test(d.name||'')).map(d=>d.id))),docs={};
 for(const q of quotes)if(['Sent','SentToCustomer','CustomerViewed','Pending Approval','Awaiting Approval'].includes(q.status)&&(departments.has(q.departmentId)||q.serviceAgreementId))docs[q.id]=q;
 return {updatedAt,docs};
}

// Broader authoritative API candidate. It is intentionally NOT on the manual route allowlist.
// Retiring the multi-output PC Maintenance task is forbidden while its other feeds/browser parts remain.
export function createMaintenanceCandidate({buildOps}){
 const root='Open Construction Projects/Claude outputs/boards/maint/';
 const outputPaths=['trips.json','agreements.json','quotes.json','service-jobs.json'].map(name=>root+name);
 return {id:'maintenance-api',paths:outputPaths,async build({now}){
   const get=buildOps.get.bind(buildOps);
   const [jobs,visits,agreements,agreementTypes,purchaseOrders,quotes]=await Promise.all([
     catalog(get,'/v1/jobs',{pageParameter:'limit'}),catalog(get,'/v1/visits'),catalog(get,'/v1/service-agreements'),catalog(get,'/v1/service-agreement-types'),catalog(get,'/v1/purchase-orders'),catalog(get,'/v1/quotes')]);
   await enrichVisits(visits,get,now);
   // PC date.today is Pacific; its day(numeric source timestamp) deliberately uses UTC.
   const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'America/Los_Angeles',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(now)).map(p=>[p.type,p.value]));
   const today=parts.year+'-'+parts.month+'-'+parts.day,stamp=new Date(now).toISOString().replace(/\.\d{3}Z$/,'+00:00'),value=buildMaintenance({jobs,visits,agreements,agreementTypes,purchaseOrders,today,updatedAt:stamp});
   const raw={};for(const job of jobs){const dep=job.departments?.[0]?.name||'',name=job.jobTypeName||'',maintenance=!!job.serviceAgreementId||name.includes('Maintenance Member')||dep==='Maintenance'||name.includes('On Maintenance');if(maintenance||dep.includes('Service')||!dep)raw[job.id]=job;}
   const envelopes=[value.trips,value.agreements,quoteProjection({jobs,quotes,updatedAt:stamp}),{updatedAt:stamp,docs:raw}];
   return {rows:Object.keys(value.trips.docs).length,outputs:envelopes.map((envelope,i)=>({path:outputPaths[i],value:envelope,validate:document=>{if(typeof document.updatedAt!=='string'||!document.docs||Array.isArray(document.docs)||typeof document.docs!=='object')throw new JobBlocked('maintenance_envelope_contract');}}))};
 }};
}
