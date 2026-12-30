(function(root){
 'use strict';
 const base='Open Construction Projects/Claude outputs/',roles={
 owner:{tabs:{command:['today','email','work','personal','parking','todo','incidents','admin','systems'],construction:['act','week','todo','kpis','field','visits','checkins','leadtime','reports18','spend'],service:['act','dispatch','jobs','agreements','materials','quotes','callbacks','reports','spend'],permits:['permits','insp','review','portals'],sales:['act','due','mightbid','followups','submitted','hold'],finance:['act','cash','ar','pl','score','paymix','log'],marketing:['act','content','site','reviews','ideas','systems','leads'],tools:['*'],hr:['uniforms','tools'],bonus:['review']},finance:true},
 service:{tabs:{command:['today','email','work','parking','todo'],service:['act','dispatch','jobs','agreements','materials','quotes','callbacks','reports','spend'],tools:['*']},finance:false},
 construction:{tabs:{command:['today','email','work','parking','todo'],construction:['act','week','todo','kpis','field','visits','checkins','leadtime','reports18','spend'],permits:['permits','insp','review','portals'],tools:['*']},finance:false},
 sales:{tabs:{command:['today','email','work','parking','todo'],sales:['act','due','mightbid','followups','submitted','hold'],permits:['permits','insp','review','portals'],tools:['*'],construction:['week','kpis']},finance:false},custom:{tabs:{command:['today','email','work','todo']},finance:false}};
 for(const role of ['service','construction','sales'])if(root.CCTeams21?.rolePreset)roles[role]=root.CCTeams21.rolePreset(role);
 let profile=null,email='',route=null,epoch=0,cacheKey='anonymous';const ids=new Map(),uniformSites=new Set();
 function set(p,identity){p=p||root.CCTeams21?.ownerProfile(identity);if(p?.email==='engineering@omnimechusa.com'&&p.role!=='owner'&&p.boardOf===p.email&&roles[p.role])p={...p,...roles[p.role],dataScope:{departments:p.role==='service'?['Service','Maintenance']:p.role==='construction'?['Construction']:[]}};email=String(identity||p?.email||'').toLowerCase();if(p&&p.email?.toLowerCase()!==email)throw Error('Profile identity mismatch');const person=Object.keys(root.CCTeams21?.people||{}).find(id=>root.CCTeams21.people[id].email===email);if(p&&person){const locked=root.CCTeams21.profile(person,email);p={...p,...locked,todoList:typeof p.todoList==='string'?p.todoList:locked.todoList};}profile=p;epoch++;const policy=JSON.stringify([p?.role,p?.finance,p?.tabs,p?.dataScope,p?.boardOf,p?.mailbox,p?.todoList]);let hash=5381;for(const c of policy)hash=(hash*33)^c.charCodeAt(0);cacheKey=email+'-'+(hash>>>0).toString(36);ids.clear();uniformSites.clear();root.CCProfileChanged?.();}
 // R61: a saved profile is convenience, never a grant. Named identities use the
 // current compiled policy; unlisted identities get at most the custom role.
 function savedProfile(p,identity){
  if(!p||Array.isArray(p)||typeof p!=='object'||p.email?.toLowerCase()!==identity.toLowerCase())return null;
  const configured=root.CCTeams21?.forIdentity(identity);
  if(configured)return {...p,...configured,todoList:typeof p.todoList==='string'?p.todoList:configured.todoList};
  const ceiling=roles.custom;
  return {...p,role:'custom',finance:false,mailbox:'self',boardOf:identity,dataRoot:undefined,tabs:Object.fromEntries(Object.entries(ceiling.tabs).map(([tab,keys])=>[tab,keys.filter(key=>p.tabs?.[tab]?.includes(key))]))};
 }
 function stable(at,value){if(at!==epoch)throw Error('Account or profile changed; the previous read was discarded.');return value;}
 function owner(){return profile?.role==='owner'&&profile.finance===true&&['tcm@omnimechusa.com','engineering@omnimechusa.com'].includes(email);}
 function allowedTab(tab,sub){if(tab==='service'&&sub==='checkins')return false;if(sub==='forms'&&['construction','service'].includes(tab))return allowedTab(tab,tab==='construction'?'field':'reports');if(owner())return true;if(tab==='bonus')return false;if(tab==='finance'&&sub&&!['score','paymix'].includes(sub))return false;const serviceDaily=tab==='service'&&sub==='todo'&&profile?.tabs?.service?.includes('dispatch');return !!profile?.tabs?.[tab]&&(tab==='tools'||!sub||profile.tabs[tab].includes(sub)||serviceDaily)&&(sub!=='spend'||owner());}
 function deny(){throw Error('This board profile does not permit this data.');}
 function clean(value){let p=decodeURIComponent(String(value).split(/[?#]/)[0]);if(/%[0-9a-f]{2}/i.test(p))p=decodeURIComponent(p);let s=decodeURIComponent(String(value));if(/%[0-9a-f]{2}/i.test(s))s=decodeURIComponent(s);if(/(?:^|\/)\.\.(?:\/|$)|\\/.test(p))deny();return s.replace(/^https:\/\/graph\.microsoft\.com\/(?:v1\.0|beta)(?=\/|$)/i,'');}
 function assertRead(value,opt={}){
  let s=clean(value),method=(opt.method||'GET').toUpperCase();
  if(/(?:quickbooks|buildops\.com|\/qbo\/)/i.test(s)&&method!=='GET')deny();
  if(/\/(?:sendMail|send|reply|replyAll|forward)(?:[/?]|$)/i.test(s)&&method!=='GET'){
   if(root.CCUserSend26?.authorize(s,{...opt,method}))return;
   if(root.CCSalesSend31?.authorize(s,{...opt,method}))return;
   throw Error('Drafts only. Sending is disabled.');
  }
  if(!profile){
   if(method==='GET'&&(/^\/me(?:\?|$)/.test(s)||s.includes(base+'boards/people/'+email+'.json')))return;
   deny();
  }
  if(owner())return;
  // v59 tested the last visible route before checking own Microsoft data.
  // An obsolete saved/async route must never revoke the signed-in person's mailbox.
  const ownUser=s.match(/^\/users\/([^/?]+)(\/.*)$/i);
  const personal=ownUser&&ownUser[1].toLowerCase()===email?'/me'+ownUser[2]:s;
  if(/^\/me(?:\?|$)/i.test(personal)||/^\/me\/(?:messages|mailFolders|drafts|todo|calendar(?:View|s)?|events|photo|outlook\/masterCategories)(?:[/?]|$)/i.test(personal))return;
  // Graph may serialize a continuation with OData key syntax.
  const ownMailPage = /^\/me\/mailFolders\('(?:[\w=+\/-]|%[0-9a-f]{2})+'\)\/messages(?:\?|$)/i;
  const ownMessagePage = /^\/me\/messages\('(?:[\w=+\/-]|%[0-9a-f]{2})+'\)\/attachments(?:\?|$)/i;
  if (method === 'GET' && (ownMailPage.test(personal) || ownMessagePage.test(personal))) return;
  // R27: only the signed-in person's own app settings, never another drive/user.
  const ownApp='/me/drive/root:/Apps/Omni Command Center/'+email;
  const ownDriveItem=s.match(/^\/me\/drive\/items\/([^/?]+)\/invite$/);
  if(ownDriveItem){
   let grant=opt.body;try{if(typeof grant==='string')grant=JSON.parse(grant);}catch{deny();}
   const known=ids.get(ownDriveItem[1]);
   if(method==='POST'&&known==='Apps/Omni Command Center/'+email+'/Requests'&&grant?.sendInvitation===false&&grant.requireSignIn===true&&grant.roles?.length===1&&grant.roles[0]==='read'&&grant.recipients?.length===1&&grant.recipients[0].email==='tcm@omnimechusa.com'&&Object.keys(grant).every(k=>['sendInvitation','requireSignIn','roles','recipients'].includes(k)))return;
   deny();
  }
  if(s.startsWith(ownApp+'/')||s===ownApp+':'||s===ownApp+':/children')return;
  if(method==='GET'&&['/me/drive/root:/Apps:','/me/drive/root:/Apps/Omni Command Center:'].includes(s.split('?')[0]))return;
  if(method==='POST'){
   let folderBody=opt.body;try{if(typeof folderBody==='string')folderBody=JSON.parse(folderBody);}catch{folderBody=null;}
   const parents={'/me/drive/root/children':'Apps','/me/drive/root:/Apps:/children':'Omni Command Center','/me/drive/root:/Apps/Omni Command Center:/children':email};
   if(parents[s]&&folderBody?.name===parents[s]&&folderBody.folder&&Object.keys(folderBody.folder).length===0&&folderBody['@microsoft.graph.conflictBehavior']==='fail')return;
  }
  if(route&&!allowedTab(route.tab,route.sub))deny();
  if(method==='GET'&&allowedTab('hr','uniforms')){if(s.split('?')[0]==='/sites/omnimechusa.sharepoint.com:/sites/OmniMech')return;const u=s.match(/^\/sites\/([^/]+)\/lists\/(Uniform Order Lines(?: Archive)?)\/items(?:[/?]|$)/);if(u&&uniformSites.has(u[1]))return;}
  if(/\/users\//i.test(s))deny();
  const item=s.match(/\/drives\/[^/]+\/items\/([^/?]+)/);if(item){const known=ids.get(item[1]);if(!known)deny();s=known;}
  s=s.replace(/^file:\/\/\/[^/]+\//,'').replace(/^.*\/root:\//,'').split(/[?]/)[0].replace(/:\/(?:content|children).*$/,'').replace(/:$/,'');
  if(s.startsWith('/me/')){if(/^\/me\/(?:messages|mailFolders|drafts|todo|calendar(?:View|s)?|events|photo|outlook\/masterCategories)(?:[/?]|$)/i.test(s))return;deny();} // Own mail/tasks/calendar only; /me/drive must not bypass file policy.
  if(/^\/me(?:\?|$)/.test(s))return;
  // TEAM READ GUARD — Tom 2026-12-10: shared files are read-only for every teammate.
  const ownRoot=base+'boards/'+(profile.dataRoot||'people/'+email)+'/';
  if(profile.dataRoot&&!['lucas','josh','jack','tim'].includes(profile.dataRoot))deny();
  let body=opt.body;try{if(typeof body==='string')body=JSON.parse(body);}catch{body=null;}
  if(allowedTab('service','todo')&&s===base+'boards/maint/skips.json'){
   if(method==='GET')return;
   const event=r=>r&&typeof r.active==='boolean'&&typeof r.by==='string'&&typeof r.reason==='string'&&r.reason.length<=200&&(!r.active||r.reason.trim())&&Number.isFinite(Date.parse(r.when));
   if(method==='PUT'&&body?.docs&&Object.keys(body).every(k=>['docs','updatedAt'].includes(k))&&Object.values(body.docs).every(r=>event(r)&&Array.isArray(r.events)&&r.events.every(event))&&Object.values(body.docs).some(r=>r.by===email&&r.events.at(-1)?.by===email))return;
   deny();
  }
  const requestRoot=ownRoot+'exception-requests/',requestFile=s.startsWith(requestRoot)?s.slice(requestRoot.length):'';
  if(method==='GET'&&s===requestRoot.slice(0,-1))return;
  if(/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\.json$/.test(requestFile)){
   if(method==='GET')return;
   const keys=['id','job','employee','phase','review_area','requested_by','requested_at','note','status'];
   if(method==='PUT'&&body&&Object.keys(body).every(k=>keys.includes(k))&&body.id===requestFile.slice(0,-5)&&body.requested_by===email&&body.status==='pending'&&['Construction','Service'].includes(body.review_area)&&allowedTab(body.review_area.toLowerCase())&&typeof body.job==='string'&&body.job.length>0&&body.job.length<=120&&typeof body.note==='string'&&body.note.length<=4000&&Number.isFinite(Date.parse(body.requested_at)))return;
   deny();
  }
  if(/\/(?:bonus|team[-_]?score)(?:[/.\-]|$)|exception[-_](?:requests|decisions)|jobboard\/(?:exclusions|excluded|review|scores|points)(?:[/.]|$)|eligibility/i.test(s))deny();
  const rootPath=ownRoot.replace(/\/$/,''),parent=rootPath.slice(0,rootPath.lastIndexOf('/')),leaf=rootPath.slice(rootPath.lastIndexOf('/')+1);
  if(method==='POST'&&/\/children(?:\?|$)/.test(clean(value))&&s===parent&&body?.name===leaf&&body.folder&&body['@microsoft.graph.conflictBehavior']==='fail')return;
  if(method==='POST'&&/\/children(?:\?|$)/.test(clean(value))&&s===rootPath&&body&&Object.keys(body).every(k=>['name','folder','@microsoft.graph.conflictBehavior'].includes(k))&&/^[\w@.-]{1,100}$/.test(body.name||'')&&!['.','..'].includes(body.name)&&body.folder&&typeof body.folder==='object'&&!Array.isArray(body.folder)&&Object.keys(body.folder).length===0&&body['@microsoft.graph.conflictBehavior']==='fail')return;
  const ops=s.match(/^Open Construction Projects\/Claude outputs\/boards\/(construction|service)\/todo-state\.json$/);
  if(ops&&allowedTab(ops[1])){if(method==='GET')return;deny();} // Team tokens never write shared files (R26 add-on 3).
  if(method==='GET'&&s===base+'boards/marketing/bid-sources.json'&&(allowedTab('sales')||allowedTab('marketing')))return; // Source choices for bid and quote cards (R69).
  if(method==='GET'&&['construction','service'].some(area=>allowedTab(area)&&s===base+'boards/'+area))return;
  if (s===base+'boards/operations/closeout-not-needed-tom34.json' ||
      s===base+'boards/operations/closeout-not-needed-lucas34.json') {
   if (!allowedTab('construction','closeout')&&!allowedTab('service','closing')) deny();
   if (method==='GET') return;
   if (method==='PUT' && s.endsWith('-lucas34.json') && profile.dataRoot==='lucas' &&
       /^\/drives\/[^/]+\/root:\//.test(clean(value)) &&
       /:\/content(?:\?|$)/.test(clean(value)) &&
       body?.docs && typeof body.docs==='object' && !Array.isArray(body.docs) &&
       Object.keys(body).every(key=>key==='docs') &&
       Object.entries(body.docs).every(([id,row])=>/^item:[\w-]{1,64}:[\w-]{1,64}$/.test(id) &&
         row?.by===email && Number.isFinite(Date.parse(row.at)) &&
         Object.keys(row).every(key=>['by','at'].includes(key)))) return;
   deny();
  }
  // Company folders are never created by a team token.
  if(method!=='GET'&&!s.startsWith(ownRoot))deny();
  if(s.startsWith(ownRoot)||method==='GET'&&s===rootPath)return;
  if(method==='GET'&&s===base+'boards/infrastructure/feed-schedules.json')return;
  if(s===base+'boards/operations/po-descriptions31.json'&&method==='GET')return;
  if(s===base+'boards/operations/job-money31c.json'&&method==='GET')return;
  if(s===base+'boards/timecards/approvals31.json'&&method==='GET'&&(allowedTab('construction','timecards')||allowedTab('service','timecards')))return;
  if(s===base+'boards/operations/closeout31.json'&&method==='GET'&&(allowedTab('construction')||allowedTab('service')))return;
  if(s.startsWith(base+'boards/operations/results31/')){
   if(method==='GET'&&s===base+'boards/operations/results31/'+profile.dataRoot+'.json')return;
   deny();
  }

  // Add-on C, 2026-12-10: narrow operating projections; never raw Finance P&L.
  if(method==='GET'&&(allowedTab('construction')||allowedTab('service'))&&['dispatch/week.json','timecards/people.json'].some(p=>s===base+'boards/'+p))return;
  if(method==='GET'&&s===base+'boards/metrics/team-departments.json'&&(allowedTab('construction')||allowedTab('service'))&&(['lucas','josh'].includes(profile.dataRoot)||profile.finance==='scorecard-payment-mix'&&allowedTab('finance','score')&&allowedTab('finance','paymix')))return;
  if(/quickbooks/i.test(s))deny();
  if(s.startsWith('Accounting/')&&!s.startsWith('Accounting/Tom/JobBoard/'))deny();
  if(s.includes('/assistant/')||s.includes('/boards/spend/'))deny();
  if(s.includes('/boards/people/')){
   if(s===base+'boards/people/'+email+'.json'){if(method==='GET')return;deny();}
   if(s.startsWith(base+'boards/people/'+email+'/'))return;
   deny();
  }
  if(method==='GET'&&(s.startsWith(base+'boards/cc/tools/')||s===base+'boards/cc/code/addons/tools.txt'||s.startsWith('shared21/')||s.startsWith(base+'shared21/')))return;
  if(s.includes('/boards/cc/'))deny();
  if(s.includes('/boards/finance/')){
   if(profile.finance==='scorecard'&&allowedTab('finance','score')&&['summary.csv','openwork.csv','projects.csv','nonbilled.csv','jobs.csv','days.json'].some(f=>s===base+'boards/finance/scorecard/'+f))return;
   // Explicit override of the earlier Scorecard-only rule. Never widen this to all finance.
   if(profile.finance==='scorecard-payment-mix'&&allowedTab('finance')){
    if(allowedTab('finance','score')&&['summary.csv','openwork.csv','projects.csv','nonbilled.csv','jobs.csv','days.json'].some(f=>s===base+'boards/finance/scorecard/'+f))return;
    if(allowedTab('finance','paymix')&&[base+'boards/finance/paymix.json',base+'boards/finance/paymix-pc.json',base+'boards/finance/paymix-days.json'].includes(s))return;
   }
   deny();
  }
  const toolBoards=['pipe','plumb','duct','elec','electrical','hpwh','credits','rebates','loadcalc','heatwise','codes','qr'];
  if(method==='GET'&&allowedTab('tools')&&toolBoards.some(p=>s.startsWith(base+'boards/'+p+'/')))return;
  const folders={service:['service','maint','leadtime','reports','jobboard','fieldreports','field','operations'],construction:['construction','jobboard','fieldreports','reports','leadtime','field','operations'],sales:['proposal','followups'],marketing:['content','marketing'],hr:['uniform'],permits:['permits']};
  if(method==='GET'&&(allowedTab('construction')||allowedTab('service'))&&s.startsWith('Marketing/Social Media/BuildOps Photos/'))return;
  if(s.startsWith('Accounting/Tom/JobBoard/')&&/\.(?:pdf|csv|xlsx?)$/i.test(s))deny();
  if(s.startsWith('Accounting/Tom/JobBoard/')&&(allowedTab('construction')||allowedTab('service')))return;
  if(s.startsWith(base+'permits/')&&allowedTab('permits'))return;
  if(s.startsWith(base+'wrapup/'))deny(); // Team readers use the PC's bonus-free operating projection.
  for(const [tab,paths] of Object.entries(folders))if(allowedTab(tab)&&paths.some(p=>s.startsWith(base+'boards/'+p+'/')))return;
  deny();
 }
 function learn(path,value){if(clean(path).split('?')[0]==='/sites/omnimechusa.sharepoint.com:/sites/OmniMech'&&value?.id)uniformSites.add(value.id);const p=clean(path).replace(/^.*\/root:\//,'').replace(/:\/children.*$/,'').split('?')[0].replace(/:$/,'');if(value?.id)ids.set(value.id,p);for(const row of value?.value||[])if(row.id&&row.name)ids.set(row.id,p+'/'+row.name);}
 function scoped(path){return !owner()&&profile&&path.startsWith('cc/')&&!path.startsWith('cc/tools/')&&path!=='cc/code/addons/tools.txt'?(profile.dataRoot||'people/'+email)+'/'+path.slice(3):path;}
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
  if(!allowedTab('bonus')){delete data.service;const strip=value=>{if(!value||typeof value!=='object')return;for(const key of Object.keys(value)){if(/bonus|pool|score|points|eligib|exception|payout|review|^pdf$|^refresh$/i.test(key))delete value[key];else strip(value[key]);}};strip(data);data.__teamBoard24=true;}
  return (assigned?'window.__BOARD__ = ':'')+JSON.stringify(data)+(assigned?';':'');
 }
 root.CCProfiles={roles,set,savedProfile,owner,allowedTab,assertRead,learn,scoped,filter,projectText,stable,get epoch(){return epoch},get cacheKey(){return cacheKey},get profile(){return profile},get email(){return email},setRoute(tab,sub){route={tab,sub}},resetRoute(){route=null}};
})(globalThis);
