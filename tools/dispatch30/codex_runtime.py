"""Shared Codex initialization mutex; independent model turns after startup."""
from contextlib import ExitStack, contextmanager
import json
import os
from pathlib import Path
import runpy
import signal
import subprocess
import threading
import time

from process_tree import owned_tree

STARTUP_LOCK = Path("C:/OmniAgent/runner/locks/codex-startup.lock")


@contextmanager
def startup_guard(timeout):
    # Use the runner's actual byte-lock implementation, not an incompatible lease.
    api = runpy.run_path("C:/OmniAgent/runner/src/storage.py")
    with api["lock"](STARTUP_LOCK, timeout=timeout):
        yield


def startup_seen(path):
    try:
        with path.open("rb") as file:
            lines = file.read(1024 * 1024).splitlines()
        for line in lines:
            try:
                event = json.loads(line)
            except (ValueError, UnicodeError):
                continue
            if isinstance(event, dict) and event.get("type") in {"thread.started", "turn.started"}:
                return True
    except OSError:
        pass
    return False


def terminate_owned(process):
    if os.name == "nt":
        subprocess.run(["taskkill", "/PID", str(process.pid), "/T", "/F"], capture_output=True,
                       creationflags=subprocess.CREATE_NO_WINDOW, timeout=30)
    else:
        os.killpg(process.pid, signal.SIGKILL)
    process.wait(timeout=30)


def run_cli(plan, workspace, timeout=1800):
    started, process, sender, timed_out = time.monotonic(), None, None, False
    initialized = None
    stdout = workspace / "worker-private.jsonl"
    stderr = workspace / "worker-stderr.private.log"
    flags = (subprocess.CREATE_NEW_PROCESS_GROUP | subprocess.CREATE_NO_WINDOW) if os.name == "nt" else 0
    env = {k: v for k, v in os.environ.items() if k not in {"OPENAI_API_KEY", "AZURE_OPENAI_API_KEY", "ANTHROPIC_API_KEY", "CODEX_THREAD_ID", "CODEX_SESSION_ID", "CODEX_TOOL_CALL_ID", "CODEX_DAEMON_SHUTDOWN_FILE", "CODEX_DAEMON_SHUTDOWN_SOCKET"}}
    env["PYTHONIOENCODING"] = "utf-8"
    try:
        with stdout.open("xb") as out, stderr.open("xb") as err, ExitStack() as lifetime:
            with startup_guard(timeout=min(30, timeout)):
                process = subprocess.Popen(plan["argv"], stdin=subprocess.PIPE, stdout=out, stderr=err,
                    cwd=workspace, env=env, creationflags=flags, start_new_session=os.name != "nt")
                lifetime.enter_context(owned_tree(process))
                def send():
                    try:
                        process.stdin.write(plan["stdin"].encode("utf-8"))
                        process.stdin.flush()
                    except (BrokenPipeError, OSError):
                        pass
                    finally:
                        try:
                            process.stdin.close()
                        except OSError:
                            pass
                sender = threading.Thread(target=send, daemon=True)
                sender.start()
                try:
                    while process.poll() is None:
                        if startup_seen(stdout):
                            initialized = time.monotonic() - started
                            break
                        # Never hold the shared startup mutex for the full job.
                        if time.monotonic() - started >= min(60, timeout):
                            raise subprocess.TimeoutExpired("codex initialization", min(60, timeout))
                        time.sleep(.025)
                except subprocess.TimeoutExpired:
                    timed_out = True
                    terminate_owned(process)
                    raise TimeoutError("Codex initialization exceeded its bounded startup wait") from None
            # The shared lock has been released, while this worker's owned tree
            # and lane lock remain in force for its independent model/tool turn.
            try:
                process.wait(timeout=max(.001, timeout - (time.monotonic() - started)))
            except subprocess.TimeoutExpired:
                timed_out = True
                terminate_owned(process)
                raise TimeoutError("Worker exceeded thirty minutes") from None
            return process.returncode
    finally:
        if sender is not None:
            sender.join(timeout=1)
        receipt = {"pid": getattr(process, "pid", None), "exitCode": getattr(process, "returncode", None),
                   "timedOut": timed_out, "runtimeSeconds": round(time.monotonic() - started, 3),
                   "startupSeconds": initialized, "startupMutex": str(STARTUP_LOCK),
                   "mutexScope": "initialization only; release on thread.started or turn.started",
                   "paidApi": False}
        (workspace / "worker-runtime.private.json").write_text(json.dumps(receipt, indent=2), encoding="utf-8")
