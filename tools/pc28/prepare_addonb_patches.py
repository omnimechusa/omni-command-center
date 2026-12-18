"""Prepare exact ownership patches only. Does not deploy live writer/consumer code."""
from pathlib import Path
import difflib,hashlib,json
ROOT=Path(__file__).resolve().parents[2];OUT=ROOT/'tools/pc28/addonb-patches'
def prepare(path,replacements,label):
    path=Path(path);raw=path.read_bytes();old=raw.decode('utf-8-sig').replace('\r\n','\n');new=old
    for before,after in replacements:
        if before not in new:raise ValueError('Owned source changed; review patch anchor '+str(path))
        new=new.replace(before,after)
    if path.suffix=='.py':compile(new,str(path),'exec')
    OUT.mkdir(exist_ok=True)
    patch=''.join(difflib.unified_diff(old.splitlines(keepends=True),new.splitlines(keepends=True),fromfile=str(path),tofile=str(path)))
    target=OUT/(label+'.patch');target.write_text(patch,encoding='utf-8')
    return {'source':str(path),'owner':label,'beforeSHA256':hashlib.sha256(raw).hexdigest(),'patch':str(target),'applied':False}
def main():
    rows=[]
    live=Path('C:/OmniAgent/command-center24/full_history27.py');desired=ROOT/'tools/pc27/full_history27.py';old=live.read_text(encoding='utf-8-sig').replace('\r\n','\n');new=desired.read_text(encoding='utf-8-sig').replace('\r\n','\n');compile(new,str(live),'exec');OUT.mkdir(exist_ok=True)
    history_patch=OUT/'full-history-local-writer.patch';history_patch.write_text(''.join(difflib.unified_diff(old.splitlines(keepends=True),new.splitlines(keepends=True),fromfile=str(live),tofile=str(live))),encoding='utf-8')
    rows.append({'source':str(live),'owner':'core-full-history','beforeSHA256':hashlib.sha256(live.read_bytes()).hexdigest(),'patch':str(history_patch),'applied':False})
    rows.append(prepare('C:/OmniAgent/command-center24/idea_sources27.py',[
      ('def run(',"try:from local_sources27 import read_path as local_source_read,write_path as local_source_write,archive_writer\nexcept ModuleNotFoundError:from pc27.local_sources27 import read_path as local_source_read,write_path as local_source_write,archive_writer\n\n@archive_writer\ndef run("),
      ("write(root/'assistant/texts-all27.json',texts)","write(local_source_write(root,'assistant/texts-all27.json'),texts)"),
      ("history=read(root/'boards/cc/chat-history27/index.json',{})","history=read(local_source_read(root,'boards/cc/chat-history27/index.json'),{})")],'main-idea-sources'))
    rows.append(prepare(ROOT/'runner/src/sources.py',[
      ('class Sources:',"from local_source_bridge27 import private_source,source_read_path\n\nclass Sources:"),
      ("return self.raw_resolver(self.root,relative) if relative.startswith('boards/parking/raw27/') else validated","return self.raw_resolver(self.root,relative) if relative.startswith('boards/parking/raw27/') else source_read_path(self.root,relative)"),
      ("is_raw=relative.startswith('boards/parking/raw27/')","is_raw=relative.startswith('boards/parking/raw27/') or private_source(relative)"),
      ("origin = 'local-raw27-resolver' if is_raw else 'synced'","origin = ('legacy-private-readonly' if target.resolve()==(self.root/relative).resolve() else 'local-private-source-resolver') if private_source(relative) else 'local-raw27-resolver' if is_raw else 'synced'")],'Locke-runner-sources'))
    rows.append(prepare(ROOT/'runner/src/ideas_pipeline.py',[
      ('from sources import Sources, selected_site_get','from sources import Sources, selected_site_get\nfrom local_source_bridge27 import source_read_path'),
      ("local = inside(Path('C:/OmniAgent/local-data/chat-history27'), relative[len(CHAT_PREFIX):])","local = source_read_path(self.root,relative,migration_fallback=False)")],'Volta-ideas-readers'))
    rows.append(prepare(ROOT/'runner/src/fk_pipeline.py',[
      ('from storage import ', 'from local_source_bridge27 import source_read_path\nfrom storage import '),
      ("inputs.co/'boards/cc/chat-history27/index.json'","source_read_path(inputs.co,'boards/cc/chat-history27/index.json')"),
      ("inside(inputs.co,doc['contentPath'])","source_read_path(inputs.co,doc['contentPath'])"),
      ("project_cache=Path.home()/'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs/boards/cc/chat-history27'","project_co=Path.home()/'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs'\n    project_cache=source_read_path(project_co,'boards/cc/chat-history27')"),
      ("if path.parent.resolve()!=project_cache.resolve() or not re.fullmatch(r'doc-[0-9a-f]{64}\\.json',path.name):continue","if path.parent.resolve() not in {project_cache.resolve(),(project_co/'boards/cc/chat-history27').resolve()} or not re.fullmatch(r'doc-[0-9a-f]{64}\\.json',path.name):continue\n        path=source_read_path(project_co,'boards/cc/chat-history27/'+path.name)")],'Galileo-FK-readers'))
    fallback=ROOT/'tools/pc28/fallback_sources28.py'
    rows.append(prepare(fallback,[("p=self.root/name","\n            if name=='boards/cc/chat-history27/index.json':\n                import importlib.util\n                helper=Path('C:/OmniAgent/command-center24/local_sources27.py')\n                spec=importlib.util.spec_from_file_location('fallback_local_sources27',helper);module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)\n                p=module.read_path(self.root,name)\n            else:p=self.root/name")],'Dewey-fallback-source-reader'))
    rows.append(prepare(ROOT/'tools/test-browser28.cjs',[("process.env.CC_LIVE_SYNC='1';","process.env.CC_EVIDENCE28=require('./pc28/local_evidence28.cjs').workingDirectory(process.env.CC_EVIDENCE28);\nprocess.env.CC_LIVE_SYNC='1';")],'Lorentz-private-CI-output'))
    result={'state':'PREPARED_NOT_APPLIED_MAIN_COO_HANDOFF_REQUIRED','newModules':[{'source':str(ROOT/'tools/pc27/local_sources27.py'),'install':str(Path('C:/OmniAgent/command-center24/local_sources27.py'))},{'source':str(ROOT/'runner/src/local_source_bridge27.py'),'install':str(Path('C:/OmniAgent/runner/src/local_source_bridge27.py'))}],'patches':rows,'deployOrder':['Quiesce affected writers through main existing operational control; no task definitions changed','Capture fresh plan/stat hashes and main COO handoff','Perform reviewed literal moves with first-failure STOP','Deploy shared local_sources27 helper and full_history27.py local writer','Apply owner-reviewed consumer/runner patches atomically before releasing writers','Verify published chats/meta/last replies/texts-new/notes-new shapes and paths unchanged'],'liveFilesEdited':False,'sourceDataMovedOrCopied':False}
    target=OUT/'code-plan.json';target.write_text(json.dumps(result,indent=2)+'\n',encoding='utf-8');print(json.dumps({'patches':len(rows),'output':str(target),'liveFilesEdited':False}))
if __name__=='__main__':main()
