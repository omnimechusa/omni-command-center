"""Tool_Account_Master private draft only. No Excel/Graph/BO/QBO writes.

Formula cells and ALL original table XML bytes stay untouched. A generated XLSX
is not publication proof: the runbook still requires external recalc with zero
errors, complete ToolAccounts source and the missing Separated sheet binding.
"""
import io
import json
from pathlib import Path
import posixpath
import re
import zipfile
import xml.etree.ElementTree as ET

MAIN='http://schemas.openxmlformats.org/spreadsheetml/2006/main'
REL='http://schemas.openxmlformats.org/officeDocument/2006/relationships'
NS={'m':MAIN}
class WorkbookBlocked(ValueError):pass

def part_map(parts):
    workbook=ET.fromstring(parts['xl/workbook.xml'])
    rels={r.attrib['Id']:r.attrib['Target'] for r in ET.fromstring(parts['xl/_rels/workbook.xml.rels'])}
    return {s.attrib['name']:posixpath.normpath('xl/'+rels[s.attrib['{'+REL+'}id']])
            if not rels[s.attrib['{'+REL+'}id']].startswith('/') else rels[s.attrib['{'+REL+'}id']].lstrip('/')
            for s in workbook.find('m:sheets',NS)}

def serialize_sheet(original,root):
    """Keep namespace declarations, including prefixes referenced by mc:Ignorable."""
    namespaces={}
    for _,(prefix,uri) in ET.iterparse(io.BytesIO(original),events=['start-ns']):
        if prefix in namespaces and namespaces[prefix]!=uri:
            raise WorkbookBlocked('namespace_prefix_rebinding_requires_review')
        namespaces[prefix]=uri
    for prefix,uri in namespaces.items():
        try:ET.register_namespace(prefix,uri)
        except ValueError:raise WorkbookBlocked('namespace_prefix_requires_review')
    serialized=ET.tostring(root,encoding='unicode')
    head=serialized.split('>',1)[0]
    for prefix,uri in namespaces.items():
        name='xmlns:'+prefix if prefix else 'xmlns'
        if not re.search(r'\s'+re.escape(name)+r'=',head):root.set(name,uri)
    result=ET.tostring(root,encoding='utf-8',xml_declaration=True)
    ET.fromstring(result)
    return result

def literal_cell(root,reference,value):
    data=root.find('m:sheetData',NS);number=int(''.join(c for c in reference if c.isdigit()))
    row=next((r for r in data if int(r.attrib['r'])==number),None)
    if row is None:row=ET.SubElement(data,'{'+MAIN+'}row',{'r':str(number)})
    cell=next((c for c in row if c.attrib.get('r')==reference),None)
    if cell is None:cell=ET.SubElement(row,'{'+MAIN+'}c',{'r':reference})
    if cell.find('m:f',NS) is not None:raise WorkbookBlocked('target_literal_cell_contains_formula')
    for child in list(cell):cell.remove(child)
    cell.attrib['t']='inlineStr';inline=ET.SubElement(cell,'{'+MAIN+'}is');text=ET.SubElement(inline,'{'+MAIN+'}t');text.text=str(value)
    if str(value).strip()!=str(value):text.attrib['{http://www.w3.org/XML/1998/namespace}space']='preserve'
    def column_index(c):
        value=0
        for letter in re.match('[A-Z]+',c.attrib['r'])[0]:value=value*26+ord(letter)-64
        return value
    cells=[c for c in row if c.tag=='{'+MAIN+'}c']
    for c in cells:row.remove(c)
    for position,c in enumerate(sorted(cells,key=column_index)):row.insert(position,c)
    rows=[r for r in data if r.tag=='{'+MAIN+'}row']
    for r in rows:data.remove(r)
    for position,r in enumerate(sorted(rows,key=lambda r:int(r.attrib['r']))):data.insert(position,r)

def draft_workbook(original,plan,*,separated_columns=None):
    if not plan['changed']:return original,{'changed':False,'exactOriginalBytes':True}
    with zipfile.ZipFile(io.BytesIO(original)) as archive:
        infos=archive.infolist();parts={i.filename:archive.read(i.filename) for i in infos}
    sheets=part_map(parts)
    if 'Accounts' not in sheets:raise WorkbookBlocked('Accounts_sheet_missing')
    account_part=sheets['Accounts'];accounts=ET.fromstring(parts[account_part])
    validations=accounts.find('m:dataValidations',NS)
    if validations is None or not any(v.get('sqref')=='B5:B44' and v.findtext('m:formula1',None,NS)=='"Yes,No"' for v in validations):
        raise WorkbookBlocked('Accounts_Active_YesNo_validation_not_verified')
    prior_formulas={c.attrib['r']:c.findtext('m:f',None,NS) for c in accounts.findall('.//m:c',NS) if c.find('m:f',NS) is not None}
    rows=plan['workbook']['accounts']
    if len(rows)>40 or [r['row'] for r in rows]!=list(range(5,5+len(rows))):raise WorkbookBlocked('Accounts_rows_must_be_packed_5_44')
    if any(r['B'] not in {'Yes','No'} for r in rows):raise WorkbookBlocked('Accounts_active_literal_invalid')
    for row in rows:
        for column in ['A','B','N']:literal_cell(accounts,column+str(row['row']),row[column])
    for number in range(5+len(rows),45):
        for column in ['A','B','N']:literal_cell(accounts,column+str(number),'')
    after_formulas={c.attrib['r']:c.findtext('m:f',None,NS) for c in accounts.findall('.//m:c',NS) if c.find('m:f',NS) is not None}
    if after_formulas!=prior_formulas:raise WorkbookBlocked('formula_preservation_failed')
    parts[account_part]=serialize_sheet(parts[account_part],accounts)
    separated=plan['workbook']['appendSeparated']
    if separated:
        if 'Separated' not in sheets:raise WorkbookBlocked('Separated_sheet_missing_requires_source_binding')
        if not separated_columns or set(separated_columns)!=set(separated[0]):raise WorkbookBlocked('Separated_column_binding_missing')
        target=ET.fromstring(parts[sheets['Separated']]);data=target.find('m:sheetData',NS)
        next_row=max((int(r.attrib['r']) for r in data),default=0)+1
        for record in separated:
            for key,column in separated_columns.items():
                if not column.isalpha() or not column.isupper():raise WorkbookBlocked('invalid_Separated_column')
                literal_cell(target,column+str(next_row),record[key])
            next_row+=1
        parts[sheets['Separated']]=serialize_sheet(parts[sheets['Separated']],target)
    tables={name:value for name,value in parts.items() if name.startswith('xl/tables/') and name.endswith('.xml')}
    named={ET.fromstring(data).attrib.get('name') for data in tables.values()}
    if not {'tblRequests','tblLedger','tblChanges'}<=named:raise WorkbookBlocked('original_required_table_names_missing')
    out=io.BytesIO()
    with zipfile.ZipFile(out,'w') as archive:
        for info in infos:archive.writestr(info,parts[info.filename])
    with zipfile.ZipFile(io.BytesIO(out.getvalue())) as check:
        if any(check.read(name)!=value for name,value in tables.items()):raise WorkbookBlocked('table_XML_preservation_failed')
    return out.getvalue(),{'changed':True,'originalTableXMLPreserved':True,'formulaCellsPreserved':True,
                          'requiresExternalRecalculation':True,'zeroRecalcErrorsVerified':False,
                          'livePublicationAllowed':False}

def write_private(relative,data):
    root=(Path(__file__).parent/'private').resolve();target=(root/relative).resolve()
    if not target.is_relative_to(root) or target==root or target.suffix not in {'.json','.html','.xlsx','.txt'}:
        raise WorkbookBlocked('private_artifact_path_invalid')
    target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes(data)
    return target
