// Same-capture original Python pure-function oracle. No producer/auth import.
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {classReportRows,parseClassRows,dateRange,periodPlan} from '../hub/src/jobs/qbo-legacy/pl-class.mjs';
import {allFieldDiff} from '../hub/src/jobs/comparison.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
const python=String.raw`import ast,json,sys,re,os
from pathlib import Path
from types import SimpleNamespace
v=json.load(sys.stdin);text=Path(v['pcSource']).read_text(encoding='utf-8-sig');tree=ast.parse(text)
allowed={'num','indent','parse'};constants={'SECTIONS','SUMMARY','ACCT'}
nodes=[n for n in tree.body if isinstance(n,ast.FunctionDef) and n.name in allowed or isinstance(n,ast.Assign) and any(isinstance(t,ast.Name) and t.id in constants for t in n.targets)]
ns={'re':re,'os':os};exec(compile(ast.Module(body=nodes,type_ignores=[]),'actual_pc_pure_pl_parser','exec'),ns)
accounts={str(a['Id']):a for a in v['accounts']};out=[]
for entry in v['reports']:
 report=entry['report'];columns=[]
 for c in report.get('Columns',{}).get('Column',[])[1:]:
  title=str(c.get('ColTitle') or next((m.get('Value','') for m in c.get('MetaData',[]) if m.get('Name')=='ColKey'),'')).strip()
  columns.append('Total' if title.lower()=='total' else title)
 rows=[]
 def append(cells,level):
  if not cells:return
  label=str(cells[0].get('value',''));ident=cells[0].get('id')
  if ident and not ns['ACCT'].match(label):
   account=accounts.get(str(ident))
   if account is None:raise RuntimeError('missing_source_account')
   if account.get('AcctNum'):label=str(account['AcctNum'])+' '+label
  values=[cells[i+1].get('value') if len(cells)>i+1 else None for i in range(len(columns))]
  rows.append({'label':label,'values':values,'indent':level})
 def walk(node,level=0):
  append(node.get('Header',{}).get('ColData'),level);append(node.get('ColData'),level)
  children=node.get('Row',node.get('Rows',{}).get('Row',[]))
  for child in children:walk(child,level+1)
  append(node.get('Summary',{}).get('ColData'),level)
 walk(report.get('Rows',{}))
 cell=lambda value,level=0:SimpleNamespace(value=value,alignment=SimpleNamespace(indent=level))
 grid=[[cell(entry['dateRange'])]+[cell(None)for _ in columns],[cell(None)]+[cell(c)for c in columns]]
 grid.extend([[cell(row['label'],row['indent'])]+[cell(x)for x in row['values']]for row in rows])
 sheet=SimpleNamespace(iter_rows=lambda:iter(grid));ns['openpyxl']=SimpleNamespace(load_workbook=lambda *a,**k:SimpleNamespace(worksheets=[sheet]));parsed=ns['parse']('same-captured-source-in-memory')
 out.append({'key':entry['key'],'transport':{'columns':columns,'rows':rows},'parsed':parsed})
print(json.dumps(out))`;
try{
 const [manifestFile,expectedSHA,output,...extra]=process.argv.slice(2);if(!manifestFile||!output||extra.length||!/^[a-f0-9]{64}$/.test(expectedSHA??''))throw Error('invalid_oracle_arguments');const root=fileURLToPath(new URL('../',import.meta.url)),destination=path.resolve(output),rel=path.relative(root,destination);if(!rel||!rel.startsWith('..')&&!path.isAbsolute(rel))throw Error('oracle_output_must_be_private');
 const mb=await fs.readFile(manifestFile);if(sha(mb)!==expectedSHA)throw Error('manifest_digest_mismatch');const manifest=JSON.parse(mb),dir=path.dirname(path.resolve(manifestFile));
 const get=async name=>{const item=manifest.artifacts.find(a=>a.name===name);if(!item)throw Error('capture_item_missing');const b=await fs.readFile(path.join(dir,name));if(b.length!==item.bytes||sha(b)!==item.sha256)throw Error('capture_item_digest');return JSON.parse(b);};
 const raw=await get('raw-qbo-reports.json'),context=await get('source-context.json'),periods=periodPlan(context.today),reports=[];
 for(const [i,r]of raw.reports.entries())if(r.name==='ProfitAndLoss'&&r.params.summarize_column_by==='Classes'){
  const header=r.value.Header,key=Object.entries(periods).find(([,p])=>p.start===header.StartPeriod&&p.end===header.EndPeriod)?.[0]??'additional_class_report_'+i;reports.push({key,report:r.value,dateRange:dateRange(header.StartPeriod,header.EndPeriod)});
 }
 const pcSource='C:/OmniAgent/finance-data/plclass.py',pcBytes=await fs.readFile(pcSource),processResult=spawnSync(process.platform==='win32'?'python':'python3',['-B','-c',python],{input:JSON.stringify({pcSource,reports,accounts:raw.entities.Account}),encoding:'utf8',timeout:30000,maxBuffer:64*1024*1024});if(processResult.status!==0)throw Error('original_python_pure_oracle_failed');const oracle=JSON.parse(processResult.stdout),rows=[];
 for(const entry of reports){const actual=oracle.find(x=>x.key===entry.key),transport=classReportRows(entry.report,raw.entities.Account),candidate=parseClassRows({...transport,dateRange:entry.dateRange}),transportDifferences=allFieldDiff(actual.transport,transport),parserDifferences=allFieldDiff(actual.parsed,candidate);rows.push({key:entry.key,signedZeroDiagnostics:{originalPythonClassesMinusTotalIsNegativeZero:Object.is(actual.parsed.check.classesMinusTotal,-0),candidateClassesMinusTotalIsNegativeZero:Object.is(candidate.check.classesMinusTotal,-0)},transportExact:transportDifferences.length===0,transportDifferences,parserExact:parserDifferences.length===0,parserDifferences,originalPython:actual.parsed,candidate});}
 const summary={classReportsCompared:rows.length,transportExact:rows.filter(r=>r.transportExact).length,parserExact:rows.filter(r=>r.parserExact).length,parserFieldDifferences:rows.reduce((n,r)=>n+r.parserDifferences.length,0),originalPythonSourceSHA256:sha(pcBytes),normalizedOrIgnoredFields:0,networkCalls:0,producerImports:0,sourceDatesAltered:false};await fs.writeFile(destination,JSON.stringify({manifestSHA256:expectedSHA,summary,rows},null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(summary));
}catch(error){console.error(JSON.stringify({error:error.code==='EEXIST'?'private_result_exists':/^[a-z_]+$/.test(error.message)?error.message:'offline_oracle_failed',networkCalls:0}));process.exitCode=1;}
