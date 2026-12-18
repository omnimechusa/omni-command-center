"""Check a published piece against exact git blobs, never assume a push is live."""
import hashlib,json,pathlib,subprocess,sys,datetime,urllib.request
commit=sys.argv[1];files=sys.argv[2:]or['version.json','index.html','app31-shell.js','app31-results.js'];proof=[]
for name in files:
 expected=subprocess.run(['git','show',commit+':'+name],capture_output=True,check=True).stdout
 request=urllib.request.Request('https://omnimechusa.github.io/omni-command-center/'+name+'?verify31='+commit,headers={'Cache-Control':'no-cache'})
 with urllib.request.urlopen(request,timeout=60)as response:actual=response.read();status=response.status
 proof.append({'file':name,'http':status,'matchesRelease':actual==expected,'sha256':hashlib.sha256(actual).hexdigest()})
result={'at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'commit':commit,'checks':proof};path=pathlib.Path('C:/OmniAgent/local/round31/live-'+commit[:8]+'.json');path.write_text(json.dumps(result,indent=2));print(json.dumps(result));sys.exit(0 if all(r['matchesRelease']for r in proof)else 1)
