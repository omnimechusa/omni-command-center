/* R31 shared policies; presentation never invents missing source values. */
(function(root){
 'use strict';
 const construction=[['act','Needs you'],['week','Dispatch'],['todo','To Do'],['kpis','KPIs'],['field','Field Reports'],['visits','Job/Visit Reports'],['checkins','Daily Check-ins'],['materials','Materials'],['closeout','Closeout'],['warranty','Warranty'],['metrics','Metrics'],['timecards','Time Cards'],['review','Review']];
 const service=[['act','Needs you'],['dispatch','Dispatch'],['materials','Materials'],['callbacks','Warranty'],['reports','Job/Visit Reports'],['maintenance','Maintenance Reports'],['closing','Construction projects closing'],['metrics','Metrics'],['timecards','Time Cards'],['review','Review']];
 const sales=[['act','Needs you'],['construction','Construction'],['service','Service']];
 const own=(p,email)=>p?.role==='owner'&&p.finance===true&&['tcm@omnimechusa.com','engineering@omnimechusa.com'].includes(email);
 const salesEdit=(p,email)=>own(p,email)||['lucas.barker@omnimechusa.com','jack@omnimechusa.com'].includes(email);
 const rows=value=>Array.isArray(value)?value:Array.isArray(value?.items)?value.items:Array.isArray(value?.rows)?value.rows:Array.isArray(value?.value)?value.value:Object.entries(value?.docs||{}).map(([id,r])=>({...r,id:r.id||id}));
 const short=value=>value==null||value===''?'Not supplied':String(value);
 const closed=row=>/cancel|closed|complete|received|lost|declined/i.test(String(row.status||row.state||''));
 function human(key,value){
  if(value==null||value===''||typeof value==='boolean'||typeof value==='object'||/(?:^_|(?:customer|trip|job|employee|technician|property|conversation)Id$|^id$|lastSeen|^verify$|^annual$|^isNew$)/i.test(key))return null;
  if(/date|^at$|updated|created|ordered|checked/i.test(key)){const date=new Date(value);if(Number.isFinite(+date))return date.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});}
  return String(value);
 }
 function warrantyColumn(row){if(row.originalProjectId)return 'project';const text=[row.relationship,row.originalType,row.department,row.jobType].filter(Boolean).join(' ');return /project|construction/i.test(text)?'project':/agreement|maintenance/i.test(text)?'agreement':'repair';}
 function periodRows(list,at=new Date()){
  const year=at.getFullYear(),month=at.getMonth(),quarter=Math.floor(month/3);
  const inside=row=>{const d=new Date(row.work_date||row.completedAt||row.createdAt||row.date||row.created||'');return Number.isFinite(+d)&&d<=at&&d.getFullYear()===year?d:null;};
  return {month:list.filter(r=>inside(r)?.getMonth()===month),quarter:list.filter(r=>{const d=inside(r);return d&&Math.floor(d.getMonth()/3)===quarter;}),year:list.filter(r=>inside(r))};
 }
 function departmentCards(feed,family){
  return (feed.people||[]).map(person=>{const hook=/\bhook\b/i.test(person.name||'');const cards=(person.cards||[]).map(card=>({...card,rows:(card.rows||[]).filter(row=>hook||root.CCOperations21.inFamily(row.department||person.department||'',family))})).filter(c=>c.rows.length);return {...person,cards};}).filter(p=>p.cards.length);
 }
 function groupedTimeRows(card){
  const groups=new Map();for(const row of card.rows||[]){const key=[row.work_date||'',row.job_number||row.job_id||row.action||'Non-job'].join('|');if(!groups.has(key))groups.set(key,{...row,entries:[]});groups.get(key).entries.push(row);}
  return [...groups.values()].sort((a,b)=>String(a.work_date).localeCompare(String(b.work_date))||String(a.job_number).localeCompare(String(b.job_number)));
 }
 function mergedTools(list){return list.filter(t=>!['dash','dashboards','permits'].includes(t.id));}
 function aliases(tab,key){
  if(tab==='tools'&&key==='permits')return ['permits','portals'];
  if(tab==='tools'&&['dash','dashboards'].includes(key))return ['command','today'];
  if(['construction','service'].includes(tab)&&['leadtime','spend'].includes(key))return [tab,'materials'];
  if(tab==='service'&&['jobs','agreements','quotes'].includes(key))return ['sales','service'];
  return [tab,key];
 }
 root.CCBoard31={construction,service,sales,own,salesEdit,rows,short,human,closed,warrantyColumn,periodRows,departmentCards,groupedTimeRows,mergedTools,aliases};
 if(typeof module==='object')module.exports=root.CCBoard31;
})(globalThis);
