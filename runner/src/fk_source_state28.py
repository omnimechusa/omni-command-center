"""Fallback modes are informational only with explicit completed read proof."""
from datetime import datetime
def _capture_time(start,end=None):
    try:
        first=datetime.fromisoformat(start.replace('Z','+00:00'))
        if first.tzinfo is None:return False
        if end is None:return True
        last=datetime.fromisoformat(end.replace('Z','+00:00'))
        return last.tzinfo is not None and last>=first
    except (AttributeError,ValueError,TypeError):return False
def partition_source_modes(flags,*,cloud=None,mail=None):
    blocking=[];modes=[];mail=mail or {};capture=mail.get('capture',{})
    for flag in flags:
        if flag=='change_scan_stale_full_mtime_fallback' and cloud and cloud.get('complete') is True and cloud.get('writer')=='FK_actual_selected_site_active_field_metadata_v1' and _capture_time(cloud.get('checkedAt')):
            modes.append({'mode':flag,'proof':'complete_authoritative_field_metadata','capturedAt':cloud.get('checkedAt')})
        elif flag=='mail_prefilter_stale_full_screen_required' and capture.get('allMetadataPagesRead') is True and capture.get('allAmbiguousPreviewsReviewed') is True and capture.get('allRequiredBodiesRead') is True and _capture_time(capture.get('captureStartedAt'),capture.get('captureCompletedAt')):
            modes.append({'mode':flag,'proof':'complete_direct_GET_screen_and_bodies','captureStartedAt':capture.get('captureStartedAt'),'captureCompletedAt':capture.get('captureCompletedAt')})
        else:blocking.append(flag)
    return blocking,modes
