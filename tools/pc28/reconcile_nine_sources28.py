"""Fixed nine-code-source promotion, using only whitelisted public runtime config."""
import json,pathlib,subprocess,sys
from mirror_phone_reader28 import AZ,NODE,URI,QUERY
if __name__=='__main__':
 if len(sys.argv)!=2 or sys.argv[1] not in ['--prepare','--apply']:raise SystemExit('Choose --prepare or --apply for the nine reviewed CODE sources')
 cfg=subprocess.run([AZ,'rest','--method','post','--uri',URI,'--query',QUERY,'-o','json','--only-show-errors'],capture_output=True,text=True,timeout=90)
 if cfg.returncode:raise SystemExit('Public runtime config lookup failed; auth diagnostics suppressed')
 result=subprocess.run([NODE,str(pathlib.Path(__file__).with_suffix('.mjs')),sys.argv[1]],input=json.dumps(json.loads(cfg.stdout)),capture_output=True,text=True,timeout=300)
 for line in (result.stdout+'\n'+result.stderr).splitlines():
  if line.startswith('{'):print(line)
 raise SystemExit(result.returncode)
