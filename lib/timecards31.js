(function(root){
 'use strict';
 const family=value=>/construction$/i.test(value||'')?'Construction':/service(?:\/maintenance)?$/i.test(value||'')?'Service':null;
 function areas(person){const title=String(person.title||''),name=String(person.name||'');if(/\bhook\b/i.test(name))return ['Construction','Service'];if(/admin|office|president/i.test(title))return [];if(/service|technician/i.test(title))return ['Service'];if(/construction|install|project manager/i.test(title))return ['Construction'];const count={Construction:0,Service:0};for(const r of person.cards?.[0]?.rows||[]){const f=family(r.department);if(f)count[f]++;}const highest=Math.max(...Object.values(count));return highest?Object.keys(count).filter(k=>count[k]===highest):[];}
 function people(feed,area){return (feed.people||[]).filter(p=>areas(p).includes(area));}
 const finite=v=>typeof v==='number'&&Number.isFinite(v);
 const sum=(rows,key)=>rows.length&&rows.every(r=>finite(r[key]))?rows.reduce((n,r)=>n+r[key],0):null;
 function groups(person,card){
  const start=r=>Date.parse(r.clocked_start||r.recorded_start),end=r=>Date.parse(r.clocked_end||r.recorded_end);
  const clean=(card.rows||[]).filter(r=>start(r)!==end(r));
  const map=new Map();for(const row of clean){const job=String(row.job_number||row.job_id||row.action||'Non-job'),key=String(row.work_date||'')+'|'+job;if(!map.has(key))map.set(key,{id:'tc31|'+person.id+'|'+card.id+'|'+key,personId:person.id,cardId:card.id,name:person.name,date:row.work_date,job,jobName:row.job_name||row.action||'Non-job time',entries:[]});map.get(key).entries.push(row);}
  const days=new Map();for(const row of clean){if(!days.has(row.work_date))days.set(row.work_date,[]);days.get(row.work_date).push(row);}
  const flagged=new Set();
  const work=r=>!/(?:non.?billable|\bU?PTO\b|holiday|paid time off|vacation|lunch|meal.?break|parts run)/i.test([r.action,r.job_name,r.job_number,r.job_id,r.event_type].join(' '));
  for(const g of map.values()){
   g.entries.sort((a,b)=>String(a.clocked_start||a.recorded_start).localeCompare(String(b.clocked_start||b.recorded_start))||String(a.id).localeCompare(String(b.id)));g.reported=sum(g.entries,'reported_hours');g.clocked=sum(g.entries,'clocked_hours');g.allocated=sum(g.entries,'allocated_hours');g.scheduled=sum(g.entries,'scheduled_hours');g.changed=g.entries.some(r=>r.timestamps_changed);g.anomaly=g.changed||g.entries.some(r=>r.variance===true||r.clocked_start&&r.clocked_end&&Date.parse(r.clocked_end)<Date.parse(r.clocked_start));
   const rows=days.get(g.date)||[],worked=rows.filter(work);
   const explicit=rows.some(r=>/lunch|meal.?break/i.test(r.action||'')&&(end(r)-start(r)>=1800000||r.clocked_hours>=0.5));
   const distinct=new Map();
   for(const r of g.entries)distinct.set(Number.isFinite(start(r))&&end(r)>start(r)?[start(r),end(r)].join(':'):r,r);
   g.visible=[...distinct.values()];
   const spans=worked.filter(r=>end(r)>start(r)).sort((a,b)=>start(a)-start(b));
   let high=-Infinity,ms=0,gap=false;
   for(const r of spans){if(Number.isFinite(high)&&start(r)-high>=1800000)gap=true;ms+=Math.max(0,end(r)-Math.max(start(r),high));high=Math.max(high,end(r));}
   g.uniqueDayHours=spans.length?ms/3600000:null;
   g.overlap=g.entries.some(a=>spans.some(b=>a!==b&&start(a)<end(b)&&start(b)<end(a)&&end(a)>start(a)));
   g.holiday=g.entries.some(r=>/holiday|paid time off|vacation/i.test([r.action,r.job_name,r.event_type].join(' ')));
   g.reported=sum(g.visible,'reported_hours');
   g.possibleMissedLunch=!flagged.has(g.date)&&g.entries.some(work)&&!explicit&&!gap&&g.uniqueDayHours>5;
   if(g.possibleMissedLunch)flagged.add(g.date);
   const first=g.entries[0];
   if(/non.?billable/i.test(g.job)){
    g.job=first.event_type||'Non-job time';
    g.jobName=[...new Set(g.entries.map(e=>e.event_type).filter(t=>t&&t!==g.job))].join(', ');
   }
   g.version=JSON.stringify(g.entries.map(r=>[String(r.id||''),String(r.clocked_start||''),String(r.clocked_end||''),String(r.recorded_start||''),String(r.recorded_end||''),String(r.reported_hours??''),String(r.allocated_hours??''),String(r.editor_id||'')]));
  }
  return [...map.values()].sort((a,b)=>String(b.date).localeCompare(String(a.date))||a.job.localeCompare(b.job,undefined,{numeric:true}));
 }
 function find(feed,area,id){for(const p of people(feed,area))for(const c of p.cards||[]){const row=groups(p,c).find(g=>g.id===id);if(row)return row;}return null;}
 function approved(state,row){return state?.docs?.[row.id]?.status==='approved'&&state.docs[row.id].sourceVersion===row.version;}
 root.CCTimecards31={areas,people,groups,find,approved};if(typeof module==='object')module.exports=root.CCTimecards31;
})(globalThis);
