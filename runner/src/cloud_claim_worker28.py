"""Broker-only helper. No task firing, model, business job, or local CO journal I/O."""
import argparse,ctypes,datetime as dt,importlib,json,os,sys,time
from pathlib import Path
sys.dont_write_bytecode=True
from cloud_claim_broker28 import Broker
from cloud_claim_sign28 import ReceiptSigner
from storage import lock,atomic,encoded
CONFIG=Path('C:/OmniAgent/runner/cloud-claims28.json')
STATE=Path('C:/OmniAgent/local/cloud-claim-worker28.json')
def parent_alive(pid):
    if not pid:return True
    if os.name!='nt':
        try:os.kill(pid,0);return True
        except ProcessLookupError:return False
    kernel=ctypes.windll.kernel32;kernel.OpenProcess.restype=ctypes.c_void_p
    handle=kernel.OpenProcess(0x1000,False,pid)
    if not handle:return False
    try:
        code=ctypes.c_ulong();return bool(kernel.GetExitCodeProcess(ctypes.c_void_p(handle),ctypes.byref(code))) and code.value==259
    finally:kernel.CloseHandle(ctypes.c_void_p(handle))
def build(config):
    module=importlib.import_module('cloud_claim_transport28')
    if Path(module.__file__).resolve()!=Path(__file__).with_name('cloud_claim_transport28.py').resolve():raise RuntimeError('transport_module_not_installed_fixed_path')
    transport=module.make_broker_transport(config);signer=ReceiptSigner()
    return Broker(config,transport,signer.sign,signer.verify)
def main():
    parser=argparse.ArgumentParser();parser.add_argument('--once',action='store_true');parser.add_argument('--parent',type=int);parser.add_argument('--stop-file',type=Path);parser.add_argument('--config',type=Path,default=CONFIG);args=parser.parse_args()
    if args.config.resolve()!=CONFIG.resolve() and not args.config.resolve().is_relative_to(Path('C:/OmniAgent/runner/_test').resolve()):raise ValueError('config_path_not_fixed_or_private_proof')
    if args.stop_file and not args.stop_file.resolve().is_relative_to(Path('C:/OmniAgent/runner/claim-control28').resolve()):raise ValueError('stop_file_not_private_control_path')
    try:
        with lock(Path('C:/OmniAgent/runner/locks/cloud-claim-broker28.lock'),timeout=.1):
            broker=None;first=True
            while True:
                stopping=bool(args.stop_file and args.stop_file.exists())
                if not first and not parent_alive(args.parent) and not stopping:break
                first=False
                try:
                    config=json.loads(args.config.read_text(encoding='utf-8-sig'))
                    if not config.get('enabled'):return 0
                    if broker is None:broker=build(config)
                    result=broker.tick();status={'checkedAtUTC':dt.datetime.now(dt.timezone.utc).isoformat(),'status':result['status'],'processed':result['processed'],'rejected':result['rejected'],
                        'requestRoot':broker.root+'/requests','receiptRoot':broker.root+'/receipts','taskDefinitionChanges':False,'businessJobsInvoked':0,'localCOJournalWrites':0,'pid':os.getpid()}
                    atomic(STATE,encoded(status))
                except Exception as error:
                    atomic(STATE,encoded({'checkedAtUTC':dt.datetime.now(dt.timezone.utc).isoformat(),'status':'blocked','errorType':type(error).__name__,'sourceFixNeeded':True,'taskDefinitionChanges':False,'pid':os.getpid()}))
                    broker=None
                if args.once or args.stop_file and args.stop_file.exists():break
                for _ in range(15):
                    if not parent_alive(args.parent) or args.stop_file and args.stop_file.exists():break
                    time.sleep(1)
                # A cooperative stop gets one final tick on the next cycle;
                # an idle watcher also gets its initial tick after parent exit.
        return 0
    except TimeoutError:return 0 # A previous helper owns the broker, not a second consumer.
if __name__=='__main__':raise SystemExit(main())
