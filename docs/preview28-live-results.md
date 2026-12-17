# Actual preview deployment repair

At 06:30 PT on 2026-12-17, the first enabled run of preview workflow
50061771105 failed at Azure OIDC login, before any package deployment.
AADSTS700213 named the actual assertion subject. GitHub now includes immutable
owner and repository IDs in this repository's assertion:

`repo:omnimechusa@336309418/omni-command-center@1472630274:environment:hub-preview`

A fresh GitHub repository API read independently returned owner ID 336309418
and repository ID 1472630274. The existing deploy identity's exact preview
federation was updated to that subject. Its exact production-environment
federation was likewise updated to the corresponding `hub-production` subject
so the authorized rollback workflow does not retain the same known defect.
Both retain issuer `https://token.actions.githubusercontent.com` and audience
`api://AzureADTokenExchange`. No wildcard, additional identity, client secret,
new permission or production deployment was introduced. Both updates were
read back. The failed preview job was then rerun.

This fixes assertion matching; it does not by itself prove deployment,
interactive sign-in, a real Lucas session, or installed iPhone acceptance.
Subsequent results are recorded below when actually observed.

The second actual run passed OIDC, then correctly stopped at the read-only
isolation preflight: `HUB_OVERLAY_CONTAINER` was absent from staging settings.
Runtime had used its existing `hub-staging` default, but the deployment guard
requires that isolation setting explicitly. The same value was added only to
staging, without changing the container or any stored data. The setup source
now emits that explicit setting too. The strict preflight was retained.

The next run exposed a separate isolation omission: the package managed-identity
selector and explicit Functions host ID were not slot-sticky. The bounded
`tools/repair-slot-isolation28.py` appended those two names, preserved every
existing setting/connection-string/storage sticky name, and verified the exact
read-back. The package URL itself remains non-sticky, as required for code
swaps. Setup now preserves and emits the same complete isolation list. No slot
swap or production activation occurred. The preview job was rerun again.

The following run passed isolation checks and found a case-sensitive comparison
defect: ARM returned the assigned runtime ID with `resourcegroups`, while the
GitHub variable used `resourceGroups`. A fresh identity read verified the exact
same subscription/resource-group/provider/name and client/principal IDs. The
variable now uses ARM's actual canonical spelling; deployment source compares
the full ID ordinally ignoring case, as ARM IDs require, while still requiring
exactly one assignment. No role or identity assignment was added. The original
strict assignment check remains; a different identity is still rejected.

The next run actually deployed both the Hub staging package and SWA PR38.
Its final guard correctly stopped because Azure's real PR hostname differs
from the guessed named-environment hostname. ARM independently reports:

- environment/build ID `38`, source branch `round28`, status `Ready`;
- `https://victorious-hill-0f13d711e-38.westus2.6.azurestaticapps.net`.

Actual public GETs of version, release, index and config returned200; version62,
exact source `ed95fe1e7e4e0951377656ad8fa532f56e4114c9`, staging backend present.
The workflow is being repaired to verify the returned hostname against its
actual ARM environment/branch rather than guessing it. Existing origins are
retained and only the actual verified origin is added, without wildcards.

`tools/register-preview28.py` verified that same actual ARM record, added its
exact staging CORS/config origin and its trailing-slash SPA redirect to the
existing Command Center app. Both existing SPA redirects were retained and
the new one read back. No client secret, scope, production flag or interactive
sign-in was changed/tested. Preview-only metadata now records kind=preview
in the next board package; the first deployed package had kind=static-public
despite its staging config overlay, which is retained in the original receipt.

## Actual deployed hostname / workflow source correction

MAIN reports actual preview run50061771105 deployed both SWA and Hub staging,
then correctly stopped at the guessed-host comparison. The actual SWA origin is
https://victorious-hill-0f13d711e-38.westus2.6.azurestaticapps.net;
ARM reports environment name/buildId38, sourceBranch round28, status Ready.
MAIN independently verified HTTP200, v62 and commit ed95fe1 in
preview28-public-readback.json. These are MAIN's actual observations, not a
new live check by this workflow worker. MAIN separately owns exact runtime
CORS and CC SPA URI registration. No Entra changes were made by this worker.

The workflow source no longer constructs an expected preview hostname or
changes CORS before deployment. Its read-only configured-site quota precheck
accepts an existing numeric PR environment or prN, retaining the Free-tier
three-preview limit without deleting environments or upgrading the SKU.
After actual deployment, a second exact PR head/repository/branch/open-state
check precedes fresh ARM-backed staticwebapp show/environment list reads for
the configured subscription/resource group/site. The deployment action's exact
URL must equal exactly one returned environment hostname; the full ARM site
and environment IDs, PR name/buildId, Ready status and sourceBranch equal to
PR head.ref are required. No guessed regional suffix or wildcard CORS origin.

Only then does the workflow append that verified exact origin to platform CORS
and merge HUB_ALLOWED_ORIGINS, preserving every existing exact safe origin.
Its preview comment uses the verified origin. Existing same-repository/fork,
stale-head, exact successful CI, package/run provenance, isolated staging,
private-overlay/timer, slot/concurrency and secret-masking gates remain.
A post-deploy mismatch fails before CORS/app-setting mutation. This worker
made no Azure calls, Git calls, deployment or runtime setting changes.

New helper: tools/preview-environment28.cjs. Regression coverage includes the
reported numeric38/regional hostname shape, legacy pr38, flat CLI and nested
ARM responses, foreign deployment host/site/resource group, wrong branch,
wrong build/PR, duplicate matches, non-Ready state, production URL, pagination,
URL credentials/query/path/port, full-quota reuse/refusal and exact-origin
preservation. Real helper CLI parsing is exercised with UTF8-BOM ARM fixtures.

Offline validation: node tools/test-preview-environment28.cjs passes43 cases;
NODE_PATH=<existing isolated dependencies> R28_WORKFLOW_NO_GIT=1 node
tools/test-workflows28.cjs passes180 workflow/package/privacy/fixture cases.
That explicit local mode seeds a synthetic static-public artifact instead of
running the Git-backed board build; default hosted behavior still tests the
real build. No Azure/Git executable is invoked locally. The overlay test calls
the actual MAIN-owned tools/test-release28.cjs, asserts release.kind=preview
on disk and unchanged commit, not merely the returned kind. The release helper
was not edited by this worker. The known pre-fix on-disk static-public result
would fail this assertion.

Workflow source is frozen for MAIN's follow-up push. Only preview28.yml, the
new preview-environment28 helper/test, test-workflows28 and this live-results
doc were edited for this assignment. No ci28/rollback workflow, application,
frozen Reply source or production config was edited. The repaired source has
not yet been exercised in a hosted rerun; no new live-success claim is made.

MAIN follow-up, 2026-12-17 06:59 PT: the new quota and verify CLI helpers
passed against the actual Azure site/environment metadata using read-only
commands. MAIN's receipt `C/local/preview-arm28/verified.json` records the
actual environment38 hostname, branch round28 and Ready state. This verifies
the helpers against actual ARM data; it does not claim a complete hosted
workflow rerun or new interactive sign-in acceptance. No production config
changes. Workflow/helper source freeze remains unchanged.

Final hosted cold-host repair, 08:44 PT: exact-head70bdf14 ran all543 runner cases but exposed one checkout-only hash assertion: the source binding recorded LF bytes, while GitHub Windows checkout used CRLF. The full AST matched. The assertion now checks exact canonical LF bytes against the recorded canonical digest, retaining whole-module and per-function AST bindings; no production source or safety guard is relaxed. Targeted central-source seven tests pass. The full local suite is not repeated; the hosted workflow rechecks the repaired head before deployment.

Final actual hosted result, 2026-12-17 08:52 PT: checks50104650626 and preview50104650473 SUCCESS at14e31449d2b9483357abc7454f03b4f5b2aaff5f. Independent live HTTP read-back: version62; release.kind preview and exact revision; config contains exact external staging origin; unauthenticated staging/v1/health401. The workflow posted the actual numeric38/regional preview and four public synthetic screenshot diffs on PR38. No production deployment or Hub flag activation. Private safe receipt: C:/OmniAgent/local/wrap28/preview-final-readback.json. The last report-only commit may have a later SHA; the validated/deployed code remains the exact revision above until its automatic preview completes.
