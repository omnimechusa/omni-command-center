"""Local-only deep PDF resource/annotation/ID audit and at most three small previews."""
import collections,datetime,hashlib,io,json,pathlib,re
import pymupdf as fitz
from PIL import Image,ExifTags

PARENT=pathlib.Path('C:/OmniAgent/local/photo-api28')
URL=re.compile(r'https?://[^\s<>"\[\]{}]+')
GUID=re.compile(r'\b[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}\b')
def sha(data):return hashlib.sha256(data).hexdigest()

def main():
 root=pathlib.Path((PARENT/'latest-authorized-attempt.txt').read_text());assert root.is_relative_to(PARENT) and root.name.startswith('attempt2-cap32-');proof=json.loads((root/'source-provenance.private.json').read_text());summary=json.loads((root/'summary.json').read_text());receipt=json.loads((root/'download.private.json').read_text());pdf=root/'tech-report.pdf';assert sha(pdf.read_bytes())==receipt['sha256'] and pdf.stat().st_size==receipt['bytesSaved']<=32_000_000
 manifest=pathlib.Path(proof['legacyManifest']);raw=manifest.read_bytes();assert sha(raw)==proof['legacyManifestSHA256'];rows=json.loads(raw.decode('utf-8-sig'))['photos'];assert len(rows)==374
 for row in rows:assert (manifest.parent/row['file']).resolve().is_relative_to(manifest.parent.resolve())
 doc=fitz.open(pdf);annotations=[];image_metadata=[];identifier_hits=[];asset_hints=[];urls=set();mask_refs=set();metadata_xrefs=[];annotation_file_resources=[]
 def text_check(text,location):
  urls.update(URL.findall(text))
  for match in GUID.finditer(text):identifier_hits.append({'location':location,'uuid':match.group()})
  for line in text.splitlines():
   if re.search(r'(?:attachment|cloudinary|https?://|original.?file|asset.?id|image.?id|visit.?id)',line,re.I):asset_hints.append({'location':location,'text':line[:1600]})
 text_check(json.dumps(doc.metadata),'document metadata');text_check(doc.get_xml_metadata(),'document XMP')
 for number,page in enumerate(doc):
  text_check(page.get_text(),'page'+str(number+1))
  for link in page.get_links():
   if link.get('uri'):urls.add(link['uri'])
  for annot in page.annots() or []:
   item={'page':number+1,'xref':annot.xref,'type':annot.type,'info':annot.info};annotations.append(item);text_check(json.dumps(annot.info),'annotation'+str(annot.xref))
   if annot.type[1]=='FileAttachment':annotation_file_resources.append({'page':number+1,'xref':annot.xref,'metadata':annot.file_info})
 for xref in range(1,doc.xref_length()):
  text=doc.xref_object(xref,compressed=False);text_check(text,'xref'+str(xref))
  if doc.xref_get_key(xref,'Type')==('name','/Metadata'):
   data=doc.xref_stream(xref)
   if data and len(data)<=1_000_000:text_check(data.decode('utf-8',errors='replace'),'metadata stream'+str(xref));metadata_xrefs.append(xref)
  if doc.xref_get_key(xref,'Subtype')==('name','/Image'):
   fields={key:doc.xref_get_key(xref,key) for key in ['Width','Height','Filter','ColorSpace','BitsPerComponent','SMask','Name','Metadata','F','OPI','Alternates']}
   if fields['SMask'][0]=='xref':mask_refs.add(int(fields['SMask'][1].split()[0]))
   image_metadata.append({'xref':xref,'fields':fields})
 inspection=json.loads((root/'pdf-inspection.private.json').read_text());exif_metadata=[]
 for image in inspection['images']:
  path=pathlib.Path(image['path'])
  try:
   with Image.open(path) as opened:
    tags={}
    for key,value in opened.getexif().items():
     name=ExifTags.TAGS.get(key,str(key))
     if isinstance(value,bytes):value=value[:4096].decode('utf-8',errors='replace')
     else:value=str(value)[:4096]
     tags[name]=value;text_check(value,'image EXIF xref'+str(image['xref'])+' '+name)
    for key in ['xmp','XML:com.adobe.xmp','comment','description']:
     value=opened.info.get(key)
     if isinstance(value,bytes):value=value[:1_000_000].decode('utf-8',errors='replace')
     if isinstance(value,str):text_check(value,'image metadata xref'+str(image['xref'])+' '+key)
    if tags:exif_metadata.append({'xref':image['xref'],'tags':tags})
  except Exception as error:exif_metadata.append({'xref':image['xref'],'metadataReadError':type(error).__name__})
 primary=[image for image in inspection['images'] if image['xref'] not in mask_refs];pages=[0]
 for image in primary:
  if min(image['width'] or 0,image['height'] or 0)>=500 and image['pages']:
   pages.append(image['pages'][0]-1);break
 if len(doc)>1:pages.append(len(doc)-1)
 pages=list(dict.fromkeys(pages))[:3];previews=[]
 for number in pages:
  page=doc[number];scale=min(1.25,1000/max(page.rect.width,page.rect.height));pix=page.get_pixmap(matrix=fitz.Matrix(scale,scale),alpha=False);target=root/f'preview-page-{number+1:03d}.png';pix.save(target);previews.append({'page':number+1,'path':str(target),'width':pix.width,'height':pix.height,'pixels':pix.width*pix.height})
 result={'at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'pdf':str(pdf),'pdfSHA256':receipt['sha256'],'pages':len(doc),'completeXrefScan':True,'xrefObjects':doc.xref_length(),'pageAnnotations':annotations,'uriLinks':inspection['links'],'allDiscoveredURLs':sorted(urls),'embeddedFileNames':doc.embfile_names(),'annotationFileResources':annotation_file_resources,'metadataStreamXrefs':metadata_xrefs,'uuidHits':identifier_hits,'assetHints':asset_hints,'imageObjects':len(image_metadata),'maskImageReferences':sorted(mask_refs),'nonMaskImageObjects':len(primary),'imageMetadata':image_metadata,'imageExif':exif_metadata,'previews':previews,'renderBound':{'maxPages':3,'maxPageLongSide':1000,'totalPixels':sum(p['pixels'] for p in previews)},'same374ManifestPathAndSHA':True,'legacyHashComparisons':summary['legacyResidentPhotosHashed'],'exactLegacyPhotoMatches':len(summary['exactMatches']),'externalResourceRequests':0,'perceptualMatchingUsed':False,'explicitVisitPhotoAttributionProven':False,'publicPhotoCollectionProven':False};(root/'pdf-deep-inspection.private.json').write_text(json.dumps(result,indent=2)+'\n',encoding='utf-8')
 print(json.dumps({k:result[k] for k in ['pages','xrefObjects','imageObjects','nonMaskImageObjects','uuidHits','allDiscoveredURLs','metadataStreamXrefs','same374ManifestPathAndSHA','legacyHashComparisons','exactLegacyPhotoMatches','previews']}));doc.close()

if __name__=='__main__':main()
