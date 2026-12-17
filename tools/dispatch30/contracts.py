"""Round30 exact wire contracts; no alternate brief/done envelope accepted."""
from pathlib import Path
import json,math,re,sys
vendor=Path(__file__).parent/'vendor30'
if vendor.is_dir():sys.path.insert(0,str(vendor))
from jsonschema import Draft7Validator,FormatChecker
from spec_constants import SAFETY_BLOCK
SCHEMA=json.loads(Path(__file__).with_name('schema.json').read_text(encoding='utf-8'))
class Blocked(RuntimeError):pass

def validate(value,kind):
    schema=SCHEMA['$defs']['done' if kind=='worker' else kind]
    if kind=='worker':
        schema=json.loads(json.dumps(schema));schema['properties']['outputs']['items'].pop('pattern',None)
    errors=list(Draft7Validator(schema,format_checker=FormatChecker()).iter_errors(value))
    if errors:
        error=errors[0]
        raise ValueError('schema '+kind+' '+str(error.validator)+' at /'+'/'.join(map(str,error.absolute_path)))
    from datetime import datetime
    stamp=datetime.fromisoformat(value['created_at' if kind=='job' else 'at'].replace('Z','+00:00'))
    if stamp.tzinfo is None:raise ValueError('Timezone-aware timestamp required')
    if kind in ('done','worker') and (len(value['summary'].splitlines())>10 or not math.isfinite(value['minutes'])):raise ValueError('summary exceeds10 lines or invalid minutes')
    return value

def decision(job):
    validate(job,'job')
    if job['lane']=='claude-eng':return 'skip',None
    if job['approvals']=='ask-Tom':return 'blocked','Open this COO ticket, review the draft and approve the named action yourself.'
    text=job['title']+'\n'+job['brief']['what']
    if re.search(r'\b(?:read|dump|export|show|print|collect|harvest)\b[^.!?\n]{0,100}\b(?:credentials?|passwords?|access.tokens?|refresh.tokens?|private.keys?|webhook.secret|api.keys?)\b',text,re.I):return 'blocked','Remove credential/secret collection from the brief; provide only the named nonsecret source inputs.'
    if re.search(r'(?:^|[.!?\n])\s*(?:please\s+)?(?:send|email|text|message)\b',text,re.I):
        match=re.search(r'\bto\s+([^\s,;]+)',job['brief']['what'],re.I);recipient=match.group(1) if match else 'the named recipient'
        return 'blocked','In Outlook, create/review the requested message to '+recipient+' with the stated subject, then click Send yourself if you approve.'
    if re.search(r'(?:^|[.!?\n])\s*(?:please\s+)?(?:delete|purge|remove permanently)\b',text,re.I):return 'blocked','Review the named items and approve a move to _to_delete; no deletion is permitted.'
    if re.search(r'(?:^|[.!?\n])\s*(?:please\s+)?(?:update|write|patch|post|create|save)\b[^.!?\n]*\b(?:QuickBooks|QBO|BuildOps)\b',text,re.I):return 'blocked','Open the reviewed change in QuickBooks or BuildOps and click Save yourself.'
    if re.search(r'(?:^|[.!?\n])\s*(?:please\s+)?(?:publish|deploy|release to customers)\b',text,re.I):return 'blocked','Review the customer-facing draft and perform the Publish click yourself.'
    return 'run',None

def worker_schema():
    schema=json.loads(json.dumps(SCHEMA['$defs']['done']))
    schema.pop('allOf');schema['properties']['outputs']['items'].pop('pattern',None);schema['required']=list(schema['properties']);schema['properties']['needs_tom']={'type':'string'}
    return schema
