/* R31b action results are per board identity; completion requires actual evidence. */
(function(root){
 'use strict';
 function visible(records,now=Date.now()){
  const list=Object.values(records||{}).filter(r=>r&&r.id&&r.actor&&Number.isFinite(Date.parse(r.at)));
  return {done:list.filter(r=>r.status==='done'&&now-Date.parse(r.completedAt||r.at)<4*864e5).sort((a,b)=>Date.parse(b.completedAt||b.at)-Date.parse(a.completedAt||a.at)),waiting:list.filter(r=>['waiting','blocked'].includes(r.status)).sort((a,b)=>(b.severity==='urgent')-(a.severity==='urgent')||Date.parse(b.at)-Date.parse(a.at))};
 }
 function outcome(detail={},evidence={}){
  if(detail.status==='blocked'||evidence.failed)return 'blocked';
  if(detail.pending===true||detail.jobId||detail.queued===true||detail.status==='waiting')return 'waiting';
  if(detail.status==='done'||evidence.saved===true||detail.confirmedUiChange===true)return 'done';
  return 'waiting';
 }
 function resolved(record,proof){
  if(!proof||proof.complete!==true||proof.board&&proof.board!==record.board||proof.actor&&proof.actor!==record.actor)return false;
  if(record.jobId)return proof.jobId===record.jobId&&proof.status==='done';
  if(record.source?.id)return proof.id===record.source.id&&(!record.source.path||proof.sourcePath===record.source.path)&&['done','complete','completed','received','closed','approved','fixed','dismissed'].includes(String(proof.status).toLowerCase());
  return false;
 }
 function sourceProof(record,value){
  const source=record.source;if(!source?.path||!source.expected)return null;
  let row=value;for(const key of source.keys||[]){if(['__proto__','prototype','constructor'].includes(String(key)))return null;row=row?.[key];}
  if(!row||typeof row!=='object')return null;
  const matches=Object.entries(source.expected).every(([key,wanted])=>{
   const actual=row[key];if(wanted&&typeof wanted==='object'&&wanted.after)return Number.isFinite(Date.parse(actual))&&Date.parse(actual)>=Date.parse(wanted.after);
   return actual===wanted;
  });
  return matches?{complete:true,id:source.id,status:'done',sourcePath:source.path,board:record.board}:null;
 }
 async function mergeCAS(read,write,updates){
  for(let attempt=0;attempt<3;attempt++){
   const current=await read(),next={...current.value,docs:{...(current.value?.docs||{}),...updates},updatedAt:new Date().toISOString()};
   try{await write(next,current.etag);return next;}catch(e){if(![409,412].includes(e.status)||attempt===2)throw e;}
  }
 }
 const key=(profile,email)=>profile?.role==='owner'&&profile.finance===true&&['tcm@omnimechusa.com','engineering@omnimechusa.com'].includes(email)?'tcm@omnimechusa.com':email;
 root.CCActionResults31={visible,outcome,resolved,sourceProof,mergeCAS,key};if(typeof module==='object')module.exports=root.CCActionResults31;
})(globalThis);
