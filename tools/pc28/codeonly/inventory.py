"""Read bounded existing procedure/backstop sources; save metadata only in repo."""
import ast
import copy
import datetime
import hashlib
import io
import json
from pathlib import Path
import re
import shutil
import sys
import zipfile
import xml.etree.ElementTree as ET
sys.dont_write_bytecode=True
HERE=Path(__file__).resolve().parent
CO=Path.home()/'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs'

def describe(path):
    raw=path.read_bytes()
    if len(raw)>2_000_000:raise ValueError('bounded_inventory_source_too_large')
    return {'path':str(path),'bytes':len(raw),'sha256':hashlib.sha256(raw).hexdigest()}

def main():
    parser=Path('C:/OmniAgent/shifts/fallback_gates28.py');tree=ast.parse(parser.read_text(encoding='utf-8-sig'))
    ns={'DAY':dict(zip(['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],range(7))),'re':re,'copy':copy,'hashlib':hashlib}
    nodes=[n for n in tree.body if isinstance(n,ast.FunctionDef) and n.name in {'day_rule','parse_rules'}]
    exec(compile(ast.Module(body=nodes,type_ignores=[]),str(parser),'exec'),ns)
    rules=CO/'gate/procedures/shift-rules.txt';config=ns['parse_rules'](rules.read_text(encoding='utf-8-sig'))
    procedures=[];roster=[]
    for row in config['jobs']:
        path=CO/row['procedure']
        if not path.is_file():raise ValueError('actual_JOB_LIST_procedure_missing')
        procedures.append(describe(path))
        roster.append({k:row[k] for k in ['job','shift','dayRule','procedure','order','suborder']})
    fixed=['C:/OmniAgent/foldersync/folder_sync.py','C:/OmniAgent/foldersync/foldersync_upload.py',
           'C:/OmniAgent/toolsync/toolsync_preflight.py','C:/OmniAgent/bidboard/scan.py','C:/OmniAgent/bidboard/advance.py',
           'C:/OmniAgent/fieldknowledge/fk_changed_scan.py','C:/OmniAgent/lucasfiling/lucas_filing.py',
           'C:/OmniAgent/runner/src/lucas_pipeline.py']
    legacy=[describe(Path(p)) if Path(p).is_file() else {'path':p,'exists':False} for p in fixed]
    docs=[]
    for project in ['Tool Purchasing App Build','BuildOps Entry & Admin','Proposal Engine']:
        for path in sorted((CO/'gate/project-docs'/project).glob('*')):
            if path.is_file():docs.append(describe(path))
    for path in sorted((CO/'wrapup/project-docs').glob('*')):
        if path.is_file():docs.append(describe(path))
    workbook=Path.home()/'Omni Mechanical Inc/OmniMech - Documents/Accounting/AP/Employee Tool Purchase Assistance Program/Tool_Account_Master.xlsx'
    from workbook_draft import draft_workbook,part_map,NS
    raw=workbook.read_bytes();out,check=draft_workbook(raw,{'changed':False})
    with zipfile.ZipFile(io.BytesIO(raw)) as z:
        parts={n:z.read(n) for n in z.namelist()};sheets=part_map(parts)
        root=ET.fromstring(parts[sheets['Accounts']])
        names=[ET.fromstring(v).attrib.get('name') for n,v in parts.items() if n.startswith('xl/tables/') and n.endswith('.xml')]
        validations=[{'sqref':v.get('sqref'),'formula':v.findtext('m:formula1',None,NS)} for v in root.findall('m:dataValidations/m:dataValidation',NS)]
    evidence={'at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'liveWrites':False,
       'rules':describe(rules),'jobListSHA256':config['jobListSHA256'],'shifts':config['shifts'],'rosterCount':len(roster),'roster':roster,
       'procedures':list({p['path']:p for p in procedures}.values()),'legacyBackstops':legacy,'projectDocs':docs,
       'employeeWorkbook':{**describe(workbook),'sheets':list(sheets),'tableNames':names,'AccountsValidation':validations,
                          'SeparatedSheetExists':'Separated' in sheets,'noChangeOriginalBytesExact':out==raw,
                          'accountsFormulaCells':len(root.findall('.//m:f',NS)),'externalRecalcAvailable':shutil.which('soffice') is not None,
                          'actualEmployeeSyncMatchedRuns':0}}
    target=HERE/'evidence/source-inventory.json';target.write_text(json.dumps(evidence,indent=2),encoding='utf-8')
    print(json.dumps({'roster':len(roster),'procedures':len(evidence['procedures']),'legacySources':len(legacy),
                      'workbookNoChangeBytesExact':out==raw,'SeparatedSheetExists':'Separated' in sheets}))

if __name__=='__main__':main()
