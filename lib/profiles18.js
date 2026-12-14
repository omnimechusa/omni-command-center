(function(root){
 'use strict';
 const base='Open Construction Projects/Claude outputs/',roles={
 owner:{tabs:{command:['today','email','work','personal','parking','todo','incidents','admin','systems'],construction:['act','week','todo','kpis','field','visits','checkins','leadtime','reports18','spend'],service:['act','dispatch','jobs','agreements','materials','quotes','callbacks','reports','spend'],permits:['permits','insp','review','portals'],sales:['act','due','mightbid','followups','submitted','hold'],finance:['act','cash','ar','pl','score','paymix','log'],marketing:['act','content','site','reviews','ideas','systems','leads'],tools:['*'],hr:['uniforms','tools'],bonus:['review']},finance:true},
 service:{tabs:{command:['today','email','work','parking','todo'],service:['act','dispatch','jobs','agreements','materials','quotes','callbacks','reports','spend'],tools:['*']},finance:false},
 construction:{tabs:{command:['today','email','work','parking','todo'],construction:['act','week','todo','kpis','field','visits','checkins','leadtime','reports18','spend'],permits:['permits','insp','review','portals'],tools:['*']},finance:false},
 sales:{tabs:{command:['today','email','work','parking','todo'],sales:['act','due','mightbid','followups','submitted','hold'],permits:['permits','insp','review','portals'],tools:['*'],construction:['week','kpis']},finance:false},custom:{tabs:{command:['today','email','work','todo']},finance:false}};
 let profile=null,email='',route=null,epoch=0,cacheKey='anonymous';const ids=new Map();
 function set(p,identity){p=p||root.CCTeams21?.ownerProfile(identity);if(p?.email==='engineering@omnimechusa.com'&&p.role!=='owner'&&p.boardOf===p.email&&roles[p.role])p={...p,...roles[p.role],dataScope:{departments:p.role==='service'?['Service','Maintenance']:p.role==='construction'?['Construction']:[]}};email=String(identity||p?.email||'').toLowerCase();if(p&&p.email?.toLowerCase()!==email)throw Error('Profile identity mismatch');profile=p;epoch++;const policy=JSON.stringify([p?.role,p?.finance,p?.tabs,p?.dataScope,p?.boardOf,p?.mailbox,p?.todoList]);let hash=5381;for(const c of policy)hash=(hash*33)^c.charCodeAt(0);cacheKey=email+'-'+(hash>>>0).toString(36);ids.clear();root.CCProfileChanged?.();}
 function stable(at,value){if(at!==epoch)throw Error('Account or profile changed; the previous read was discarded.');return value;}
 function owner(){return profile?.role==='owner'&&profile.finance===true;}
 function allowedTab(tab,sub){if(owner())return true;if(tab==='finance'&&!owner()&&sub&&!['score','paymix'].includes(sub))return false;return !!profile?.tabs?.[tab]&&(tab==='tools'?!['proposal','catalog','quotes'].includes(sub):(!sub||profile.tabs[tab].includes(sub)))&&(sub!=='spend'||owner());}
 function deny(){throw Error('This board profile does not permit this data.');}
 function clean(value){let s=decodeURIComponent(String(value));if(/%[0-9a-f]{2}/i.test(s))s=decodeURIComponent(s);if(/(?:^|\/)\.\.(?:\/|$)|\\/.test(s))deny();return s;}
 function assertRead(value,opt={}){
  let s=clean(value),method=(opt.method||'GET').toUpperCase();
  if(/(?:quickbooks|buildops\.com|\/qbo\/)/i.test(s)&&method!=='GET')deny();
  if(/\/(?:sendMail|send|reply|replyAll|forward)(?:[/?]|$)/i.test(s)&&method!=='GET')throw Error('Drafts only. Sending is disabled.');
  if(!profile){
   if(method==='GET'&&(/^\/me(?:\?|$)/.test(s)||s.includes(base+'boards/people/'+email+'.json')))return;
   deny();
  }
  if(owner())return;
  if(route&&!allowedTab(route.tab,route.sub))deny();
  if(/\/users\//i.test(s))deny();
  const item=s.match(/\/items\/([^/?]+)/);if(item){const known=ids.get(item[1]);if(!known)deny();s=known;}
  s=s.replace(/^file:\/\/\/[^/]+\//,'').replace(/^.*\/root:\//,'').split(/[?]/)[0].replace(/:\/(?:content|children).*$/,'').replace(/:$/,'');
  if(s.startsWith('/me/')){if(/^\/me\/(?:messages|mailFolders|todo|calendar(?:View|s)?|events|photo|outlook\/masterCategories)(?:[/?]|$)/i.test(s))return;deny();} // Own mail/tasks/calendar only; /me/drive must not bypass file policy.
  if(/^\/me(?:\?|$)/.test(s))return;
  // TEAM READ GUARD — Tom 2026-12-10: shared files are read-only for every teammate.
  const ownRoot=base+'boards/'+(profile.dataRoot||'people/'+email)+'/';
  if(profile.dataRoot&&!['lucas','josh','jack','tim'].includes(profile.dataRoot))deny();
  if(method!=='GET'&&!s.startsWith(ownRoot))deny();
  if(s.startsWith(ownRoot))return;
  if(method==='GET'&&s===base+'boards/infrastructure/feed-schedules.json')return;
  // Add-on C, 2026-12-10: narrow operating projections; never raw Finance P&L.
  if(method==='GET'&&(allowedTab('construction')||allowedTab('service'))&&['dispatch/week.json','timecards/people.json'].some(p=>s===base+'boards/'+p))return;
  if(method==='GET'&&s===base+'boards/metrics/team-departments.json'&&(allowedTab('construction')||allowedTab('service'))&&profile.finance==='scorecard-payment-mix'&&allowedTab('finance','score')&&allowedTab('finance','paymix'))return;
  if(/quickbooks/i.test(s))deny();
  if(s.startsWith('Accounting/')&&!s.startsWith('Accounting/Tom/JobBoard/'))deny();
  if(s.includes('/assistant/')||s.includes('/boards/spend/'))deny();
  if(s.includes('/boards/people/')){
   if(s===base+'boards/people/'+email+'.json'){if(method==='GET')return;deny();}
   if(s.startsWith(base+'boards/people/'+email+'/'))return;
   deny();
  }
  if(s.includes('/boards/cc/')&&!/\/boards\/cc\/(?:tools|apptools)\//.test(s))deny();
  if(s.includes('/boards/finance/')){
   if(profile.finance==='scorecard'&&allowedTab('finance','score')&&['summary.csv','openwork.csv','projects.csv','nonbilled.csv','jobs.csv'].some(f=>s===base+'boards/finance/scorecard/'+f))return;
   // Explicit override of the earlier Scorecard-only rule. Never widen this to all finance.
   if(profile.finance==='scorecard-payment-mix'&&allowedTab('finance')){
    if(allowedTab('finance','score')&&['summary.csv','openwork.csv','projects.csv','nonbilled.csv','jobs.csv'].some(f=>s===base+'boards/finance/scorecard/'+f))return;
    if(allowedTab('finance','paymix')&&[base+'boards/finance/paymix.json',base+'boards/finance/paymix-pc.json'].includes(s))return;
   }
   deny();
  }
  const folders={service:['service','maint','leadtime','reports','jobboard','fieldreports'],construction:['jobboard','fieldreports','reports','leadtime'],sales:['proposal','followups'],marketing:['content','marketing'],tools:['*'],hr:['uniform'],permits:['permits']};
  if(s.startsWith('Accounting/Tom/JobBoard/')&&(allowedTab('construction')||allowedTab('service')))return;
  if(s.startsWith(base+'permits/')&&allowedTab('permits'))return;
  if(s.startsWith(base+'wrapup/')&&allowedTab('construction'))return;
  for(const [tab,paths] of Object.entries(folders))if(allowedTab(tab)&&paths.some(p=>s.startsWith(base+'boards/'+p+'/')))return;
  deny();
 }
 function learn(path,value){const p=clean(path).replace(/^.*\/root:\//,'').replace(/:\/children.*$/,'').split('?')[0].replace(/:$/,'');if(value?.id)ids.set(value.id,p);for(const row of value?.value||[])if(row.id&&row.name)ids.set(row.id,p+'/'+row.name);}
 function scoped(path){return !owner()&&profile&&path.startsWith('cc/')?(profile.dataRoot||'people/'+email)+'/'+path.slice(3):path;}
 function filter(rows){if(owner())return rows;const scope=profile?.dataScope||{};return rows.filter(x=>{const department=String(x.department||x.dept||'').toLowerCase();return (!scope.departments?.length||scope.departments.some(d=>{d=d.toLowerCase();return department===d||['service','maintenance','construction'].includes(d)&&department.split(/[^a-z]+/).includes(d);} ))&&(!scope.estimator||String(x.estimator?.name||x.estimator||'').toLowerCase()===scope.estimator.toLowerCase());});}
 function projectText(path,text){
  if(owner()||typeof text!=='string')return text;
  let p=clean(path);if(ids.has(p))p=ids.get(p);
  if(!p.includes('Accounting/Tom/JobBoard/')||!/board-data\.(?:txt|js)/.test(p))return text;
  const assigned=/^\s*window\.__BOARD__\s*=/.test(text);
  let data;try{data=JSON.parse(text.replace(/^\s*window\.__BOARD__\s*=\s*/,'').replace(/;\s*$/,''));}catch(_){deny();}
  data.jobs=filter(data.jobs||[]);
  if(!allowedTab('service'))delete data.service;
  else if(data.service?.rows)data.service.rows=filter(data.service.rows.map(x=>({...x,department:x.department||x.dept||'Service'})));
  if(!allowedTab('bonus')){delete data.review;delete data.pool;}
  return (assigned?'window.__BOARD__ = ':'')+JSON.stringify(data)+(assigned?';':'');
 }
 root.CCProfiles={roles,set,owner,allowedTab,assertRead,learn,scoped,filter,projectText,stable,get epoch(){return epoch},get cacheKey(){return cacheKey},get profile(){return profile},get email(){return email},setRoute(tab,sub){route={tab,sub}},resetRoute(){route=null}};
})(globalThis);
