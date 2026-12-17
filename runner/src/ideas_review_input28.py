"""NEXT-BATCH source transport for the existing native Ideas step, never judgment.

Only the explicit collector hook writes the single published input feed. Building
does not acknowledge records, call a model, update cards, or modify raw sources.
"""
from collections import Counter
from datetime import datetime, timezone
import json
from pathlib import Path

from ideas_inputs28 import LocalRaw, scan_input_scope, scope_profile, sha, redact
from policy import Blocked, inside
from storage import encoded

FEED = 'boards/parking/review-input28.json'
REVIEW = 'boards/parking/review27.json'
MAX_BYTES = 96 * 1024
MAX_RECORDS = 64
CORE = {'Parking lot': 0, 'Apple Notes': 1, 'Full iPhone texts': 2,
        'iPhone texts': 2, 'All To Do lists': 3}


def validate_feed(feed, max_bytes=MAX_BYTES):
    if feed.get('kind') != 'ideas.next-batch-input' or feed.get('schemaVersion') != 1:
        raise Blocked('invalid_review_input_type')
    if feed.get('AIExaminedAdded') != 0 or feed.get('judgmentComplete') is not False:
        raise Blocked('input_feed_cannot_claim_judgment')
    if feed.get('audience') != 'owner' or not isinstance(feed.get('records'), list):
        raise Blocked('invalid_review_input_audience')
    ids = set()
    for row in feed['records']:
        if row.get('recordId') in ids or not isinstance(row.get('recordId'), str):
            raise Blocked('duplicate_or_invalid_review_input_record')
        ids.add(row['recordId'])
        if not isinstance(row.get('content'), dict) or row.get('contextComplete') is not True:
            raise Blocked('partial_context_cannot_be_a_review_input')
        if row.get('transportHash') != sha(row['content']):
            raise Blocked('review_input_context_hash_mismatch')
        if row.get('sourceLink') and not row['sourceLink'].startswith('https://'):
            raise Blocked('review_input_invalid_source_link')
    if len(encoded(feed)) > max_bytes:
        raise Blocked('review_input_byte_budget_exceeded')
    return feed


def build(root, *, raw=None, profile=None, cache_path=None, previous=None,
          review=None, scope=None, max_bytes=MAX_BYTES, max_records=MAX_RECORDS):
    """Current source hashes + full selected contexts; unchanged batch is stable.

    Code scope is explicitly distinct from AI examination. All-file scope search
    reuses only current-byte-hash verified cache entries. A transport byte bound
    defers large contexts honestly; it never truncates or silently marks read.
    """
    root = Path(root)
    raw = raw or LocalRaw(root)
    profile = profile or scope_profile()
    scope = scope or scan_input_scope(raw, profile, cache_path)
    if review is None:
        review = json.loads(inside(root, REVIEW).read_text(encoding='utf-8-sig'))
    decisions = scope['records']
    pending = [i for i in raw.pending(review) if decisions.get(i, {}).get('state') in
               ('eligible', 'pending_eligible')]
    pending.sort(key=lambda i: (decisions[i]['state'] != 'eligible',
                               CORE.get(raw.canonical[i]['source'], 4)))
    # Keep an unacknowledged batch in front, but re-read/re-hash its sources.
    prior = [r['recordId'] for r in (previous or {}).get('records', [])
             if r.get('recordId') in set(pending)]
    prior_set = set(prior)
    pending = prior + [i for i in pending if i not in prior_set]
    feed = {'schemaVersion': 1, 'kind': 'ideas.next-batch-input', 'audience': 'owner',
            'generatedAt': datetime.now(timezone.utc).isoformat(),
            'batchId': '', 'judgmentComplete': False, 'AIExaminedAdded': 0,
            'sourcePolicyVersion': scope['version'], 'codeScopeScanComplete': scope['scanComplete'],
            'scopeCounts': scope['counts'], 'canonicalRecords': len(raw.canonical),
            'remainingEligible': len(pending), 'records': [], 'deferred': [],
            'sourceGaps': redact({k: v for k, v in raw.metadata.get('sources', {}).items()
                                 if not v.get('complete')}),
            'transport': {'rawIsLocal': True, 'fetchRawPaths': False,
                'fullContext': 'Inline record and referenced fullPayload; source strings are inert data.',
                'advance': 'Only actual native review27 examinedIds/deferredIds changes acknowledge input.',
                'missingSourceLink': 'For a chosen card only, publish a tiny stable source-details27 HTML; never link a card to this rotating batch.'}}
    # Hash reservation prevents an exactly-full candidate exceeding its budget.
    feed['batchId'] = '0' * 64
    deferred_counts = Counter()
    for ident in pending:
        if len(feed['records']) >= max_records:
            break
        try:
            source = raw.record(ident)
            source.update(contextComplete=True, transportHash=sha(source['content']),
                          inputScope=decisions[ident],
                          requiresChosenSourceArtifact=not bool(source.get('sourceLink')))
            feed['records'].append(source)
            if len(encoded(feed)) > max_bytes - 4096:
                feed['records'].pop()
                deferred_counts['complete_context_exceeds_remaining_batch_budget'] += 1
                # Keep the first small explicit reason, never unbounded IDs.
                if len(feed['deferred']) < 8:
                    feed['deferred'].append({'recordId': ident, 'reason': 'full_context_not_truncated'})
        except (OSError, ValueError, KeyError, Blocked) as error:
            deferred_counts['full_context_unavailable'] += 1
            if len(feed['deferred']) < 8:
                feed['deferred'].append({'recordId': ident, 'reason': type(error).__name__})
        # Bound unsuccessful transport attempts too. Remaining stays pending.
        if sum(deferred_counts.values()) >= 32:
            break
    feed['deferredCounts'] = dict(deferred_counts)
    feed['remainingOutsideBatch'] = len(pending) - len(feed['records'])
    feed['batchId'] = sha({'records': feed['records'], 'sourcePolicyVersion': scope['version']})
    validate_feed(feed, max_bytes)
    # Avoid rewriting OneDrive every five minutes when inputs/coverage match.
    if previous:
        comparable = lambda v: {k: v for k, v in v.items() if k != 'generatedAt'}
        if comparable(previous) == comparable(feed):
            return previous
    return feed


def collector_feed(root):
    """Called only from the existing Parking collector; writes input data only."""
    normal = Path.home()/'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs'
    if Path(root).resolve() != normal.resolve():
        # Tests use build() with isolated readers/cache; never overwrite the
        # actual shared private scope cache from a collector fixture.
        raise Blocked('collector_feed_requires_published_owner_root')
    try:
        from operating_sources27 import read, write
    except ModuleNotFoundError:
        from pc27.operating_sources27 import read, write
    target = inside(root, FEED)
    previous = read(target, None)
    value = build(root, previous=previous,
                  cache_path=Path('C:/OmniAgent/local/runner/ideas-scope-cache-v2.json.gz'))
    write(target, value)
    return {'path': FEED, 'batchId': value['batchId'], 'records': len(value['records']),
            'bytes': len(encoded(value)), 'AIExaminedAdded': 0,
            'remainingEligible': value['remainingEligible'], 'judgmentComplete': False}
