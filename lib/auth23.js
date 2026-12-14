(function(root){
 'use strict';
 const shared=['Mail.ReadWrite.Shared','Calendars.Read.Shared'];
 const needsInteraction=e=>['consent_required','interaction_required'].includes(e?.errorCode)||/AADSTS65001|consent_required|interaction_required/.test(e?.message||'');
 function scopes(base,backup){return [...new Set([...base,...(backup?shared:[])])];}
 function key(account,requested){return 'omni.consent23.'+String(account?.homeAccountId||account?.username||'unknown').toLowerCase()+'.'+[...requested].map(s=>s.toLowerCase()).sort().join(',');}
 let redirect=null;
 async function acquire(pca,account,requested,storage,redirectUri){
  try{return (await pca.acquireTokenSilent({scopes:requested,account})).accessToken;}
  catch(error){
   if(!needsInteraction(error))throw error;
   const marker=key(account,requested);let attempted;try{attempted=storage.getItem(marker);}catch{attempted=true;}
   if(!attempted&&!redirect){
    storage.setItem(marker,'1');
    redirect=pca.acquireTokenRedirect({scopes:requested,account,redirectUri});
    try{await redirect;}finally{redirect=null;}
    throw Object.assign(new Error('Completing Microsoft permission approval…'),{redirectPending23:true});
   }
   if(redirect)throw Object.assign(new Error('Completing Microsoft permission approval…'),{redirectPending23:true});
   error.needsSignIn=true;throw error;
  }
 }
 root.CCAuth23={shared,scopes,needsInteraction,key,acquire};if(typeof module==='object')module.exports=root.CCAuth23;
})(globalThis);
