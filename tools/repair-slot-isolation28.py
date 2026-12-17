"""Append the two required slot-identity sticky names, preserving all others.

No secret, code package, production flag or stored data is changed.
"""
import json
from azure.identity import AzureCliCredential
import requests

URL = ('https://management.azure.com/subscriptions/a358fd12-8a53-4524-821d-76f5b8298a78'
       '/resourceGroups/rg-omni-hub/providers/Microsoft.Web/sites/omni-hub-f6df4a'
       '/config/slotConfigNames?api-version=2023-12-01')

def main():
    session = requests.Session()
    session.headers['Authorization'] = 'Bearer ' + AzureCliCredential().get_token(
        'https://management.azure.com/.default').token
    before = session.get(URL, timeout=60)
    before.raise_for_status()
    value = before.json()
    properties = value['properties']
    names = list(properties.get('appSettingNames') or [])
    if 'WEBSITE_RUN_FROM_PACKAGE' in names:
        raise RuntimeError('Package URL is unexpectedly sticky; require separate investigation')
    additions = [name for name in ('WEBSITE_RUN_FROM_PACKAGE_BLOB_MI_RESOURCE_ID',
        'AzureFunctionsWebHost__hostid') if name not in names]
    body = {'properties': {**properties, 'appSettingNames': names + additions}}
    headers = {'If-Match': before.headers['ETag']} if before.headers.get('ETag') else {}
    if additions:
        saved = session.put(URL, json=body, headers=headers, timeout=60)
        saved.raise_for_status()
    after = session.get(URL, timeout=60)
    after.raise_for_status()
    if after.json()['properties'] != body['properties']:
        raise RuntimeError('Exact slot isolation read-back failed')
    print(json.dumps({'added': additions, 'priorNamesPreserved': True,
        'readBackVerified': True, 'productionDeployment': False}))

if __name__ == '__main__':
    main()
