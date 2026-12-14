"""Read the existing tcm Power Automate snapshot; publish only the board mirror.

Called inside the existing nightly PC To Do job. Never calls Graph, changes tasks,
or changes schedules. Preserve last good mirror when the source is invalid.
"""
from pathlib import Path
import json
import os
import tempfile
from datetime import datetime, timezone


def publish(outputs):
    outputs = Path(outputs)
    source = outputs / 'assistant/todo-snapshot.json'
    value = json.loads(source.read_text(encoding='utf-8-sig'))
    if not value.get('asOf') or not isinstance(value.get('lists'), list):
        raise ValueError('Invalid To Do snapshot; last good mirror preserved')
    names = {row.get('list', {}).get('displayName') for row in value['lists']}
    if not {'Tom Current To Do', 'Waiting on others'}.issubset(names):
        raise ValueError('Tom and Waiting lists required; last good mirror preserved')
    mirror = {**value, 'boardOf': 'tcm@omnimechusa.com',
              'publishedAt': datetime.now(timezone.utc).isoformat(),
              'writer': 'OmniAgent nightly To Do rollover / todo_mirror22.py',
              'sourceWriter': 'Power Automate: Assistant - To Do snapshot (30 min)',
              'cadenceHours': 24}
    target = outputs / 'boards/cc/todo-mirror.json'
    target.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(mode='w', encoding='utf-8', dir=target.parent,
                                     prefix='todo-mirror22-', suffix='.tmp', delete=False) as stream:
        json.dump(mirror, stream, ensure_ascii=False)
        temporary = Path(stream.name)
    os.replace(temporary, target)
    return {'asOf': value['asOf'], 'lists': len(value['lists']), 'published': True}


if __name__ == '__main__':
    import sys
    print(json.dumps(publish(Path(sys.argv[1]))))
