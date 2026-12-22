(function(root){
 'use strict';
 const rows=value=>Array.isArray(value)?value:Object.entries(value?.docs||{}).filter(([,v])=>v&&!v._deleted).map(([id,v])=>({...v,id}));
 const due=(r,today)=>{const d=String(r.dueDateTime?.dateTime||r.due||r.dueDate||r.next_date||'').slice(0,10);return d&&d<=today;};
 const open=r=>!r._deleted&&!/^(completed|done|closed|cancelled|canceled|archived|filed|sentfiled)$/i.test(r.status||r.s||'');
 function folderSuggestions({folders=[],subject='',sender='',history=[],draft,draftWhy='',draftedBy='',model,predictor,learn=[]}){
  // The source-aware PC review has already checked job numbers and confidence.
  // A blank result is deliberate; legacy heuristics must not recreate a guess.
  if(String(draftedBy).startsWith('pc-codex/'))return draft?.id?[{...draft,why:draftWhy||draft.why||'Source-reviewed filing suggestion'}]:[];
  const found=[];const add=(f,why)=>{if(f?.id&&!/^inbox$/i.test(f.path||f.name||f.displayName||'')&&!found.some(x=>x.id===f.id))found.push({...f,why});};
  if(/\b(?:fantasy|nfl|pro football|sleeper|lineup)\b/i.test(subject+' '+sender)){
   const personal=folders.find(f=>/^personal$/i.test(f.name||f.displayName||'')||/^personal$/i.test(f.path||''));
   if(personal)return [{...personal,why:'Personal: pro football / fantasy'}];return []; // Never suggest a business folder when Personal is unavailable.
  }
  history.forEach(f=>add(f,'Earlier mail in this thread'));
  add(draft,'Claude folder suggestion');
  const keys=['sender:'+sender.toLowerCase(),'domain:'+sender.toLowerCase().split('@').pop(),...subject.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).map(w=>'keyword:'+w)];
  for(const key of keys){const m=model?.mapping?.[key];if(m?.folderId)add({id:m.folderId,name:m.folderName,path:m.folderName},'Learned filing: '+key);}
  if(predictor){add(predictor.folder,predictor.why||'Subject, domain or job number');for(const f of predictor.alts||[])add(f,'Subject, domain or job number');}
  for(const r of learn.filter(r=>r.sender?.toLowerCase()===sender.toLowerCase()))add({id:r.folderId,name:r.folderName,path:r.folderName},'Sender filing history');
  return found.slice(0,3);
 }
 function exchange(messages){
  const list=messages.filter(m=>m&&['human','assistant'].includes(m.sender||m.role));
  let last=-1;list.forEach((m,i)=>{if((m.sender||m.role)==='human')last=i;});
  const text=m=>typeof m?.text==='string'?m.text:(m?.content||[]).filter(c=>c.type==='text').map(c=>c.text||'').join('\n\n');
  const replies=list.slice(last+1).filter(m=>(m.sender||m.role)==='assistant').map(text).filter(Boolean);
  return {human:last>=0?text(list[last]):'',assistant:replies.join('\n\n'),assistants:replies};
 }
 function needsChat(r){return !r.moving&&!r.sunk&&!['done','archived','claude','wait'].includes(r.s)&&r.s==='you';}
 const wrapHome=key=>/^al-|^myweek$|actions/i.test(key)?['construction','todo']:/team.score|how.we/i.test(key)?['bonus','construction']:/permit/i.test(key)?['permits','permits']:/equipment|orders|lead.times/i.test(key)?['construction','leadtime']:['construction','week'];
 function salesNeeds(value,today){return rows(value).filter(r=>open(r)&&!r._sent&&!r.sentProof18&&!r.sentProof&&!r.proposal?.sent&&
  (!r.section||['active','pending'].includes(r.section)||r.needsTom===true)&&
  (r.needsTom===true||r.needs_tom===true||r.status==='needs-tom'||due(r,today))&&(!r.estimator||/^tom|^tcm@/i.test(typeof r.estimator==='object'?r.estimator.name:r.estimator)));}
 function unique(items){const seen=new Set();return items.filter(r=>{const k=r.key||[r.sec,r.sub,r.id||r.ref||r.t].join('|');if(seen.has(k))return false;seen.add(k);return true;});}
 function uniqueChats(items){const seen=new Set();return [...items].sort((a,b)=>String(b.up||'').localeCompare(String(a.up||''))).filter(r=>{const key=[r.p,r.n].map(s=>String(s||'').trim().toLowerCase().replace(/\s+/g,' ')).join('|');if(seen.has(key))return false;seen.add(key);return true;});}
 const chatText=text=>String(text||'').replace(/```\s*This block is not supported on your current device yet\.\s*```/g,'').trim();
 function workday(value){const d=new Date(value+'T12:00:00Z');while([0,6].includes(d.getUTCDay()))d.setUTCDate(d.getUTCDate()+1);return d.toISOString().slice(0,10);}
 function projectFor(text,projects){const rules=[[/permit|inspection/i,/Permit/],[/quote|bid|proposal/i,/Proposal/],[/cash|finance|scorecard|report|payroll/i,/Reports|KPI/],[/wrap.up|construction|lead.time|material/i,/Construction.*Wrap/],[/marketing|social|website|review/i,/Branding|Online/],[/sizing|load|engineering|duct/i,/Engineering/]];for(const [pattern,name] of rules)if(pattern.test(text)){const p=projects.find(p=>name.test(p.name));if(p)return p;}return projects.find(p=>/Org Instructions/.test(p.name))||projects[0];}
 function photoPath(r){if(!r?.name)return '';const dir=String(r.dir||'').replace(/^\/+|\/+$/g,'');return (/^Marketing\//.test(dir)?dir:/^Claude outputs\//.test(dir)?'Open Construction Projects/'+dir:'Marketing/Social Media/BuildOps Photos/'+dir)+'/'+r.name;}
 function wrapDue(text,today){const iso=String(text).match(/20\d\d-\d\d-\d\d/);if(iso)return iso[0];const date=String(text).match(/\b(\d{1,2})\/(\d{1,2})(?:\/(20\d{2}))?/);return date?(date[3]||today.slice(0,4))+'-'+date[1].padStart(2,'0')+'-'+date[2].padStart(2,'0'):'';}
 function mailNeedsAction(message,record={}){if(message?.ownSent||message?.from?.emailAddress?.address?.toLowerCase()===globalThis.CCProfiles?.email?.toLowerCase()&&globalThis.CCProfiles?.email)return false;return record.needsReply!==false||!!record.draft||(record.options||[]).some(o=>o.text||o.reply||o.body)||record.needsFiling===true;}
 function latestInbox(messages){const groups=new Map();for(const m of messages||[]){const id=m.conversationId||m.id,old=groups.get(id);if(!old||String(m.receivedDateTime)>String(old.receivedDateTime))groups.set(id,m);}return [...groups.values()];}
 const api={mailNeedsAction,latestInbox,rows,due,open,folderSuggestions,exchange,needsChat,wrapHome,salesNeeds,unique,uniqueChats,chatText,workday,projectFor,photoPath,wrapDue};
 root.CCCommand24=api;if(typeof module==='object')module.exports=api;
})(typeof window==='object'?window:globalThis);
