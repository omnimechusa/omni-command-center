"""Immutable runtime batch wire preflight. Validation only: never install/publish/run jobs."""
import hashlib,json,os,pathlib,subprocess,sys
ROOT=pathlib.Path(__file__).resolve().parents[2]
os.environ['OMNI_ARTIFACT_NODE']=str(ROOT/'node/node.exe')
os.environ.pop('NODE_OPTIONS',None);os.environ.pop('NODE_PATH',None)
from feed_guard28 import FeedGuard,FeedContractError
from contract_runtime_integrity28 import verify

def validate(header,raw):
 root=pathlib.Path(header['libraryRoot']);guard=FeedGuard(ROOT/'hub/schemas/manifest.v1.json',root);path=root/pathlib.PurePosixPath(header['path']);rule=guard.contract(header['path']);protected=guard.protected(path);before=guard.checked
 result={'path':header['path'],'bytes':len(raw),'sha256':hashlib.sha256(raw).hexdigest(),'registered':rule is not None,'protected':protected,'feedGuardChecked':False,'feedGuardOK':False,'nodePolicyOK':False,'errors':[]}
 try:guard.validate(path,raw);result['feedGuardOK']=True
 except (FeedContractError,ValueError) as error:result['errors'].append({'validator':'FeedGuard','reason':str(error)[:400]})
 result['feedGuardChecked']=guard.checked>before
 if rule is None:result.update(status='unregistered_not_a_pass',ok=False);return result
 frame=json.dumps({'path':header['path']}).encode()+b'\n'+raw
 process=subprocess.run([str(ROOT/'node/node.exe'),str(ROOT/'tools/pc28/contract_wire28.mjs')],input=frame,capture_output=True,timeout=60)
 try:node=json.loads(process.stdout)
 except ValueError:node={'ok':False,'code':'node_validator_no_result'}
 result['nodePolicyOK']=process.returncode==0 and node.get('ok') is True;result['node']=node
 if not result['nodePolicyOK']:result['errors'].append({'validator':'Node policy','reason':node.get('code','unknown_failure')})
 result['ok']=result['feedGuardOK'] and result['feedGuardChecked'] and result['nodePolicyOK'];result['status']='pass' if result['ok'] else 'failed';return result

def main():
 integrity=verify(ROOT)
 if '--verify-only' in sys.argv:print(json.dumps(integrity));return
 while True:
  line=sys.stdin.buffer.readline(65537)
  if not line:break
  if len(line)>65536:raise RuntimeError('Preflight frame header exceeds bound')
  header=json.loads(line);length=header.get('length')
  if length is None:raw=sys.stdin.buffer.read()
  else:
   if not isinstance(length,int) or not 0<=length<=32_000_000:raise RuntimeError('Preflight wire frame exceeds bound')
   raw=sys.stdin.buffer.read(length)
   if len(raw)!=length:raise RuntimeError('Truncated preflight wire frame')
  print(json.dumps(validate(header,raw)),flush=True)
  if '--batch' not in sys.argv:break
if __name__=='__main__':main()
