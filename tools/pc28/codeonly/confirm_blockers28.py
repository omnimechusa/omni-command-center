"""One second bounded HR access observation; record real binding checks only."""
import contextlib
import datetime as dt
import importlib.util
import io
import json
from pathlib import Path
import shutil
import sys
sys.dont_write_bytecode=True
HERE=Path(__file__).resolve().parent

def main():
    receipt={'at':dt.datetime.now(dt.timezone.utc).isoformat(),'credentialChanges':False,'newScopeRequests':False,'businessWrites':False}
    existing=HERE/'evidence/source-blocker-confirmation.json'
    if existing.exists():raise SystemExit('STOP: bounded blocker confirmation already attempted')
    receipt['OMNI_HR']={'actualAccessAttempt':2,'previousHTTP':403,'HTTP':None,'bodyLogged':False,'stopAfterThisObservation':True}
    existing.write_text(json.dumps(receipt),encoding='utf-8')
    try:
        with contextlib.redirect_stdout(io.StringIO()),contextlib.redirect_stderr(io.StringIO()):
            spec=importlib.util.spec_from_file_location('normal_selected_site_auth','C:/AI/round28/hub/infra/provision28.py')
            m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);token=m.graph_token()
            response=m.requests.get('https://graph.microsoft.com/v1.0/sites/omnimechusa.sharepoint.com:/sites/OMNI-HR',headers={'Authorization':'Bearer '+token},params={'$select':'id'},timeout=30)
            receipt['OMNI_HR']['HTTP']=response.status_code;del token
    except Exception as error:receipt['OMNI_HR']['errorClass']=type(error).__name__
    co=Path.home()/'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs'
    workbook=co.parent.parent/'Accounting/AP/Employee Tool Purchase Assistance Program/Tool_Account_Master.xlsx'
    import io as stream,zipfile
    from workbook_draft import part_map
    with zipfile.ZipFile(stream.BytesIO(workbook.read_bytes())) as z:
        sheets=part_map({n:z.read(n) for n in ['xl/workbook.xml','xl/_rels/workbook.xml.rels']})
    receipt['workbook']={'actualObservationAt':receipt['at'],'SeparatedSheetExists':'Separated' in sheets,
                        'sofficeFoundOnPATH':shutil.which('soffice') is not None,'noSheetCreated':True}
    candidates=[Path('C:/OmniAgent/closeout/closeout_refresh.py'),Path('C:/OmniAgent/closeout/closeout_browser.js'),
       co/'gate/project-docs/BuildOps Entry & Admin/closeout_refresh.py',co/'gate/project-docs/BuildOps Entry & Admin/closeout_browser.js']
    receipt['closeoutBoundedCandidates']=[{'path':str(p),'exists':p.is_file()} for p in candidates]
    receipt['noBroadAbsenceClaim']='Only listed paths were checked; no whole-PC/global-source absence inferred.'
    existing.write_text(json.dumps(receipt,indent=2),encoding='utf-8')
    print(json.dumps({'OMNI_HR_HTTP':receipt['OMNI_HR']['HTTP'],'actualHRReadAttemptsTotal':2,'SeparatedSheetExists':receipt['workbook']['SeparatedSheetExists'],'furtherAccessRetries':0}))

if __name__=='__main__':main()
