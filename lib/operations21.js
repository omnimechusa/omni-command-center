/* Shared presentation model. Existing export fields only; missing is never zero. */
(function(root){
 'use strict';
 const inFamily=(department,family)=>typeof department==='string'&&department.endsWith(family);
 const sum=(rows,key)=>rows.length&&rows.every(r=>Number.isFinite(r[key]))?rows.reduce((n,r)=>n+r[key],0):null;
 function metrics(feed,family,period){
  const rows=Object.entries(feed.departments||{}).filter(([d])=>inFamily(d,family)).map(([,v])=>v.periods?.[period]||{}),field=sum(rows,'field_hours'),billed=sum(rows,'billed_hours'),gross=sum(rows,'margin_dollars'),income=sum(rows,'margin_revenue');
  return {billings:sum(rows,'billings'),efficiency:field>0&&billed!==null?billed/field*100:null,margin:gross,margin_pct:income&&gross!==null?gross/income*100:null};
 }
 function matrix(feed,family){
  const visits=(feed.visits||[]).filter(v=>inFamily(v.department,family)),people=new Map();
  for(const visit of visits){const names=visit.people?.length?visit.people:[{id:'unknown',name:'Assignment not provided'}];for(const person of names){const key=String(person.id);if(!people.has(key))people.set(key,{...person,days:{}});const date=visit.scheduled_local.slice(0,10),day=people.get(key).days;day[date]=day[date]||[];if(!day[date].some(v=>v.id===visit.id))day[date].push(visit);}}
  return [...people.values()].sort((a,b)=>(a.id==='unknown')-(b.id==='unknown')||a.name.localeCompare(b.name));
 }
 function timecards(feed,family){return (feed.people||[]).map(p=>({...p,cards:p.cards.map(c=>({...c,rows:c.rows.filter(r=>inFamily(r.department,family)||!r.department)})).filter(c=>c.rows.length)})).filter(p=>p.cards.length);}
 root.CCOperations21={inFamily,metrics,matrix,timecards};if(typeof module==='object')module.exports=root.CCOperations21;
})(globalThis);
