(function(root){
  'use strict';
  const retiredTools=new Set(['proposal','catalog','quotes','heatwise']);
  const secondary=id=>/(?:drafts|settled|closed|received|previous|history|archive|archived|crm(?:18|[-_/ ]queue)?|filing|reference)/i.test(id);
  const visibleTools=rows=>(rows||[]).filter(x=>!retiredTools.has(x.id));
  async function allPages(first,read){
    const rows=[],seen=new Set();let next=first;
    while(next){
      if(seen.has(next))throw Error('Inbox pagination repeated a page; inbox is incomplete.');
      seen.add(next);const page=await read(next);
      if(!Array.isArray(page.value))throw Error('Inbox returned an invalid page; inbox is incomplete.');
      rows.push(...page.value);next=page['@odata.nextLink'];
    }
    return {value:rows};
  }
  const mainCount=(area,allowed)=>allowed(area)&&(['permits','bonus'].includes(area)||allowed(area,area==='command'?'today':'act'));
  const badgeText=value=>Number.isInteger(value)&&value>=0?String(value):'';
  const systemFinished=r=>r.completed===true||/^(?:done|fixed|closed|resolved|dismissed|skipped|completed|complete)$/i.test(r.status||r.sourceStatus||'');
  const statusAllowed=(owner,email,board,identity)=>!!owner&&email===identity&&board===identity;
  function workerState(worker){
    const reason=String(worker.reason||worker.blockReason||worker.note||'').replace(/\bqualified\b[.!]?/ig,'').replace(/[_]+/g,' ').trim();
    const raw=String(worker.state||worker.status||'');
    // The state field decides. A note such as "Limit 100 calls a day" is not a lockout.
    const known=/^(?:on|off|cooldown|locked.?out|resting|paused)$/i.test(raw),locked=/cooldown|locked/i.test(raw)||worker.cooldown===true||!known&&/cooldown|limit|\blocked(?:.?out)?\b/i.test(reason);
    const off=worker.on===false||worker.enabled===false||/^off$/i.test(raw);
    const resting=/rest|pause|waiting|sleep/i.test(known?raw:raw+' '+reason);
    return {label:locked?'Locked out':off?'Off':resting?'Resting':'On',tone:locked?'bad':off?'plain':resting?'amber':'good',reason:(locked&&/^(?:usage |rate )?limit\.?$/i.test(reason)?'Hit its usage cap':reason.replace(/cooldown/ig,'Waiting for access to reopen'))|| (locked?'Access is paused':off?'Switched off':resting?'Taking a break':'Ready for work'),opensAt:worker.until||worker.opensAt||worker.availableAt||worker.resetsAt||worker.cooldownUntil||worker.blockedUntil||worker.nextAvailableAt||worker.resumeAt||worker.cooldown?.until};
  }
  const usageTone=percent=>percent>=85?'bad':percent>=60?'amber':'good';
  function usageWindows(windows,now=Date.now()){
    const rank=label=>{const s=String(label).toLowerCase();return /5[\s-]*(?:hour|hr)|five.?hour/.test(s)?0:/daily|day/.test(s)?1:/weekly|week/.test(s)?2:/monthly|month/.test(s)?3:4;};
    return (Array.isArray(windows)?windows:[]).map(w=>({...w,percent:typeof w.usedPercent==='number'&&Number.isFinite(w.usedPercent)?w.usedPercent:null,stale:now-Date.parse(w.seenAt)>6*3600000})).sort((a,b)=>rank(a.label)-rank(b.label));
  }
  const stalePC=(updatedAt,now=Date.now())=>Number.isFinite(Date.parse(updatedAt))&&now-Date.parse(updatedAt)>20*60000;
  function actionInventory(rows,{cleared={},decisions={},now=Date.now()}={}){
    const seen=new Set();
    return rows.filter(r=>r&&r.tab&&!['ideas','tools'].includes(r.tab)&&r.title&&r.ref).filter(r=>{
      const key=r.key||r.tab+'|'+r.ref,clear=cleared[key]||cleared[r.clearKey]||cleared[r.ref],decision=decisions[r.decisionKey]||decisions[key];
      if(clear&&!clear.undo&&(!clear.until||Date.parse(clear.until)>now)||r.done||r.snoozedUntil&&Date.parse(r.snoozedUntil)>now||decision&&(decision.action==='dismiss'||decision.action==='snooze'&&Date.parse(decision.until)>now)||seen.has(key))return false;
      seen.add(key);r.key=key;return true;
    }).sort((a,b)=>(a.urgency??2)-(b.urgency??2)||String(a.due||'9999').localeCompare(String(b.due||'9999')));
  }
  root.CCLayout21={secondary,visibleTools,allPages,mainCount,badgeText,systemFinished,statusAllowed,workerState,usageTone,usageWindows,stalePC,actionInventory};
})(globalThis);
