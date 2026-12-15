(function(root){
 'use strict';
 const shared=['Mail.ReadWrite.Shared','Calendars.Read.Shared'];
 const needsInteraction=e=>['consent_required','interaction_required'].includes(e?.errorCode)||/AADSTS65001|consent_required|interaction_required/.test(e?.message||'');
 function scopes(base,backup){return [...new Set([...base,...(backup?shared:[])])];}
 function key(account,requested){return 'omni.consent23.'+String(account?.homeAccountId||account?.username||'unknown').toLowerCase()+'.'+[...requested].map(s=>s.toLowerCase()).sort().join(',');}
 let redirect=null;const attemptedMemory=new Set();
 async function acquire(pca,account,requested,storage,redirectUri){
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
  // Reuse Tom's existing broad grant if present. If it is missing, prefer the
  // Graph upload API's least-privileged delegated permission for new consent.
  for(const requested of [['Files.ReadWrite.All'],['Files.ReadWrite']]){
   try{return (await pca.acquireTokenSilent({scopes:requested,account})).accessToken;}
   catch(error){
    if(root.CCStorage23?.isQuota(error))return acquire(pca,account,requested,storage,redirectUri);
    if(!needsInteraction(error)&&error?.name!=='InteractionRequiredAuthError')throw error;
   }
  }
  return acquire(pca,account,['Files.ReadWrite'],storage,redirectUri);
 }
 root.CCAuth23={shared,scopes,needsInteraction,key,acquire,fileWrite,reset(){redirect=null;attemptedMemory.clear();}};if(typeof module==='object')module.exports=root.CCAuth23;
})(globalThis);
