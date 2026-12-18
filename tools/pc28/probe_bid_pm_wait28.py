"""Read-only Windows wait metadata for the two independently identified Bid PM threads.

No process-memory dump, credential access, privilege adjustment, process control,
task run, mail or browser action. Object names are deliberately not serialized.
"""
import ctypes,datetime,json,pathlib
from ctypes import wintypes as w

class Lock(ctypes.Structure):
 _fields_=[('name',w.WCHAR*128),('timeout',ctypes.c_longlong),('alertable',w.BOOL)]
class Thread(ctypes.Structure):
 _fields_=[('pid',w.DWORD),('tid',w.DWORD),('waitTime',w.DWORD),('switches',w.DWORD)]
class Detail(ctypes.Union):
 _fields_=[('lock',Lock),('thread',Thread)]
class Node(ctypes.Structure):
 _fields_=[('kind',w.DWORD),('status',w.DWORD),('detail',Detail)]

def main():
 api=ctypes.WinDLL('advapi32',use_last_error=True);api.OpenThreadWaitChainSession.argtypes=[w.DWORD,ctypes.c_void_p];api.OpenThreadWaitChainSession.restype=w.HANDLE;api.CloseThreadWaitChainSession.argtypes=[w.HANDLE];api.GetThreadWaitChain.argtypes=[w.HANDLE,ctypes.c_size_t,w.DWORD,w.DWORD,ctypes.POINTER(w.DWORD),ctypes.POINTER(Node),ctypes.POINTER(w.BOOL)];api.GetThreadWaitChain.restype=w.BOOL
 kinds={1:'CriticalSection',2:'SendMessage',3:'Mutex',4:'ALPC',5:'COM',6:'ThreadWait',7:'ProcessWait',8:'Thread',9:'COMActivation',10:'Unknown'};statuses={1:'NoAccess',2:'Running',3:'Blocked',4:'PidOnly',5:'PidOnlyRpcss',6:'Owned',7:'NotOwned',8:'Abandoned',9:'Unknown',10:'Error'}
 # Register only local COM metadata callbacks, as documented for WCT. No target injection.
 ole=ctypes.WinDLL('ole32');api.RegisterWaitChainCOMCallback.argtypes=[ctypes.c_void_p,ctypes.c_void_p]
 callbacks=False
 try:api.RegisterWaitChainCOMCallback(ctypes.cast(ole.CoGetCallState,ctypes.c_void_p),ctypes.cast(ole.CoGetActivationState,ctypes.c_void_p));callbacks=True
 except AttributeError:pass
 session=api.OpenThreadWaitChainSession(0,None)
 if not session:raise ctypes.WinError(ctypes.get_last_error())
 result={'at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'readOnly':True,'privilegeAdjusted':False,'processMemoryRead':False,'objectNamesPersisted':False,'COMMetadataCallbacks':callbacks,'nodeStructBytes':ctypes.sizeof(Node),'threads':[]}
 try:
  for pid,tid in [(43424,46512),(39800,48584)]:
   nodes=(Node*16)();count=w.DWORD(16);cycle=w.BOOL(False);okay=api.GetThreadWaitChain(session,0,7,tid,ctypes.byref(count),nodes,ctypes.byref(cycle));row={'expectedProcessId':pid,'threadId':tid,'ok':bool(okay),'cycle':bool(cycle.value),'nodes':[]}
   if not okay:row['win32Error']=ctypes.get_last_error()
   else:
    for node in nodes[:min(count.value,16)]:
     item={'type':kinds.get(node.kind,str(node.kind)),'status':statuses.get(node.status,str(node.status))}
     if node.kind==8:item.update(processId=node.detail.thread.pid,threadId=node.detail.thread.tid,waitTime=node.detail.thread.waitTime)
     row['nodes'].append(item)
   result['threads'].append(row)
 finally:api.CloseThreadWaitChainSession(session)
 out=pathlib.Path('C:/OmniAgent/local/bid-pm-diagnosis28');out.mkdir(parents=True,exist_ok=True);path=out/'wait-chain.json';path.write_text(json.dumps(result,indent=2)+'\n',encoding='utf-8');print(json.dumps(result))

if __name__=='__main__':main()
