"""Content-address check for a sealed runtime; does not alter files or permissions."""
import hashlib,json,pathlib
def verify(root):
 root=pathlib.Path(root).resolve();manifest=json.loads((root/'tree-manifest.json').read_text());rows=manifest['files'];digest=hashlib.sha256(json.dumps(rows,sort_keys=True,separators=(',',':')).encode()).hexdigest()
 if digest!=manifest['treeSHA256'] or digest!=root.name:raise RuntimeError('Runtime manifest/content address mismatch')
 actual={p.relative_to(root).as_posix() for p in root.rglob('*') if p.is_file() and p.name!='tree-manifest.json'}
 if actual!={r['path'] for r in rows}:raise RuntimeError('Runtime membership differs from sealed inventory')
 for row in rows:
  path=root/pathlib.PurePosixPath(row['path'])
  if path.is_symlink() or not path.resolve().is_relative_to(root) or path.stat().st_size!=row['bytes'] or hashlib.sha256(path.read_bytes()).hexdigest()!=row['sha256']:raise RuntimeError('Runtime file integrity check failed')
 return {'ok':True,'treeSHA256':digest,'files':len(rows)}
