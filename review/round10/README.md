# Round 10 badge review

The screenshots show the Pages app at the requested viewport sizes with synthetic demo records. They demonstrate the section totals, sub-tab pills, urgent colors, and layout; they do not show live customer or project data.

| Viewport | Screenshot |
| --- | --- |
| Phone, 390 × 844 | [phone-390.png](phone-390.png) |
| Desktop, 1280 × 900 | [desktop-1280.png](desktop-1280.png) |

The demo fixture is [mock.js](mock.js). Reproduce the screenshots with `node review/round10/capture.cjs` from the repository root. The capture also checks that marking a timecard report reviewed hides its badge without reloading.

Run the inventory guard with `node tools/test-badge-inventory.cjs`.
