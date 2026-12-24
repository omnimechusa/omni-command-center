'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),vm=require('node:vm'),crypto=require('node:crypto');
const load=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const app=fs.readFileSync('app3.js','utf8');
const ctx={CCUI:{headerFacts:f=>Object.values(f).filter(Boolean).join(' '),shortDate:x=>x,bubbles:rows=>rows.map(r=>r.text).join(' ')},V:{},X:{},W:{},esc:s=>String(s).replace(/</g,'&lt;')};
vm.createContext(ctx);
vm.runInContext(app.slice(app.indexOf('function formList('),app.indexOf('V.construction_field = async')),ctx);
function compare(inventory,feeds,rendered){
 const found=new Set();
 for(const [area,groups] of Object.entries(feeds)){
  const expectedIds=new Set();
  for(const group of groups){
   const key=area+'/'+group.number;
   assert(!found.has(key),'duplicate group');found.add(key);
   const source=inventory[key];
   assert(source&&source.id===group.id,'wrong project or visit');
   for(const type of ['forms','kpis']){
    const ids=group[type].map(f=>f.id).sort();
    assert.equal(new Set(ids).size,ids.length);
    assert.deepEqual(ids,source[type],'BuildOps count or identifier mismatch');
    ids.forEach(id=>expectedIds.add(id));
   }
   if(!group.forms.length&&!group.kpis.length)continue;
   const html=ctx.formList(group,area==='field');
   assert.equal((html.match(/data-form-id=/g)||[]).length,group.forms.length+group.kpis.length);
   assert(html.includes(area==='field'?'/fieldreport?tab=forms':'?tab=forms-attachments'));
   for(const item of [...group.forms,...group.kpis]){
    assert(item.name&&item.type);
    if(group.forms.includes(item))assert(['Submitted','Draft'].includes(item.status)&&item.date&&item.updatedBy);
    if(item.pdf)assert(html.includes(item.pdf));
   }
  }
  if(rendered)for(const width of [1440,390]){
   const view=rendered[area+width];
   assert(!view.missing&&view.overflow===0);
   const seen=[];
   for(const [num,items] of view.groups){
    const source=inventory[area+'/'+num];
    assert.deepEqual([...items].sort(),source.forms.concat(source.kpis).sort(),'visible group differs from BuildOps');
    seen.push(...items);
   }
   assert.deepEqual(seen.sort(),[...expectedIds].sort(),'missing or repeated form in report view');
   assert.equal(view.pdf,groups.flatMap(g=>g.forms.concat(g.kpis)).filter(f=>f.pdf).length);
  }
 }
 assert.equal(found.size,Object.keys(inventory).length,'omitted zero-count project or visit');
}
const form={name:'<Unsafe>',type:'Sheet',status:'Draft',updatedBy:'Example',date:'2000-01-01',id:'A'};
const row={number:'1',id:'p',forms:[form],kpis:[]};
const source={'field/1':{id:'p',forms:['A'],kpis:[]}};
compare(source,{field:[row]});
for(const rows of [[],[{...row,forms:[]}],[{...row,forms:[form,form]}],[{...row,id:'other'}]])assert.throws(()=>compare(source,{field:rows}));
assert(!ctx.formList({...row,forms:[{...form,pdf:'https://invalid.example/x'}]},true).includes('invalid.example'));
assert(!ctx.formList(row,true).includes('<Unsafe>'));
const dir=process.env.CC_FORMS_PROOF||'C:/OmniAgent/private/buildops-forms40';
if(fs.existsSync(dir)||process.env.CC_FORMS_PROOF){
 const base=process.env.CC_FORMS_BOARDS||path.join(os.homedir(),'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs/boards');
 const inventory=load(path.join(dir,'source-counts.json'));
 const feeds=Object.fromEntries(['field','service'].map(area=>[area,load(path.join(base,area,'forms40.json')).groups]));
 compare(inventory,feeds,load(path.join(dir,'rendered.json')));
 for(const record of Object.values(feeds).flat().flatMap(g=>g.forms.concat(g.kpis))){
  if(!record.pdf)continue;
  const file=path.basename(record.pdf),bytes=fs.readFileSync(path.join(base,'reports/files',file));
  assert(bytes.subarray(0,5).toString()==='%PDF-');
  assert.equal('bo-'+crypto.createHash('sha256').update(bytes).digest('hex')+'.pdf',file);
 }
 console.log('BuildOps count, ID, rendered group and private PDF parity verified');
}else console.log('Synthetic parity checks only. Live BuildOps comparison requires the private evidence directory.');
