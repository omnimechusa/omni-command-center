import unittest
from types import SimpleNamespace
from run_portable_suite28 import exit_code


class PortableSuitePolicy(unittest.TestCase):
    def result(self,*,count=1,ok=True,skips=None):
        return SimpleNamespace(testsRun=count,wasSuccessful=lambda:ok,skipped=skips or [])
    def test_full_success_requires_actual_tests_and_no_skips(self):
        self.assertEqual(exit_code(self.result()),0)
        self.assertEqual(exit_code(self.result(count=0)),1)
    def test_optional_installed_dependency_cannot_make_mandatory_CI_green(self):
        self.assertEqual(exit_code(self.result(skips=[('synthetic-policy-case','installed dependency absent')])),1)
        self.assertEqual(exit_code(self.result(ok=False)),1)
