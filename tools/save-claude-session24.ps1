param([ValidateSet('tcm@omnimechusa.com','engineering@omnimechusa.com')][string]$Seat='tcm@omnimechusa.com', [switch]$Replace)
# User enters the existing session; values never appear in shell output/history.
$org24 = Read-Host 'Organization UUID from this signed-in seat'
$session24 = Read-Host 'Existing claude.ai sessionKey (hidden)' -AsSecureString
$securePtr24 = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($session24)
try {
 $blob24 = @{sessionKey=[Runtime.InteropServices.Marshal]::PtrToStringBSTR($securePtr24);organization=$org24} | ConvertTo-Json -Compress
 $arguments24 = @((Join-Path $PSScriptRoot 'credential24.py'), '--seat', $Seat)
 if ($Replace) { $arguments24 += '--replace' }
 $blob24 | python @arguments24
 if ($LASTEXITCODE -ne 0) { throw 'Credential was not saved. Existing credentials were retained; use -Replace only for an intentional renewal.' }
} finally {
 [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($securePtr24)
 $blob24=$null
}
