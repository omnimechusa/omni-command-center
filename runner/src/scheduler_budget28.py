"""Scheduler deadline contract; pure XML planning, never registers a task.

Apply the resulting XML only at the coordinated runtime/lease cutover. All
other task bytes (including principal, triggers and battery policy) survive.
"""
import re
import xml.etree.ElementTree as ET
import subprocess
from runtime_budget28 import limits_for

STARTUP_SECONDS=180
NS={'t':'http://schemas.microsoft.com/windows/2004/02/mit/task'}


def duration_seconds(value):
    match=re.fullmatch(r'PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?',value or '')
    if not match or not any(match.groups()):raise ValueError('scheduler_duration_not_bounded')
    seconds=sum(int(x or 0)*scale for x,scale in zip(match.groups(),(3600,60,1)))
    if seconds<=0:raise ValueError('scheduler_duration_not_bounded')
    return seconds


def plan_xml(job,xml,requested=None):
    """Return exact one-field change plus observer facts, no side effects."""
    if not isinstance(xml,str):raise TypeError('task_xml_must_be_text')
    root=ET.fromstring(xml)
    settings=root.find('t:Settings',NS)
    limits=settings.findall('t:ExecutionTimeLimit',NS) if settings is not None else []
    if len(limits)!=1:raise ValueError('one_settings_execution_limit_required')
    principal=root.find('t:Principals/t:Principal/t:LogonType',NS)
    if principal is None or principal.text!='InteractiveToken':raise ValueError('interactive_task_required')
    multiple=settings.find('t:MultipleInstancesPolicy',NS)
    if multiple is None or multiple.text!='IgnoreNew':raise ValueError('ignore_new_required')
    budget=int(limits_for(job,requested).seconds)
    total=budget+STARTUP_SECONDS
    pattern=r'(<ExecutionTimeLimit>)([^<]*)(</ExecutionTimeLimit>)'
    matches=list(re.finditer(pattern,xml))
    # Refuse ambiguous prefixed/duplicate XML instead of reserializing it.
    if len(matches)!=1 or matches[0].group(2)!=limits[0].text:
        raise ValueError('execution_limit_xml_ambiguous')
    current=duration_seconds(limits[0].text)
    match=matches[0]
    proposed=xml[:match.start(2)]+f'PT{total}S'+xml[match.end(2):]
    return {'job':job,'runtimeBudgetSeconds':budget,'boundedStartupSeconds':STARTUP_SECONDS,
        'schedulerLimitSeconds':total,'previousSchedulerLimitSeconds':current,
        'schedulerLimitISO':f'PT{total}S','changed':proposed!=xml,'xml':proposed,
        'observerExecutionTimeLimit':f'PT{total}S','applyRequiresRuntimeProof':True}


def require_actual_limit(job,actual_iso,requested=None):
    """Admission preflight: refuse an earlier Scheduler kill or infinity."""
    actual=duration_seconds(actual_iso)
    required=int(limits_for(job,requested).seconds)+STARTUP_SECONDS
    if actual<required:raise ValueError('scheduler_deadline_shorter_than_runtime_plus_startup')
    return {'actualExecutionTimeLimit':actual_iso,'actualSchedulerSeconds':actual,
        'requiredSchedulerSeconds':required}


def read_actual_limit(job,requested=None):
    limits_for(job,requested) # Fixed allowlist before constructing task query.
    command="[Console]::OutputEncoding=[System.Text.UTF8Encoding]::new($false); (Get-ScheduledTask -TaskName 'Omni Codex "+job+"' -ErrorAction Stop).Settings.ExecutionTimeLimit"
    result=subprocess.run(['powershell.exe','-NoProfile','-NonInteractive','-Command',command],capture_output=True,timeout=15)
    if result.returncode:raise ValueError('actual_scheduler_deadline_unavailable')
    return require_actual_limit(job,result.stdout.decode('utf-8-sig').strip(),requested)
