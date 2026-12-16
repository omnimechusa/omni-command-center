"""Keep the date, actor and local business day together during an existing PO merge."""
from datetime import datetime,timezone

FIELDS=('etaAskedAt','etaAskedBy','etaAskedDay')

def when(value):
    try:
        at=datetime.fromisoformat(str(value).replace('Z','+00:00'))
        return at.replace(tzinfo=timezone.utc) if at.tzinfo is None else at
    except (TypeError,ValueError):return None

def preserve_asked(winner,loser,previous):
    left,right=when(previous.get('etaAskedAt')),when(loser.get('etaAskedAt'))
    if not left and not right:return
    chosen=loser if right and (not left or right>left) else previous
    for field in FIELDS:winner[field]=chosen.get(field) or ''
