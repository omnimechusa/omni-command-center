# Eight legacy team collections: applied policy

MAIN authorized this exact core source change. It is applied in `hub/src/actions.js`; `personal.js` was unchanged. The executable qualification imports the applied source directly, without an in-memory patch. MAIN reports the consolidated staging package includes this policy. This report does not claim a real team migration or authorize rollout.

| Legacy own-drive collection | Selected-site destination |
| --- | --- |
| work.json | boards/<own>/work.json |
| chatnames.json | boards/<own>/chatnames.json |
| chats-meta.json | boards/<own>/chats-meta.json |
| chats.json | boards/<own>/chats.json |
| lastreplies.json | boards/<own>/lastreplies.json |
| field-actions.json | boards/<own>/field-actions.json |
| incidents-decisions.json | boards/<own>/incidents-decisions.json |
| replyq.json | boards/<own>/replyq.json |

`<own>` comes only from the authenticated profile. All four declared team roots and the existing fallback `people/<email>` root are covered. Only these eight explicit nonowner names were added. Unknown, cross-person and private CC paths remain denied; no wildcard or site grant was added. Owner rule exports match the saved pre-change export. Existing owner field restrictions remain tested.

Migration preserves native shapes, including chats arrays and last-reply dictionaries, with no fabricated top-level timestamp. The existing frontend strictly decodes UTF-8/BOM and preserves the full original contents. Originals remain in OneDrive. All files are preflighted before copying; collisions, unknown paths, credentials, invalid JSON and existing size/count bounds still refuse the import. No pending company request is replayed.

The existing explicit migration runs with Hub off, allowing the previously consented legacy-drive read. Completion/explicit-empty proof is required before that person switches to Hub on. Hub-on reads and writes use the same person folder and request no Files.* or Sites.* scopes. There is no added Tom setup step or policy question. Actual Lucas/device acceptance remains unavailable; team flags remain off.

Validation:

- `node tools/test-team-migration-policy28.mjs`: 40 byte-exact imports, 40 Hub-on updates, 40 guard denials; owner exports and wildcard rules unchanged.
- `node --test hub/tests/personal-migration28.test.js`: seven applied-core tests passed, covering Lucas/Josh/Jack/Tim/fallback, owner restrictions and all-file preflight.
- `node tools/test-hub28.cjs`: all-eight frontend manifests/round trips, off parity, scope and identity guards passed as part of root npm test.

Private qualification: `C:/OmniAgent/local/frontend/_test/team-migration-policy28/qualification.json`. Applied actions.js SHA256: `5f578dd55c518368ea88632ac6ee7932091b18a0910e5ac02d325c91539e5207`.

`frontend28-team-migration-policy.patch` is retained only as the historical initial proposal. It is not an unapplied dependency and omits the subsequent native-shape refinements; do not apply it again.
