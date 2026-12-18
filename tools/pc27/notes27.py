"""Read Apple Notes in the existing iPhone backup, never modify/decrypt it.

Text schema: Document(2) > Note(3) > note_text(2), per the open
apple_cloud_notes_parser/proto/notestore.proto. Attachments stay source-linked.
"""
from pathlib import Path
from datetime import datetime,timezone,timedelta
import sqlite3,gzip,json,zlib

def varint(data,offset):
    value=0
    for shift in range(0,70,7):
        byte=data[offset];offset+=1;value|=(byte&127)<<shift
        if byte<128:return value,offset
    raise ValueError('Invalid protobuf varint')

def field(data,wanted):
    offset=0
    while offset<len(data):
        tag,offset=varint(data,offset);wire=tag&7;number=tag>>3
        if wire==0:_,offset=varint(data,offset)
        elif wire in (1,5):offset+=8 if wire==1 else 4
        elif wire==2:
            length,offset=varint(data,offset);end=offset+length
            if end>len(data):raise ValueError('Truncated protobuf')
            value=data[offset:end];offset=end
            if number==wanted:return value
        else:raise ValueError('Unsupported protobuf wire type')
    raise ValueError('Note text field missing')

def decode(blob):
    blob=bytes(blob)
    if blob[:2]==b'\x1f\x8b':data=gzip.decompress(blob)
    elif len(blob)>1 and blob[0]&15==8 and (blob[0]*256+blob[1])%31==0:
        data=zlib.decompress(blob)
    else:data=blob
    return field(field(field(data,2),3),2).decode('utf-8')

def connect(path):return sqlite3.connect(Path(path).resolve().as_uri()+'?mode=ro&immutable=1',uri=True)

def sms(backup_root):
    files=sorted(Path(backup_root).glob('*/3d/3d0d7e5fb2ce288813306e4d4636395e047a3d28'),key=lambda p:p.stat().st_mtime,reverse=True)
    result={'source':'Existing iPhone SMS backup','complete':False,'messages':[]}
    if not files:result['reason']='No SMS database in the existing iPhone backup';return result
    source=files[0];result['backupAsOf']=datetime.fromtimestamp(source.stat().st_mtime,timezone.utc).isoformat()
    try:
        import sys
        sys.path.insert(0,'C:/OmniAgent/texts')
        from texts_extract import body_text
        with connect(source) as db:
            for ident,me,date,text,blob,sender in db.execute('SELECT m.ROWID,m.is_from_me,m.date,m.text,m.attributedBody,h.id FROM message m LEFT JOIN handle h ON h.ROWID=m.handle_id ORDER BY m.ROWID'):
                value=text or body_text(blob)
                if not value:continue
                seconds=date/1e9 if date and date>1e12 else date or 0
                stamp=(datetime(2001,1,1,tzinfo=timezone.utc)+timedelta(seconds=seconds)).isoformat()
                result['messages'].append({'id':str(ident),'isFromMe':bool(me),'from':sender,'text':value,'time':stamp,'backupAsOf':result['backupAsOf'],'sourceLink':'assistant/texts-all27.json#'+str(ident)})
        result['complete']=True
    except (sqlite3.Error,OSError,ImportError):result['reason']='SMS backup schema/reader unavailable; last-good sources retained'
    return result

def note_times(metadata):
    """Apple absolute timestamps are note dates; file mtime is only backup age."""
    def first(names):
        for name in names:
            value=metadata.get(name)
            if value is None:continue
            try:
                dt=datetime(2001,1,1,tzinfo=timezone.utc)+timedelta(seconds=float(value))
                if 1900<=dt.year and dt<=datetime.now(timezone.utc)+timedelta(days=1):return dt.isoformat()
            except (ValueError,TypeError,OverflowError):pass
        return None
    created=first(['ZCREATIONDATE3','ZCREATIONDATE2','ZCREATIONDATE1','ZCREATIONDATE'])
    modified=first(['ZMODIFICATIONDATE1','ZMODIFICATIONDATE','ZMODIFIEDDATE'])
    return {'createdAt':created,'updatedAt':modified,'sourceDate':modified or created,
            'sourceDateKind':'note_modified' if modified else 'note_created' if created else 'original_note_date_unavailable'}

def run(backup_root):
    manifests=sorted(Path(backup_root).glob('*/Manifest.db'),key=lambda p:p.stat().st_mtime,reverse=True)
    result={'asOf':datetime.now(timezone.utc).isoformat(),'source':'Existing iPhone backup / Notes','complete':False,'notes':[],'errors':[]}
    if not manifests:result['errors'].append('No readable Manifest.db in the existing iPhone backup');return result
    backup=manifests[0].parent
    with connect(manifests[0]) as db:
        files=db.execute("SELECT fileID,relativePath FROM Files WHERE domain LIKE '%com.apple.notes%' AND relativePath LIKE '%NoteStore.sqlite'").fetchall()
    for file_id,relative in files:
        source=backup/file_id[:2]/file_id
        try:
            with connect(source) as db:
                columns={r[1] for r in db.execute('PRAGMA table_info(ZICCLOUDSYNCINGOBJECT)')}
                title=next((c for c in ['ZTITLE1','ZTITLE','ZSNIPPET'] if c in columns),None)
                date_fields=[c for c in ['ZCREATIONDATE3','ZCREATIONDATE2','ZCREATIONDATE1','ZCREATIONDATE','ZMODIFICATIONDATE1','ZMODIFICATIONDATE','ZMODIFIEDDATE'] if c in columns]
                rows=db.execute('SELECT ZNOTE,ZDATA FROM ZICNOTEDATA WHERE ZDATA IS NOT NULL').fetchall()
                for note_id,blob in rows:
                    try:
                        text=decode(blob);name=db.execute('SELECT '+title+' FROM ZICCLOUDSYNCINGOBJECT WHERE Z_PK=?',(note_id,)).fetchone() if title else None
                        date_row=db.execute('SELECT '+','.join(date_fields)+' FROM ZICCLOUDSYNCINGOBJECT WHERE Z_PK=?',(note_id,)).fetchone() if date_fields else None
                        times=note_times(dict(zip(date_fields,date_row))) if date_row else note_times({})
                        result['notes'].append({'id':str(note_id),'title':name[0] if name else text.splitlines()[0],'text':text,'source':'Apple Notes',**times,'sourceLink':'assistant/notes-new27.json#'+str(note_id),'backupAsOf':datetime.fromtimestamp(source.stat().st_mtime,timezone.utc).isoformat()})
                    except (ValueError,IndexError,UnicodeError,gzip.BadGzipFile,zlib.error):result['errors'].append('Note '+str(note_id)+': unsupported or corrupt note encoding; not guessed')
        except (sqlite3.Error,OSError):result['errors'].append('NoteStore source not readable: '+relative)
    result['complete']=bool(files) and not result['errors']
    if not files:result['errors'].append('This backup contains no Notes database')
    return result

if __name__=="__main__":
    result=run(Path.home()/"Apple/MobileSync/Backup")
    print(json.dumps({"notes":len(result["notes"]),"complete":result["complete"],"errors":result["errors"]}))
