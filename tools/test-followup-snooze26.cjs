const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('app4.js','utf8');
const live=source.match(/const fLive = [^\n]+/)[0],due=source.match(/function fDue\(d\) \{[^\n]+/)[0];
const context={todayYMD:()=> '2026-12-15'};vm.createContext(context);vm.runInContext(live+'\n'+due,context);
for(const status of ['due','ask_next','lost_note','waiting']){
 assert.equal(context.fDue({status,next_date:'2026-01-01',snooze_until:'2026-12-22'}),false,status+' respects snooze');
 assert.equal(context.fDue({status,next_date:'2026-01-01',snooze_until:'2026-12-15'}),true,status+' resurfaces on its date');
}
assert.equal(context.fDue({status:'won',next_date:'2026-01-01'}),false);
assert.equal(context.fDue({status:'waiting',next_date:'2026-12-22'}),false);
console.log('PASS ten follow-up cases: due/ask-next/lost-note respect snooze before badge and list inclusion; expired snoozes resurface, won/future remain out.');
