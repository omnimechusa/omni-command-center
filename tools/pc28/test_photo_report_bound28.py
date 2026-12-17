"""Mock transport only; proves frozen URL/MIME/header/stream limits without network."""
import hashlib,json,pathlib,tempfile,types,unittest
from unittest.mock import patch
import requests
import photo_report_retry32_28 as m

class BoundTests(unittest.TestCase):
 def setUp(self):
  self.temp=tempfile.TemporaryDirectory(prefix='pdf-bound-fixture-',dir='C:/OmniAgent/raw27-fix');self.root=pathlib.Path(self.temp.name);self.url='https://res.cloudinary.com/fixture/raw/upload/report.pdf';self.proof={'techReportURL':self.url,'visitId':'fixture-visit','visitRecord':{'id':'fixture-visit','techReport':self.url}};self.patched=patch.object(m,'URL_SHA',hashlib.sha256(self.url.encode()).hexdigest());self.patched.start();self.calls=[]
 def tearDown(self):self.patched.stop();self.temp.cleanup()
 def session(self,headers,blocks):
  calls=self.calls
  class Response:
   status_code=200
   def __init__(self):self.headers=headers
   def __enter__(self):return self
   def __exit__(self,*args):pass
   def iter_content(self,chunk_size):
    for block in blocks:yield block
  class Session:
   trust_env=True;auth=None
   def __init__(self):self.cookies=types.SimpleNamespace(clear=lambda:None)
   def prepare_request(self,request):return request.prepare()
   def send(self,prepared,**kwargs):calls.append({'url':prepared.url,'headers':dict(prepared.headers),'options':kwargs,'trust_env':self.trust_env});return Response()
  return Session
 def test_same_url_pdf_download_and_security_options(self):
  data=b'%PDF-1.4\nsynthetic fixture';session=self.session({'content-type':'application/pdf','content-length':str(len(data))},[data])
  with patch.object(m.requests,'Session',session):target=m.download_same(self.proof,self.root)
  self.assertEqual(target.read_bytes(),data);self.assertEqual(self.calls[0]['url'],self.url);self.assertFalse(self.calls[0]['options']['allow_redirects']);self.assertFalse(self.calls[0]['trust_env']);self.assertNotIn('Authorization',self.calls[0]['headers']);self.assertNotIn('Cookie',self.calls[0]['headers']);self.assertEqual(m.CAP,32_000_000)
 def test_advertised_over32mb_stops_before_body(self):
  session=self.session({'content-type':'application/pdf','content-length':'32000001'},[])
  with patch.object(m.requests,'Session',session),self.assertRaisesRegex(RuntimeError,'Declared PDF length'):m.download_same(self.proof,self.root)
  self.assertFalse((self.root/'tech-report.partial').exists())
 def test_unknown_length_stream_cannot_exceed_cap(self):
  session=self.session({'content-type':'application/pdf'},[b'%PDF-123',b'overflow'])
  with patch.object(m,'CAP',10),patch.object(m.requests,'Session',session),self.assertRaisesRegex(RuntimeError,'Stream exceeds'):m.download_same(self.proof,self.root)
  self.assertLessEqual((self.root/'tech-report.partial').stat().st_size,10);self.assertFalse((self.root/'tech-report.pdf').exists())
  receipt=json.loads((self.root/'download.private.json').read_text());self.assertEqual(receipt['status'],'blocked_stream_size');self.assertEqual(receipt['bytesSaved'],(self.root/'tech-report.partial').stat().st_size)
 def test_nonpdf_content_type_stops_before_body(self):
  with patch.object(m.requests,'Session',self.session({'content-type':'text/html'},[])),self.assertRaisesRegex(RuntimeError,'declaredapplication/pdf'):m.download_same(self.proof,self.root)
  self.assertFalse((self.root/'tech-report.partial').exists())
 def test_declared_and_stream_lengths_must_match(self):
  with patch.object(m.requests,'Session',self.session({'content-type':'application/pdf','content-length':'50'},[b'%PDF-fixture'])),self.assertRaisesRegex(RuntimeError,'byte counts differ'):m.download_same(self.proof,self.root)
 def test_different_visit_url_rejected_without_transport(self):
  changed={**self.proof,'techReportURL':'https://res.cloudinary.com/fixture/other.pdf'}
  with patch.object(m.requests,'Session',side_effect=AssertionError('no network')),self.assertRaisesRegex(RuntimeError,'provenance differs'):m.download_same(changed,self.root)

if __name__=='__main__':unittest.main()
