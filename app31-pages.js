/* Complete source cards; keep prior actions and reference views reachable. */
'use strict';
(()=>{
 const P=CCPages31,original={permits:V.permits_permits,site:V.marketing_site,systems:V.marketing_systems},permits=new Map();
 const fragment=html=>new DOMParser().parseFromString(html,'text/html').body;
 function photoStrip(p){const items=P.photos(p);if(!items.length)return CCUI.PhotoBox('','Photos not pulled yet');return CCUI.PhotoBox(items.map((name,i)=>{const direct=/^https?:|^blob:|^data:image\//.test(name),key=direct?'':PHK(name),src=direct?name:PH.url[key];return '<img '+(key?'data-ph="'+esc(key)+'" ':'')+(src?'src="'+esc(src)+'" ':'')+'width="160" height="110" loading="lazy" decoding="async" alt="'+esc((p.title||p.name||name)+' '+(i+1))+'">';}).join(''));}

 phStrip=photoStrip;
 const oldPost=postCard;postCard=function(p){const html=oldPost(p),doc=fragment(html),card=doc.firstElementChild;if(card){card.dataset.post31=p.id||'';card.querySelectorAll('img').forEach(n=>n.loading='lazy');}return doc.innerHTML;};
 const oldView=phView;phView=function(key){if(!window.CCPhotoLightbox)return oldView(key);const keys=[...view.querySelectorAll('img[data-ph]')].map(n=>n.dataset.ph),unique=[...new Set(keys)],load=k=>async()=>{const trace=await phTrace(),base=phSrcPath(trace[k]);if(!base)throw Error('The photo manifest has no file for '+k);const r=await g(base+'/content',{raw:true});return URL.createObjectURL(await r.blob());};CCPhotoLightbox.openGroup(unique.map(k=>({alt:k,src:PH.full[k]||PH.url[k]||'',load:load(k)})),Math.max(0,unique.indexOf(key)));};
 V.permits_permits=async()=>{
 const {P:data,permits:rows,insp:inspections}=await CCPermits56.model();permits.clear();rows.forEach(p=>permits.set(p.id,p));
 const rank=p=>Math.min(CCPermits56.rank(p),...inspections.filter(i=>i.permitId===p.id||i.permitNumber&&i.permitNumber===p.permitNumber).map(CCPermits56.rank));
 const card=p=>{const r=rank(p),next=inspections.filter(i=>i.permitId===p.id||i.permitNumber&&i.permitNumber===p.permitNumber).sort((a,b)=>CCPermits56.rank(a)-CCPermits56.rank(b))[0];
 return '<article class="card permit-card31 '+(r<2?'bad':r===2?'flag':r===3?'good':'')+'"><h3>'+esc(p.project||p.permitNumber||'Permit')+'</h3>'+CCUI.bubbles([{text:permitStatus(p.portalStatus||p.stage||'Status not published'),tone:r<2?'bad':r===2?'amber':r===3?'good':'plain'},{text:p.permitNumber},{text:p.jurisdiction}])+(next?'<p>'+esc([permitStatus(next.status),next.type,next.date,next.notes].filter(Boolean).join(' · '))+'</p>':'')+'<button class="btn" data-x="permitDetail31" data-id="'+esc(p.id)+'">Open permit details</button></article>';};
 const closed=p=>/closed|finaled|cancel|void|assumed/i.test(permitState56(p)),active=rows.filter(p=>!closed(p)).sort((a,b)=>rank(a)-rank(b));
 return '<h2>Permits</h2>'+CCService31.freshness('permits/desk-data.json / permit-check',data,24)+'<div class="permit-grid31">'+active.map(card).join('')+'</div><details class="reference31"><summary>Closed permits ('+rows.filter(closed).length+')</summary>'+rows.filter(closed).map(card).join('')+'</details>';
 };

 X.permitDetail31=async d=>{const p=permits.get(d.id);if(!p)throw Error('Refresh Permits to read this permit.');sheet('<h2>'+esc(p.project||p.permitNumber)+'</h2>'+Object.entries(p).filter(([k,v])=>k!=='id'&&v!=null&&typeof v!=='object').map(([k,v])=>fact18(k,v)).join('')+(p.url||p.portalUrl?source1204(p.url||p.portalUrl,'Open permit portal'):'')+'<button class="btn" data-x="go" data-tab="permits" data-s="inspections">Open inspections</button>');CCPresentation31.polish(document.getElementById('sheet'));};
 V.marketing_site=async()=>{
 const feed=await L.site(),latest=P.rows(feed).sort((a,b)=>String(b.ranAt||b.date||b.id).localeCompare(String(a.ranAt||a.date||a.id)))[0];
 if(!latest)return '<h2>Site health</h2><p>No successful site check is on file.</p>';
 const metrics=latest.metrics||[],k=latest.kpis||{},definitions=[
 ['Pages clean','pagesClean',/pages|crawl/i],['Links checked','linksChecked',/links/i],['Images checked','imagesChecked',/images|photos/i],
 ['Clicks','gscClicks28',/clicks/i],['Sessions','ga4Sessions28',/sessions|analytics/i],['Speed','speedHomeMob',/speed/i]];
 const cards=definitions.map(([title,key,match])=>{
   const metric=metrics.find(r=>match.test(r.metric||'')),state=(latest.scorecard||[]).find(r=>match.test(r.area||'')),value=k[key]??metric?.now??state?.value;
   const words=String(state?.note||metric?.note||''),counted=value==null||value===''?(key==='pagesClean'?words.match(/([\d,]+\s*\/\s*[\d,]+)\s*pages/i):key==='linksChecked'?words.match(/([\d,]+)\s*links/i):key==='imagesChecked'?words.match(/([\d,]+)\s*(?:images|photos)/i):null)?.[1]:null;
   const number=counted?counted:typeof value==='number'?value.toLocaleString('en-US'):value!=null&&value!==''?String(value):'Missing';
   const status=state?.status,tone=status==='fix'?'bad':status==='ok'?'good':status?'flag':'';
   return '<article class="card health-card56 '+tone+'"><h3>'+title+'</h3><strong class="finance-number56">'+esc(number)+'</strong><p>'+esc(state?.note|| (number==='Missing'?title+' count is missing from the latest check.':''))+'</p>'+
     (metric?'<p>'+esc('Before '+(metric.prev??'missing')+' · Change '+(metric.change??'missing'))+'</p>':'')+
     (status==='fix'?'<button class="btn" data-x="siteFix56" data-area="'+esc(state.area)+'">Request fix</button>':'')+'</article>';
 }).join('');
 const report=fragment(await original.site());
 report.querySelectorAll('.kpis,.stats38').forEach(n=>n.remove());
 for(const old of report.querySelectorAll('.card')){const section=document.createElement('section');section.className='site-reference56';section.replaceChildren(...old.childNodes);old.replaceWith(section);}
 return '<h2>Site health</h2>'+CCService31.freshness('content/siteChecks.json / site-check',{...feed,updatedAt:latest.ranAt||latest.date},24)+'<div class="health-grid56">'+cards+'</div><details><summary>Site report and trend</summary>'+report.innerHTML+'</details>';
 };
 X.siteFix56=async d=>{const feed=await L.site(),latest=P.rows(feed).sort((a,b)=>String(b.ranAt||b.date||b.id).localeCompare(String(a.ranAt||a.date||a.id)))[0],issue=latest?.scorecard?.find(r=>r.area===d.area&&r.status==='fix');if(!issue)throw Error('This finding changed. Refresh.');await CC.requestContentWork('approved-finding',issue.area+': '+issue.note+'. Draft internal repair only; no publishing.');toast('Repair requested.');};

 V.marketing_systems=async()=>{const feed=await dbLoad('content','findings',5),rows=P.rows(feed),doc=fragment(await original.systems());for(const card of doc.querySelectorAll('[data-item24]')){const id=card.dataset.item24.replace(/^marketing-/,''),r=rows.find(r=>r.id===id);if(!r)continue;if(CCLayout21.systemFinished(r)){card.remove();continue;}const state=P.systemStatus(r),info=document.createElement('p');info.className='system-status31';info.innerHTML='<span class="pill '+(state.done?'g':'y')+'">'+esc(state.label)+'</span> '+esc(state.why)+'<small>Source: content/findings.json · '+esc(r._at||r.foundAt||'Date not published')+'</small>';card.prepend(info);}return doc.innerHTML;};
 function polish(){const nativeReview=cur.tab==='bonus'||['construction','service'].includes(cur.tab)&&sub()==='review';if(nativeReview){for(const root of [view,...[...view.querySelectorAll('[data-ccview]')].map(n=>n.shadowRoot).filter(Boolean)]){for(const table of root.querySelectorAll('table')){table.classList.remove('stack-table27');table.classList.add('review-table31');if(!table.parentElement.classList.contains('review-scroll31')){const wrap=document.createElement('div');wrap.className='review-scroll31';table.before(wrap);wrap.append(table);}}if(root instanceof ShadowRoot&&!root.querySelector('#review-style31')){const style=document.createElement('style');style.id='review-style31';style.textContent='.review-scroll31{overflow-x:auto;max-width:100%}.review-table31{min-width:640px}.review-table31 th,.review-table31 td{white-space:nowrap}.review-table31 th:first-child,.review-table31 td:first-child{position:sticky;left:0;background:#154b34;z-index:1}';root.append(style);}}}
  if(TABS.marketing){const entry=TABS.marketing.find(r=>r[0]==='ideas');if(entry)entry[1]='Online presence work / ideas';}
  window.CCOpenTarget57?.();
 }
 const observed=new WeakSet();function observeNative(){for(const host of view.querySelectorAll('[data-ccview]'))if(host.shadowRoot&&!observed.has(host.shadowRoot)){observed.add(host.shadowRoot);new MutationObserver(()=>polish()).observe(host.shadowRoot,{childList:true,subtree:true});}}
 let timer;new MutationObserver(()=>{clearTimeout(timer);timer=setTimeout(()=>{observeNative();polish();},40);}).observe(view,{childList:true,subtree:true});const before=render;render=async function(...args){await before(...args);polish();};window.CCPageViews31={polish,photoStrip,permits};
})();
