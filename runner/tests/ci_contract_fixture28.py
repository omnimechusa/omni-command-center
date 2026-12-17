"""Test-only public fixture binding. Production never reads this environment key."""
import contextlib,copy,hashlib,json,os,pathlib,sys
from unittest.mock import patch
REPO=pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0,str(REPO/'runner/src'))
import feed_contract28 as contracts
ENV='R28_TEST_CONTRACT_METADATA'

def specification():
 value=os.environ.get(ENV)
 if not value:raise RuntimeError('Build the public CI contract fixture and set '+ENV+'; no installed/private fallback or skip')
 path=pathlib.Path(value);data=json.loads(path.read_text(encoding='utf-8-sig'));root=pathlib.Path(data['runtime'])
 if data.get('publicSourceCIFixture') is not True or data.get('nodeVersion')!='v20.20.2' or not data.get('pythonVersion','').startswith('3.12.'):raise RuntimeError('CI fixture requires public source,Node20.20.2,Python3.12')
 if root.name!=data['treeSHA256']:raise RuntimeError('CI fixture content address mismatch')
 raw=(root/'hub/schemas/manifest.v1.json').read_bytes()
 if hashlib.sha256(raw).hexdigest()!=data['manifestSHA256']:raise RuntimeError('CI fixture manifest mismatch')
 if hashlib.sha256((REPO/'hub/schemas/manifest.v1.json').read_bytes()).hexdigest()!=data['manifestSHA256']:raise RuntimeError('CI public manifest changed after fixture build')
 for name,digest in data['sourceHashes'].items():
  if hashlib.sha256((REPO/name).read_bytes()).hexdigest()!=digest:raise RuntimeError('CI public validator source changed after fixture build')
 runtime=json.loads((root/'runtime.json').read_text(encoding='utf-8'));schema_hashes=runtime['schemaFileHashes'];current={p.relative_to(REPO).as_posix() for p in (REPO/'hub/schemas').rglob('*') if p.is_file()}
 if current!=set(schema_hashes):raise RuntimeError('CI public schema membership changed after fixture build')
 for name,digest in schema_hashes.items():
  if hashlib.sha256((REPO/name).read_bytes()).hexdigest()!=digest:raise RuntimeError('CI public schema changed after fixture build')
 return data

@contextlib.contextmanager
def bind_ci_runtime():
 data=specification()
 with patch.multiple(contracts,RUNTIME=pathlib.Path(data['runtime']),TREE_SHA256=data['treeSHA256'],MANIFEST_SHA256=data['manifestSHA256']):
  contracts._verify_runtime()
  yield data

def public_document(relative):
 manifest=json.loads((REPO/'hub/schemas/manifest.v1.json').read_text(encoding='utf-8'))
 rule=next(f for f in manifest['feeds'] if f['path']==contracts.PREFIX+relative)
 return copy.deepcopy(rule['fixture'])

def public_artifact(identifier):
 manifest=json.loads((REPO/'hub/schemas/manifest.v1.json').read_text(encoding='utf-8'));rule=next(r for r in manifest['artifactContracts'] if r['id']==identifier);fixture=rule['wireFixtures'][0]
 return fixture['samplePath'].removeprefix(contracts.PREFIX),(REPO/'hub/fixtures'/fixture['fixtureFile']).read_bytes()
