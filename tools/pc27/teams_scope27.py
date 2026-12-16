"""Current delegated scope metadata through the normal PC auth helper only."""
import base64,io,json,sys
from contextlib import redirect_stdout,redirect_stderr

def check():
    try:
        with redirect_stdout(io.StringIO()),redirect_stderr(io.StringIO()):
            sys.path.insert(0,'C:/OmniAgent/common')
            import mailgraph
            token=mailgraph._token(interactive=False)
            payload=token.split('.')[1]
            scopes=sorted(json.loads(base64.urlsafe_b64decode(payload+'='*(-len(payload)%4))).get('scp','').split())
            del token,payload
        return {'available':True,'scp':scopes,'delegatedChatReadAvailable':'Chat.Read' in scopes or 'Chat.ReadWrite' in scopes,'missingLeastPrivilege':'Chat.Read' if not {'Chat.Read','Chat.ReadWrite'} & set(scopes) else None}
    except Exception as error:
        return {'available':False,'reason':type(error).__name__}

if __name__=='__main__':print(json.dumps(check()))
