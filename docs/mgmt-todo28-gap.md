# Management To Do: focused read-only gap audit

Initial trace checked 2026-12-17 around06:47 PT; updated with Main's14:57Z existing-Flow evidence. No model calls, token/scope changes, new tasks, application edits, upstream list writes or mirror writes were made by this audit. The four frozen Reply UI files were only read.

**Current conclusion: the CO mirror read path and its existing production producer are proven. The producer is the already-running CC List Bridge Flow; do not build a duplicate PC bridge. A new Management write round trip remains untested, and the162-view read sweep does not certify it.**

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

## Producer gap closed: existing CC List Bridge

Main's normal authenticated read-only Flow inventory identified **CC List Bridge**, ID `4394958a-1a1a-4019-9bd4-128fc3085940`, state Started. Its recurrence is every10 minutes in the configured06–19 Pacific hours, daily. The definition matches the exact Joyce site and Management list UUID used by v61. Sanitized evidence is retained at `C:/OmniAgent/local/mgmt-list-bridge28.json`; no full definition or credential was copied here.

Its existing steps apply `_q`/`_new` through SharePoint HttpRequest, GET the actual Management list, mirror Management/uniform lines/archive, and perform a fresh merge before CreateFile. The last three actual runs at14:30/14:40/14:50Z succeeded in approximately9 seconds. This closes the producer-identity gap and proves normal production read/mirroring operation. The initial bounded PC-code/task search above was not an exhaustive Flow search; its no-producer-found conclusion is superseded.

The Hub's response string claiming a PC delegated upstream is therefore imprecise: the verified upstream is the existing SharePoint-connected Flow. No Hub selected-site expansion or new PC list authentication is needed to preserve that established route. The common PC mail client's lack of declared Files/Sites scopes is not a blocker to the existing Flow and is not a reason to request another grant.

## Reuse the verified Flow; remaining acceptance

1. Retain CC List Bridge and the existing CO `_q`/`_new` contract. No duplicate bridge, new task, new token, Flow edit or expanded Hub site grant is proposed.
2. Main is independently reading current Graph mirror count/stamp/hash metadata. Keep that evidence separate from a new-write acceptance receipt.
3. A new Add/Done/status request through the Hub has not been exercised end to end. Definition support and successful read-only/empty-queue runs do not prove a particular new mutation was applied. Later acceptance must distinguish CO queued acknowledgement from the Flow's actual upstream result and refreshed mirror echo, including field errors and preservation of newer queued edits.
4. The current local mirror had zero queued patches/new rows when inspected. Do not infer successful mutation handling from that empty queue, or claim idempotency/concurrent-write behavior beyond the actual evidence.

Producer discovery is closed; real new-write acceptance remains open. This report makes no all-routes/actions-live claim and changes no application or Flow code.
