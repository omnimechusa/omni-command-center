"""Host-owned paragraph IDs eliminate guessed model line coordinates."""
import re
from policy import Blocked
def paragraph_catalog(text):
    lines=text.splitlines(keepends=True);spans=[];start=None
    def add(a,b):
        if a is not None and a<b:spans.append({'id':'P'+str(len(spans)+1),'firstLine':a+1,'lastLine':b,'text':''.join(lines[a:b])})
    for n,line in enumerate(lines):
        if not line.strip():add(start,n);start=None
        elif re.match(r'^#+\s',line):add(start,n);start=None;add(n,n+1)
        elif start is None:start=n
    add(start,len(lines));return spans
def bind_paragraph_edits(edits,catalog):
    indexed={p['id']:p for p in catalog};seen=set();result=[]
    for edit in edits:
        key=edit.get('paragraphId')
        if key not in indexed or key in seen:raise Blocked('FK_patch_paragraph_ID_unknown_or_duplicate')
        seen.add(key);span=indexed[key]
        result.append({'firstLine':span['firstLine'],'lastLine':span['lastLine'],'after':edit['after'],'sourceIds':edit['sourceIds']})
    return result
