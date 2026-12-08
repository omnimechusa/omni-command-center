(function(root){
  'use strict';
  const boardId='8ef19b64';
  const allowed=(id,username)=>id===boardId && String(username||'').toLowerCase()==='tcm@omnimechusa.com';
  function active(decision,now=Date.now()){
    if(!decision)return false;
    if(typeof decision!=="object")return true;
    const action=String(decision.action||decision.status||'').toLowerCase();
    if(action.startsWith('snooze')){const until=decision.snoozeUntil?Date.parse(decision.snoozeUntil):Date.parse(decision.at)+14*864e5;return Number.isFinite(until)&&now<until;}
    return ['ok','not ok','not_ok','notok'].includes(action);
  }
  function flags(document,decisions,now){return (document?.flags||[]).filter(f=>!active(decisions?.keys?.[f.key]||decisions?.docs?.[f.key],now));}
  function recs(document,decisions){return (document?.recommendations||[]).map(r=>({...r,status:decisions?.recommendations?.[r.id]||r.status})).filter(r=>r.status!=='dismissed');}
  const api={boardId,allowed,active,flags,recs};
  if(typeof module==='object'&&module.exports)module.exports=api;else root.OmniSpend=api;
})(globalThis);
