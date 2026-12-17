"""Publish a staging handoff only when the last target-Node test hashes still match."""
import hashlib,json,re
from pathlib import Path
from datetime import datetime,timezone
ROOT=Path(__file__).resolve().parents[2];HUB=ROOT/'hub'

def main():
    evidence_path=HUB/'tests/core-verification.json';evidence=json.loads(evidence_path.read_text(encoding='utf-8'))
    assert evidence['exitCode']==0 and evidence['sourceChangedDuringRun'] is False
    for row in evidence['sources']:
        assert hashlib.sha256((HUB/row['file']).read_bytes()).hexdigest()==row['sha256'],'Post-test source changed: '+row['file']
    counts={key:int(re.search(r'^# '+key+r' (\d+)$',evidence['stdout'],re.M)[1]) for key in ['tests','pass','fail','skipped']}
    assert counts['fail']==0 and counts['skipped']==0
    manifest={'at':datetime.now(timezone.utc).isoformat(),'status':'STAGING PACKAGE READY','node':evidence['node'],'tests':counts,'codeRoot':str(HUB),'sources':evidence['sources'],'testEvidence':str(evidence_path),'testEvidenceSHA256':hashlib.sha256(evidence_path.read_bytes()).hexdigest(),'manifest':evidence['manifest'],'deploymentOwnedBy':'main','productionApproval':False,'snapshotNote':'Recheck hashes at ZIP creation; separately owned jobs/schemas may change after this checkpoint.'}
    hashes=ROOT/'docs/core28-ready.hashes.json';hashes.write_text(json.dumps(manifest,indent=2)+'\n');digest=hashlib.sha256(hashes.read_bytes()).hexdigest()
    feed=json.loads((HUB/'feeds-catalog28.json').read_text(encoding='utf-8'));contracts=json.loads((HUB/'schemas/manifest.v1.json').read_text(encoding='utf-8'))
    core_count=len(re.findall(r'^test\(', (HUB/'tests/core.test.js').read_text(encoding='utf-8'),re.M))
    text=f'''STAGING PACKAGE READY

Frozen test checkpoint: {evidence['at']}. Target Node {evidence['node']}: **{counts['pass']}/{counts['tests']} PASS**, zero failures/skips; {core_count} core cases plus timer/worker tests. `sourceChangedDuringRun:false`. Every recorded source hash was rechecked immediately before this handoff. Core-owned files are frozen; separately owned jobs/schemas may change later, so recheck hashes at ZIP creation.

[Exact package file hashes](core28-ready.hashes.json), SHA256 `{digest}`: {len(evidence['sources'])} `hub/` source/schema/package/host files. [Full test output](../hub/tests/core-verification.json). Main owns fresh staging packaging/deployment; this is not production cutover approval.

Included changes:

- Signed fixed-tenant/audience/delegated JWT, selected-site MI/remote-KV access, server-resolved item IDs and profile gates; staging remains the default write overlay.
- Engineering's explicitly valid non-owner self-board matches actual v61 presets. Missing/old owner configuration retains the full owner fallback; Tom never loses bootstrap. Four locked identities remain fixed. Other company UPNs require an exact valid site-owned non-owner profile; absent/invalid remains 403. Team cannot gain another root, Bonus or raw Finance.
- Actual Gear New Board **writes its profile** before showing the setup prompt. Tests run that real handler through the backend and subsequent signed new-identity `/me`. With no `dataRoot`, own files use `boards/people/<email>`; `/me` preserves the absent field for v61 parity. Frontend must apply that fallback. No UI/profile/rollout file changed here.
- `HUB_OWNER_FALLBACK_ON=1` exists but **defaults false**. Only a full owner with missing source/flag inherits it. Explicit false/off always wins; invalid explicit flags are off. It never widens a non-owner/team profile. Client deployment verification remains required; no setting was enabled here.
- `GET /v1/health?sourceId=<registered-id>` filters authorized sources, red/missing counts and alert dispatch to that source. Unknown/unauthorized both 404; malformed/duplicate/extra query input 400; default full view unchanged. Real dispatcher logic is tested with injected non-network delivery for one attempt/PT day. Secret default is `teams-alert-webhook`; alerts/timer remain independent opt-ins. No live alert was sent by this worker.
- Scheduler-only sources distinguish a completion becoming due after their last actual observation: status `awaiting-observation`, original overdue/cadence/LastGood retained. A post-due observation confirming staleness or an actual error is red. File-feed freshness remains unchanged. Running is `running-unverified` unless both a registered real execution deadline and fresh observer evidence exist; process health never establishes feed freshness. Optional source config observerCadenceSeconds/executionDeadlineSeconds default unknown/null. Public observation metadata includes actual sample times/interval, expected completion/deadline and reason; no guessed grace or timestamp restamp.
- Real UI Lead Times model actions, email queue kind, short operating actors, exact audited undo, Management/Uniform mirrors, native permits/incentive requests, scoped tool text/folder/copy and explicit staging-only personal migration. Overlay creation races refuse an unconditional overwrite once an overlay appears.
- Declared exact/dynamic feed contracts validate writes and source-verified reads while unverified legacy GETs retain honest coverage status.

Pending acceptance and compatibility limits:

- Main must deploy this fresh package and run real JWT/browser acceptance. Older stage snapshots do not prove the new profile/filter endpoints. This worker changed no cloud resource, credential, rollout flag or production file.
- Frontend must render awaiting-observation/running-unverified/running/disabled distinctly from green. Deadline/observer bounds must come from actual producer configuration before production unattended-alert claims. The exact 08:52:49 COO false-red case and later-confirmed-overdue/alert behavior have regression coverage. Main owns updated ajv-formats pin/format checks; this checkpoint includes them.
- Recognition scan: **63 recognized / 0 missing** paths, not 63 successful live writes. The previously identified six path/capability gaps are implemented. Management uses selected-site `boards/mgmt/todos.json`; direct Joyce access stays forbidden. A proposed page-off exception is technical, not a quoted user decision.
- Explicit personal migration supports exported own-root saves with original retention/conflict preflight/audited resume. Eight old collections remain unsupported: `work`, `chatnames`, `chats-meta`, `chats`, `lastreplies`, `field-actions`, `incidents-decisions`, `replyq`. Originals are retained and unknown migration input fails explicitly. Do not activate a profile needing these until its migration decision is explicit. Queue saves do not execute sends.
- Contracts: {len(contracts['feeds'])} exact declared feeds, {sum(f.get('sourceValidated') is True for f in contracts['feeds'])} source-validated; `complete:false`. Catalog pendingFeedRows={feed['summary']['pendingFeedRows']}; manifest pending entries={len(contracts.get('pending',[]))}, coverage pendingPaths={contracts['coverage']['pendingPaths']} are different measures. Galileo owns remaining catalog/schema work. Unknown cadence is not fabricated as one hour; on-change and unverified cadence differ.
- Runtime support/dependency policy, independent worker shadow proofs, PC cutover and production activation remain main's gates. No broader Graph grant or generic mail/API proxy was introduced.

B relocation is separately complete: **1,456 moves / 4,112 files / 543,700,238 bytes**. Receipts: `C:/OmniAgent/local/relocation-plans/addonb-plan-executed.receipt.json` (1,455 moves) plus `addonb-texts-final.receipt.json` (one 134,465,812-byte raw archive). `addonb-physical-recheck.json` verifies all sources absent/destinations present/member sizes equal; all members have executor-verified pre/post SHA256. No source-data copy/delete fallback. `addonb-code-applied.json` and `addonb-repo-deploy-parity.json` record code installation and exact repo/live parity. Local hold COMPLETE, OS lock released, no task definition changed. Main independently observed normal 22:42:43 Parking exit 0 with fresh feed health; this worker did not replay it. PSTs remain untouched/blocked separately. B totals do not establish a historical OneDrive queue size.
'''
    target=ROOT/'docs/core28-ready.md';target.write_text(text,encoding='utf-8')
    print(json.dumps({'ready':str(target),'hashManifestSHA256':digest,'tests':counts,'sourceFiles':len(evidence['sources']),'coreCases':core_count}))

if __name__=='__main__':main()
