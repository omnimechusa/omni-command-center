/* Shared presentation model. Existing export fields only; missing is never zero. */
(function(root){
 'use strict';
 const inFamily=(department,family)=>typeof department==='string'&&department.endsWith(family);
 const sum=(rows,key)=>rows.length&&rows.every(r=>Number.isFinite(r[key]))?rows.reduce((n,r)=>n+r[key],0):null;
 function metrics(feed,family,period){
  const departments=Object.entries(feed.departments||{}).filter(([d])=>inFamily(d,family)).map(([,v])=>v),payments=departments.map(v=>v.cost_to_get_paid||{}),fees=sum(payments,'fees'),collected=sum(payments,'collected'),rows=departments.map(v=>v.periods?.[period]||{}),field=sum(rows,'field_hours'),billed=sum(rows,'billed_hours'),gross=sum(rows,'margin_dollars'),income=sum(rows,'margin_revenue');
  return {fees,collected,fee_pct:collected>0&&fees!==null?fees/collected*100:null,billings:sum(rows,'billings'),efficiency:field>0&&billed!==null?billed/field*100:null,margin:gross,margin_pct:income&&gross!==null?gross/income*100:null};
 }
 function matrix(feed,family){
  const visits=(feed.visits||[]).filter(v=>inFamily(v.department,family)),people=new Map();
  for(const visit of visits){const names=visit.people?.length?visit.people:[{id:'unknown',name:'Assignment not provided'}];for(const person of names){const key=String(person.name||person.id).trim().toLowerCase().replace(/\s+/g,' ');if(!people.has(key))people.set(key,{...person,days:{}});const date=visit.scheduled_local.slice(0,10),day=people.get(key).days;day[date]=day[date]||[];if(!day[date].some(v=>v.id===visit.id))day[date].push(visit);}}
  return [...people.values()].sort((a,b)=>(a.id==='unknown')-(b.id==='unknown')||a.name.localeCompare(b.name));
 }
 function dispatchMatrix(feed,family,layout='person'){
  if(layout==='person')return matrix(feed,family);
  const jobs=new Map();
  for(const visit of (feed.visits||[]).filter(v=>inFamily(v.department,family))){const id=String(visit.job_id||visit.job_number||'visit:'+visit.id);if(!jobs.has(id))jobs.set(id,{id,name:(visit.job_number?'#'+visit.job_number+' ':'')+(visit.job_name||visit.property||'Job name not supplied'),days:{}});const days=jobs.get(id).days,key=visit.scheduled_local.slice(0,10);days[key]=days[key]||[];if(!days[key].some(v=>v.id===visit.id))days[key].push(visit);}
  return [...jobs.values()].sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true}));
 }
 function timecards(feed,family){return (feed.people||[]).filter(p=>p.cards.some(c=>c.rows.some(r=>inFamily(r.department,family)||!r.department)));}

 root.CCOperations21={inFamily,metrics,matrix,dispatchMatrix,timecards};if(typeof module==='object')module.exports=root.CCOperations21;
})(globalThis);
