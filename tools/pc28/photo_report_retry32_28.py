"""Distinct authorized32MB attempt: ONLY the previously saved visit.techReport URL."""
import datetime,hashlib,json,pathlib,urllib.parse
import requests
import photo_report_probe28 as original

PARENT=pathlib.Path('C:/OmniAgent/local/photo-api28')
CAP=32_000_000
URL_SHA='a0fe060d6247f21c5865055949a8f852e2f0b453188b80959ccc64d8fc63715c'

def download_same(proof,root):
 url=proof['techReportURL'];parsed=urllib.parse.urlsplit(url)
 if hashlib.sha256(url.encode()).hexdigest()!=URL_SHA or proof['visitRecord']['techReport']!=url or proof['visitRecord']['id']!=proof['visitId'] or parsed.scheme!='https' or parsed.hostname!='res.cloudinary.com' or parsed.username or parsed.password:raise RuntimeError('Frozen same-visit resource provenance differs; no request')
 session=requests.Session();session.trust_env=False;session.cookies.clear();session.auth=None
 request=requests.Request('GET',url,headers={'Accept':'application/pdf','Accept-Encoding':'identity'});prepared=session.prepare_request(request)
 if any(k.lower() in ['authorization','cookie'] for k in prepared.headers):raise RuntimeError('Unexpected authentication/cookie header; no request')
 receipt={'at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'attempt':'same-visit-cap32MB','maxBytes':CAP,'sourceURLSHA256':URL_SHA,'sourceVisitId':proof['visitId'],'configurationChange':'Explicitly authorized32,000,000byte cap for ONLY saved resource; initial20MB attempt preserved','authHeaderSent':False,'cookiesSent':False,'browserOrPrivateAPIUsed':False,'redirectsAllowed':False,'newVisitAPIRequests':0,'bytesSaved':0,'status':'requesting'}
 def save(): (root/'download.private.json').write_text(json.dumps(receipt,indent=2)+'\n',encoding='utf-8')
 save()
 with session.send(prepared,stream=True,timeout=(15,90),allow_redirects=False) as response:
  receipt.update(httpStatus=response.status_code,contentType=response.headers.get('content-type'),contentLength=response.headers.get('content-length'),contentEncoding=response.headers.get('content-encoding'),responseETag=response.headers.get('etag'),responseLastModified=response.headers.get('last-modified'));save()
  if response.status_code!=200:
   receipt.update(status='blocked_http_status');save();raise RuntimeError('Frozen resource did not return200; no alternate URL/report/redirect')
  if (response.headers.get('content-type') or '').split(';',1)[0].strip().lower()!='application/pdf':
   receipt.update(status='blocked_content_type');save();raise RuntimeError('Returned resource is not declaredapplication/pdf')
  encoding=(response.headers.get('content-encoding') or 'identity').lower()
  if encoding not in ['identity','']:raise RuntimeError('Unexpected transport content encoding; no unbounded decoding')
  declared=response.headers.get('content-length')
  if declared is not None and (not declared.isdigit() or not 0<int(declared)<=CAP):
   receipt.update(status='blocked_declared_size');save();raise RuntimeError('Declared PDF length outside authorized32MB bound')
  total=0;digest=hashlib.sha256();partial=root/'tech-report.partial'
  with partial.open('xb') as output:
   for block in response.iter_content(chunk_size=65536):
    if total+len(block)>CAP:
     receipt.update(status='blocked_stream_size',bytesSaved=total,streamedBytes=total);save();raise RuntimeError('Stream exceeds authorized32MB bound; bounded partial retained')
    output.write(block);total+=len(block);digest.update(block)
  receipt.update(bytesSaved=total,streamedBytes=total,sha256=digest.hexdigest());save()
  if declared is not None and total!=int(declared):
   receipt.update(status='blocked_length_mismatch');save();raise RuntimeError('Declared/streamed byte counts differ; no inspection claim')
  with partial.open('rb') as stream:
   if not stream.read(1024).lstrip().startswith(b'%PDF-'):raise RuntimeError('PDF magic missing; bounded evidence retained')
  target=root/'tech-report.pdf';partial.rename(target);receipt.update(status='download_complete',path=str(target));save();return target

def main():
 proof=json.loads((PARENT/'source-provenance.private.json').read_text());old_hashes={name:hashlib.sha256((PARENT/name).read_bytes()).hexdigest() for name in ['source-provenance.private.json','download.private.json','summary.json']}
 pointer=PARENT/'latest-authorized-attempt.txt'
 if pointer.exists():
  root=pathlib.Path(pointer.read_text());assert root.is_relative_to(PARENT) and root.name.startswith('attempt2-cap32-');receipt=json.loads((root/'download.private.json').read_text());target=root/'tech-report.pdf'
  if receipt.get('status')!='download_complete' or receipt.get('maxBytes')!=CAP or receipt.get('sourceURLSHA256')!=URL_SHA or not target.is_file() or hashlib.sha256(target.read_bytes()).hexdigest()!=receipt['sha256']:raise RuntimeError('Existing retry is incomplete or changed; no automatic repeat download')
  print(json.dumps({'phase':'reuse_local_completed_download','newGETRequests':0,'attempt':str(root)}),flush=True)
 else:
  root=PARENT/('attempt2-cap32-'+datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%dT%H%M%SZ'));root.mkdir(exist_ok=False)
  (root/'source-provenance.private.json').write_text(json.dumps(proof,indent=2)+'\n',encoding='utf-8');(root/'attempt.json').write_text(json.dumps({'at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'previousAttemptEvidenceUnmodified':old_hashes,'maxBytes':CAP,'sameVisitId':proof['visitId'],'sameURLSHA256':URL_SHA,'newAPIVisits':0,'distinctAttempt':True},indent=2)+'\n',encoding='utf-8');pointer.write_text(str(root),encoding='utf-8')
  target=download_same(proof,root);print(json.dumps({'phase':'download_complete','bytes':target.stat().st_size,'attempt':str(root)}),flush=True)
 # The old selector is never called: only the frozen original visit/URL is used.
 original.ROOT=root;original.LIMIT=CAP;original.inspect(target,proof)
 assert all(hashlib.sha256((PARENT/name).read_bytes()).hexdigest()==value for name,value in old_hashes.items())

if __name__=='__main__':main()
