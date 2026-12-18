"""Advance all deployed shell references together for an independently shipped piece."""
import json,pathlib,re,sys
root=pathlib.Path(__file__).resolve().parents[2]
version=int(sys.argv[1]);previous=json.loads((root/'version.json').read_text())['version']
if version!=previous+1:raise ValueError('Each shipped piece advances exactly one integer build')
for name in ['index.html','sw.js','manifest.json','manifest.webmanifest','cc/lib/ccv.js','app17.js','lib/update25.js','tools/test-round25.cjs']:
 file=root/name
 if not file.exists():continue
 text=file.read_text(encoding='utf-8');text=text.replace('?v='+str(previous),'?v='+str(version)).replace('omni-cc-v'+str(previous),'omni-cc-v'+str(version))
 if name=='sw.js':text=text.replace('const VERSION = '+str(previous),'const VERSION = '+str(version))
 if name=='index.html':text=text.replace('class="build-version">v'+str(previous)+'<','class="build-version">v'+str(version)+'<')
 if name=='cc/lib/ccv.js':text=text.replace('const VER="'+str(previous)+'"','const VER="'+str(version)+'"')
 if name=='lib/update25.js':text=text.replace('const BUILD='+str(previous),'const BUILD='+str(version))
 if name=='tools/test-round25.cjs':text=text.replace('assert.equal(current,'+str(previous)+')','assert.equal(current,'+str(version)+')')
 file.write_text(text,encoding='utf-8')
 package=json.loads((root/'package.json').read_text());package['version']='0.0.'+str(version);(root/'package.json').write_text(json.dumps(package,indent=2)+'\n')
 (root/'version.json').write_text(json.dumps({'version':version,'shell':'omni-cc-v'+str(version)})+'\n')
print('Shell references advanced',previous,'to',version)
