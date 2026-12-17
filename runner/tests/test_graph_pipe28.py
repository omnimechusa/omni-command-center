"""Child-pipe Unicode regression with a fake host auth client, no real network."""
import json
import os
from pathlib import Path
import subprocess
import sys
import unittest

ROOT=Path(__file__).resolve().parents[1]


class GraphPipeTests(unittest.TestCase):
    def test_utf8_body_survives_cp1252_child_stdout_default(self):
        code='''import sys,types,contextlib,runpy
root=sys.argv[1];sys.path.insert(0,root)
class Client:
 def request(self,method,path):
  assert method=='GET' and path=='/me/messages/fixture'
  return {'body':{'content':'Chinese: \\u4e2d\\u6587; emoji: \\U0001f642; punctuation: \\u2014'}}
@contextlib.contextmanager
def opened(**kwargs):
 assert kwargs=={'dry_run':True}
 yield Client()
fake=types.ModuleType('mailgraph');fake.open_graph=opened
sys.modules['mailgraph']=fake
sys.argv=[root+'/graph_worker.py','/me/messages/fixture']
runpy.run_path(sys.argv[0],run_name='__main__')
'''
        result=subprocess.run([sys.executable,'-B','-c',code,str(ROOT/'src')],capture_output=True,
            env={**os.environ,'PYTHONIOENCODING':'cp1252'},timeout=10)
        self.assertEqual(result.returncode,0,result.stderr.decode('utf-8',errors='replace'))
        self.assertEqual(json.loads(result.stdout.decode('utf-8'))['body']['content'],'Chinese: 中文; emoji: 🙂; punctuation: —')


if __name__=='__main__':unittest.main()
