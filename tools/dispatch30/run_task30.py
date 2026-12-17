"""Hidden task entry; R30 only. Private status contains no job bodies or secrets."""
# OMNI-SYNCED-IO-BOOTSTRAP-v1: scoped filesystem policy; args/exit remain native.
if __name__ == "__main__":
    import runpy as _omni_guard_runpy28
    _omni_guard_runpy28.run_path("C:/OmniAgent/common/synced_io_bootstrap.py")["guard_entrypoint"](__file__)
from pathlib import Path
import json,sys
base=Path(__file__).resolve().parent
vendor=base/'vendor30'
if vendor.is_dir():sys.path.insert(0,str(vendor))
from engine30 import Engine,load_config
from host import now

def main():
    try:
        results=Engine(load_config(base/'config.json')).tick('scheduled')
        status={'at':now(),'status':'completed','counts':[len(rows) for rows in results]};code=0
    except Exception as error:
        status={'at':now(),'status':'blocked','errorType':type(error).__name__,'morning_click':'Inspect the private R30 state and correct the named input; no sign-in or admin prompt was attempted.'};code=1
    (base/'last-task30-status.private.json').write_text(json.dumps(status,indent=2),encoding='utf-8')
    return code

if __name__=='__main__':sys.exit(main())
