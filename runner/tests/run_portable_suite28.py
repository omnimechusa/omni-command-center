"""The complete mandatory runner suite: missing dependencies/skips are failures."""
import json
from pathlib import Path
import unittest


def exit_code(result):
    return 0 if result.testsRun>0 and result.wasSuccessful() and not result.skipped else 1


def main():
    suite=unittest.defaultTestLoader.discover(str(Path(__file__).resolve().parent))
    result=unittest.TextTestRunner(verbosity=1).run(suite)
    print(json.dumps({'suite':'complete-runner-portable','tests':result.testsRun,
        'errors':len(result.errors),'failures':len(result.failures),
        'skipped':[{'test':str(test),'reason':reason} for test,reason in result.skipped],
        'mandatoryNoSkip':True}))
    return exit_code(result)


if __name__=='__main__':raise SystemExit(main())
