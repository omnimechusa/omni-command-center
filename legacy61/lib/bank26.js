(function(root){
 'use strict';
 function accounts(doc,type){return (doc?.accounts||[]).filter(row=>row.AccountType==='Bank'&&row.AccountSubType===type&&row.Active!==false).map(row=>({id:row.Id,name:row.Name,amount:typeof row.CurrentBalance==='number'&&Number.isFinite(row.CurrentBalance)?row.CurrentBalance:null,currency:row.CurrencyRef?.value||null}));}
 const api={accounts};root.CCBank26=api;if(typeof module==='object')module.exports=api;
 if(typeof window==='undefined'||typeof V==='undefined')return;
 const before=V.finance_cash;
 V.finance_cash=async()=>{
  const html=await before();if(!CCProfiles.owner())return html;
  let doc;try{doc=await data('bankAccounts26',()=>spJSON(board('finance/qbo/bank-accounts26.json'),'no-store'),5);}catch(error){return '<article class="card"><h3>Checking and Savings accounts</h3><p>QuickBooks bank account types could not be read. Existing dated cash details remain below.</p><details><summary>Details</summary>'+esc(error.message)+'</details><a class="btn" href="https://qbo.intuit.com/app/chartofaccounts" target="_blank" rel="noopener">Open bank account list</a></article>'+html;}
  const block=(type,title)=>{const rows=accounts(doc,type);return '<article class="card"><h3>'+title+'</h3>'+(rows.length?rows.map(row=>'<div class="row"><b>'+esc(row.name)+'</b><strong class="amt '+(row.amount<0?'bank-bad26':'bank-good26')+'">'+(row.amount===null?'Balance unavailable':row.currency==='USD'?money(row.amount,2):esc(String(row.amount)+' '+(row.currency||'currency not supplied')))+'</strong></div>').join(''):'<p>No active '+type.toLowerCase()+' account is identified in the QuickBooks account feed.</p>')+'<small>QuickBooks book balance &middot; '+esc(doc.asOf||'source date unavailable')+'</small><div class="acts"><a class="btn" href="https://qbo.intuit.com/app/chartofaccounts" target="_blank" rel="noopener">Open bank account list</a></div></article>';};
  return '<div class="dashboard-grid24 bank-accounts26">'+block('Checking','Checking account')+block('Savings','Savings account')+'</div>'+html;
 };
})(globalThis);
