"""One returned techReport PDF, local exact-photo comparison; no BO/browser calls."""
import collections,datetime,hashlib,io,json,pathlib,re,urllib.parse
import pymupdf as fitz
import requests

ROOT=pathlib.Path('C:/OmniAgent/local/photo-api28')
LIBRARY=pathlib.Path.home()/'Omni Mechanical Inc/OmniMech - Documents'
CO=LIBRARY/'Open Construction Projects/Claude outputs'
MANIFEST=LIBRARY/'Marketing/Social Media/BuildOps Photos/2026-12-16/manifest.json'
LIMIT=20_000_000

def sha(data):return hashlib.sha256(data).hexdigest()
def save(name,value):
 path=ROOT/name;path.write_text(json.dumps(value,indent=2)+'\n',encoding='utf-8');return path

def select():
 saved=ROOT/'source-provenance.private.json'
 if saved.exists():return json.loads(saved.read_text())
 visit_path=CO/'boards/maint/visits.json';job_path=CO/'boards/service/jobs-index.json';raw=visit_path.read_bytes();feed=json.loads(raw.decode('utf-8-sig'));manifest_raw=MANIFEST.read_bytes();manifest=json.loads(manifest_raw.decode('utf-8-sig'));jobs=json.loads(job_path.read_text(encoding='utf-8-sig'))['jobs'];number={r['jobId']:str(r['jobNumber']) for r in jobs};photos=[r for r in manifest['photos'] if r['src']=='job attachment'];counts=collections.Counter(str(r['job']) for r in photos);days=collections.Counter((str(r['job']),r['taken']) for r in photos);candidates=[]
 for key,row in feed['docs'].items():
  url=row.get('techReport');job=number.get(row.get('jobId'))
  if not isinstance(url,str) or not url or str(row.get('id'))!=key:continue
  parsed=urllib.parse.urlsplit(url)
  if parsed.scheme!='https' or parsed.hostname!='res.cloudinary.com' or parsed.username or parsed.password:continue
  stamp=row.get('submittedDate') or 0
  try:day=datetime.datetime.fromtimestamp(float(stamp),datetime.timezone.utc).date().isoformat()
  except (ValueError,TypeError,OverflowError,OSError):day=''
  candidates.append(((days[(job,day)],counts[job],float(stamp) if isinstance(stamp,(float,int)) else 0),key,row,url))
 if not candidates:raise RuntimeError('No existing actual visit with returned Cloudinary PDF URL; no endpoint guessed')
 score,key,row,url=max(candidates,key=lambda r:r[0]);writer=pathlib.Path('C:/OmniAgent/maint/pull.py')
 proof={'at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'publicAPIRequestsThisProbe':0,'browserOrPrivateAPIRequests':0,'sourceType':'Existing actual normal Public API visit record persisted by maint/pull.py, not a fixture','sourceFile':str(visit_path),'sourceFileSHA256':sha(raw),'sourceUpdatedAt':feed.get('updatedAt'),'sourcePointer':'$.docs.'+key,'visitId':key,'visitRecord':row,'techReportURL':url,'techReportURLSHA256':sha(url.encode()),'sourceWriter':str(writer),'sourceWriterSHA256':sha(writer.read_bytes()),'writerProvenance':'pull.py pulls /v1/visits then writes visits.json keyed by original id; techReport retained','legacyManifest':str(MANIFEST),'legacyManifestSHA256':sha(manifest_raw),'legacyPhotos':len(manifest['photos']),'selectionOnlyNotAttribution':{'sameJobDayPhotoCount':score[0],'sameJobPhotoCount':score[1],'note':'Job/day used only to select the ONE report; never proof of photo identity or attribution.'},'scope':'One report; exact returned URL only; no external PDF links fetched.'}
 save(saved.name,proof);return proof

def download(proof):
 target=ROOT/'tech-report.pdf';receipt_path=ROOT/'download.private.json'
 if target.exists():
  receipt=json.loads(receipt_path.read_text());assert target.stat().st_size<=LIMIT and sha(target.read_bytes())==receipt['sha256'];return target
 partial=ROOT/'tech-report.download-partial';
 if partial.exists() or receipt_path.exists():raise RuntimeError('Prior bounded download evidence exists; no automatic second report/download')
 session=requests.Session();session.trust_env=False
 with session.get(proof['techReportURL'],stream=True,timeout=(15,60),allow_redirects=False) as response:
  receipt={'at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'httpStatus':response.status_code,'urlSHA256':proof['techReportURLSHA256'],'host':urllib.parse.urlsplit(proof['techReportURL']).hostname,'contentType':response.headers.get('content-type'),'contentLength':response.headers.get('content-length'),'authHeaderSent':False,'cookiesOrBrowserProfileUsed':False,'redirectsFollowed':False,'maxBytes':LIMIT};save(receipt_path.name,receipt)
  if response.status_code!=200:raise RuntimeError('Returned resource GET did not return200; no alternate URL guessed')
  length=response.headers.get('content-length')
  if length and int(length)>LIMIT:
   receipt.update(status='blocked_size_limit',bodyStreamConsumed=False,bytesSaved=0,reason='Advertised PDF exceeds strict decimal20MB limit; no alternate report or range workaround requested');save(receipt_path.name,receipt)
   raise RuntimeError('Returned PDF exceeds20MB; response body not downloaded')
  total=0;digest=hashlib.sha256()
  with partial.open('xb') as stream:
   for block in response.iter_content(65536):
    if total+len(block)>LIMIT:raise RuntimeError('Returned PDF exceeded20MB; bounded partial retained without copy/delete fallback')
    stream.write(block);digest.update(block);total+=len(block)
  if not partial.read_bytes()[:1024].lstrip().startswith(b'%PDF-'):raise RuntimeError('Returned resource is not PDF; retained bounded evidence, no alternate report')
  partial.rename(target);receipt.update(bytes=total,sha256=digest.hexdigest(),path=str(target));save(receipt_path.name,receipt)
 return target

def inspect(path,proof):
 document=fitz.open(path);images=[];links=[];embedded=[];urls=set();xref_pages=collections.defaultdict(list);metadata=document.metadata;xml=document.get_xml_metadata()
 url_re=re.compile(r'https?://[^\s<>"\[\]{}]+')
 texts=[]
 for n,page in enumerate(document):
  texts.append(page.get_text())
  for link in page.get_links():
   if link.get('uri'):links.append({'page':n+1,'uri':link['uri']});urls.add(link['uri'])
  for image in page.get_images(full=True):xref_pages[image[0]].append(n+1)
 for text in [xml,json.dumps(metadata),*texts]:urls.update(url_re.findall(text))
 objects=ROOT/'embedded-images';objects.mkdir(exist_ok=True);object_hints=[]
 if document.xref_length()>20000:raise RuntimeError('PDF object scan bound reached; no complete claim')
 for xref in range(1,document.xref_length()):
  raw=document.xref_object(xref,compressed=False);urls.update(url_re.findall(raw))
  if re.search(r'attachment|cloudinary|https?://|/URI|/Filespec|/EmbeddedFile',raw,re.I):object_hints.append({'xref':xref,'object':raw})
  if document.xref_get_key(xref,'Subtype')!=('name','/Image'):continue
  extracted=document.extract_image(xref)
  if not extracted:continue
  data=extracted['image'];stream=document.xref_stream_raw(xref);ext=extracted.get('ext','bin');name=f'xref-{xref}.'+re.sub('[^a-z0-9]','',ext.lower());target=objects/name
  if len(data)>LIMIT:raise RuntimeError('Embedded image extraction exceeds local20MB per-object bound')
  if not target.exists():target.write_bytes(data)
  images.append({'xref':xref,'pages':sorted(set(xref_pages[xref])),'width':extracted.get('width'),'height':extracted.get('height'),'extension':ext,'bytes':len(data),'sha256':sha(data),'rawStreamSHA256':sha(stream) if stream else None,'rawStreamBytes':len(stream) if stream else 0,'path':str(target),'filter':document.xref_get_key(xref,'Filter')})
 for name in document.embfile_names():
  info=document.embfile_info(name);embedded.append({'name':name,'metadata':info})
 save('pdf-inspection.private.json',{'pages':len(document),'metadata':metadata,'xmlMetadata':xml,'links':links,'urls':sorted(urls),'embeddedFileMetadata':embedded,'images':images,'objectHints':object_hints,'completeXrefScan':True,'xrefCount':document.xref_length(),'text':texts})
 # Only existing resident legacy files; no hydration/download or perceptual matching.
 manifest=json.loads(MANIFEST.read_text(encoding='utf-8-sig'));index=collections.defaultdict(list);unavailable=[];hashes=[]
 for row in manifest['photos']:
  file=MANIFEST.parent/row['file']
  if not file.is_file():unavailable.append({'file':row['file'],'reason':'missing local file'});continue
  meta=file.stat()
  if getattr(meta,'st_file_attributes',0)&(0x1000|0x40000|0x400000):unavailable.append({'file':row['file'],'reason':'nonresident/recall attribute; no hydration'});continue
  digest=sha(file.read_bytes());entry={'file':row['file'],'manifestRow':row['n'],'sha256':digest,'bytes':meta.st_size};hashes.append(entry);index[digest].append(entry)
 matches=[]
 for image in images:
  for kind in ['sha256','rawStreamSHA256']:
   for legacy in index.get(image[kind],[]):matches.append({'visitId':proof['visitId'],'pdfSHA256':sha(path.read_bytes()),'imageXref':image['xref'],'imagePages':image['pages'],'matchKind':kind,'exactSHA256':image[kind],'legacy':legacy})
 save('legacy-local-hashes.private.json',{'manifest':str(MANIFEST),'manifestSHA256':proof['legacyManifestSHA256'],'count':len(hashes),'unavailable':unavailable,'photos':hashes})
 summary={'at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'sourceVisitId':proof['visitId'],'sourceURLSHA256':proof['techReportURLSHA256'],'pdf':str(path),'pdfSHA256':sha(path.read_bytes()),'pdfBytes':path.stat().st_size,'pages':len(document),'imageObjects':len(images),'annotationURIs':len(links),'allDiscoveredURLs':len(urls),'embeddedFiles':len(embedded),'legacyManifestRows':len(manifest['photos']),'legacyResidentPhotosHashed':len(hashes),'legacyUnavailable':len(unavailable),'exactMatches':matches,'explicitVisitAttributionProven':bool(matches),'publicPhotoCollectionProven':False,'newBOAPIRequests':0,'reportResourcesDownloaded':1,'externalImageURLsFetched':0,'legacyPhotosPublishedOrChanged':False,'perceptualMatchingUsed':False,'jobDateUsedForAttribution':False,'sourceProvenance':str(ROOT/'source-provenance.private.json'),'inspection':str(ROOT/'pdf-inspection.private.json')};save('summary.json',summary);print(json.dumps({k:summary[k] for k in ['pdfBytes','pages','imageObjects','annotationURIs','allDiscoveredURLs','embeddedFiles','legacyResidentPhotosHashed','legacyUnavailable','explicitVisitAttributionProven','publicPhotoCollectionProven']}));document.close()

def main():
 ROOT.mkdir(parents=True,exist_ok=True);proof=select();path=download(proof);inspect(path,proof)

if __name__=='__main__':main()
