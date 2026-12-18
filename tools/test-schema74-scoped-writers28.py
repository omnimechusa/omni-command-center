"""Meaningful bad-business-field refusals for newly declared scoped/first-write data."""
from pathlib import Path
import json,importlib.util,tempfile,os,shutil,hashlib,argparse
R=Path(__file__).resolve().parents[1]
def module(name,file):
 spec=importlib.util.spec_from_file_location(name,file);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);return m
def main():
 parser=argparse.ArgumentParser();parser.add_argument('--output',type=Path,required=True);args=parser.parse_args()
 helper=module('schema74_matrix_helpers',R/'tools/test-schema74-writers28.py');guardmod=module('schema74_scoped_guard',R/'tools/pc28/feed_guard28.py')
 manifest=R/'hub/schemas/manifest.v1.json';m=json.loads(manifest.read_text(encoding='utf8'))
 rules=[f for f in m['feeds']if 'firstwrite28'in f.get('schemaFile','')or'lastreplies-optional28'in f.get('schemaFile','')or f['id']=='ideas-next-batch-input']+m['patterns'];rows=[]
 with tempfile.TemporaryDirectory(prefix='schema74-scoped-')as temp:
  library=Path(temp);guard=guardmod.FeedGuard(manifest,library)
  for rule in rules:
   rel=rule.get('path',rule.get('pathPattern')).replace('{profileRoot}','people/schema74-fake@omnimechusa.com').replace('{date}','2099-01-01').replace('{project}','FAKE_PROJECT_28')
   f={**rule,'path':rel};target=library/rel;target.parent.mkdir(parents=True,exist_ok=True);good=helper.valid_bytes(f);bad,negative=helper.malformed(f);target.write_bytes(good);checks=[]
   for method in ['builtin-open','atomic-replace','native-copy2']:
    candidate=library/'FAKE_CANDIDATE_28.tmp';candidate.write_bytes(bad);refused=False
    try:
     with guard.install():
      if method=='builtin-open':
       with open(target,'wb')as stream:stream.write(bad)
      elif method=='atomic-replace':os.replace(candidate,target)
      else:shutil.copy2(candidate,target)
    except guardmod.FeedContractError:refused=True
    assert refused,(rule['id'],method);assert target.read_bytes()==good,'Last good bytes changed'
    checks.append({'method':method,'badWriteRefusedBeforeSave':True,'lastGoodPreserved':True})
   source=library/'FAKE_VALID_28.tmp';source.write_bytes(good)
   with guard.install():shutil.copy2(source,target)
   assert target.read_bytes()==good
   rows.append({'id':rule['id'],'status':'PASS','negativeKind':negative['kind'],'checks':checks,'validBytesUnchanged':True,'proofKind':'synthetic business-field mutation through actual PC guard; no private GET claim'})
 summary={'contracts':len(rows),'pass':len(rows),'badWritesRefused':3*len(rows),'failedMethods':0,'guardSHA256':hashlib.sha256((R/'tools/pc28/feed_guard28.py').read_bytes()).hexdigest(),'productionFilesChanged':False,'deployed':False}
 args.output.parent.mkdir(parents=True,exist_ok=True);args.output.write_text(json.dumps({'summary':summary,'rows':rows},indent=2)+'\n',encoding='utf8');print(json.dumps(summary))
if __name__=='__main__':main()
