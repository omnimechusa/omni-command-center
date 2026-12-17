import sys,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'src'))
from fk_pipeline import compare_substance
def log(checks,audit='FLAG'):
    return '# FAKE DELTA\nAUDIT: '+audit+'\n\n'+''.join('| '+k+' | '+v+' |\n' for k,v in checks.items())
class AuditFindingTests(unittest.TestCase):
    def test_correct_FLAG_and_proved_coverage_improvement_can_qualify_only_with_technical_match(self):
        old={k:'PASS' for k in 'abcde'};old['b']='FLAG';new={k:'PASS' for k in 'abcde'}
        files={'Company/FAKE Guide.md':'FAKE full technical content.'}
        result=compare_substance(log(old),log(new),files,files,expected_checks=new,expected_audit='FLAG')
        self.assertTrue(result['qualityAcceptance']);self.assertEqual(result['auditFindingComparison']['changes'],[{'check':'b','reference':'FLAG','candidate':'PASS'}])
        self.assertFalse(compare_substance(log(old),log(new),expected_checks=new,expected_audit='FLAG')['qualityAcceptance'])
    def test_incorrect_PASS_or_different_technical_value_still_fails(self):
        checks={k:'PASS' for k in 'abcde'};expected={**checks,'a':'FLAG'};files={'Company/FAKE Guide.md':'FAKE 10 ft.'}
        self.assertFalse(compare_substance(log(checks),log(checks),files,files,expected_checks=expected,expected_audit='FLAG')['qualityAcceptance'])
        self.assertFalse(compare_substance(log(checks),log(checks),files,{'Company/FAKE Guide.md':'FAKE 8 ft.'},expected_checks=checks,expected_audit='FLAG')['qualityAcceptance'])
if __name__=='__main__':unittest.main()
