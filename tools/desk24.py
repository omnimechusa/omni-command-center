"""Release desk-deferred requests on an observed return, without firing Claude.

Uses the active console session even from a logged-off-capable batch task.
Microsoft structure reference:
https://learn.microsoft.com/en-us/windows/win32/api/wtsapi32/ns-wtsapi32-wtsinfoex_level1_w
"""
from datetime import datetime, timezone
import ctypes
from ctypes import wintypes
import getpass


def observation():
    class Level1(ctypes.Structure):
        _fields_ = [('SessionId', wintypes.DWORD), ('SessionState', ctypes.c_int),
                    ('SessionFlags', wintypes.LONG), ('WinStationName', wintypes.WCHAR * 33),
                    ('UserName', wintypes.WCHAR * 21), ('DomainName', wintypes.WCHAR * 18),
                    *[(k, ctypes.c_longlong) for k in ['LogonTime', 'ConnectTime', 'DisconnectTime', 'LastInputTime', 'CurrentTime']],
                    *[(k, wintypes.DWORD) for k in ['IncomingBytes', 'OutgoingBytes', 'IncomingFrames', 'OutgoingFrames', 'IncomingCompressedBytes', 'OutgoingCompressedBytes']]]
    class Extended(ctypes.Structure):
        _fields_ = [('Level', wintypes.DWORD), ('Data', Level1)]
    api = ctypes.WinDLL('wtsapi32', use_last_error=True)
    kernel = ctypes.WinDLL('kernel32', use_last_error=True)
    kernel.WTSGetActiveConsoleSessionId.restype = wintypes.DWORD
    session = kernel.WTSGetActiveConsoleSessionId()
    if session == 0xffffffff:
        return {'active': False, 'reason': 'no active console'}
    api.WTSQuerySessionInformationW.argtypes = [wintypes.HANDLE, wintypes.DWORD, ctypes.c_int, ctypes.POINTER(ctypes.c_void_p), ctypes.POINTER(wintypes.DWORD)]
    api.WTSQuerySessionInformationW.restype = wintypes.BOOL
    api.WTSFreeMemory.argtypes = [ctypes.c_void_p]
    pointer, count = ctypes.c_void_p(), wintypes.DWORD()
    if not api.WTSQuerySessionInformationW(None, session, 25, ctypes.byref(pointer), ctypes.byref(count)):
        return {'active': False, 'reason': 'console observation unavailable', 'code': ctypes.get_last_error()}
    try:
        if count.value < ctypes.sizeof(Extended):
            return {'active': False, 'reason': 'unexpected session structure'}
        info = ctypes.cast(pointer, ctypes.POINTER(Extended)).contents
        row = info.Data
        if info.Level != 1 or row.UserName.casefold() != getpass.getuser().casefold():
            return {'active': False, 'reason': 'different or unknown console user'}
        epoch = lambda value: value / 10_000_000 - 11644473600
        current, last = epoch(row.CurrentTime), epoch(row.LastInputTime)
        if row.LastInputTime <= 0:
            return {'active': False, 'reason': 'Windows did not supply a console input timestamp'}
        return {'active': row.SessionState == 0 and row.SessionFlags == 1 and 0 <= current-last <= 300,
                'observedAt': current, 'lastInputAt': last, 'logonAt': epoch(row.LogonTime)}
    finally:
        api.WTSFreeMemory(pointer)


def changes(queue, state, observed, now):
    """Pure state transition; unknown/locked/idle sessions never release work."""
    if not observed.get('active'):
        state['deskLeftAt'] = now
        return {}
    left = state.get('deskLeftAt', 0)
    result = {}
    for key, row in queue.get('docs', {}).items():
        if not isinstance(row, dict) or row.get('_deleted') or row.get('status') != 'desk-pending':
            continue
        try:
            created = datetime.fromisoformat(row['createdAt'].replace('Z', '+00:00')).timestamp()
        except (KeyError, ValueError, TypeError):
            continue
        returned = left >= created and observed.get('lastInputAt', 0) > left
        signed_in_later = observed.get('logonAt', 0) > created
        if returned or signed_in_later:
            result[key] = {'status': 'new', 'deskReleasedAt': datetime.fromtimestamp(now, timezone.utc).isoformat()}
    return result
