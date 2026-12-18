/* Real PO contents, shared operating data only. Existing amounts/actions stay intact. */
'use strict';
(()=>{
 let feed=null,key='',loading=null;
 async function load(){if(key===CCProfiles.cacheKey&&feed)return feed;if(loading)return loading;const epoch=CCProfiles.epoch;loading=boardRead18('operations/po-descriptions31.json').then(v=>{CCProfiles.stable(epoch);feed=v;key=CCProfiles.cacheKey;return v;}).catch(e=>{console.warn('[PO descriptions unavailable]',e.status||e.message);return null;}).finally(()=>loading=null);return loading;}
 function html(row){const full=row?.poDescriptionFull;if(!full)return '<small class="po-description31">Purchase description unavailable: '+esc(row?.poDescriptionMissingReason||'this PO has no readable contents in the latest published source.')+'</small>';return '<details class="po-description31"><summary>'+esc(row.poDescription||full.slice(0,160))+'</summary><p>'+esc(full)+'</p><small>'+esc(row.poDescriptionSource)+'</small></details>';}
 async function decorate(){if(!CCProfiles.profile)return;const epoch=CCProfiles.epoch,value=await load();if(!value||epoch!==CCProfiles.epoch)return;
  for(const card of view.querySelectorAll('[data-lead-row27],article.card,div.card')){
   if(card.querySelector('.po-contents31'))continue;const numbers=new Set((card.dataset.poRefs31||'').split(',').filter(Boolean));for(const n of card.querySelectorAll('[data-po]'))if(n.dataset.po)numbers.add(n.dataset.po);for(const m of card.textContent.matchAll(/\bPO\s*#?\s*(\d{3,})\b/gi))numbers.add(m[1]);if(card.hasAttribute('data-lead-row27')){const match=card.querySelector('td')?.textContent.match(/\b\d{3,}\b/);if(match)numbers.add(match[0]);}
   const known=[...numbers].filter(n=>value.docs?.[n]);if(!known.length)continue;
   const box=document.createElement(card.matches('tr')?'div':'section');box.className='po-contents31';box.innerHTML=known.map(n=>'<b>PO '+esc(n)+' — what we are buying</b>'+html(value.docs[n])).join('');if(card.matches('tr'))card.querySelector('td:nth-child(4)')?.append(box);else card.append(box);
  }
 }
 const flag=spendFlagCard;spendFlagCard=function(row){const doc=new DOMParser().parseFromString(flag(row),'text/html'),card=doc.body.firstElementChild;if(card)card.dataset.poRefs31=(row.poNumbers||[]).join(',');return doc.body.innerHTML;};
 const po=X.spendPO;X.spendPO=async function(d,...args){await po(d,...args);const value=await load(),host=document.getElementById('sheet');if(host&&value?.docs?.[d.po])host.insertAdjacentHTML('beforeend',html(value.docs[d.po]));};
 const before=render;render=async function(...args){await before(...args);await decorate();};window.CCPurchases31={load,decorate,html};
})();
