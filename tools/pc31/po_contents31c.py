"""Read the same PO-line endpoint used by BuildOps' web UI. GET only."""
import concurrent.futures,contextlib,datetime,hashlib,json,pathlib,re,sys,threading,time,urllib.error,urllib.parse,urllib.request
CACHE=pathlib.Path('C:/OmniAgent/local-data/po-lines31c.json');BASE='https://inventory-svc.live.buildops.com';_rate=threading.Lock();_next=0.0
def fingerprint(row):return hashlib.sha256(json.dumps([row.get('id'),row.get('version'),(row.get('audit')or{}).get('lastUpdateDate')],sort_keys=True).encode()).hexdigest()
def fetch(row):
 ident=str(row.get('id',''))
 if not re.fullmatch(r'[a-f0-9-]{36}',ident):raise ValueError('PO identity refused')
 sys.path.insert(0,'C:/OmniAgent/common');import bo
 global _next
 for attempt in range(3):
  with _rate:
   wait=_next-time.monotonic()
   if wait>0:time.sleep(wait)
   _next=time.monotonic()+.125
  request=urllib.request.Request(BASE+'/v1/purchase-orders/'+ident+'?include=purchaseOrderLines',headers={'Authorization':'Bearer '+bo.tok(),'tenantId':bo._creds()['BUILDOPS_TENANT_LIVE']})
  try:
   with urllib.request.urlopen(request,timeout=45)as response:value=json.load(response)
   if value.get('id')!=ident or not isinstance(value.get('purchaseOrderLines'),list):raise ValueError('PO line response identity/shape changed')
   return value
  except urllib.error.HTTPError as error:
   if error.code in(429,502,503,504)and attempt<2:time.sleep(min(30,max(1,float(error.headers.get('Retry-After')or 2**(attempt+1)))));continue
   raise RuntimeError('BuildOps PO line GET HTTP '+str(error.code))from None
@contextlib.contextmanager
def cache_lock(path):
 path.parent.mkdir(parents=True,exist_ok=True)
 with path.with_suffix('.lock').open('a+b')as stream:
  stream.seek(0);stream.write(b'0');stream.flush();stream.seek(0)
  if sys.platform=='win32':
   import msvcrt;msvcrt.locking(stream.fileno(),msvcrt.LK_LOCK,1)
  try:yield
  finally:
   if sys.platform=='win32':stream.seek(0);msvcrt.locking(stream.fileno(),msvcrt.LK_UNLCK,1)
def read_cache(path):
 try:return json.loads(path.read_text())
 except(FileNotFoundError,ValueError):return {'docs':{}}
def enrich(rows,*,getter=fetch,cache_path=CACHE,workers=4):
 cache_path=pathlib.Path(cache_path);cache=read_cache(cache_path).get('docs',{});updates={};counts={'fetched':0,'cached':0,'errors':0,'withLines':0};now=datetime.datetime.now(datetime.timezone.utc).isoformat();day=now[:10]
 def one(row):
  ident=str(row.get('id',''));old=cache.get(ident);key=fingerprint(row);error=None;cached=bool(old and old.get('fingerprint')==key and str(old.get('fetchedAt','')).startswith(day))
  if cached:record=old
  else:
   try:
    value=getter(row);lines=value.get('purchaseOrderLines')
    if value.get('id')!=ident or not isinstance(lines,list):raise ValueError('PO response identity or lines changed')
    clean=[]
    for line in lines:
     if line.get('parentId')not in(None,ident):raise ValueError('A PO line belongs to another order')
     if line.get('deletedDateTime')or line.get('_deleted'):continue
     clean.append({k:line[k]for k in('description','itemName','quantity','unitOfMeasure','status')if k in line})
    record={'fingerprint':key,'fetchedAt':now,'lines':clean}
   except Exception as e:
    error=str(e)[:160];record=old
  result=dict(row)
  if record:
   result['purchaseOrderLines']=record['lines'];result['poLinesAsOf']=record['fetchedAt'];result['poLineSource']='BuildOps web inventory service / purchaseOrderLines GET';updates[ident]=record
  if error:result['poLineRefreshError']=error
  return result,{'fetched':not cached and not error,'cached':cached,'errors':bool(error),'withLines':bool(record and record['lines'])}
 with concurrent.futures.ThreadPoolExecutor(max_workers=workers)as pool:results=list(pool.map(one,rows))
 for _,status in results:
  for key in counts:counts[key]+=int(status[key])
 with cache_lock(cache_path):
  current=read_cache(cache_path);docs=current.setdefault('docs',{})
  for ident,row in updates.items():
   if str(row.get('fetchedAt',''))>=str(docs.get(ident,{}).get('fetchedAt','')):docs[ident]=row
  raw=json.dumps(current,allow_nan=False).encode();temporary=cache_path.with_suffix('.tmp');temporary.write_bytes(raw);temporary.replace(cache_path)
 return [r for r,_ in results],counts
