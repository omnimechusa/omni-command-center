// Serialized into Playwright; shared by read-only acceptance harnesses.
function inspectReadiness(){
 const clippedVisible=n=>{const r=n.getBoundingClientRect();let l=Math.max(0,r.left),t=Math.max(0,r.top),right=Math.min(innerWidth,r.right),bottom=Math.min(innerHeight,r.bottom);for(let p=n.parentElement;p;p=p.parentElement){const style=getComputedStyle(p),b=p.getBoundingClientRect();if(/auto|scroll|hidden|clip/.test(style.overflowX)){l=Math.max(l,b.left);right=Math.min(right,b.right);}if(/auto|scroll|hidden|clip/.test(style.overflowY)){t=Math.max(t,b.top);bottom=Math.min(bottom,b.bottom);}}return right-l>1&&bottom-t>1;};
 const roots=[document.getElementById('view')].filter(Boolean),seen=new Set(),loading=[],images=[],unresolvedThumbnails=[];
 while(roots.length){const root=roots.shift();if(seen.has(root))continue;seen.add(root);
  for(const n of root.querySelectorAll('*')){
   if(n.shadowRoot)roots.push(n.shadowRoot);
   if(n.tagName==='IFRAME')try{if(n.contentDocument)roots.push(n.contentDocument);}catch{}
   const b=n.getBoundingClientRect();if(!n.getClientRects().length||b.width<=0||b.height<=0)continue;
   if(!n.children.length&&/^Loading(?:[ .\u2026]|$)/i.test((n.textContent||'').trim()))loading.push((n.textContent||'').trim().slice(0,120));
   if(n.tagName==='IMG'&&n.hasAttribute('data-field-thumb')&&!n.getAttribute('src')&&clippedVisible(n))unresolvedThumbnails.push('Visible field thumbnail awaiting source');
   if(n.tagName==='IMG'&&n.getAttribute('src'))images.push({loaded:n.complete&&n.naturalWidth>0,pending:!n.complete});
  }
 }
 return {refreshSpinning:!!document.querySelector('#refresh.spin'),loadingIndicators:loading,unresolvedThumbnails:unresolvedThumbnails.length,pendingImages:images.filter(x=>x.pending).length,failedImages:images.filter(x=>!x.pending&&!x.loaded).length,healthLines:document.querySelectorAll('#hub-redline28').length};
}
async function settlePage(page,timeout=30000){
 const start=Date.now();let state;
 do{state=await page.evaluate(inspectReadiness);if(!state.refreshSpinning&&!state.loadingIndicators.length&&!state.pendingImages&&!state.unresolvedThumbnails)break;await page.waitForTimeout(250);}while(Date.now()-start<timeout);
 return {...state,waitedMs:Date.now()-start};
}
module.exports={inspectReadiness,settlePage};
