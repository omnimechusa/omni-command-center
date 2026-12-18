(function(root){
 'use strict';
 const family=value=>/construction$/i.test(value||'')?'Construction':/service(?:\/maintenance)?$/i.test(value||'')?'Service':null;
 function areas(person){const title=String(person.title||''),name=String(person.name||'');if(/\bhook\b/i.test(name))return ['Construction','Service'];if(/admin|office|president/i.test(title))return [];if(/service|technician/i.test(title))return ['Service'];if(/construction|install|project manager/i.test(title))return ['Construction'];const count={Construction:0,Service:0};for(const r of person.cards?.[0]?.rows||[]){const f=family(r.department);if(f)count[f]++;}const highest=Math.max(...Object.values(count));return highest?Object.keys(count).filter(k=>count[k]===highest):[];}
 function people(feed,area){return (feed.people||[]).filter(p=>areas(p).includes(area));}
 const finite=v=>typeof v==='number'&&Number.isFinite(v);
 const sum=(rows,key)=>rows.length&&rows.every(r=>finite(r[key]))?rows.reduce((n,r)=>n+r[key],0):null;
 function groups(person,card){
  const map=new Map();for(const row of card.rows||[]){const job=String(row.job_number||row.job_id||row.action||'Non-job'),key=String(row.work_date||'')+'|'+job;if(!map.has(key))map.set(key,{id:'tc31|'+person.id+'|'+card.id+'|'+key,personId:person.id,cardId:card.id,name:person.name,date:row.work_date,job,jobName:row.job_name||row.action||'Non-job time',entries:[]});map.get(key).entries.push(row);}
  const days=new Map();for(const row of card.rows||[]){if(!days.has(row.work_date))days.set(row.work_date,[]);days.get(row.work_date).push(row);}
  for(const g of map.values()){
   g.entries.sort((a,b)=>String(a.clocked_start||a.recorded_start).localeCompare(String(b.clocked_start||b.recorded_start))||String(a.id).localeCompare(String(b.id)));g.reported=sum(g.entries,'reported_hours');g.clocked=sum(g.entries,'clocked_hours');g.allocated=sum(g.entries,'allocated_hours');g.scheduled=sum(g.entries,'scheduled_hours');g.changed=g.entries.some(r=>r.timestamps_changed);g.anomaly=g.changed||g.entries.some(r=>r.variance===true||r.clocked_start&&r.clocked_end&&Date.parse(r.clocked_end)<Date.parse(r.clocked_start));
   const rows=days.get(g.date)||[],worked=rows.filter(r=>!/lunch|meal.?break/i.test(r.action||'')),intervals=worked.filter(r=>r.clocked_start&&r.clocked_end).map(r=>[Date.parse(r.clocked_start),Date.parse(r.clocked_end)]).sort((a,b)=>a[0]-b[0]);let gap=false,end=intervals[0]?.[1];for(const [a,b]of intervals.slice(1)){if(a-end>=30*60000)gap=true;end=Math.max(end,b);}const explicit=rows.some(r=>/lunch|meal.?break/i.test(r.action||'')||r.missed_lunch===false),hours=sum(worked,'clocked_hours');g.possibleMissedLunch=rows.some(r=>r.missed_lunch===true)||!explicit&&!gap&&finite(hours)&&hours>5;
   g.version=JSON.stringify(g.entries.map(r=>[String(r.id||''),String(r.clocked_start||''),String(r.clocked_end||''),String(r.recorded_start||''),String(r.recorded_end||''),String(r.reported_hours??''),String(r.allocated_hours??''),String(r.editor_id||'')]));
  }
  return [...map.values()].sort((a,b)=>String(b.date).localeCompare(String(a.date))||a.job.localeCompare(b.job,undefined,{numeric:true}));
 }
 function find(feed,area,id){for(const p of people(feed,area))for(const c of p.cards||[]){const row=groups(p,c).find(g=>g.id===id);if(row)return row;}return null;}
 function approved(state,row){return state?.docs?.[row.id]?.status==='approved'&&state.docs[row.id].sourceVersion===row.version;}
 root.CCTimecards31={areas,people,groups,find,approved};if(typeof module==='object')module.exports=root.CCTimecards31;
})(globalThis);
