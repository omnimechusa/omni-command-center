from pathlib import Path
import sys
import unittest
from unittest.mock import Mock,patch
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'src'))
from selected_read28 import selected_read,DRIVE,PREFIX
from sources import selected_site_get


class SelectedRead(unittest.TestCase):
    def test_exact_unicode_binary_payload_and_existing_GET_shape(self):
        raw=b'\xef\xbb\xbf'+ '{"text":"François 🤖"}\r\n'.encode('utf-8')
        session=Mock();session.get.return_value=Mock(ok=True,content=raw)
        token=Mock(return_value='fixture-never-real-token')
        self.assertEqual(selected_read(PREFIX+'gate/source α.json',token,session),raw)
        session.get.assert_called_once_with('https://graph.microsoft.com/v1.0/drives/'+DRIVE+'/root:/Open%20Construction%20Projects/Claude%20outputs/gate/source%20%CE%B1.json:/content',headers={'Authorization':'Bearer fixture-never-real-token'},timeout=90)
        token.assert_called_once_with()

    def test_invalid_source_never_authenticates_or_requests(self):
        token=Mock();session=Mock()
        for path in ('elsewhere/file',PREFIX+'../file',PREFIX+'x?x',PREFIX+'x#x',PREFIX+'x\\x'):
            with self.assertRaises(ValueError):selected_read(path,token,session)
        token.assert_not_called();session.get.assert_not_called()

    def test_source_http_failure_returns_no_payload(self):
        session=Mock();session.get.return_value=Mock(ok=False,status_code=403)
        with self.assertRaisesRegex(RuntimeError,'HTTP_403'):selected_read(PREFIX+'gate/x',lambda:'fixture',session)

    def test_host_invokes_only_deployed_venv_helper_without_repo(self):
        with patch('sources.Path.exists',return_value=True),patch('sources.subprocess.run',return_value=Mock(returncode=0,stdout=b'\x00\xffsource')) as run:
            self.assertEqual(selected_site_get(PREFIX+'gate/source.json'),b'\x00\xffsource')
            args=run.call_args.args[0]
            self.assertEqual(Path(args[0]),Path('C:/OmniAgent/runner/.venv28/Scripts/python.exe'))
            self.assertEqual(Path(args[2]),Path('C:/OmniAgent/runner/src/selected_read28.py'))
            self.assertNotIn('C:/AI',str(args))
            self.assertTrue(run.call_args.kwargs['capture_output'])


if __name__=='__main__':unittest.main()
