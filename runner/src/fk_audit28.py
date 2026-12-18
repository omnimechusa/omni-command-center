"""Canonical findings may be FLAG; technical equality is a separate gate."""
def assess_audit(reference,candidate,expected_checks,expected_audit):
    keys=set('abcde');labels={'PASS','FLAG'}
    valid=(set(reference.get('checks',{}))==keys and set(candidate.get('checks',{}))==keys and
      set(expected_checks)==keys and all(v in labels for v in expected_checks.values()) and
      all(v in labels for v in reference['checks'].values()) and reference.get('audit') in {'AUDIT: PASS','AUDIT: FLAG'} and
      candidate.get('audit')=='AUDIT: '+expected_audit and candidate['checks']==expected_checks)
    changes=[{'check':key,'reference':reference.get('checks',{}).get(key),'candidate':candidate.get('checks',{}).get(key)} for key in 'abcde'
             if reference.get('checks',{}).get(key)!=candidate.get('checks',{}).get(key)]
    return {'canonicalCandidateFindingVerified':valid,'changes':changes,'requiresIndependentTechnicalComparison':True,'allBusinessChecksPassRequired':False}
