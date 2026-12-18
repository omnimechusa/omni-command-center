"""Use the installed normal catalog. Absent cost metadata is UNKNOWN, not free."""
import json
from pathlib import Path


def candidates(cache=None):
    cache = Path(cache or Path.home() / '.codex/models_cache.json')
    data = json.loads(cache.read_text(encoding='utf-8'))
    rows = data.get('models', [])
    numeric_keys = ('credit_multiplier', 'usage_multiplier', 'cost_multiplier', 'input_cost', 'price')
    choices = []
    for row in rows:
        if row.get('visibility') not in ('list', None) or 'auto-review' in row.get('slug', ''):
            continue
        costs = {k: row[k] for k in numeric_keys if isinstance(row.get(k), (int, float))}
        if costs or 'luna' in row.get('slug', '').lower() or 'mini' in row.get('slug', '').lower():
            choices.append({'model': row['slug'], 'description': row.get('description', ''),
                            'costMetadata': costs, 'costKnown': bool(costs)})
    # Known numeric catalog costs come first. Unknown costs remain explicitly
    # incomparable; simpler/legacy names only define a documented trial order.
    choices.sort(key=lambda r: (not r['costKnown'], min(r['costMetadata'].values()) if r['costKnown'] else 0, r['model']))
    return {'catalog': str(cache), 'costRankingProven': bool(choices) and all(c['costKnown'] for c in choices),
            'cheapestPassingModel': None, 'trialOrder': choices}
