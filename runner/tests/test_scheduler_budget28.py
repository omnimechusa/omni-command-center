from pathlib import Path
import sys
import unittest
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'src'))
from runtime_budget28 import DEFAULT_SECONDS
from scheduler_budget28 import plan_xml,require_actual_limit,duration_seconds

XML='''<?xml version="1.0" encoding="UTF-16"?>
<Task xmlns="http://schemas.microsoft.com/windows/2004/02/mit/task">
<Triggers><CalendarTrigger><StartBoundary>2026-12-17T05:40:00</StartBoundary></CalendarTrigger></Triggers>
<Principals><Principal><LogonType>InteractiveToken</LogonType></Principal></Principals>
<Settings><MultipleInstancesPolicy>IgnoreNew</MultipleInstancesPolicy><StartWhenAvailable>true</StartWhenAvailable><StopIfGoingOnBatteries>true</StopIfGoingOnBatteries><ExecutionTimeLimit>PT5M</ExecutionTimeLimit></Settings>
<Actions><Exec><Command>powershell.exe</Command><Arguments>-File C:\\OmniAgent\\runner\\run_job.ps1</Arguments></Exec></Actions></Task>'''.replace('\n','\r\n')


class SchedulerBudget(unittest.TestCase):
    def test_five_jobs_change_only_limit_and_readback_satisfies_runtime(self):
        for job,budget in DEFAULT_SECONDS.items():
            with self.subTest(job=job):
                plan=plan_xml(job,XML)
                self.assertEqual(plan['schedulerLimitSeconds'],budget+180)
                self.assertEqual(plan['xml'].replace(plan['schedulerLimitISO'],'PT5M'),XML)
                self.assertEqual(require_actual_limit(job,plan['schedulerLimitISO'])['actualSchedulerSeconds'],budget+180)

    def test_current_five_minute_scheduler_fails_each_real_budget(self):
        for job in DEFAULT_SECONDS:
            with self.assertRaisesRegex(ValueError,'shorter'):require_actual_limit(job,'PT5M')

    def test_password_and_parallel_tasks_not_silently_modified(self):
        for old,new in [('InteractiveToken','Password'),('IgnoreNew','Parallel')]:
            with self.assertRaises(ValueError):plan_xml('reply-drafts',XML.replace(old,new))

    def test_ambiguous_or_unbounded_limit_refused(self):
        for value in ('PT0S','P1D','','not-duration'):
            with self.assertRaises(ValueError):duration_seconds(value)
        with self.assertRaises(ValueError):plan_xml('reply-drafts',XML.replace('</Settings>','<ExecutionTimeLimit>PT5M</ExecutionTimeLimit></Settings>'))

    def test_explicit_per_job_budget_obeys_own_cap(self):
        self.assertEqual(plan_xml('reply-drafts',XML,21600)['schedulerLimitSeconds'],21780)
        with self.assertRaises(ValueError):plan_xml('lucas-filing-backstop',XML,21600)


if __name__=='__main__':unittest.main()
