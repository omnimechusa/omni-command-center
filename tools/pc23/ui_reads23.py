"""Existing BuildOps read endpoints via existing bo auth; never a business write."""
import sys
sys.path.insert(0,'C:/OmniAgent/common')
import bo
import requests
from concurrent.futures import ThreadPoolExecutor


def request(host,path,body=None):
    allowed_post=(host=='edge.live.buildops.com' and path=='/billing/v1/payments/search') or (host=='projectmgmt.live.buildops.com' and path.startswith('/DailyReports/byproject/') and path.endswith('/paginated'))
    allowed_get=host=='projectmgmt.live.buildops.com' and path.startswith('/DailyReports/')
    if not ((body is not None and allowed_post) or (body is None and allowed_get)):
        raise ValueError('read_endpoint_not_allowed')
    h={'Authorization':'Bearer '+bo.tok(),'tenantId':bo._creds()['BUILDOPS_TENANT_LIVE'],'Content-Type':'application/json','x-buop-tenant-id':'534fb0cb-7b0d-40e0-8661-42253553f437','x-buop-origin':'WebApp'}
    r=requests.request('POST' if body is not None else 'GET','https://'+host+path,headers=h,json=body,timeout=60)
    if not r.ok:raise RuntimeError('Read endpoint HTTP '+str(r.status_code))
    return r.json()


def payments():
    rows=[]
    for page in range(1,1000):
        value=request('edge.live.buildops.com','/billing/v1/payments/search',{'companyId':'8b228e4a-2181-47e3-b79c-c632d347b06a','filters':[{'fieldName':'Payment.deletedDate','filterInput':{'is':None}}],'sort':'createdDate','sortDirection':'desc','page':page,'pageSize':100,'expand':['paymentType','billingCustomer','paymentInvoices','paymentInvoices.invoice']})
        for p in value.get('items',[]):
            inv=p.get('paymentInvoices') or []
            if isinstance(inv,dict):inv=inv.get('items',[])
            c=p.get('billingCustomer') or {}
            rows.append({'n':p.get('paymentNumber',''),'amt':p.get('paymentAmount'),'date':p.get('paymentDate'),'type':(p.get('paymentType') or {}).get('name',''),'cust':c.get('customerName') or c.get('name') or p.get('billingCustomerName',''),'inv':[x.get('invoice',{}).get('invoiceNumber') for x in inv if x.get('invoice',{}).get('invoiceNumber')]})
        if len(rows)>=value.get('totalCount',0):
            if len(rows)!=value.get('totalCount',len(rows)):raise ValueError('incomplete_payment_read')
            return rows
        if not value.get('items'):raise ValueError('empty_payment_continuation')
    raise ValueError('payment_page_limit')


def field_reports(projects,since):
    bo.tok()
    def project(p):
        result=[];offset=0
        while True:
            value=request('projectmgmt.live.buildops.com','/DailyReports/byproject/'+p['id']+'/paginated',{'pagination':{'limit':60,'offset':offset},'sorting':[{'field':'number','sort':'desc'}]})
            items=value.get('items',[])
            for i in items:
                if not i.get('date',0)>since or i.get('_deleted') or i.get('deletedDate'):continue
                d=request('projectmgmt.live.buildops.com','/DailyReports/'+i['id'])
                secs=[{'type':s.get('sectionType',''),'text':str(s['summary'])} for n in d.get('notes',[]) for s in n.get('noteSections',[]) if s.get('summary')]
                weather=(d.get('weather') or {}).get('weatherData') or []
                w=next((x for x in weather if x.get('time')=='12 pm'),weather[len(weather)//2] if weather else None)
                result.append({'id':i['id'],'number':i.get('number'),'project':p['number'],'name':p.get('name',''),'date':i['date'],'author':i.get('createdBy') or d.get('createdBy',''),'employees':i.get('employeeCount'),'hours':i.get('totalHoursSum'),'weather':{'desc':w.get('weatherDesc'),'f':w.get('feelsLike')} if w else None,'work':str(d.get('workPerformedText') or ''),'secs':secs})
            if len(items)<60 or all(i.get('date',0)<=since for i in items):return result
            offset+=60
    with ThreadPoolExecutor(max_workers=6) as pool:return {'out':[r for group in pool.map(project,projects) for r in group],'errs':{}}
