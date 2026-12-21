(function(root){
 'use strict';
 function accounts(doc,type){return (doc?.accounts||[]).filter(row=>row.AccountType==='Bank'&&row.AccountSubType===type&&row.Active!==false).map(row=>({id:row.Id,name:row.Name,amount:typeof row.CurrentBalance==='number'&&Number.isFinite(row.CurrentBalance)?row.CurrentBalance:null,currency:row.CurrencyRef?.value||null}));}
 const api={accounts};root.CCBank26=api;if(typeof module==='object')module.exports=api;
})(globalThis);
