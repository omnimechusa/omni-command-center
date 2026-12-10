const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const writes=[],saves=[],updates=[],card={gid:'self-message',imid:'self-internet-id'};
let direct=0;
const context={X:{rqreply:async()=>direct++},V:{command_email:async()=>'Email'},CCProfiles:{owner:()=>true},account:{username:'tcm@omnimechusa.com'},RQ:{cards:{test:card}},document:{querySelector:()=>({value:'Keep this as a draft.'})},CSS:{escape:x=>x},crypto:{randomUUID:()=> 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'},Date,Set,JSON,htmlBody:t=>'<p>'+t+'</p>',CCSignature:{cleanBody:t=>t},tomSignature:{load:async()=>'<div id="Signature">Tom signature</div>'},rpcOp:async(op,a)=>writes.push({op,...a}),rqSave:async(c,v)=>saves.push(v),toast:()=>{},mem:{drafts:{}},dbLoad:async()=>({docs:{}}),spJSON:async()=>null,dbUpdate:async(...a)=>updates.push(a)};
context.board=p=>p;vm.createContext(context);vm.runInContext(fs.readFileSync('app19.js','utf8'),context);
(async()=>{
 await context.X.rqreply({c:'test',kind:'reply'});
 assert.equal(writes.length,1);assert(writes[0].path.startsWith('assistant/mail-actions/reply-'));const request=JSON.parse(writes[0].content);assert.equal(request.action,'reply-draft');assert.equal(request.messageId,'self-message');assert.equal(request.mailbox,'tcm@omnimechusa.com');assert(request.bodyHtml.includes('Tom signature'));assert.equal(direct,0);
 await context.X.rqreply({c:'test',kind:'reply'});assert.equal(writes.length,1,'Repeated clicks must not queue a duplicate while pending');
 context.account={username:'jack@omnimechusa.com'};await context.X.rqreply({c:'test',kind:'reply'});assert.equal(direct,1);assert.equal(writes.length,1,'Coworker reply must not enter Tom cloud queue');
 context.account={username:'tcm@omnimechusa.com'};context.dbLoad=async()=>({docs:{valid:{draftRequestId:'reply-123-aaaa'},bad:{draftRequestId:'../elsewhere'}}});context.spJSON=async()=>({requestId:'reply-123-aaaa',status:'drafted',draftId:'outlook-draft',at:'2026-12-10T00:00:00Z'});await context.V.command_email();assert.equal(updates.length,1);assert.equal(updates[0][3].draftId,'outlook-draft');
 console.log('PASS R19 app: actual draft-only queue schema/signature, duplicate guard, own-account routing and matching receipt reconciliation.');
})().catch(e=>{console.error(e);process.exitCode=1;});
