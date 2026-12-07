# Round 11 browser captures

Real synced SharePoint captures stay in the ignored private folder here. They can contain customer, payroll, finance and operational information. Keep them local.

The local server opens the previous and current app in demo mode, reads synced SharePoint files, and blocks remote requests. Mail, calendar, To Do and delegated operations require separate live acceptance. Route captures are evidence of rendering, not action tests.

On Tom's PC, extract a Git archive of 3a52728 into the temporary directory omni-parity-baseline-1206. Use a local, ignored mock.js that maps demo SharePoint reads to the local /_synced endpoint and rejects writes. Run node docs/parity-1206/capture.cjs from the repository root with Playwright installed.
