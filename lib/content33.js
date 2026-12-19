/* Approval is a human decision; delivery receipts never change that decision. */
(function(root){
 'use strict';
 const fields=['title','body','channel','photo','photos','hashtags','link'];
 const status=p=>String(p.status||'').trim().toLowerCase();
 const canonical=p=>JSON.stringify(fields.map(k=>p[k]??null));
 async function digest(p){const bytes=new TextEncoder().encode(canonical(p));return [...new Uint8Array(await root.crypto.subtle.digest('SHA-256',bytes))].map(n=>n.toString(16).padStart(2,'0')).join('');}
 async function merge(p,decision){
  let row={...p,status:status(p)};
  if(row.status==='waiting on meta token')row={...row,status:'approved',metaStatus:row.metaStatus||'waiting on Meta token'};
  if(decision&&decision.digest===await digest(row)&&Date.parse(decision.at)>=Date.parse(row.reviewedAt||'1970-01-01')&&!(Date.parse(row.reapprovalRequiredAt)>Date.parse(decision.at)))row={...row,...decision.patch,reviewedAt:decision.at};
  return row;
 }
 function delivery(p,now=Date.now()){
  const state=String(p.deliveryStatus||p.metaStatus||'').toLowerCase(),when=p.publishedAt||p.postedAt,link=p.publishedUrl||p.permalink||p.url;
  const platform=String(p.channel||'').trim().toLowerCase(),meta=platform==='facebook'||platform==='instagram';
  if((!meta||p.metaPublicationVerified===true)&&when&&Number.isFinite(Date.parse(when))&&Date.parse(when)<=now&&/^https:\/\//i.test(link||''))return {kind:'published',at:when,url:link,label:'Published'};
  if(/failed|error|waiting|blocked/.test(state))return {kind:'failed',label:'Delivery blocked',why:p.metaReason||p.scheduleNote||state};
  if(p.scheduledIn&&(!meta||/^meta:|^meta-planner:/.test(p.scheduledIn)&&p.metaVerifiedAt)&&(/scheduled/.test(state)||/scheduled|queued/i.test(p.scheduledIn)||/^meta:/.test(p.scheduledIn)))return {kind:'scheduled',at:p.scheduledFor||[p.date,p.time].filter(Boolean).join(' '),label:'Scheduled; publication not yet confirmed'};
  if(status(p)==='posted')return {kind:'unverified',label:'Legacy posted record; publication receipt not recorded'};
  if(status(p)==='approved'||status(p)==='waiting on meta token')return {kind:'approved',label:'Approved; not yet posted'};
  if(status(p)==='drafted on site')return {kind:'draft',label:'WordPress draft; not published'};
  return {kind:'review',label:status(p)};
 }
 function summary(rows,now=Date.now()){const groups={published:[],scheduled:[],approved:[],failed:[],unverified:[],draft:[],review:[]};for(const p of rows){const d=delivery(p,now);groups[d.kind].push({...p,delivery:d});}groups.published.sort((a,b)=>Date.parse(b.delivery.at)-Date.parse(a.delivery.at));groups.scheduled.sort((a,b)=>String(a.date||'').localeCompare(String(b.date||'')));return groups;}
 const api={canonical,digest,merge,delivery,summary};root.CCContentPolicy33=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
