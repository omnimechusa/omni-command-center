/* Send requires a foreground human approval or the explicit R71 review approval link. */
'use strict';
(() => {
 let permit=null;const attempted=new Set(),pending=new Set();
 function authorize(path,opt){
  if(!permit||permit.used||opt.userSend26!==true||opt.method!=='POST'||Date.now()>permit.until||permit.epoch!==CCProfiles.epoch||permit.account!==account?.username?.toLowerCase()||permit.path!==path)return false;
  if(permit.review?!reviewPage():cur.tab!=='command'||sub()!=='email'||!CCProfiles.allowedTab('command','email'))return false;
  permit.used=true;return true;
 }
 // R59: Reply and review approvals share this one-use send transport.
 const reviewPage=()=>CCProfiles.owner()&&CCOwner22.boardIdentity()===CCSignature.mailbox&&cur.tab==='marketing'&&['reviews','act'].includes(sub());
 const reviewClicks=new WeakMap(),sendGuards=new WeakSet();
 document.addEventListener('click',event=>{const b=event.target.closest?.('[data-x="mrevsend"]');if(event.isTrusted&&b&&!b.disabled&&reviewPage())reviewClicks.set(b,Date.now());},true);
 function reviewClick(button){
  const at=reviewClicks.get(button);reviewClicks.delete(button);
  if(!at||Date.now()-at>10000||!reviewPage())throw Error('Click Approve and send on Tom\'s board.');
  const epoch=CCProfiles.epoch,email=account?.username?.toLowerCase(),tab=cur.tab,page=sub();
  const verify=()=>{CCProfiles.stable(epoch);if(email!==account?.username?.toLowerCase()||!reviewPage()||cur.tab!==tab||sub()!==page)throw Error('The account or page changed. Open this review again.');};
  sendGuards.add(verify);return verify;
 }
 // R71: only an unconsumed owner review link can mint this same one-use guard.
 function reviewLink(id){
  if(!reviewPage()||!consumeReviewApproval71(id))throw Error('Open the approval link on the owner board.');
  const epoch=CCProfiles.epoch,email=account?.username?.toLowerCase();
  const verify=()=>{CCProfiles.stable(epoch);if(email!==account?.username?.toLowerCase()||!reviewPage()||review59.id!==id)throw Error('The account or page changed. Open this review again.');};
  sendGuards.add(verify);return verify;
 }
 async function submitDraft(draftId,attempt,verify,review=false,onStart=()=>{}){
  if(!sendGuards.has(verify))throw Error('A foreground approval click is required.');verify();
  if(attempted.has(attempt))throw Error('Check Outlook Sent Items before sending again.');
  const backup=CCOwner22.backup(),sendAccess=await CCAuth23.acquire(pca,account,backup?['Mail.ReadWrite.Shared','Mail.Send.Shared']:['Mail.ReadWrite','Mail.Send'],sessionStorage,authRedirectUri(),true);
  verify();if(attempted.has(attempt))throw Error('Check Outlook Sent Items before sending again.');
  const draftPath='/me/messages/'+encodeURIComponent(draftId);
  permit={review,path:decodeURIComponent(CCOwner22.graphPath(draftPath+'/send')),account:account?.username?.toLowerCase(),epoch:CCProfiles.epoch,until:Date.now()+10000,used:false};
  attempted.add(attempt);onStart();
  try{return await request(draftPath+'/send','POST',null,sendAccess,true);}finally{permit=null;sendGuards.delete(verify);}
 }
 async function request(path,method,body,access,send=false){
  const mapped=CCOwner22.graphPath(path);
  // The guarded fetch wrapper consumes the one-use send lease. Do not consume
  // it here and then ask the wrapper to authorize the same operation twice.
  if(!send)CCProfiles.assertRead(mapped,{method,body});
  const response=await fetch(GRAPH+mapped,{method,userSend26:send,headers:{Authorization:'Bearer '+access,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),cache:'no-store'});
  if(!response.ok)throw requestFailure23(method,mapped,response.status,'Email operation failed',response.__ccFailureLogged23);
  return response.status===202||response.status===204?null:response.json();
 }
 function show(key){
  const card=RQ.cards[key],field=view.querySelector('[data-rqt="'+CSS.escape(key)+'"]'),text=field?.value.trim();
  if(!card?.gid||!text)return toast('Write the reply before sending.');
  const identity=CCProfiles.epoch,email=account?.username?.toLowerCase(),source=card.gid,attempt=email+'|'+source;
  if(pending.has(attempt))return toast('This reply is being prepared.');
  if(attempted.has(attempt))return toast('Check Outlook Sent Items before sending this reply again.');
  sheet('<h2>Send reply</h2><p>'+esc(card.subject)+'</p><label>Recipients<select id="send-mode26"><option value="replyAll">Reply all</option><option value="reply">Reply to sender</option></select></label><pre class="send-preview26">'+esc(text)+'</pre><p id="send-status26">Send uses the selected mailbox. Save draft remains available on the card.</p><button class="btn pri" id="confirm-send26">Send reply all</button>');
  const button=document.getElementById('confirm-send26'),mode=document.getElementById('send-mode26'),status=document.getElementById('send-status26');
  if(window.CCMailPolicy27?.draftsOnly){document.querySelector('#sheet h2').textContent='Save reply draft';button.textContent='Save draft in Outlook';status.textContent='This round saves drafts only. Review and send the saved draft in Outlook.';}
  button.disabled=true;
  const signatureReady=CCProfiles.owner()?tomSignature.load():CCTeamData24.signature();
  signatureReady.then(signature=>{
   if(identity!==CCProfiles.epoch||!button.isConnected)return;
   if(!signature)throw Error('Signature unavailable. Nothing sent.');
   const preview=button.parentElement.querySelector('.send-preview26')||document.querySelector('.send-preview26');
   if(!preview)throw Error('Preview unavailable. Nothing sent.');
   preview.textContent=CCSignature.cleanBody(text);
   preview.insertAdjacentHTML('afterend','<div class="mailbody cc-email-signature-preview">'+CCSignature.preview(signature)+'</div>');
   button.disabled=false;
  }).catch(error=>{status.textContent=error.message;button.disabled=true});
  mode.addEventListener('change',()=>button.textContent=window.CCMailPolicy27?.draftsOnly?'Save draft in Outlook':mode.value==='replyAll'?'Send reply all':'Send reply');
  button.addEventListener('click',async event=>{
   // Programmatic .click(), synthetic events and stale account dialogs cannot send.
   if(!event.isTrusted||identity!==CCProfiles.epoch||email!==account?.username?.toLowerCase()||cur.tab!=='command'||sub()!=='email'||button.disabled)return;
   if(pending.has(attempt)||attempted.has(attempt))return;
   pending.add(attempt);button.disabled=true;let draft=null,sendStarted=false;
   const verify=()=>{if(identity!==CCProfiles.epoch||email!==account?.username?.toLowerCase()||cur.tab!=='command'||sub()!=='email')throw Error('The signed-in account or page changed. Open Email again.');};
   sendGuards.add(verify);
   try{
    const backup=CCOwner22.backup(),draftsOnly=window.CCMailPolicy27?.draftsOnly===true,scopes=backup?['Mail.ReadWrite.Shared']:['Mail.ReadWrite'];
    const access=await CCAuth23.acquire(pca,account,scopes,sessionStorage,authRedirectUri());
    verify();
    const signature=await signatureReady;
    verify();
    const kind=mode.value==='reply'?'createReply':'createReplyAll';
    draft=await request('/me/messages/'+encodeURIComponent(source)+'/'+kind,'POST',null,access);
    if(!draft?.id)throw Error('Outlook did not confirm a reply draft; nothing was sent.');
    verify();
    const draftPath='/me/messages/'+encodeURIComponent(draft.id);
    await CCSignature.attach(signature,file=>request(draftPath+'/attachments','POST',file,access));
    verify();
    await request(draftPath,'PATCH',{body:{contentType:'HTML',content:CCSignature.reply(draft.body?.content||'',htmlBody(CCSignature.cleanBody(text)),signature)}},access);
    verify();
    if(draftsOnly){status.textContent='Draft saved in Outlook. Review and send it there.';const link=document.createElement('a');link.className='btn';link.textContent='Open Outlook draft';link.href=draft.webLink||'https://outlook.office.com/mail/deeplink/compose/'+encodeURIComponent(draft.id);link.target='_blank';link.rel='noopener';status.after(link);try{await rqSave(card,{status:'drafted',draftedAt:new Date().toISOString(),draftedBy:email,replyDraftId:draft.id});}catch{status.textContent+=' The board receipt could not be saved; the Outlook draft is kept.';}button.textContent='Draft saved';button.disabled=true;return;}
    // Deliberately no retry: an ambiguous send must be checked in Outlook.
    await submitDraft(draft.id,attempt,verify,false,()=>{sendStarted=true;});
    status.textContent='Submitted to Outlook for sending. Check Sent Items for delivery.';
    try{await rqSave(card,{status:'sent',sentAt:new Date().toISOString(),sentBy:email,replyDraftId:draft.id});}catch{status.textContent+=' The board receipt could not be saved; do not send again.';}
    delete mem.inboxFull;delete mem.drafts;button.textContent='Submitted to Outlook';
   }catch(error){
    permit=null;status.textContent=sendStarted&&[401,403].includes(error.status)?'The reply draft is saved in Outlook. Microsoft refused sending ('+error.status+'). This session lacks Mail.Send'+(CCOwner22.backup()?'.Shared':'')+' or mailbox send access. Ask the administrator to grant this delegated permission; the draft remains available in Outlook.':sendStarted?'Send outcome is unconfirmed. Check Outlook Sent Items before trying again.':draft?'The reply draft is saved in Outlook; sending did not complete.':'Reply could not be prepared. '+(error.redirectPending23?'Finish Microsoft approval, then click Send again.':error.message);
    if(draft){const link=document.createElement('a');link.className='btn';link.textContent='Open Outlook draft';link.href='https://outlook.office.com/mail/deeplink/compose/'+encodeURIComponent(draft.id);link.target='_blank';link.rel='noopener';status.after(link);}
    button.disabled=sendStarted;
   }finally{pending.delete(attempt);}
  });
 }
 function wire(){
  if(!CCProfiles.profile||cur.tab!=='command'||!subsOf('command')?.length||sub()!=='email'||!CCProfiles.allowedTab('command','email'))return;
  for(const field of view.querySelectorAll('[data-rqt]')){
   const card=field.closest('.card'),key=field.dataset.rqt;if(!card||card.querySelector('[data-user-send26]')||!RQ.cards[key]?.gid)continue;
   const button=document.createElement('button');button.className='btn pri';button.dataset.userSend26=key;button.textContent=window.CCMailPolicy27?.draftsOnly?'Save reply draft':'Send';
   button.addEventListener('click',event=>{event.stopPropagation();if(event.isTrusted)show(key);});
   (card.querySelector('[data-x="saveDraft24"]')?.closest('.acts')||card.querySelector('[data-x="rqreply"]')?.closest('.acts')||field.parentElement).append(button);
  }
 }
 new MutationObserver(wire).observe(view,{childList:true,subtree:true});
 window.CCUserSend26={authorize,wire,reviewClick,reviewLink,submitDraft};wire();
})();
