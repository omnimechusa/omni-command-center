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
 // One grid. Every number from the check is a card that carries its own past checks.
 const score=latest.scorecard||[],metrics=latest.metrics||[],k=latest.kpis||{},used=new Set(),number=v=>typeof v==='number'?v.toLocaleString('en-US'):String(v);
 const area=match=>{const row=score.find(r=>match.test(r.area||''));if(row)used.add(row);return row;};
 const pages=area(/pages|crawl/i),links=area(/links/i),google=area(/google|search console/i),visits=area(/ga4|sessions|analytics/i),speed=area(/speed/i),bing=area(/bing/i);
 const read=(row,match)=>String(row?.note||'').match(match)?.[1],range=String(google?.note||'').match(/(20\d\d-\d\d-\d\d) to (20\d\d-\d\d-\d\d)/),span=range?CCUI.shortDate(range[1])+' to '+CCUI.shortDate(range[2]):'Last 28 days';
 const history=P.rows(feed).filter(r=>r.kpis&&(r.date||r.id)).sort((a,b)=>String(b.date||b.id).localeCompare(String(a.date||a.id))).slice(0,12);
 const trend=(key,lowerIsBetter)=>{
   const rows=key?history.filter(r=>typeof r.kpis[key]==='number'):[];if(rows.length<2)return {fact:null,html:''};
   const now=rows[0].kpis[key],was=rows[1].kpis[key],diff=Math.round((now-was)*10)/10,values=rows.map(r=>r.kpis[key]).reverse(),low=Math.min(...values),high=Math.max(...values);
   const points=values.map((v,n)=>(n*200/(values.length-1)).toFixed(1)+','+(high===low?20:36-(v-low)*32/(high-low)).toFixed(1)).join(' ');
   return {fact:{text:diff?(diff>0?'Up ':'Down ')+number(Math.abs(diff))+' since '+CCUI.shortDate(rows[1].date||rows[1].id):'Same as '+CCUI.shortDate(rows[1].date||rows[1].id),tone:'plain'},
     html:'<svg class="health-line58" viewBox="0 0 200 40" preserveAspectRatio="none" role="img" aria-label="Last '+rows.length+' checks"><polyline points="'+points+'"/></svg><details class="health-past58"><summary>Past checks ('+rows.length+')</summary><ul>'+rows.map(r=>'<li>'+esc(CCUI.shortDate(r.date||r.id)+' \u00b7 '+number(r.kpis[key]))+'</li>').join('')+'</ul></details>'};
 };
 const card=(title,value,row,facts,key)=>{
   const metric=metrics.find(m=>String(m.metric||'').toLowerCase()===title.toLowerCase()),missing=value==null||value==='',past=trend(key),state=row?.status,tone=state==='fix'?'bad':state==='ok'?'good':state?'flag':'';
   return '<article class="card health-card56 '+tone+'"><h3>'+esc(title)+'</h3><strong class="finance-number56">'+esc(missing?'Missing':number(value))+'</strong>'+
     CCUI.bubbles([...facts.filter(Boolean).map(f=>typeof f==='string'?{text:f,tone:'info'}:f),past.fact].filter(Boolean))+
     (missing?'<p>'+esc(title+' is missing from the latest check.')+'</p>':'')+(metric?'<p>'+esc('Before '+(metric.prev??'missing')+' \u00b7 Change '+(metric.change??'missing'))+'</p>':'')+past.html+
     (state==='fix'?'<p>'+esc(row.note||'')+'</p><button class="btn" data-x="siteFix56" data-area="'+esc(row.area)+'">Request fix</button>':'')+'</article>';
 };
 const count=(value,row,match)=>value??read(row,match),fact=(row,match,words)=>{const n=read(row,match);return n==null?null:n+' '+words;};
 const speeds=[...String(speed?.note||'').matchAll(/(\/\S*) (mobile|desktop) (\d+) \(LCP ([\d.]+) s\)/g)].map(m=>(m[1]==='/'?'Home page':m[1].replace(/^\/|\/$/g,'').replace(/-/g,' ').replace(/\bhvac\b/,'HVAC').replace(/^./,c=>c.toUpperCase()))+' '+(m[2]==='mobile'?'phone':'computer')+' '+m[3]+', '+m[4]+' s');
 const images=count(k.imagesChecked,links,/([\d,]+)\s*(?:images|photos)/i);
 const cards=[
   card('Pages clean',count(k.pagesClean,pages,/([\d,]+\s*\/\s*[\d,]+)\s*pages/i),pages,[]),
   card('Links checked',count(k.linksChecked,links,/([\d,]+)\s*links/i),links,[fact(links,/([\d,]+) broken internal/i,'broken on our site'),fact(links,/([\d,]+) outside dead/i,'dead on other sites'),fact(links,/([\d,]+) bot-blocked/i,'would not let the checker in')]),
   ...(images==null?[]:[card('Images checked',images,links,[])]),
   card('Google clicks',k.gscClicks28,google,[span,fact(google,/CTR ([\d.]+%)/i,'of views got a click')],'gscClicks28'),
   card('Times seen on Google',k.gscImpr28,google,[span],'gscImpr28'),
   card('Average Google position',k.gscPos28,google,['1 is the top spot'],'gscPos28'),
   card('Site visits',k.ga4Sessions28,visits,['Last 28 days',fact(visits,/([\d,]+) users/i,'people'),k.keyEvents28!=null?number(k.keyEvents28)+' key events':null,k.aiReferrals28!=null?number(k.aiReferrals28)+' came from AI assistants':null],'ga4Sessions28'),
   card('Phone speed',k.speedHomeMob,speed,['Home page, out of 100',...speeds],'speedHomeMob'),
   card('Bing clicks',read(bing,/([\d,]+) clicks/i),bing,[fact(bing,/([\d,]+) impressions/i,'times seen on Bing')]),
   ...(k.indexed!=null?[card('Pages Google has listed',k.indexed,null,[],'indexed')]:[]),...(k.bingCites!=null?[card('Bing AI mentions',k.bingCites,null,[],'bingCites')]:[]),
   ...score.filter(r=>!used.has(r)).map(r=>'<article class="card health-card56 '+(r.status==='fix'?'bad':r.status==='ok'?'good':'flag')+'"><h3>'+esc(r.area)+'</h3><p>'+esc(r.note||'')+'</p>'+(r.status==='fix'?'<button class="btn" data-x="siteFix56" data-area="'+esc(r.area)+'">Request fix</button>':'')+'</article>')
 ].join('');
 // Problems, leads, fixes and the reference folds stay. The summary, scorecard, metrics and trend table are the cards above.
 const report=fragment(await original.site());let drop=true;
 for(const n of [...report.children]){if(n.matches('details,[data-list18]')||n.querySelector('[data-list18]'))drop=false;else if(n.matches('h2'))drop=/^(?:Scorecard|Metrics|Trend)$/.test(n.textContent.trim());if(drop)n.remove();}
 return '<h2>Site health</h2>'+CCService31.freshness('content/siteChecks.json / site-check',{...feed,updatedAt:latest.ranAt||latest.date},24)+'<div class="health-grid56">'+cards+'</div>'+report.innerHTML;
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
