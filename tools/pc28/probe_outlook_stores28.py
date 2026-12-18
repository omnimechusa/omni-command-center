"""Attach-only classic Outlook store probe. Never Dispatch a ProgID/start/quit.

Independent binding routes: current GetActiveObject and existing ROT objects.
No mail contents, sending, store attach/detach, UI interaction or credentials.
"""
import argparse,datetime,hashlib,json,pathlib
import pythoncom
import win32com.client

TARGETS=[r'C:\Users\Tom Mitchell\OneDrive - Omni Mechanical Inc\Documents\Outlook Files\archive.pst',r'C:\Users\Tom Mitchell\OneDrive - Omni Mechanical Inc\Documents - OMNI-HR\Tom Personal\archive.pst']

def main():
    parser=argparse.ArgumentParser();parser.add_argument('--route',choices=['active','rot'],required=True);args=parser.parse_args()
    result={'atUtc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'route':args.route,'readOnly':True,'activationRequested':False,'completed':False,'stores':[],'errors':[],'targets':{p:'UNKNOWN' for p in TARGETS}}
    pythoncom.CoInitialize()
    try:
        if args.route=='active':app=win32com.client.GetActiveObject('Outlook.Application')
        else:
            rot=pythoncom.GetRunningObjectTable();enum=rot.EnumRunning();context=pythoncom.CreateBindCtx(0);app=None;count=0;matches=0
            while count<256:
                entries=enum.Next(1)
                if not entries:break
                count+=1;moniker=entries[0]
                try:name=moniker.GetDisplayName(context,None)
                except pythoncom.com_error:continue
                if 'outlook' not in name.lower() and '0006f03a-0000-0000-c000-000000000046' not in name.lower():continue
                matches+=1
                # Wrap only an existing registered object; never create Outlook.
                obj=win32com.client.Dispatch(rot.GetObject(moniker).QueryInterface(pythoncom.IID_IDispatch))
                candidate=getattr(obj,'Application',obj)
                if hasattr(candidate,'GetNamespace'):app=candidate;break
            result.update(rotObjectsExamined=count,outlookROTMatches=matches)
            if app is None:raise RuntimeError('No accessible existing Outlook application object in current ROT; no activation attempted.')
        namespace=app.GetNamespace('MAPI');result['storeCount']=namespace.Stores.Count
        for index in range(1,min(namespace.Stores.Count,200)+1):
            store=namespace.Stores.Item(index)
            if not store.IsDataFileStore:continue
            path=store.FilePath
            target=next((p for p in TARGETS if p.casefold()==path.casefold()),None)
            if target:
                result['stores'].append({'path':path,'displayName':store.DisplayName,'storeIdSHA256':hashlib.sha256(store.StoreID.encode()).hexdigest()});result['targets'][target]='ATTACHED'
        for target,status in result['targets'].items():
            if status=='UNKNOWN':result['targets'][target]='NOT_ATTACHED_IN_ENUMERATED_CLASSIC_SESSION'
        result['completed']=True
    except Exception as error:
        result['errors'].append({'type':type(error).__name__,'hresult':getattr(error,'hresult',None),'message':str(error)[:500]})
    finally:pythoncom.CoUninitialize()
    out=pathlib.Path('C:/OmniAgent/local/mail-archive28');out.mkdir(parents=True,exist_ok=True)
    path=out/('stores-'+args.route+'-'+datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%dT%H%M%SZ')+'.json');path.write_text(json.dumps(result,indent=2)+'\n',encoding='utf-8')
    print(json.dumps({'evidence':str(path),**result}))

if __name__=='__main__':main()
