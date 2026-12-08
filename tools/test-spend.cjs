const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const sw=require('../lib/spend-core.js');
assert(sw.allowed('8ef19b64','tcm@omnimechusa.com'));
for(const [id,user] of [['','tcm@omnimechusa.com'],['other','tcm@omnimechusa.com'],['8ef19b64','engineering@omnimechusa.com'],['8ef19b64','']])assert(!sw.allowed(id,user));
const flags={flags:[{key:'example'}]},decisions={keys:{example:{status:'snooze14d',at:'2026-12-01'}}};
assert.equal(sw.flags(flags,decisions,Date.parse('2026-12-14')).length,0);assert.equal(sw.flags(flags,decisions,Date.parse('2026-12-15')).length,1);
assert.equal(sw.recs({recommendations:[{id:'one',status:'new'}]},{recommendations:{one:'dismissed'}}).length,0);
const addon=fs.readFileSync('spend.js','utf8');assert(!addon.includes('mailto:'));assert(addon.includes("'draft-requests'"));assert(!addon.includes('/sendMail'));new vm.Script(addon);
console.log('PASS Spend Watch: Tom-only gating, expiring snooze, recommendation dismissal, draft-only UI');
