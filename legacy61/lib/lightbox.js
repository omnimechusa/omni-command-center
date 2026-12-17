(function () {
  'use strict';
  const state = {items: [], index: 0, startX: 0, startY: 0, scale:1, distance:0, panX:0, panY:0, originX:0, originY:0};
  const esc = value => String(value || '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const allowed = img => img && img.isConnected && img.naturalWidth > 0 && !img.closest('#cc-lightbox,.brand,.cc-splash,[aria-hidden="true"]');
  function shell() {
    let box = document.getElementById('cc-lightbox');
    if (box) return box;
    box = document.createElement('div'); box.id = 'cc-lightbox'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.hidden = true;
    box.innerHTML = '<button class="cc-lb-close" aria-label="Close photo">×</button><button class="cc-lb-prev" aria-label="Previous photo">‹</button><img alt=""><button class="cc-lb-next" aria-label="Next photo">›</button><div class="cc-lb-count"></div>';
    document.body.append(box);
    box.addEventListener('click', e => { if (e.target === box || e.target.closest('.cc-lb-close')) close(); else if (e.target.closest('.cc-lb-prev')) move(-1); else if (e.target.closest('.cc-lb-next')) move(1); });
    box.addEventListener('touchstart', e => { if(e.touches.length===2){const [a,b]=e.touches;state.distance=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);}if (e.touches.length === 1) { state.startX = e.touches[0].clientX; state.startY = e.touches[0].clientY;state.originX=state.panX;state.originY=state.panY; } }, {passive:true});
    box.addEventListener('touchmove',e=>{if(e.touches.length===1&&state.scale>1){e.preventDefault();state.panX=state.originX+e.touches[0].clientX-state.startX;state.panY=state.originY+e.touches[0].clientY-state.startY;box.querySelector('img').style.transform='translate('+state.panX+'px,'+state.panY+'px) scale('+state.scale+')';return;}if(e.touches.length!==2)return;e.preventDefault();const [a,b]=e.touches,d=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);if(state.distance)state.scale=Math.max(1,Math.min(5,state.scale*d/state.distance));state.distance=d;box.querySelector('img').style.transform='scale('+state.scale+')';},{passive:false});
    box.addEventListener('touchend', e => { if(state.distance||state.scale>1){state.distance=0;return;}const t=e.changedTouches[0],dx=t.clientX-state.startX,dy=t.clientY-state.startY; if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy))move(dx<0?1:-1); else if(dy>100&&Math.abs(dy)>Math.abs(dx))close(); }, {passive:true});
    return box;
  }
  function paint() {
    const box=shell(),img=state.items[state.index];if(!img)return;
    const target=box.querySelector('img');state.scale=1;state.distance=0;state.panX=0;state.panY=0;target.style.transform='';target.alt=img.alt||'';box.querySelector('.cc-lb-count').textContent=(state.index+1)+' / '+state.items.length;
    if(img.load&&!img.src){
      target.removeAttribute('src');box.querySelector('.cc-lb-count').textContent+=' - Loading photo';
      if(!img.pending)img.pending=Promise.resolve().then(img.load).then(src=>{if(!state.items.includes(img)){if(src?.startsWith('blob:'))URL.revokeObjectURL(src);return;}img.src=src;if(state.items[state.index]===img)paint();}).catch(()=>{if(state.items[state.index]===img)box.querySelector('.cc-lb-count').textContent='Photo unavailable - use the arrows to continue';});
      return;
    }
    target.src=img.src||img.currentSrc;
  }
  function open(img) { const root=img.closest('#view')||document; const group=[...root.querySelectorAll('img')].filter(allowed).map(x=>({src:x.currentSrc||x.src,alt:x.alt||''})); state.items=group; state.index=[...root.querySelectorAll('img')].filter(allowed).indexOf(img); if(state.index<0)state.items=[{src:img.currentSrc||img.src,alt:img.alt||''}],state.index=0; paint(); shell().hidden=false; document.body.classList.add('cc-lb-open'); shell().querySelector('.cc-lb-close').focus(); }
  function openGroup(group, index) { close();state.items=group; state.index=Math.max(0,Math.min(index||0,group.length-1)); paint(); shell().hidden=false; document.body.classList.add('cc-lb-open'); }
  window.CCPhotoLightbox={openGroup:(items,index)=>openGroup(items.map(x=>typeof x==='string'?{src:x,alt:''}:x),index)};
  function close() { const box=document.getElementById('cc-lightbox'); if(box)box.hidden=true;for(const img of state.items)if(img.load&&img.src?.startsWith('blob:'))URL.revokeObjectURL(img.src);state.items=[];document.body.classList.remove('cc-lb-open'); }
  function move(delta) { if(!state.items.length)return; state.index=(state.index+delta+state.items.length)%state.items.length; paint(); }
  document.addEventListener('click', e => { const img=e.target.closest('#view img'); if(!allowed(img))return; e.preventDefault(); e.stopImmediatePropagation();const photo=img.closest('[data-x="fieldPhoto1204"]');if(photo&&typeof X!=='undefined'&&X.fieldPhoto1204){void X.fieldPhoto1204(photo.dataset);return;}open(img); },true);
  function wireFrame(frame){try{frame.contentDocument.addEventListener('click',e=>{const img=e.target.closest('img');if(!img||!img.src)return;e.preventDefault();const items=[...frame.contentDocument.querySelectorAll('img')].filter(x=>x.naturalWidth>0).map(x=>({src:x.currentSrc||x.src,alt:x.alt||''}));openGroup(items,items.findIndex(x=>x.src===(img.currentSrc||img.src)));});}catch(_){}}
  new MutationObserver(rows=>rows.forEach(r=>r.addedNodes.forEach(n=>{if(n.tagName==='IFRAME'){n.addEventListener('load',()=>wireFrame(n));if(n.contentDocument?.readyState==='complete')wireFrame(n);}}))).observe(document.body,{childList:true,subtree:true});
  document.addEventListener('keydown', e => { const box=document.getElementById('cc-lightbox'); if(!box||box.hidden)return; if(e.key==='Escape'||e.key==='x'||e.key==='X')close(); else if(e.key==='ArrowRight')move(1); else if(e.key==='ArrowLeft')move(-1); });
  new MutationObserver(() => { const box=document.getElementById('cc-lightbox'); if(box&&!box.hidden&&state.items[state.index]?.nodeType&&!state.items[state.index]?.isConnected)close(); }).observe(document.getElementById('view')||document.body,{childList:true,subtree:true});
})();
