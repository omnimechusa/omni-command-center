# Artifact runtime handoff

Payload/format strict gate exits 0. No artifact-format blocker remains. Business JSON guards remain unchanged; five former text/code entries are now explicit artifacts, giving 167 business payload contracts and ten artifact contracts.

`src/artifact-contracts.js` derives facts from raw bytes using pinned jpeg-js/pngjs, acorn, parse5 and postcss. `src/contracts.js` validates those facts and returns the original value. `FileStore.write` checks the final actual wire Buffer again before any publish. The PC `tools/pc28/artifact_guard28.mjs` bridge invokes the same registry/policy; Python guards validate before opening/truncating the destination, atomic replacement or native copy. No facts are written into business files.

JPEG decoding is limited to 40 megapixels / 256 MiB. PNG headers are bounded, the exact IDAT stream has a 128 MiB inflate ceiling (including Adam7), and pngjs performs real CRC/pixel decoding. Images must match their extension and complete termination. Static HTML, script, handler and stylesheet syntax is parsed without executing the artifact. JSON exports retain generic JSON freedom while enforcing strict syntax, duplicate-key rejection, safeObject and size. CSV exports use the existing full structural CSV validator. UTF8 text and export size are checked without rewriting bytes.

Actual evidence: 26 bodies (24 GET200, two real bundled fallback sources), seven available exact-artifact history copies, 17 explicitly fake wire cases, 51 actual PC bad-write refusals. Existing core57 / PC22 and new artifact7 tests pass. The unchanged photo regression passes: representative sample qualification does not mark all unseen legacy photo-manifest dates verified.

Run on Node20:

```
node tools/test-contracts28.cjs
node --test hub/tests/artifact-contracts.test.js
python -m unittest tools.test_feed_guard28 -q
python tools/test-artifact-writers28.py --output C:/OmniAgent/local/artifact-writer-review.private.json
```

The PC bridge requires the installed Hub source/dependency package and an approved Node executable; an unavailable parser/decoder refuses the write. `OMNI_ARTIFACT_NODE` may select Node20 in the explicitly approved per-job wrapper. No task definition or global Python modification was deployed. Per-writer output qualification and main approval still precede broad PC deployment.

See [artifact-contracts28-evidence.json](artifact-contracts28-evidence.json), [schema74-evidence28.json](schema74-evidence28.json), and [schema74-remaining28.json](schema74-remaining28.json). Runtime freeze hashes are recorded separately; remaining producer/cadence metadata is not represented as complete.
