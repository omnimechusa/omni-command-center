"""Nonfinancial job-type expectations from read-only BuildOps; same operating projection cadence."""
import pathlib,sys,json,datetime,os,decimal
def billed(invoices):
 result={};seen=set()
 for row in invoices:
  if not row.get('id')or row['id']in seen:raise ValueError('Invoice duplicate/missing identity')
  seen.add(row['id'])
  if str(row.get('status','')).lower()not in {'posted','exported'}or row.get('voidDate')or row.get('deletedDateTime'):continue
  number=str(row.get('jobNumber')or row.get('projectNumber')or'')
  if not number:continue
  amount=decimal.Decimal(str(row.get('totalAmount')))
  if not amount.is_finite():raise ValueError('Nonfinite invoice total')
  result[number]=result.get(number,decimal.Decimal(0))+amount
 return {k:float(v)for k,v in result.items()}
def run(root):
 sys.path.insert(0,'C:/OmniAgent/common');import bo
 status,rows=bo.pageall('jobs')
 if status!=200 or not isinstance(rows,list):raise RuntimeError('Job type catalog GET failed; last good rules retained')
 docs={}
 for row in rows:
  number=str(row.get('customIdentifier')or row.get('jobNumber')or'')
  if not number:continue
  docs[number]={'number':number,'jobTypeName':row.get('jobTypeName'),'status':row.get('status'),'completedDate':row.get('completedDate'),'tags':[{'tagName':t.get('tagName')or t.get('name')}if isinstance(t,dict)else t for t in row.get('tags',[])]}
 stamp=datetime.datetime.now(datetime.timezone.utc).isoformat();value={'updatedAt':stamp,'writer':'Existing Omni CC Parking Ingest / BuildOps jobs GET','cadenceHours':1,'docs':docs};p=pathlib.Path(root)/'boards/operations/job-money31c.json';p.parent.mkdir(parents=True,exist_ok=True);raw=json.dumps(value,allow_nan=False).encode();tmp=p.with_suffix('.json.tmp');tmp.write_bytes(raw);os.replace(tmp,p);assert p.read_bytes()==raw
 status,invoices=bo.pageall('invoices')
 if status!=200 or not isinstance(invoices,list):raise RuntimeError('Issued invoices GET failed; prior owner totals retained')
 totals=billed(invoices);amounts={}
 for row in rows:
  number=str(row.get('customIdentifier')or row.get('jobNumber')or'')
  if not number:continue
  cost=row.get('costAmount');cost=float(cost)if cost is not None else None
  if cost is not None and not __import__('math').isfinite(cost):raise ValueError('Nonfinite supplied job cost')
  amounts[number]={'number':number,'billedToDate':totals.get(number,0),'suppliedCost':cost}
 owner={'updatedAt':stamp,'writer':value['writer'],'cadenceHours':1,'source':'BuildOps posted/exported invoice gross totals, void/draft/deleted excluded; costAmount is the supplied job cost field, not an inferred budget or claimed complete cost ledger','docs':amounts};p=pathlib.Path(root)/'boards/finance/job-money31c.json';p.parent.mkdir(parents=True,exist_ok=True);raw=json.dumps(owner,allow_nan=False).encode();tmp=p.with_suffix('.json.tmp');tmp.write_bytes(raw);os.replace(tmp,p);assert p.read_bytes()==raw
 return {'jobs':len(docs),'invoices':len(invoices),'ownerFinancialRows':len(amounts)}
