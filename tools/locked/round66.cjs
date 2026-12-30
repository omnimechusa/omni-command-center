'use strict';
// Synthetic only. Follow-ups and Project Finder emails carry their team name, never the owner's name, title, email or cell.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..'),read=p=>fs.readFileSync(path.join(root,p),'utf8'),S=require('../../lib/signature.js');
const rules=read('RULES.md');for(const id of ['R66-1','R66-2'])assert(rules.includes('- '+id+' |'));
const sig='<div id="Signature"><p>Thank you!</p><div>Tom Mitchell</div><p>President</p><p>O-(425)906-7700</p><p>M-(425)555-0100</p><div><img src="cid:logo1" width="120" height="60"></div></div>';
const file={contentId:'logo1',isInline:true,contentType:'image/png',contentBytes:'iVBORw0KGgoAAAA',name:'logo.png'};
assert(S.usable(sig,[file]));
const names={review:'Quality Control &amp; Customer Success Team',followup:'Estimating &amp; Client Care Team',finder:'Business Development Team'};
for(const [team,name] of Object.entries(names)){
 const out=S.company(sig,team);assert(out.includes(name),team);
 for(const other of Object.values(names))if(other!==name)assert(!out.includes(other));
 for(const gone of [/Tom/,/Mitchell/,/President/,/555-0100/])assert(!gone.test(out),team+' '+gone);
 assert.equal(S.filesFor(out).length,1,'the logo goes with it');
}
assert.equal(S.company(sig),S.company(sig,'review'));
assert.throws(()=>S.company(sig,'other'),/Nothing sent/);
assert.equal(S.cleanBody('Hi,\n\nAny update?\n\nThank you!\nEstimating & Client Care Team'),'Hi,\n\nAny update?');
const send=read('lib/sales-send31.js'),sales=read('app31-sales.js');
assert.equal(send.split("loadTeamSignature('followup')").length-1,2);
assert.equal(send.split("loadTeamSignature('finder')").length-1,1);
assert(!send.includes('loadSignature()'));
assert(sales.includes("value&&CCProfiles.owner()?CCSignature.company(value,team):value"),'only the owner board uses a team name');
assert(sales.includes("CCSignature.preview(teamSignature(signature,'followup'))"),'the card shows the signature that will send');
assert(!read('app4.js').includes('schools and child care centers|property managers> in <city> find us'));
console.log('round66 ok');
