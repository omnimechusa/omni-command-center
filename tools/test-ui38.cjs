'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
for(const file of ['cc-ui/originals.js','lib/native-tools.js']){
 const text=fs.readFileSync(path.join(root,file),'utf8');
 assert(!/createElement\(\s*['"]iframe|<iframe\b|\.srcdoc\s*=/i.test(text),'Embedded calculator in '+file);
}
assert(!fs.readFileSync(path.join(root,'cc-ui/design39.js'),'utf8').includes('I?ll'),'Reply punctuation');
const palette=new Set(['#f3f8f1','#bbd1c5','#182f25','#446456','#0b1913','#abf36c','#ffc568','#ff858d','#8fcaff','#70ebd4','#233f32','#112219','#ffffff18','#0004','#514024','#542932','#261e24','#0006','#0008']);
assert.equal((fs.readFileSync(path.join(root,'cc-ui/design39.css'),'utf8').match(/#F2FF1A/gi)||[]).length,1);
const tokens39=new Set('F2FF1A FF4D5E 0B1410 13201A 1A2C23 2A4436 F2F5F3 A9B8AF 1F7A3F 39FF6A A3E635 FF8A3D 4DA3FF 2EC4B6 9B8CFF 34D399 22D3EE 818CF8 22C55E F59E0B EF4444 3B82F6 4DD0E1 0F1A15 3A5A48'.split(' '));
const expected={construction:'week todo materials field visits checkins forms timecards closeout warranty kpis metrics review',service:'dispatch todo materials reports maintenance forms timecards callbacks metrics review'};
for(const name of fs.readdirSync('cc-ui').filter(x=>/\.(css|js)$/.test(x))){
 const src=fs.readFileSync('cc-ui/'+name,'utf8');
 assert(!/style\s*=\s*["'][^"']*(?:color|background)/i.test(src),name);
 if(name.endsWith('39.css')||name==='review.css'){
   for(const hex of src.match(/#[a-f0-9]{3,8}\b/gi)||[])assert(tokens39.has(hex.slice(1).toUpperCase()),hex);
   for(const color of src.match(/rgba?\([^)]+\)/gi)||[])assert(['rgba(0,0,0,.45)','rgba(255,255,255,.05)','rgba(245,158,11,.10)','rgba(239,68,68,.10)'].includes(color),color);
 }else if(name.endsWith('.css'))for(const token of src.match(/#[a-f0-9]{3,8}\b|rgba?\(/gi)||[])assert(palette.has(token.toLowerCase()),name+' '+token);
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
     document.body.dataset.frame39=a;
     const {ItemCard,StatTile,Grid,Stats}=CCUI;
     view.innerHTML=Stats(Array.from({length:6},(_,i)=>StatTile(i,'Total')).join(''))+Grid([1,2,3,4,5,6].map(i=>ItemCard({title:'Sample '+i,description:'Variable length '.repeat(i)})).join(''));
     for(const g of view.querySelectorAll('.stats38'))g.dataset.cols=g.children.length;
     const tiles=view.firstElementChild,cards=[...view.querySelectorAll('.item38')];
     const failures=[];
     if(innerWidth<=390&&['finance','hr','construction','service','bonus'].includes(a)){
       const wrapper=document.createElement('div');
       wrapper.className='review-scroll31';
       wrapper.innerHTML='<table class="table38 review-table31 phone39"><tbody><tr>'+Array.from({length:8},(_,i)=>'<td data-phone39="Column '+i+'">Line item '+i+'</td>').join('')+'</tr></tbody></table>';
       view.append(wrapper);
       if(wrapper.scrollWidth>wrapper.clientWidth+1)failures.push('mobile table overflow');
     }
     if(document.querySelector('#top').offsetHeight!==64||Math.round(document.querySelector('#sub').getBoundingClientRect().top)!==64)failures.push('header');
     const box=view.getBoundingClientRect(),signature=[box.x,box.width].join('/');
     if(window.testColumn39&&window.testColumn39!==signature)failures.push('column');
     window.testColumn39=signature;
     if(a==='tools'&&view.querySelector('iframe'))failures.push('embedded tool');
     if(!tiles.matches('.stats38')||tiles.getBoundingClientRect().bottom>cards[0].getBoundingClientRect().top)failures.push('stats');
     if(document.documentElement.scrollWidth>innerWidth+1)failures.push('overflow');
     if(/\.json\b|ok:|\b(true|false|null|undefined|writer|agents|board notes|not recorded)\b|source:/i.test(view.innerText))failures.push('diagnostic');
     for(const [i,c] of cards.entries()){
      const r=c.getBoundingClientRect();
      if(view.hasAttribute('data-compact')){
       c.style.setProperty('align-self','start','important');
       c.style.setProperty('height','max-content','important');
       c.style.setProperty('min-height','0','important');
       if(Math.abs(c.getBoundingClientRect().height-r.height)>1)failures.push('content height');
       c.removeAttribute('style');
      }
      for(const other of cards.slice(i+1)){
       const q=other.getBoundingClientRect();
       if(!view.hasAttribute('data-compact')&&r.top===q.top&&Math.abs(r.height-q.height)>1)failures.push('height');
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
