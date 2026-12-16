'use strict';
window.CCAccountMenu23=function(){
 const email=account?.username||CCProfiles.email,chip=document.getElementById('account-chip23');if(!chip)return;
 chip.hidden=!email;chip.textContent=(email?.split('@')[0]||'Account')+(email?'@':'')+' ▾';chip.title=email||'Account menu';document.getElementById('account-email23').textContent=email||'';
};
document.getElementById('account-chip23').onclick=()=>{const menu=document.getElementById('account-menu23');menu.hidden=!menu.hidden;document.getElementById('account-chip23').setAttribute('aria-expanded',String(!menu.hidden));};
document.getElementById('switch-account23').onclick=window.CCSwitchAccount23;
document.getElementById('sign-out23').onclick=window.CCLogout23;
document.addEventListener('click',e=>{if(!e.target.closest('#account-chip23,#account-menu23'))document.getElementById('account-menu23').hidden=true;});
window.CCAccountMenu23();
// A main Ideas area preserves the existing parking renderer and scoped writes.
main18.splice(main18.indexOf('command')+1,0,'ideas');names18.ideas='Ideas';icons21.ideas='✧';
TABS.ideas=[['parking','Parking lot / Ideas'],['others','From others']];V.ideas_parking=V.command_parking;
TABS.command=TABS.command.filter(([key])=>key!=='parking');redirects18.command.parking=['ideas','parking'];
const profileSet23=CCProfiles.set;
CCProfiles.set=function(p,email){if(p?.role==='owner'&&p?.tabs?.command?.includes('parking'))p={...p,tabs:{...p.tabs,command:p.tabs.command.filter(k=>k!=='parking'),ideas:['parking']}};return profileSet23(p,email);};
for(const role of Object.values(CCProfiles.roles))if(role===CCProfiles.roles.owner&&role.tabs.command?.includes('parking')){role.tabs.command=role.tabs.command.filter(k=>k!=='parking');role.tabs.ideas=['parking'];}
const badgeStore23=()=> 'badges23.'+(CCProfiles.owner()?CCOwner22.boardIdentity():CCProfiles.cacheKey);
const navBefore23=paintNav;
const staleBadges23=new Set();
paintNav=function(){
 const last=store.get(badgeStore23(),{}),stale=staleBadges23;
 for(const [key,row] of Object.entries(last))if(!Number.isInteger(BADGE[key])){BADGE[key]=row.count;stale.add(key);}
 for(const key of stale)if(Number.isInteger(BADGE[key])&&BADGE[key]!==last[key]?.count)stale.delete(key);
 for(const [key,count] of Object.entries(BADGE))if(Number.isInteger(count)&&!stale.has(key))last[key]={count,at:Date.now()};
 store.set(badgeStore23(),last);navBefore23();window.CCAccountMenu23();
 for(const badge of document.querySelectorAll('#tabs .n,#sub .n')){
  const main=badge.closest('[data-tab]')?.dataset.tab,key=main?(main==='command'?'command_today':main+'_act'):cur.tab+'_'+badge.closest('[data-s]')?.dataset.s;
  if(stale.has(key)){badge.dataset.stale23='';badge.title+=' · Last good count; source refresh is overdue';badge.textContent+=' stale';}
  if(badge.textContent==='?'){badge.style.cursor='help';badge.onclick=e=>{e.preventDefault();e.stopPropagation();sheet('<h2>Count unavailable</h2><p>This feed has never returned a readable count for this board.</p><p>'+esc(profileLoadFailure22?.message||'Open Feeds for the source writer result.')+'</p><button class="btn" data-x="go" data-tab="command" data-s="feeds">Feeds</button>');};}
 }
 document.querySelector('#tabs [data-tab="ideas"] .n')?.remove();
};
const registry23=()=>data('feeds23',()=>spJSON(board('infrastructure/feeds23.json'),'no-store'),2);
TABS.command.push(['feeds','Feeds']);
const systemsBefore23=V.command_systems;
V.command_systems=async()=>'<button class="btn" data-x="go" data-tab="command" data-s="feeds">Feeds</button>'+await systemsBefore23();
V.command_feeds=async()=>{
 const registry=await registry23().catch(error=>({feeds:[],updatedAt:'Unavailable',error})),storage=await CCStorage23.measure();return '<h2>Feeds</h2><p>Browser storage usage: '+esc(storage.usage??'unavailable')+' bytes / quota: '+esc(storage.quota??'unavailable')+' bytes. Feed data stays in memory.</p><h3>Failed requests this session</h3>'+tbl(['Time','Source','Method','URL path','HTTP','Signed-in account'],requestFailures23.slice().reverse().map(r=>[esc(r.at),esc(r.source),esc(r.method),esc(r.path),esc(r.status||'network'),esc(r.account)]))+(registry.error?err(registry.error):'')+'<p>Checked '+esc(registry.updatedAt)+'</p>'+tbl(['Feed','As of','Cadence','Writer','Last result'],registry.feeds.map(f=>[esc(f.path),'<span class="'+(f.overdue?'feed-stale22':'')+'">'+esc(f.asOf||'Never readable')+(f.overdue?' · OVERDUE':'')+'</span>',esc(f.cadence),esc(f.writer),esc(f.result||'No writer receipt')]));
};
const todayBefore23=V.command_today;
V.command_today=async()=>{
 const html=await todayBefore23(),feeds=await registry23().catch(()=>null),needs=await data('jobsiteNeeds23',()=>spJSON(board('jobsite/needs.json'),'no-store'),2).catch(()=>null);
 return (feeds?'<button class="btn" data-x="go" data-tab="command" data-s="feeds">'+feeds.feeds.filter(f=>f.overdue).length+' feeds overdue</button>':'')+(needs?.count>0?'<button class="card" data-x="jobsite23">Job pages: '+Number(needs.count)+' files waiting for approval</button>':'')+html;
};
X.jobsite23=()=>{window.__jobsiteAttention23=true;go('tools','qr');};
const renderBefore23=render;
render=async function(){
 // Even recovery/consent failures retain usable navigation and Refresh.
 if(CCProfiles.profile)paintNav();await renderBefore23();
 document.getElementById('tabs').hidden=false;document.getElementById('top').hidden=false;
 if(CCOwner22.backup()&&cur.tab==='command'&&sub()==='todo'){
  const snapshot=mem['owner22.todo']?.v;if(snapshot)view.insertAdjacentHTML('afterbegin','<p class="account-source22">Tom’s To Do · snapshot as of '+esc(snapshot.asOf)+' · Power Automate every 30 minutes</p>');
 }
};
paintNav();
