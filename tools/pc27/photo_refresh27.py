"""One existing photo-pull pass, with sends, self-update and archive moves disabled.

Uses the existing signed-in BuildOps runner and read-only catalog/report calls.
No task, credential, historical file, or BuildOps record is changed.
"""
import importlib.util,os,sys,json
from contextlib import redirect_stdout,redirect_stderr
import io
from datetime import datetime,timezone
from pathlib import Path

def check_login(home=None):
    """Boolean session check only; no pull, credentials, sends or shared status writes."""
    home=Path(home or Path(os.environ['LOCALAPPDATA'])/'OmniJobBoard')
    sys.path.insert(0,str(home))
    result={'checkedAt':datetime.now(timezone.utc).isoformat(),'ok':False,'needsSignIn':False}
    try:
        with redirect_stdout(io.StringIO()),redirect_stderr(io.StringIO()):
            spec=importlib.util.spec_from_file_location('photo_login_existing27',home/'photo_pull.py')
            module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
            from playwright.sync_api import sync_playwright
            # Existing helper normally closes processes and deletes profile locks.
            # A busy profile is a blocker for this read-only check.
            previous=module.R.free_profile
            module.R.free_profile=lambda:None
            try:
                with sync_playwright() as browser:
                    ctx=module.R.open_ctx(browser,headless=True)
                    try:
                        ctx.add_init_script((home/'tools/hook.js').read_text(encoding='utf-8'))
                        pg=ctx.new_page()
                        pg.goto('https://live.buildops.com/project',wait_until='domcontentloaded',timeout=45000)
                        pg.wait_for_timeout(12000)
                        result['ok']=bool(pg.evaluate(module.R.HAS_TOKEN))
                        signed_out='/login' in pg.url.lower() or '/signin' in pg.url.lower() or bool(pg.locator('input[type="password"]').count())
                        result['needsSignIn']=not result['ok'] and signed_out
                        result['reason']='Existing session available' if result['ok'] else ('Stored runner signed out; owner login required' if signed_out else 'Session unavailable or inconclusive; no login attempted')
                    finally:ctx.close()
            finally:module.R.free_profile=previous
    except Exception as error:
        result['reason']='Session check unavailable: '+type(error).__name__
    return result

def run():
    home=Path(os.environ['LOCALAPPDATA'])/'OmniJobBoard'
    sys.path.insert(0,str(home))
    spec=importlib.util.spec_from_file_location('photo_refresh_existing27',home/'photo_pull.py')
    module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
    result={'checkedAt':datetime.now(timezone.utc).isoformat(),'source':'BuildOps photo pull / stored runner browser','writer':'Existing Omni BuildOps photo pull','needsSignIn':False,'ok':False}
    def notification(subject,body,*args,**kwargs):
        result['needsSignIn']='BuildOps is signed out' in body
        result['reason']='The stored BuildOps runner browser is signed out; no new photos were downloaded. Tom must run runner.py --login and sign in once.' if result['needsSignIn'] else 'The photo writer reported an incomplete pull; inspect its private local log.'
        print(result['reason']);print('R27: notification kept in local log; no mail sent')
    module.R.send_mail=notification
    module.self_update=lambda:None
    module.backfill=lambda *args,**kwargs:print('R27: historical backfill/moves skipped; source files preserved')
    module._rmdir_quiet=lambda *args,**kwargs:None
    previous=sys.argv
    try:
        sys.argv=[str(home/'photo_pull.py')]
        module.main();result['ok']='reason' not in result
    finally:
        sys.argv=previous
        target=Path.home()/'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs/boards/field/source-status27.json'
        target.parent.mkdir(parents=True,exist_ok=True)
        target.write_text(json.dumps(result,indent=2),encoding='utf-8')
    return 0 if result['ok'] else 2

if __name__=='__main__':
    try:
        if '--check-login' in sys.argv:
            result=check_login();print(json.dumps(result));sys.exit(0 if result['ok'] else 2)
        sys.exit(run())
    except Exception as error:
        print('Photo refresh did not complete: '+type(error).__name__)
        sys.exit(1)
