"""Register only the actual ARM-verified PR38 preview origin; retain prior entries."""
import importlib.util,json,pathlib,subprocess
import requests
ROOT=pathlib.Path(__file__).resolve().parents[1]
SPEC=importlib.util.spec_from_file_location('preview_setup28',ROOT/'hub/infra/provision28.py')
setup=importlib.util.module_from_spec(SPEC);SPEC.loader.exec_module(setup)
ORIGIN='https://victorious-hill-0f13d711e-38.westus2.6.azurestaticapps.net'
APP_OBJECT='d40fd68c-88e5-4c6e-95db-3b271580f72d'

def main():
    envs=setup.cli('staticwebapp','environment','list','-g',setup.RG,'-n','omni-cc-preview-f6df4a')
    matches=[x for x in envs if x.get('name')=='38' and x.get('sourceBranch')=='round28'
        and x.get('status')=='Ready' and 'https://'+x.get('hostname','')==ORIGIN]
    if len(matches)!=1:raise RuntimeError('Actual ARM PR38 origin/branch is not verified')
    setup.cli('functionapp','cors','add','-g',setup.RG,'-n',setup.FUNCTION,'--slot','staging',
        '--allowed-origins',ORIGIN)
    values=setup.cli('functionapp','config','appsettings','list','-g',setup.RG,'-n',setup.FUNCTION,'--slot','staging')
    old=next((x['value'] for x in values if x['name']=='HUB_ALLOWED_ORIGINS'),'')
    origins=list(dict.fromkeys([x for x in old.split(',') if x]+[ORIGIN]))
    setup.cli('functionapp','config','appsettings','set','-g',setup.RG,'-n',setup.FUNCTION,
        '--slot','staging','--slot-settings','HUB_ALLOWED_ORIGINS='+','.join(origins))
    url='https://graph.microsoft.com/v1.0/applications/'+APP_OBJECT
    app=setup.req('GET',url+'?$select=id,appId,spa')
    if app['appId']!='14c75dde-8270-473c-a47a-14094eedd3e2':raise RuntimeError('Unexpected CC app')
    redirects=list(app.get('spa',{}).get('redirectUris') or [])
    wanted=ORIGIN+'/'
    if wanted not in redirects:
        setup.req('PATCH',url,json={'spa':{**app.get('spa',{}),'redirectUris':redirects+[wanted]}})
    checked=setup.req('GET',url+'?$select=spa')['spa']['redirectUris']
    if not set(redirects+[wanted]).issubset(checked):raise RuntimeError('Redirect read-back mismatch')
    print(json.dumps({'origin':ORIGIN,'armEnvironment':'38','branch':'round28','priorRedirectsRetained':True,
        'previewRedirectPresent':True,'interactiveSignInTested':False,'productionFlagsChanged':False}))

if __name__=='__main__':main()
