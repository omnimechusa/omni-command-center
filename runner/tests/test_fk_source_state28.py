import sys,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'src'))
from fk_source_state28 import partition_source_modes
class SourceModeTests(unittest.TestCase):
    def test_proved_complete_fallback_is_a_mode_not_an_unread_source_failure(self):
        cloud={'writer':'FK_actual_selected_site_active_field_metadata_v1','complete':True,'checkedAt':'2026-12-17T09:40:00Z'}
        mail={'capture':{'allMetadataPagesRead':True,'allAmbiguousPreviewsReviewed':True,'allRequiredBodiesRead':True,
             'captureStartedAt':'2026-12-17T09:41:00Z','captureCompletedAt':'2026-12-17T09:44:00Z'}}
        original=['change_scan_stale_full_mtime_fallback','mail_prefilter_stale_full_screen_required','FK_not_all_delta_sources_processed']
        blocking,modes=partition_source_modes(original,cloud=cloud,mail=mail)
        self.assertEqual(blocking,['FK_not_all_delta_sources_processed']);self.assertEqual(len(modes),2)
        self.assertEqual(modes[1]['captureCompletedAt'],'2026-12-17T09:44:00Z')
        self.assertEqual(original[0],'change_scan_stale_full_mtime_fallback')
    def test_missing_or_partial_actual_read_proof_does_not_clear_stale_flag(self):
        flags=['mail_prefilter_stale_full_screen_required','change_scan_stale_full_mtime_fallback']
        blocking,modes=partition_source_modes(flags,cloud={'complete':False},mail={'capture':{'allMetadataPagesRead':True,'allRequiredBodiesRead':False}})
        self.assertEqual(blocking,flags);self.assertEqual(modes,[])
    def test_proof_without_real_capture_times_does_not_clear_flag(self):
        flags=['mail_prefilter_stale_full_screen_required'];capture={'allMetadataPagesRead':True,'allAmbiguousPreviewsReviewed':True,'allRequiredBodiesRead':True}
        self.assertEqual(partition_source_modes(flags,mail={'capture':capture})[0],flags)
if __name__=='__main__':unittest.main()
