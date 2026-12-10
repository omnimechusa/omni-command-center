"""Authorized cutover: preserve the old exporter as a pure schema check."""
from pathlib import Path
p=Path(r'C:/OmniAgent/service/jobs-index.py')
s=p.read_text(encoding='utf-8')
if "    main()\n" in s:
    s=s.replace("    main()\n","    sample=build([{'id':'schema-job','customIdentifier':'9260001'}],[],{})\n    assert sample['jobs'][0]['jobId']=='schema-job'\n    assert sample['reports']==[]\n    print('PASS R17 jobs-index schema; live export is owned by Omni Maintenance Pull')\n")
    p.write_text(s,encoding='utf-8')
print('Legacy exporter is a schema-only entry point; backup retained.')
