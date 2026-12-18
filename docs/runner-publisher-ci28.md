# Public CI validator fixture and private acceptance

Production `runner/src/feed_contract28.py` still pins tree `497ae029d2fba238984f9032a17d32f3fa74d83bbf5e0080dccca5ce94c9d7f0` / manifest `ee714e1240bee812fa14ab779898be37af868c62273dc81bf88644a0c3eebbb9`. It has no environment-selected runtime, missing-runtime fallback, CI bypass or activation switch.

`runner/tests/test_feed_contract_publish28.py` contains only explicit protocol unit fixtures. `test_public_contract_fixture28.py` executes the actual FeedGuard and Node policy against public FAKE bytes in a content-addressed CI-owned runtime. `ci_contract_fixture28.py` alone reads `R28_TEST_CONTRACT_METADATA`, verifies its public-source provenance/versions/hashes and temporarily binds the product module's three runtime constants inside the test context. An absent/bad fixture is a test error, never a skip or a product fallback.

`test_ideas_controller28.py` now uses schema-correct public fixtures and the actual fixture validator. Its controller, qualification, claim, partial-publication and failure/handoff assertions remain; neither its contract factory nor the validator is mocked. No private business fixtures were vendored.

The nine installed-runtime/private acceptance cases moved intact to `tools/pc28/accept_runner_publisher_contract28.py`. This explicit local tool exits2 when its actual pinned runtime/four candidate receipts/jobs file are missing. It has no `skipUnless` gate. It must pass before install, including the real22 unchanged candidate final buffers and positive renamed ADD/COMPLETE actions.

## Main-owned Windows CI step

Use Windows + **Node20.20.2** + Python3.12. Run after the existing locked `npm --prefix hub ci` and before runner unittest discovery. The builder resolves only installed public Hub packages against the lock. The dedicated venv installs the exact reviewed Python closure; global Python is not changed.

```powershell
$ErrorActionPreference = 'Stop'
$fixtureBase28 = Join-Path $env:RUNNER_TEMP 'public-contract28'
$builderVenv28 = Join-Path $env:RUNNER_TEMP 'contract-builder28-venv'
python -m venv $builderVenv28
if ($LASTEXITCODE) { exit $LASTEXITCODE }
$builderPython28 = Join-Path $builderVenv28 'Scripts/python.exe'
& $builderPython28 -m pip install -r tools/pc28/requirements-contract-builder28.txt
if ($LASTEXITCODE) { exit $LASTEXITCODE }
$fixtureMetadata28 = Join-Path $fixtureBase28 'metadata.json'
& $builderPython28 -B -X utf8 tools/pc28/deploy_contract_runtime28.py --ci-fixture --node (Get-Command node).Source --output-root (Join-Path $fixtureBase28 'trees') --receipt $fixtureMetadata28
if ($LASTEXITCODE) { exit $LASTEXITCODE }
"R28_TEST_CONTRACT_METADATA=$fixtureMetadata28" >> $env:GITHUB_ENV
$env:R28_TEST_CONTRACT_METADATA = $fixtureMetadata28
python -B -X utf8 -m unittest discover -s runner/tests
if ($LASTEXITCODE) { exit $LASTEXITCODE }
```

The builder's original production defaults remain. CI mode requires all three explicit node/output/receipt parameters, refuses the production runtime root, never activates a guard, uses the base interpreter executable/DLLs even when invoked from a venv, copies the declared dependency closure and seals every file. Source/requirement inputs are public; there is no installed PC code/auth/business dependency. Its fixture metadata goes to the explicit CI path, not the production `runtime-deployment.json` receipt. The fixture tree is intentionally distinct from the approved production pin.

## Remaining real policy gate

Final0699 lacks a pattern for the current runner's deterministic ToDo action filenames. The renamed ADD/COMPLETE positive test remains an error in both actual public integration and explicit local acceptance. This is a concrete missing source contract, not a CI/private-resource dependency and not a reason to stub acceptance. Main/Galileo has the exact producer-shaped proposal and must approve a new contract/freeze before an installation can be green. All22 existing real candidate buffers currently pass because that qualified ToDo candidate contains only queue/log outputs. No secret-policy waiver, legacy-writer activation, job/model invocation or deployment occurred.
