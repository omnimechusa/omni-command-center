import unittest,datetime as dt
from copy import deepcopy
from dispatch19 import enrich_visits,assignment
from flows19 import failure_export,route_todo,other_owner,reply_flow,clean_definition

class DispatchTests(unittest.TestCase):
 def test_bounded_pacific_dates_and_unknown_not_author(self):
  rows=[{'id':'today','scheduledFor':'2026-12-10T16:00:00Z'},{'id':'tomorrow','scheduledFor':'2026-12-12T07:59:00Z'},{'id':'later','scheduledFor':'2026-12-12T08:00:00Z'},{'id':'before','scheduledFor':'2026-12-10T07:59:00Z'}];calls=[]
  def get(path):calls.append(path);return 200,{'submittedBy':{'name':'Author'},'audit':{'createdBy':'Office'}}
  audit=enrich_visits(rows,get,dt.date(2026,12,10))
  self.assertEqual(calls,['/v1/visits/today?include=technicians','/v1/visits/tomorrow?include=technicians']);self.assertEqual(audit['unknown'],2);self.assertEqual(rows[0]['technicianName'],'unknown');self.assertTrue(rows[1]['scheduledLocal'].startswith('2026-12-11'))
 def test_explicit_assignment_and_failed_read(self):
  self.assertEqual(assignment({'primaryTechnician':{'id':'a','name':'Jack'},'extraTechnicians':[]})[0],'Jack');self.assertEqual(assignment({'primaryTechnician':None,'extraTechnicians':[]})[2],'unassigned')
  rows=[{'id':'x','scheduledFor':'2026-12-10T12:00:00-08:00'}];audit=enrich_visits(rows,lambda _: (403,{}),dt.date(2026,12,10));self.assertEqual(audit['failedReads'],1);self.assertEqual(rows[0]['assignmentStatus'],'unknown')

class DispatchAddon26(unittest.TestCase):
 def test_primary_then_extras_and_absent_keys_are_not_unassigned(self):
  self.assertEqual(assignment({'primaryTechnician':{'id':'p','firstName':'Primary','lastName':'Tech'},'extraTechnicians':[{'id':'e','name':'Extra Tech'}]}),('Primary Tech; Extra Tech','p;e','assigned'))
  self.assertEqual(assignment({'primaryTechnician':None,'extraTechnicians':[]})[2],'unassigned')
  self.assertEqual(assignment({'primaryTechnician':None})[2],'unknown')
  self.assertEqual(assignment({'extraTechnicians':[]})[2],'unknown')
  self.assertEqual(assignment({'submittedBy':{'name':'Author'},'audit':{'name':'Office'},'timesheets':[{'name':'Not an assignment'}],'assignedTechnicians':[{'name':'Legacy'}]})[2],'unknown')

class FlowTests(unittest.TestCase):
 def test_rollover_math_and_schedule_remain_exact(self):
  original={'triggers':{'Recurrence':{'type':'Recurrence','recurrence':{'frequency':'Day','interval':1}}},'actions':{'Today':{'type':'Compose','inputs':'original date expression'},'NextBiz':{'type':'Compose','inputs':'original push expression'}}}
  made=failure_export(original,'Assistant - To Do rollover');self.assertEqual(made['actions']['Work19']['actions'],original['actions']);self.assertEqual(made['triggers'],original['triggers']);self.assertEqual(made['actions']['Failure_export19']['runAfter'],{'Work19':['Failed','TimedOut']})
  write=made['actions']['Failure_export19']['actions']['Failure_upsert19']['actions']['Failure_write19'];self.assertNotEqual(write['inputs']['parameters']['parameters/headers']['IF-MATCH'],'*')
 def test_owners_and_tom_actions(self):
  self.assertTrue(other_owner('Jack to confirm with Liz'));self.assertTrue(other_owner('Confirm quote','Josh'));self.assertFalse(other_owner('Call Jack to confirm'));self.assertFalse(other_owner('Confirm quote','Tom Mitchell'))
  original={'actions':{'Req':{},'Condition':{'actions':{'Add_a_to-do_(V3)':{'inputs':{'parameters':{'folderId':'Tom','body/title':'original title','body/dueDateTime/dateTime':'original due'}}}}}}}
  made=route_todo(original,'Tom','Waiting');params=made['actions']['Condition']['actions']['Add_a_to-do_(V3)']['inputs']['parameters'];self.assertEqual(params['body/dueDateTime/dateTime'],'original due');self.assertEqual(params['body/title'],'original title');self.assertIn("'Waiting'",params['folderId'])
 def test_mail_rejects_unrecognized_requests_and_has_no_send(self):
  original={'triggers':{'file':{'type':'OpenApiConnection','inputs':{'authentication':'injected'}}},'actions':{'Get_file_content':{'type':'Compose'},'Compose':{'type':'Compose'},'Apply_to_each':{'type':'Foreach','actions':{},'runAfter':{'Compose':['Succeeded']}},'Delete_file':{'type':'Compose','runAfter':{'Apply_to_each':['Succeeded']}}}}
  made=reply_flow(original);names=[];operations=[]
  def walk(value):
   if isinstance(value,dict):
    if 'actions' in value:names.extend(value['actions'])
    host=value.get('inputs',{});host=host if isinstance(host,dict) else {}
    if 'host' in host:operations.append(host['host'].get('operationId'))
    for child in value.values():walk(child)
   elif isinstance(value,list):
    for child in value:walk(child)
  walk(made);self.assertEqual(len(names),len(set(names)));self.assertNotIn('SendEmailV2',operations);self.assertNotIn('SendDraftEmail',operations);self.assertNotIn('authentication',str(made));self.assertIn('createReply',str(made));self.assertIn('PATCH',str(made))

if __name__=='__main__':unittest.main()
