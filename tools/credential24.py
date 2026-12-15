"""Windows generic credentials with an explicit raw UTF-8 blob; no secret output."""
import ctypes
from ctypes import wintypes
import json


class Credential(ctypes.Structure):
    _fields_ = [('Flags', wintypes.DWORD), ('Type', wintypes.DWORD),
                ('TargetName', wintypes.LPWSTR), ('Comment', wintypes.LPWSTR),
                ('LastWritten', wintypes.FILETIME), ('CredentialBlobSize', wintypes.DWORD),
                ('CredentialBlob', ctypes.POINTER(ctypes.c_ubyte)), ('Persist', wintypes.DWORD),
                ('AttributeCount', wintypes.DWORD), ('Attributes', ctypes.c_void_p),
                ('TargetAlias', wintypes.LPWSTR), ('UserName', wintypes.LPWSTR)]


def write_utf8(target, value, username, *, replace=False, api=None):
    payload = json.dumps(value, ensure_ascii=False).encode('utf-8')
    if not value.get('sessionKey') or not value.get('organization'):
        raise ValueError('Both sessionKey and organization are required')
    api = api or ctypes.WinDLL('advapi32', use_last_error=True)
    api.CredReadW.argtypes = [wintypes.LPCWSTR, wintypes.DWORD, wintypes.DWORD,
                             ctypes.POINTER(ctypes.POINTER(Credential))]
    api.CredReadW.restype = wintypes.BOOL
    api.CredFree.argtypes = [ctypes.c_void_p]
    api.CredWriteW.argtypes = [ctypes.POINTER(Credential), wintypes.DWORD]
    api.CredWriteW.restype = wintypes.BOOL
    existing = ctypes.POINTER(Credential)()
    if api.CredReadW(target, 1, 0, ctypes.byref(existing)):
        api.CredFree(existing)
        if not replace:
            raise FileExistsError('Saved credential retained; use -Replace only when deliberately renewing it')
    elif ctypes.get_last_error() != 1168:
        raise ctypes.WinError(ctypes.get_last_error())
    blob = (ctypes.c_ubyte * len(payload)).from_buffer_copy(payload)
    item = Credential(Type=1, TargetName=target, UserName=username, Persist=2,
                      CredentialBlobSize=len(payload), CredentialBlob=blob)
    try:
        if not api.CredWriteW(ctypes.byref(item), 0):
            raise ctypes.WinError(ctypes.get_last_error())
    finally:
        ctypes.memset(blob, 0, len(payload))


if __name__ == '__main__':
    import argparse
    import sys
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--seat', required=True, choices=['tcm@omnimechusa.com', 'engineering@omnimechusa.com'])
    parser.add_argument('--replace', action='store_true')
    args = parser.parse_args()
    try:
        write_utf8('Omni/Claude/' + args.seat, json.loads(sys.stdin.read()), args.seat, replace=args.replace)
    except Exception as error:
        # Do not print exception inputs, credential payloads or tracebacks.
        print('Credential not changed: ' + type(error).__name__, file=sys.stderr)
        sys.exit(1)
    print('Credential saved as raw UTF-8; no secret printed.')
