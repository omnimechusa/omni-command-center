"""Prepare exact consumer patch and writer code review copies; no live install."""
import ast,difflib,hashlib,json,pathlib

MANAGED=pathlib.Path.home()/'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs/assistant/tools/assistant_tools.py'
FUNCTION='''def cmd_texts(parts_dir, since, out):
    # Keep legacy CLI arguments; resolver maps only the old working root to local C:.
    import importlib.util
    helper = r"C:/OmniAgent/common/split_texts_local28.py"
    spec = importlib.util.spec_from_file_location("split_texts_local28", helper)
    local = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(local)
    with local.joined_database(parts_dir) as (db, man):
        con = sqlite3.connect(db.resolve().as_uri() + "?mode=ro&immutable=1", uri=True)
        try:
            rows = con.execute("""
                SELECT m.ROWID, datetime(m.date/1000000000 + 978307200,'unixepoch','localtime'), m.is_from_me,
                       h.id, c.display_name, c.chat_identifier, m.text, m.attributedBody
                FROM message m
                LEFT JOIN handle h ON h.ROWID = m.handle_id
                LEFT JOIN chat_message_join cmj ON cmj.message_id = m.ROWID
                LEFT JOIN chat c ON c.ROWID = cmj.chat_id
                WHERE m.ROWID > ? ORDER BY m.ROWID""", (int(since),)).fetchall()
            res = [{"rowid": r[0], "time": r[1], "from_me": r[2], "who": r[3],
                    "chat": r[4] or r[5], "text": r[6] or _typedstream_text(r[7])} for r in rows]
            with open(out, "w") as output:
                json.dump({"backupTime": man.get("backupTime"), "last_rowid": res[-1]["rowid"] if res else int(since),
                           "messages": res}, output, indent=1)
            print(json.dumps({"messages": len(res), "last_rowid": res[-1]["rowid"] if res else int(since)}))
        finally:
            con.close()
'''

def prepare():
 root=pathlib.Path(__file__).resolve().parent;before=MANAGED.read_bytes();text=before.decode('utf-8-sig');tree=ast.parse(text);func=next(x for x in tree.body if isinstance(x,ast.FunctionDef) and x.name=='cmd_texts');lines=text.splitlines(keepends=True)
 after=''.join(lines[:func.lineno-1])+FUNCTION+'\n'+''.join(lines[func.end_lineno:]);after=after.replace('deletes the joined db.','retains a reusable joined raw DB under C:/OmniAgent/local/iphone/texts-joined.')
 target=root/'assistant_tools.py';target.write_text(after,encoding='utf-8');ast.parse(after)
 patch=''.join(difflib.unified_diff(text.splitlines(keepends=True),after.splitlines(keepends=True),fromfile=str(MANAGED),tofile=str(target)))
 (root/'legacy-phone-consumer.patch').write_text(patch,encoding='utf-8')
 plan={'managedConsumer':str(MANAGED),'beforeSHA256':hashlib.sha256(before).hexdigest(),'preparedConsumer':str(target),'afterSHA256':hashlib.sha256(target.read_bytes()).hexdigest(),'onlyChangedFunction':'cmd_texts','docstringUpdated':True,'taskOrDataMutations':False}
 (root/'legacy-phone-plan.json').write_text(json.dumps(plan,indent=2)+'\n',encoding='utf-8');print(json.dumps(plan))

if __name__=='__main__':prepare()
