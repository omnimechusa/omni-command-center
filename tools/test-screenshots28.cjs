// Private route pixel comparison. Missing/corrupt images cannot silently pass.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{PNG}=require('pngjs');
function imagePath(root,name){assert(typeof name==='string'&&/^[a-zA-Z0-9_.-]+\.png$/.test(name)&&!name.includes('..'),'Safe explicit screenshot filename required');const file=path.join(root,name);assert(fs.existsSync(file)&&!fs.lstatSync(file).isSymbolicLink(),'Screenshot missing or symlinked');return file;}
function indexed(doc){assert(Array.isArray(doc.results)&&doc.results.length,'Nonempty route results required');const map=new Map();for(const r of doc.results){const k=[r.person,r.width,r.route].join('|');assert(!map.has(k),'Duplicate screenshot route');map.set(k,r);}return map;}
async function compare(base,head,output){
 base=path.resolve(base);head=path.resolve(head);output=path.resolve(output);for(const input of [base,head])assert(output!==input&&!output.startsWith(input+path.sep),'Diff output must not alter inputs');
 const pixelmatch=(await import(require('node:url').pathToFileURL(require.resolve('pixelmatch')).href)).default;
 const prior=indexed(JSON.parse(fs.readFileSync(path.join(base,'browser28-private.json')))),current=indexed(JSON.parse(fs.readFileSync(path.join(head,'browser28-private.json')))),rows=[];
 fs.mkdirSync(output,{recursive:true});
 for(const [key,r] of current){const y=imagePath(head,r.image);const old=prior.get(key);if(!old){rows.push({key,status:'ADDED',regression:false,visualReviewRequired:true});continue;}
  const x=imagePath(base,old.image),p=PNG.sync.read(fs.readFileSync(x)),q=PNG.sync.read(fs.readFileSync(y));let visual;
  if(p.width!==q.width||p.height!==q.height)visual={dimensionChange:true,before:[p.width,p.height],after:[q.width,q.height]};
  else{const out=new PNG({width:p.width,height:p.height});const changed=pixelmatch(p.data,q.data,out.data,p.width,p.height,{threshold:0.15,diffMask:true});let left=p.width,top=p.height,right=-1,bottom=-1;for(let i=0;i<p.width*p.height;i++)if(out.data[i*4+3]){const x=i%p.width,y=Math.floor(i/p.width);left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y);}
   visual={changed,pixels:p.width*p.height,ratio:changed/(p.width*p.height),dimensionChange:false,bounds:changed?{left,top,right,bottom}:null,headerOnly:changed>0&&bottom<100};if(changed)fs.writeFileSync(path.join(output,r.image),PNG.sync.write(out));}
  rows.push({key,baseline:old.status,current:r.status,regression:old.status==='PASS'&&r.status!=='PASS',visual,visualReviewRequired:visual.dimensionChange||visual.ratio>0});
 }
 const removed=[...prior.keys()].filter(k=>!current.has(k)),summary={baselineRoutes:prior.size,currentRoutes:current.size,regressions:rows.filter(r=>r.regression).length,removed:removed.length,visualChanged:rows.filter(r=>r.visualReviewRequired).length,kind:'Pixel changes need review; not live account proof'};
 fs.writeFileSync(path.join(output,'screenshots28.json'),JSON.stringify({summary,rows,removed},null,2));return summary;
}
module.exports={compare,imagePath,indexed};
if(require.main===module){const [a,b,o]=process.argv.slice(2);assert(a&&b&&o,'usage: baseline head private-diff-dir');compare(a,b,o).then(s=>{console.log(JSON.stringify(s));if(s.regressions||s.removed)process.exitCode=1;}).catch(e=>{console.error(e.message);process.exitCode=1;});}
