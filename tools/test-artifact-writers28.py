"""FAKE wire bytes through real PC hooks and the same Node policy as Hub."""
from pathlib import Path
import argparse,importlib.util,json,hashlib,os,shutil,tempfile
R=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('artifact_pc_guard28',R/'tools/pc28/feed_guard28.py');guardmod=importlib.util.module_from_spec(spec);spec.loader.exec_module(guardmod)
def invalid(rule,path):
 kind=rule['wireKind']
 if kind=='image':return b'<html><body>FAKE_HTML_AS_IMAGE_28</body></html>'
 if kind=='html'or path.endswith('.html.txt'):return b'<main><script>const FAKE_28 = '
 if kind=='javascript'or path.endswith(('.js.txt','.js')):return b'function FAKE_28( {'
 if path.endswith('.css.txt'):return b'.FAKE_28 { color:'
 if path.endswith(('.json','.json.txt')):return b'{"FAKE_28":'
 if path.endswith('.csv'):return b'A,B\nonly_one_field\n'
 return b'\xff\xfe\x00'
def main():
 p=argparse.ArgumentParser();p.add_argument('--output',type=Path,required=True);args=p.parse_args();manifest=R/'hub/schemas/manifest.v1.json';m=json.loads(manifest.read_text());rows=[]
 with tempfile.TemporaryDirectory(prefix='artifact-writers28-')as temp:
  root=Path(temp);guard=guardmod.FeedGuard(manifest,root)
  for rule in m['artifactContracts']:
   for fixture in rule['wireFixtures']:
    rel=fixture['samplePath'];target=root/rel;target.parent.mkdir(parents=True,exist_ok=True);good=(R/'hub/fixtures'/fixture['fixtureFile']).read_bytes();bad=invalid(rule,rel);target.write_bytes(good);methods=[]
    for method in ['builtin-open','atomic-replace','native-copy2']:
     incoming=root/'FAKE_SOURCE_28.tmp';incoming.write_bytes(bad);refused=False
     try:
      with guard.install():
       if method=='builtin-open':
        with open(target,'wb')as f:f.write(bad)
       elif method=='atomic-replace':os.replace(incoming,target)
       else:shutil.copy2(incoming,target)
     except guardmod.FeedContractError:refused=True
     assert refused,(rule['id'],method);assert target.read_bytes()==good,'Last good artifact changed'
     methods.append({'method':method,'refusedBeforeSave':True,'lastGoodPreserved':True})
    source=root/'FAKE_VALID_28.tmp';source.write_bytes(good)
    with guard.install():shutil.copy2(source,target)
    assert target.read_bytes()==good,'Actual file was replaced by derived facts or rewritten bytes'
    rows.append({'id':rule['id'],'fixture':fixture['fixtureFile'],'status':'PASS','methods':methods,'validWireSHA256':hashlib.sha256(good).hexdigest(),'validWireBytesUnchanged':True,'fakeSourceOnly':True})
    args.output.parent.mkdir(parents=True,exist_ok=True);args.output.write_text(json.dumps({'rows':rows,'inProgress':True},indent=2)+'\n',encoding='utf8')
    if len(rows)%4==0:print(json.dumps({'artifactWriterFixturesPassed':len(rows),'badWritesRefused':3*len(rows)}),flush=True)
 summary={'artifactContracts':len(m['artifactContracts']),'fakeWireFixtures':len(rows),'pass':len(rows),'badWritesRefused':3*len(rows),'failedMethods':0,'factsWrittenAsFilePayload':False,'businessOutputsChanged':False,'broadlyDeployed':False,'guardSHA256':hashlib.sha256((R/'tools/pc28/feed_guard28.py').read_bytes()).hexdigest()};args.output.write_text(json.dumps({'summary':summary,'rows':rows},indent=2)+'\n',encoding='utf8');print(json.dumps(summary),flush=True)
if __name__=='__main__':main()
