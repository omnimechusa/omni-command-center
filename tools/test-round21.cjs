const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),service=require('../lib/incentives21.js');
const ctx={};vm.createContext(ctx);
for(const file of ['lib/layout21.js','lib/profiles18.js','lib/teams21.js'])vm.runInContext(fs.readFileSync(file,'utf8'),ctx);
const b='Open Construction Projects/Claude outputs/boards/';
for(const name of ['lucas','josh','jack','tim']){
 const profile=ctx.CCTeams21.profile(name);ctx.CCProfiles.set(profile,profile.email);
 for(const file of ['finance/scorecard/summary.csv','finance/paymix.json','finance/paymix-pc.json'])if(['lucas','josh'].includes(name))assert.throws(()=>ctx.CCProfiles.assertRead(b+file));else assert.doesNotThrow(()=>ctx.CCProfiles.assertRead(b+file));
 for(const file of ['finance/qbo/live.json','finance/pl_class.json','finance/ar.json','cc/chats.json','metrics/departments.json'])assert.throws(()=>ctx.CCProfiles.assertRead(b+file));
 for(const file of ['proposal/bids.json','cc/inbox.json','finance/paymix.json'])assert.throws(()=>ctx.CCProfiles.assertRead(b+file,{method:'PUT'}));
 assert.doesNotThrow(()=>ctx.CCProfiles.assertRead(b+name+'/mail.json',{method:'PUT'}));
 assert.doesNotThrow(()=>ctx.CCProfiles.assertRead(b+'metrics/team-departments.json'));
 assert(ctx.CCProfiles.scoped('cc/chats.json')===name+'/chats.json');assert.throws(()=>ctx.CCProfiles.assertRead('/me/drive/root:/'+b+'finance/qbo/live.json:/content'));assert.throws(()=>ctx.CCProfiles.assertRead(b+'finance/scorecard/private.xlsx'));assert.doesNotThrow(()=>ctx.CCProfiles.assertRead(b+'infrastructure/feed-schedules.json'));
 for(const tool of ['pipe','duct','elec','credits','rebates','hpwh','qr'])assert(ctx.CCProfiles.allowedTab('tools',tool));
 assert.equal(ctx.CCLayout21.mainCount('finance',ctx.CCProfiles.allowedTab),false);
 for(const section of ['construction','service','permits'])assert.equal(ctx.CCProfiles.allowedTab(section),true);
}
ctx.CCProfiles.set({email:'fixture@omnimechusa.com',role:'construction',tabs:{construction:['metrics']},finance:false},'fixture@omnimechusa.com');
assert.throws(()=>ctx.CCProfiles.assertRead(b+'metrics/team-departments.json'));
assert.throws(()=>ctx.CCTeams21.profile('jack','tcm@omnimechusa.com'));
assert.throws(()=>ctx.CCTeams21.forIdentity('jack@omnimechusa.com','josh'));
assert.equal(ctx.CCTeams21.forIdentity('timmitchell@omnimechusa.com').dataRoot,'tim');
assert.equal(ctx.CCLayout21.secondary('drafts18'),true);assert.equal(ctx.CCLayout21.secondary('construction/field'),false);
assert.deepEqual(service.locationOnly({address:'Fixture address',ownerName:'NEVER STORE',owner:{name:'NEVER STORE'},latitude:1}),{address:'Fixture address',latitude:1});
assert.deepEqual(service.locationOnly({address:{owner:'NEVER STORE'}}),{});
const base={id:'fixture',agency:'Fixture utility',level:'utility',source_url:'https://example.test',updated:'2026-01-01',amount_max:100,equipment:['heatpump']};
assert.equal(service.merge([base],[{...base,updated:'2026-12-01',amount_max:200}])[0].amount_max,200);
assert.equal(service.recommend([{...base,deadline:'2025-12-31'}],{asOf:'2026-12-10'})[0].recommendation,'expired');
assert.equal(service.recommend([{...base,utility:'Other utility'}],{utility:'Chosen utility'})[0].recommendation,'verify_utility');
assert.equal(service.recommend([{...base,amount_max:null,offers:[]}])[0].potential_max,null);
(async()=>{
 let calls=0;
 const result=await ctx.CCLayout21.allPages('/page1',async p=>{calls++;return p==='/page1'?{value:Array.from({length:100},(_,id)=>({id})),'@odata.nextLink':'/page2'}:{value:[{id:100}]};});
 assert.equal(result.value.length,101);assert.equal(calls,2);
 await assert.rejects(()=>ctx.CCLayout21.allPages('/loop',async()=>({value:[],'@odata.nextLink':'/loop'})),/pagination repeated/);
 console.log('PASS R21: all four team scopes, exact finance boundary, no shared writes, own chats, all tools, permits, owner stripping, merge freshness, conditional eligibility and uncapped inbox');
})().catch(e=>{console.error(e);process.exitCode=1;});

assert.equal(ctx.CCLayout21.badgeText(undefined),'');assert.equal(ctx.CCLayout21.badgeText(0),'0');assert.equal(ctx.CCLayout21.badgeText(5),'5');
