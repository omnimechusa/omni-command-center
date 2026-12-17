import importlib.util
from pathlib import Path
import unittest
spec=importlib.util.spec_from_file_location('ideas_route28',Path(__file__).parent/'pc28/install_ideas_data_route28.py')
route=importlib.util.module_from_spec(spec);spec.loader.exec_module(route)


class IdeasRouteTests(unittest.TestCase):
    def original(self):
        return ('PROCEDURES: exact judgment.\n'+
            'DAYPLAN FAIL-OPEN (until the PC fire/journal handshake is proven): existing rule\n'+
            '4. R28 PC OCCURRENCE CLAIM V1: untouched\nJOB LIST\n10. ideas27.txt\n').encode()

    def test_only_transport_insertion_changes(self):
        old=self.original();new,changed=route.plan(old)
        self.assertTrue(changed)
        self.assertEqual(new.replace(route.ADDENDUM.encode(),b'',1),old)
        self.assertEqual(new.split(b'JOB LIST')[1],old.split(b'JOB LIST')[1])

    def test_idempotent_and_bom_crlf_preserved(self):
        old=b'\xef\xbb\xbf'+self.original().replace(b'\n',b'\r\n')
        new,changed=route.plan(old);again,changed2=route.plan(new)
        self.assertTrue(changed);self.assertFalse(changed2);self.assertEqual(new,again)
        self.assertTrue(new.startswith(b'\xef\xbb\xbf'))
        self.assertNotIn(b'\n',new.replace(b'\r\n',b''))

    def test_missing_or_ambiguous_anchor_is_refused(self):
        for old in (b'Changed central source',self.original()*2):
            with self.assertRaises(ValueError):route.plan(old)


if __name__=='__main__':unittest.main()
