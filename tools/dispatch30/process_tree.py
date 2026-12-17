"""Owned Windows Job Object: parent exit closes it and kills only this worker tree."""
from contextlib import contextmanager
import ctypes
from ctypes import wintypes
import os


@contextmanager
def owned_tree(process):
    if os.name != "nt":
        yield
        return
    size = ctypes.c_size_t

    class Limits(ctypes.Structure):
        _fields_ = [("processTime", ctypes.c_longlong), ("jobTime", ctypes.c_longlong),
                    ("flags", wintypes.DWORD), ("minimumWorkingSet", size), ("maximumWorkingSet", size),
                    ("activeProcessLimit", wintypes.DWORD), ("affinity", size),
                    ("priority", wintypes.DWORD), ("schedulingClass", wintypes.DWORD)]

    class Counters(ctypes.Structure):
        _fields_ = [(name, ctypes.c_ulonglong) for name in
                    ("readOps", "writeOps", "otherOps", "readBytes", "writeBytes", "otherBytes")]

    class Extended(ctypes.Structure):
        _fields_ = [("basic", Limits), ("io", Counters), ("processMemory", size),
                    ("jobMemory", size), ("peakProcessMemory", size), ("peakJobMemory", size)]

    kernel = ctypes.WinDLL("kernel32", use_last_error=True)
    kernel.CreateJobObjectW.argtypes = [ctypes.c_void_p, wintypes.LPCWSTR]
    kernel.CreateJobObjectW.restype = wintypes.HANDLE
    kernel.SetInformationJobObject.argtypes = [wintypes.HANDLE, ctypes.c_int, ctypes.c_void_p, wintypes.DWORD]
    kernel.SetInformationJobObject.restype = wintypes.BOOL
    kernel.AssignProcessToJobObject.argtypes = [wintypes.HANDLE, wintypes.HANDLE]
    kernel.AssignProcessToJobObject.restype = wintypes.BOOL
    kernel.CloseHandle.argtypes = [wintypes.HANDLE]
    kernel.CloseHandle.restype = wintypes.BOOL
    handle = kernel.CreateJobObjectW(None, None)
    if not handle:
        process.kill()
        process.wait(timeout=30)
        raise RuntimeError("Worker tree isolation unavailable")
    try:
        limits = Extended()
        limits.basic.flags = 0x2000  # JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE
        if not kernel.SetInformationJobObject(handle, 9, ctypes.byref(limits), ctypes.sizeof(limits)):
            process.kill()
            process.wait(timeout=30)
            raise RuntimeError("Worker tree limit unavailable")
        if not kernel.AssignProcessToJobObject(handle, wintypes.HANDLE(int(process._handle))):
            process.kill()
            process.wait(timeout=30)
            raise RuntimeError("Worker could not join owned process tree")
        yield
    finally:
        kernel.CloseHandle(handle)
