# Public repository financial privacy

Keep company financial snapshots and private operational reports in authenticated SharePoint. Never commit raw finance feeds or mailbox exports. Tests read expected values from protected live files or use clearly synthetic inputs.

Install the shared local hooks with `git config core.hooksPath /absolute/path/to/this-checkout/.githooks`. Hooks check staged text, commit messages, every pushed head and tag messages. CI repeats the guard. Run `node tools/test-financial-privacy32.cjs` for focused verification. The checks catch known paths and labelled figures; they supplement review and are not a proof that arbitrary sensitive information is absent.

The complete Round32 report and GitHub Support purge request are in Claude outputs. Never copy their private evidence into a PR body or public artifact.
