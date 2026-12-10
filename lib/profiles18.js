(function(root){
 'use strict';
 const base='Open Construction Projects/Claude outputs/',roles={
 owner:{tabs:{command:['today','email','work','personal','parking','todo','incidents','admin','systems'],construction:['act','week','actions','kpis','field','visits','checkins','leadtime','reports18','spend'],service:['act','dispatch','jobs','agreements','materials','quotes','callbacks','reports','spend'],permits:['permits','insp','review','portals'],sales:['act','due','mightbid','followups','submitted','hold'],finance:['act','cash','ar','pl','score','paymix','log'],marketing:['act','content','site','reviews','ideas','systems','leads'],tools:['hpwh','pipe','plumb','duct','elec','credits','heatwise','codes','rebates','catalog','quotes','qr','proposal'],hr:['uniforms','tools'],bonus:['review']},finance:true},
 service:{tabs:{command:['today','email','work','parking','todo'],service:['act','dispatch','jobs','agreements','materials','quotes','callbacks','reports','spend'],tools:['hpwh','pipe','plumb','duct','elec','credits','qr']},finance:false},
 construction:{tabs:{command:['today','email','work','parking','todo'],construction:['act','week','actions','kpis','field','visits','checkins','leadtime','reports18','spend'],permits:['permits','insp','review','portals'],tools:['hpwh','pipe','plumb','duct','elec','credits','qr']},finance:false},
 sales:{tabs:{command:['today','email','work','parking','todo'],sales:['act','due','mightbid','followups','submitted','hold'],permits:['permits','insp','review','portals'],tools:['hpwh','pipe','plumb','duct','elec','credits','qr','proposal'],construction:['week','kpis']},finance:false},custom:{tabs:{command:['today','email','work','todo']},finance:false}};
 let profile=null,email='',route=null,epoch=0,cacheKey='anonymous';const ids=new Map();
 function set(p,identity){email=String(identity||p?.email||'').toLowerCase();if(p&&p.email?.toLowerCase()!==email)throw Error('Profile identity mismatch');profile=p;epoch++;const policy=JSON.stringify([p?.role,p?.finance,p?.tabs,p?.dataScope]);let hash=5381;for(const c of policy)hash=(hash*33)^c.charCodeAt(0);cacheKey=email+'-'+(hash>>>0).toString(36);ids.clear();root.CCProfileChanged?.();}
 function stable(at,value){if(at!==epoch)throw Error('Account or profile changed; the previous read was discarded.');return value;}
 function owner(){return profile?.role==='owner'&&profile.finance===true;}
 function allowedTab(tab,sub){return !!profile?.tabs?.[tab]&&(!sub||profile.tabs[tab].includes(sub))&&(sub!=='spend'||owner());}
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
  if(s.startsWith('/me/'))return; // delegated self only; no user mailbox IDs
  if(/^\/me(?:\?|$)/.test(s))return;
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
   if(profile.finance===true&&allowedTab('finance'))return;
   if(profile.finance==='scorecard'&&allowedTab('finance','score')&&s.startsWith(base+'boards/finance/scorecard/'))return;
   deny();
  }
  const folders={service:['service','maint','leadtime','reports','jobboard','fieldreports'],construction:['jobboard','fieldreports','reports','leadtime'],sales:['proposal','followups'],marketing:['content','marketing'],tools:['cc/tools','cc/apptools','pipe','duct','elec','plumb','credits','hpwh','qr','proposal'],permits:['permits']};
  if(s.startsWith('Accounting/Tom/JobBoard/')&&(allowedTab('construction')||allowedTab('service')))return;
  if(s.startsWith(base+'permits/')&&allowedTab('permits'))return;
  if(s.startsWith(base+'wrapup/')&&allowedTab('construction'))return;
  for(const [tab,paths] of Object.entries(folders))if(allowedTab(tab)&&paths.some(p=>s.startsWith(base+'boards/'+p+'/')))return;
  deny();
 }
 function learn(path,value){const p=clean(path).replace(/^.*\/root:\//,'').replace(/:\/children.*$/,'').split('?')[0].replace(/:$/,'');if(value?.id)ids.set(value.id,p);for(const row of value?.value||[])if(row.id&&row.name)ids.set(row.id,p+'/'+row.name);}
 function scoped(path){return !owner()&&profile&&path.startsWith('cc/')?'people/'+email+'/'+path.slice(3):path;}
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
