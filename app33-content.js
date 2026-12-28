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
  return '<article class="card content-status33"><h2>Content status</h2>'+row('Last actually published',last?name(last)+' - '+esc(dts(last.delivery.at))+' <a href="'+esc(last.delivery.url)+'" target="_blank" rel="noopener">View post</a>':'No verified publication receipt with a time and post link is recorded. '+s.unverified.length+' legacy "posted" records are not proof of publication.')+row('Next scheduled',next?name(next)+' - '+esc(next.delivery.at):'No future platform-confirmed schedule is recorded.')+row('Approved, not yet posted',String(s.approved.length+s.failed.length))+row('Delivery failed / blocked',String(s.failed.length)+(s.failed.length?' - '+s.failed.map(p=>name(p)+': '+esc(p.delivery.why)).join('<br>'):''))+row('Publishing route','Facebook / Instagram: Meta Business Suite. Approval never means published.'+(watch.metaMissing?.includes('META_TOKEN')?' Facebook and Instagram are not connected on the PC. Approved posts stay approved.':''))+'<p class="s">Source: content/posts.json; watchdog '+esc(watch.at?dts(watch.at):'has not reported')+'. Platform delivery credentials or a Planner receipt are needed to confirm publication.</p>'+planner+' <button class="btn" data-x="contentRetry33">Refresh status</button></article>';
 }
 const contentFailures56=posts=>posts.filter(p=>P.delivery(p).kind==='failed');
 function failureCards56(posts){return contentFailures56(posts).map(p=>'<article class="card bad"><h3>'+name(p)+'</h3><p>'+esc(P.delivery(p).why||'Publishing failure reason missing')+'</p><button class="btn" data-x="go" data-tab="marketing" data-s="content">Open content queue</button></article>').join('');}
 V.marketing_content=async()=>{
   const [feed,watch]=await Promise.all([read(),spJSON(path('watchdog-status')).catch(e=>({error:e.message}))]),posts=docsOf(feed);
   const unique=[...new Map(posts.map(p=>[p.id,p])).values()].sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')));
   // Only posts still in play are cards. Finished ones are a plain list, so old work never looks new.
   const today=new Date().toLocaleDateString('en-CA'),kind=p=>P.delivery(p).kind,state=p=>String(p.status||'').toLowerCase();
   const live=unique.filter(p=>state(p)!=='skipped'&&!['published','unverified'].includes(kind(p))&&!(kind(p)==='scheduled'&&p.date&&p.date<today)),byDate=(a,b)=>String(a.date||'9999').localeCompare(String(b.date||'9999'));
   const failed=live.filter(p=>kind(p)==='failed').sort(byDate),review=live.filter(p=>['review','draft'].includes(kind(p))&&!p.holdReason).sort(byDate),held=live.filter(p=>['review','draft'].includes(kind(p))&&p.holdReason).sort(byDate);
   const missed=live.filter(p=>kind(p)==='approved'&&!textOnly57(p)&&p.date&&p.date<today).sort(byDate),next=live.filter(p=>kind(p)==='scheduled'||kind(p)==='approved'&&!missed.includes(p)).sort(byDate);
   const done=unique.filter(p=>!live.includes(p)),made=posts.map(p=>String(p.created||p.createdAt||'').slice(0,10)).filter(Boolean).sort().at(-1);
   const group=(title,rows,note)=>rows.length?'<section class="content-group57"><h3>'+esc(title)+' ('+rows.length+')</h3>'+(note?'<p>'+esc(note)+'</p>':'')+'<div class="content-rows56">'+rows.map(postCard).join('')+'</div></section>':'';
   const days=made?Math.floor((Date.parse(today)-Date.parse(made))/864e5):null;
   const past=done.map(p=>{const d=P.delivery(p);return '<li><b>'+name(p)+'</b> '+esc(p.date?CCUI.shortDate(p.date):'no date')+' · '+(state(p)==='skipped'?'Skipped':d.kind==='published'?'<a href="'+esc(d.url)+'" target="_blank" rel="noopener">Posted, open it</a>':d.kind==='scheduled'?'Sent to the scheduler, posting not confirmed':'Marked posted, no link saved')+'</li>';}).join('');
   return '<h2>Content queue</h2>'+(days!=null&&days>7?'<article class="card flag"><h3>No new posts written in '+days+' days</h3><p>The last new post was written '+esc(CCUI.shortDate(made))+'.</p></article>':'')+group('Waiting on your OK',review,'Everything that needs you is here: social posts, blogs and website words, soonest first.')+group('On hold, being fixed',held,'Nothing to do. These are not approved until they are corrected.')+group('Did not go out',[...failed,...missed],'Approved, but the date passed or the site refused it.')+group('Coming up',next)+(live.length?'':'<p>Nothing is waiting.</p>')+'<details class="content-history57"><summary>Finished ('+done.length+')</summary><ul>'+past+'</ul></details><details class="publishing-status56"><summary>Publishing status</summary>'+statusCard(posts,watch)+'</details>';
 };
 const plain57=t=>String(t||'').replace(/\*\*/g,'').replace(/^#{1,6}\s+/gm,''),textOnly57=p=>/site update|faq|website/i.test(p.channel||'');
 const card=postCard;postCard=function(p){
   const d=P.delivery(p),doc=new DOMParser().parseFromString(card(p),'text/html'),root=doc.body.firstElementChild;if(!root)return '';
   root.classList.add('content-post56');root.dataset.post31=p.id||'';
   const textFold=[...root.querySelectorAll('details')].find(n=>/^Post text/.test(n.querySelector('summary')?.textContent||''));
   if(textFold){const words=document.createElement('div');words.className='post-words56';words.textContent=plain57(p.body||p.text||p.caption)||'Missing post words for '+(p.channel||'this channel')+'.';textFold.replaceWith(words);}
   else if(!root.querySelector('textarea')){const words=document.createElement('div');words.className='post-words56';words.textContent=plain57(p.body||p.text||p.caption)||'Missing post words for '+(p.channel||'this channel')+'.';root.append(words);}
   if(!CCPages31.photos(p).length&&textOnly57(p)){root.dataset.noPhotos58='';for(const box of root.querySelectorAll('.photo-box53'))box.remove();}
   if(d.kind==='draft'){const acts=root.querySelector('.acts');if(p.holdReason){const held=document.createElement('p');held.textContent='Held, do not publish: '+p.holdReason;root.append(held);}else if(acts){const ok=document.createElement('button');ok.className='btn pri';ok.dataset.x='mpost';ok.dataset.a='approve';ok.dataset.id=p.id;ok.textContent='\u2713 Approve';acts.prepend(ok);}}
   if(!CCPages31.photos(p).length&&!textOnly57(p)){const note=document.createElement('p');note.textContent='Missing post photos for '+(p.channel||'this channel')+'.';root.append(note);}
   const link=p.link||p.url||p.button?.url;
   const preview=document.createElement('div');preview.className='post-link56';
   try{const u=new URL(link);if(!['https:','http:'].includes(u.protocol))throw Error();const a=document.createElement('a');a.href=u.href;a.target='_blank';a.rel='noopener';a.textContent=u.href;preview.append(a);const button=a.cloneNode();button.className='btn';button.textContent=p.button?.label||p.buttonText||p.cta||'Learn more';preview.append(button);}
   catch{preview.textContent='Missing post link and button destination for '+(p.channel||'this channel')+'.';}
   root.append(preview);const note=document.createElement('p');note.className='delivery-note33';note.textContent=d.label+(d.why?' - '+d.why:'');if(d.kind!=='review')root.append(note);
   return doc.body.innerHTML;
 };
 const contentIncidents56=V.command_incidents;
 V.command_incidents=async()=>{const html=await contentIncidents56();if(!CCProfiles.owner())return html;return failureCards56(docsOf(await read()))+html;};
 const site=V.marketing_site;V.marketing_site=async()=>{const [html,checks,posts,watch]=await Promise.all([site(),L.site(),read(),spJSON(path('watchdog-status')).catch(e=>({error:e.message}))]);const latest=docsOf(checks).sort((a,b)=>String(b.ranAt||b.date).localeCompare(String(a.ranAt||a.date)))[0],published=P.summary(docsOf(posts)).published.filter(p=>/blog|site|faq/i.test(p.channel||'')),city=watch.website?.lastCityPublished,last=watch.website?.lastContentUpdate,show=p=>'<a href="'+esc(p.url)+'" target="_blank" rel="noopener">'+esc(p.title||p.url)+'</a>';
  const issues=latest?.issues||[];return '<article class="card website-status33"><h2>Website status</h2>'+row('Last site check',latest?esc(dts(latest.ranAt||latest.date))+' - '+esc(latest.summary||latest.title):'No site-check output has been published.')+row('Last city page published',city?show(city)+' - '+esc(dts(city.publishedAt)):'No dated city-page publication receipt is recorded in the existing Content outputs.')+row('Last content / blog update',last?show(last)+' - '+esc(dts(last.updatedAt||last.publishedAt)):'Publication time/link not recorded in the existing outputs; scheduled dates and drafts are not used as publication proof.')+row('Open site-check issues',issues.length?issues.map(i=>esc(i.text||i.title||i)).join('<br>'):'None reported by the latest check.')+(watch.website?.error?'<p class="s">'+esc(watch.website.error)+'</p>':'')+'<small>Sources: content/siteChecks.json and content/watchdog-status.json (read-only WordPress receipts). Older checks and every existing Fix it action remain below.</small><p><button class="btn" data-x="contentRetry33">Refresh status</button></p></article>'+html;};
 X.contentRetry33=async()=>{for(const k of Object.keys(mem))if(/content|site/i.test(k))delete mem[k];CCRouteCache33.invalidate();await render();toast('Content / website status refreshed');};
 window.CCContent33={read,cas,statusCard,failures:contentFailures56};
})();
