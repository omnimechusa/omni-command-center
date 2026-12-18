"""Preserve the existing Graph adapter through both end-of-run resync paths.
Pure AST regression first; backup and exact two-call patch only on --apply.
Never invokes the production job, Outlook, Graph, filing or BuildOps.
"""
import argparse,ast,copy,datetime as dt,hashlib,json,pathlib,sys,types

def candidate(raw):
    old=b'resync(True, [])';new=b'resync(True, [], outlook=ol)'
    if raw.count(old)==0 and raw.count(new)==2:return raw
    if raw.count(old)!=2:raise RuntimeError('Source changed; refusing a blind patch')
    return raw.replace(old,new)

def exercise(raw,has_bid):
    tree=ast.parse(raw);main=next(n for n in tree.body if isinstance(n,ast.FunctionDef) and n.name=='main')
    calls=[];writes=[]
    folder=types.SimpleNamespace(Name='fixture folder',EntryID='fixture-only')
    outlook=types.SimpleNamespace(ok=True,renamed=set(),looks_sent=lambda b:False,live_folder=lambda who,b:folder)
    bid={'section':'active','estimator':'tom','due':(dt.date.today()-dt.timedelta(days=1)).isoformat(),'title':'fixture job'}
    def resync(apply,excludes,outlook=None):calls.append(outlook);return 777
    def forbidden():raise AssertionError('An injected Graph adapter must never create a new Outlook COM adapter')
    ns={'dt':dt,'sys':types.SimpleNamespace(argv=['advance.py','--apply']),'DRY_RUN':False,'Outlook':forbidden,'END_OF_DAY_HOUR':17,'PEOPLE':{'tom':{}},'next_business_day':lambda today:today+dt.timedelta(days=1),'load':lambda name:{'docs':{'fixture':copy.deepcopy(bid)} if has_bid and name=='bids' else {}},'gc_fixed':lambda b:False,'log':lambda *a:None,'resync':resync,'utc':lambda:dt.datetime.now(dt.timezone.utc).isoformat(),'todo_snapshot':lambda:{},'restyle':lambda name,date:name,'record_move':lambda *a:None,'todo_reschedule':lambda *a:0,'calendar_move':lambda *a:None,'save':lambda *a:writes.append(a),'traceback':types.SimpleNamespace(format_exc=lambda:'fixture failure')}
    exec(compile(ast.Module(body=[main],type_ignores=[]),'<isolated real main AST>','exec'),ns)
    result=ns['main'](outlook)
    if calls!=[outlook]:raise AssertionError('End-of-job resync lost the existing adapter')
    if has_bid and result!=0:raise AssertionError('Fixture end-of-job path failed')
    if not has_bid and result!=777:raise AssertionError('Fixture no-bid return path changed')
    return {'path':'rolled' if has_bid else 'no-roll','sameAdapter':True,'networkCalls':0,'productionWrites':0}

def main():
    parser=argparse.ArgumentParser();parser.add_argument('--source',default='C:/OmniAgent/bidboard/advance.py');parser.add_argument('--apply',action='store_true');args=parser.parse_args()
    source=pathlib.Path(args.source).resolve();raw=source.read_bytes();new=candidate(raw)
    tests=[exercise(new,False),exercise(new,True)]
    result={'tests':tests,'sourceSHA256Before':hashlib.sha256(raw).hexdigest(),'sourceSHA256After':hashlib.sha256(new).hexdigest(),'changed':new!=raw,'applied':False}
    if args.apply and new!=raw:
        backup=pathlib.Path('C:/OmniAgent/round28-backups');backup.mkdir(parents=True,exist_ok=True)
        target=backup/('advance.before-'+dt.datetime.now(dt.timezone.utc).strftime('%Y%m%dT%H%M%SZ')+'.py');target.write_bytes(raw)
        if source.read_bytes()!=raw:raise RuntimeError('Source changed during verification; no patch applied')
        source.write_bytes(new)
        if source.read_bytes()!=new:raise RuntimeError('Source patch read-back mismatch')
        result.update(applied=True,backup=str(target))
    print(json.dumps(result,indent=2))

if __name__=='__main__':main()
