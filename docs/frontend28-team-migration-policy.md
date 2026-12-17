# Eight legacy team collections: exact implementation handoff to Jason

This is implementation work, not a Tom policy/setup decision. Frontend transport qualification is complete. The exact backend patch is [frontend28-team-migration-policy.patch](frontend28-team-migration-policy.patch); Jason owns applying/reconciling it to `hub/src/actions.js`, and MAIN owns deployment. No backend source, stage package or live profile was changed by this worker.

Let `own` be the authenticated backend `ownDataRoot(profile)`. Existing frontend migration removes the legacy `Files/` prefix and preserves the filename and complete UTF-8 content. Existing Hub-on reads/writes already map to this same person folder.

| Actual legacy collection | Selected-site destination |
| --- | --- |
| `work.json` | `boards/<own>/work.json` |
| `chatnames.json` | `boards/<own>/chatnames.json` |
| `chats-meta.json` | `boards/<own>/chats-meta.json` |
| `chats.json` | `boards/<own>/chats.json` |
| `lastreplies.json` | `boards/<own>/lastreplies.json` |
| `field-actions.json` | `boards/<own>/field-actions.json` |
| `incidents-decisions.json` | `boards/<own>/incidents-decisions.json` |
| `replyq.json` | `boards/<own>/replyq.json` |

The actual source adapter is `lib/team-drive27.js`; `lib/hub28.js` handles `migratePersonal`, same-person legacy path remapping, strict UTF-8 decoding and dynamic server write capabilities. These eight names are currently absent from the unpatched core export. A real drive containing one cannot be called empty or silently skipped. The patch adds only eight explicit non-owner actor-root paths to `fileWriteRules` and the corresponding settings rule. No wildcard is added. Owner `cc/work.json`, `cc/replyq.json`, field actions and incident field restrictions remain byte-for-byte equivalent in the exported rules. Do not add these names to the owner/shared `personalCollections` array.

Existing safety stays intact: authenticated person root only; unknown/cross-person/CC paths denied; safeObject credential/prototype/depth checks; JSON validation; 500-file/2MiB-per-file/8MiB-total migration bounds; all destinations preflighted before copying; collisions refuse overwrite; byte-identical imported BOM/Unicode; audited staging overlay only; source originals retained; pending company requests not replayed. Hub must be off during explicit migration, and migration must complete before that person's flag is flipped. Hub-on never needs Files/Sites scopes or a legacy OneDrive read. There is no extra Tom setup, new site grant or new wildcard policy.

Local qualification applies the proposed patch only **in memory**, importing the actual `Actions` and `PersonalMigration` implementations. It does not mutate backend source. Run:

```powershell
node tools/test-team-migration-policy28.mjs
node tools/test-hub28.cjs
```

Passed:16 byte-exact imports and16 post-import Hub-on updates across Lucas and a fallback `people/<email>` root;16 guard denials; owner capabilities and wildcard patterns unchanged. Actual frontend adapter tests also passed all eight OFF manifest entries without byte changes, followed by all eight Hub-on read/write round trips, unknown/cross-person denial, zero Graph requests and zero Graph-token requests. These are clearly labeled fixtures, not real Lucas or installed-iPhone acceptance. Test report: `C:/OmniAgent/local/frontend/_test/team-migration-policy28/qualification.json`.

Patch SHA256: `9f3a0b1c1ed78521ac410a3e9c1610e08906be8d9d797af24b6afb2efd979917`. Its three insertion contexts must be reconciled if Jason changes core concurrently; the local test fails on stale context. After application, rerun the actual core migration/action tests and deployed capability export. Team rollout remains off until real acceptance; production profile edits and live team migration were not performed. This technical dependency is not a request for a new policy exception.
