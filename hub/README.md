# Omni Hub core

Azure Functions v4, plain ESM, target Node 20 as specified for R28. The development machine uses Node 26; core tests also run under Node 20.20.2. Current Microsoft guidance recommends Node 24 for new deployments and no longer lists Node 20 in the supported production table. R28 explicitly keeps Node 20; main owns that deployment risk and any later runtime change. No unsupported-runtime claim is hidden as a test pass.

`npm ci --ignore-scripts` installs the locked dependencies. `npm test` runs core and separately owned worker tests. `npm run check` checks the entry point. `npm start` uses externally installed Azure Functions Core Tools. `npm run local` starts the same handler on loopback with explicit configuration. The package includes all policy/model copies and schemas: deployment does not depend on parent repository `lib/` files. Those copies preserve v61 semantics and should be refreshed deliberately with contract tests, not on a production cold start.

See [INTERFACE.md](INTERFACE.md) for the frontend contract; [FEEDS.md](FEEDS.md) remains the inventory authority and is not rewritten by core code. The core does not create resources, secrets, containers, tables, grants, users or schedules. HTTP host bindings use `authLevel:anonymous` solely because the handler validates Entra JWTs itself before every protected operation. No unsigned-token or identity-header mode exists. The one alternate heartbeat enrollment path is limited to configured machine/source IDs and a Key Vault key check; it grants no feed/action access.

## Runtime configuration (names only, never secret values)

| Setting | Meaning |
|---|---|
| `HUB_AUTH_MODE=entra` | Production default, fixed tenant/audience and tenant-specific signing keys |
| `HUB_STORAGE_MODE=azure` | Default; durable Tables/Blob through managed identity |
| `HUB_WRITE_MODE=staging` | Default. Production SharePoint writes require explicit `production` |
| `HUB_OWNER_FALLBACK_ON=1` | Optional verified-owner rollout fallback for missing owner profile/flag; default off; explicit profile-off wins; no team widening |
| `HUB_ALERT_WEBHOOK_SECRET` | Optional override of canonical Key Vault secret name `teams-alert-webhook`; alerts remain opt-in |
| `HUB_KEY_VAULT_URL` | Exact vault HTTPS URL |
| `HUB_GRAPH_KEY_ID` | Versioned nonexportable certificate key URI under the configured vault `/keys/...` |
| `HUB_GRAPH_CERT_SHA256` | Base64url SHA256 of public certificate DER, 43 characters, not a secret |
| `AZURE_CLIENT_ID` | Runtime user-assigned managed identity client ID (not the Hub app ID) |
| `HUB_DRIVE_ID` | Optional expected default document drive; verified by selected-site `/drive` before use |
| `HUB_TABLE_URL` | HTTPS `*.table.core.windows.net` endpoint |
| `HUB_AUDIT_TABLE`, `HUB_HEALTH_TABLE` | Defaults `HubAudit`, `HubHealth`, provisioned by main |
| `HUB_BLOB_URL` | HTTPS `*.blob.core.windows.net` endpoint |
| `HUB_OVERLAY_CONTAINER`, `HUB_AUDIT_CONTAINER` | Defaults `hub-staging`, `hub-audit`, existing private containers |
| `HUB_ALLOWED_ORIGINS` | Exact comma-separated origins, default production GitHub Pages origin; never wildcard |
| `HUB_MACHINE_SOURCES` | JSON `{machine:{secretName:"existing-KV-secret-name",sources:[registeredSourceId]}}` |
| `HUB_SOURCE_DEFINITIONS` | Registered source metadata: actual cadenceSeconds or null, writer, optional associated path/verification |
| `HUB_MANUAL_JOB_IDS` | Default empty; owner-only staging `service-index` manual acceptance runs, independent of timer flags |
| `HUB_ALERTS_ENABLED=1` | Explicit enable for configured new Teams workflow only; default off |
| `HUB_ALERT_WEBHOOK_SECRET` | Existing KV secret name, default `omni-hub-alert-webhook`; URL is never logged/returned |
| `HUB_ENABLED_JOBS` | JSON array, default empty. Worker module is optionally imported only if nonempty |
| `HUB_JOB_SCHEDULES` | Explicit verified six-field schedules keyed by enabled job ID; no invented default schedules |
| `HUB_QBO_PC_OVERLAP_APPROVED=1` | Separate explicit prerequisite for worker QBO rotation, never implicit |

Tenant `f84cdcfc-23df-4903-8720-565585fa7f8e`, application `f6df4acf-9197-40db-a065-b3fe92ac7bb8`, audience `api://f6df4acf-9197-40db-a065-b3fe92ac7bb8`, and the one OmniMech site are fixed in code. Setting overrides to a different tenant/audience/site fails closed. Graph uses `Sites.Selected` app-only, a PS256 certificate assertion remotely signed by Key Vault's `CryptographyClient.sign` over a SHA256 digest, and managed identity only. No `DefaultAzureCredential`, Azure CLI credential fallback, exported PFX, private key, browser session or client secret is used by core runtime. The coordinator separately proved SDK signing with an injected diagnostic credential; that is not a production credential path in this code.

Azure persistence uses preexisting resources only. A staging overlay is a blob keyed by SHA256 of the canonical selected-drive path, containing original bytes and metadata. Blob ETags fence overlay writes. Base metadata/download operations use version conditions where supported. Every action reserves an operation row first; prepared before/after snapshots live in the private audit container with SHA256 and a Table reference, avoiding Table string property limits. The action then writes conditionally and records completed/failed status. If prepare/audit storage is unavailable, nothing is mutated. If confirmation fails after an upstream save, the caller gets an error and must inspect the recorded operation rather than blindly replaying. There is no cross-service transaction or claim of exactly-once Graph/network delivery.

## Local testing

The built-in test suite generates ephemeral RSA keys, signs JWTs, validates signatures, and runs real loopback HTTP requests. It uses nonempty source fixtures and asserts before/after audit snapshots, conflict refusal, team denial, safe projections and overlay reads. It never opens a live credential, calls Graph, signs into a browser, runs PC writers, or sends a webhook. Alert tests use an injected mock fetcher. Current-file live acceptance remains main's separate evidence.

For an explicitly configured local standalone harness only, set `NODE_ENV=test`, `HUB_LOCAL_TEST=1`, `HUB_STORAGE_MODE=memory`, `HUB_AUTH_MODE=test`, and `HUB_TEST_PUBLIC_KEY_PEM` to a public RSA key. Tokens still need valid signatures, fixed tenant/audience/issuer/claims/scope, expiry and a mapped identity. The server has no token-mint endpoint and no hard-coded bearer token. Any Azure/managed-identity hosting indicator refuses memory/test auth; local mode also refuses production writes. Default standalone memory mode has no fabricated company feeds; tests inject their own read-only source fixture adapter.

## Scope and remaining gates

Core implements `/v1/me`, canonical/file feeds, action allowlists, exact acceptance undo, existing list-mirror reads/writes, actor-scoped tool text/folder/copy, health and machine/user heartbeats. Unknown schemas are not labeled verified: all declared feed contracts are enforced for writes, source-validated reads are checked, and semantic validators cover supported actions. Pending/unregistered legacy reads retain explicit coverage status. Unknown or absent source stays an explicit error. User-specific mail, To Do, calendar, own-drive settings, arbitrary SharePoint sites, deletes, mail sends and arbitrary Graph routes are not proxied.

Joyce Management lives outside the selected site. Its existing shared `boards/mgmt/todos.json` mirror and `_q`/`_new` pending shapes are supported, preserving the current delegated PC sync contract. Core does not widen permissions, invent a new primary list or claim the external sync completed. Direct raw list API routes are unsupported by design; frontend must use the exact mirror endpoints/legacy files. Uniforms likewise retain the existing mirror/sync route in this first bridge; a completed mirror save is not proof of an upstream Microsoft Lists write. PC sync/watchdog ownership and real readback are separate gates.

Alerts evaluate on an owner Health request only when explicitly enabled; there is no enabled polling/timer guarantee while all timers remain off. Requests retry transient Graph GET failures with three backoff retries; version-conflicted writes are never silently merged. App-level last-good response caching remains the frontend's responsibility. The backend records health lastGood separately from sourceAsOf and keeps failure reasons bounded/sanitized.

Upstream references used for the implementation: [Functions Node v4 model](https://learn.microsoft.com/en-us/azure/azure-functions/functions-reference-node?pivots=nodejs-model-v4), [Entra certificate assertions](https://learn.microsoft.com/en-us/entra/identity-platform/certificate-credentials), [Key Vault digest signing](https://learn.microsoft.com/en-us/azure/key-vault/keys/javascript-developer-guide-sign-verify-key).
