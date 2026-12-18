"""Publish bounded R31 operator reports; verify remote bytes after upload.

Authentication uses the existing nonexportable Key Vault certificate. No token,
source body or secret is printed or persisted by this helper.
"""
import hashlib
import importlib.util
import json
import sys
from pathlib import Path

import requests

ROOT = Path(__file__).resolve().parents[2]
DRIVE = 'b!VCLIe5VBy0mC-a2NHeazsJQaiZS1FcVOtZr6D9ctzCESTSZyOy4oTYdaKpuoncaz'
PREFIX = 'Open Construction Projects/Claude outputs/'
REPORTS = ('REPORT-31.md', 'STATUS-31.md')


def main():
    spec = importlib.util.spec_from_file_location('report_setup28', Path('C:/AI/round28/hub/infra/provision28.py'))
    setup = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(setup)
    session = requests.Session()
    session.headers['Authorization'] = 'Bearer ' + setup.graph_token()
    receipt = []
    for name in (('STATUS-31.md',) if '--status-only' in sys.argv else REPORTS):
        source = Path('C:/OmniAgent/local/round31/REPORT-31.internal.md') if name == 'REPORT-31.md' and Path('C:/OmniAgent/local/round31/REPORT-31.internal.md').exists() else ROOT / name
        data = source.read_bytes()
        if not data or len(data) > 1024 * 1024:
            raise RuntimeError('Report is empty or exceeds the bounded report size')
        endpoint = 'https://graph.microsoft.com/v1.0/drives/' + DRIVE + '/root:/' + requests.utils.quote(PREFIX + name, safe='/') + ':/content'
        response = session.put(endpoint, data=data, headers={'Content-Type': 'text/markdown; charset=utf-8'}, timeout=90)
        if response.status_code not in (200, 201):
            raise RuntimeError(name + ' report PUT HTTP ' + str(response.status_code))
        checked = session.get(endpoint, timeout=90)
        if checked.status_code != 200 or checked.content != data:
            raise RuntimeError(name + ' exact remote read-back failed')
        receipt.append({'report': name, 'http': response.status_code, 'bytes': len(data), 'sha256': hashlib.sha256(data).hexdigest(), 'remoteBytesEqual': True})
    print(json.dumps(receipt))


if __name__ == '__main__':
    main()
