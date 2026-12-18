/* Own-mail follow-up send is issued only by the second trusted foreground click. */
'use strict';
(() => {
 let permit=null;const busy=new Set(),attempted=new Set();
 const mailbox=()=>CCOwner22.backup()?'tcm@omnimechusa.com':CCProfiles.email;
 function authorize(path,opt){if(!permit||permit.used||opt.userSend31!==true||opt.method!=='POST'||Date.now()>permit.until||permit.epoch!==CCProfiles.epoch||permit.account!==CCProfiles.email||permit.path!==path||cur.tab!=='sales'||!CCSales31.canEdit())return false;permit.used=true;return true;}
 async function api(path,method,body,access,send=false){
  const mapped=CCOwner22.graphPath(path);if(!send)CCProfiles.assertRead(mapped,{method,body});
  const response=await fetch(GRAPH+mapped,{method,userSend31:send,headers:{Authorization:'Bearer '+access,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
  if(!response.ok)throw requestFailure23(method,mapped,response.status,'Follow-up email operation failed',response.__ccFailureLogged23);return [202,204].includes(response.status)?null:response.json();
 }
 function recipients(value){return String(value||'').split(/[;,]/).map(s=>s.trim()).filter(Boolean).map(address=>{if(!/^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(address))throw Error('Enter a valid customer email address.');return {emailAddress:{address}};});}
 function finishLog(button,status,id,patch,key,epoch,seat){button.hidden=false;button.textContent='Finish Sales update';button.onclick=async event=>{if(!event.isTrusted||button.disabled)return;button.disabled=true;try{CCSales31.guard();CCProfiles.stable(epoch);if(seat!==CCProfiles.email)throw Error('Switch back to the account that sent this follow-up.');const saved=await dbUpdate('proposal','followups',id,patch);delete mem.followups;status.textContent=saved?.__pendingSales31?'Sales update queued; waiting for the shared writer.':'Sales update saved. No email was resent.';try{sessionStorage.setItem(key,JSON.stringify({status:'logged',at:new Date().toISOString()}));}catch{}}catch(e){status.textContent='Sales update still needs saving: '+e.message;button.disabled=false;}};}
 async function show(id,draftOnly){
  CCSales31.guard();const row=CCSalesPolicy31.rows(await L.followups()).find(r=>r.id===id);if(!row)throw Error('Refresh Sales; this follow-up is no longer in the source.');
  const field=view.querySelector('[data-followup-body31="'+CSS.escape(id)+'"]'),text=field?.value.trim(),to=view.querySelector('[data-followup-to31="'+CSS.escape(id)+'"]')?.value,subject=view.querySelector('[data-followup-subject31="'+CSS.escape(id)+'"]')?.value||row.job;
  if(!text)throw Error('Write the follow-up first.');const toRecipients=recipients(to);if(!toRecipients.length)throw Error('Add the customer email address first.');
  const epoch=CCProfiles.epoch,seat=CCProfiles.email,from=mailbox(),key=seat+'|'+id+'|'+String(row.step||'')+'|'+String(row.next_date||''),signature=await CCSales31.loadSignature();
  const lockKey='omni.followup-send31.'+encodeURIComponent(key);let prior;try{prior=JSON.parse(sessionStorage.getItem(lockKey)||'null');}catch{}
  if(!draftOnly&&prior){sheet('<h2>Check the previous email</h2><p id="sales-send-status31">This follow-up was already submitted or its outcome is unconfirmed. Check Outlook Sent Items before another send.</p><a class="btn" target="_blank" rel="noopener" href="https://outlook.office.com/mail/">Open Outlook</a><button class="btn" id="finish-sales-log31" hidden></button>');if(prior.status==='submitted'&&prior.patch)finishLog(document.getElementById('finish-sales-log31'),document.getElementById('sales-send-status31'),id,prior.patch,lockKey,epoch,seat);return {result31:{status:'blocked',message:'Check Outlook Sent Items before sending this follow-up again.'}};}
  sheet('<h2>'+ (draftOnly?'Save follow-up draft':'Confirm follow-up email')+'</h2><p><b>From:</b> '+esc(from)+'<br><b>To:</b> '+esc(to)+'<br><b>Subject:</b> '+esc(subject)+'</p><pre class="send-preview26">'+esc(text)+'</pre><div class="followup-signature31">'+signature+'</div><p id="sales-send-status31" role="status"></p><button type="button" id="sales-send-confirm31" class="btn pri">'+(draftOnly?'Save draft in Outlook':'Send this email')+'</button>');
  const button=document.getElementById('sales-send-confirm31'),status=document.getElementById('sales-send-status31');
  button.addEventListener('click',async event=>{
   if(!event.isTrusted||busy.has(key)||button.disabled)return;
   const result=window.CCResults31?.records.get(button.dataset.result31)||window.CCResults31?.begin(button),verify=()=>{if(epoch!==CCProfiles.epoch||seat!==CCProfiles.email||cur.tab!=='sales'||!CCSales31.canEdit())throw Error('The signed-in account or page changed. Open this follow-up again.');};
   busy.add(key);button.disabled=true;let draft=null,sendStarted=false,sendConfirmed=false,logPatch=null;
   try{
    verify();const shared=CCOwner22.backup(),writeScopes=shared?['Mail.ReadWrite.Shared']:['Mail.ReadWrite'],access=await CCAuth23.acquire(pca,account,writeScopes,sessionStorage,authRedirectUri());verify();
    draft=await api('/me/messages','POST',{subject:String(subject).replace(/[\r\n]+/g,' ').slice(0,500),toRecipients,body:{contentType:'HTML',content:htmlBody(CCSignature.cleanBody(text))+signature}},access);if(!draft?.id)throw Error('Outlook did not confirm the draft.');
    verify();const link=draft.webLink||'https://outlook.office.com/mail/deeplink/compose/'+encodeURIComponent(draft.id);
    const open=document.createElement('a');open.href=link;open.target='_blank';open.rel='noopener';open.className='btn';open.textContent='Open Outlook draft';status.after(open);
    if(draftOnly){status.textContent='Draft saved in your Outlook mailbox.';window.CCResults31?.finish(result,null,{status:'done',message:'Follow-up draft saved in '+from+'.'});return;}
    const scopes=shared?['Mail.ReadWrite.Shared','Mail.Send.Shared']:['Mail.ReadWrite','Mail.Send'],sendAccess=await CCAuth23.acquire(pca,account,scopes,sessionStorage,authRedirectUri());verify();
    if(attempted.has(draft.id))throw Error('Check Sent Items before trying to send this draft again.');
    permit={path:decodeURIComponent(CCOwner22.graphPath('/me/messages/'+encodeURIComponent(draft.id)+'/send')),account:seat,epoch,until:Date.now()+10000,used:false};attempted.add(draft.id);sendStarted=true;try{sessionStorage.setItem(lockKey,JSON.stringify({draftId:draft.id,status:'attempted',at:new Date().toISOString()}));}catch{}
    await api('/me/messages/'+encodeURIComponent(draft.id)+'/send','POST',null,sendAccess,true);permit=null;sendConfirmed=true;try{sessionStorage.setItem(lockKey,JSON.stringify({draftId:draft.id,status:'submitted',at:new Date().toISOString()}));}catch{}
    const stamp=new Date().toISOString(),step=String(row.step||''),next=CCSalesPolicy31.next(row,todayYMD());
    logPatch={...next,draft:{...(row.draft||{}),body:text,state:'sent',step,entry_id:draft.id,sent_at:stamp},last_touch:{date:stamp,by:seat},board_sent_steps:[...new Set([...(row.board_sent_steps||[]),step].filter(Boolean))],board_sends:[...(row.board_sends||[]),{at:stamp,by:seat,mailbox:from,step,messageId:draft.id}],_by:seat};try{sessionStorage.setItem(lockKey,JSON.stringify({draftId:draft.id,status:'submitted',patch:logPatch,at:stamp}));}catch{}
    const logged=await dbUpdate('proposal','followups',id,logPatch);try{sessionStorage.setItem(lockKey,JSON.stringify({draftId:draft.id,status:'logged',at:stamp}));}catch{}
    delete mem.followups;status.textContent='Submitted to Outlook. '+(next.status==='ask_next'?'Pick the next follow-up date on the card.':'Next follow-up: '+next.next_date)+'.';window.CCResults31?.finish(result,null,logged?.__pendingSales31?{pending:true,jobId:logged.__pendingSales31,message:status.textContent+' Shared Sales update is queued.'}:{status:'done',message:status.textContent});
   }catch(error){
    permit=null;status.textContent=sendConfirmed?'Outlook accepted the email, but the Sales log did not finish. Do not send it again; finish the shared Sales update.':sendStarted?'Send outcome needs checking in Outlook; do not send again until you check Sent Items.':draft?'The draft is saved. Sending needs Mail.Send'+(CCOwner22.backup()?'.Shared and mailbox Send As access': ' permission')+'. Finish Microsoft approval, then open the saved draft.':'The follow-up could not be prepared. '+(error.redirectPending23?'Finish Microsoft approval; your typed text is retained.':error.message);
    window.CCResults31?.finish(result,error,{message:status.textContent});button.disabled=sendStarted;
    if(sendConfirmed&&logPatch){const retry=document.createElement('button');retry.className='btn';status.after(retry);finishLog(retry,status,id,logPatch,lockKey,epoch,seat);}
   }finally{permit=null;busy.delete(key);if(draftOnly)button.disabled=true;}
  });
  return {result31:{status:'done',message:'Opened the follow-up confirmation. Nothing has been sent.'}};
 }
 X.salesSend31=d=>show(d.id,false);X.salesDraft31=d=>show(d.id,true);window.CCSalesSend31={authorize};
})();
