"""Whitelisted public app config -> selected-site exact-script maintenance client."""
import json,pathlib,subprocess,sys
AZ='C:/Program Files/Microsoft SDKs/Azure/CLI2/wbin/az.cmd'
NODE='C:/Users/Tom Mitchell/AppData/Local/npm-cache/_npx/ebaba8b9e55fd0a9/node_modules/node/bin/node.exe'
URI='https://management.azure.com/subscriptions/a358fd12-8a53-4524-821d-76f5b8298a78/resourceGroups/rg-omni-hub/providers/Microsoft.Web/sites/omni-hub-f6df4a/slots/staging/config/appsettings/list?api-version=2023-12-01'
QUERY='properties.{HUB_KEY_VAULT_URL:HUB_KEY_VAULT_URL,HUB_GRAPH_KEY_ID:HUB_GRAPH_KEY_ID,HUB_GRAPH_CERT_SHA256:HUB_GRAPH_CERT_SHA256,HUB_DRIVE_ID:HUB_DRIVE_ID}'
def main():
 if any(x not in ['--inspect','--mirror'] for x in sys.argv[1:]) or len(sys.argv)!=2:raise SystemExit('Choose --inspect or --mirror for the one fixed authorized code path')
 cfg=subprocess.run([AZ,'rest','--method','post','--uri',URI,'--query',QUERY,'--output','json','--only-show-errors'],capture_output=True,text=True,timeout=90)
 if cfg.returncode:raise SystemExit('Public runtime configuration lookup failed; auth diagnostics suppressed')
 value=json.loads(cfg.stdout)
 if not all(value.values()):raise SystemExit('Required public selected-site config missing')
 command=[NODE,str(pathlib.Path(__file__).with_suffix('.mjs')),sys.argv[1]]
 result=subprocess.run(command,input=json.dumps(value),text=True,capture_output=True,timeout=150)
 for line in result.stdout.splitlines():
  if line.startswith('{'):print(line)
 for line in result.stderr.splitlines():
  if line.startswith('{'):print(line,file=sys.stderr)
 raise SystemExit(result.returncode)
if __name__=='__main__':main()
