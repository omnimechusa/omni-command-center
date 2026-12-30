/* Where every bid, ROM, proposal and service quote came from, plus the lead log (Tom 12/29/26: "every bid/proposal/quote needs a source").
   Two files: marketing/bid-sources.json (evening job and Tom) and proposal/lead-sources.json (Lucas and Jack, saved by the PC writer). The newest answer from a person wins. */
'use strict';
((root)=>{
 const CHOICES=['Existing customer','GC bid invite','Bid site','Referral','Google or website','AI assistant','Vendor or rep','Social','Omni reached out','Phone or email, not stated','Unknown'];
 const DETAIL={'Referral':'Who sent them?','Bid site':'Which site?','Vendor or rep':'Who?','GC bid invite':'Which GC?'};
 const person=row=>!!row?.setBy&&!/^claude\b/i.test(row.setBy);
 function merge(shared,team){
  const docs={...((shared||{}).docs||{})};
  for(const [id,row] of Object.entries((team||{}).docs||{})){
   if(!row?.source||row._deleted)continue;const was=docs[id];
   if(!was||!person(was)||String(row._at||'')>String(was._at||''))docs[id]={...was,...row,confirmed:true,setBy:row._by||row.setBy||'team'};
  }
  const list=(shared||{}).sources;return {docs,sources:Array.isArray(list)&&list.length?list:CHOICES};
 }
 const needs=row=>!row?.source||row.source==='Unknown'||row.confirmed!==true;
 const missing=row=>!row?.source||row.source==='Unknown';
 const tally=(rows,read)=>Object.entries(rows.reduce((n,r)=>{const k=read(r)||'Unknown';n[k]=(n[k]||0)+1;return n;},{})).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
 const api={CHOICES,merge,needs,missing,tally};
 if(typeof module==='object'&&module.exports){module.exports=api;return;}

 let state={docs:{},sources:CHOICES},loaded=false;const facts=new Map(),saving=new Set();
 async function load(){
  const epoch=CCProfiles.epoch,empty={docs:{}};
  const [shared,team]=await Promise.all([dbLoad('marketing','bid-sources',2),dbLoad('proposal','lead-sources',2).catch(()=>empty)]);
  CCProfiles.stable(epoch);state=merge(shared,team);loaded=true;return state;
 }
 const quiet=()=>load().catch(()=>{loaded=false;return state;});
 const can=()=>CCSales31.canEdit();
 // row = {id,title,gc,estimator,kind}. One line on the card: the choice, who or which site, and a flag when it still needs an answer.
 function picker(row){
  if(!row?.id)return '';facts.set(row.id,row);
  const now=state.docs[row.id]||{},id=esc(row.id),off=can()?'':' disabled';
  if(!loaded)return '<p class="lead-source69">Source could not be read. Refresh the page.</p>';
  const options=[...new Set([...state.sources,...(now.source?[now.source]:[])])].filter(s=>s!=='Unknown');
  return '<div class="lead-source69" data-lead-source69="'+id+'"><label>Source (required)<select data-source-pick69="'+id+'"'+off+'>'+(missing(now)?'<option value="">Pick where this came from</option>':'')+
   options.map(s=>'<option'+(s===now.source?' selected':'')+'>'+esc(s)+'</option>').join('')+'</select></label>'+
   '<label>Who or which site<input data-source-detail69="'+id+'" maxlength="300" value="'+esc(person(now)?now.detail||'':'')+'" placeholder="'+esc(DETAIL[now.source]||'Optional')+'"'+off+'></label>'+
   (needs(now)?'<div class="source-ask69"><strong>'+(missing(now)?'Needs a source':'Is this right?')+'</strong>'+(!missing(now)&&can()?'<button type="button" class="btn" data-x="leadSourceYes69" data-id="'+id+'">Source is right</button>':'')+'</div>':'')+'</div>';
 }
 async function save(id,source,detail){
  if(!can())throw Error('Only Tom, Lucas and Jack can set a source.');
  if(!state.sources.includes(source)||source==='Unknown')throw Error('Pick where this came from.');
  if(saving.has(id))return;saving.add(id);
  try{
   const row=facts.get(id)||{},was=state.docs[id]||{},text=String(detail||'').trim().slice(0,300),at=new Date().toISOString();
   const base={title:String(row.title||was.title||'').slice(0,300),kind:row.kind||was.kind||'bid',source,detail:text};
   if(CCProfiles.owner()){
    await dbUpdate('marketing','bid-sources',id,{...base,gc:row.gc||was.gc||'',estimator:row.estimator||was.estimator||'',existing:source==='Existing customer'||was.existing===true,confirmed:true,setBy:CCProfiles.email});
   }else{
    const team=await dbLoad('proposal','lead-sources',0).catch(()=>({docs:{}})),old=(team.docs||{})[id]||{},patch={...base};
    for(const key of Object.keys(patch))if(JSON.stringify(old[key])===JSON.stringify(patch[key]))delete patch[key];
    if(Object.keys(patch).length)await CCTeamDrive27.queue('sales-requests',{id:crypto.randomUUID(),by:CCProfiles.email,actor:CCProfiles.profile.dataRoot,requestedAt:at,status:'pending',collection:'lead-sources',
     operations:[{id,patch,before:Object.fromEntries(Object.keys(patch).map(k=>[k,Object.hasOwn(old,k)?{exists:true,value:old[k]}:{exists:false}]))}]});
   }
   state.docs[id]={...was,...base,confirmed:true,setBy:CCProfiles.email,_at:at};toast('Source saved: '+source);
   for(const box of document.querySelectorAll('[data-lead-source69="'+CSS.escape(id)+'"]'))box.outerHTML=picker(row.id?row:{id});
  }finally{saving.delete(id);}
 }
 const typed=id=>document.querySelector('[data-source-detail69="'+CSS.escape(id)+'"]')?.value;
 document.addEventListener('change',event=>{
  const pick=event.target.closest?.('[data-source-pick69]'),detail=event.target.closest?.('[data-source-detail69]'),id=pick?.dataset.sourcePick69||detail?.dataset.sourceDetail69;if(!id)return;
  const source=pick?pick.value:state.docs[id]?.source;
  if(!source||source==='Unknown'){if(pick&&state.docs[id]?.source)pick.value=state.docs[id].source;return;}
  save(id,source,typed(id)).catch(error=>toast(error.message));
 });
 // Starting, moving, selling or entering a bid waits for its source.
 async function gate(id){
  if(!loaded)await quiet();if(!loaded)return true;
  if(!missing(state.docs[id]))return true;
  toast('Pick the source on this card first.');document.querySelector('[data-source-pick69="'+CSS.escape(id)+'"]')?.focus();return false;
 }
 const gated=(name,when=()=>true,read=d=>d.id)=>{const next=X[name];X[name]=async function(d,...rest){const id=when(d)?await read(d):'';if(id&&!await gate(id))return;return next(d,...rest);};};
 X.leadSourceYes69=async d=>{const row=state.docs[d.id];if(missing(row))throw Error('Pick a source first.');await save(d.id,row.source,typed(d.id)||row.detail);};
 function start(){
  const beforeData=sData;sData=async function(){const [value]=await Promise.all([beforeData(),quiet()]);return value;};
  const beforeCard=sBidCard;sBidCard=function(bid,...rest){
   const html=beforeCard(bid,...rest);if(!html||!loaded)return html;const doc=new DOMParser().parseFromString(html,'text/html'),card=doc.body.firstElementChild,acts=[...card.children].find(n=>n.matches('.acts'));
   const line=picker({id:bid.id,title:bName(bid),gc:bid.gc,estimator:bid.estimator,kind:'bid'});acts?acts.insertAdjacentHTML('beforebegin',line):card.insertAdjacentHTML('beforeend',line);return doc.body.innerHTML;
  };
  gated('bchat',d=>!d.chat);gated('bsold');gated('bidDisposition12',d=>d.kind==='bidding');
  gated('crm',d=>d.a==='approved',async d=>{const card=docsOf(await dbLoad('proposal','crm',5)).find(c=>c.id===d.id);return card?.bid_id&&/opportunit|new/i.test(String(card.kind||''))?card.bid_id:'';});
 }
 const counts=rows=>'<dl class="counts34">'+rows.map(([k,n])=>'<dt>'+esc(k)+'</dt><dd>'+n+'</dd>').join('')+'</dl>';
 // Marketing > Leads: the log first, then what still has no source.
 async function page(){
  const epoch=CCProfiles.epoch,[log,bids]=await Promise.all([dbLoad('marketing','leads-log',2),L.bids().catch(()=>({docs:{}})),load()]);CCProfiles.stable(epoch);
  const leads=docsOf(log).sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))),real=leads.filter(l=>!/^(junk|spam|scam)/i.test(l.verdict||''));
  const open=docsOf(bids).filter(b=>bOpen(b)&&needs(state.docs[b.id])),all=Object.values(state.docs).filter(r=>!r._deleted);
  return '<h2>Lead log<small>'+leads.length+'</small></h2><p>'+(leads.length?real.length+(real.length===1?' lead':' leads')+' since '+esc(CCUI.shortDate(leads.at(-1).date))+'. Updated '+esc(when(log.updatedAt))+'.':'No leads logged yet.')+'</p>'+
   '<div class="lead-counts69"><section><h3>Leads by source</h3>'+counts(tally(real,l=>l.source))+'</section><section><h3>Bids and quotes by source</h3>'+counts(tally(all,r=>r.source))+'</section></div>'+
   (leads.length?'<div class="review-scroll31"><table class="review-table31" data-keep-table31><thead><tr>'+['Date','How it came in','What they want','Source','Real or not'].map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+
    leads.map(l=>'<tr><td>'+esc(CCUI.shortDate(l.date))+'</td><td>'+esc(l.channel||'')+'</td><td>'+esc(l.what||'')+'</td><td>'+esc(l.source||'Unknown')+(l.sourceDetail?'<br><small>'+esc(l.sourceDetail)+'</small>':'')+'</td><td>'+esc(l.verdict||'')+'</td></tr>').join('')+'</tbody></table></div>':'')+
   '<details class="handled"'+(open.length&&open.length<=6?' open':'')+'><summary>Open bids that need a source ('+open.length+')</summary>'+open.map(b=>'<article class="card"><h3>'+esc(bName(b))+'</h3><p>'+esc([b.gc,b.estimator].filter(Boolean).join(', '))+'</p>'+picker({id:b.id,title:bName(b),gc:b.gc,estimator:b.estimator,kind:'bid'})+'</article>').join('')+'</details>';
 }
 root.CCLeadSources={...api,load,quiet,picker,save,gate,page,start,quoteKey:q=>'quote-'+(q.id||q.quoteNumber||q.number||'')};
 start();
})(typeof window==='undefined'?globalThis:window);
