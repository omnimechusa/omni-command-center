/* Team routes are checked before legacy aliases, including saved/deep links. */
'use strict';
(() => {
 const team=()=>!!CCProfiles.profile&&!CCProfiles.owner();
 function allowed(tab,key){
  if(!team())return CCProfiles.allowedTab(tab,key);
  if(!CCProfiles.allowedTab(tab,key))return false;
  if(!key)return true;
  return tab!=='tools'||(DYN.tools?.()||[]).some(([id])=>id===key);
 }
 const previousHome=home18;
 home18=function(tab,key){
  if(!team())return previousHome(tab,key);
  if(!allowed(tab))return ['command','today'];
  if(key&&!allowed(tab,key))return [tab,subsOf(tab)?.[0]?.[0]||''];
  // Registered, granted routes keep their own home; aliases cannot turn a
  // valid team route into an owner page or a different department.
  if(tab==='tools'&&key==='permits')return ['permits','portals'];
  if(key&&subsOf(tab).some(([id])=>id===key))return [tab,key];
  const resolved=previousHome(tab,key);return allowed(...resolved)?resolved:['command','today'];
 };CCHomes18.resolve=home18;
 const previousGo=go;
 go=function(tab,key){const route=home18(tab,key);return previousGo(...route);};OMNI.go=go;
 function routeFrom(node){
  const d=node.dataset;
  if(d.x==='go'||d.x==='openItem24')return [d.tab,d.s];
  if(d.x==='go6')return [d.t,d.s];
  if(node.tagName==='A')try{const url=new URL(node.href,location.href);if(url.origin===location.origin&&url.searchParams.has('tab'))return [url.searchParams.get('tab'),url.searchParams.get('sub')||''];}catch{/* Non-board source link. */}
  return null;
 }
 function restrict(){
  if(!team())return;
  for(const node of view.querySelectorAll('[data-x="go"],[data-x="go6"],[data-x="openItem24"],a[href]')){const route=routeFrom(node);if(route&&!allowed(...route))node.remove();}
  for(const node of document.querySelectorAll('#tabs [data-tab]'))if(!allowed(node.dataset.tab))node.remove();
  document.getElementById('boards-admin18')?.remove();document.getElementById('seat-switch18')?.remove();
 }
 const priorRender=render;
 render=async function(){if(team()){const route=home18(cur.tab,cur.sub[cur.tab]||'');cur.tab=route[0];if(route[1])cur.sub[cur.tab]=route[1];}await priorRender();restrict();};
 window.CCTeamRoutes25={allowed,routeFrom,restrict};
})();
