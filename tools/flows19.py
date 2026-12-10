"""Round 19 surgical flow transforms. Inputs/backups stay outside Git; no tokens or send actions."""
from copy import deepcopy

SITE='https://omnimechusa.sharepoint.com/sites/OmniMech'
BASE='/Shared Documents/Open Construction Projects/Claude outputs'
FAILURE_FILE='/sites/OmniMech'+BASE+'/boards/cc/flow-failures.json'
PEOPLE=('Jack','Josh','Lucas','Tim','Liz','Crew','Paul','Dillon','Brian','Kaydin','Quentin','Roland','Justin')

def clean_definition(value):
 value=deepcopy(value)
 def walk(x):
  if isinstance(x,dict):
   if x.get('type') in ('OpenApiConnection','OpenApiConnectionWebhook'):x.get('inputs',{}).pop('authentication',None)
   for child in x.values():walk(child)
  elif isinstance(x,list):
   for child in x:walk(child)
 walk(value)
 return value

def action(connector,operation,params,after=None):
 return {'type':'OpenApiConnection','inputs':{'host':{'apiId':'/providers/Microsoft.PowerApps/apis/'+connector,'connectionName':connector,'operationId':operation},'parameters':params},'runAfter':after or {}}

def sp_http(method,uri,body=None,headers=None,after=None):
 p={'dataset':SITE,'parameters/method':method,'parameters/uri':uri,'parameters/headers':{'Accept':'application/json;odata=nometadata',**(headers or {})}}
 if body is not None:p['parameters/body']=body
 return action('shared_sharepointonline','HttpRequest',p,after)

def json_body(name):
 return "@if(contains(string(body('"+name+"')),'$content'),json(base64ToString(body('"+name+"')?['$content'])),json(string(body('"+name+"'))))"

def failure_export(definition,name):
 d=deepcopy(definition)
 if 'Work19' in d['actions']:raise ValueError('Already transformed; fetch and review before reapplying')
 old=d['actions'];d['actions']={
  'Initialize_export19':{'type':'InitializeVariable','inputs':{'variables':[{'name':'exported19','type':'boolean','value':False}]},'runAfter':{}},
  'Work19':{'type':'Scope','actions':old,'runAfter':{'Initialize_export19':['Succeeded']}}}
 uri="_api/web/GetFileByServerRelativeUrl('"+FAILURE_FILE+"')"
 retry={
  'Failure_etag19':sp_http('GET',uri+'?$select=ETag'),
  'Failure_read19':sp_http('GET',uri+'/$value',after={'Failure_etag19':['Succeeded']}),
  'Failure_json19':{'type':'Compose','inputs':json_body('Failure_read19'),'runAfter':{'Failure_read19':['Succeeded']}},
  'Failure_merge19':{'type':'Compose','inputs':"@setProperty(setProperty(outputs('Failure_json19'),'updatedAt',utcNow()),'docs',setProperty(coalesce(outputs('Failure_json19')?['docs'],json('{}')),concat(workflow()?['name'],':',workflow()?['run']?['name']),outputs('Failure_record19')))",'runAfter':{'Failure_json19':['Succeeded']}},
  'Failure_write19':sp_http('POST',uri+'/$value',"@string(outputs('Failure_merge19'))",{'X-HTTP-Method':'PUT','IF-MATCH':"@body('Failure_etag19')?['ETag']",'Content-Type':'application/json'}, {'Failure_merge19':['Succeeded']}),
  'Failure_saved19':{'type':'SetVariable','inputs':{'name':'exported19','value':True},'runAfter':{'Failure_write19':['Succeeded']}},
  'Failure_retry19':{'type':'Wait','inputs':{'interval':{'count':1,'unit':'Second'}},'runAfter':{'Failure_write19':['Failed','TimedOut']}}}
 d['actions']['Failure_export19']={'type':'Scope','runAfter':{'Work19':['Failed','TimedOut']},'actions':{
  'Failure_steps19':{'type':'Query','inputs':{'from':"@result('Work19')",'where':"@or(equals(item()?['status'],'Failed'),equals(item()?['status'],'TimedOut'))"},'runAfter':{}},
  'Failure_codes19':{'type':'Select','inputs':{'from':"@body('Failure_steps19')",'select':{'action':"@item()?['name']",'status':"@item()?['status']",'code':"@coalesce(item()?['error']?['code'],item()?['code'],'ActionFailed')"}},'runAfter':{'Failure_steps19':['Succeeded']}},
  'Failure_record19':{'type':'Compose','inputs':{'flowName':name,'runId':"@workflow()?['run']?['name']",'at':'@utcNow()','cause':"@concat('Failed work actions: ',string(body('Failure_codes19')))",'error':"@string(body('Failure_codes19'))"},'runAfter':{'Failure_codes19':['Succeeded']}},
  'Failure_upsert19':{'type':'Until','expression':"@equals(variables('exported19'),true)",'limit':{'count':5,'timeout':'PT2M'},'actions':retry,'runAfter':{'Failure_record19':['Succeeded']}}}}
 d['actions']['Propagate_failure19']={'type':'Terminate','inputs':{'runStatus':'Failed','runError':{'code':'WorkFailed','message':'Work19 failed; sanitized details exported to flow-failures.json.'}},'runAfter':{'Failure_export19':['Succeeded']}}
 return clean_definition(d)

def reply_flow(definition):
 d=deepcopy(definition);old=d['actions']
 legacy_loop=deepcopy(old['Apply_to_each']);legacy_loop['runAfter']={}
 legacy={'Apply_to_each':legacy_loop,'Delete_file':deepcopy(old['Delete_file'])}
 receipt={'requestId':"@outputs('Compose')?['requestId']",'status':'drafted','draftId':"@body('Create_reply19')?['id']",'at':'@utcNow()','mailbox':'tcm@omnimechusa.com'}
 reply={
  'Create_reply19':action('shared_office365','HttpRequest',{'Uri':"@concat('https://graph.microsoft.com/v1.0/me/messages/',encodeUriComponent(outputs('Compose')?['messageId']),if(equals(outputs('Compose')?['kind'],'replyAll'),'/createReplyAll','/createReply'))",'Method':'POST','Body':'{}','ContentType':'application/json'}),
  'Reply_body19':{'type':'Compose','inputs':{'body':{'contentType':'HTML','content':"@concat(outputs('Compose')?['bodyHtml'],body('Create_reply19')?['body']?['content'])"}},'runAfter':{'Create_reply19':['Succeeded']}},
  'Save_reply19':action('shared_office365','HttpRequest',{'Uri':"@concat('https://graph.microsoft.com/v1.0/me/messages/',encodeUriComponent(body('Create_reply19')?['id']))",'Method':'PATCH','Body':"@string(outputs('Reply_body19'))",'ContentType':'application/json'},{'Reply_body19':['Succeeded']}),
  'Receipt19':action('shared_sharepointonline','CreateFile',{'dataset':SITE,'folderPath':BASE+'/boards/cc/mail-receipts','name':"@concat(outputs('Compose')?['requestId'],'.json')",'body':"@string(outputs('Reply_receipt19'))"},{'Reply_receipt19':['Succeeded']}),
  'Reply_receipt19':{'type':'Compose','inputs':receipt,'runAfter':{'Save_reply19':['Succeeded']}},
  'Archive_reply19':action('shared_sharepointonline','MoveFileAsync',{'dataset':SITE,'parameters/sourceFileId':"@triggerBody()?['{Identifier}']",'parameters/destinationDataset':SITE,'parameters/destinationFolderPath':BASE+'/assistant/mail-actions-done','parameters/nameConflictBehavior':2},{'Receipt19':['Succeeded']})}
 valid="@and(equals(outputs('Compose')?['mailbox'],'tcm@omnimechusa.com'),not(empty(outputs('Compose')?['messageId'])),startsWith(string(outputs('Compose')?['requestId']),'reply-'),not(contains(string(outputs('Compose')?['requestId']),'/')),not(contains(string(outputs('Compose')?['requestId']),'\\')),contains(createArray('reply','replyAll'),outputs('Compose')?['kind']),not(empty(outputs('Compose')?['bodyHtml'])))"
 reject={'Reject_request19':{'type':'Compose','inputs':"@int('Unsupported_or_invalid_mail_action')",'runAfter':{}}}
 old['Reply_or_file19']={'type':'If','expression':{'equals':["@outputs('Compose')?['action']",'reply-draft']},'runAfter':{'Compose':['Succeeded']},'actions':{
  'Validate_reply19':{'type':'If','expression':valid,'actions':reply,'else':{'actions':reject},'runAfter':{}}},'else':{'actions':{
  'Validate_filing19':{'type':'If','expression':"@and(not(empty(outputs('Compose')?['folderId'])),not(empty(outputs('Compose')?['ids'])),or(empty(outputs('Compose')?['action']),equals(outputs('Compose')?['action'],'file')))",'actions':legacy,'else':{'actions':{'Reject_filing19':deepcopy(reject['Reject_request19'])}},'runAfter':{}}}}}
 del old['Apply_to_each'];del old['Delete_file']
 # Serialize file processing so the same queued action isn't handled concurrently.
 for trigger in d['triggers'].values():trigger.setdefault('runtimeConfiguration',{})['concurrency']={'runs':1}
 return failure_export(d,'Assistant - Mail actions')

def other_owner(title,owner=''):
 owner=str(owner or '').strip().lower()
 return bool(owner and owner not in ('tom','tom mitchell','tcm','tcm@omnimechusa.com','me')) or any(str(title).lower().startswith(p.lower()+' to ') for p in PEOPLE)

def route_todo(definition,tom_id,waiting_id):
 d=deepcopy(definition);actions=d['actions'];owner="toLower(trim(string(coalesce(outputs('Req')?['owner'],outputs('Req')?['assignee'],outputs('Req')?['person'],''))))"
 tests=["and(not(empty("+owner+")),not(contains(createArray('tom','tom mitchell','tcm','tcm@omnimechusa.com','me'),"+owner+")))"]
 tests += ["startsWith(toLower(string(outputs('Req')?['title'])),'"+p.lower()+" to ')" for p in PEOPLE]
 actions['Route_waiting19']={'type':'Compose','inputs':'@and(equals(string(outputs(\'Req\')?[\'listId\']),\''+tom_id+'\'),or('+','.join(tests)+'))','runAfter':{'Req':['Succeeded']}}
 actions['Condition']['runAfter']={'Route_waiting19':['Succeeded']}
 params=actions['Condition']['actions']['Add_a_to-do_(V3)']['inputs']['parameters']
 params['folderId']="@if(outputs('Route_waiting19'),'"+waiting_id+"',string(outputs('Req')?['listId']))"
 return clean_definition(d)
