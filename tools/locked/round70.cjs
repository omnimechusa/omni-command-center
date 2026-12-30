'use strict';
// Synthetic only. A page at rest must not keep measuring its own cards (R70-1).
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'../..');
for(const id of ['R70-1','R70-2'])assert(fs.readFileSync(path.join(root,'RULES.md'),'utf8').includes('- '+id+' |'));
(async()=>{const browser=await chromium.launch();try{for(const width of [1440,390]){
 const page=await browser.newPage({viewport:{width,height:900},serviceWorkers:'block'});
 await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!=='http://localhost')return r.abort();
  if(u.pathname==='/mock.js')return r.fulfill({contentType:'text/javascript',body:'window.MOCK={graph:async()=>({value:[]})}'});
  const file=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return r.abort();return r.fulfill({path:file});});
 await page.goto('http://localhost/?demo');await page.waitForFunction(()=>window.CCUI?.frames);
 const seen=await page.evaluate(async()=>{
  await window.CCBoot33;const wait=ms=>new Promise(r=>setTimeout(r,ms)),draw=n=>CCUI.Grid(Array.from({length:n},(_,i)=>CCUI.ItemCard({title:'Sample '+i,description:'Words of different length '.repeat(1+i%7)})).join(''));
  await wait(1500);cur.tab='sales';document.body.dataset.frame39='sales';let runs=0;const size=CCUI.sizeCards;CCUI.sizeCards=(...a)=>{runs++;return size(...a);};
  view.innerHTML=draw(24);await wait(1500);const settled=runs;await wait(1500);const idle=runs-settled;
  const heights=()=>[...view.querySelectorAll('.card-frame53')].map(c=>c.style.getPropertyValue('--card-height53')),first=heights();
  view.querySelector('.grid38').insertAdjacentHTML('beforeend',CCUI.ItemCard({title:'Added later',description:'More '.repeat(90)}));await wait(800);
  return {settled,idle,cards:first.length,matched:first.filter(Boolean).length,after:runs-settled,last:heights().length};
 });
 assert(seen.cards>=24,'cards were drawn');if(width===1440)assert(seen.settled>0&&seen.matched>1,'cards in a row still match');
 assert.equal(seen.idle,0,'a page at rest sized its cards '+seen.idle+' more times at '+width);assert((width<1100||seen.after>0)&&seen.last===seen.cards+1,'a real change still sizes the page');
 const again=await page.evaluate(async()=>{
  const rows=Array.from({length:30},(_,i)=>({id:'r'+i,title:'Row '+i})),wait=ms=>new Promise(r=>setTimeout(r,ms));let drawn=0;
  V.sales_construction=async()=>{await wait(120);return CCUI.salesCards68(rows,r=>{drawn++;return '<article class="card"><h3 class="t">'+r.title+'</h3></article>';});};
  cur.tab='sales';cur.sub.sales='construction';await render();await wait(900);
  const count=()=>view.querySelectorAll('article.card').length,first=count(),node=view.querySelector('article.card');let hidden=false,paints=0;
  const watch=new MutationObserver(rs=>{paints+=rs.filter(r=>r.type==='childList'&&r.target===view).length;hidden=hidden||view.hasAttribute('data-layout-pending55');});watch.observe(view,{childList:true,attributes:true,attributeFilter:['data-layout-pending55']});
  await render();await wait(300);const kept=view.contains(node),quiet=paints;rows[25].title='Changed';await render();await wait(900);watch.disconnect();
  return {first,kept,quiet,hidden,changed:view.innerText.includes('Changed'),after:count()};
 });
 assert.equal(again.first,30);assert(again.kept&&again.quiet===0,'nothing new, nothing repainted');assert(!again.hidden,'the page never blanks on a refresh');assert(again.changed&&again.after===30,'a change below the first cards still shows');await page.close();
}console.log('round70 ok');}finally{await browser.close();}})().catch(e=>{console.error(e);process.exit(1);});
