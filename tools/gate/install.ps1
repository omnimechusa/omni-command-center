$ErrorActionPreference = 'Stop'
$gateDir = 'C:\OmniAgent\gate'
New-Item -ItemType Directory -Path $gateDir -Force | Out-Null
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'gate.py') -Destination (Join-Path $gateDir 'gate.py')
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'README.md') -Destination (Join-Path $gateDir 'README.md')
$configPath = Join-Path $gateDir 'config.json'
if (-not (Test-Path -LiteralPath $configPath)) {
    $config = Get-Content -LiteralPath (Join-Path $PSScriptRoot 'config.example.json') -Raw | ConvertFrom-Json
    $syncRoot = Join-Path $env:USERPROFILE 'Omni Mechanical Inc\OmniMech - Documents'
    $config.checks.closeout.inbox_paths = @((Join-Path $syncRoot 'Open Construction Projects\Claude outputs\_inbox'))
    $config.checks.closeout.closed_jobs_root = Join-Path $syncRoot 'Open Construction Projects\Closed Jobs'
    # Existing pricer-data source paths, confirmed in pricer_data.py.
    $config.checks.pricer.source_paths = @(
        (Join-Path $syncRoot 'Accounting\AP\INVOICES\ENTERED'),
        (Join-Path $syncRoot 'Open Construction Projects\Claude outputs\pricer-data\inbox')
    )
    $config | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath $configPath -Encoding utf8
}
$config = Get-Content -LiteralPath $configPath -Raw | ConvertFrom-Json
# Explicitly retired by Tom. Never touch Omni CC queue watch.
foreach ($retired in @('Omni gate sop','Omni gate proposal')) {
    if (Get-ScheduledTask -TaskName $retired -ErrorAction SilentlyContinue) {
        Unregister-ScheduledTask -TaskName $retired -Confirm:$false
        Write-Output "$retired unregistered."
    }
}
$pythonPath = (& python -c 'import sys; print(sys.executable)').Trim()
$pythonWindowless = Join-Path (Split-Path -Parent $pythonPath) 'pythonw.exe'
if (-not (Test-Path -LiteralPath $pythonWindowless)) { throw 'Existing pythonw.exe not found.' }
if ((Get-TimeZone).Id -ne 'Pacific Standard Time') { throw 'Confirmed schedules use Pacific time; PC time zone differs.' }
$identity = [System.Security.Principal.WindowsIdentity]::GetCurrent().Name
$principal = New-ScheduledTaskPrincipal -UserId $identity -LogonType Interactive -RunLevel Limited
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Minutes 30)
$dayNames = @('Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday')
foreach ($checkName in @('bidboard','closeout','folder-sync','systems','pricer','content')) {
    $gateName = 'Omni gate ' + $checkName
    $schedule = $config.checks.$checkName.claude_schedule
    $existing = Get-ScheduledTask -TaskName $gateName -ErrorAction SilentlyContinue
    $action = New-ScheduledTaskAction -Execute $pythonWindowless -Argument ('-X utf8 "C:\OmniAgent\gate\gate.py" --check ' + $checkName + ' --mode work-file') -WorkingDirectory $gateDir
    if (-not $schedule -or -not $schedule.days -or -not $schedule.times) {
        if ($existing) {
            Set-ScheduledTask -TaskName $gateName -Action $action | Out-Null
            Disable-ScheduledTask -TaskName $gateName | Out-Null
        }
        Write-Output "$gateName awaiting confirmed Claude start time; existing provisional entry disabled."
        continue
    }
    if ($schedule.timezone -ne 'America/Los_Angeles') { throw "$gateName has an unconfirmed time zone." }
    $triggers = @()
    foreach ($time in $schedule.times) {
        $start = [datetime]::ParseExact($time,'HH:mm',[Globalization.CultureInfo]::InvariantCulture)
        $before = $start.AddMinutes(-10)
        $days = @($schedule.days)
        if ($before.Date -lt $start.Date) {
            $days = @($days | ForEach-Object {
                $index = [array]::IndexOf($dayNames,[string]$_)
                if ($index -lt 0) { throw 'Invalid weekday in gate config.' }
                $dayNames[($index + 6) % 7]
            })
        }
        $triggers += New-ScheduledTaskTrigger -Weekly -DaysOfWeek $days -At $before.ToString('HH:mm')
    }
    if ($existing) {
        Set-ScheduledTask -TaskName $gateName -Action $action -Trigger $triggers -Settings $settings | Out-Null
        Enable-ScheduledTask -TaskName $gateName | Out-Null
    } else {
        Register-ScheduledTask -TaskName $gateName -Action $action -Trigger $triggers -Principal $principal -Settings $settings -Description 'ORG-059 work-file check, ten minutes before confirmed Claude task. Never starts Claude.' | Out-Null
    }
    Write-Output "$gateName configured ten minutes before its confirmed Claude task."
}
