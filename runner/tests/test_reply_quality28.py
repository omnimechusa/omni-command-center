"""Regression proofs for main's source/folder and actual app fill failures."""
import copy
import json
from pathlib import Path
import subprocess
import sys
import unittest

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'src'))
from reply_quality import filing_search,whole_draft_question,is_security_notice,folder_evidence,literal_job_numbers,enforce_filing
from reply_evidence import flyer_reference,original_flyer
from policy import Blocked


def inventory():
    paths=["Inbox/GC's/Omega/6-12 Pulse","Inbox/GC's/Omega/Follow Up/12-15 Mechanical Solutions TI-Tacoma-Omega",
        "Inbox/GC's/ACG/Glacier Pointe","Inbox/GC's/InnSpace","Inbox/GC's/Mountain West Development/Rianna Unit Conversion",
        'Inbox/Company Emails/Training','Inbox/End Users/Residential','Inbox/Company Emails','Inbox/Personal']
    return {str(i):{'id':str(i),'name':p.split('/')[-1],'path':p} for i,p in enumerate(paths)}


class QualityTests(unittest.TestCase):
    def search(self,subject,body='',sender='sender@example.test',hints=()):
        return filing_search({'subject':subject,'body':body,'from':{'email':sender}},inventory(),hints)

    def test_subject_job_overrides_wrong_sender_job(self):
        value=self.search('Mechanical Solutions TI','Any VE options?',hints=[{'folderId':'0'}])
        self.assertIn('Mechanical Solutions',value['candidates'][0]['path'])
        self.assertNotIn('0',[r['key'] for r in value['candidates']])

    def test_invoice_job_folder_requires_literal_job_number_not_invoice_or_history(self):
        inv={'j':{'id':'j','name':'Job 12345 Example','path':"Inbox/GC's/Example/Job 12345 Example"},
            'ar':{'id':'ar','name':'Unrelated Project Billings','path':'Inbox/Accounting/AR/Unrelated Project Billings'}}
        packet={'subject':'Vendor invoice 12345','body':'Please bill this invoice.','job':'12345','learnedFolder':inv['j']['path']}
        self.assertFalse(folder_evidence(packet,inv['j'])['allowed'])
        self.assertFalse(folder_evidence(packet,inv['ar'])['allowed'])
        packet['body']='Please bill this invoice for Job #12345.'
        self.assertEqual(literal_job_numbers(packet),{'12345'})
        self.assertTrue(folder_evidence(packet,inv['j'])['allowed'])
        self.assertFalse(folder_evidence(packet,inv['ar'])['allowed'])

    def test_contract_CAD_is_not_schedule_and_low_confidence_is_blank(self):
        inv={'s':{'id':'s','name':'Work Schedule Info','path':'Inbox/Company Emails/Work Schedule Info'}}
        source={'packet':{'subject':'Example clinic','body':'Please send the subcontract and CAD for engineering drawings.'}}
        row={'folderKey':'s','folderWhy':'Learned sender history','draft':'Thanks!','questions':[]}
        fixed=enforce_filing(row,source,inv)
        self.assertEqual(fixed['folderKey'],'');self.assertEqual(fixed['draft'],'Thanks!')

    def test_unique_project_name_retained_but_shared_or_city_only_not_guessed(self):
        inv={'n':{'id':'n','name':'Nebula PS Restaurant','path':"Inbox/GC's/Builder/Nebula PS Restaurant"}}
        packet={'subject':'Nebula Dampers','body':'Please see the framing detail.'}
        self.assertTrue(folder_evidence(packet,inv['n'],inv)['allowed'])
        inv['x']={'id':'x','name':'Nebula Other Building','path':"Inbox/GC's/Other/Nebula Other Building"}
        self.assertFalse(folder_evidence(packet,inv['n'],inv)['allowed'])
        self.assertFalse(folder_evidence({'subject':'Bothell Lot Q'}, {'id':'b','path':"Inbox/GC's/Builder/Bothell Lot P"},inv)['allowed'])

    def test_verified_same_conversation_filing_retained_except_billing_without_job_number(self):
        folder={'id':'real-folder','path':"Inbox/GC's/Builder/Existing Actual Project"}
        packet={'subject':'A followup','body':'Please check this.','imid':'new','conversationId':'exact',
            'fullThread':[{'internetMessageId':'older','conversationId':'exact','parentFolderId':'real-folder'}]}
        self.assertTrue(folder_evidence(packet,folder)['allowed'])
        packet['fullThread'][0]['conversationId']='unrelated'
        self.assertFalse(folder_evidence(packet,folder)['allowed'])
        packet['fullThread'][0]['conversationId']='exact';packet['subject']='Vendor invoice'
        self.assertFalse(folder_evidence(packet,folder)['allowed'])

    def test_actual_contractor_without_job_does_not_invent_glacier(self):
        value=self.search('Seattle Office_T Stat Location','Keith McManus | Innspace. Confirm control locations.')
        self.assertEqual(value['candidates'][0]['path'],"Inbox/GC's/InnSpace")
        self.assertNotIn('2',[r['key'] for r in value['candidates']])

    def test_new_residential_lead_not_unrelated_old_job(self):
        value=self.search('Hooper changeouts','Nick and his parents are thinking about system changeouts.')
        self.assertEqual(value['candidates'][0]['path'],'Inbox/End Users/Residential')
        self.assertNotIn('4',[r['key'] for r in value['candidates']])

    def test_internal_command_center_training_category(self):
        value=self.search('CC','We should go over this command center, make this a meeting and show how to use it.')
        self.assertEqual(value['candidates'][0]['path'],'Inbox/Company Emails/Training')

    def test_dlp_is_security_not_fyi(self):
        p={'from':{'email':'no-reply@sharepointonline.com'},'body':'Data loss prevention policy reports credit card numbers.'}
        self.assertTrue(is_security_notice(p))
        self.assertEqual(filing_search(p,inventory())['candidates'][0]['path'],'Inbox/Company Emails')

    def test_real_app_fill_and_idk_replace_entire_body(self):
        row={'draft':'Hi Gavyn,\n\nLet me check on that and get back to you!',
            'options':[{'text':'stale alternative'}],
            'questions':[{'id':'facts','anchorText':'Let me check on that and get back to you!',
                'fill':'Hi Gavyn,\n\n{a}!','idk':'Old fallback'}]}
        fixed=whole_draft_question(row)
        self.assertEqual(row['questions'][0]['idk'],'Old fallback')
        source=(Path(__file__).resolve().parents[2]/'app2.js').read_text('utf-8')
        actual=source[source.index('function rqTpl('):source.index('function rqDraft(')]
        js="const fs=require('fs'),vm=require('vm');const i=JSON.parse(fs.readFileSync(0,'utf8'));const ctx={RQ:{opt:{},ans:{}}};vm.createContext(ctx);vm.runInContext(i.actual,ctx);ctx.c=i.card;ctx.c.imid='fixture';const results=[];for(const a of [{v:'Friday at 2 works'},{idk:true},{}]){ctx.RQ.ans.fixture={facts:a};results.push(vm.runInContext('rqFill(c)',ctx));}process.stdout.write(JSON.stringify(results));"
        result=subprocess.run(['node','-e',js],input=json.dumps({'actual':actual,'card':fixed}),text=True,capture_output=True,check=True)
        filled,idk,empty=json.loads(result.stdout)
        self.assertEqual(filled,'Hi Gavyn,\n\nFriday at 2 works!')
        self.assertNotIn('let me check',filled.lower())
        self.assertEqual(filled.count('Hi Gavyn,'),1)
        self.assertEqual(idk,row['draft']);self.assertEqual(empty,row['draft'])

    def test_full_index_not_first_five_hints(self):
        rows=inventory()
        rows.update({f'x{i}':{'id':f'x{i}','name':f'Unrelated {i}','path':f"Inbox/GC's/Other/Unrelated {i}"} for i in range(2141-len(rows))})
        result=filing_search({'subject':'Mechanical Solutions TI'},rows,[{'folderId':'0'}]*5)
        self.assertEqual(result['fullFolderInventoryCount'],2141)
        self.assertEqual(result['candidates'][0]['key'],'1')

    def test_original_flyer_exact_subject_sender_date_and_missing_explicit(self):
        body='From: Jed <jed@example.test>\nSent: Friday, December 4, 2026 2:00 PM\nSubject: NEXIO Max Presentation\nSee attached flyer.'
        self.assertEqual(flyer_reference(body)['subject'],'NEXIO Max Presentation')
        class Reads:
            def __init__(self):self.calls=[]
            def graph_pages(self,path,why):self.calls.append(path);return []
        source=Reads()
        with self.assertRaisesRegex(Blocked,'original_flyer_message_unavailable'):original_flyer(source,{'body':body})
        self.assertTrue(all('subject%20eq' in p and 'receivedDateTime' in p and 'from%2FemailAddress' in p for p in source.calls))

    def test_complete_thread_staged_once_not_duplicated_over_cli_limit(self):
        from reply_pipeline import prompt_for
        thread=[{'body':'entire actual source '*1000}]
        packet={'packetId':'p','packet':{'fullThread':thread},'contexts':{'full source alias':thread}}
        prompt=prompt_for([packet],{})
        content=json.loads(prompt.split('ACTUAL COMPLETE SOURCE RECORDS:\n')[1])[0]
        self.assertEqual(content['packet']['fullThreadContextReference'],'full source alias')
        encoded_body=content['contexts']['full source alias'][0]['body']
        self.assertEqual(''.join(p['text'] for p in encoded_body['orderedTextChunks']),thread[0]['body'])


if __name__=='__main__':unittest.main()
