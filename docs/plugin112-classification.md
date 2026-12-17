# Plugin 1.12 classification and release evidence

Package: `omni-mechanical-1.12.0.plugin`. SHA-256: `9141ff423716e3a6a78621e98773766080d93a290f012cfa98c0fe28429df7c6`.

No 1.11 source was found. The preserved 71-skill Downloads baseline already declared 1.12.0; this user-requested 1.12.0 revision retains all names/files and adds omni-dispatch.

72 frontmatters parse; all descriptions are single-line scalars. Only omni-chat-ops description changed to remove obsolete chat-archive routing. Exact HARD LANES appears near the top of all 72 skills and README. The same five-line conditional routing appears in README and all 71 existing skills; rollover FIRST TOOL overrides it.

Classification uses grep-equivalent patterns over the ORIGINAL body, not injected routing. Every skill is listed, including no-match rows. Conditional routing is retained in all existing skills so missing keywords cannot bypass the user rule.

| Skill | Original-body grep categories | Exact HARD LANES |
| --- | --- | --- |
| buildops-department-reclass | chrome, file-build | PASS |
| buildops-live-data | chrome, mechanical-routing | PASS |
| buildops-warranty-callback-matcher | chrome, file-build, mechanical-routing | PASS |
| construction-weekly-wrapup | chrome, file-build, mechanical-routing | PASS |
| daikin-city-library | chrome, file-build, pdf, mechanical-routing | PASS |
| email-to-buildops | chrome, file-build, pdf, photos-plans, mechanical-routing | PASS |
| handoff-brief | file-build, pdf, mechanical-routing | PASS |
| heavy-docs | file-build, mechanical-routing | PASS |
| installer-kpi-report | file-build, mechanical-routing | PASS |
| omni-bid-board-builder | chrome, file-build, pdf, photos-plans, mechanical-routing | PASS |
| omni-bid-board-cards | chrome, file-build, mechanical-routing | PASS |
| omni-bid-board-refresh | file-build, pdf, photos-plans, mechanical-routing | PASS |
| omni-bid-chat | chrome, file-build, photos-plans, mechanical-routing | PASS |
| omni-bid-closeout | chrome, pdf, mechanical-routing | PASS |
| omni-bid-price-check | chrome, file-build, photos-plans, mechanical-routing | PASS |
| omni-board-tools | chrome, file-build, mechanical-routing | PASS |
| omni-buildops-closeout-activities | chrome, mechanical-routing | PASS |
| omni-buildops-crm-writes | pdf, mechanical-routing | PASS |
| omni-buildops-file-upload | chrome, pdf, photos-plans, mechanical-routing | PASS |
| omni-buildops-po-pull | chrome, file-build, pdf, mechanical-routing | PASS |
| omni-buildops-setup | chrome, file-build, pdf, photos-plans, mechanical-routing | PASS |
| omni-chat-ops | chrome, file-build, pdf, mechanical-routing | PASS |
| omni-chat-relay | chrome, mechanical-routing | PASS |
| omni-chat-rollover | chrome, mechanical-routing | PASS |
| omni-chief-of-staff | chrome, mechanical-routing | PASS |
| omni-close-lost-bid | chrome, mechanical-routing | PASS |
| omni-closeout-package | chrome, file-build, pdf, photos-plans, mechanical-routing | PASS |
| omni-closeout-weekly | chrome, file-build, mechanical-routing | PASS |
| omni-common-db | mechanical-routing | PASS |
| omni-department-scorecard | chrome, file-build, pdf, mechanical-routing | PASS |
| omni-dispatch | chrome, file-build, pdf, photos-plans, mechanical-routing | PASS |
| omni-emailed-proposal-filing | chrome, mechanical-routing | PASS |
| omni-handoff-ledger | chrome, mechanical-routing | PASS |
| omni-heatwise-load-calc | chrome, file-build, mechanical-routing | PASS |
| omni-hpwh-design | chrome, file-build, pdf, photos-plans, mechanical-routing | PASS |
| omni-hpwh-sizing | chrome, file-build, photos-plans, mechanical-routing | PASS |
| omni-incentive-recheck | file-build, mechanical-routing | PASS |
| omni-installer-manual | chrome, file-build, pdf, photos-plans, mechanical-routing | PASS |
| omni-iphone-texts | mechanical-routing | PASS |
| omni-job-board | file-build, pdf, mechanical-routing | PASS |
| omni-outlook-job-folder-after-send | chrome, mechanical-routing | PASS |
| omni-pandadoc-images | chrome, file-build, photos-plans, mechanical-routing | PASS |
| omni-pandadoc-setup | chrome, file-build, photos-plans, mechanical-routing | PASS |
| omni-pandadoc-writer | chrome, file-build, photos-plans, mechanical-routing | PASS |
| omni-payment-cost-mix | chrome, file-build, pdf, mechanical-routing | PASS |
| omni-pc-folders | chrome, file-build, mechanical-routing | PASS |
| omni-pin-active-chats | chrome, file-build, mechanical-routing | PASS |
| omni-plan-takeoff-and-quotes | chrome, file-build, pdf, photos-plans, mechanical-routing | PASS |
| omni-price-sheets | chrome, file-build, pdf, mechanical-routing | PASS |
| omni-pricer-refresh | chrome, file-build, pdf, photos-plans, mechanical-routing | PASS |
| omni-proposal-engine-chat-hygiene | chrome, mechanical-routing | PASS |
| omni-proposal-engine-lanes | chrome, file-build, pdf, photos-plans, mechanical-routing | PASS |
| omni-recycle | chrome, mechanical-routing | PASS |
| omni-seat-browser | chrome, file-build, pdf, photos-plans, mechanical-routing | PASS |
| omni-sharepoint-file-drop | chrome, file-build, mechanical-routing | PASS |
| omni-site-check | chrome, file-build, mechanical-routing | PASS |
| omni-skill-and-plugin-changes | chrome, mechanical-routing | PASS |
| omni-split-work | chrome, file-build, mechanical-routing | PASS |
| omni-submittal-package | chrome, file-build, pdf, photos-plans, mechanical-routing | PASS |
| omni-system-picker | chrome, file-build, pdf, photos-plans, mechanical-routing | PASS |
| omni-tax-rate-email | chrome | PASS |
| omni-todo-actions | chrome, mechanical-routing | PASS |
| omni-todo-done-check | file-build, pdf, mechanical-routing | PASS |
| omni-vendor-price-search | chrome, file-build, mechanical-routing | PASS |
| permit-weekly-check | file-build, pdf, mechanical-routing | PASS |
| qbo-change-log | file-build, mechanical-routing | PASS |
| quarterly-kpi-bonus-eligibility | file-build, pdf, mechanical-routing | PASS |
| run-uniform-report | chrome, file-build, mechanical-routing | PASS |
| sleeper-lineup | chrome, mechanical-routing | PASS |
| tom-live-voice | chrome, file-build, mechanical-routing | PASS |
| upcodes-code-check | chrome, file-build, mechanical-routing | PASS |
| vendor-login-handling | chrome, file-build, mechanical-routing | PASS |

Patterns:
- `chrome`: `\bchrome\b|browser|computer.use`
- `file-build`: `\bbuild(?:s|ing)?\b|generat|creat.{0,30}(?:file|report|package)|\bdocx\b|\bpptx\b|\bxlsx\b`
- `pdf`: `\bpdfs?\b`
- `photos-plans`: `photo|plan page|drawing|takeoff`
- `mechanical-routing`: `\bsteps?\b|script|automat|schedule|workflow|\bmechanical\b`

One example job passed the actual R30 schema with date-time checks; six malformed examples were rejected. Existing auxiliary resources are byte-identical. No plugin installation, Settings access, task activation or customer publication was performed. Main owns independent verification and Graph upload/readback.
