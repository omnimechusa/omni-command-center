(function(root){
 'use strict';
 const shared=['Mail.ReadWrite.Shared','Calendars.Read.Shared'];
 // R59: the existing foreground Reply transport also submits approved reviews.
 const permitted27=new Set(['User.Read','Mail.ReadWrite','Tasks.ReadWrite','Calendars.Read','Files.ReadWrite','Files.ReadWrite.All','Files.Read.All','Sites.Read.All','offline_access',...shared]);
 const needsInteraction=e=>['consent_required','interaction_required'].includes(e?.errorCode)||/AADSTS65001|consent_required|interaction_required/.test(e?.message||'');
 function ownerReadScopes(path='',backup=false){
  const p=String(path).replace(/^https:\/\/graph\.microsoft\.com\/(?:v1\.0|beta)/i,'');
  if(/\/(?:messages|mailFolders|drafts)(?:[/?]|$)/i.test(p))return [backup&&/^\/users\//.test(p)?'Mail.ReadWrite.Shared':'Mail.ReadWrite'];
  if(/\/(?:calendar|calendarView|calendars|events)(?:[/?]|$)/i.test(p))return [backup&&/^\/users\//.test(p)?'Calendars.Read.Shared':'Calendars.Read'];
  if(/^\/me\/todo(?:[/?]|$)/i.test(p))return ['Tasks.ReadWrite'];
  if(/^\/(?:drives\/|users\/[^/]+\/drive(?:[/?]|$))/i.test(p))return ['Files.Read.All'];
  if(/^\/sites\//i.test(p))return ['Sites.Read.All'];
  return ['User.Read'];
 }
 function teamReadScopes(path=''){
  const p=String(path).replace(/^https:\/\/graph\.microsoft\.com\/(?:v1\.0|beta)/i,'');
  if(/^\/(?:me|users\/[^/]+)\/(?:messages|mailFolders|drafts|outlook)(?:[/?]|$)/i.test(p))return ['User.Read','Mail.ReadWrite'];
  if(/^\/me\/drive(?:[/:?]|$)/i.test(p))return ['User.Read','Files.ReadWrite'];
  if(/^\/me\/todo(?:[/?]|$)/i.test(p))return ['User.Read','Tasks.ReadWrite'];
  if(/^\/(?:me|users\/[^/]+)\/(?:calendar|calendarView|calendars|events)(?:[/?]|$)/i.test(p))return ['User.Read','Calendars.Read'];
  if(/^\/drives\//i.test(p))return ['User.Read','Files.Read.All'];
  if(/^\/sites\//i.test(p))return ['User.Read','Sites.Read.All'];
  if(/^\/me(?:[/?]|$)/i.test(p))return ['User.Read'];
  return ['User.Read'];
 }
 async function teamFileWrite(pca,account,storage,redirectUri){
  return acquire(pca,account,['Files.ReadWrite'],storage,redirectUri);
 }
 function scopes(base,backup){return [...new Set([...base,...(backup?shared:[])])];}
 function key(account,requested){return 'omni.consent23.'+String(account?.homeAccountId||account?.username||'unknown').toLowerCase()+'.'+[...requested].map(s=>s.toLowerCase()).sort().join(',');}
 let redirect=null;const attemptedMemory=new Set();
 async function acquire(pca,account,requested,storage,redirectUri,foregroundSend=false){
  const sendScope=foregroundSend&&(requested.includes('Mail.ReadWrite.Shared')?'Mail.Send.Shared':requested.includes('Mail.ReadWrite')?'Mail.Send':null);
  const unsupported=requested.filter(scope=>!permitted27.has(scope)&&scope!==sendScope);if(unsupported.length)throw Object.assign(Error('This app does not request '+unsupported.join(', ')+'. Round 27 uses the configured file/mail/task/calendar scopes only; save a draft and open it in Outlook.'),{unsupportedScope27:true});
  try{
   try{return (await pca.acquireTokenSilent({scopes:requested,account})).accessToken;}
   catch(error){if(!root.CCStorage23?.isQuota(error))throw error;await root.CCStorage23.purgeOnce();return (await pca.acquireTokenSilent({scopes:requested,account})).accessToken;}
  }
  catch(error){
   if(root.CCStorage23?.isQuota(error)&&root.CCQuotaToken23)return root.CCQuotaToken23(requested);
   if(!needsInteraction(error))throw error;
   const marker=key(account,requested);let attempted=attemptedMemory.has(marker);try{attempted=attempted||storage.getItem(marker);}catch{/* In-memory loop guard remains active. */}
   if(!attempted&&!redirect){
    attemptedMemory.add(marker);try{storage.setItem(marker,'1');}catch(error){if(root.CCStorage23?.isQuota(error))void root.CCStorage23.purgeOnce();}
    redirect=pca.acquireTokenRedirect({scopes:requested,account,redirectUri,prompt:'select_account'});
    try{await redirect;}finally{redirect=null;}
    throw Object.assign(new Error('Completing Microsoft permission approval…'),{redirectPending23:true});
   }
   if(redirect)throw Object.assign(new Error('Completing Microsoft permission approval…'),{redirectPending23:true});
   error.needsSignIn=true;throw error;
  }
 }
 async function fileWrite(pca,account,storage,redirectUri){
  // Shared SharePoint writes require the configured owner grant, not own-drive permission.
  return acquire(pca,account,['Files.ReadWrite.All'],storage,redirectUri);
 }
 root.CCAuth23={shared,scopes,ownerReadScopes,teamReadScopes,teamFileWrite,needsInteraction,key,acquire,fileWrite,reset(){redirect=null;attemptedMemory.clear();}};if(typeof module==='object')module.exports=root.CCAuth23;
})(globalThis);
