import io
import unittest
import zipfile
import xml.etree.ElementTree as ET
from workbook_draft import draft_workbook, WorkbookBlocked, MAIN, NS

def workbook():
    parts={
      'xl/workbook.xml':f'<workbook xmlns="{MAIN}" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Accounts" sheetId="1" r:id="rId1"/></sheets></workbook>',
      'xl/_rels/workbook.xml.rels':'<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/></Relationships>',
      'xl/worksheets/sheet1.xml':f'''<worksheet xmlns="{MAIN}" xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006" xmlns:x14ac="http://schemas.microsoft.com/office/spreadsheetml/2009/9/ac" mc:Ignorable="x14ac"><sheetData><row r="5"><c r="A5" t="inlineStr"><is><t>old</t></is></c><c r="C5" s="3"><f>SUM(1,2)</f><v>3</v></c><c r="N5" t="inlineStr"><is><t>old folder</t></is></c></row></sheetData><dataValidations count="1"><dataValidation sqref="B5:B44"><formula1>"Yes,No"</formula1></dataValidation></dataValidations></worksheet>''',
      'xl/tables/table1.xml':f'<table xmlns="{MAIN}" name="tblRequests"/>',
      'xl/tables/table2.xml':f'<table xmlns="{MAIN}" name="tblLedger"/>',
      'xl/tables/table3.xml':f'<table xmlns="{MAIN}" name="tblChanges"/>',
      'xl/worksheets/sheet99.xml':'untouched Schedule sentinel',
    }
    out=io.BytesIO()
    with zipfile.ZipFile(out,'w') as z:
        for name,value in parts.items():z.writestr(name,value)
    return out.getvalue()

def plan():return {'changed':True,'workbook':{'accounts':[{'row':5,'A':'Example, Ada','B':'Yes','N':'123 ADA EXAMPLE'}],'appendSeparated':[]}}

class WorkbookTests(unittest.TestCase):
    def test_no_change_exact_original(self):
        original=workbook();out,proof=draft_workbook(original,{'changed':False})
        self.assertEqual(out,original);self.assertTrue(proof['exactOriginalBytes'])

    def test_literal_update_preserves_formula_tables_namespaces_schedule(self):
        original=workbook();out,proof=draft_workbook(original,plan())
        with zipfile.ZipFile(io.BytesIO(original)) as old,zipfile.ZipFile(io.BytesIO(out)) as new:
            for name in old.namelist():
                if name!='xl/worksheets/sheet1.xml':self.assertEqual(old.read(name),new.read(name))
            xml=new.read('xl/worksheets/sheet1.xml');root=ET.fromstring(xml)
            self.assertIn(b'xmlns:x14ac=',xml);self.assertIn(b'mc:Ignorable="x14ac"',xml)
            cells=root.find('m:sheetData/m:row',NS)
            self.assertEqual([c.attrib['r'] for c in cells],['A5','B5','C5','N5'])
            self.assertEqual(root.find(".//m:c[@r='C5']/m:f",NS).text,'SUM(1,2)')
            self.assertEqual(root.find(".//m:c[@r='B5']/m:is/m:t",NS).text,'Yes')
        self.assertFalse(proof['livePublicationAllowed']);self.assertFalse(proof['zeroRecalcErrorsVerified'])

    def test_bad_binding_missing_separated_and_formula_targets_block(self):
        p=plan();p['workbook']['accounts'][0]['row']=6
        with self.assertRaisesRegex(WorkbookBlocked,'packed'):draft_workbook(workbook(),p)
        p=plan();p['workbook']['appendSeparated']=[{'Employee':'Example'}]
        with self.assertRaisesRegex(WorkbookBlocked,'Separated_sheet_missing'):draft_workbook(workbook(),p)
        p=plan();p['workbook']['accounts'][0]['B']='Active'
        with self.assertRaisesRegex(WorkbookBlocked,'literal_invalid'):draft_workbook(workbook(),p)
        original=workbook();patched=io.BytesIO()
        with zipfile.ZipFile(io.BytesIO(original)) as z,zipfile.ZipFile(patched,'w') as new:
            for name in z.namelist():
                raw=z.read(name)
                if name=='xl/worksheets/sheet1.xml':raw=raw.replace(b'<c r="A5" t="inlineStr"><is><t>old</t></is></c>',b'<c r="A5"><f>1+1</f><v>2</v></c>')
                new.writestr(name,raw)
        with self.assertRaisesRegex(WorkbookBlocked,'contains_formula'):draft_workbook(patched.getvalue(),plan())

    def test_private_writer_rejects_live_paths(self):
        from workbook_draft import write_private
        with self.assertRaises(WorkbookBlocked):write_private('../live.json',b'{}')
        with self.assertRaises(WorkbookBlocked):write_private('C:/OmniAgent/live.json',b'{}')

if __name__=='__main__':unittest.main()
