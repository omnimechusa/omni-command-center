/* Sales display and editing rules, shared by UI tests and the live board. */
(function(root){
 'use strict';
 const editable=['tcm@omnimechusa.com','engineering@omnimechusa.com','lucas.barker@omnimechusa.com','jack@omnimechusa.com'];
 const canEdit=(p,email)=>p?.role==='owner'&&p.finance===true&&editable.slice(0,2).includes(email)||editable.slice(2).includes(email);
 const rows=value=>Array.isArray(value)?value:Object.entries(value?.docs||{}).filter(([id,r])=>!id.startsWith('_')&&r&&typeof r==='object'&&!r._deleted).map(([id,r])=>({...r,id:r.id||id}));
 function displayBids(value){
  const seen=new Set();return rows(value).filter(row=>{const name=String(row.sp_name||row.name||row.title||row.job||row.project||'').normalize('NFKC').toLowerCase().replace(/[\p{P}\p{Z}\s]/gu,'');const due=String(row.due||row.due_date||row.dueDate||row.deadline||'').slice(0,10);if(!name||!due)return true;const key=name+'|'+due;if(seen.has(key))return false;seen.add(key);return true;});
 }
 function body(row){
  const existing=String((row.status==='lost_note'?row.relationship:row.draft)?.body||'').trim().replace(/(?:\r?\n\s*){2,}(?:Thanks!?|Thank you!?|Best(?: regards)?,?|Regards,?)\s*(?:\r?\nTom(?: Mitchell)?)?\s*$/i,'').trim();
  const source=row.status==='lost_note'?row.relationship:row.draft;
  const thread=source?.conversationId||source?.threadId||source?.internetMessageId||source?.sourceMessageId;
  const generic=!thread||row.conversationId&&source.conversationId&&row.conversationId!==source.conversationId||
    /any updates?\b|just checking in|where do we stand|let me know if you need anything else|had a chance to (?:look|review)/i.test(existing)||
    [row.folderName,row.folder,row.job].some(name=>typeof name==='string'&&name.trim()&&existing.toLowerCase().includes(name.trim().toLowerCase()));
  if(existing&&!generic)return existing.replace(/(?:\r?\n\s*){2,}(?:Thanks!?|Thank you!?|Best(?: regards)?,?|Regards,?)\s*(?:\r?\nTom(?: Mitchell)?)?\s*$/i,'').replace(/^(Hi [^\n]+\n)(?:\s*\1)+/i,'$1').trim();
  return '';
 }
 function next(row,today){
  const add=(day,n)=>{const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);while([0,6].includes(d.getUTCDay()))d.setUTCDate(d.getUTCDate()+1);return d.toISOString().slice(0,10);};
  const step=String(row.step||''),base=String(row.sent_date||today).slice(0,10);
  if(step==='3'||step==='7'){const n=step==='3'?7:14,due=add(base,n);return {step:String(n),next_date:due<today?today:due,status:'waiting',snooze_until:''};}
  return {status:'ask_next',next_date:today,snooze_until:'',custom_next:''};
 }
 function changed(before,after){
  if(Object.keys(before||{}).some(id=>!Object.hasOwn(after||{},id)))throw Error('Deleting Sales items is not supported.');
  const result=[];for(const [id,row]of Object.entries(after||{})){
   if(!row||typeof row!=='object'||JSON.stringify(row)===JSON.stringify(before?.[id]))continue;
   if(!before?.[id])throw Error('Sales requests may update an existing item only.');
   const patch={},expected={};for(const key of new Set([...Object.keys(before[id]),...Object.keys(row)]))if(JSON.stringify(before[id][key])!==JSON.stringify(row[key])){
    if(row[key]===undefined)throw Error('Deleting Sales fields is not supported.');patch[key]=row[key];expected[key]={exists:Object.hasOwn(before[id],key),...(Object.hasOwn(before[id],key)?{value:before[id][key]}:{})};
   }
   result.push({id,patch,before:expected});
  }return result;
 }
 // Daily outreach is projected through a whitelist before it reaches any cache or view.
 const array=v=>Array.isArray(v)?v:[],text=v=>typeof v==='string'?v:'',terminal=s=>['sent','skip','draft in Outlook'].includes(s);
 const personKey=r=>[text(r.person).trim().toLowerCase(),text(r.company).trim().toLowerCase()].join('|');
 const pacificFormatter68=new Intl.DateTimeFormat('en-US',{timeZone:'America/Los_Angeles',year:'numeric',month:'2-digit',day:'2-digit'});
 function pacificDay(value=new Date()){const date=new Date(value);if(!Number.isFinite(+date))return '';const parts=Object.fromEntries(pacificFormatter68.formatToParts(date).map(p=>[p.type,p.value]));return parts.year+'-'+parts.month+'-'+parts.day;}
 function noWork(day){const d=new Date(day+'T12:00:00Z');return !Number.isFinite(+d)||[0,6].includes(d.getUTCDay())||['12-24','12-25','01-01'].includes(day.slice(5));}
 function nextWork(day){const d=new Date(day+'T12:00:00Z');do{d.setUTCDate(d.getUTCDate()+1);}while(noWork(d.toISOString().slice(0,10)));return d.toISOString().slice(0,10);}
 function phone(value){const m=text(value).match(/(?:^|\D)(\d{3})[ .()-]*(\d{3})[ .-]*(\d{4})(?!\d)/);return m?m.slice(1).join(''):'';}
 function topic(value){return typeof value==='string'?{label:value,sentence:value}:{label:text(value?.label||value?.title||value?.name||value?.text||value?.sentence),sentence:text(value?.sentence)};}
 function removeTopic(body,value){
  const sentence=topic(value).sentence;if(!sentence)return {body,manual:true};
  const at=body.indexOf(sentence),end=at+sentence.length;
  // Exact, unique, whole sentence only. A topic label inside prose is insufficient evidence.
  if(at<0||body.indexOf(sentence,at+1)>=0||!/[.!?]$/.test(sentence)||at>0&&!/[.!?\n]\s*$/.test(body.slice(0,at))||end<body.length&&!/^\s/.test(body.slice(end)))return {body,manual:true};
  return {body:body.slice(0,at)+body.slice(end),manual:false};
 }
 function cleanOutreach(file){
  if(file?.schemaVersion!==1||!/^\d{4}-\d{2}-\d{2}$/.test(file.day)||!file.byPerson||typeof file.byPerson!=='object')throw Error('The daily follow-up list could not be read.');
  const result={schemaVersion:1,day:file.day,updatedAt:text(file.updatedAt),byPerson:{},nextSteps:{}};
  for(const name of Object.keys(file.byPerson).filter(n=>/^[A-Za-z]{2,20}$/.test(n)))if(file.byPerson[name]&&typeof file.byPerson[name]==='object'){
   const section=file.byPerson[name];
   if(section.nextSteps)result.nextSteps[name]={near:text(section.nextSteps.near),short:text(section.nextSteps.short)};
   result.byPerson[name]={calls:array(section.calls).filter(r=>r&&typeof r==='object').map(r=>({id:text(r.id),order:Number.isFinite(r.order)?r.order:null,company:text(r.company),person:text(r.person),phone:text(r.phone),pastDue:r.pastDue===true&&r.warm!==true,warm:r.warm===true,rolled:r.rolled===true,opener:text(r.opener),ask:text(r.ask),status:text(r.status),outcome:r.outcome?{text:text(r.outcome.text),date:text(r.outcome.date)}:null,
    _present:Object.keys(r).filter(k=>['status','outcome'].includes(k)),covers:array(r.covers).filter(c=>c&&typeof c==='object'&&c.kind!=='invoice').map(c=>({followupId:text(c.followupId),bidId:text(c.bidId),job:text(c.job),kind:c.kind==='job'||!c.followupId&&!c.bidId?'job':'bid',note:text(c.note),status:text(c.status)}))})),
    emails:array(section.emails).filter(r=>r&&typeof r==='object').map(r=>({id:text(r.id),company:text(r.company),person:text(r.person),to:text(r.to),subject:text(r.subject),body:text(r.body),threadMessageId:text(r.threadMessageId),covers:array(r.covers).map(c=>typeof c==='string'?c:text(c?.followupId)).filter(Boolean),topics:array(r.topics).map(topic),status:text(r.status),draftUrl:text(r.draftUrl||r.webLink),sentAt:text(r.sentAt),_present:Object.keys(r).filter(k=>['status','draftUrl','sentAt'].includes(k))}))};
  }return result;
 }
 const callDone=row=>['done','left message','no answer','moved'].includes(row.status);
 function daily(file,name,today,money,own=false){
  const clean=cleanOutreach(file),section=clean.byPerson[name]||{calls:[],emails:[]},away=name==='Lucas'&&today<'2027-01-03',off=noWork(today),stale=![today,nextWork(today)].includes(clean.day);
  const group=items=>{const map=new Map();for(const r of items){const key=personKey(r)==='|'?'id|'+r.id:personKey(r);if(!map.has(key))map.set(key,{...r,ids:[r.id],covers:[...r.covers]});else{const first=map.get(key);first.ids.push(r.id);first.covers.push(...r.covers);}}return [...map.values()];};
  const allCalls=group(section.calls).map((r,i)=>[r,i]).sort((a,b)=>Number(b[0].rolled)-Number(a[0].rolled)||a[1]-b[1]).map(x=>x[0]),callPeople=new Set(allCalls.map(personKey));
  const calls=allCalls.slice(0,10).map(r=>({...r,invoices:(name==='Tom'||own)&&!r.warm?array(money?.calls).filter(m=>r.ids.includes(m.id)).flatMap(m=>array(m.open).filter(o=>o?.kind==='invoice')):[],outcome:(name==='Tom'||own)?array(money?.calls).find(m=>m.id===r.id)?.outcome||r.outcome:r.outcome}));
  const emails=group(section.emails.filter(r=>!callPeople.has(personKey(r)))).slice(0,5).map(r=>{
   const statuses=[...r.ids.map(id=>section.emails.find(e=>e.id===id)?.status),...(name==='Tom'?array(money?.emails).filter(m=>r.ids.includes(m.id)).map(m=>m.status):[])];
   return {...r,status:statuses.includes('sent')?'sent':statuses.includes('skip')?'skip':statuses.includes('draft in Outlook')?'draft in Outlook':r.status};
  });
  return {day:clean.day,name,nextSteps:clean.nextSteps[name]||{near:'',short:''},away,off,stale,calls:away||off?[]:calls,emails:away||off?[]:emails,callPeople,
   counts:{calls:away||off?0:calls.filter(r=>!callDone(r)).length,emails:away||off?0:emails.filter(r=>!terminal(r.status)).length}};
 }
 function sendBlock(row,model,to=row.to,sentToday=false){
  if(terminal(row.status))return row.status==='draft in Outlook'?'Draft is in Outlook':row.status;
  if(model.privateError)return 'Tom\'s latest approvals could not be read. Refresh before sending.';
  if(model.off)return 'No calls or emails today.';if(model.stale)return 'This list is from '+model.day;
  const addresses=text(to).split(/[;,]/).map(s=>s.trim()).filter(Boolean);
  if(!addresses.length)return 'Add the customer email address first.';
  if(addresses.some(s=>! /^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(s)))return 'Enter a valid customer email address.';
  if(addresses.some(s=>/@omnimechusa\.com$/i.test(s)))return 'Use a customer address outside Omni Mechanical.';
  if(model.callPeople.has(personKey(row)))return 'This person is on today\'s call list.';
  if(sentToday)return 'This person already got an email from this board today.';
  return '';
 }
 root.CCSalesPolicy31={displayBids,canEdit,rows,body,next,changed,cleanOutreach,daily,noWork,nextWork,phone,topic,removeTopic,personKey,sendBlock,terminal,callDone,pacificDay};if(typeof module==='object')module.exports=root.CCSalesPolicy31;
})(globalThis);
