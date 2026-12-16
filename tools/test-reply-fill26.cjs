const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),source=fs.readFileSync('app2.js','utf8');
const code=source.slice(source.indexOf('function rqTpl('),source.indexOf('async function rqSave(')),c={RQ:{opt:{},ans:{},edit:{}}};vm.createContext(c);vm.runInContext(code,c);
const card={imid:'fixture',options:[{label:'Check timing',text:'Hi Jane,\n{{timing}}'}],questions:[{id:'timing',idk:'I will check the schedule and get back to you!',fill:'We can get there {a}!'}]};
assert.equal(c.rqFill(card),'Hi Jane,\nI will check the schedule and get back to you!');assert(!c.rqFill(card).includes('___'));
c.RQ.ans.fixture={timing:{v:'Tuesday'}};assert.equal(c.rqFill(card),'Hi Jane,\nWe can get there Tuesday!');
c.RQ.ans.fixture={timing:{idk:true}};assert.equal(c.rqFill(card),'Hi Jane,\nI will check the schedule and get back to you!');
card.options=[];card.draft='Hi Jane,\nI will check the schedule and get back to you!';card.questions[0].anchorText=card.draft;card.questions[0].idk=card.draft;card.questions[0].fill='Hi Jane,\nWe can get there {a}!';c.RQ.ans.fixture={timing:{v:'Tuesday'}};assert.equal(c.rqFill(card),'Hi Jane,\nWe can get there Tuesday!');
console.log('PASS reply fill: a readable unknown-fact fallback is prefilled; typed answer and IDK swap complete text without brackets or blanks.');
