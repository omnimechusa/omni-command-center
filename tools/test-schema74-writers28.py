"""Actual versioned schemas + explicit PC guard; synthetic values only.

Exercises native copy2, builtin open, atomic replace and the existing production
JSON helper without importing/running its job. Nothing is deployed or sent.
"""
from pathlib import Path
import argparse,ast,copy,csv,hashlib,importlib.util,io,json,os,shutil,tempfile,uuid
from jsonschema import Draft7Validator,FormatChecker
ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('guard_schema74',ROOT/'tools/pc28/feed_guard28.py');guardmod=importlib.util.module_from_spec(spec);spec.loader.exec_module(guardmod)
def sha(value):return hashlib.sha256(value).hexdigest()
def leaves(v,path=()):
 if isinstance(v,dict):
  for k,x in v.items():yield from leaves(x,(*path,k))
 elif isinstance(v,list):
  for i,x in enumerate(v):yield from leaves(x,(*path,i))
 else:yield path,v
def assign(root,path,value):
 at=root
 for key in path[:-1]:at=at[key]
 at[path[-1]]=value
def malformed(f):
 if f['format']=='artifact':
  kind=f['wireKind']
  bad=b'<html>FAKE_NOT_IMAGE_28</html>'if kind=='image'else b'function FAKE_28( {'if kind=='javascript'else b'<main><script>const FAKE_28 = 'if kind=='html'else b'\xff\xfe\x00'
  return bad,{'kind':'malformed artifact RAW wire bytes; facts are derived inside the shared validator'}
 fixture=f['fixture'];validator=Draft7Validator(f['schema'],format_checker=FormatChecker())
 if f['format']=='json':
  for path,value in leaves(fixture):
   if not path or str(path[-1])in {'updatedAt','asOf','generatedAt','source','version','schemaVersion'}:continue
   for wrong in [None,[],{},False,'FAKE_WRONG_TYPE_28',1.25]:
    if type(value)is type(wrong):continue
    candidate=copy.deepcopy(fixture);assign(candidate,path,wrong)
    if not validator.is_valid(candidate):return json.dumps(candidate).encode(),{'kind':'wrong business field type in otherwise valid envelope','fixtureField':list(path)}
  raise AssertionError('No meaningful business-field rejection: '+f['id'])
 if f.get('semanticFormat')=='csv':
  table=list(csv.reader(io.StringIO(fixture)));table[0][-1]='FAKE_WRONG_REQUIRED_HEADER_28';out=io.StringIO(newline='');csv.writer(out,lineterminator='\n').writerows(table);candidate=out.getvalue();assert not validator.is_valid(candidate),'Renamed required CSV header accepted';return candidate.encode(),{'kind':'renamed required CSV header beyond the common period prefix; row width unchanged'}
 candidate='FAKE_INVALID_MARKUP_28'*4;assert not validator.is_valid(candidate);return candidate.encode(),{'kind':'malformed typed text/HTML'}
def valid_bytes(f):
 if f['format']=='artifact':return (ROOT/'hub/fixtures'/f['wireFixtures'][0]['fixtureFile']).read_bytes()
 return (json.dumps(f['fixture'],ensure_ascii=False,indent=1)+'\n').encode()if f['format']=='json'else f['fixture'].encode()
def main():
 global guardmod
 p=argparse.ArgumentParser();p.add_argument('--ids-file',type=Path,required=True);p.add_argument('--output',type=Path,required=True);p.add_argument('--helper-file',type=Path);p.add_argument('--guard-module',type=Path);args=p.parse_args();manifest_path=ROOT/'hub/schemas/manifest.v1.json';manifest=json.loads(manifest_path.read_text(encoding='utf-8'));wanted=set(json.loads(args.ids_file.read_text()));feeds=[f for f in [*manifest['feeds'],*(a for a in manifest.get('artifactContracts',[])if a.get('path'))]if f['path']in wanted];assert len(feeds)==74,'Original 74 exact paths, including separately typed artifacts, must all be tested'
 if args.guard_module:
  adapter=importlib.util.spec_from_file_location('schema74_guard_candidate',args.guard_module);guardmod=importlib.util.module_from_spec(adapter);adapter.loader.exec_module(guardmod)
 helper=None;helper_hash=None
 if args.helper_file:
  data=args.helper_file.read_bytes();module=ast.parse(data.decode('utf-8-sig'));node=next(n for n in module.body if isinstance(n,ast.FunctionDef)and n.name=='write');assert not node.decorator_list;scope={'Path':Path,'os':os,'json':json,'uuid':uuid};exec(compile(ast.Module(body=[node],type_ignores=[]),str(args.helper_file),'exec'),scope);helper=scope['write'];helper_hash=sha(data)
 rows=[]
 with tempfile.TemporaryDirectory(prefix='schema74-writer-')as directory:
  library=Path(directory);guard=guardmod.FeedGuard(manifest_path,library)
  for f in feeds:
   dest=library/f['path'];dest.parent.mkdir(parents=True,exist_ok=True);good=valid_bytes(f);dest.write_bytes(good);bad,negative=malformed(f);checks=[]
   for mode in ['builtin-open-wb','atomic-replace','copy2']:
    staged=library/'FAKE_BAD_STAGE_28.tmp';staged.write_bytes(bad);blocked=False
    try:
     with guard.install():
      if mode=='builtin-open-wb':
       with open(dest,'wb')as stream:stream.write(bad)
      elif mode=='atomic-replace':os.replace(staged,dest)
      else:shutil.copy2(staged,dest)
    except guardmod.FeedContractError:blocked=True
    preserved=dest.read_bytes()==good;checks.append({'method':mode,'refusedBeforeSave':blocked,'lastGoodBytesPreserved':preserved})
    if not(blocked and preserved):dest.write_bytes(good) # Restore synthetic test baseline only; keep the failed proof.
   if helper and f['format']=='json':
    blocked=False
    try:
     with guard.install():helper(dest,json.loads(bad))
    except guardmod.FeedContractError:blocked=True
    assert blocked and dest.read_bytes()==good,'Actual JSON helper escaped guard: '+f['id'];checks.append({'method':'actual installed JSON helper write/replace','refusedBeforeSave':True,'lastGoodBytesPreserved':True})
   source=library/'FAKE_GOOD_STAGE_28.tmp';source.write_bytes(good)
   with guard.install():shutil.copy2(source,dest)
   assert dest.read_bytes()==good,'Valid bytes reshaped: '+f['id']
   # Preserve an additive field wherever the declared business shape permits it.
   additive=False
   if f['format']=='json':
    validator=Draft7Validator(f['schema'],format_checker=FormatChecker());objects=[]
    def visit(v,path=()):
     if isinstance(v,dict):objects.append(path)
     if isinstance(v,dict):
      for k,x in v.items():visit(x,(*path,k))
     elif isinstance(v,list):
      for k,x in enumerate(v):visit(x,(*path,k))
    visit(f['fixture'])
    for path in objects:
     candidate=copy.deepcopy(f['fixture']);at=candidate
     for key in path:at=at[key]
     at['FAKE_ADDITIVE_28']='FAKE_KEEP_28'
     if not validator.is_valid(candidate):continue
     payload=json.dumps(candidate,ensure_ascii=False).encode()
     with guard.install():dest.write_bytes(payload)
     assert dest.read_bytes()==payload;additive=True;break
   rows.append({'id':f['id'],'path':f['path'],'status':'PASS'if all(c['refusedBeforeSave']and c['lastGoodBytesPreserved']for c in checks)else'FAIL','negative':negative,'badWriteMethods':checks,'validBytesUnchanged':True,'additiveAttributePreserved':additive,'additiveApplicability':'only where schema permits object attributes','proofKind':'synthetic malformed/valid values through actual PC guard; not live-source evidence'})
 result={'summary':{'feeds':len(rows),'pass':sum(r['status']=='PASS'for r in rows),'badWritesRefused':sum(c['refusedBeforeSave']for r in rows for c in r['badWriteMethods']),'failedMethods':sum(not(c['refusedBeforeSave']and c['lastGoodBytesPreserved'])for r in rows for c in r['badWriteMethods']),'installedHelperSHA256':helper_hash,'guardSHA256':sha((ROOT/'tools/pc28/feed_guard28.py').read_bytes()),'candidateAdapterSHA256':sha(args.guard_module.read_bytes())if args.guard_module else None,'privateCandidateOnly':bool(args.guard_module),'productionGuardEdited':False,'deployed':False,'businessValuesUsed':False},'rows':rows};args.output.parent.mkdir(parents=True,exist_ok=True);args.output.write_text(json.dumps(result,indent=2)+'\n',encoding='utf8');print(json.dumps(result['summary']))
 if result['summary']['pass']!=74:raise SystemExit(1)
if __name__=='__main__':main()
