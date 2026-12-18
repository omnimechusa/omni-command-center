"""Read-only publication receipts for the existing Content watchdog output."""
import json
from datetime import datetime, timezone
from urllib.request import Request, urlopen
from urllib.parse import urlencode

# Existing city-page IDs from runbook-city-photos.md; no inferred city category.
CITY_IDS = [1873,1874,1875,1876,1877,980,981,982,983,984,985,986,987,988]
BASE = 'https://omnimechusa.com/wp-json/wp/v2/'

def get(kind, query):
    query={**query,'_omni_check':datetime.now(timezone.utc).strftime('%Y%m%d%H%M%S')}
    req=Request(BASE+kind+'?'+urlencode(query),headers={'User-Agent':'OmniContentWatch/33','Accept':'application/json','Cache-Control':'no-cache'},method='GET')
    with urlopen(req,timeout=20) as response:
        values=json.load(response)
    if not isinstance(values,list):
        raise ValueError('WordPress did not return a publication list')
    return values

def receipt(row):
    when=row.get('date_gmt');link=row.get('link','')
    if row.get('status')!='publish' or not when or not link.startswith('https://omnimechusa.com/'):
        return None
    return {'id':row['id'],'publishedAt':when.rstrip('Z')+'Z','updatedAt':str(row.get('modified_gmt') or when).rstrip('Z')+'Z','url':link,'title':row.get('slug') or 'Published page','source':'WordPress GET; no publishing or editing'}

def check():
    fields='id,status,date_gmt,modified_gmt,link,slug'
    city=[r for r in (receipt(p) for p in get('pages',{'include':','.join(map(str,CITY_IDS)),'per_page':100,'_fields':fields})) if r]
    posts=[r for r in (receipt(p) for p in get('posts',{'per_page':1,'orderby':'modified','order':'desc','_fields':fields})) if r]
    return {'lastCityPublished':max(city,key=lambda p:p['publishedAt']) if city else None,'lastContentUpdate':posts[0] if posts else None,'cityPagesChecked':len(city),'checkedAt':datetime.now(timezone.utc).isoformat(),'source':'Existing city runbook IDs and public WordPress publication metadata (GET only).'}
