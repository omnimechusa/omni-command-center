"""Actual existing inputs -> fixed private staging requests. No live writes."""
import ast
import datetime
import json
from pathlib import Path
import subprocess
import sys
sys.dont_write_bytecode=True
HERE=Path(__file__).resolve().parent

def main():
    root=HERE/'private'
    raw=json.loads((root/'wrapup-1/source.json').read_text(encoding='utf-8-sig'))
    co=Path.home()/'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs'
    tree=ast.parse((co/'wrapup/project-docs/newsletter-render.py.md').read_text(encoding='utf-8-sig'))
    base=next(ast.literal_eval(n.value) for n in tree.body if isinstance(n,ast.Assign) and any(isinstance(t,ast.Name) and t.id=='LISTV' for t in n.targets))
    queue=json.loads((root/'folder-queue-1/source.json').read_text())
    fk_path=co.parent.parent/'Field Information/Field Knowledge/_system/changed.json'
    scan=json.loads(fk_path.read_text(encoding='utf-8-sig')) if fk_path.is_file() else None
    inputs={'wrapup':{'input':raw,'options':{'listBase':base,'today':datetime.date.today().isoformat()}},
            'folder-queue':{'input':queue},
            'fk':{'input':{'scan':scan,'now':datetime.datetime.now(datetime.timezone.utc).isoformat()}}}
    receipts=[]
    for mode,request in inputs.items():
        relative='review-request-'+mode+'.json'
        (root/relative).write_text(json.dumps(request),encoding='utf-8')
        process=subprocess.run([sys.executable,'-B',str(HERE/'stage.py'),'--mode',mode,'--input',relative,'--run-id','actual-code-prep'],capture_output=True,text=True,timeout=35)
        if process.returncode:raise RuntimeError('private_stage_failed_'+mode)
        receipts.append(json.loads(process.stdout))
    fk=json.loads((root/'review/actual-code-prep/field-knowledge/work-plan.json').read_text())
    evidence={'scope':'actual private staging, no whole-job publication','receipts':receipts,
              'FK':{k:fk[k] for k in ['has_work','complete','blocked','reason','blockers','item_count']}}
    (HERE/'evidence/actual-private-staging.json').write_text(json.dumps(evidence,indent=2),encoding='utf-8')
    print(json.dumps({'privateArtifacts':len(receipts),'livePublications':0,'FK_has_work':fk['has_work'],'FK_complete':fk['complete']}))

if __name__=='__main__':main()
