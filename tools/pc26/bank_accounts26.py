"""Bank account metadata from the existing QBO GET session; no auth or writes to QBO."""
def snapshot(rows,as_of):
 accounts=[]
 for row in rows:
  if row.get('AccountType')!='Bank':continue
  accounts.append({k:row.get(k) for k in ['Id','Name','AccountType','AccountSubType','CurrentBalance','Active','CurrencyRef']})
 return {'asOf':as_of,'source':'qbo-api Account GET','accounts':accounts}
