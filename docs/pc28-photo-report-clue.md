# Actual techReport PDF inspection complete

Authorized distinct retry: **32,000,000byte cap, only the exact previously returned visit URL**, no new visit/Public API request. GET returned200 application/pdf; declared/streamed/saved bytes all **20,667,289**. No Authorization/Cookie headers, profile access, redirects, private API or secondary resource GET. Actual PDF SHA256: `e486f03b5b3cc08901ad6f9132489a9dea4289e3bb529202a8c61ebf3f6acd4f`. The original20MB failed receipt/source snapshot/summary remain byte-for-byte unchanged; the size gate is resolved and is not a Tom action or current blocker.

Current receipt: `C:/OmniAgent/local/photo-api28/current-status.json`. Distinct attempt directory: `C:\OmniAgent\local\photo-api28\attempt2-cap32-20261217T121612Z`.

## Actual findings

| Check | Actual result |
|---|---|
| Report pages |68 |
| Complete cross-reference object dictionaries inspected |1880 (xref table size1881 includes reserved0) |
| Unique embedded JPEG image objects |146 |
| Printed image filename occurrences /unique names |106 /106, e.g.camera IMG_*.jpg captions; not globally unique attachment identity |
| Page annotations /URI links /discovered original-photo URLs |0 /0 /0 |
| Discovered attachment UUIDs /embedded file attachments /image EXIF identity |0 /0 /0 |
| Same legacy manifest path/SHA/row gate |374 rows, all374 paths inside the original manifest folder, all374 resident files hashed;0 hydration/unavailable |
| Extracted image and raw-stream SHA matches to legacy files |0 |
| Exact actual legacy-writer codec output matches |0 after146 images encoded |
| Rendered and visually reviewed |pages1,2,68 only;765x990 each;2,272,050total pixels |
| Live attribution/photo paths/manifest changes |none |

The previews visibly confirm a Technical Report with a Photos section, Before Photos and printed filenames. There are real embedded photographs; this is **not** a claim that the PDF contains no images. The observed resource structures/text/XMP/EXIF/dictionaries exposed no original attachment resource link or UUID. Generic filenames, job/date and visual resemblance are not used to assign any legacy photo to a visit. Known collector-state metadata contains no printed filename mapping. No browser/profile or private source was consulted.

The raw SHA mismatch alone could reflect encoding, so one additional deterministic local check extracted only the deployed writer's ahash/near_dup/sharpness/save_image AST functions and MIN_SIDE500/MAX_SIDE1600 constants. No writer main/import/session was executed. Each image used isolated empty in-memory dedup state; no perceptual comparison was used for attribution. The exact production RGB/EXIF-transpose/thumbnail/JPEG85 optimize recipe produced146local outputs and **zero exact SHA matches** to the same374-file set. No quality/size sweep or alternate transforms. This does not prove the photos depict different scenes; it means exact identity with the existing canonical photos is unproved.

Thus the explicit visit->report provenance is established, but the requested existing-photo identity link and complete public original attachment collection remain **unproven**. No visit_id, file path or lower-quality fallback was published. Existing374-photo output remains unchanged.

## Exact evidence

Under the distinct attempt directory above:

- `source-provenance.private.json`: same actual saved visit record/id/returned URL, existing Public API writer/source hashes; no re-selection.
- `attempt.json`: new32MB configuration and hashes proving prior receipts unchanged.
- `download.private.json`: HTTP/MIME/declared/streamed bytes, exact PDF SHA and no-auth/cookie/redirect evidence.
- `pdf-inspection.private.json`: full text/document metadata, image objects/raw-stream hashes and links.
- `pdf-deep-inspection.private.json`: all object/annotation/XMP/image EXIF checks and bounded preview paths.
- `printed-image-names.private.json`: filename metadata and known collector-state check; names not treated as identities.
- `legacy-local-hashes.private.json`:374 exact same-path resident legacy hashes.
- `actual-legacy-codec-comparison.private.json`: actual writer hash/functions/Pillow version and146 canonical exact SHA comparisons, no matches.
- `render-review.json`: actual local visual inspection of pages1,2,68.
- `summary.json`: current machine-readable conclusions and explicit unknowns.

Six mocked-transport tests pass for frozen-URL enforcement, declared32MB bound, streamed bound/accurate partial-byte receipt, MIME restriction, exact declared/stream equality and no auth/cookies/redirects. No test made a network request. Re-running the retry utility now reuses the completed local PDF and refuses automatic re-download of incomplete/changed evidence.

## Historical attempt1: initial20MB configuration stop

One real visit record was reused from existing `boards/maint/visits.json`, with its exact returned techReport URL. The existing maint/pull.py source pulls normal Public API /v1/visits and persists these original records keyed by id. Source feed SHA, source timestamp/JSON pointer, full selected visit/explicit id, writer SHA and exact returned URL are retained only in `C:/OmniAgent/local/photo-api28/source-provenance.private.json`. No new visit/API request, authentication/credential access, browser or private endpoint was needed.

The current real legacy manifest contains374 rows:242 job attachments and132 field-report photos, no explicit visit_id values. Job/date overlap was used only to choose the single report (83 candidate rows on that job/day), never to assign any photo to it. No visit/photo attribution is claimed from that overlap.

One GET to the exact returned `res.cloudinary.com` URL returned **200 application/pdf**, Content-Length **20,667,289 bytes**. The probe enforced a strict decimal20MB limit of20,000,000bytes. The response exceeded that limit by667,289bytes, so its body was not consumed/saved. No alternate report, redirect or range workaround was attempted. No whole/partial PDF exists in the evidence directory. This gate is not a claim that the PDF lacks annotations, photo URLs, attachment IDs or images: **those contents remained uninspected at attempt1**. It is not a Graph403/authentication failure.

Receipts under `C:/OmniAgent/local/photo-api28/`:

- `source-provenance.private.json`: exact original record/visit id/returned URL and source hashes; not a fixture or guessed resource.
- `download.private.json`: HTTP status/content type/advertised length,20,000,000byte cap, no auth/cookies/profile/redirects, size-block reason and0bytes saved.
- `summary.json`: machine-readable stop, comparison/inspection not performed, no identity/collection proof and unchanged live data.
- `README.txt`: bounded scope and explicit unknowns.

Audit utility: `tools/pc28/photo_report_probe28.py`, bounded to one cached selection and one report; refuses automatic redownload after an incomplete attempt receipt. At attempt1 the PDF skill was read, but parsing/rendering did not run because that initial cap fired. Attempt2 below resolved that configuration limit. Legacy photos were not opened, hydrated, changed or published. No sends, QBO/BuildOps writes, task changes or new paths were published. The public attachment collection required to reproduce all374 legacy photos remains **unproven**; this attempted returned resource provides provenance to a visit report, not photo identity evidence.
