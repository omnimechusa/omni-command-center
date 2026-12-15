param([ValidateSet('tcm@omnimechusa.com','engineering@omnimechusa.com')][string]$Seat='tcm@omnimechusa.com')
# User enters the existing session; values never appear in shell output/history.
$org24 = Read-Host 'Organization UUID from this signed-in seat'
$session24 = Read-Host 'Existing claude.ai sessionKey (hidden)' -AsSecureString
$securePtr24 = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($session24)
try {
 $blob24 = @{sessionKey=[Runtime.InteropServices.Marshal]::PtrToStringBSTR($securePtr24);organization=$org24} | ConvertTo-Json -Compress
 $env:OMNI_CLAUDE_SEAT24=$Seat
 $blob24 | python -c "import sys,json,os,win32cred; b=sys.stdin.read(); json.loads(b); seat=os.environ['OMNI_CLAUDE_SEAT24']; win32cred.CredWrite({'Type':1,'TargetName':'Omni/Claude/'+seat,'UserName':seat,'CredentialBlob':b.encode('utf-8'),'Persist':2},0); print('Credential saved; no secret printed.')"
} finally {
 [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($securePtr24)
 $blob24=$null
 Remove-Item Env:OMNI_CLAUDE_SEAT24 -ErrorAction SilentlyContinue
}
