"""Prepare reviewable shared candidates. Never changes the live SYNC tree."""
from pathlib import Path
import json,argparse,sys
parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--dry-run',action='store_true');args=parser.parse_args()
if args.dry_run:
 print('WOULD read the shared tools source/catalog; prepare workspace-only tools.txt, native-tools21.txt, catalog.json and deletion candidates; live SYNC unchanged')
 sys.exit(0)
root=Path(__file__).resolve().parents[1]
out=root/'shared21/boards/cc'
(out/'code/addons').mkdir(parents=True,exist_ok=True)
source=Path.home()/'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs/boards/cc'
s=(source/'code/addons/tools.txt').read_text(encoding='utf-8-sig')
s=s.replace('const PE="https://claude.ai/artifact/1KjFibJnA9wChDTxSX54yH";','')
lines=s.splitlines()
lines=[line for line in lines if not any('{id:"'+key+'",name:' in line for key in ['proposal','catalog','quotes']) or 'const prior=new Map' in line]
s='\n'.join(lines)+'\n'
s=s.replace(',full:PE,',',').replace('"Proposal Engine › Gas to Electric Codes"','"HPWH Sizer > Codes"').replace('"Proposal Engine › Rebates"','"Shared incentives feed"')
s=s.replace(',{id:"proposal",name:"Proposal",page:"runtime"}','')
s=s.replace('TOOLS=shared.map(x=>','TOOLS=shared.filter(x=>!["proposal","catalog","quotes"].includes(x.id)).map(x=>')
s=s.replace("Everything on the Proposal Engine's Tools tab. Calculators run right here; the rest open their page or start a chat.",'Shared calculators and references for everyone. Each tool uses the board styling.')
s=s.replace('native-tools17.txt','native-tools21.txt')
needle="const styles=[...document.querySelectorAll('style')].map(n=>n.textContent).join('\\n');"
s=s.replace(needle,needle+"\n   const identity=String(C.st?.me?.mail||C.st?.user?.email||'').toLowerCase(),profile=C.st?.boardProfile||C.profile||{};\n   const owner=identity==='tcm@omnimechusa.com',userRoot=profile.dataRoot;\n   if(!owner&&!['lucas','josh','jack','tim'].includes(userRoot))throw Error('Configure this teammate own board identity before opening tools.');")
s=s.replace('drive:C.DRIVE,','drive:C.DRIVE,userRoot:owner?null:userRoot,')
start=s.index("  document.addEventListener('load', event => {")
end=s.index('  }, true);',start)+len('  }, true);')
s=s[:start]+s[end:]
(out/'code/addons/tools.txt').write_text(s,encoding='utf-8')
bundle='\n'.join((root/p).read_text(encoding='utf-8') for p in ['lib/tool-shell21.js','lib/incentives21.js','lib/native-tools.js'])
(out/'code/addons/native-tools21.txt').write_text(bundle,encoding='utf-8')
rows=json.loads((source/'tools/catalog.json').read_text(encoding='utf-8-sig'))
rows=[r for r in rows if r['id'] not in ['proposal','catalog','quotes']]
if not any(r['id']=='loadcalc' for r in rows):rows.append({'id':'loadcalc','name':'Omni Design Load','page':'boards/loadcalc/index.html','what':'Native room-by-room engineering review. HeatWise remains available for legacy parity.'})
for row in rows:
 if row['id']=='rebates':row['page']='boards/rebates/index.html';row.pop('full',None)
 if row.get('full','').endswith('1KjFibJnA9wChDTxSX54yH'):row.pop('full',None)
(out/'tools/catalog.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
(root/'shared21/delete-candidates.json').write_text(json.dumps({'reason':'Retired tool pages; proposal/catalog.json is DATA and excluded.','candidates':['boards/cc/apptools/round11/proposal.html','boards/cc/tools/catalog/','boards/cc/tools/quotes/'],'delete':False},indent=2),encoding='utf-8')
print('Prepared shared tools.txt, one native shell bundle, catalog and deletion candidates. No live shared files changed.')
