"""Actual isolated image-codec functions only; exact output SHA, no perceptual attribution."""
import ast,collections,datetime,hashlib,io,json,os,pathlib,sys
import PIL
PARENT=pathlib.Path('C:/OmniAgent/local/photo-api28')
def sha(data):return hashlib.sha256(data).hexdigest()

def main():
 root=pathlib.Path((PARENT/'latest-authorized-attempt.txt').read_text());assert root.is_relative_to(PARENT);inspection=json.loads((root/'pdf-inspection.private.json').read_text());proof=json.loads((root/'source-provenance.private.json').read_text());legacy=json.loads((root/'legacy-local-hashes.private.json').read_text());manifest=pathlib.Path(proof['legacyManifest']);assert sha(manifest.read_bytes())==proof['legacyManifestSHA256'] and len(json.loads(manifest.read_text())['photos'])==374
 writer=pathlib.Path.home()/'AppData/Local/OmniJobBoard/photo_pull.py';code=writer.read_bytes();tree=ast.parse(code.decode('utf-8-sig'));allowed={'ahash','near_dup','sharpness','save_image'};nodes=[node for node in tree.body if isinstance(node,ast.FunctionDef) and node.name in allowed];assert {node.name for node in nodes}==allowed
 constants={}
 for node in tree.body:
  if isinstance(node,ast.Assign) and isinstance(node.value,ast.Constant):
   for target in node.targets:
    if isinstance(target,ast.Name) and target.id in ['MIN_SIDE','MAX_SIDE']:constants[target.id]=node.value.value
 assert constants=={'MIN_SIDE':500,'MAX_SIDE':1600}
 isolated=ast.Module(body=nodes,type_ignores=[]);namespace={'io':io,'os':os,**constants};exec(compile(isolated,str(writer)+' [isolated image functions]','exec'),namespace)
 output=root/'actual-legacy-codec';output.mkdir(exist_ok=True);index=collections.defaultdict(list)
 for row in legacy['photos']:index[row['sha256']].append(row)
 results=[];matches=[]
 for image in inspection['images']:
  data=pathlib.Path(image['path']).read_bytes();assert sha(data)==image['sha256'];name=f'xref-{image["xref"]}.jpg';target=output/name
  if not target.exists():
   result=namespace['save_image'](data,str(output),name,{'hashes':[]})
   if result is None:results.append({'xref':image['xref'],'status':'skipped_by_actual_codec'});continue
  digest=sha(target.read_bytes());row={'xref':image['xref'],'sourceSHA256':image['sha256'],'canonicalSHA256':digest,'file':str(target),'bytes':target.stat().st_size};results.append(row)
  for photo in index.get(digest,[]):
   actual=manifest.parent/photo['file'];assert actual.resolve().is_relative_to(manifest.parent.resolve()) and sha(actual.read_bytes())==digest
   matches.append({'sourceVisitId':proof['visitId'],'pdfImageXref':image['xref'],'pdfImageRawSHA256':image['sha256'],'exactKnownLegacyCodecOutputSHA256':digest,'legacyManifestRow':photo['manifestRow'],'legacyFile':photo['file'],'legacyPath':str(actual),'uniqueLegacySHA256Target':len(index[digest])==1,'evidenceType':'Exact current production codec output bytes, not a visual/perceptual match'})
 result={'at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'actualWriter':str(writer),'actualWriterSHA256':sha(code),'executedOnlyFunctions':sorted(allowed),'actualWriterMainImportedOrRun':False,'normalPhotoJobRun':False,'isolatedStatePerImage':True,'legacyStateMutated':False,'perceptualMatchingForAttributionUsed':False,'codecDedupStateAlwaysEmpty':True,'normalizationSweepUsed':False,'MIN_SIDE':500,'MAX_SIDE':1600,'JPEGQuality':85,'optimize':True,'PillowVersion':PIL.__version__,'pythonExecutable':sys.executable,'imagesAttempted':len(inspection['images']),'imagesEncoded':sum('canonicalSHA256' in r for r in results),'same374ManifestPathAndSHA':True,'matches':matches,'results':results,'publishedAttributionOrFiles':False,'newNetworkRequests':0};(root/'actual-legacy-codec-comparison.private.json').write_text(json.dumps(result,indent=2)+'\n',encoding='utf-8');print(json.dumps({'imagesAttempted':result['imagesAttempted'],'imagesEncoded':result['imagesEncoded'],'exactCanonicalMatches':len(matches),'uniqueLegacyTargets':len({r['legacyFile'] for r in matches}),'normalJobRun':False,'newNetworkRequests':0}))

if __name__=='__main__':main()
