import sys,json,base64
from http.server import ThreadingHTTPServer,BaseHTTPRequestHandler
sys.path.insert(0,'C:/OmniAgent/common')
from mailgraph import open_graph,MailGraph
import requests
with open_graph(dry_run=True) as authenticated:
 auth_headers=dict(authenticated.session.headers)
class Handler(BaseHTTPRequestHandler):
 def log_message(self,*args):pass
 def do_POST(self):
  try:
   args=json.loads(self.rfile.read(int(self.headers['Content-Length'])))
   path=args['path']
   if not (path.startswith('/me/messages') or path.startswith('/me/mailFolders') or path.startswith('/me/calendarView') or path.startswith('/me/outlook/') or path.startswith('https://graph.microsoft.com/v1.0/me/')):raise ValueError('Mailbox GET-only endpoint required')
   binary=path.endswith('/$value')
   with requests.Session() as session:
    session.headers.update(auth_headers)
    value=MailGraph(session,dry_run=True).request('GET',path,binary=binary)
   if binary:value={'__binary':True,'base64':base64.b64encode(value).decode()}
   body=json.dumps(value).encode();self.send_response(200)
  except Exception as e:body=json.dumps({'error':str(e)}).encode();self.send_response(403)
  self.send_header('Content-Type','application/json');self.end_headers()
  try:self.wfile.write(body)
  except (BrokenPipeError,ConnectionResetError):pass
print('R22 read-only mailbox broker on 127.0.0.1:9122',flush=True)
ThreadingHTTPServer(('127.0.0.1',9122),Handler).serve_forever()
