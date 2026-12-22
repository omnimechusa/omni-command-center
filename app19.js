/* Round 19: Tom's draft replies use the existing, draft-only Mail actions flow. */
'use strict';
const replyDirect19=X.rqreply;
const isTom19=()=>CCProfiles.owner()&&['tcm@omnimechusa.com','engineering@omnimechusa.com'].includes(account?.username?.toLowerCase())&&(!globalThis.CCOwner22||CCOwner22.boardIdentity()==='tcm@omnimechusa.com');
const pendingReplies19=new Set();
X.rqreply=async(d,button)=>{
 if(!isTom19())return replyDirect19(d,button);
 const card=RQ.cards[d.c],text=document.querySelector(`[data-rqt="${CSS.escape(d.c)}"]`)?.value.trim();
 if(!card||!text)return toast('Type a reply first');
 if(pendingReplies19.has(card.imid)||card.draftRequestId&&!card.draftId)return toast('This draft is already queued. Refresh Email after the flow finishes.');
 pendingReplies19.add(card.imid);if(button)button.disabled=true;
 try{
  const requestId='reply-'+Date.now()+'-'+crypto.randomUUID(),signature=await tomSignature.load();
  if(CCSignature.filesFor?.(signature).length){
   const saved=await newSignedReply(card.gid,d.kind,text,['Mail.ReadWrite']);
   await rqSave(card,{draftId:saved.id,draft:text,status:'open',draftedAt:new Date().toISOString()});
   toast('Reply draft saved in Outlook.');return;
  }
  const request={action:'reply-draft',requestId,mailbox:'tcm@omnimechusa.com',messageId:card.gid,ids:[card.gid],kind:d.kind==='replyAll'?'replyAll':'reply',bodyHtml:htmlBody(CCSignature.cleanBody(text))+signature,createdAt:new Date().toISOString()};
  await rpcOp('write',{path:'assistant/mail-actions/'+requestId+'.json',content:JSON.stringify(request)});
  card.draftRequestId=requestId;
  await rqSave(card,{draftRequestId:requestId,draftQueuedAt:request.createdAt,draft:text,status:'open'});
  delete mem.drafts;
  toast('Draft queued. It will appear under Email → Drafts when Mail actions finishes.');
 }finally{pendingReplies19.delete(card.imid);if(button)button.disabled=false;}
};
async function replyReceipts19(){
 if(!isTom19())return;
 const queue=await dbLoad('cc','replyq',2).catch(()=>({docs:{}}));
 for(const [id,row] of Object.entries(queue.docs||{})){
  if(row._deleted||row.draftId||!/^reply-\d+-[a-f0-9-]+$/i.test(row.draftRequestId||''))continue;
  const receipt=await spJSON(board('cc/mail-receipts/'+row.draftRequestId+'.json'),'no-store').catch(()=>null);
  if(receipt?.status!=='drafted'||receipt.requestId!==row.draftRequestId||!receipt.draftId)continue;
  await dbUpdate('cc','replyq',id,{draftId:receipt.draftId,draftedAt:receipt.at,mailActionStatus:'drafted'});delete mem.drafts;
 }
}
const email19=V.command_email;
V.command_email=async()=>{await replyReceipts19();return email19();};

// The pull supplies a local ISO time and an explicit unknown when assignment is absent.
V.service_dispatch=async()=>{
 const rows=CCProfiles.filter(CCMaint.docs(await boardRead18('maint/visits.json')).map(v=>({...v,department:v.departmentName||''}))).filter(v=>/Service|Maintenance/i.test(v.departmentName||'')).filter(v=>{
  if(v.scheduledLocal)return v.scheduledLocal.slice(0,10)===todayYMD();
  const t=v.scheduledFor;return (typeof t==='number'?ymd(t>1e11?t:t*1000):String(t||'').slice(0,10))===todayYMD();
 }).sort((a,b)=>Number(a.assignmentStatus==='assigned')-Number(b.assignmentStatus==='assigned')||String(a.scheduledLocal||a.scheduledFor).localeCompare(String(b.scheduledLocal||b.scheduledFor)));
 return '<h2>Dispatch today</h2>'+rows.map(v=>`<article class="card"><div class="t">${esc(v.visitNumber||v.id)}</div>${fact18('Assigned to',v.technicianName||'unknown')}${fact18('Scheduled',dts(v.scheduledLocal||(typeof v.scheduledFor==='number'?(v.scheduledFor>1e11?v.scheduledFor:v.scheduledFor*1000):v.scheduledFor)))}${v.assignmentStatus==='unknown'?'<div class="s">BuildOps did not return an assigned technician.</div>':''}${['jobId','status','technicianId','technicianReport','notes','techReport','description'].map(k=>fact18(k,v[k])).join('')}</article>`).join('');
};
