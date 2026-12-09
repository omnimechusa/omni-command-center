const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const sw=require('../lib/spend-core.js');
assert(sw.allowed('8ef19b64','tcm@omnimechusa.com'));
for(const [id,user] of [['','tcm@omnimechusa.com'],['other','tcm@omnimechusa.com'],['8ef19b64','engineering@omnimechusa.com'],['8ef19b64','']])assert(!sw.allowed(id,user));
assert.equal(sw.active({status:'snooze14d'}),false);
const flags={flags:[{key:'example'}]},decisions={keys:{example:{status:'snooze14d',at:'2026-12-01'}}};
assert.equal(sw.flags(flags,decisions,Date.parse('2026-12-14')).length,0);assert.equal(sw.flags(flags,decisions,Date.parse('2026-12-15')).length,1);
assert.equal(sw.recs({recommendations:[{id:'one',status:'new'}]},{recommendations:{one:'dismissed'}}).length,0);
const addon=fs.readFileSync('spend.js','utf8');assert(!addon.includes('mailto:'));assert(addon.includes("'draft-requests'"));assert(!addon.includes('/sendMail'));new vm.Script(addon);
console.log('PASS Spend Watch: Tom-only gating, expiring snooze, recommendation dismissal, draft-only UI');

const mixed={flags:[{key:'now',ruleId:'C1',vendor:'Supplier'},{key:'loan',ruleId:'C3',vendor:'Confirmed'},{key:'keep',ruleId:'B5',vendor:'Confirmed'}],history:[{key:'old',ruleId:'C1',vendor:'Supplier'}],doubtful:[{key:'doc',ruleId:'A4?',vendor:'Supplier'}]};
const selected=sw.buckets(mixed,{keys:{old:{status:'history-ok',category:'history-ok'}}},Date.now(),{confirmed:['CONFIRMED']});
assert.equal(selected.history.length,0);assert.equal(selected.doubtful.length,1);assert(selected.handled.some(row=>row.key==='old'));
assert(!selected.flags.some(row=>row.key==='loan'));assert(!selected.flags.some(row=>row.key==='keep'));
assert(addon.includes('spendHistory'));assert(addon.includes('moneyHeadline'));assert(!addon.includes('Cards and limits'));
console.log('PASS Round 2: per-key history decisions, doubtful-match isolation, overhead exemption and both savings scenarios');

const shared={flags:[{key:'c',ruleId:'C1',dept:'Construction'},{key:'s',ruleId:'C1',dept:'Service'},{key:'u',ruleId:'C1',dept:'Unassigned'}],history:[],doubtful:[],recs:[{id:'both',dept:'Both',status:'new'},{id:'c',dept:'Construction',status:'new'},{id:'s',dept:'Service',status:'new'}]};
for(const dept of ['Construction','Service']){
  const scoped=sw.department(shared,dept);
  assert.equal(scoped.flags.length,1);assert.equal(scoped.unassigned.flags.length,1);
  assert.equal(scoped.recs.length,2);
  assert.equal(scoped.flags[0].dept,dept);
  const decisions={keys:{u:{status:'ok'}}};
  const acted=sw.department({...sw.buckets(shared,decisions),recs:shared.recs},dept);
  assert.equal(acted.unassigned.flags.length,0,'The same decision removes Unassigned from both departments');
}
assert.equal(sw.recs({recommendations:[{id:'B5-storage-release'}]},{}).length,0);
assert(addon.includes('data-spend-unassigned')&&addon.includes('spendUnassigned'));
for(const key of ['construction_spflags','construction_sprecs','service_spflags','service_sprecs'])assert(addon.includes('BADGE.'+key+'='));
console.log('PASS Round 2c: department scope, collapsed Unassigned, shared decisions/recommendations, independent badges, no storage');

const split={flags:[{key:'group|dept=Construction',decisionKey:'group',dept:'Construction'},{key:'group|dept=Service',decisionKey:'group',dept:'Service'}]};
assert.equal(sw.buckets(split,{keys:{group:{status:'ok'}}}).flags.length,0,'Old aggregate decision applies to both split scopes');
const unknownIdea={flags:[],recs:[{id:'same-idea',dept:'Unassigned',status:'new'}]};
for(const dept of ['Construction','Service'])assert.equal(sw.department(unknownIdea,dept).unassigned.recs.length,1);
assert(addon.includes('data-spend-unassigned-recs'));
assert(addon.includes('flag.decisionKey||flag.key'));
console.log('PASS Round 2d: parent decision keys preserved and Unassigned recommendations visible in both departments');
