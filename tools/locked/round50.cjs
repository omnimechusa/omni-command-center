'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=p=>fs.readFileSync(p,'utf8').replace(/\r/g,'');
const check=(p,...tokens)=>{const src=read(p);for(const t of tokens)assert(src.includes(t),p+' missing '+t)};
const ctx={window:{},esc:s=>String(s).replaceAll('<','&lt;'),todayYMD:()=>'2026-12-22'};
vm.createContext(ctx);vm.runInContext(read('cc-ui/core.js'),ctx);
ctx.CCUI=ctx.window.CCUI;
for(const [day,tone]of [['','plain'],['2026-12-21','bad'],['2026-12-22','amber'],['2026-12-29','soon'],['2026-12-30','good']])assert.equal(ctx.CCUI.dueFact(day).tone,tone);
assert.equal(ctx.CCUI.shortDate('2026-12-22'),'Tue 12/22');
assert(!ctx.CCUI.bubbles([{text:'<script>'}]).includes('<script>'));
check('cc-ui/design39.css','min-height:0!important','align-items:start!important','gap:8px!important','data-tone=opportunity','data-tone=soon','[data-x=commandClear]','forms-columns');
check('app34.js','aria-label="Pick a date"','needs-title','first seen ','CCUI.dueFact(row.due)','claude/PARKING-LOT.md','lot.has(key)');
check('app24.js','date.after(details)','CCUI.dueFact(due)','repair-approvals','repair-results','approving.has','Already recovered','return approveRepair(r,b)');
check('app35.js','Confirm skip','CCUI.dueFact(t.due)','CCMaint.cycles','data-service-cycle-fold');
check('app27.js','data-lead-select27','leadSort27','data-lead-row27','CCUI.bubbles(facts,true)');
assert(!read('app35.js').includes('V.service_checkins='));
check('app31-service.js',"key==='checkins')return ['service','reports']",'data-kind="Holiday"');
for(const file of ['cc-ui/ops.js','cc-ui/design39.js'])assert(!read(file).includes('Holiday markouts:'));
check('app17.js','service/report-photos.json','CCUI.PhotoBox','Photos not pulled yet','No photos in BuildOps','fieldPhoto1204','fieldObserver1204.observe');
check('app3.js','forms/form-flags.json','forms/pull-status.json','handleForm','CCProfiles.email','Closed jobs','openForms','data-form-job');
const forms=read('app3.js');
vm.runInContext(forms.slice(forms.indexOf('function formList('),forms.indexOf('V.construction_forms=')),ctx);
const flags=(answer,note='',question='Operating normally?',project=false,group={},override={})=>ctx.formFlags({id:'f',answers:[{question,answer,note}]},group,project,override);
assert.equal(flags('Pass','no leaks found').length,0);
assert.equal(flags('Fail')[0].tone,'amber');
assert.equal(flags('No','','Equipment safe after gas leak?')[0].tone,'bad');
assert.equal(flags('Yes','burning smell')[0].tone,'bad');
assert.equal(flags('Yes','recommend maintenance','',true,{repair:true,activeAgreement:false}).length,0);
assert.equal(flags('Yes','recommend maintenance','',false,{oneOff:true,activeAgreement:false})[0].tone,'opportunity');
assert.equal(flags('Yes','recommend maintenance','',false,{repair:true,activeAgreement:true}).length,0);
assert.equal(flags('Fail','','',false,{},{f:{level:'clear'}}).length,0);
assert.equal(flags('Pass','','',false,{},{f:{level:'red',reason:'Safety',quote:'Exact'}})[0].text,'Safety — Exact');
check('cc-ui/finance.js','Last good ','rebuild failed:','Projected Q','pays by ','r.unpaid===true&&r.date<today','None due this week','manager-marker','Paid year to date','Paid quarter to date');
assert(!read('cc-ui/finance.js').includes('<progress'));
for(const who of ['lucas.barker','josh.beggs']){
 const p=JSON.parse(read('boards/people/'+who+'@omnimechusa.com.json'));
 assert.equal(p.finance,false);assert(!p.tabs.bonus&&!p.tabs.finance);
}
for(const id of 'ABCDEFGHIJKLM')check('RULES.md','- R50-'+id+' |');
require('node:child_process').execFileSync('python',['-B','-c',String.raw`
import sys, json, ast, tempfile
from pathlib import Path
from datetime import datetime,timedelta
from zoneinfo import ZoneInfo
from collections import Counter
root=Path('C:/OmniAgent')
def functions(p,names):
    tree=ast.parse(Path(p).read_text('utf-8-sig'))
    for fn in tree.body:
        if isinstance(fn,ast.FunctionDef) and fn.name in names:
            exec(compile(ast.Module([fn],type_ignores=[]),str(p),'exec'),globals())
PT=ZoneInfo('America/Los_Angeles')
functions('tools/pc27/buildops_ui.py',('epoch','iso','name','dept','calendar_extras'))
class BO:
    def get(self,*a,**kw):return 200,dict(items=[],totalCount=0)
event=dict(name='holiday',plannedStartTimeUTC='2026-12-24T16:00:00Z',plannedEndTimeUTC='2026-12-25T00:00:00Z',employeeId='p',departmentId='c')
employees=[dict(id=p,name=p) for p in ['p','q','o']]
visits=[dict(people=[dict(id='q')],department='Commercial Service',scheduled_local='2026-11-'+str(d).zfill(2)) for d in [2,9,16,23]]
result=calendar_extras(BO(),dict(manDays=[],visits=[],nonVisitEvents=[event,event,dict(event,employeeId='q',departmentId='office'),dict(event,employeeId='o',departmentId='office')]),employees,{'c':'Commercial Construction','office':'Office/Overhead'},visits,datetime(2026,12,20))
assert {k:[e['name'] for e in v]for k,v in result['nonBillable'].items()}=={'Construction':['p'],'Service':['q']}
functions('tools/pc24.py',['merge_parking'])
stamp=lambda:'test'
class Memory:
    def __init__(self):self.docs={'a':{'title':'old'}};self.writes=0
    def exists(self):return True
    def read_bytes(self):return json.dumps(dict(docs=self.docs)).encode()
    def with_suffix(self,s):return self
    def write_text(self,s,encoding):
        self.next=json.loads(s);self.docs['a']['title']='tap'
    def replace(self,path):self.docs=self.next['docs'];self.writes+=1
path=Memory();old=json.loads(path.read_bytes())
assert merge_parking(path,old,{'docs':{'a':{'title':'generated'},'b':{'title':'insert'}}})
assert path.docs=={'a':{'title':'tap'},'b':{'title':'insert'}}
assert not merge_parking(path,old,old) and path.writes==1
if (root/'incidents/repair_requests.py').exists():
    sys.path.insert(0,str(root/'incidents'))
    from repair_requests import receipt,parse
    row=dict(system='reply-drafts-morning',source='dayplan',firstSeen='2026-12-22T14:00:00Z')
    e=dict(job='reply-drafts-midday',status='done',at='2026-12-22T21:00:00Z')
    now=parse('2026-12-22T23:00:00Z')
    assert receipt(row,[e],now)
    for bad in [dict(e,partial=True),dict(e,at=row['firstSeen']),dict(e,status='failed'),dict(e,job='unrelated')]:assert not receipt(row,[bad],now)
    functions(root/'finance-data/commissions43.py',['workbook'])
    class Folder:
        def __init__(self,n):self.n=n
        def iterdir(self):return [Path('RULES.md')]*self.n
    assert workbook(Folder(1),'RULES.md','period').name=='RULES.md'
    for n in [0,2]:
        try:workbook(Folder(n),'RULES.md','period')
        except ValueError as e:assert 'period' in str(e)
        else:raise AssertionError('ambiguous or missing workbook')
    for p,tokens in [('finance-data/payouts.py',['failure(name,error)','incomplete reconciliation']),('manager-kpis/manager_kpis.py',['GC moved the date','Proposal email','BuildOps CRM Proposal Sent','Proposal PDF','Follow-up sent_date']),('maint/pull.py',['def photo_index','checkedVisitIds','report-photos.json']),('private/buildops-forms40/forms_refresh.py',['Partial inventory','Submitted answers missing']),('runner/src/cloud_claim_schema28.py',['occurrence_not_bound_to_scheduled_date','request_expired_or_future']),('runner/src/qualification.py',['actual_claude_coverage','qualified_pipeline_code_changed_requires_new_substantive_review'])]:
        s=(root/p).read_text('utf8')
        assert all(t in s for t in tokens),p
`],{stdio:'inherit'});
console.log('Round 50 card, routing, source, receipt and concurrent edit checks passed.');
