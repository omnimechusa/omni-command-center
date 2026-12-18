/* Human labels over existing facts; source objects and actions are preserved. */
'use strict';
(()=>{
 function polish(root=view){for(const row of root.querySelectorAll('div.s,div.kv,div.fact')){const label=row.firstElementChild;if(label?.tagName!=='B')continue;const key=label.textContent.trim(),value=row.textContent.slice(label.textContent.length).trim();if(row.dataset.human31)continue;row.dataset.human31='1';
   if(key==='lastSeen'){try{const info=JSON.parse(value);if(info.po){row.innerHTML='<b>Last ordered</b> PO '+esc(info.po)+(info.date?' on '+esc(dayS(info.date)):'');continue;}}catch{}row.hidden=true;continue;}
   if(/(?:Id|Ids)$/.test(key)||/^(?:id|_.*|board|(?:is|has)[A-Z].*|verify|annual|leadDaysDefault|shipBuffer|orderByManual|etaConfirmed|etaHistory|followUp|emailStatus|billCoverage|qboPartial|receivedBy|confidence|canonicalPo|poRefs|poDescriptionSource|poDescriptionMissingReason|sourcePoId)$/i.test(key)||/^(?:true|false|null|undefined|\[\]|\{\})$/.test(value)){row.hidden=true;continue;}
   if(key==='poUrl'){try{const url=new URL(value);if(url.hostname==='live.buildops.com')row.innerHTML='<a class="btn" target="_blank" rel="noopener" href="'+esc(url.href)+'">Open PO</a>';else row.hidden=true;}catch{row.hidden=true;}continue;}
   if(/^[\[{]/.test(value)){row.hidden=true;continue;}
   const title=key.replace(/([a-z])([A-Z])/g,'$1 $2').replace(/_/g,' ');label.textContent=title.charAt(0).toUpperCase()+title.slice(1);
   if(/^\d{4}-\d{2}-\d{2}(?:T|$)/.test(value)){for(const n of [...row.childNodes])if(n!==label)n.remove();row.append(' '+dayS(value));}
  }
  for(const table of root.querySelectorAll('[data-keep-table31]')){table.classList.remove('stack-table27');table.classList.add('review-table31');}
 }
 const before=render;render=async function(...args){await before(...args);polish();};window.CCPresentation31={polish};
})();
