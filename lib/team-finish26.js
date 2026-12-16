/* R26 add-on 3: personal Graph is live; company sources stay shared/read-only. */
'use strict';
(() => {
 const team=()=>!!CCProfiles.profile&&!CCProfiles.owner();
 const incidents26=L.incidents;
 L.incidents=async()=>{
  const existing=await incidents26();if(!CCProfiles.owner())return existing;
  try{const bugs=await data('bugReports26',()=>spJSON(board('cc/bug-reports26.json'),'no-store'),5);return [...existing,...Object.values(bugs.docs||{})];}
  catch(error){return [...existing,{id:'ccbug-source26',status:'needs-tom',subject:'Command Center bug-report intake could not be read',summary:'The team bug-report list could not be refreshed.',impact:'New CC bug emails may be waiting in Outlook.',tried:'The other incident sources remain available.',cause:error.message,proposedFix:'Check the existing Parking Ingest writer and its SharePoint output.',link:'https://outlook.office.com/mail/'}];}
 };
 const clearPersonal=()=>{for(const key of Object.keys(mem))if(['inbox','inboxFull','lists','cal','filingHistory24','team.signature26'].includes(key)||key.startsWith('tasks.'))delete mem[key];};
 const go26=go;
 go=function(tab,key){if(team()&&tab==='command')clearPersonal();return go26(tab,key);};OMNI.go=go;
 let lastFocus=0;
 const opened=()=>{if(!team()||document.visibilityState==='hidden'||Date.now()-lastFocus<1000)return;lastFocus=Date.now();clearPersonal();if(cur.tab==='command'&&!document.querySelector('textarea:focus,input:focus'))void render();};
 window.addEventListener('focus',opened);document.addEventListener('visibilitychange',opened);
 const list26=mainList;
 mainList=async()=>{if(!team())return list26();const lists=(await L.lists()).value||[],selected=store.get('teamTodoList26',{})[CCProfiles.email];return CCTeams21.selectTodoList(lists,CCProfiles.profile.todoList,selected);};
 const pick26=OMNI.pickList;
 OMNI.pickList=async(key,id)=>{if(!team()||key!=='todoList')return pick26(key,id);const list=((await L.lists()).value||[]).find(row=>row.id===id);if(!list)throw Error('Choose one of your own To Do lists.');store.set('teamTodoList26',{...store.get('teamTodoList26',{}),[CCProfiles.email]:id});try{await dbUpdate('cc','settings','todoList',{listId:id,name:list.displayName});toast('To Do list saved.');}catch(error){console.warn('[Optional personal preference save]',error.message);toast('To Do list saved on this device.');}await render();};
 const signature26=CCTeamData24.signature;
 CCTeamData24.signature=async()=>{if(!team())return signature26();return data('team.signature26',async()=>{const sent=await g('/me/mailFolders/sentitems/messages?$top=1&$orderby=sentDateTime desc&$select=body').catch(()=>null);return sanitize(CCSignature.block(sent?.value?.[0]?.body?.content||'')||'<p>'+esc(CCProfiles.profile.name)+'<br>'+esc(CCProfiles.email)+'</p>');},2);};
 const draft26=X.rqdraft;
 X.rqdraft=async(d,b)=>{if(!team())return draft26(d,b);const card=RQ.cards[d.c];if(!card)return;const text='Help me draft a reply in my voice. Do not send it.\nFrom: '+card.from+'\nSubject: '+card.subject+'\n\n'+(new DOMParser().parseFromString(card.body?.content||card.preview||'','text/html').body.textContent||'');const opened=window.open('https://claude.ai/new','_blank','noopener');await navigator.clipboard.writeText(text);toast('Email copied for your Claude account. Paste it there, then edit the reply here.');};
 const constructionReview=V.construction_review,serviceReview=V.service_review;
 const settled26=row=>/complete|closed|cancelled|canceled|archived/i.test(row.status||'');
 const reviewGroups26=(rows,render)=>{
  const active=rows.filter(row=>!settled26(row)),closed=rows.filter(settled26);
  return (active.length?render(active):'<p class="empty">No open operating jobs in the current source.</p>')+(closed.length?'<details class="reference26"><summary>Closed / previous jobs ('+closed.length+')</summary>'+render(closed)+'</details>':'');
 };
 V.construction_review=async()=>{if(!team())return constructionReview();const {jobs}=await cJobs();const rows=jobs.filter(j=>/construction/i.test(j.dept||'')).sort((a,b)=>Number(b.flags?.length||0)-Number(a.flags?.length||0));return '<h2>Construction Review</h2><p class="hint">Operating jobs, reports, hours and budgets.</p>'+reviewGroups26(rows,jobRows18);};
 V.service_review=async()=>{if(!team())return serviceReview();const rows=CCMaint.docs(await boardRead18('maint/service-jobs.json'));const cards=items=>items.map(j=>'<article class="card"><h3>'+esc(j.customIdentifier||j.id)+' &middot; '+esc(j.jobName||j.issueDescription||j.customerPropertyName||'Service job')+'</h3>'+fact18('Status',j.status)+fact18('Customer',j.customerName)+fact18('Property',j.customerPropertyName)+'<div class="acts"><button class="btn" data-x="jobReports18" data-id="'+esc(j.id)+'">Job / visit reports</button><button class="btn" data-x="todo" data-t="'+esc('Review service job '+(j.customIdentifier||j.id))+'">Add to my To Do</button></div></article>').join('');return '<h2>Service Review</h2><p class="hint">Operating job status and visit reports.</p>'+reviewGroups26(rows,cards);};
 V.tools_dash=async()=>{
  const entries=[['Construction KPIs','construction','kpis'],['Service jobs','service','jobs'],['Permits','permits','permits'],['Department Scorecard','finance','score'],['Payment Mix','finance','paymix'],['Cash','finance','cash'],['A/R and A/P','finance','ar'],['P&L','finance','pl'],['Sales','sales','due'],['Content queue','marketing','content']].filter(([,tab,key])=>CCProfiles.allowedTab(tab,key));
  return '<h2>Dashboards</h2><div class="dashboard-grid24">'+entries.map(([label,tab,key])=>'<article class="card"><h3>'+esc(label)+'</h3><button class="btn" data-x="go" data-tab="'+tab+'" data-s="'+key+'">Open '+esc(label)+'</button></article>').join('')+'</div>';
 };
 const permitViews={};
 for(const key of ['permits','insp','review','portals']){permitViews[key]=V['permits_'+key];V['permits_'+key]=async()=>{const html=await permitViews[key]();if(!team())return html;const source=await L.permits(),stamp=CCFeeds22.stamp(source);if(!stamp||Date.now()-Date.parse(stamp)<864e5)return html;let why='The permit-check writer has not published a newer snapshot.';try{const status=await boardRead18('permits/source-status26.json');if(status.reason)why=status.reason;}catch{/* Source date/reason must still be stated without a writer-status file. */}const line='<small class="source-age24 team-permit-age26">Permit Desk · '+esc(stamp)+' · '+esc(why)+'</small>';const doc=new DOMParser().parseFromString(html,'text/html'),card=doc.querySelector('.card');if(card){card.insertAdjacentHTML('beforeend',line);return doc.body.innerHTML;}return html+line;};}
 window.CCTeamLive26={clearPersonal,opened};
})();
