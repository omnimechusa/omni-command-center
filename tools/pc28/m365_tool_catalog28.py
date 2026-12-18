"""At most TWO ToolSearch metadata queries through normal claude mcp serve.

No model, Bash/Edit/Agent, Routine action, private API or connector tool is called.
"""
import datetime,hashlib,json,pathlib,queue,re,subprocess,threading,time
ROOT=pathlib.Path('C:/OmniAgent/local/m365-catalog28')

def main():
 ROOT.mkdir(parents=True,exist_ok=True);summary_path=ROOT/'status.json'
 if summary_path.exists():raise RuntimeError('Prior catalog status exists; do not replay two-query budget silently')
 auth_run=subprocess.run(['claude','auth','status'],capture_output=True,text=True,encoding='utf-8',errors='replace',timeout=20)
 if auth_run.returncode:raise RuntimeError('Normal authenticated CLI status unavailable')
 auth=json.loads(auth_run.stdout);principal=str(auth.get('email') or '').casefold();state={'at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'transport':'normal authenticated claude mcp serve stdio','expectedAccount':'engineering@omnimechusa.com','principalMatchesEngineering':principal=='engineering@omnimechusa.com','authMethod':auth.get('authMethod'),'modelSessionsStarted':0,'connectorToolsCalled':0,'connectorWrites':0,'privateAPIRequests':0,'routineActions':0,'queries':[],'maxQueries':2,'authContentsLogged':False,'status':'initializing'}
 if not state['principalMatchesEngineering'] or auth.get('loggedIn') is not True or auth.get('authMethod')!='claude.ai':
  state['status']='account_not_expected_no_search';summary_path.write_text(json.dumps(state,indent=2)+'\n',encoding='utf-8');print(json.dumps(state));return
 cwd=ROOT/'empty';cwd.mkdir(exist_ok=True);proc=subprocess.Popen(['claude','mcp','serve'],cwd=cwd,stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.PIPE,creationflags=subprocess.CREATE_NO_WINDOW);messages=queue.Queue();stderr=[0];request_id=0
 def read():
  for line in iter(proc.stdout.readline,b''):
   try:messages.put(json.loads(line.decode('utf-8')))
   except (UnicodeError,ValueError):pass
  messages.put(None)
 def errors():
  for _ in iter(proc.stderr.readline,b''):stderr[0]+=1
 threading.Thread(target=read,daemon=True).start();threading.Thread(target=errors,daemon=True).start()
 def send(method,params,notification=False):
  nonlocal request_id
  request_id+=1;identity=request_id;payload={'jsonrpc':'2.0','method':method,'params':params}
  if not notification:payload['id']=identity
  proc.stdin.write((json.dumps(payload,separators=(',',':'))+'\n').encode());proc.stdin.flush()
  if notification:return
  end=time.monotonic()+45
  while time.monotonic()<end:
   item=messages.get(timeout=max(.1,end-time.monotonic()))
   if item is None:raise RuntimeError('Owned metadata server closed')
   if item.get('id')==identity:return item
  raise RuntimeError('Metadata response timeout')
 def project(envelope):
  result=envelope.get('result',{});raw=json.dumps(envelope);tools=[];texts=[]
  def walk(value):
   if isinstance(value,dict):
    if isinstance(value.get('name'),str) and ('inputSchema' in value or 'description' in value):tools.append({'name':value['name'],'description':str(value.get('description',''))[:600],'inputSchema':value.get('inputSchema'),'annotations':value.get('annotations')})
    for key,item in value.items():
     if key=='text' and isinstance(item,str):
      safe=re.sub(r'https?://\S+','[url]',item);safe=re.sub(r'(?i)(Bearer\s+\S+|sk-ant-\S+|(?:access_token|refresh_token|client_secret)\s*[:=]\s*\S+)','[redacted]',safe);texts.append(safe[:1800])
      try:walk(json.loads(item))
      except ValueError:pass
     elif isinstance(item,(dict,list)):walk(item)
   elif isinstance(value,list):
    for item in value:walk(item)
  walk(result)
  return {'isError':bool(envelope.get('error') or result.get('isError')),'responseSHA256':hashlib.sha256(raw.encode()).hexdigest(),'responseChars':len(raw),'metadataTools':tools[:10],'textMetadata':texts[:3],'connectorCallsPerformed':0}
 try:
  initialized=send('initialize',{'protocolVersion':'2024-11-05','capabilities':{},'clientInfo':{'name':'m365-connector-metadata-only28','version':'1.0.0'}})
  if 'error' in initialized:raise RuntimeError('MCP initialization refused')
  state['serverInfo']=initialized.get('result',{}).get('serverInfo');send('notifications/initialized',{},True)
  for query in ['+microsoft365 sharepoint','sharepoint']:
   if len(state['queries'])>=2:raise RuntimeError('Metadata query bound reached')
   entry={'query':query,'tool':'ToolSearch','max_results':5,'startedAt':datetime.datetime.now(datetime.timezone.utc).isoformat()};state['queries'].append(entry);summary_path.write_text(json.dumps(state,indent=2)+'\n',encoding='utf-8')
   entry.update(project(send('tools/call',{'name':'ToolSearch','arguments':{'query':query,'max_results':5}})));entry['completedAt']=datetime.datetime.now(datetime.timezone.utc).isoformat();summary_path.write_text(json.dumps(state,indent=2)+'\n',encoding='utf-8');print(json.dumps({'queryNumber':len(state['queries']),'metadataTools':len(entry['metadataTools']),'isError':entry['isError'],'connectorCalls':0}),flush=True)
  state['status']='metadata_search_complete';state['connectedSharePointToolNames']=[t['name'] for q in state['queries'] for t in q.get('metadataTools',[]) if re.search('sharepoint|microsoft.?365',t['name']+' '+t.get('description',''),re.I)]
 except Exception as error:state['status']='metadata_search_incomplete';state['errorType']=type(error).__name__
 finally:
  try:proc.stdin.close()
  except OSError:pass
  try:proc.wait(timeout=8)
  except subprocess.TimeoutExpired:proc.terminate();proc.wait(timeout=5)
  state.update(ownedMetadataServerPID=proc.pid,ownedMetadataServerStopped=proc.poll() is not None,stderrLines=stderr[0],completedAt=datetime.datetime.now(datetime.timezone.utc).isoformat(),connectorWriteCapabilityNotExecutedOrProven=True);summary_path.write_text(json.dumps(state,indent=2)+'\n',encoding='utf-8')
 print(json.dumps({'status':state['status'],'queries':len(state['queries']),'connectedSharePointToolNames':state.get('connectedSharePointToolNames',[]),'modelSessions':0,'connectorCalls':0,'evidence':str(summary_path)}))

if __name__=='__main__':main()
