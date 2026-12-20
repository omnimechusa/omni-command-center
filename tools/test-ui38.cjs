'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const palette=new Set(['#f3f8f1','#bbd1c5','#182f25','#446456','#0b1913','#abf36c','#ffc568','#ff858d','#8fcaff','#70ebd4','#233f32','#112219','#ffffff18','#0004','#514024','#542932','#261e24','#0006','#0008']);
const expected={construction:'week todo materials field visits checkins timecards closeout warranty kpis metrics review',service:'dispatch todo materials reports maintenance checkins timecards callbacks metrics review'};
for(const name of fs.readdirSync('cc-ui').filter(x=>/\.(css|js)$/.test(x))){
 const src=fs.readFileSync('cc-ui/'+name,'utf8');
 assert(!/style\s*=\s*["'][^"']*(?:color|background)/i.test(src),name);
 if(name.endsWith('.css'))for(const token of src.match(/#[a-f0-9]{3,8}\b|rgba?\(/gi)||[])assert(palette.has(token.toLowerCase()),name+' '+token);
}
(async()=>{
 const browser=await chromium.launch();
 try{
  for(const width of [1440,390]){
   const page=await browser.newPage({viewport:{width,height:900},serviceWorkers:'block'});
   await page.route('**/*',r=>{
    const u=new URL(r.request().url());
    if(u.origin!=='http://localhost')return r.abort();
    if(u.pathname==='/mock.js')return r.fulfill({contentType:'text/javascript',body:'window.MOCK={graph:async()=>({value:[]})}'});
    const file=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));
    if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return r.abort();
    return r.fulfill({path:file});
   });
   await page.goto('http://localhost/?demo');
   await page.waitForFunction(()=>window.CCUI?.frames);
   const result=await page.evaluate(async()=>{
    await window.CCBoot33;
    const nav={},areas=main18.filter(a=>CCProfiles.allowedTab(a));
    for(const a of ['construction','service']){
     cur.tab=a;cur.sub[a]=subsOf(a)[0][0];paintNav();
     nav[a]=[...document.querySelectorAll('#sub [data-s]')].map(b=>b.dataset.s).join(' ');
    }
    return {nav,areas};
   });
   assert.deepEqual(result.nav,expected);
   for(const area of result.areas){
    const failures=await page.evaluate(a=>{
     cur.tab=a;cur.sub[a]=subsOf(a)[0]?.[0];paintNav();
     const {ItemCard,StatTile,Grid,Stats}=CCUI;
     view.innerHTML=Stats(Array.from({length:6},(_,i)=>StatTile(i,'Total')).join(''))+Grid([1,2,3,4,5,6].map(i=>ItemCard({title:'Sample '+i,description:'Variable length '.repeat(i)})).join(''));
     for(const g of view.querySelectorAll('.stats38'))g.dataset.cols=g.children.length;
     const tiles=view.firstElementChild,cards=[...view.querySelectorAll('.item38')];
     const failures=[];
     if(!tiles.matches('.stats38')||tiles.getBoundingClientRect().bottom>cards[0].getBoundingClientRect().top)failures.push('stats');
     if(document.documentElement.scrollWidth>innerWidth+1)failures.push('overflow');
     if(/\.json\b|ok:|\b(true|false|null|undefined|writer|agents|board notes|not recorded)\b|source:/i.test(view.innerText))failures.push('diagnostic');
     for(const [i,c] of cards.entries()){
      const r=c.getBoundingClientRect();
      for(const other of cards.slice(i+1)){
       const q=other.getBoundingClientRect();
       if(r.top===q.top&&Math.abs(r.height-q.height)>1)failures.push('height');
       if(r.right>q.left+1&&r.bottom>q.top+1)failures.push('overlap');
      }
     }
     return failures;
    },area);
    assert.deepEqual(failures,[],area+' '+width+' '+failures);
    await page.screenshot({path:path.join(require('node:os').tmpdir(),'cc38-'+area+'-'+width+'.png')});
   }
   console.log('PASS rendered navigation and shared component fixtures',width,result.areas.length);
   await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
