/* Piece1 changes order only; every existing registered route keeps its renderer. */
'use strict';
(() => {
 const order={
  command:['today','email','work','personal','todo','admin','incidents'],
  construction:['act','week','todo','leadtime','spend','timecards','review','field','visits','checkins','reports18','kpis','metrics'],
  service:['act','dispatch','jobs','quotes','materials','leadtime','callbacks','timecards','review','spend','reports','maintenance','agreements','metrics'],
  sales:['act','due','mightbid','followups','submitted','hold'],
  marketing:['act','content','reviews','leads','site','ideas','systems']
 };
 function arrange(){
  for(const [area,keys]of Object.entries(order)){
   if(!Array.isArray(TABS[area]))continue;const rank=k=>{const i=keys.indexOf(k);return i<0?keys.length:i;};
   TABS[area].sort((a,b)=>rank(a[0])-rank(b[0]));
   if(area==='command'){const today=TABS[area].find(r=>r[0]==='today');if(today)today[1]='Needs You';}
   if(area==='construction'){const week=TABS[area].find(r=>r[0]==='week');if(week)week[1]='Dispatch';}
  }
  if(main18.includes('tools'))main18.splice(0,main18.length,...main18.filter(t=>t!=='tools'),'tools');
 }
 const tools=DYN.tools;DYN.tools=()=>tools().filter(([key])=>!['dash','dashboards','permits'].includes(key));
 const previousHome=home18;home18=function(tab,key){if(tab==='tools'&&['dash','dashboards'].includes(key))return ['command','today'];if(tab==='tools'&&key==='permits')return ['permits','portals'];return previousHome(tab,key);};CCHomes18.resolve=home18;
 const nav=paintNav;paintNav=function(){arrange();nav();const root=document.getElementById('tabs'),tool=root.querySelector('[data-tab="tools"]');if(tool&&root.lastElementChild!==tool)root.append(tool);};
 const configure=window.CCTeamConfigure24;window.CCTeamConfigure24=function(...args){const value=configure?.(...args);arrange();return value;};
 const before=render;render=async function(...args){arrange();return before(...args);};
 window.CCShell31={arrange};arrange();
})();
