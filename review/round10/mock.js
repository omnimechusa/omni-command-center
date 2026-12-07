window.MOCK={graph:async function(path){
 const p=decodeURIComponent(String(path));
 const file=p.match(/root:\/(.+?):\/content/);
 const today=new Date().toISOString().slice(0,10),yesterday=new Date(Date.now()-86400000).toISOString().slice(0,10);
 if(file){const name=file[1];
  if(name.endsWith('proposal/bids.json'))return JSON.stringify({docs:{b1:{section:'active',estimator:'Tom',due:today,gc:'Fixture GC',title:'Sample bid'}}});
  if(name.endsWith('proposal/followups.json'))return JSON.stringify({docs:{f1:{estimator:'Tom',status:'open',next_date:yesterday,bid_id:'b1'}}});
  if(name.endsWith('proposal/crm.json'))return JSON.stringify({docs:{c1:{status:'pending',name:'Fixture CRM'}}});
  if(name.endsWith('proposal/filing.json'))return JSON.stringify({docs:{fl1:{status:'needs_review'}}});
  if(name.endsWith('cc/work.json'))return JSON.stringify({docs:{w1:{active:true,s:'you',n:'Fixture action'}}});
  if(name.endsWith('cc/personal.json'))return JSON.stringify({docs:{w2:{active:true,s:'you',n:'Fixture personal'}}});
  if(name.endsWith('cc/incidents-feed.json'))return JSON.stringify({docs:{i1:{status:'needs-tom',id:'i1',subject:'Fixture incident'}}});
  if(name.endsWith('cc/incidents-decisions.json'))return JSON.stringify({docs:{}});
  if(name.endsWith('cc/inbox.json'))return JSON.stringify({docs:{q1:{status:'needs you',title:'Fixture request'}}});
  if(name.endsWith('content/findings.json'))return JSON.stringify({docs:{s1:{status:'needs approval'}}});
  if(name.endsWith('content/posts.json'))return JSON.stringify({docs:{p1:{status:'pending',title:'Fixture post'}}});
  if(name.endsWith('content/ideas.json'))return JSON.stringify({docs:{a1:{status:'open',priority:'high',title:'Fixture idea'}}});
  if(name.endsWith('content/questions.json'))return JSON.stringify({docs:{q1:{status:'open',question:'Fixture question'}}});
  if(name.endsWith('marketing/reviews.json'))return JSON.stringify({docs:{r1:{status:'proposed'}}});
  if(name.endsWith('marketing/settings.json'))return JSON.stringify({docs:{}});
  if(name.endsWith('marketing/site-checks.json')||name.endsWith('marketing/site.json'))return JSON.stringify({docs:{site1:{date:today,ok:false,checks:[{status:'failed'}],scorecard:[{status:'fix'}]}}});
  if(name.endsWith('leadtime/items.json'))return JSON.stringify({updatedAt:new Date().toISOString(),docs:{l1:{board:'construction',stage:'ordered',job:'26001 Sample',po:'11600',item:'Fixture part'},l2:{board:'service',stage:'ordered',job:'9000001 Sample',po:'11601',item:'Fixture service part'}}});
  if(name.endsWith('leadtime/alerts.json'))return JSON.stringify({alerts:{l1:[{severity:'amber',rule:'NO_ETA'}],l2:[{severity:'red',rule:'PAST_DUE'}]}});
  if(name.endsWith('finance/plan.json'))return JSON.stringify({getReady:[['Fixture task','Tom',yesterday]]});
  if(name.endsWith('finance/pl_class.json'))return JSON.stringify({rows:[],periods:{}});
  if(name.endsWith('reports/items.json'))return JSON.stringify({docs:{tc1:{id:'tc1',kind:'timecard',received:new Date().toISOString(),subject:'Fixture timecard exception'},d1:{id:'d1',kind:'daily',received:new Date().toISOString()}}});
  if(name.endsWith('field/reports.json'))return JSON.stringify({reports:[]});
  if(name.endsWith('permits/desk-data.json'))return JSON.stringify({permits:{p1:{stage:'corrections',notes:'Tom submits'}},inspections:{i1:{status:'required',type:'Final inspection'}}});
  if(name.endsWith('cc/tools/catalog.json'))return JSON.stringify(window.CC_TOOL_CATALOG||[]);
  if(name.endsWith('assistant/todo-snapshot.json'))return JSON.stringify({updatedAt:new Date().toISOString(),lists:[]});
  if(name.endsWith('wrapup.html'))return '<!doctype html><html><body><div>Week of December 7</div><table><tr><td style="border-left:8px solid #39FF14">ACTION LISTS</td></tr><tr><td style="background:#0E1A12;font:bold 13px">TOM</td></tr><tr><td><div style="border-radius:11px">1</div></td><td style="font:13px/1.45 system-ui">Fixture follow-up <span style="display:inline-block">DUE TODAY</span></td><td><a href="?id=1&amp;field=Status&amp;owner=Tom">Done</a></td></tr></table></body></html>';
  return JSON.stringify({docs:{}});
 }
 if(p.includes('/me/todo/lists')){
  if(p.includes('/tasks'))return {value:[{id:'t1',title:'Fixture overdue task',status:'notStarted',dueDateTime:{dateTime:yesterday+'T12:00:00Z'}}]};
  return {value:[{id:'todo1',displayName:'Tom Current To Do',wellknownListName:'defaultList'}]};
 }
 if(p.includes('/me/mailFolders/inbox/messages'))return {value:[{id:'mail1',internetMessageId:'mail1',subject:'Fixture unread',receivedDateTime:new Date().toISOString(),isRead:false,from:{emailAddress:{name:'Fixture',address:'fixture@example.invalid'}}}]};
 if(p.includes('/me/mailFolders/drafts/messages'))return {value:[{id:'draft1'}]};
 if(p.includes('/me/calendarView'))return {value:[]};
 if(p.includes('/me/messages'))return {value:[]};
 if(p.includes('/sites/')&&p.includes('lists/User'))return {fields:{Title:'Tom'}};
 if(p.includes('/sites/')&&p.includes('/items?$expand=fields'))return {value:[{id:'1',fields:{Title:'Fixture task',Status:'New',Assignedto0LookupId:'1',DueDate:yesterday}}]};
 if(p.startsWith('/sites/'))return {id:'site1',value:[]};
 return {value:[]};
}};
