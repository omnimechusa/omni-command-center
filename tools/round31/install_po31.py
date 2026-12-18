"""Add descriptions to existing producers without changing output paths or schedules."""
import ast,datetime,hashlib,json,pathlib,sys
ROOT=pathlib.Path(__file__).resolve().parents[2];backup=pathlib.Path('C:/OmniAgent/local/round31/po-before')/datetime.datetime.now().strftime('%Y%m%d-%H%M%S');backup.mkdir(parents=True,exist_ok=True);proof=[]
def save(target,text):
 target=pathlib.Path(target);text=text.lstrip('\ufeff');raw=text.encode('utf-8');ast.parse(text);old=target.read_bytes()if target.exists()else b''
 if old==raw:return
 if old:(backup/target.name).write_bytes(old)
 target.write_bytes(raw);assert target.read_bytes()==raw;proof.append({'file':str(target),'before':hashlib.sha256(old).hexdigest(),'after':hashlib.sha256(raw).hexdigest()})
save('C:/OmniAgent/common/po_description31.py',(ROOT/'tools/pc31/po_description31.py').read_text(encoding='utf-8'))
target=pathlib.Path('C:/OmniAgent/leadtime/leadtime.py');text=target.read_text(encoding='utf-8-sig')
if '# R31-PO-DESCRIPTIONS' not in text:
 text=text.replace('import tempfile','import tempfile\n# R31-PO-DESCRIPTIONS\nsys.path.insert(0, "C:/OmniAgent/common")\nfrom po_description31 import describe as describe_po31, publish_index as publish_po_index31',1)
 needle='    if jobs is None or projects is None:\n        raise RuntimeError("BuildOps job directory unavailable")'
 if needle not in text:raise RuntimeError('PO pull source changed')
 text=text.replace(needle,needle+'\n    publish_po_index31(purchases, Path(path).parent.parent / "operations", now)',1)
 needle='            "po": number, "sourcePoId": row.get("id"),'
 if needle not in text:raise RuntimeError('PO row source changed')
 text=text.replace(needle,needle+'\n            **describe_po31(row),',1)
 needle='"item": po.get("desc") or ("PO " + str(number)), "po": number,'
 if needle not in text:raise RuntimeError('Lead Times item source changed')
 text=text.replace(needle,'"item": po.get("poDescriptionFull") or po.get("desc") or ("PO " + str(number)), "po": number,\n            **{k:po[k] for k in ("poDescription", "poDescriptionFull", "poLines", "poDescriptionSource", "poDescriptionMissingReason") if k in po},',1)
save(target,text)
target=pathlib.Path('C:/OmniAgent/spendwatch/sources.py');text=target.read_text(encoding='utf-8-sig')
if '# R31-PO-DESCRIPTIONS' not in text:
 pos=text.index('def normalize_po(');text=text[:pos]+'# R31-PO-DESCRIPTIONS\nimport sys as _sys31\n_sys31.path.insert(0,"C:/OmniAgent/common")\nfrom po_description31 import describe as describe_po31\n\n'+text[pos:]
 needle='        "po": po_number,'
 if needle not in text:raise RuntimeError('Spend PO source changed')
 text=text.replace(needle,needle+'\n        **describe_po31(row),',1)
save(target,text)
pathlib.Path('C:/OmniAgent/local/round31/po-deploy31.json').write_text(json.dumps({'backups':str(backup),'files':proof},indent=2));print(json.dumps({'changed':len(proof),'backups':str(backup)}))
