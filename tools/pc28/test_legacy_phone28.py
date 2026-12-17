"""Synthetic local SMS database/parts only; never runs old PS or live backup jobs."""
import ast,contextlib,datetime,hashlib,importlib.util,json,os,pathlib,sqlite3,sys,tempfile,types,unittest,subprocess
from unittest.mock import patch
import split_texts_local28 as m

class PhoneTests(unittest.TestCase):
 def setUp(self):
  self.tmp=tempfile.TemporaryDirectory(prefix='phone-fixture-',dir='C:/OmniAgent/raw27-fix');self.root=pathlib.Path(self.tmp.name);self.base=self.root/'local';self.legacy=self.root/'old-parts';self.backup=self.root/'Backup';self.source=self.backup/'device/3d'/m.SMS_ID;self.source.parent.mkdir(parents=True);self.source.write_bytes(b'fixture-sms-0123456789'*20)
  actual=m.Guard;self.guard=patch.object(m,'Guard',side_effect=lambda job,**kw:actual(job+'-fixture',**kw));self.guard.start()
 def tearDown(self):self.guard.stop();self.tmp.cleanup()
 def run_split(self,**kw):return m.split(backup=self.backup,base=self.base,legacy=self.legacy,chunk=37,**kw)
 def joined(self,path=None):return m.joined_database(path or self.legacy,base=self.base,parts=self.base/'texts-parts',legacy=self.legacy)
 def test_split_exact_bytes_schema_readonly_backup_and_old_argument_resolves_local(self):
  before=self.source.read_bytes();result=self.run_split();parts=self.base/'texts-parts';manifest=json.loads((parts/'manifest.json').read_text());self.assertEqual(set(manifest),{'source','size','backupTime','parts','splitAt'});self.assertEqual(b''.join(p.read_bytes() for p in sorted(parts.glob('sms.part*'))),before);self.assertEqual(self.source.read_bytes(),before);self.assertFalse(self.legacy.exists());self.assertEqual(result['status'],'published')
  with self.joined() as (db,man):self.assertEqual(db.read_bytes(),before);self.assertEqual(man,manifest);self.assertTrue(db.is_relative_to(self.base/'texts-joined'));self.assertFalse((parts/'sms.db').exists())
 def test_unchanged_skip_and_forced_replacement_preserves_previous_generation(self):
  self.run_split();manifest=(self.base/'texts-parts/manifest.json').read_bytes();self.assertEqual(self.run_split()['status'],'unchanged');self.assertEqual((self.base/'texts-parts/manifest.json').read_bytes(),manifest)
  with patch.object(m.os,'remove',side_effect=AssertionError('deletion forbidden')):self.run_split(force=True)
  generations=list((self.base/'texts-parts-history').iterdir());self.assertEqual(len(generations),1);self.assertEqual((generations[0]/'manifest.json').read_bytes(),manifest)
 def test_legacy_request_is_read_acknowledged_once_and_never_deleted(self):
  self.run_split();self.legacy.mkdir();request=self.legacy/'split-now.txt';request.write_text('fixture request');self.assertEqual(self.run_split()['status'],'published');self.assertEqual(request.read_text(),'fixture request');self.assertEqual(self.run_split()['status'],'unchanged');request.write_text('new fixture request');self.assertEqual(self.run_split()['status'],'published')
 def test_canonical_request_preserved_in_history_without_delete(self):
  self.run_split();(self.base/'texts-parts/split-now.txt').write_text('once');self.run_split();old=list((self.base/'texts-parts-history').iterdir())[0];self.assertEqual((old/'split-now.txt').read_text(),'once');self.assertEqual(self.run_split()['status'],'unchanged')
 def test_join_cache_reused_without_creating_or_deleting_source_side_smsdb(self):
  self.run_split()
  with self.joined() as (first,_):identity=first.stat().st_ino;stamp=first.stat().st_mtime_ns
  with patch.object(m.os,'remove',side_effect=AssertionError('deletion forbidden')),self.joined() as (second,_):self.assertEqual(first,second);self.assertEqual(second.stat().st_ino,identity);self.assertEqual(second.stat().st_mtime_ns,stamp)
 def test_missing_part_fails_without_joined_db(self):
  self.run_split();part=self.base/'texts-parts/sms.part01';part.rename(part.with_suffix('.retained'))
  with self.assertRaises(RuntimeError),self.joined():pass
  self.assertFalse((self.base/'texts-joined').exists())
 def test_failed_second_rename_preserves_old_generation_and_new_staging(self):
  self.run_split();rename=m.os.rename;calls=[]
  def fail_second(a,b):
   calls.append((a,b))
   if len(calls)==2:raise OSError('fixture publish failure')
   return rename(a,b)
  with patch.object(m.os,'rename',side_effect=fail_second),self.assertRaises(OSError):self.run_split(force=True)
  self.assertEqual(len(list((self.base/'texts-parts-history').iterdir())),1);self.assertTrue(any((self.base/'texts-parts-staging').iterdir()));self.assertFalse((self.base/'texts-parts').exists());self.assertTrue(self.source.exists())
 def test_actual_prepared_consumer_sql_output_keys_and_rowid_filter(self):
  self.source.unlink();db=sqlite3.connect(self.source);db.executescript("CREATE TABLE message(date INTEGER,is_from_me INTEGER,handle_id INTEGER,text TEXT,attributedBody BLOB);CREATE TABLE handle(id TEXT);CREATE TABLE chat(display_name TEXT,chat_identifier TEXT);CREATE TABLE chat_message_join(message_id INTEGER,chat_id INTEGER);INSERT INTO handle VALUES('fixture-human');INSERT INTO chat VALUES('Fixture chat','fixture-id');INSERT INTO message VALUES(0,0,1,'Fixture text',NULL);INSERT INTO chat_message_join VALUES(1,1);");db.commit();db.close();self.run_split()
  path=pathlib.Path(__file__).with_name('assistant_tools.py');ns={'__name__':'consumer_fixture'};exec(compile(path.read_bytes(),str(path),'exec'),ns);fake=types.SimpleNamespace(joined_database=lambda path:self.joined(path));spec=types.SimpleNamespace(loader=types.SimpleNamespace(exec_module=lambda _:None));out=self.root/'feed.json'
  with patch.object(importlib.util,'spec_from_file_location',return_value=spec),patch.object(importlib.util,'module_from_spec',return_value=fake),contextlib.redirect_stdout(__import__('io').StringIO()):ns['cmd_texts'](str(self.legacy),'0',str(out))
  result=json.loads(out.read_text());self.assertEqual(set(result),{'backupTime','last_rowid','messages'});self.assertEqual(set(result['messages'][0]),{'rowid','time','from_me','who','chat','text'});self.assertEqual(result['messages'][0]['text'],'Fixture text');self.assertEqual(result['last_rowid'],1)
 def test_working_root_outside_c_and_link_paths_are_rejected(self):
  with self.assertRaises(ValueError):m.split(base=pathlib.Path.home()/'OneDrive/raw',backup=self.backup)
  with self.assertRaises(ValueError),m.joined_database(self.legacy,base=pathlib.Path.home()/'working'):pass
 def test_native_directory_rename_per_member_hashes_and_no_overwrite(self):
  import relocate_legacy_parts28 as mover
  source=self.root/'parts';source.mkdir();(source/'sms.part01').write_bytes(b'synthetic part');(source/'manifest.json').write_text('{"parts":1}');target=self.root/'moved';result=mover.move_directory(source,target,self.root/'receipt.json',expected_names=['sms.part01','manifest.json']);self.assertEqual(result['phase'],'complete');self.assertFalse(source.exists());self.assertTrue(all(r['sha256Before']==r['sha256After'] for r in result['members']));self.assertEqual(result['copies'],0);self.assertEqual(result['deletes'],0)
  source.mkdir();(source/'keep').write_bytes(b'preserve')
  with self.assertRaises(FileExistsError):mover.move_directory(source,target,self.root/'other.json')
  self.assertEqual((source/'keep').read_bytes(),b'preserve')
 def test_native_move_failure_stops_without_copy_or_delete_fallback(self):
  import relocate_legacy_parts28 as mover
  source=self.root/'parts';source.mkdir();(source/'sms.part01').write_bytes(b'preserve');target=self.root/'moved'
  with patch.object(mover.win32file,'MoveFileEx',side_effect=OSError('fixture refusal')),self.assertRaises(OSError):mover.move_directory(source,target,self.root/'receipt.json')
  self.assertEqual((source/'sms.part01').read_bytes(),b'preserve');self.assertFalse(target.exists());self.assertEqual(json.loads((self.root/'receipt.json').read_text())['phase'],'before-native-move')
 def test_new_wrapper_install_rejects_without_running_worker_or_old_task_actions(self):
  source=pathlib.Path(__file__).with_name('split-texts.ps1');result=subprocess.run(['powershell.exe','-NoProfile','-NonInteractive','-File',str(source),'-Install'],capture_output=True,text=True);self.assertEqual(result.returncode,2);self.assertIn('no installation or split was run',result.stderr)
  vbs=source.with_name('split-texts-hidden.vbs').read_text();self.assertIn(', 0, True)',vbs);self.assertIn('WScript.Quit code',vbs)
 def test_actual_native_wrappers_preserve_force_argument_and_child_exit_seven(self):
  here=pathlib.Path(__file__).parent;fake=self.root/'worker.py';fake.write_text("import json,sys\nprint(json.dumps(sys.argv[1:]))\nraise SystemExit(7)\n");wrapper=self.root/'wrapper.ps1';wrapper.write_text((here/'split-texts.ps1').read_text().replace("'C:/OmniAgent/common/split_texts_local28.py'",repr(str(fake))));result=subprocess.run(['powershell.exe','-NoProfile','-NonInteractive','-File',str(wrapper),'-Force'],capture_output=True,text=True);self.assertEqual(result.returncode,7);self.assertEqual(json.loads(result.stdout),['--force'])
  vbs=self.root/'fixture.vbs';text=(here/'split-texts-hidden.vbs').read_text();text='\n'.join('code = sh.Run("cmd.exe /c exit7", 0, True)' if line.startswith('code = ') else line for line in text.splitlines()).replace('/c exit7','/c exit 7');vbs.write_text(text);native=subprocess.run(['cscript.exe','//B','//Nologo',str(vbs)],capture_output=True,text=True,creationflags=subprocess.CREATE_NO_WINDOW);self.assertEqual(native.returncode,7)
 def test_backup_changed_during_read_keeps_old_parts_and_retains_only_local_staging(self):
  self.run_split();before=(self.base/'texts-parts/manifest.json').read_bytes();original=pathlib.Path.open;source=self.source;changed=[]
  class Reader:
   def __init__(self,handle):self.handle=handle
   def __enter__(self):return self
   def __exit__(self,*args):self.handle.close()
   def read(self,length):
    data=self.handle.read(length)
    if not data and not changed:
     with original(source,'ab') as out:out.write(b'fixture concurrent backup change')
     changed.append(True)
    return data
  def opened(path,*args,**kwargs):
   handle=original(path,*args,**kwargs)
   return Reader(handle) if path==source and args and args[0]=='rb' else handle
  with patch.object(pathlib.Path,'open',opened),self.assertRaisesRegex(RuntimeError,'backup changed'):self.run_split(force=True)
  self.assertEqual((self.base/'texts-parts/manifest.json').read_bytes(),before);self.assertFalse((self.base/'texts-parts-history').exists())
 def test_consumer_other_functions_unchanged_and_wrapper_has_no_task_or_delete_actions(self):
  here=pathlib.Path(__file__).parent;plan=json.loads((here/'legacy-phone-plan.json').read_text());old=ast.parse(pathlib.Path(plan['managedConsumer']).read_text(encoding='utf-8-sig'));new=ast.parse((here/'assistant_tools.py').read_text());functions=lambda tree:{n.name:ast.dump(n,include_attributes=False) for n in tree.body if isinstance(n,ast.FunctionDef) and n.name!='cmd_texts'};self.assertEqual(functions(old),functions(new));wrapper=(here/'split-texts.ps1').read_text();self.assertNotIn('Remove-Item',wrapper);self.assertNotIn('Register-ScheduledTask',wrapper);self.assertNotIn('Set-ScheduledTask',wrapper);self.assertIn('param([switch]$Install,[switch]$Force)',wrapper)

if __name__=='__main__':unittest.main()
