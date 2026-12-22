/* Sales display and editing rules, shared by UI tests and the live board. */
(function(root){
 'use strict';
 const editable=['tcm@omnimechusa.com','engineering@omnimechusa.com','lucas.barker@omnimechusa.com','jack@omnimechusa.com'];
 const canEdit=(p,email)=>p?.role==='owner'&&p.finance===true&&editable.slice(0,2).includes(email)||editable.slice(2).includes(email);
 const rows=value=>Array.isArray(value)?value:Object.entries(value?.docs||{}).filter(([id,r])=>!id.startsWith('_')&&r&&typeof r==='object'&&!r._deleted).map(([id,r])=>({...r,id:r.id||id}));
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
 root.CCSalesPolicy31={canEdit,rows,body,next,changed};if(typeof module==='object')module.exports=root.CCSalesPolicy31;
})(globalThis);
