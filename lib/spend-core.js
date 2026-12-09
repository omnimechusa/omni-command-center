(function(root){
  'use strict';
  const boardId='8ef19b64';
  const allowed=(id,username)=>id===boardId && String(username||'').toLowerCase()==='tcm@omnimechusa.com';
  function active(decision,now=Date.now()){
    if(!decision)return false;
    if(typeof decision!=="object")return true;
    const action=String(decision.action||decision.status||'').toLowerCase();
    if(action.startsWith('snooze')){const until=decision.snoozeUntil?Date.parse(decision.snoozeUntil):Date.parse(decision.at)+14*864e5;return Number.isFinite(until)&&now<until;}
    return ['ok','not ok','not_ok','notok','history-ok'].includes(action);
  }
  function flags(document,decisions,now){return (document?.flags||[]).filter(f=>!active(decisions?.keys?.[f.key]||decisions?.docs?.[f.key],now));}
  function recs(document,decisions){return (document?.recommendations||[]).map(r=>({...r,status:decisions?.recommendations?.[r.id]||r.status})).filter(r=>r.status!=='dismissed'&&r.id!=='B5-storage-release');}
  function buckets(document,decisions,now,overhead={}){
    const withoutStorage=rows=>(rows||[]).filter(f=>f.ruleId!=='B5');
    const current=withoutStorage(document?.flags),history=withoutStorage(document?.history),doubtful=withoutStorage(document?.doubtful);
    const exempt=new Set((overhead.confirmed||[]).map(value=>String(value).trim().toLowerCase()));
    const decision=f=>decisions?.keys?.[f.decisionKey||f.key]||decisions?.keys?.[f.key]||decisions?.docs?.[f.decisionKey||f.key]||decisions?.docs?.[f.key];
    const hidden=f=>active(decision(f),now)||(['C1','B1','C2','C3'].includes(f.ruleId)&&exempt.has(String(f.vendor).trim().toLowerCase()));
    const handled=[...withoutStorage(document?.handled),...[...current,...history,...doubtful].filter(hidden)];
    return {flags:current.filter(f=>!hidden(f)&&f.ruleId!=='A4?'),history:history.filter(f=>!hidden(f)),doubtful:[...doubtful,...current.filter(f=>f.ruleId==='A4?')].filter(f=>!hidden(f)),handled:[...new Map(handled.map(f=>[f.key,f])).values()],historyLabel:document?.historyLabel||'History before 12/7'};
  }
  function department(state,dept){
    const match=row=>String(row.dept||'Unassigned').toLowerCase()===String(dept).toLowerCase()||row.dept==='Both';
    const unknown=row=>!row.dept||row.dept==='Unassigned';
    const result={...state,unassigned:{}};
    for(const name of ['flags','history','doubtful','handled']){
      result[name]=(state[name]||[]).filter(match);
      result.unassigned[name]=(state[name]||[]).filter(unknown);
    }
    result.recs=(state.recs||[]).filter(match);
    result.unassigned.recs=(state.recs||[]).filter(unknown);
    return result;
  }
  const api={boardId,allowed,active,flags,recs,buckets,department};
  if(typeof module==='object'&&module.exports)module.exports=api;else root.OmniSpend=api;
})(globalThis);
