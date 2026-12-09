param([switch]$Observe)
$ErrorActionPreference = 'Stop'
$gateDir = 'C:\OmniAgent\gate'
New-Item -ItemType Directory -Path $gateDir -Force | Out-Null
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'gate.py') -Destination (Join-Path $gateDir 'gate.py')
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'README.md') -Destination (Join-Path $gateDir 'README.md')
$configPath = Join-Path $gateDir 'config.json'
if (-not (Test-Path -LiteralPath $configPath)) {
    $config = Get-Content -LiteralPath (Join-Path $PSScriptRoot 'config.example.json') -Raw | ConvertFrom-Json
    $syncRoot = Join-Path $env:USERPROFILE 'Omni Mechanical Inc\OmniMech - Documents'
    # Existing pricer-data source paths, confirmed in pricer_data.py.
    $config.checks.pricer.source_paths = @(
        (Join-Path $syncRoot 'Accounting\AP\INVOICES\ENTERED'),
        (Join-Path $syncRoot 'Open Construction Projects\Claude outputs\pricer-data\inbox')
    )
    $config | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath $configPath -Encoding utf8
}
$pythonPath = (& python -c 'import sys; print(sys.executable)').Trim()
$pythonWindowless = Join-Path (Split-Path -Parent $pythonPath) 'pythonw.exe'
if (-not (Test-Path -LiteralPath $pythonWindowless)) { throw 'Existing pythonw.exe not found.' }
$identity = [System.Security.Principal.WindowsIdentity]::GetCurrent().Name
$principal = New-ScheduledTaskPrincipal -UserId $identity -LogonType Interactive -RunLevel Limited
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Minutes 30)
$schedule = @(
    @{Name='bidboard'; Days=@('Monday','Tuesday','Wednesday','Thursday','Friday'); Times=@('12:50','16:50')},
    @{Name='closeout'; Days=@('Thursday'); Times=@('18:00')},
    @{Name='folder-sync'; Days=@('Monday','Wednesday','Friday'); Times=@('21:05')},
    @{Name='sop'; Days=@('Tuesday'); Times=@('08:00')},
    @{Name='proposal'; Days=@('Wednesday'); Times=@('08:00')},
    @{Name='systems'; Days=@('Tuesday'); Times=@('08:10')},
    @{Name='pricer'; Days=@('Sunday'); Times=@('17:45')},
    @{Name='content'; Days=@('Monday','Tuesday','Wednesday','Thursday','Friday'); Times=@('19:00')}
)
foreach ($entry in $schedule) {
    $gateName = 'Omni gate ' + $entry.Name
    # Do not overwrite another job or silently change an existing gate registration.
    if (Get-ScheduledTask -TaskName $gateName -ErrorAction SilentlyContinue) {
        Write-Output "$gateName already installed; left unchanged."
        continue
    }
    $argument = '-X utf8 "C:\OmniAgent\gate\gate.py" --check ' + $entry.Name
    if ($Observe) { $argument += ' --observe' }
    $action = New-ScheduledTaskAction -Execute $pythonWindowless -Argument $argument -WorkingDirectory $gateDir
    $triggers = @($entry.Times | ForEach-Object { New-ScheduledTaskTrigger -Weekly -DaysOfWeek $entry.Days -At $_ })
    Register-ScheduledTask -TaskName $gateName -Action $action -Trigger $triggers -Principal $principal -Settings $settings -Description 'ORG-059 deterministic work gate; no Claude calls except firing an existing configured task when work exists.' | Out-Null
    Write-Output "$gateName installed."
}
