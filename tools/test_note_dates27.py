from datetime import datetime,timezone
import gzip
import zlib
from pathlib import Path
import sqlite3
import sys
import unittest
import uuid
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).parent/'pc27'))
import notes27


class NoteDateTests(unittest.TestCase):
    def test_real_note_date_does_not_become_backup_date(self):
        root=Path('C:/OmniAgent/local/runner/_test/notes-reader28')/uuid.uuid4().hex
        root.mkdir(parents=True)
        ident='ab'+'1'*38
        (root/'ab').mkdir()
        with sqlite3.connect(root/'Manifest.db') as db:
            db.execute('CREATE TABLE Files(fileID TEXT, relativePath TEXT, domain TEXT)')
            db.execute('INSERT INTO Files VALUES(?,?,?)',(ident,'NoteStore.sqlite','AppDomainGroup-group.com.apple.notes'))
        epoch=datetime(2001,1,1,tzinfo=timezone.utc)
        created=datetime(2017,2,1,tzinfo=timezone.utc)
        modified=datetime(2018,1,2,tzinfo=timezone.utc)
        with sqlite3.connect(root/'ab'/ident) as db:
            db.execute('CREATE TABLE ZICCLOUDSYNCINGOBJECT(Z_PK INTEGER,ZTITLE1 TEXT,ZCREATIONDATE REAL,ZCREATIONDATE3 REAL,ZMODIFICATIONDATE REAL,ZMODIFICATIONDATE1 REAL)')
            db.execute('INSERT INTO ZICCLOUDSYNCINGOBJECT VALUES(?,?,?,?,?,?)',(1,'Fixture historical note',None,(created-epoch).total_seconds(),None,(modified-epoch).total_seconds()))
            db.execute('CREATE TABLE ZICNOTEDATA(ZNOTE INTEGER,ZDATA BLOB)')
            db.execute('INSERT INTO ZICNOTEDATA VALUES(?,?)',(1,b'fixture'))
        # run() enumerates backup subfolders, matching the real source layout.
        with patch.object(notes27,'decode',return_value='Fixture note body'):
            result=notes27.run(root.parent)
        row=result['notes'][0]
        self.assertEqual(row['createdAt'],created.isoformat())
        self.assertEqual(row['sourceDate'],modified.isoformat())
        self.assertEqual(row['sourceDateKind'],'note_modified')
        self.assertNotEqual(row['sourceDate'],row['backupAsOf'])
        self.assertEqual(row['text'],'Fixture note body')

    def test_missing_original_date_is_explicit(self):
        value=notes27.note_times({})
        self.assertIsNone(value['sourceDate'])
        self.assertEqual(value['sourceDateKind'],'original_note_date_unavailable')

    def test_zlib_gzip_and_plain_protobuf_preserve_full_unicode_text(self):
        def field(number, value):
            size=len(value);length=[]
            while size>127:length.append((size&127)|128);size>>=7
            return bytes([number*8+2]+length+[size])+value
        text='Historical note — full context '+('with details. '*30)
        protobuf=field(2,field(3,field(2,text.encode('utf-8'))))
        for payload in (protobuf,gzip.compress(protobuf),zlib.compress(protobuf)):
            self.assertEqual(notes27.decode(payload),text)

    def test_corrupt_zlib_is_not_guessed_as_plaintext(self):
        with self.assertRaises(zlib.error):notes27.decode(b'\x78\x9cINVALID')


if __name__=='__main__':unittest.main()
