import json,sys,tempfile,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'src'))
from fk_mailcoverage28 import context_only_fact,missing_mail_facts
from policy import Blocked
class ContextTests(unittest.TestCase):
    def test_identity_scope_requires_actual_office_source_and_keeps_technical_facts(self):
        context=[{'sourceId':'S1','subject':'Bid delivered: FAKE project','text':'FAKE bid delivery event; no field instructions.'}]
        identity={'sourceId':'S1','fact':'The source concerns HVAC work for the FAKE project identified as Z6.'}
        self.assertTrue(context_only_fact(identity,context));self.assertFalse(context_only_fact(identity,[]))
        self.assertFalse(context_only_fact(identity,[{**context[0],'subject':'Actual site work'}]))
        self.assertFalse(context_only_fact(identity,[{**context[0],'text':'Work awarded.'}]))
        for fact in ['The source concerns a required 24 inch clearance.','The source concerns site access and permits.','The source concerns wiring two safety stations.','The source concerns a project with a 24 inch line.','The source concerns a project with an operating valve.']:
            self.assertFalse(context_only_fact({'sourceId':'S1','fact':fact},context))
    def test_audit_receives_complete_context_and_rejects_concrete_context_waiver(self):
        fact={'sourceId':'S1','fact':'Site access requires a 24 inch clearance.'};captured=[]
        def invoke(prompt,*args,**kwargs):
            captured.append(prompt);return {'exitCode':0,'timedOut':False,'toolEvents':0},{'allFactsChecked':True,'reviewedFactIds':['F1'],'missingFactIds':[],'contextOnlyFactIds':['F1']}
        with tempfile.TemporaryDirectory() as directory:
            with self.assertRaises(Blocked):missing_mail_facts([fact],[],{},Path(directory),invoke,source_contexts=[{'sourceId':'S1','subject':'Bid delivered: FAKE','text':'FULL FAKE SOURCE'}])
        self.assertIn('FULL FAKE SOURCE',captured[0])
if __name__=='__main__':unittest.main()
