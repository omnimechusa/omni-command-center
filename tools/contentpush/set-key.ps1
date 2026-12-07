param([ValidateSet('BUFFER_API_KEY','META_PAGE_ID','META_IG_USER_ID','META_PAGE_TOKEN')][string]$Name='BUFFER_API_KEY')
ï»¿$ErrorActionPreference = 'Stop'
$secret = Read-Host $Name -AsSecureString
$ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secret)
try {
    $value = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr).Trim()
    $value = ($value.Trim('"', "'") -replace '^Bearer\s+', '').Trim().Trim('"', "'")
    if ($value -notmatch '^[A-Za-z0-9._~+/\-]+=*$') { throw 'Enter one ID or token without spaces.' }
    $target = Join-Path $PSScriptRoot '.env'
    $prior = if (Test-Path -LiteralPath $target) { [IO.File]::ReadAllText($target) } else { '' }
    $lines = @($prior -split '\r?\n' | Where-Object { $_ -notmatch ('^\s*(?:export\s+)?'+[regex]::Escape($Name)+'\s*=') })
    $output = (($lines -join [Environment]::NewLine).TrimEnd() + [Environment]::NewLine + $Name + '=' + $value + [Environment]::NewLine).TrimStart()
    [IO.File]::WriteAllText($target, $output, [Text.UTF8Encoding]::new($false))
} finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)
    $secret.Dispose()
    Remove-Variable value,prior,lines,output -ErrorAction SilentlyContinue
}
& py (Join-Path $PSScriptRoot 'contentpush.py') --dry
exit $LASTEXITCODE
