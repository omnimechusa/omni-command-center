"""Explicit one-time backfill budget, bounded from actual collected volume."""
import math
def backfill_budget(units,collection_seconds,ceiling=21600):
    if not 1800<=ceiling<=28800:raise ValueError('backfill_ceiling_out_of_range')
    chunks=sum(math.ceil(len(source['text'])/64000) for unit in units for source in unit['sources'])
    planned=max(1800,math.ceil(collection_seconds)+90*len(units)+45*chunks)
    return {'policy':'initial_backfill_actual_units_and_complete_source_chunks_v1','actualUnits':len(units),'completeSourceChunks':chunks,
      'collectionSeconds':math.ceil(collection_seconds),'plannedSeconds':planned,'ceilingSeconds':ceiling,'allowedSeconds':min(planned,ceiling),
      'ceilingReached':planned>ceiling,'doesNotWaiveUnitAcceptance':True}
