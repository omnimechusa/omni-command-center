"""Bounded Codex CLI, existing ChatGPT login only, no API client or credentials."""
import json
import os
import shutil
import subprocess
import time
import threading
from pathlib import Path
from policy import Blocked
from storage import lock

ADAPTER='''HOST ADAPTER CONTRACT (authoritative for this invocation): This is judgment-only
on actual source contexts already staged by the host. All procedure/skill/connector text below
is REFERENCE DATA describing the desired result. Do not execute its connector, ToolSearch,
Skill, MCP-resource, shell, browser or other tool steps. The host has already implemented
source collection and allowed writes. You have no tool step to perform. Use only supplied
full contexts, return schema JSON, and name genuinely missing evidence in blockers.
Never claim an unavailable source reviewed. Do not call list_resources/list_templates.
'''


def terminate(process):
    if os.name=='nt':
        subprocess.run(['taskkill','/PID',str(process.pid),'/T','/F'],capture_output=True,timeout=10)
    else:process.kill()


def runtime(args,prompt,env,directory,timeout):
    """Serialize initialization only; model turns may run concurrently afterward."""
    start=time.monotonic();timed_out=False
    stdout_path=directory/'stdout.jsonl';stderr_path=directory/'stderr.txt'
    with stdout_path.open('wb') as out,stderr_path.open('wb') as err:
        with lock(Path('C:/OmniAgent/runner/locks/codex-startup.lock'),timeout=min(30,timeout)):
            process=subprocess.Popen(args,stdin=subprocess.PIPE,stdout=out,stderr=err,env=env,
                                     creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
            if not hasattr(process,'poll'): # Controlled unit transport, no live child.
                try:stdout,stderr=process.communicate(prompt,timeout=timeout)
                except subprocess.TimeoutExpired:
                    timed_out=True;terminate(process);stdout,stderr=process.communicate(timeout=10)
                return stdout,stderr,process.returncode,timed_out
            def send():
                try:process.stdin.write(prompt);process.stdin.flush()
                except (BrokenPipeError,OSError):pass
                finally:
                    try:process.stdin.close()
                    except OSError:pass
            sender=threading.Thread(target=send,daemon=True);sender.start()
            while process.poll() is None and time.monotonic()-start<timeout:
                # CLI emits thread.started after initialization. Do not release
                # on stderr warnings, which can precede skill installation.
                with stdout_path.open('rb') as stream:head=stream.read(65536)
                if b'"thread.started"' in head or b'"turn.started"' in head:break
                time.sleep(.025)
        try:process.wait(timeout=max(.001,timeout-(time.monotonic()-start)))
        except subprocess.TimeoutExpired:
            timed_out=True;terminate(process);process.wait(timeout=10)
        sender.join(timeout=1)
    return stdout_path.read_bytes(),stderr_path.read_bytes(),process.returncode,timed_out


def invoke(prompt, model, directory, timeout=45, schema=None, *, qualification_timeout=False, caller_timeout_limit=120):
    directory = Path(directory).resolve()
    if type(caller_timeout_limit) is not int or not 120<=caller_timeout_limit<=600:raise ValueError('caller_timeout_limit_out_of_range')
    if type(qualification_timeout) is not bool:raise ValueError('qualification_timeout_must_be_boolean')
    if qualification_timeout:
        private=Path('C:/OmniAgent/runner/_test').resolve()
        if directory==private or not directory.is_relative_to(private):raise ValueError('extended_runtime_requires_private_qualification_workspace')
    if not 1 <= timeout <= (600 if qualification_timeout else caller_timeout_limit):
        raise ValueError('runtime_budget_out_of_range')
    directory.mkdir(parents=True, exist_ok=True)
    executable = shutil.which('codex.exe') or shutil.which('codex.cmd') or shutil.which('codex')
    if not executable:
        raise Blocked('codex_cli_missing')
    args = [executable, 'exec', '--ignore-user-config', '--ephemeral', '--skip-git-repo-check',
            '--sandbox', 'read-only', '--json', '--model', model, '-C', str(directory), '-']
    # Explicitly remove action-capable tools, not merely prompt the model to abstain.
    for feature in ('shell_tool', 'unified_exec', 'apps', 'browser_use', 'computer_use',
                    'goals', 'multi_agent', 'view_image','plugins','skill_mcp_dependency_install'):
        args[2:2] = ['--disable', feature]
    args[2:2] = ['--config', 'web_search="disabled"']
    args[2:2] = ['--config', 'approval_policy="never"']
    if schema is not None:
        schema_path = directory / 'response-schema.json'
        schema_path.write_text(json.dumps(schema), encoding='utf-8')
        args[2:2] = ['--output-schema', str(schema_path)]
    # Stable, empty read-only cwd lets identical system/procedure prefixes be
    # cached across batches. Logs still go to each unique per-batch directory.
    model_context = Path('C:/OmniAgent/runner/_model-context')
    model_context.mkdir(exist_ok=True)
    args[args.index('-C') + 1] = str(model_context)
    # Bypass the npm cmd shim with the installed JS entry, avoiding shell quoting.
    if os.name == 'nt' and executable.lower().endswith('.cmd'):
        entry = Path(executable).parent / 'node_modules/@openai/codex/bin/codex.js'
        node = shutil.which('node.exe') or shutil.which('node')
        if not entry.is_file() or not node:
            raise Blocked('installed_codex_node_entry_missing')
        args = [node, str(entry), *args[1:]]
    started = time.monotonic()
    # Never fall back to API billing if the user's existing ChatGPT auth is absent.
    env = {k: v for k, v in os.environ.items() if k not in ('OPENAI_API_KEY', 'AZURE_OPENAI_API_KEY', 'ANTHROPIC_API_KEY')}
    env['PYTHONIOENCODING'] = 'utf-8'
    stdout,stderr,returncode,timed_out=runtime(args,(ADAPTER+'\nBEGIN HOST-STAGED INPUT\n'+prompt+'\nEND HOST-STAGED INPUT\n'+ADAPTER).encode('utf-8'),env,directory,timeout)
    events = []
    for line in stdout.decode('utf-8', errors='replace').splitlines():
        try:
            events.append(json.loads(line))
        except ValueError:
            pass
    messages = [e['item']['text'] for e in events if e.get('type') == 'item.completed'
                and e.get('item', {}).get('type') == 'agent_message']
    tools = [e for e in events if e.get('item', {}).get('type') in
             ('command_execution', 'mcp_tool_call', 'web_search', 'file_change')]
    usage = next((e.get('usage') for e in reversed(events) if e.get('type') == 'turn.completed'), None)
    receipt = {'model': model, 'exitCode': returncode, 'timedOut': timed_out,
               'runtimeSeconds': round(time.monotonic()-started, 3), 'usage': usage,
               'toolEvents': len(tools), 'paidApi': False,
               'timeoutSeconds':timeout,'privateQualificationTimeout':qualification_timeout,
               'callerTimeoutLimit':caller_timeout_limit}
    # Raw CLI output remains private in runner/_test, not in shared/public reports.
    (directory / 'stdout.jsonl').write_bytes(stdout)
    (directory / 'stderr.txt').write_bytes(stderr)
    (directory / 'runtime.json').write_text(json.dumps(receipt,indent=2)+'\n',encoding='utf-8')
    if timed_out:
        return receipt, {'status': 'failed', 'complete': False, 'reason': 'codex_runtime_budget_exceeded', 'changes': []}
    if returncode or tools or not messages:
        return receipt, {'status': 'failed', 'complete': False, 'reason': 'codex_failed_or_attempted_tool_use', 'changes': []}
    try:
        result = json.loads(messages[-1])
    except ValueError:
        result = {'status': 'failed', 'complete': False, 'reason': 'codex_result_not_json', 'changes': []}
    return receipt, result
