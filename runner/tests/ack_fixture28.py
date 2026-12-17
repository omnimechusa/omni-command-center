"""Explicit synthetic host ACK fixture. No Flow/Graph/auth or production import."""
import hashlib

class SyntheticAck:
 def __init__(self,ready=True,fail=False,wrong_hash=False,done_only=False,events=None):
  self.ready=ready;self.fail=fail;self.wrong_hash=wrong_hash;self.done_only=done_only;self.events=events if events is not None else []
 def available(self):return self.ready
 def before_add(self,*,relative_path,raw_body):self.events.append(('attempt',relative_path))
 def wait_for_add(self,*,relative_path,raw_body,runtime_guard=None):
  self.events.append(('ack',relative_path))
  if self.fail:raise TimeoutError('FAKE unconfirmed Flow')
  if self.done_only:return {'doneFolder':True}
  digest=hashlib.sha256(raw_body).hexdigest()
  return {'verified':True,'requestSHA256':digest,'getContentSHA256':'0'*64 if self.wrong_hash else digest,'flowAddSucceeded':True,'createdTaskId':'FAKE_CREATED_TASK_28','graphTaskId':'FAKE_CREATED_TASK_28','graphTaskMatched':True,'flowRunId':'FAKE_FLOW_RUN_28','cleanupPending':False,'ackWAL':'FAKE_LOCAL_ACK_WAL_28','sourceSnapshots':{'FAKE_SOURCE':'1'*64}}
