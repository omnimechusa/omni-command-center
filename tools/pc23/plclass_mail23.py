"""Refresh existing P&L workbook inputs from the same named report emails; GET only."""
from pathlib import Path
import sys,os
from datetime import datetime
sys.path.insert(0,'C:/OmniAgent/common')
from mailgraph import open_graph

def refresh(folder):
    found={}
    with open_graph(dry_run=True) as graph:
        result=graph.request('GET','/me/messages',params={'$search':'"subject:CC P&L by Class"','$top':100,'$select':'id,subject,receivedDateTime,hasAttachments'})
        for message in sorted(result.get('value',[]),key=lambda m:m.get('receivedDateTime',''),reverse=True):
            subject=message.get('subject','').lower()
            if 'cc p&l by class' not in subject:continue
            period='ytd' if 'ytd' in subject else 'lm' if 'last month' in subject else 'mtd' if 'mtd' in subject else None
            if not period or period in found:continue
            attachments=graph.request('GET','/me/messages/'+message['id']+'/attachments?$select=id,name')
            attachment=next((a for a in attachments.get('value',[]) if a.get('name','').lower().endswith('.xlsx')),None)
            if not attachment:continue
            target=Path(folder)/(period+'.xlsx');stamp=datetime.fromisoformat(message['receivedDateTime'].replace('Z','+00:00')).timestamp()
            found[period]=message['receivedDateTime']
            if target.exists() and target.stat().st_mtime>=stamp:continue
            data=graph.request('GET','/me/messages/'+message['id']+'/attachments/'+attachment['id']+'/$value',binary=True)
            temp=target.with_suffix('.tmp');temp.write_bytes(data);os.replace(temp,target);os.utime(target,(stamp,stamp))
    return found
