"""Pure actual central predicate; no tasks, auth, journal or business I/O."""
from datetime import datetime,timedelta,timezone
import importlib.util
from pathlib import Path
import unittest

path=Path(__file__).resolve().parents[2]/'tools/pc28/fallback_pc_slots28.py'
spec=importlib.util.spec_from_file_location('central_runtime_health_fixture28',path)
central=importlib.util.module_from_spec(spec);spec.loader.exec_module(central)


class CentralRuntimeHealth(unittest.TestCase):
    def setUp(self):
        self.now=datetime(2026,12,17,15,tzinfo=timezone.utc)
        self.entry={'slotAt':(self.now-timedelta(hours=2)).isoformat()}
        self.row={'owner':'pc-codex','status':'claimed','claimId':'fixture-only',
            'at':(self.now-timedelta(seconds=200)).isoformat(),
            'leaseUntil':(self.now+timedelta(seconds=100)).isoformat(),
            'overallDeadline':(self.now+timedelta(hours=3)).isoformat(),
            'completedProgressSequence':2,'completedProgressDigest':'a'*64,
            'completedWorkKind':'completed-source'}

    def healthy(self,**changes):return central.healthy_pc({**self.row,**changes},self.entry,self.now)
    def test_long_progress_claim_is_healthy_beyond_old_slot_ceiling(self):self.assertTrue(self.healthy())
    def test_expired_lease_is_not_revived(self):self.assertFalse(self.healthy(leaseUntil=(self.now-timedelta(seconds=1)).isoformat()))
    def test_expired_overall_deadline_fails(self):self.assertFalse(self.healthy(overallDeadline=(self.now-timedelta(seconds=1)).isoformat()))
    def test_timer_is_not_completed_work(self):self.assertFalse(self.healthy(completedWorkKind='timer'))
    def test_missing_progress_proof_fails(self):self.assertFalse(self.healthy(completedProgressDigest=''))
    def test_lease_over_900_seconds_fails(self):self.assertFalse(self.healthy(leaseUntil=(self.now+timedelta(seconds=901)).isoformat()))
    def test_initial_actual_claim_needs_no_fictional_progress(self):self.assertTrue(self.healthy(status='started',completedProgressSequence=0,completedProgressDigest=None))


if __name__=='__main__':unittest.main()
