'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const jobs=require('../../lib/chat-jobs47.js'),history=require('../../lib/chat-history.js');
const id=i=>'00000000-0000-4000-8000-'+String(i).padStart(12,'0');
const index={
 [id(1)]:{previous:[id(2)],created:'2026-01-03',version:1},
 [id(2)]:{previous:[id(3)],created:'2026-01-02',title:'Previous',account:'other',version:1},
 [id(3)]:{previous:[id(1)],created:'2026-01-01',title:'First',version:1}
};
assert.deepEqual(history.chain(index,id(1)),[id(3),id(2)]);
assert.equal(jobs.display('Example ✓ENG 1-2'),'Example');
const rows=[{id:id(1),n:'Example',seat:'one'},{id:id(2),n:'Example',seat:'two'},{id:id(3),n:'Other',seat:'two'}];
for(const active of ['one','two']){
 const lines=jobs.group(rows,active);
 assert.equal(lines.length,2);assert.equal(lines[0].seat,active);assert.equal(lines[0].copies.length,2);
}
const seen='2026-01-01',now=Date.parse('2026-01-10');
const log={items:[{id:id(4),title:'Example',seen},{id:id(1),title:'First',seen},{id:id(5),title:'Still open',seen},{id:id(6),title:'Finished',seen,left:'OK to archive'},{id:id(7),title:'Old',seen:'2025-01-01'}]};
assert.deepEqual(history.archiveRows(log,rows,now).map(r=>r.status),['Archived with work left','Archived','Reopened','Archived']);
require('node:child_process').execFileSync('python',['-B','tools/locked/test_chat48.py'],{stdio:'inherit'});
(async()=>{
 const browser=await require('playwright').chromium.launch();
 try{for(const width of [1440,390]){
  const page=await browser.newPage({viewport:{width,height:850}});
  await page.setContent('<body class="cc-design" data-frame39="command"><main id="view"></main></body>');
  await page.addStyleTag({content:fs.readFileSync('cc-ui/design39.css','utf8')});
  await page.addScriptTag({path:'lib/chat-jobs47.js'});
  await page.addScriptTag({path:'lib/chat-history.js'});
  await page.evaluate(({index,key,bad})=>{
   let person='owner';
   window.CCOwner22={tom:'owner',boardIdentity:()=>person};
   window.CCProfiles={owner:()=>person==='owner',get email(){return person},epoch:1,stable:()=>{}};
   window.dts=String;window.reads=[];window.n=500;
   window.g=async path=>{
    reads.push(path);return {'@microsoft.graph.downloadUrl':'https://fixture-my.sharepoint.com/'+path.split('/').pop().split('.')[0]};
   };
   window.fetch=async url=>{
    const id=url.split('/').pop();
    return {ok:id!==bad,json:async()=>id==='index'?{chats:index}:{id,messages:Array.from({length:id===key?n:1},()=>({role:'human',text:'x'.repeat(300)}))}};
   };
   window.paint=()=>{
    CCChatHistory.remember(view);
    view.innerHTML='<article class="chat-card24"><div tabindex="0" data-history48="'+key+'">Exchange</div><textarea data-wt></textarea></article>';
    window.box=view.querySelector('div');window.field=view.querySelector('textarea');
    CCChatHistory.mount(view);
   };
   for(person of ['profileA','profileB'])paint();
   window.startOwner=()=>{person='owner';paint();};
  },{index,key:id(1),bad:id(3)});
  await page.waitForTimeout(120);
  assert.equal(await page.evaluate(()=>reads.length),0);
  await page.evaluate(()=>startOwner());
  const height=await page.evaluate(()=>box.parentNode.offsetHeight);
  await page.waitForFunction(()=>box.querySelectorAll('.bubble24').length===500);
  assert.deepEqual(await page.evaluate(()=>[box.clientHeight,box.parentNode.offsetHeight,box.scrollHeight-box.scrollTop-box.clientHeight,box.scrollWidth-box.clientWidth,reads.length]),[width===390?300:360,height,0,0,2]);
  await page.evaluate(()=>{box.scrollTop=173;field.value='draft';n++;paint()});
  await page.waitForFunction(()=>box.querySelectorAll('.bubble24').length===501);
  assert.deepEqual(await page.evaluate(()=>[box.scrollTop,field.value]),[173,'draft']);
  await page.evaluate(()=>{box.scrollTop=box.scrollHeight;n++;paint()});
  await page.waitForFunction(()=>box.querySelectorAll('.bubble24').length===502);
  assert.equal(await page.evaluate(()=>box.scrollHeight-box.clientHeight-box.scrollTop),0);
  await page.evaluate(()=>box.querySelector('button').click());
  await page.waitForFunction(()=>box.querySelectorAll('h4').length===2);
  assert.deepEqual(await page.evaluate(()=>[...box.querySelectorAll('h4 a')].map(a=>a.href.split('/').pop())),[id(3),id(2)]);
  assert(await page.evaluate(()=>box.textContent.includes("couldn't be loaded")));
  await page.close();
 }}finally{await browser.close()}
 console.log('PASS R48 conversation height, lazy reads, privacy, ordering, failed links, refresh and archives');
})().catch(e=>{console.error(e);process.exitCode=1});
