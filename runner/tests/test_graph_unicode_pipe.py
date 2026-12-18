import io
import json
from pathlib import Path
import sys
import types
import unittest
from contextlib import contextmanager
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'src'))
import graph_worker


class UnicodePipeTest(unittest.TestCase):
    def test_mail_body_survives_windows_cp1252_stdout(self):
        expected={'value':[{'id':'fixture','body':{'content':'你好 — 😀'}}]}
        @contextmanager
        def opening(**kwargs):
            yield types.SimpleNamespace(request=lambda *args:expected)
        fake=types.SimpleNamespace(open_graph=opening,trial_record=None)
        raw=io.BytesIO();stream=io.TextIOWrapper(raw,encoding='cp1252')
        with patch.dict(sys.modules,{'mailgraph':fake}),patch.object(sys,'argv',['worker','/me/messages?$top=1']),patch.object(sys,'stdout',stream):
            graph_worker.main()
        self.assertEqual(json.loads(raw.getvalue().decode('utf-8')),expected)
        stream.detach()


if __name__=='__main__':unittest.main()
