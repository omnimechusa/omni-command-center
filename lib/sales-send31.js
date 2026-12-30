/* Own-mail follow-up send is issued only by the second trusted foreground click. */
'use strict';
(() => {
 let permit=null;const busy=new Set(),attempted=new Set();
 const mailbox=()=>CCOwner22.backup()?'tcm@omnimechusa.com':CCProfiles.email;
 function authorize(path,opt){if(!permit||permit.used||opt.userSend31!==true||opt.method!=='POST'||Date.now()>permit.until||permit.epoch!==CCProfiles.epoch||permit.account!==CCProfiles.email||permit.path!==path||cur.tab!==(permit.tab||'sales')||!CCSales31.canEdit())return false;permit.used=true;return true;}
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
  const epoch=CCProfiles.epoch,seat=CCProfiles.email,from=mailbox(),key=seat+'|'+id+'|'+String(row.step||'')+'|'+String(row.next_date||''),signature=await CCSales31.loadTeamSignature('followup');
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
 // Daily cards use the same Graph, identity, signature and single-use send permit.
 // A foreground trusted click is consumed once; a saved Outlook draft reserves the row
 // before sending, so another board cannot send the same ready row concurrently.
 const dailyClicks=new WeakMap();
 document.addEventListener('click',event=>{const button=event.target.closest?.('[data-x="dailySend52"],[data-x="dailyDraft52"]');if(event.isTrusted&&button&&!button.disabled)dailyClicks.set(button,Date.now());},true);
 async function daily(id,draftOnly,button){
  const click=dailyClicks.get(button);dailyClicks.delete(button);
  if(!click||Date.now()-click>10000)return;
  const D=window.CCDailySales52;return D.run(id,async()=>{
   // The approval cards live on Needs You. The page the tap came from must still be open.
   const tab=cur.tab;if(tab!=='sales'&&!(tab==='command'&&button.closest('[data-email-today55]')))return;
   button.disabled=true;const epoch=CCProfiles.epoch,seat=CCProfiles.email;
   const verify=()=>{CCProfiles.stable(epoch);CCSales31.guard();if(CCProfiles.email!==seat||cur.tab!==tab)throw Error('The account or page changed. Open this follow-up again.');};
   const card=button.closest('[data-daily-email52]'),status=card.querySelector('[data-daily-message52]');let draft=null,sendStarted=false,sendConfirmed=false,finishUpdate=null;
   try{
    verify();const state=await D.load(),row=state.model.emails.find(r=>r.id===id);if(!row)throw Error('This person is no longer on the email list. Refresh the page.');
    if(CCSalesPolicy31.terminal(row.status)){status.textContent=row.status==='draft in Outlook'?'Draft is in Outlook':row.status;return render();}
    await D.refreshTouches();verify();const edit={...D.edit(row)},blocked=CCSalesPolicy31.sendBlock(row,state.model,edit.to,D.emailedToday(row,state.model,edit.to));
    if(!draftOnly&&blocked)throw Error(blocked);
    if(!edit.body.trim())throw Error('Write the email first.');const toRecipients=recipients(edit.to);if(!toRecipients.length)throw Error('Add the customer email address first.');
    const signature=await CCSales31.loadTeamSignature('followup'),shared=CCOwner22.backup(),writeScopes=shared?['Mail.ReadWrite.Shared']:['Mail.ReadWrite'];
    const access=await CCAuth23.acquire(pca,account,writeScopes,sessionStorage,authRedirectUri());verify();
    draft=await api('/me/messages','POST',{subject:String(edit.subject).replace(/[\r\n]+/g,' ').slice(0,500),toRecipients,body:{contentType:'HTML',content:htmlBody(CCSignature.cleanBody(edit.body))+signature}},access);
    if(!draft?.id)throw Error('Outlook did not confirm the draft.');verify();
    const link=draft.webLink||'https://outlook.office.com/mail/deeplink/compose/'+encodeURIComponent(draft.id);
    await D.save('emails',row,{status:'draft in Outlook',draftUrl:link},state);verify();
    if(draftOnly){status.textContent='Draft is in Outlook';return render();}
    const scopes=shared?['Mail.ReadWrite.Shared','Mail.Send.Shared']:['Mail.ReadWrite','Mail.Send'],sendAccess=await CCAuth23.acquire(pca,account,scopes,sessionStorage,authRedirectUri());verify();
    let fresh=await D.load(),current=fresh.model.emails.find(r=>r.id===id);
    // Team status must be committed by the existing request writer before any send.
    for(let n=0;!CCProfiles.owner()&&current?.status==='ready'&&n<12;n++){await new Promise(resolve=>setTimeout(resolve,1000));verify();fresh=await D.load();current=fresh.model.emails.find(r=>r.id===id);}
    if(current&&['sent','skip'].includes(current.status))return render();
    if(!current||current.status!=='draft in Outlook'||current.draftUrl!==link)throw Error('The email status changed or the Sales writer has not confirmed this draft. Check Outlook before continuing.');
    await D.refreshTouches();const reason=CCSalesPolicy31.sendBlock({...current,status:'ready'},fresh.model,edit.to,D.emailedToday(current,fresh.model,edit.to));if(reason)throw Error(reason);verify();
    if(attempted.has(draft.id))throw Error('Check Outlook Sent Items before continuing.');
    permit={tab,path:decodeURIComponent(CCOwner22.graphPath('/me/messages/'+encodeURIComponent(draft.id)+'/send')),account:seat,epoch,until:Date.now()+10000,used:false};attempted.add(draft.id);sendStarted=true;
    await api('/me/messages/'+encodeURIComponent(draft.id)+'/send','POST',null,sendAccess,true);permit=null;sendConfirmed=true;verify();
    const stamp=new Date().toISOString();
    // Recovery repeats only Sales logging, never the mail request.
    finishUpdate=async()=>{
     verify();const latest=await D.load(),sentRow=latest.model.emails.find(r=>r.id===id);if(!sentRow)throw Error('Refresh Sales; the sent email row is missing.');
     const sharedNeedsUpdate=sentRow.ids.some(key=>latest.file.byPerson[latest.model.name].emails.find(r=>r.id===key)?.status!=='sent'),privateNeedsUpdate=CCProfiles.owner()&&latest.privateBase?.emails.some(r=>sentRow.ids.includes(r.id)&&r.status!=='sent');
     if(sharedNeedsUpdate||privateNeedsUpdate)await D.save('emails',sentRow,{status:'sent',sentAt:stamp},latest);verify();
     for(const followupId of new Set(current.covers)){
      verify();await dbWrite('proposal','followups',docs=>{
       verify();const follow=docs[followupId];if(!follow||follow._deleted)throw Error('A covered follow-up could not be found. Refresh Sales and finish its last contact update.');
       if((follow.board_sends||[]).some(s=>s.messageId===draft.id))return;
       const newer=Date.parse(follow.last_touch?.date)>Date.parse(stamp);
       Object.assign(follow,{...(!newer?{last_touch:{date:stamp,by:seat},...CCSalesPolicy31.next(follow,D.today())}:{}),board_sends:[...(follow.board_sends||[]),{at:stamp,by:seat,mailbox:mailbox(),messageId:draft.id}],_by:seat});
      });
     }
    };
    await finishUpdate();
    delete mem.followups;status.textContent='Sent. Covered follow-ups updated.';return render();
   }catch(error){
    permit=null;status.textContent=sendConfirmed?'Outlook accepted the email. The Sales update needs checking; do not send again. '+error.message:sendStarted?'Check Outlook Sent Items before continuing. The outcome is unconfirmed; do not send again.':draft?'Draft is in Outlook. '+error.message:error.message;
    if(draft){card.querySelector('.acts')?.remove();const open=document.createElement('a');open.href=draft.webLink||'https://outlook.office.com/mail/';open.target='_blank';open.rel='noopener';open.textContent='Open Outlook';status.after(open);}
    if(sendConfirmed&&finishUpdate){const retry=document.createElement('button');retry.className='btn';retry.textContent='Finish Sales update';status.after(retry);retry.addEventListener('click',async event=>{if(!event.isTrusted||retry.disabled)return;retry.disabled=true;try{await finishUpdate();delete mem.followups;toast('Sales update saved.');await render();}catch(e){status.textContent='Sales update still needs saving. '+e.message;retry.disabled=false;}});}
    if(!draft&&!sendStarted)button.disabled=false;
   }finally{permit=null;}
  });
 }
 // Project Finder emails: same mailbox, signature, permit and second tap as a follow-up. The page records the result.
 async function compose64({id,to,subject,body,draftOnly,record,sentAlready}){
  CCSales31.guard();const text=String(body||'').trim(),toRecipients=recipients(to);if(!text)throw Error('Write the email first.');if(!toRecipients.length)throw Error('Add the email address first.');
  if(toRecipients.some(r=>/@omnimechusa\.com$/i.test(r.emailAddress.address)))throw Error('Use an address outside Omni Mechanical.');
  const epoch=CCProfiles.epoch,seat=CCProfiles.email,from=mailbox(),key='finder64|'+id,signature=await CCSales31.loadTeamSignature('finder');
  sheet('<h2>'+(draftOnly?'Save this draft':'Confirm this email')+'</h2><p><b>From:</b> '+esc(from)+'<br><b>To:</b> '+esc(to)+'<br><b>Subject:</b> '+esc(subject)+'</p><pre class="send-preview26">'+esc(text)+'</pre><div class="followup-signature31">'+signature+'</div><p id="finder-status64" role="status"></p><button type="button" id="finder-confirm64" class="btn pri">'+(draftOnly?'Save draft in Outlook':'Send this email')+'</button>');
  const button=document.getElementById('finder-confirm64'),status=document.getElementById('finder-status64');
  button.addEventListener('click',async event=>{
   if(!event.isTrusted||busy.has(key)||button.disabled)return;
   const verify=()=>{if(epoch!==CCProfiles.epoch||seat!==CCProfiles.email||cur.tab!=='sales'||!CCProfiles.owner()||!CCSales31.canEdit())throw Error('The signed-in account or page changed. Open this email again.');};
   busy.add(key);button.disabled=true;let draft=null,started=false,sent=false;
   try{
    verify();if(attempted.has(key)||await sentAlready())throw Error('This one was already sent. Check Outlook Sent Items.');
    const shared=CCOwner22.backup(),access=await CCAuth23.acquire(pca,account,shared?['Mail.ReadWrite.Shared']:['Mail.ReadWrite'],sessionStorage,authRedirectUri());verify();
    draft=await api('/me/messages','POST',{subject:String(subject).replace(/[\r\n]+/g,' ').slice(0,500),toRecipients,body:{contentType:'HTML',content:htmlBody(CCSignature.cleanBody(text))+signature}},access);if(!draft?.id)throw Error('Outlook did not confirm the draft.');verify();
    await record('draft',{draftId:draft.id});
    if(draftOnly){status.textContent='Draft saved in your Outlook mailbox.';return;}
    const sendAccess=await CCAuth23.acquire(pca,account,shared?['Mail.ReadWrite.Shared','Mail.Send.Shared']:['Mail.ReadWrite','Mail.Send'],sessionStorage,authRedirectUri());verify();
    permit={path:decodeURIComponent(CCOwner22.graphPath('/me/messages/'+encodeURIComponent(draft.id)+'/send')),account:seat,epoch,until:Date.now()+10000,used:false};attempted.add(key);started=true;
    await api('/me/messages/'+encodeURIComponent(draft.id)+'/send','POST',null,sendAccess,true);permit=null;sent=true;
    await record('sent',{draftId:draft.id});status.textContent='Sent.';document.getElementById('sheet').hidden=true;await render();
   }catch(error){
    permit=null;status.textContent=sent?'Outlook sent it, but this page could not mark it sent. Do not send it again. '+error.message:started?'Check Outlook Sent Items before trying again. The result is not confirmed.':draft?'The draft is in Outlook. '+error.message:error.redirectPending23?'Finish the Microsoft sign-in, then open this email again.':error.message;
    button.disabled=started||sent;
   }finally{permit=null;busy.delete(key);}
  });
  return {result31:{status:'done',message:'Opened the confirmation. Nothing has been sent.'}};
 }
 X.salesSend31=d=>show(d.id,false);X.salesDraft31=d=>show(d.id,true);window.CCSalesSend31={authorize,daily,compose64};
})();
