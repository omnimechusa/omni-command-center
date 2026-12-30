/* Sales, Project Finder. Public permit and SEPA projects in King, Pierce and Snohomish counties, each with an email ready to read and send.
   The PC program writes finder.json. This page owns finder-state.json (sent, draft, skip, hidden). Nothing sends without a tap here and a second tap on the confirmation. */
'use strict';
(() => {
 const listPath=()=>C.paths.boards+'/proposal/finder.json',statePath=()=>C.paths.boards+'/proposal/finder-state.json',edits=new Map();
 let shown=12,shownWait=12;
 const owner=()=>CCProfiles.owner()&&CCSales31.canEdit(),pick=()=>({county:store.get('finderCounty64','All'),type:store.get('finderType64','All'),who:store.get('finderWho64','All')});
 async function load(){
  const epoch=CCProfiles.epoch,file=await spJSON(listPath(),'no-store');CCProfiles.stable(epoch);
  if(file?.schemaVersion!==1||!Array.isArray(file.projects))throw Error('The project list could not be read.');
  const state=await spJSON(statePath(),'no-store').catch(e=>{if(e.status===404)return {};throw e;});CCProfiles.stable(epoch);
  return {file,state:{emails:state.emails||{},projects:state.projects||{}}};
 }
 const done=(state,id)=>['sent','skip'].includes(state.emails[id]?.status);
 const longDay=d=>new Date(d+'T12:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
 function facts(p){
  const size=[p.units?p.units+' units':'',p.sf?Number(p.sf).toLocaleString('en-US')+' sq ft':'',p.value>=100000?'About '+(p.value>=1e6?'$'+(p.value/1e6).toFixed(1).replace(/\.0$/,'')+'M':'$'+Math.round(p.value/1000)+'K')+' on the permit':''].filter(Boolean);
  const c=p.clock,now=c.state==='Now';
  return CCUI.bubbles([{text:p.county+' County',tone:'info'},{text:p.type,tone:'plain'},...size.map(text=>({text,tone:'plain'})),{text:now?'Reach out now':'Reach out '+longDay(c.reachOut),tone:now?'good':'amber'},{text:'Our guess at buyout: '+longDay(c.from)+' to '+longDay(c.to),tone:'plain'},...(p.gc?[{text:'GC on file: '+p.gc,tone:'info'}]:[]),...(p.bought?[{text:'Mechanical is likely bought: '+p.bought,tone:'amber'}]:[]),...(p.onBoard?[{text:'Already on the Bid Board',tone:'amber'}]:[]),...(p.new?[{text:'New this week',tone:'good'}]:[]),...(p.people.some(x=>x.projects>1)?[{text:'Repeat builder',tone:'good'}]:[])],true);
 }
 const links=p=>p.events.filter(e=>/^https:\/\//.test(e.url)).slice(0,3).map(e=>'<a href="'+esc(e.url)+'" target="_blank" rel="noopener">'+esc(e.source+' '+e.ref)+'</a>').join(' · ');
 const head=p=>'<h3>'+esc(p.name)+'</h3><p>'+esc([p.addr!==p.name?p.addr:'',p.city].filter(Boolean).join(', '))+'</p>'+facts(p)+'<details><summary>What the filing says</summary><p>'+esc(p.desc)+'</p><p>'+esc(p.clock.why)+'</p><p>'+links(p)+'</p></details>';
 const button=(x,id,label,cls='')=>'<button class="btn '+cls+'" data-x="'+x+'" data-id="'+esc(id)+'">'+label+'</button>';
 function edit(e){const key=CCProfiles.cacheKey+'|'+e.id;if(!edits.has(key))edits.set(key,{to:e.to,subject:e.subject,body:e.body});return edits.get(key);}
 function emailCard(p,e,state){
  const v=edit(e),s=state.emails[e.id]||{},can=owner();
  return '<article class="card finder64" data-finder-email64="'+esc(e.id)+'">'+head(p)+CCUI.bubbles([{text:[e.person,e.company].filter(Boolean).join(', ')||e.to,tone:'plain'},{text:e.role,tone:e.role==='GC'||e.role==='Developer or owner'?'good':'plain'}])+
   ['to','subject','body'].map(f=>'<label>'+({to:'To',subject:'Subject',body:'Body'}[f])+(f==='body'?'<textarea':'<input type="'+(f==='to'?'email':'text')+'"')+' data-finder-field64="'+f+'" data-id="'+esc(e.id)+'"'+(can?'':' readonly')+(f==='body'?'>'+esc(v[f])+'</textarea>':' value="'+esc(v[f])+'">')+'</label>').join('')+
   '<div data-followup-signature31 class="followup-signature31">Signature loads from your own mailbox.</div><p role="status">'+esc(s.status==='draft'?'Draft is in Outlook, saved '+CCUI.shortDate(String(s.at||'').slice(0,10)):'')+'</p>'+
   (can?'<div class="acts">'+button('finderSend64',e.id,'Send','pri')+button('finderDraft64',e.id,'Save draft')+button('finderSkip64',e.id,'Skip')+'</div>':'')+'</article>';
 }
 function waitCard(p){
  const people=p.people.map(x=>[x.name,x.company].filter(Boolean).join(', ')+(x.role?' ('+x.role+')':'')+(x.phone?' '+x.phone:'')).filter(Boolean);
  const ask='https://claude.ai/new?q='+encodeURIComponent('Find who to email at the developer and the general contractor for this project, using public business pages only. Never guess an email. Project: '+p.name+', '+p.addr+', '+p.city+' WA. Filing: '+p.events[0].source+' '+p.events[0].ref+'. Then add what you find to finder-contacts.json in boards/proposal under project id '+p.id+' and tell me the names.');
  return '<article class="card finder64">'+head(p)+'<p>'+(people.length?'On the filing: '+esc(people.join('; ')):'Nobody named on the filing yet')+'</p>'+(owner()?'<div class="acts"><a class="btn" href="'+esc(ask)+'" target="_blank" rel="noopener">Find who to email</a>'+button('finderHide64',p.id,'Not for us')+'</div>':'')+'</article>';
 }
 const seg=(key,now,items)=>'<div class="seg" role="group">'+items.map(i=>'<button class="btn '+(i===now?'on':'')+'" data-x="finderPick64" data-key="'+key+'" data-value="'+esc(i)+'">'+esc(i)+'</button>').join('')+'</div>';
 V.sales_finder=async()=>{
  const {file,state}=await load(),f=pick(),live=file.projects.filter(p=>!state.projects[p.id]?.hidden),rows=live.filter(p=>(f.county==='All'||p.county===f.county)&&(f.type==='All'||p.type===f.type));
  const emails=rows.flatMap(p=>p.emails.map(e=>[p,e])).filter(([,e])=>!done(state,e.id)&&(f.who==='All'||(f.who==='GC'?e.role==='GC':f.who==='Developer'?e.role==='Developer or owner':e.role==='Architect or consultant')));
  const sent=file.projects.flatMap(p=>p.emails.map(e=>[p,e])).filter(([,e])=>state.emails[e.id]?.status==='sent'),bare=rows.filter(p=>!p.emails.length&&!p.covered&&!p.bought),late=rows.filter(p=>p.bought);
  const bad=file.sources.filter(s=>!s.ok),count=c=>live.filter(p=>p.county===c).length;
  BADGE.sales_finder=0;
  return '<div class="kpis">'+kpi(emails.length,'Emails ready to read')+['King','Pierce','Snohomish'].map(c=>kpi(count(c),c+' County projects')).join('')+'</div>'+
   seg('finderCounty64',f.county,['All','King','Pierce','Snohomish'])+seg('finderType64',f.type,['All','Multifamily','Commercial','Tenant improvement'])+seg('finderWho64',f.who,['All','Developer','GC','Architect'])+
   (bad.length?CCUI.bubbles([{text:bad.map(s=>s.name).join(', ')+' did not answer last time, showing the last good copy',tone:'amber'}]):'')+
   '<section data-section-name60="Emails ready"><h2>Emails ready</h2><p>Every email waits for you. Read it, change anything, then send.</p><div class="finder-grid64">'+(CCUI.salesCards68(emails.slice(0,shown),([p,e])=>emailCard(p,e,state))||'<p>No emails waiting with these choices.</p>')+'</div>'+(emails.length>shown?button('finderMore64','emails','Show more ('+(emails.length-shown)+')'):'')+'</section>'+
   '<section data-section-name60="Need a contact"><h2>Projects that still need a contact</h2><div class="finder-grid64">'+(CCUI.salesCards68(bare.slice(0,shownWait),waitCard)||'<p>None with these choices.</p>')+'</div>'+(bare.length>shownWait?button('finderMore64','wait','Show more ('+(bare.length-shownWait)+')'):'')+'</section>'+
   (late.length?'<details><summary>Likely bought already ('+late.length+')</summary><div class="finder-grid64">'+CCUI.salesCards68(late,waitCard)+'</div></details>':'')+'<details><summary>Sent from here ('+sent.length+')</summary>'+sent.map(([p,e])=>'<p>'+esc(CCUI.shortDate(String(state.emails[e.id].at||'').slice(0,10))+' · '+[e.person,e.company].filter(Boolean).join(', ')+' · '+p.name)+'</p>').join('')+'</details>'+
   '<details><summary>Where these come from</summary>'+file.sources.map(s=>'<p>'+esc(s.name+' ('+s.county+'): '+Number(s.records).toLocaleString('en-US')+' records, '+(s.ok?'read ':'last tried ')+CCUI.shortDate(String(s.at).slice(0,10)))+'</p>').join('')+'<p>Apartments: buyout is guessed at 6 to 9 months after the grading permit. Commercial and tenant work: 2 to 4 months after the building application.</p></details>';
 };
 const outer=V.sales_construction;V.sales_construction=async()=>store.get('salesPage31','followups')==='finder'?V.sales_finder():outer();
 async function save(change){if(!owner())throw Error('Only Tom sends or changes these.');await CCOwnerRequests27.update(statePath(),doc=>{doc.schemaVersion=1;doc.emails||={};doc.projects||={};change(doc);doc.updatedAt=new Date().toISOString();return doc;});}
 async function find(id){const all=await load();for(const p of all.file.projects)for(const e of p.emails)if(e.id===id)return {...all,p,e};throw Error('This email is no longer on the list. Refresh the page.');}
 X.finderPick64=async d=>{store.set(d.key,d.value);shown=shownWait=12;return render();};
 X.finderMore64=async d=>{if(d.id==='emails')shown+=24;else shownWait+=24;return render();};
 X.finderSkip64=async d=>{await save(doc=>{if(doc.emails[d.id]?.status!=='sent')doc.emails[d.id]={status:'skip',at:new Date().toISOString(),by:CCProfiles.email};});return render();};
 X.finderHide64=async d=>{await save(doc=>{doc.projects[d.id]={hidden:true,at:new Date().toISOString(),by:CCProfiles.email};});return render();};
 async function open(id,draftOnly){
  if(!owner())throw Error('Only Tom sends these.');const {e,state}=await find(id);if(state.emails[id]?.status==='sent')throw Error('This one was already sent.');
  const v={...edit(e)};return CCSalesSend31.compose64({id,...v,draftOnly,record:(status,extra)=>save(doc=>{doc.emails[id]={...doc.emails[id],...extra,status,to:v.to,at:new Date().toISOString(),by:CCProfiles.email};}),sentAlready:async()=>(await find(id)).state.emails[id]?.status==='sent'});
 }
 X.finderSend64=d=>open(d.id,false);X.finderDraft64=d=>open(d.id,true);
 document.addEventListener('input',event=>{const field=event.target.dataset?.finderField64,value=field&&edits.get(CCProfiles.cacheKey+'|'+event.target.dataset.id);if(value)value[field]=event.target.value;});
 window.CCFinder64={load,done};
})();
