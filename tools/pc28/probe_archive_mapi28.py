"""Read only the four already identified PST profile sections through MAPI.

IProfAdmin.AdminServices does not log on providers. No profile/service creation,
configuration, SetProps, logon, message access or Outlook activation is requested.
"""
import datetime,json,pathlib,uuid
import pythoncom
import pywintypes
from win32com.mapi import mapi

def main(output_path=None):
    out=pathlib.Path('C:/OmniAgent/local/mail-archive28')
    source=json.loads((out/'profile-pst-metadata-readonly.json').read_text(encoding='utf-8'))
    result={'atUtc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'readOnly':True,'providerLogon':False,'rows':[],'errors':[]}
    initialized=False;admin=None;services={};section=None
    try:
        mapi.MAPIInitialize((0,0));initialized=True;admin=mapi.MAPIAdminProfiles(0)
        for row in source['matches']:
            pieces=row['profileKey'].split('\\');profile=pieces[-2];uid=bytes.fromhex(pieces[-1]);item={'profile':profile,'sectionUID':uid.hex(),'expectedSource':row['source']}
            try:
                if profile not in services:services[profile]=admin.AdminServices(profile,None,0,0)
                # Documented flag permits read-only access to provider-owned
                # sections; MAPI_MODIFY is deliberately absent.
                section=services[profile].OpenProfileSection(pywintypes.IID('{'+str(uuid.UUID(bytes_le=uid))+'}'),None,getattr(mapi,'MAPI_FORCE_ACCESS',0x80000))
                hr,props=section.GetProps((0x6700001f,0x3001001f,0x3d0c0102),0)
                values={tag:value for tag,value in props}
                path=values.get(0x6700001f);name=values.get(0x3001001f);service=values.get(0x3d0c0102)
                item.update(propertyResult=hr,sourceMatches=isinstance(path,str) and path.casefold()==row['source'].casefold(),displayName=name if isinstance(name,str) else None,serviceUID=service.hex() if isinstance(service,bytes) and len(service)==16 else None)
            except Exception as error:item['error']={'type':type(error).__name__,'hresult':getattr(error,'hresult',None),'message':str(error)[:400]}
            finally:section=None
            result['rows'].append(item)
    except Exception as error:result['errors'].append({'type':type(error).__name__,'hresult':getattr(error,'hresult',None),'message':str(error)[:400]})
    finally:
        section=None;services.clear();admin=None
        if initialized:mapi.MAPIUninitialize()
    path=pathlib.Path(output_path) if output_path else out/'extended-mapi-readonly.json'
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_text(json.dumps(result,indent=2)+'\n',encoding='utf-8');print(json.dumps({'evidence':str(path),**result}))

if __name__=='__main__':
    import argparse
    parser=argparse.ArgumentParser();parser.add_argument('--output');args=parser.parse_args();main(args.output)
