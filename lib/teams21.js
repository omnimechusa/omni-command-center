(function(root){
 'use strict';
 const common={command:['today','email','work','parking','todo'],finance:['score','paymix'],tools:['*'],bonus:['construction','service'],hr:['uniforms']};
 const areas={construction:['act','week','todo','kpis','field','visits','checkins','leadtime','metrics','timecards','review'],service:['act','dispatch','jobs','agreements','materials','quotes','callbacks','metrics','timecards','review'],permits:['permits','insp','review','portals'],sales:['act','due','mightbid','followups','submitted','hold'],marketing:['act','content','site','reviews','ideas','systems','leads']};
 // Final allocation, Tom add-on B 2026-12-10: everyone gets all three operating areas.
 const people={lucas:{name:'Lucas',email:'lucas.barker@omnimechusa.com',role:'sales',sections:['construction','service','permits','sales','marketing']},josh:{name:'Josh',email:'josh.beggs@omnimechusa.com',role:'construction',sections:['construction','service','permits']},jack:{name:'Jack',email:'jack@omnimechusa.com',role:'service',sections:['construction','service','permits']},tim:{name:'Tim',email:'timmitchell@omnimechusa.com',role:'service',sections:['construction','service','permits']}};
 function profile(person,email=people[person]?.email){
  const p=people[person];if(!p)throw Error('Unknown teammate');
  if(String(email).toLowerCase()!==p.email)throw Error('Verified teammate Microsoft identity required; Tom cannot be substituted');
  return {name:p.name,email:email.toLowerCase(),role:p.role,dataRoot:person,tabs:{...common,...Object.fromEntries(p.sections.map(s=>[s,areas[s]]))},
   finance:'scorecard-payment-mix',mailbox:'self',todoList:p.name+' Current To Do',claudeSeat:email.toLowerCase(),dataScope:{departments:[]},policyDate:'2026-12-10-D'};
 }
 const owners=['tcm@omnimechusa.com','engineering@omnimechusa.com'];
 function ownerProfile(email){const identity=String(email).toLowerCase();return owners.includes(identity)?{name:identity.startsWith('tcm@')?'Tom':'Tom (Engineering)',email:identity,role:'owner',finance:true,tabs:{},boardOf:'tcm@omnimechusa.com',mailbox:'tcm@omnimechusa.com',todoList:'Tom Current To Do'}:null;}
 function forIdentity(email,requested){const identity=String(email).toLowerCase(),person=Object.keys(people).find(id=>people[id].email===identity);if(requested&&requested!==person)throw Error('Sign in with the identity assigned to this board');return ownerProfile(identity)||(person?profile(person):null);}
 root.CCTeams21={people,profile,forIdentity,owners,ownerProfile};
})(globalThis);
