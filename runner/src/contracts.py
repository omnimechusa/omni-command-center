"""Typed model contracts plus semantic validation, independent of CLI schema support."""
import re
from policy import Blocked


def obj(properties):
    return {'type': 'object', 'properties': properties, 'required': list(properties), 'additionalProperties': False}


STR = {'type': 'string'}
BOOL = {'type': 'boolean'}
STRINGS = {'type': 'array', 'items': STR}
QUESTION = obj({k: STR for k in ('id', 'ask', 'anchorText', 'fill', 'idk', 'todo')})
OPTION = obj({'label': STR, 'text': STR})
REPLY = obj({'packetId': STR, 'gist': STR, 'needsReply': BOOL, 'draft': STR,
             'options': {'type': 'array', 'items': OPTION}, 'questions': {'type': 'array', 'items': QUESTION},
             'folderKey': STR, 'folderWhy': STR, 'sourcesReviewed': STRINGS, 'blockers': STRINGS})
REPLY_BATCH = obj({'records': {'type': 'array', 'items': REPLY}, 'complete': BOOL, 'blockers': STRINGS})

# Six job families share the same no-tools transport and strict host validation.
JOB_SCHEMAS = {
    'reply-drafts': REPLY_BATCH,
    'todo-done-check': obj({'decisions': {'type': 'array', 'items': obj({'taskId': STR, 'listId': STR,
        'decision': {'type': 'string', 'enum': ['complete', 'partial', 'open', 'blocked']},
        'evidence': STRINGS, 'remainder': STR, 'reason': STR})}, 'complete': BOOL, 'blockers': STRINGS}),
    'ideas-judgment-r27': obj({'records': {'type': 'array', 'items': obj({'recordId': STR,
        'classification': {'type': 'string', 'enum': ['idea', 'request', 'ignore', 'blocked']},
        'kind': {'type': 'string', 'enum': ['business', 'personal']}, 'title': STR, 'text': STR,
        'reason': STR, 'sourcesReviewed': STRINGS})}, 'complete': BOOL, 'blockers': STRINGS}),
    'field-knowledge-delta': obj({'changes': {'type': 'array', 'items': obj({'sourcePath': STR,
        'digestPath': STR, 'fieldSafeText': STR, 'evidence': STRINGS})}, 'audit': STRINGS,
        'complete': BOOL, 'blockers': STRINGS}),
    'lucas-filing-backstop': obj({'stale': BOOL, 'backedUp': STRINGS, 'needsTom': STRINGS,
        'summary': STR, 'complete': BOOL, 'blockers': STRINGS}),
    'post-refresh': obj({'chatRows': {'type': 'array', 'items': STRINGS}, 'uploadPlan': STRINGS,
        'complete': BOOL, 'blockers': STRINGS})
}


def validate(value, schema, path='$'):
    kind = schema['type']
    types = {'object': dict, 'array': list, 'string': str, 'boolean': bool}
    if type(value) is not types[kind]:
        raise Blocked('schema_type:' + path)
    if 'enum' in schema and value not in schema['enum']:
        raise Blocked('schema_enum:' + path)
    if kind == 'object':
        if set(value) != set(schema['properties']):
            raise Blocked('schema_fields:' + path)
        for key, child in schema['properties'].items():
            validate(value[key], child, path + '.' + key)
    elif kind == 'array':
        for index, child in enumerate(value):
            validate(child, schema['items'], path + '[' + str(index) + ']')
    return value


def visible_text(text):
    if re.search(r'\[[^\]]*\]|___|\{\{|<script|\son\w+\s*=', text, re.I):
        raise Blocked('unfinished_or_unsafe_visible_reply')
    return text


def validate_reply_batch(value, packets, folder_keys):
    validate(value, REPLY_BATCH)
    expected = {p['packetId']: p for p in packets}
    ids = [r['packetId'] for r in value['records']]
    if len(ids) != len(set(ids)) or set(ids) != set(expected):
        raise Blocked('reply_batch_coverage_or_duplicate_ID')
    for row in value['records']:
        packet = expected[row['packetId']]
        if len(row['options']) > 3 or not row['gist'].strip():
            raise Blocked('reply_options_or_gist_invalid')
        if row['folderKey'] and row['folderKey'] not in folder_keys:
            raise Blocked('invented_folder_key')
        visible_text(row['draft'])
        for option in row['options']:
            visible_text(option['text'])
        if row['needsReply'] and not row['draft'].strip() and not row['blockers'] and not packet.get('securityActionRequired'):
            raise Blocked('reply_needed_but_empty')
        if not set(row['sourcesReviewed']).issubset(set(packet['reviewableSources'])):
            raise Blocked('unread_source_claim')
        if not packet.get('missingSources') and not set(packet['requiredSources']).issubset(set(row['sourcesReviewed'])):
            raise Blocked('required_full_source_not_reviewed')
        if packet.get('missingSources') and (not row['blockers'] or row['draft']):
            raise Blocked('missing_source_requires_blocked_no_draft')
        if row['folderKey'] and row['folderKey'] not in {f['key'] for f in packet.get('folderCandidates', [])}:
            raise Blocked('folder_not_in_authoritative_retrieved_context')
        if len(row['questions'])==1:
            question=row['questions'][0]
            if question['anchorText']!=row['draft'] or row['options'] or question['idk']!=row['draft']:
                raise Blocked('single_question_must_replace_whole_reply')
            greeting=re.match(r'^Hi\s+[^\n,!]+[,!]',row['draft'],re.I)
            if greeting and not question['fill'].startswith(greeting.group(0)):
                raise Blocked('single_question_fill_missing_full_reply_greeting')
        for question in row['questions']:
            if not question['anchorText'] or not any(question['anchorText'] in body for body in [row['draft'], *[o['text'] for o in row['options']]]):
                raise Blocked('fill_anchor_not_in_visible_reply')
            visible_text(question['idk'])
            if '{a}' not in question['fill']:
                raise Blocked('fill_template_missing_answer_slot')
            if re.search(r'\b(?:replace|insert|enter|placeholder|type here)\b', question['fill'], re.I):
                raise Blocked('fill_template_contains_instructions_not_reply_text')
    return value
