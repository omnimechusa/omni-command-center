(function(root){
 'use strict';
 // Tom 12/15: Command = own Today, mail, To Do, calendar only. No Work (no team chat source) and no Parking/Ideas.
 const common={command:['today','email','todo','calendar'],finance:['score','paymix'],tools:['*'],hr:['uniforms'],sales:['act','construction','service']};
 const areas={construction:['act','week','todo','kpis','field','visits','checkins','leadtime','materials','closeout','warranty','reports','metrics','timecards','review'],service:['act','dispatch','jobs','agreements','materials','quotes','callbacks','reports','maintenance','leadtime','closing','metrics','timecards','review'],permits:['permits','insp','review','portals'],sales:['act','due','mightbid','followups','submitted','hold'],marketing:['act','content','site','reviews','ideas','systems','leads']};
 // Access lock, Tom 2026-12-14: everyone gets all three operating areas.
 const people={lucas:{name:'Lucas',email:'lucas.barker@omnimechusa.com',role:'sales',sections:['construction','service','permits','sales','marketing']},josh:{name:'Josh',email:'josh.beggs@omnimechusa.com',role:'construction',sections:['construction','service','permits']},jack:{name:'Jack',email:'jack@omnimechusa.com',role:'service',sections:['construction','service','permits']},tim:{name:'Tim',email:'timmitchell@omnimechusa.com',role:'service',sections:['construction','service','permits']}};
 function profile(person,email=people[person]?.email){
  const p=people[person];if(!p)throw Error('Unknown teammate');
  if(String(email).toLowerCase()!==p.email)throw Error('Verified teammate Microsoft identity required; Tom cannot be substituted');
  const {finance,...operations}=common,restricted=person==='lucas'||person==='josh';
  return {name:p.name,email:email.toLowerCase(),role:p.role,dataRoot:person,tabs:JSON.parse(JSON.stringify({...(restricted?operations:common),...Object.fromEntries(p.sections.map(s=>[s,s==='sales'?common.sales:s==='service'?areas[s].filter(k=>!['jobs','agreements','quotes'].includes(k)):areas[s]]))})),
   finance:restricted?false:'scorecard-payment-mix',mailbox:'self',todoList:person==='lucas'?'Tasks':'',claudeSeat:email.toLowerCase(),dataScope:{departments:[]},policyDate:'2026-12-15-R26-addon3'};
 }
 const owners=['tcm@omnimechusa.com','engineering@omnimechusa.com'];
 function ownerProfile(email){const identity=String(email).toLowerCase();return owners.includes(identity)?{name:identity.startsWith('tcm@')?'Tom':'Tom (Engineering)',email:identity,role:'owner',finance:true,tabs:{},boardOf:'tcm@omnimechusa.com',mailbox:'tcm@omnimechusa.com',todoList:'Tom Current To Do'}:null;}
 function forIdentity(email,requested){const identity=String(email).toLowerCase(),person=Object.keys(people).find(id=>people[id].email===identity);if(requested&&requested!==person)throw Error('Sign in with the identity assigned to this board');return ownerProfile(identity)||(person?profile(person):null);}
 function rolePreset(role){const sections=['construction','service','permits',...(role==='sales'?['marketing']:[])];return {tabs:JSON.parse(JSON.stringify({...common,...Object.fromEntries(sections.map(s=>[s,s==='service'?areas[s].filter(k=>!['jobs','agreements','quotes'].includes(k)):areas[s]]))})),finance:'scorecard-payment-mix'};}
 if(root.CCProfiles)for(const role of ['sales','construction','service'])root.CCProfiles.roles[role]=rolePreset(role);
 function selectTodoList(lists,name,id){return lists.find(l=>l.id===id)||lists.find(l=>name&&l.displayName?.toLowerCase()===name.toLowerCase())||lists.find(l=>l.wellknownListName==='defaultList')||null;}
 root.CCTeams21={people,profile,forIdentity,owners,ownerProfile,rolePreset,selectTodoList};
})(globalThis);
