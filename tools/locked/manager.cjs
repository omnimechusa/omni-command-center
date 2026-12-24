'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const checks={
 'app34.js':['data-runner-login','runner?.state===','--login','salesTiming'],
 'app21.js':['Manager KPIs','publishDate(B.updatedAt'],
 'app3.js':['age>8','not refreshed since','publishDate(R.asOf'],
 'cc/jobboard/view.js':['Data as of'],
 'app35.js':['salesTiming'],
 'cc-ui/finance.js':['manager-kpis.json','CCProfiles.stable(epoch)','privateOwner','managerCutoff','Time to quote','Time to propose','Cutoff needed'],
 'app31-results.js':['managerCutoff'],
 'cc-ui/design39.css':['--grade:var(--neon39)','--grade:var(--good39)','--grade:var(--attention39)','--grade:var(--problem39)']
};
for(const [file,terms] of Object.entries(checks))for(const term of terms)assert(read(file).includes(term),file+' '+term);
const pc='C:/OmniAgent/manager-kpis/manager_kpis.py';
if(fs.existsSync(pc)){
 const result=require('node:child_process').spawnSync('python',['-B','-c',String.raw`
from manager_kpis import *
from unittest.mock import patch
w=dt('2026-12-23T10:30:00-08:00')
assert week(w)==w and week(w-timedelta(seconds=1))==w-7*DAY
assert business(date(2026,12,18),2)==date(2026,12,22)
assert ahead(date(2026,12,18),date(2026,12,22))==2
p={'markers':[]}
mark(p,'unchecked',[row('excluded',None,'')]);assert not p['markers']
mark(p,'ratio',[row('yes',True,''),row('no',False,''),row('excluded',None,'')])
assert p['markers'][0]['score']==50
def frame(hour,assigned):
 return dict(at=f'2026-12-21T{hour}:00:00-08:00',rows={str(i):dict(job=str(i),day='2026-12-22',tech=['x'] if assigned else [],time='2026-12-22T08:00:00-08:00',created=('2026-12-22T06:00:00-08:00' if i==2 else f'2026-12-21T{h}:00:00-08:00'),emergency=i==2) for i,h in enumerate([11,14,11])})
p={'markers':[]}
scheduling({'snapshots':[frame(12,False),frame(17,True)]},p,w-7*DAY,w)
assert (p['markers'][0]['n'],p['markers'][0]['d'])==(1,2)
bid={'due':'2026-12-22','date_moves':[dict(due='2026-12-17',by='office',moved_at='2026-12-18')]}
assert deadline(bid,w)=='2026-12-17'
bid['date_moves'][0]['by']='gc'
assert deadline(bid,w)=='2026-12-22' and deadline(bid,w-6*DAY)=='2026-12-22'
assert [len(expect[p]) for p in ('Jack','Tim')]==[7,6]
assert STORE.parent.name=='Omni Board Private'
text=Path(sys.modules['manager_kpis'].__file__).read_text()
for part in ['visits','quotes','images','Submitted','originalNumber','clocked_start','dateOfPurchase','DueDate','receivedSource','discovery','sentAt','billing','pct>.9','login','--check-login','history']:assert part.lower() in text.lower(),part
runner=(LOCAL/'runner.py').read_text('utf8')
for part in ['browser_sources','merge_field_reports','incompleteHarvest','publish_good','--publish-only','--check-login']:assert part in runner
`],{cwd:path.dirname(pc),encoding:'utf8'});
 assert.equal(result.status,0,result.stderr);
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
   await page.waitForFunction(()=>window.CCUI?.salesTiming);
   const result=await page.evaluate(async()=>{
    await window.CCBoot33;
    const people=[90,80,70,69,null].map((score,i)=>({name:'Fixture '+i,key:'k'+i,role:'Role',pending:['Waiting'],markers:score===null?[]:[{title:'Checked',n:score,d:100,score,rows:[{label:'Evidence',ok:true,detail:'Example'}]}]}));
    const data={people,history:[{end:'2026-01-01',scores:{k0:55}}],rules:[],timing:{service:[{days:2,owner:'Example',period:0}],construction:[]},cutoffs:[{job:'001',name:'Example'}]};
    const oldFetch=window.fetch,oldG=g;let calls=0;
    g=async(path)=>{calls++;if(path!=='/me/drive/root:/Omni%20Board%20Private/manager-kpis.json?$select=id,content.downloadUrl')return {};return {'@microsoft.graph.downloadUrl':'https://fixture-my.sharepoint.com/demo'}};
    window.fetch=async()=>new Response(JSON.stringify(data));
    const node=document.createElement('div');node.innerHTML=await V.bonus_managers();
    document.querySelector('#view').replaceChildren(node);
    const tags=[...node.querySelectorAll('.manager-score')].map(x=>x.dataset.grade).filter(Boolean);
    const tile=await CCUI.salesTiming('service');
    const good=node.querySelectorAll('.manager-person').length===5&&[...node.querySelectorAll('.manager-person h3')].every((h,i)=>h.textContent==='Fixture '+i)&&node.querySelectorAll('progress').length===0&&node.querySelectorAll('.finance-number56').length===5&&node.querySelectorAll('.manager-person table').length>=5&&node.textContent.includes('Cutoff needed')&&node.innerText.includes('Still to come')&&!tile.includes('Example')&&tile.includes('median');
    window.fetch=oldFetch;
    const p=CCTeams21.profile(Object.keys(CCTeams21.people)[0]);CCProfiles.set(p,p.email);
    const before=calls;
    const denied=!(await V.bonus_managers())&&!(await CCUI.salesTiming('service'))&&before===calls;
    g=oldG;
    return {tags,good,denied};
   });
   assert.deepEqual(result,{tags:['neon','green','amber','red'],good:true,denied:true});
   await page.close();
  }
 }finally{await browser.close();}
 console.log('PASS owner-only scores, grades, drill-downs, incomplete weeks and timing tiles at both widths');
})().catch(e=>{console.error(e);process.exitCode=1});
