(function(root){
 'use strict';
 const assignees=['Tom','Lucas','Josh','Jack','Tim','Crew'];
 const fields=new Set(['id','status','due','assignee','actor','by','_at','revision']);
 function key(item){if(item.id&&/^[-\w]{1,80}$/.test(String(item.id)))return String(item.id);let h=2166136261;for(const c of String(item.text||''))h=Math.imul(h^c.charCodeAt(0),16777619);return 'text-'+(h>>>0).toString(16);}
 function valid(doc,email,actor){
  if(!doc||Object.keys(doc).some(k=>!['docs','updatedAt','by','actor','changedId'].includes(k))||doc.by!==email||doc.actor!==actor||!doc.changedId||!doc.docs||Array.isArray(doc.docs)||typeof doc.docs!=='object')return false;
  const safe=(r,id)=>r&&typeof r==='object'&&!Array.isArray(r)&&Object.keys(r).every(k=>fields.has(k))&&r.id===id&&/^[-\w]{1,80}$/.test(id)&&['open','done'].includes(r.status)&&(!r.due||/^\d{4}-\d\d-\d\d$/.test(r.due))&&(!r.assignee||assignees.includes(r.assignee))&&/^[\w.-]+@omnimechusa\.com$/.test(r.by||'')&&/^[\w.-]+$/.test(r.actor||'')&&Number.isFinite(Date.parse(r._at))&&/^[-\w]{1,80}$/.test(r.revision||'');
  if(!Object.entries(doc.docs).every(([id,row])=>safe(row,id)))return false;
  const changed=doc.docs[doc.changedId];return !!changed&&changed.by===email&&changed.actor===actor&&changed._at===doc.updatedAt;
 }
 function change(doc,id,patch,{email,actor,at,revision}){
  if(Object.keys(patch).some(k=>!['status','due','assignee'].includes(k)))throw Error('Only operating To Do status, date and assignee can change.');
  const next={docs:{...(doc.docs||{})},updatedAt:at,by:email,actor,changedId:id};
  next.docs[id]={status:'open',...(next.docs[id]||{}),...patch,id,by:email,actor,_at:at,revision};
  if(!valid(next,email,actor))throw Error('Invalid shared operating To Do state.');return next;
 }
 function apply(items,doc){return items.map(item=>{const state=doc.docs?.[key(item)];return state?{...item,...(state.assignee?{owner:state.assignee,group:state.assignee==='Crew'?'CREW FOLLOW-UPS':state.assignee.toUpperCase()}:{}),...(state.due?{due:state.due,chips:[...(item.chips||[]).filter(c=>!/^DUE|^Due/.test(c)), 'Due '+state.due]}:{}),opsState24:state}:item;});}
 function completedIds(text){
  const explicit=[...text.matchAll(/\b(?:closed|completed|done)\s+task\s*#?(\d{1,8})\b/gi)].map(match=>match[1]);
  if(/^Closed since (?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday):[^;]+ \(\d{1,4}\)\.?$/i.test(text)){
   explicit.push(text.match(/\((\d{1,4})\)\.?$/)[1]);
  }
  return [...new Set(explicit)];
 }
 function reconcile(model,state){
  const ids=new Set(model.doneActionIds||[]);
  const docs={...(state.docs||{})};
  for(const action of model.actions||[]){
   const id=key(action);
   if(action.id&&ids.has(id)&&!docs[id])docs[id]={id,status:'done',source:'Weekly Wrap-Up'};
  }
  return {...state,docs};
 }
 root.CCOpsTodo24={key,valid,change,apply,completedIds,reconcile};if(typeof module==='object')module.exports=root.CCOpsTodo24;
})(globalThis);
