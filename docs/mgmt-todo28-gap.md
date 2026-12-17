# Management To Do: focused read-only gap audit

Checked 2026-12-17 around06:47 PT. No model calls, token/scope changes, new tasks, application edits, upstream list writes or mirror writes were made. The four frozen Reply UI files were only read.

**Current conclusion: the selected-site mirror read path exists; end-to-end Joyce-list synchronization and action delivery are not certified. Do not report every route/action live from the162-view sweep.**

## Actual v61 consumer and actions

The immutable v61 commit is `69dd117` (the shorter `69dd` is ambiguous). Its base `app.js` defines Joyce's personal SharePoint list and direct list GET/PATCH/POST functions. That is not the final reader after boot: `app7.js:36` overrides `L.mgmtSite`, and `app7.js:38` overrides `L.mgmt` with `dbLoad('mgmt','todos',2)`. It reads `Open Construction Projects/Claude outputs/boards/mgmt/todos.json`, overlays each record's `_q`, and retains `listId` as the upstream item identifier. The overrides were verified in the actual v61 Git blobs, not inferred from the new branch.

`app7.js:48` also wraps `gw`: Management Done/status changes become `_q` field patches on that CO file; Add becomes an attributed `_new` row. It does not itself deliver those changes to Joyce's list. Base Done/Add and `app5.js` status handlers flow through that wrapper. `app18.js` adds filtering and `app24.js` sorting; neither establishes upstream synchronization. `app2.js:20` implements `dbLoad` over the existing shared-file transport. Thus hub=off preserves the pre-existing CO-mirror/queued-action behavior, not an independently proven direct-Joyce-list fallback.

Observed existing local CO mirror metadata only:41 docs, `updatedAt=2026-12-17T14:40:29Z`,21223 bytes, zero `_q` and zero `_new` rows. No task titles, descriptions or assignments were copied into this report. A recent mirror stamp proves neither its upstream producer identity nor successful queued-write delivery.

## Current Hub adapter

- `lib/hub28.js:110` maps the exact Joyce-site/list identity to the registered `management-todos` mirror. Site discovery returns an internal mirror handle, not a granted Joyce-site Graph identity.
- `hub/src/app.js:51` serves owner-authorized `GET /v1/lists/management-todos` from that selected CO mirror, projecting `_q` over stored fields. Its response labels the upstream as a PC delegated sync; that string is a declaration, not producer evidence.
- `hub/src/actions.js:142` accepts bounded Management `_q`/`_new` changes through the existing file-action path, with owner checks and allowed-field/status validation. This is queue acceptance into CO, not proof that the personal list changed.
- Direct Joyce-site app-only access remains outside the OmniMech-only Sites.Selected grant. This audit did not broaden that grant or attempt a write.

## What the162-view real-Hub-JWT sweep proves

`tools/test-hub28-live.cjs:25` explicitly probes the real Hub CO Management mirror with the supplied real Hub JWT. It also injects MSAL delivery/local rollout policy and synthetic personal Graph responses; shared Graph fallback is served from local read-only files only when the tested page's Hub route is off, and is aborted when Hub is active. The harness refuses non-GET/OPTIONS Hub requests. These limits are disclosed in `docs/frontend28-results.md` and `docs/frontend28-current-state.md`.

Therefore, **personal Graph fixtures are not a substitute for this mirror's upstream sync**. The route can render41 real mirrored rows with genuine Hub authentication while Joyce-list synchronization or queued actions are unproven. The sweep certifies neither a live personal-site GET nor a real Management Add/Done/status round trip. `hub/tests/core.test.js` separately uses synthetic mirror rows to test queue shape/authorization; that is not live bridge acceptance.

## Existing producer search and exact remaining blocker

Targeted searches of the installed command-center18/24, common, board-views, CC queue modules and the relevant repository Python/PowerShell sources have not identified a concrete Management list producer or `_q`/`_new` consumer. The installed Omni task inventory contains no explicitly named Management/Microsoft-Lists sync task. This is a bounded negative search, not proof that no external Flow/artifact writer exists. The current feed catalog itself labels body linkage/writer parity unproven (`hub/FEEDS.md`, `catalog-boards-mgmt-todos`).

**Blocker:** identify the actual existing mirror producer and action consumer, its existing authentication owner, and its readback/error behavior. Until then, the response's claimed PC upstream and successful queue acceptance must not be reported as an operational bridge. No new PC bridge has been installed by this audit.

The installed common mail client's declared scope list (`C:/OmniAgent/common/mailgraph.py:29`) has user/mail/calendar permissions, with no Files or Sites permission. This is a source declaration, not a fresh token claim inspection; no token was acquired or modified for this audit. Its normal mail GET capability cannot be assumed to authorize a Joyce-list reader/writer. The installed selected-site certificate helper also cannot provide this personal-site bridge. Reuse needs an identified, already-supported list-auth owner, not another wrapper around an unsupported grant.

## Narrow proposal, without expanded Hub access

1. Trace the existing producer through its task/module or Flow definition and the current mirror's Graph modifier metadata. Reuse it if it already owns this exact list; do not add a second writer or another task.
2. If an existing PC delegated client already has access, perform a bounded GET-only probe against the exact Joyce site/list, following every page and resolving required assignee lookup fields. Record only status/count/stamp/path/hash metadata. A read failure must retain last-good CO data and report source failure, not publish an empty/fresh mirror.
3. Only if an existing supported writer is found, preserve its `_q`/`_new` request semantics with per-record CAS, idempotent create identity, exact allowed fields and final upstream GET readback. Clear a queued patch only after that readback, preserve newer user edits, and distinguish queued from applied/error. Do not invoke a generic PC Graph writer or grant new permissions as a fallback.
4. If no existing supported authenticated reader/writer is available, keep this route explicitly unqualified for upstream actions and document the exact missing bridge. Retain the current mirror and its source stamp. A new selected-site grant, credential, browser sign-in or new task is outside this proposal.

Implementation/rollout is pending the producer/auth facts above. This report is the requested first read-only gap/proposal, not an all-routes-live claim.
