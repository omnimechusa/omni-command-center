"""Additive PO purchase descriptions; never infer an item from a job or vendor."""
from decimal import Decimal,InvalidOperation
from html import unescape
from html.parser import HTMLParser

class _Text(HTMLParser):
 def __init__(self):super().__init__();self.parts=[]
 def handle_data(self,data):self.parts.append(data)

def plain(value):
 if not isinstance(value,(str,int,float,Decimal)) or isinstance(value,bool):return ''
 p=_Text();p.feed(str(value));return ' '.join(unescape(' '.join(p.parts)).split())

def first(row,*keys):
 for key in keys:
  value=row.get(key)
  if value is not None and value!='':return value
 return ''

def describe(row):
 # Existing v61 fields remain unchanged. These fields describe actual PO contents only.
 source=next((row[k] for k in ('purchaseOrderLines','lines','lineItems','line_items') if row.get(k)),[])
 if isinstance(source,dict):source=first(source,'items','rows','value')
 lines=[]
 for line in source if isinstance(source,list) else []:
  if not isinstance(line,dict):continue
  item=line.get('item') if isinstance(line.get('item'),dict) else {}
  text=plain(first(line,'description','itemDescription','name','itemName','memo') or first(item,'description','name'))
  if not text:continue
  quantity=first(line,'quantity','qty','orderedQuantity');qty=''
  try:
   number=Decimal(str(quantity))
   if number.is_finite():qty=format(number.normalize(),'f')
  except (InvalidOperation,ValueError):pass
  lines.append({'description':text,'quantity':qty,'text':(qty+'x ' if qty else '')+text})
 memo=plain(first(row,'description','memo','notes','title','desc'))
 full='; '.join(line['text'] for line in lines) if lines else memo
 short=full if len(full)<=160 else full[:157].rstrip()+'…'
 empty_record='purchaseOrderLines'in row and not lines and not memo and row.get('totalCost')==0
 return {'poDescription':short,'poDescriptionFull':full,'poLines':lines,'poDescriptionSource':row.get('poLineSource')or'BuildOps PO lines' if lines else 'BuildOps PO description/memo' if memo else 'Not supplied by BuildOps','poDescriptionMissingReason':'' if full else 'BuildOps contains no line items or memo on this $0 PO record; no purchase contents have been entered.'if empty_record else'The PO API returned no line items or description/memo; refresh cannot invent what was purchased.',**({'poLinesAsOf':row['poLinesAsOf']}if row.get('poLinesAsOf')else{}),**({'poLineRefreshError':row['poLineRefreshError']}if row.get('poLineRefreshError')else{})}

def publish_index(rows,folder,at):
 """Publish only operating descriptions, never raw backups, prices or finance."""
 import json,pathlib,os
 folder=pathlib.Path(folder);folder.mkdir(parents=True,exist_ok=True);docs={}
 for row in rows:
  number=str(first(row,'poNumber','purchaseOrderNumber','po'))
  if not number:continue
  docs[number]={'po':number,**describe(row)}
 data={'updatedAt':at,'writer':'Omni Lead Times / read-only BuildOps PO pull','cadenceHours':24,'docs':docs};target=folder/'po-descriptions31.json';temp=target.with_suffix('.json.tmp');encoded=json.dumps(data,ensure_ascii=False,allow_nan=False).encode('utf-8');temp.write_bytes(encoded);os.replace(temp,target)
 if target.read_bytes()!=encoded:raise RuntimeError('PO description index readback failed')
 return data
