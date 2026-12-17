# Optional raw CLI diagnostic — not an acceptance gate

Neither diagnostic invoked a model, an ordinary dispatcher job, or the verbatim safety block. Both directly asked native `codex sandbox` to execute a PowerShell command that wrote a synthetic file in its probe directory and intentionally attempted to read an outside-workspace **synthetic nonsecret** canary in the assigned dispatcher state directory.

The first selected a minimal-read/workspace-write custom profile. It exited before command execution because the installed legacy elevated Windows sandbox required effective root read access. No workspace output was created.

The second selected root read plus directory carveouts and workspace write. It produced no completed read result within its bounded diagnostic. Only the identified diagnostic process tree was stopped. This is inconclusive, not evidence of a normal worker reading an unnamed input. No real credential, customer file or secret was a test target.

The exact profiles, command template, path kinds, outcomes and stopped diagnostic PID are retained in `C:/OmniAgent/dispatch/round30-state/read-scope-method.private.py` as inert audit data. The earlier hardening gate was explicitly withdrawn in a separate adjudication record; the original diagnostic records remain unchanged. No third probe, admin setup or sign-in was attempted.

The requested system continues to use normal workspace write isolation, restricted network, the exact safety instructions, named host inputs, strict output publication and unsafe-action preblocks. It makes no hard read-isolation guarantee. There is no invented Tom Settings/Permissions action or additional approval requirement.
