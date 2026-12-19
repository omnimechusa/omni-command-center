/* Real PO contents, shared operating data only. Existing amounts/actions stay intact. */
'use strict';
(()=>{
 let feed=null,key='',loading=null,loadedAt=0,loadingEpoch=-1;
 async function load(){if(key===CCProfiles.cacheKey&&feed&&Date.now()-loadedAt<60000)return feed;if(loading&&loadingEpoch===CCProfiles.epoch)return loading;const epoch=CCProfiles.epoch;loadingEpoch=epoch;const current=boardRead18('operations/po-descriptions31.json').then(v=>{CCProfiles.stable(epoch);feed=v;loadedAt=Date.now();key=CCProfiles.cacheKey;return v;}).catch(e=>{console.warn('[PO descriptions unavailable]',e.status||e.message);return null;}).finally(()=>{if(loading===current)loading=null;});loading=current;return current;}

 function type(row){
  if(row?.poType)return '<small class="po-type34">PO type: '+esc(row.poType)+'</small>';
  if(!row?.poTypeId)return '';
  return '<details class="po-type34"><summary>PO type label unavailable</summary><small>BuildOps type ID: '+esc(row.poTypeId)+'</small></details>';
 }
 function html(row,includeType=true){
  const full=row?.poDescriptionFull,age=row?.poLinesAsOf?' · '+esc(dts(row.poLinesAsOf)):'';
  const failure=row?.poLineRefreshError?'<small class="source31 stale31">PO lines last good'+age+' · '+esc(row.poLineRefreshError)+'; last good contents retained.</small>':'',typeInfo=includeType?type(row):'';
  if(!full)return typeInfo+'<small class="po-description31">Purchase description unavailable: '+esc(row?.poDescriptionMissingReason||'this PO has no readable contents in the latest published source.')+'</small>'+failure;
  return typeInfo+'<details class="po-description31"><summary>'+esc(row.poDescription||full.slice(0,160))+'</summary><p>'+esc(full)+'</p><small>'+esc(row.poDescriptionSource)+age+'</small>'+failure+'</details>';
 }
 async function decorate(){if(!CCProfiles.profile)return;const epoch=CCProfiles.epoch,value=await load();if(!value||epoch!==CCProfiles.epoch)return;
  for(const card of view.querySelectorAll('[data-lead-row27],article.card,div.card')){
   if(card.querySelector('.po-contents31'))continue;const numbers=new Set((card.dataset.poRefs31||'').split(',').filter(Boolean));for(const n of card.querySelectorAll('[data-po]'))if(n.dataset.po)numbers.add(n.dataset.po);for(const m of card.textContent.matchAll(/\bPO\s*#?\s*(\d{3,})\b/gi))numbers.add(m[1]);if(card.hasAttribute('data-lead-row27')){const match=card.querySelector('td')?.textContent.match(/\b\d{3,}\b/);if(match)numbers.add(match[0]);}
   const known=[...numbers].filter(n=>value.docs?.[n]);if(!known.length)continue;
   const leadType=card.querySelector('[data-lead-po-type34]');
   if(leadType&&known.length===1){const label=type(value.docs[known[0]]);if(label)leadType.innerHTML=label;}
   const box=document.createElement(card.matches('tr')?'div':'section');box.className='po-contents31';box.innerHTML=known.map(n=>'<b>PO '+esc(n)+' — what we are buying</b>'+html(value.docs[n],!leadType||known.length!==1)).join('');if(card.matches('tr'))card.querySelector('td:nth-child(4)')?.append(box);else card.append(box);
  }
 }
 const flag=spendFlagCard;spendFlagCard=function(row){const doc=new DOMParser().parseFromString(flag(row),'text/html'),card=doc.body.firstElementChild;if(card)card.dataset.poRefs31=(row.poNumbers||[]).join(',');return doc.body.innerHTML;};
 const po=X.spendPO;X.spendPO=async function(d,...args){await po(d,...args);const value=await load(),host=document.getElementById('sheet');if(host&&value?.docs?.[d.po])host.insertAdjacentHTML('beforeend',html(value.docs[d.po]));};
 const before=render;render=async function(...args){const materials=['construction','service'].includes(cur.tab)&&sub()==='materials';if(materials)void load();await before(...args);if(materials)void decorate();else await decorate();};window.CCPurchases31={load,decorate,html};
 document.getElementById('refresh')?.addEventListener('click',()=>{feed=null;loadedAt=0;},{capture:true});
})();
