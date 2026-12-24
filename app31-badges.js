'use strict';
(()=>{
 const counts=CCBadges27.counts,set=counts.set.bind(counts);let parts=counts.get('service_materials')||0;
 counts.set=function(key,value){if(key==='service_materials')parts=value;return set(key,value);};
 const snapshot=()=>({...BADGE,...Object.fromEntries(counts),service_materials_parts31:parts});
 boardNavigation.total=tab=>CCProfiles.owner()&&!['ideas','tools'].includes(tab)?window.CCNeeds57?.total(tab):null;
 const cacheBefore57=boardNavigation.cache;
 boardNavigation.cache=function(...args){
  cacheBefore57?.apply(this,args);
  const source=window.CCNeeds57;if(!CCProfiles.owner()||source?.epoch!==CCProfiles.epoch)return;
  const keys=new Set([...Object.keys(BADGE),...counts.keys(),...main18.flatMap(tab=>subsOf(tab).map(([key])=>tab+'_'+key)),...source.rows.filter(r=>r.sourceTab&&r.sourceSub).map(r=>r.sourceTab+'_'+r.sourceSub)]);
  for(const route of keys){const i=route.indexOf('_'),tab=route.slice(0,i),key=route.slice(i+1);if(!main18.includes(tab)||['ideas','tools'].includes(tab))continue;
   const n=source.count(tab,key);set(route,n);BADGE[route]=n;
  }
 };
 boardNavigation.mergeCounts=()=>{const next=CCBadgeHomes31.merged(snapshot(),CCSalesPolicy31.canEdit(CCProfiles.profile,CCProfiles.email));for(const [key,n]of Object.entries(next)){set(key,n);BADGE[key]=n;}};
 function lower(){if(cur.tab!=='sales')return;const data=snapshot();for(const b of document.querySelectorAll('#sales-subnav55 [data-x="salesPage31"]')){const n=CCSalesPolicy31.canEdit(CCProfiles.profile,CCProfiles.email)?CCBadgeHomes31.value(data,'sales_'+b.dataset.page):0;let badge=b.querySelector(':scope > .n');if(n){if(!badge){badge=document.createElement('span');badge.className='n';b.append(badge);}badge.textContent=n;}else badge?.remove();}}
 function attention(){if(cur.tab!=='command'||sub()!=='today'||!CCProfiles.profile||view.querySelector('.drawer-shell18')||['sales','marketing'].includes(cur.tab))return;const tab=cur.tab,data=snapshot(),routes=subsOf(tab).filter(([key])=>key!=='act'&&CCProfiles.allowedTab(tab,key)).map(([key,label])=>({key,label,n:CCBadgeHomes31.value(data,tab+'_'+key)})).filter(r=>r.n),waiting=[...CCResults31.records.values()].filter(r=>r.board===CCActionResults31.key(CCProfiles.profile,CCProfiles.email)&&r.status!=='done'&&!r.uiOnly&&r.route?.tab===tab),body=routes.map(r=>'<p><button class="btn" data-x="go" data-tab="'+esc(tab)+'" data-s="'+esc(r.key)+'">'+esc(r.label)+' · '+r.n+'</button></p>').join('')+waiting.slice(0,8).map(r=>'<p>'+esc(r.message)+'</p>').join('')||'<p>No actionable count or unfinished result is currently recorded for this area. Source problems remain beside the affected data.</p>',shell=new DOMParser().parseFromString(drawer18('attention31-'+tab+'-'+sub(),'Needs attention',routes.reduce((n,r)=>n+r.n,0),body,''),'text/html').body.firstElementChild;const main=shell.querySelector('.drawer-main18');main.append(...view.childNodes);view.append(shell);const count=shell.querySelector('.drawer-edge18 > b');if(count){if(Number(count.textContent))count.className='n';else count.remove();}}
 const before=render;render=async function(...args){await before(...args);paintNav();lower();refreshNeeds57();};
 // Counts refresh in the background, at most every 5 minutes. A page never waits on them.
 let needsAt57=0,needsBusy57=false;
 function refreshNeeds57(){
  if(!CCProfiles.owner()||needsBusy57||document.hidden||cur.tab==='command'&&['today','status'].includes(sub())||Date.now()-needsAt57<300000)return;
  needsBusy57=true;const epoch=CCProfiles.epoch;
  setTimeout(()=>{V.command_today().then(()=>{if(epoch===CCProfiles.epoch){needsAt57=Date.now();paintNav();lower();}}).catch(()=>{needsAt57=Date.now()-240000;}).finally(()=>{needsBusy57=false;});},3000);
 }
 const changed=window.CCProfileChanged;window.CCProfileChanged=()=>{parts=0;needsAt57=0;changed?.();};
 window.CCBadgeViews31={snapshot,lower,attention};
})();
