"""Monthly QBO invoice billings and customer cash; accounting requests are GET only."""
import datetime,decimal
def periods(today):
 if isinstance(today,str):today=datetime.date.fromisoformat(today)
 first=today.replace(day=1);last=first-datetime.timedelta(days=1)
 return {'current':{'start':first.isoformat(),'end':today.isoformat(),'label':first.strftime('%B %Y')},'previous':{'start':last.replace(day=1).isoformat(),'end':last.isoformat(),'label':last.strftime('%B %Y')}}
def aggregate(invoices,payments,sales,windows,at):
 rows={'Invoice':invoices,'Payment':payments,'SalesReceipt':sales};result={key:{**value,'billings':decimal.Decimal(0),'cashReceived':decimal.Decimal(0),'invoiceCount':0,'paymentCount':0,'salesReceiptCount':0}for key,value in windows.items()}
 for kind,values in rows.items():
  seen={}
  for row in values:
   ident=str(row.get('Id')or'')
   if not ident:raise ValueError('QBO monthly source row lacks its identity')
   if ident in seen:
    if seen[ident]!=row:raise ValueError('QBO monthly source row changed during pagination')
    continue
   seen[ident]=row;day=datetime.date.fromisoformat(row['TxnDate']).isoformat()
   try:amount=decimal.Decimal(str(row['TotalAmt']))
   except(KeyError,decimal.InvalidOperation):raise ValueError('QBO monthly amount was not supplied')from None
   if not amount.is_finite():raise ValueError('QBO monthly amount is not finite')
   if str(row.get('TxnStatus','')).lower()in {'voided','deleted'}:continue
   for value in result.values():
    if value['start']<=day<=value['end']:
     if kind=='Invoice':value['billings']+=amount;value['invoiceCount']+=1
     else:value['cashReceived']+=amount;value['paymentCount'if kind=='Payment'else'salesReceiptCount']+=1
 for value in result.values():
  for key in ['billings','cashReceived']:value[key]=float(value[key].quantize(decimal.Decimal('.01')))
 return {'updatedAt':at,'sourceUpdatedAt':at,'source':'QuickBooks Online GET Invoice, Payment and SalesReceipt','writer':'Existing Omni QBO Live task / billing31.py','cadenceHours':2,'periods':result,'method':'Gross invoice TotalAmt (including tax); customer cash is Payment TotalAmt plus SalesReceipt TotalAmt, before processor fees. No balance filter: paid invoices are included. These are customer receipts, not all bank deposits or net revenue.','accountingWrites':0}
def pull(access,realm,query,today,at):
 windows=periods(today);where="TxnDate >= '"+windows['previous']['start']+"' and TxnDate <= '"+windows['current']['end']+"'";invoices=query(access,realm,'Invoice',where);payments=query(access,realm,'Payment',where);sales=query(access,realm,'SalesReceipt',where)
 return aggregate(invoices,payments,sales,windows,at)
