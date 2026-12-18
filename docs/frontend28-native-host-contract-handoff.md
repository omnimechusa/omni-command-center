# Native run saves: exact repair handoff and completed local retest

**Current disposition: Galileo-owned schema repair present; independent local retest PASS (312 endpoint paths,78 native shapes,8 malformed refusals,16 actual native-host/core mounts,6 actor input save/reloads). Azure-quiescent; MAIN owns deployed acceptance. Exact original failure and schema targets follow for relay.**

MAIN relay to **Galileo (contracts owner, current5dbc line)**; coordinate Jason only if core routing changes are required. This was a code defect, now repaired in Galileo-owned source and independently locally retested below. It is not a Tom policy gate or accepted permanent limitation. Frontend remains staging/Azure-quiescent; no deploy/flags changed. Four Reply files remain frozen.

Exact reproduction from actual native UI host: open `tools/pipe`, mount or change an input/click a calculator button. `lib/native-tools.js:record` appends the generic capture row, and `save` serializes the entire existing runs document with JSON.stringify (UTF-8, no BOM/pretty printing, updatedAt ISO timestamp). The default auto capture remains enabled in product. A numeric calculator run and a generic capture row must coexist without changing either shape.

- Actual local HTTP request: `POST /fixture-hub/v1/actions/file`; production/staging contract URL is `POST /v1/actions/file` under the configured authenticated Hub base. **No live write was sent.**
- Outer JSON keys: `path:string`, `content:string` containing the whole serialized runs document, `ifMatch:string` when available, `operationId:UUID`. Preserve existing ETag/idempotency/concurrency handling.
- Owner source path: `Open Construction Projects/Claude outputs/boards/pipe/runs.json`.
- Team source path: `Open Construction Projects/Claude outputs/boards/<authenticated-own>/tools/pipe/runs.json`; roots lucas/josh/jack/tim or existing fallback people/<email> only. No cross-root/CC privilege change.
- Exact response: HTTP400, `error.code=contract_failed`, `message=Source failed its declared v1 feed contract.`, `retryable=false`. This is schema rejection after allowed path recognition, not missing consent/auth or an HTTP404 first-write case.

Metadata-only payload shape (no business values):

```text
content object keys: docs, seededFrom (if already present), updatedAt
existing pricing doc keys: actHrs,actMat,by,inputs,label,rawHrs,rawMat,total,ts,type
new docs[run21-<64 lowercase SHA256 hex>] keys:
  inputs: array<{id:string,name:string,type:string,value:string,checked?:boolean}>
  outputs: string
  user: string
  time: ISO date-time string
  source: literal "native-host"
```

The current profile pattern ID is `profile-tools-pipe-runs` (schema filename retains28).

The run id is actual SHA256 of JSON.stringify({inputs,outputs}) + '|' + user. Existing pricing `inputs` is a STRING; native capture `inputs` is an ARRAY. Existing pricing rows require type/total; native rows intentionally have neither. Do not coerce/delete original inputs, invent type/total, change existing run IDs or drop captures.

Exact declarations at discovery and applied artifact:

1. `hub/schemas/manifest.v1.json` feed `catalog-boards-pipe-runs`, path above; inline schema and current shared artifact `hub/schemas/feeds-v1/pipe-runs-native-host28.schema.json` (discovery reference was live28-c1b9cc1126867a7fed.schema.json).
2. Same manifest pattern `profile-tools-pipe-runs`, `.../boards/(?:lucas|josh|jack|tim|people/[^/]+)/tools/pipe/runs.json`; inline schema and the same current `hub/schemas/feeds-v1/pipe-runs-native-host28.schema.json` (discovery reference was profile-tools-pipe-runs28.schema.json).
3. Audit the OTHER native tool run contracts too. Full13 allowlisted names and exact registered schema IDs/files are in `frontend28-native-run-contracts.json`: pipe,plumb,duct,elec,electrical(alias to elec),hpwh,credits,rebates,loadcalc,heatwise,codes,qr,permits. Do not remove or weaken any original tool config/input/save/quotes/settings endpoint.

Narrow fix: retain each original calculator-row schema and admit the exact known `source=constant native-host` discriminated variant with the types above. Keep safeObject/credentials/prototype guards, actor/path allowlists, reserved fields, max sizes, real validation, ETag/CAS and auditing. No permissive arbitrary-object fallback/wildcard or disabled read/write validation. Inline/versioned artifacts must match; retain original field precision and all existing envelope/row metadata.

Required retest: real host source (automatic capture ON) through actual local Hub core, owner and four teams/fallback, all13 supported names/aliases and config/runs/quotes/settings endpoint preservation; native input save+load and original calculator run+native row coexist/reload; unknown/cross-person/private CC/schema-invalid/credential negative cases; stale ETag/idempotency unchanged. Stage write/undo belongs to MAIN's next approved deployment window. A fixture success is not a live save claim.

Proof already available: `C:/OmniAgent/local/frontend/_test/source-errors-focused10/fixture-all-routes.json`, hubStatuses400 entries with inputShape/responseError only. Read-only route harnesses use recordRuns=false solely to prevent test business writes; that is NOT the fix or proof of save compatibility. Galileo should return applied schema hashes/tests to MAIN; frontend will run actual host/core acceptance against the repaired source.

## Earlier discovery evidence retained


Galileo/Jason coordination; no schema or guard was weakened by frontend. Actual local-core source validation rejects the existing native-host run writer when it appends its standard row to pipe/runs.json. The response is400 contract_failed, not a read/auth failure. Owner path boards/pipe/runs.json and exact team path boards/<own>/tools/pipe/runs.json both reproduce. Initial v61-native tool mounting triggers its automatic capture; the green toast surfaced the genuine error and was missed by the old inspector. Current inspector detects it. No live native run save is claimed.

Actual failing payload metadata only: top keys docs/seededFrom/updatedAt; existing pricing rows have actHrs, actMat, by, inputs, label, rawHrs, rawMat, total, ts, type. The generic native host appends a source=native-host row with inputs/outputs/user/time/source. inputs is the existing form-state array; outputs is the current rendered text; user/time/source are strings. There is no type/total in this alternate row. Current profile-tools-pipe-runs and shared pricing contract require type/total on every docs entry, so they reject the known producer. Source: lib/native-tools.js record/save. Preserve calculator row contracts and add only the exact discriminated existing native-host variant when updating schemas/manifest/artifacts together; do not invent a price/total, discard the row, disable validation or broaden a path/wildcard.

Private metadata-only evidence: C:/OmniAgent/local/frontend/_test/source-errors-focused10/fixture-all-routes.json (hubStatuses entries status400 include inputShape and responseError; no values/bodies). No production save was sent. This remains a separate write-compatibility dependency until its contract owner verifies it.

Read-only UI acceptance explicitly passes recordRuns=false to the native mount; product default recording is unchanged. The normal nine-tool host test still proves actual native calculation plus writes to a private own-root fixture. Disabling automatic capture only in the read-only harness prevents test-generated business writes and is disclosed in its receipts; it is not a successful run-save claim or a workaround that hides an actual attempted save failure.

Job Board fixture fidelity was separately repaired: list IDs now use34 uppercase alphanumeric characters expected by the unchanged parser, and file sizes are actual stat sizes rather than zero. No source directory or data was moved/copied. After these corrections, the local Job Board reader selects the existing complete12/07 publication, skipping12/14's status-only folder. The real publish date remains visible; it is not relabeled as today. Job Board failure output now has an explicit source-error marker for reliable detection.

## Coordinated repair/retest in progress

Galileo-owned source changed during this handoff: both Pipe declarations now contain the narrow oneOf original-pricing/native-host variant. No schema was edited by frontend. Current actual-source matrix `node tools/test-native-run-contract28.mjs` passes312 preserved config/runs/quotes/settings capability paths and78 native capture shapes across13 names and6 actors. Private proof: C:/OmniAgent/local/frontend/_test/native-run-contract28/contract-matrix.json. This is source/schema proof, not a deployed save. Actual host/core auto capture and input reload test now PASSES locally in tools/test-native-hub-save28.cjs with external requests blocked. Heatwise/codes retain legacy endpoints but have no current native HTML in the published/shared source; electrical aliases elec. The exact original13 endpoint names are preserved without pretending13 distinct current native HTML applications exist.

## Completed current-source qualification

Galileo's schema union is present in current source. `node tools/test-native-run-contract28.mjs` passes312 capabilities (13 original names x4 collections x6 actors),78 native capture shapes,8 malformed-native refusals plus credential/foreign-root refusals. No original endpoint, owner export, actor root or wildcard was changed by frontend. The metadata report binds the current manifest SHA256.

`NODE_PATH=<existing Playwright dependencies> node tools/test-native-hub-save28.cjs` passes16 actual native mounts from existing published/shared HTML:11 owner names including electrical alias, then Pipe for Lucas/Josh/Jack/Tim/fallback. All actual automatic run captures use the real lib/native-tools.js with recording ON through actual Actions/FileStore/MemoryPersistence, save and reload; no fake success transport. All six Pipe input changes create a further saved run and preserve the entire seeded legacy pricing row unchanged. Electrical aliases the same Elec source/signature and correctly deduplicates an already saved capture; the initial test expected a duplicate write, was corrected, and its failed log is retained privately.

Proofs: C:/OmniAgent/local/frontend/_test/native-host-core28/proof.json and native-run-contract28/contract-matrix.json. The tests use declared synthetic actors/initial runs and memory-only staging overlays, read existing published tool sources, block external browser requests, and perform no Azure/Graph/business-file writes. They do not claim a live save or13 distinct native HTML sources: heatwise/codes have only preserved legacy endpoints; electrical is an alias.

**Disposition: SOURCE REPAIRED / LOCAL CORE+ACTUAL HOST RETEST PASS.** MAIN/Galileo own incorporating the schema artifacts in the next coordinated package and deployed write/undo acceptance. Frontend remains Azure-quiescent, no four-Reply edits or production flags changed. Read-only browser suppression remains a test safety setting, not the repair. The photo focused6-view/gesture passes supersede the earlier intermittent failed capture; retain that source audit without labeling an unresolved photo product defect.
