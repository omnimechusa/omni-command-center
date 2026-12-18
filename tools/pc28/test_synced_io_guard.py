"""Isolated local fixtures only. No real synced feed, job, credentials or cleanup."""
import builtins
import importlib.util
import io
import json
import os
from pathlib import Path
import shutil
import tempfile
import unittest
import uuid
from unittest.mock import patch

SPEC=importlib.util.spec_from_file_location('synced_io_guard',Path(__file__).with_name('synced_io_guard.py'))
MODULE=importlib.util.module_from_spec(SPEC);SPEC.loader.exec_module(MODULE)
Guard=MODULE.Guard;Refused=MODULE.SyncedCopyRefused


class SyncedGuardTests(unittest.TestCase):
    def setUp(self):
        self.base=Path('C:/OmniAgent/synced-io-guard-tests')/uuid.uuid4().hex
        self.sync=self.base/'fixture-sync';self.local=self.base/'local';self.sync.mkdir(parents=True)
        self.guard=Guard('fixture-feed',sync_roots=[self.sync],local_root=self.local,redirect_artifacts=True)
    def rows(self):return [json.loads(line) for line in self.guard.log.read_text(encoding='utf-8').splitlines()]

    def test_normal_feed_schema_bytes_and_final_path_unchanged(self):
        target=self.sync/'boards/cc/replyq.json';target.parent.mkdir(parents=True)
        raw=b'{"docs":{"fixture":{"draft":"Approved fixture","sourceHash":"abc"}},"updatedAt":"fixture"}\n'
        with self.guard.install():target.write_bytes(raw)
        self.assertEqual(target.read_bytes(),raw)
        self.assertEqual(json.loads(target.read_bytes())['docs']['fixture']['sourceHash'],'abc')
        self.assertFalse(any(r['event']=='bulk_observed_log_only' for r in self.rows()))

    def test_501_actual_small_normal_feed_files_log_only(self):
        folder=self.sync/'published-photos';folder.mkdir()
        with self.guard.install():
            for number in range(501):(folder/(str(number)+'.jpg')).write_bytes(b'fixture photo')
        self.assertEqual(len(list(folder.iterdir())),501)
        events=[r for r in self.rows() if r['event']=='bulk_observed_log_only']
        self.assertEqual(events[0]['threshold'],'new_files_gt_500');self.assertFalse(events[0]['blocked'])
        self.assertEqual(events[0]['job'],'fixture-feed');self.assertTrue(events[0]['path'].endswith('500.jpg'))

    def test_large_normal_published_photo_is_allowed_threshold_metadata_simulated(self):
        target=self.sync/'published.jpg'
        self.assertEqual(self.guard.destination(target),target)
        self.assertEqual(MODULE.BYTE_LIMIT,200_000_000)
        self.guard.observed(target,200_000_000,new=True) # Counter-only: no large fixture allocation.
        self.assertNotIn('bytes_gt_200MB',self.guard.warned)
        self.guard.observed(target,1)
        event=self.rows()[-1]
        self.assertEqual(event['threshold'],'bytes_gt_200MB');self.assertFalse(event['blocked'])

    def test_raw_tree_copy_refused_before_any_destination_creation(self):
        source=self.base/'raw27';source.mkdir();(source/'raw.json').write_text('{}')
        target=self.sync/'new/innocent'
        with self.guard.install():
            with self.assertRaises(Refused):shutil.copytree(source,target)
        self.assertFalse((self.sync/'new').exists())

    def test_explicit_synced_tempfile_dirs_redirect_all_factories_and_atomic_publish(self):
        originals={k:getattr(tempfile,k) for k in ('mkstemp','mkdtemp','NamedTemporaryFile','TemporaryDirectory')}
        target=self.sync/'feed-health.json';payload=b'{"docs":{"fixture":{"value":1}}}\n'
        with self.guard.install():
            with tempfile.NamedTemporaryFile(dir=target.parent,delete=False) as temporary:
                temporary.write(payload);name=temporary.name
            self.assertTrue(Path(name).is_relative_to(self.guard.temp))
            self.assertEqual(list(self.sync.iterdir()),[])
            os.replace(name,target)
            fd,path=tempfile.mkstemp(dir=self.sync);os.close(fd)
            folder=tempfile.mkdtemp(dir=self.sync)
            directory=tempfile.TemporaryDirectory(dir=self.sync,delete=False)
            self.assertIsInstance(directory,tempfile.TemporaryDirectory)
            for item in (path,folder,directory.name):self.assertTrue(Path(item).is_relative_to(self.guard.temp))
            self.assertEqual(set(self.guard.new),{MODULE.normal(target)})
            self.assertEqual(self.guard.total_bytes,len(payload))
        self.assertEqual(target.read_bytes(),payload)
        self.assertEqual(list(self.sync.iterdir()),[target])
        for key,native in originals.items():self.assertIs(getattr(tempfile,key),native)

    def test_nested_cache_tree_preflight_before_top_directory_creation(self):
        source=self.base/'source';(source/'cache').mkdir(parents=True);(source/'cache/page.json').write_text('{}')
        target=self.sync/'innocent'
        with self.guard.install():
            with self.assertRaises(Refused):shutil.copytree(source,target)
        self.assertFalse(target.exists())

    def test_direct_open_lowlevel_open_mkdir_and_rename_cannot_create_raw(self):
        for number,operation in enumerate((lambda p:builtins.open(p,'wb'),lambda p:io.open(p,'w'),
                lambda p:os.open(p,os.O_CREAT|os.O_WRONLY),lambda p:p.mkdir())):
            target=self.sync/('raw'+str(number))
            with self.guard.install():
                with self.assertRaises(Refused):operation(target)
            self.assertFalse(target.exists())
        source=self.base/'raw27.dat';source.write_bytes(b'raw')
        with self.guard.install():
            with self.assertRaises(Refused):os.replace(source,self.sync/'published.json')
        self.assertTrue(source.exists());self.assertFalse((self.sync/'published.json').exists())

    def test_adjacent_bak_copy2_redirected_without_sync_backup(self):
        feed=self.sync/'feed.json';feed.write_bytes(b'{"docs":{}}')
        with self.guard.install():shutil.copy2(feed,feed.with_suffix('.json.bak'))
        self.assertFalse(feed.with_suffix('.json.bak').exists())
        saved=list(self.guard.backups.rglob('*.bak'))
        self.assertEqual(len(saved),1);self.assertEqual(saved[0].read_bytes(),feed.read_bytes())

    def test_unintegrated_backup_fails_closed_before_create(self):
        guard=Guard('unintegrated',sync_roots=[self.sync],local_root=self.local)
        with guard.install():
            with self.assertRaises(Refused):(self.sync/'feed.json.bak').write_bytes(b'backup')
        self.assertFalse((self.sync/'feed.json.bak').exists())

    def test_adjacent_atomic_staging_local_final_feed_shape_unchanged(self):
        feed=self.sync/'feed.json';staging=self.sync/'feed.json.tmp'
        with self.guard.install():
            staging.write_text('{"docs":{"fixture":1}}',encoding='utf-8')
            self.assertFalse(staging.exists())
            os.replace(staging,feed)
        self.assertEqual(json.loads(feed.read_text()),{'docs':{'fixture':1}})
        self.assertFalse(list(self.sync.glob('*.tmp')))

    def test_tempfile_per_job_local_and_restored_no_system_python_patch(self):
        before=(builtins.open,io.open,os.open,shutil.copyfile,os.environ.get('TEMP'),tempfile.tempdir)
        with self.guard.install():
            with tempfile.NamedTemporaryFile(suffix='.tmp',delete=False) as stream:
                stream.write(b'fixture');name=Path(stream.name)
            self.assertTrue(name.is_relative_to(self.guard.temp))
        self.assertEqual(before,(builtins.open,io.open,os.open,shutil.copyfile,os.environ.get('TEMP'),tempfile.tempdir))

    def test_normal_shutil_tree_copy_allowed_byte_exact(self):
        source=self.base/'feed-source';source.mkdir();(source/'feed.json').write_bytes(b'{"rows":[]}')
        with self.guard.install():shutil.copytree(source,self.sync/'published')
        self.assertEqual((self.sync/'published/feed.json').read_bytes(),b'{"rows":[]}')

    def test_log_contains_job_and_path_but_no_payload(self):
        target=self.sync/'data.json'
        with self.guard.install():target.write_text('PRIVATE FIXTURE BODY')
        text=self.guard.log.read_text(encoding='utf-8')
        self.assertNotIn('PRIVATE FIXTURE BODY',text)

    def test_local_stream_native_and_gzip_tiny_writes_never_account_or_resolve(self):
        import gzip
        local=self.base/'raw27';local.mkdir()
        with self.guard.install():
            with (local/'cache.gz').open('wb') as native:
                self.assertEqual(type(native).__module__,'_io')
                with (patch.object(self.guard,'observed',side_effect=AssertionError('Local write entered accounting')),
                      patch.object(self.guard,'synced',side_effect=AssertionError('Per-write path classification'))):
                    with gzip.GzipFile(fileobj=native,mode='wb') as zipped:
                        for _ in range(10000):zipped.write(b'fixture')
            fd=os.open(local/'plain.bin',os.O_CREAT|os.O_WRONLY)
            self.assertNotIn(fd,self.guard.fds)
            with patch.object(self.guard,'synced',side_effect=AssertionError('Local fd per-write classification')):
                for _ in range(100):os.write(fd,b'fixture')
            os.close(fd)


if __name__=='__main__':unittest.main()
