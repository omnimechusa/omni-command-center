/* Shared Content decisions and honest publication/site status; no publishing here. */
'use strict';
(()=>{
 const P=CCContentPolicy33,oldWrite=dbWrite;let saving=Promise.resolve();
 const path=name=>board('content/'+name+'.json');
 async function read(){const [feed,ledger]=await Promise.all([dbLoad('content','posts',5),dbLoad('content','approvals',1)]);return {...feed,docs:Object.fromEntries(await Promise.all(Object.entries(feed.docs||{}).map(async([id,p])=>[id,await P.merge(p,ledger.docs?.[id])])))};}
 async function cas(name,fn){
  const source=path(name),item=spItem(source);
  for(let n=0;n<3;n++)try{
   let info,j;try{info=await g(item+'?$select=eTag');j=await spJSON(source);}catch(e){if(!missing(e))throw e;j={docs:{}};}
   if(info&&!info.eTag)throw Error('Content changes cannot be saved safely: Microsoft did not return the file version. Refresh and retry.');
   const at=new Date().toISOString();j.docs=j.docs||{};await fn(j.docs,at);j.updatedAt=at;
   await gw(item+'/content'+(info?'':'?@microsoft.graph.conflictBehavior=fail'),{method:'PUT',ccRetryConflict33:true,headers:{'Content-Type':'application/json','If-Match':info?info.eTag:'"0"'},body:JSON.stringify(j)},WRITE_SCOPES,'Saving Content decision');
   const check=await spJSON(source);for(const [id,v]of Object.entries(j.docs))if(JSON.stringify(check.docs?.[id])!==JSON.stringify(v))throw Error('Content changed during save; refresh and retry.');
   delete mem['db.content.'+name];CCRouteCache33.invalidate();return j;
  }catch(e){if(![409,412].includes(Number(e.status))||n===2)throw e;}
 }
 dbWrite=function(key,col,fn){
  if(key!=='content'||col!=='posts'||!CCProfiles.owner())return oldWrite(key,col,fn);
  const task=saving.catch(()=>{}).then(async()=>{
   const original=await read(),draft=structuredClone(original),at=new Date().toISOString();fn(draft.docs,at);
   const changed=Object.keys(draft.docs).filter(id=>JSON.stringify(draft.docs[id])!==JSON.stringify(original.docs?.[id]));
   await cas('approvals',async docs=>{for(const id of changed){const p=draft.docs[id];if(!['approved','skipped','changes','pending'].includes(p.status))continue;docs[id]={at:p.reviewedAt||at,by:account.username,digest:await P.digest(p),patch:Object.fromEntries(['status','body','editedByTom','tomNote'].filter(k=>k in p).map(k=>[k,p[k]]))};}});
   return cas('posts',docs=>{for(const id of changed){const current=docs[id];if(current&&P.canonical(current)!==P.canonical(original.docs[id]))throw Error('This post was edited elsewhere. Refresh to review its latest text and photos.');docs[id]={...current,...draft.docs[id]};}});
  });saving=task;return task;
 };
 function row(label,text){return '<div class="status-row33"><strong>'+esc(label)+'</strong><span>'+text+'</span></div>';}
 function name(p){return esc([p.channel,p.title||p.id].filter(Boolean).join(' - '));}
 const planner='<a class="btn" href="https://business.facebook.com/latest/content_calendar" target="_blank" rel="noopener">Open Meta Planner</a>';
 function statusCard(posts,watch){const s=P.summary(posts),last=s.published[0],next=s.scheduled.find(p=>p.date>=new Date().toLocaleDateString('en-CA'));
  return '<article class="card content-status33"><h2>Content status</h2>'+row('Last actually published',last?name(last)+' - '+esc(dts(last.delivery.at))+' <a href="'+esc(last.delivery.url)+'" target="_blank" rel="noopener">View post</a>':'No verified publication receipt with a time and post link is recorded. '+s.unverified.length+' legacy "posted" records are not proof of publication.')+row('Next scheduled',next?name(next)+' - '+esc(next.delivery.at):'No future platform-confirmed schedule is recorded.')+row('Approved, not yet posted',String(s.approved.length+s.failed.length))+row('Delivery failed / blocked',String(s.failed.length)+(s.failed.length?' - '+s.failed.map(p=>name(p)+': '+esc(p.delivery.why)).join('<br>'):''))+row('Publishing route','Facebook / Instagram: Meta Business Suite. Approval never means published.'+(watch.metaMissing?.length?' Connection missing: '+esc(watch.metaMissing.join(', '))+'. Existing approved posts stay approved.':''))+'<p class="s">Source: content/posts.json; watchdog '+esc(watch.at?dts(watch.at):'has not reported')+'. Platform delivery credentials or a Planner receipt are needed to confirm publication.</p>'+planner+' <button class="btn" data-x="contentRetry33">Refresh status</button></article>';
 }
 const content=V.marketing_content;V.marketing_content=async()=>{const [html,feed,watch]=await Promise.all([content(),read(),spJSON(path('watchdog-status')).catch(e=>({error:e.message}))]);
  // The legacy queue omits delivery-blocked and WordPress-draft states entirely.
  const other=docsOf(feed).filter(p=>!['pending','new','approved','changes','skipped','posted'].includes(p.status));
  return statusCard(docsOf(feed),watch)+html+(other.length?'<h2>Delivery / WordPress drafts</h2>'+other.map(postCard).join(''):'');};
 const card=postCard;postCard=function(p){const d=P.delivery(p),doc=new DOMParser().parseFromString(card(p),'text/html'),note=document.createElement('p');note.className='s delivery-note33';note.textContent=d.label+(d.why?' - '+d.why:'');doc.body.firstElementChild?.append(note);return doc.body.innerHTML;};
 const site=V.marketing_site;V.marketing_site=async()=>{const [html,checks,posts,watch]=await Promise.all([site(),L.site(),read(),spJSON(path('watchdog-status')).catch(e=>({error:e.message}))]);const latest=docsOf(checks).sort((a,b)=>String(b.ranAt||b.date).localeCompare(String(a.ranAt||a.date)))[0],published=P.summary(docsOf(posts)).published.filter(p=>/blog|site|faq/i.test(p.channel||'')),city=watch.website?.lastCityPublished,last=watch.website?.lastContentUpdate,show=p=>'<a href="'+esc(p.url)+'" target="_blank" rel="noopener">'+esc(p.title||p.url)+'</a>';
  const issues=latest?.issues||[];return '<article class="card website-status33"><h2>Website status</h2>'+row('Last site check',latest?esc(dts(latest.ranAt||latest.date))+' - '+esc(latest.summary||latest.title):'No site-check output has been published.')+row('Last city page published',city?show(city)+' - '+esc(dts(city.publishedAt)):'No dated city-page publication receipt is recorded in the existing Content outputs.')+row('Last content / blog update',last?show(last)+' - '+esc(dts(last.updatedAt||last.publishedAt)):'Publication time/link not recorded in the existing outputs; scheduled dates and drafts are not used as publication proof.')+row('Open site-check issues',issues.length?issues.map(i=>esc(i.text||i.title||i)).join('<br>'):'None reported by the latest check.')+(watch.website?.error?'<p class="s">'+esc(watch.website.error)+'</p>':'')+'<small>Sources: content/siteChecks.json and content/watchdog-status.json (read-only WordPress receipts). Older checks and every existing Fix it action remain below.</small><p><button class="btn" data-x="contentRetry33">Refresh status</button></p></article>'+html;};
 X.contentRetry33=async()=>{for(const k of Object.keys(mem))if(/content|site/i.test(k))delete mem[k];CCRouteCache33.invalidate();await render();toast('Content / website status refreshed');};
 window.CCContent33={read,cas,statusCard};
})();
