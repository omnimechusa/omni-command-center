"""Fail-closed source patch for the existing photo runner; no historical repair."""
def patch_source(source):
    changes=[
        ("id: a.id});", "id: a.id, visit_id: (typeof a.visitId === 'string' && a.visitId.trim() && (!a.visit_id || a.visit_id === a.visitId)) ? a.visitId : ((typeof a.visit_id === 'string' && a.visit_id.trim() && !a.visitId) ? a.visit_id : null)});"),
        ("'src': 'job attachment', 'job': a['job']", "'src': 'job attachment', 'visit_id': a.get('visit_id'), 'job': a['job']"),
        ("'src': 'field report', 'job': str(rep['project'])", "'src': 'field report', 'visit_id': None, 'job': str(rep['project'])"),
    ]
    for old,new in changes:
        if new in source:continue
        if source.count(old)!=1:raise ValueError('Runner shape changed; refuse an unreviewed patch')
        source=source.replace(old,new)
    compile(source,'photo_pull.py','exec')
    return source
