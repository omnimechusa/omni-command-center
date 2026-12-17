# R28 CI, preview and rollback prep

Current disposition: local implementation fixes tested; **no Azure deployment, swap, public preview or rollback executed by this worker**. Main owns the cloud window and Git operations. Current runner/release-aware central routing status is maintained in [runner28-results.md](runner28-results.md); its task enablement is separate from CI deployment acceptance.

| Check | Actual observation |
| --- | --- |
| Workflow/package/privacy/fixture helper checks | **128 PASS** on latest local Node v26.13.1 run; zero Azure calls or deployment; hosted CI explicitly selects Node 20 |
| PowerShell deployment helper | Parses; offline ZIP validation executed against synthetic packages only, no Azure calls |
| Feed contract gate | **FAIL exit 1**: 183 identifiers, 166 feeds, **166 typed PASS**, manifestComplete=false; 0 missing, invalid, unverified or invalid contracts, 0 runtime bypasses and fixture rejections |
| Public synthetic browser screenshots | **BLOCKED** by manifestComplete=false; no publication-completeness waiver or placeholder acceptance |
| Named production functions | Actual scan of 69 baseline files: 0 removed, 0 missing |
| REQUIREMENTS-27 | All 121 original IDs and full original document retained |
| Public evidence privacy | 48.65 MiB; **0 findings** after main's projection cleanup |
| Root npm | Main reported PASS before this CI-only change; not redundantly rerun by this worker |
| Named OIDC environment and private package access | Main verified nine nonsecret hub-preview environment variables and deploy-MI private Blob contributor access; actual environment protection_rules=[] (no reviewer approval rule) |
| Real workflow OIDC login / SWA preview / PR comment / immutable rollback | **UNPROVEN for these revised workflows**; no cloud commands executed by this worker; R28_PREVIEW_ENABLED remains OFF until Main's coordinated exact-head CI pass |

Local tooling is isolated under C:/OmniAgent/local/ci28-tools. NODE_PATH includes its node_modules plus C:/AI/codex-1/node_modules. Tests use explicit synthetic ZIPs, PNGs and fake GitHub API responses. They do not read credentials, call Azure, send comments or operate real accounts. Local helper receipts and images stay under the C-root tools directory, outside Git.

CI's Python step installs `-r tools/pc28/requirements-feed-guard28.txt`, including jsonschema 4.26.0 and rfc3339-validator 0.1.4. Latest local feed-guard verification is **19 PASS**, superseding earlier 14/17-test counts; no unrelated Python dependency change was made.

Checks run on every PR, including draft #38 and documentation-only changes: explicit opened/synchronize/reopened/ready_for_review/converted_to_draft events, no path/base-branch filter and no draft/job skip. Trusted same-repository drafts are also eligible for preview under Main's latest instruction; draft status is not a security boundary. Actual workflow-condition, exact-head CI wait and pre-mutation scripts are tested for both draft and ready PRs. Fork, moved-head, failed-CI, closed-PR and disabled-preview cases remain denied. Checks retain contents:read and no Azure OIDC/login. At the cc74358 milestone, Git tracks only the legacy Board guards workflow; the new workflows and helper changes remain in Main's uncommitted implementation tree. Therefore these new checks/previews become available on #38 only after Main commits/pushes them. No remote Actions run or success is claimed; this worker made no Git write or merge.

## Fixed before push

- CI now checks out the exact PR head (push/dispatch use github.sha), verifies the checkout, and records that source SHA plus run ID in the Hub package. It no longer builds a merge commit while preview claims a different head revision.
- Both preview and rollback require package SHA256 plus exact expected source commit and producing CI run ID. ZIP validation rejects Windows/POSIX traversal, absolute/drive paths, secret files, unexpected roots and duplicate/case-colliding entries. Offline ValidateOnly returns before every Azure command. Deployment uses the named GitHub OIDC environment, existing staging slot and blob-mi mode; no reviewer approval flow is added or claimed.
- Public board packaging uses a static asset allowlist; cached boards/person identities, business JSON, delete-candidate data, server/runner/tools/evidence are excluded. Fresh output is required, symlinks rejected, and downloaded preview assets are revalidated against the exact PR head before adding only the staging Hub origin. Production source config is unchanged.
- Preview rechecks the open same-repository head immediately before its first Azure mutation, including draft PRs. Forks and stale heads are rejected. OIDC explicitly uses api://AzureADTokenExchange; no stored GitHub secret or publishing/SCM credential fallback is referenced.
- PR comments include exact revision, the four unique owner/Lucas 390/1440 changed-pixel rows and the synthetic baseline/current/diff artifact link. They reject stale heads and malformed/incomplete diff matrices. No private actual-feed screenshot directory is an upload source.
- Public browser transport no longer imports the private parity I/O module: it reuses only the browser bootstrap text and a public-static-only server. Private artifact endpoints and board files are refused. Missing explicit fixture/schema fails before archive/browser work; settled render, no source/write error and no phone overflow are required before a screenshot.
- Pixel comparison now refuses missing, corrupt, escaping or duplicate image evidence; absent images cannot silently become zero visual difference. Changed pixels and size changes require review, not a correctness PASS.
- Private Blob package transport stays keyless and hash-addressed, --auth-mode login with no overwrite/SAS/account key. Existing runtime MI assignment and private package container are checked. Production swap additionally checks the sticky package-reading MI on production. Trigger synchronization uses ARM after restart for external package deployment; no function key is acquired.

## Deployment and rollback boundaries

Preview remains behind R28_PREVIEW_ENABLED, an open same-repository PR (draft or ready), exact-head successful CI, the named hub-preview OIDC environment and its subject. Main's actual environment read has protection_rules=[]; this is not reviewer-protected and no additional approval flow is requested. The last local contract observation was manifestComplete=false despite all 166 synthetic feed contracts passing. Main/Galileo own completeness/publication certification; no generic object schemas, flag waiver or data fallback were added by this worker.

SWA uses its existing Free plan and named pr-number environment. Runtime deploy token is acquired through OIDC/RBAC, masked, then passed directly to the deploy action; no stored secret. The external Hub staging slot uses isolated private overlay/audit/health settings with timers disabled. One Consumption staging slot is shared; older PR frontend links therefore share the latest staging backend. Free preview quota is checked without automatic deletion or paid upgrade. Real preview Microsoft authentication remains unverified.

Main verified the SWA default host `victorious-hill-0f13d711e.6.azurestaticapps.net`; the named PR environment URL is not yet proven. The predeployment `-prNN` origin is a prediction used for exact CORS setup, not a verified preview link. After the first deployment, the workflow reads the deploy action's actual `static_web_app_url` and compares its origin against that configured prediction before posting any preview comment. A mismatch fails rather than claiming a working link; Main must inspect the actual Azure environment output and reconcile the exact origin. Neither that future comparison nor successful MSAL preview sign-in is claimed completed here.

Rollback is workflow_dispatch-only and targets the named hub-production OIDC environment; reviewer protection is not asserted. It resolves an actually existing previous tag or full SHA to an immutable main ancestor and rejects current main. The Hub artifact must be a successful exact-commit main-push CI run; its internal commit/run ID and digest are validated before staging/swap. Previous Pages assets build from the detached resolved revision. Hub staging-to-production swap and Pages restoration are separate operations, not an atomic rollback. Existing previous tags, artifact retention, OIDC environment policy, runtime MI assignments and real swap/readback still require Main's coordinated test. No tag or deployment record was fabricated.

The deployment helper's unauthenticated 401 readiness response proves only the auth/startup boundary, not a real person's access, current data correctness, or complete revision execution. Main's earlier live deployment/account evidence is separate and is not reasserted as a run of these revised workflows.

Microsoft documents [named preview environments](https://learn.microsoft.com/en-us/azure/static-web-apps/named-environments), [three preview environments on Free](https://learn.microsoft.com/en-us/azure/static-web-apps/quotas), [one staging plus production on Consumption](https://learn.microsoft.com/en-us/azure/azure-functions/functions-deployment-slots), and [private package MI configuration and explicit trigger synchronization](https://learn.microsoft.com/en-us/azure/azure-functions/functions-app-settings). These establish the design basis, not actual deployment acceptance.

## Scope and handoff

Edited only the three assigned workflow files, tools/test-workflows28.cjs, test-deploy28.ps1, test-release28.cjs, test-screenshots28.cjs, test-browser-fixtures28.cjs, and this report. No frontend/core/inventory/schema edits, Azure deployment, QBO session, credential change, commit or staging by this worker. Main owns push/commit and the post-Part-3 cloud window.
