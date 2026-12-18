'use strict';
(() => {
 const key='omni.sidebarCollapsed24';let collapsed=false;
 try{collapsed=localStorage.getItem(key)==='1';}catch{/* Optional device preference. */}
 const desktop=()=>matchMedia('(min-width:900px)').matches;
 function placeToasts(){
  const rect=view.getBoundingClientRect(),rail=desktop()?document.getElementById('tabs').getBoundingClientRect().right:0;
  const left=Math.max(12,rect.left+12,rail+12),right=Math.min(innerWidth-12,rect.right-12);
  for(const node of document.querySelectorAll('.toast24')){node.style.left=left+'px';node.style.width=Math.max(0,right-left)+'px';}
 }
 function apply(){
  document.documentElement.style.setProperty('--cc-sidebar-width',collapsed?'112px':'224px');
  document.documentElement.style.setProperty('--cc-sidebar-inset24',desktop()?(collapsed?'112px':'224px'):'0px');
  document.body.classList.toggle('sidebar-collapsed24',collapsed);
  const nav=document.getElementById('tabs');let toggle=document.getElementById('sidebar-toggle24');
  if(!toggle){toggle=document.createElement('button');toggle.id='sidebar-toggle24';toggle.type='button';toggle.onclick=()=>set(!collapsed);nav.prepend(toggle);}
  const icon=collapsed?'Expand':'Compact';if(toggle.textContent!==icon)toggle.textContent=icon;
  toggle.setAttribute('aria-label',collapsed?'Expand navigation':'Collapse navigation');toggle.setAttribute('aria-expanded',String(!collapsed));toggle.title=toggle.getAttribute('aria-label');
  for(const button of nav.querySelectorAll('[data-tab]')){const label=button.querySelector('[data-main-label]')?.textContent||button.dataset.tab;button.setAttribute('aria-label',label);button.title=label;}
  placeToasts();
 }
 function set(value){collapsed=!!value;try{localStorage.setItem(key,collapsed?'1':'0');}catch{/* Continue when storage is unavailable. */}apply();}
 window.CCSidebar24={set,apply,placeToasts,get collapsed(){return collapsed}};
 new MutationObserver(apply).observe(document.getElementById('tabs'),{childList:true,subtree:true});
 addEventListener('resize',apply);apply();
})();
