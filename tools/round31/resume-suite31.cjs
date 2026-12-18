// Resume the once-per-part test script after a failure; don't repeat passed suites.
const fs=require('node:fs'),cp=require('node:child_process'),path=require('node:path');
const jobs=JSON.parse(fs.readFileSync('package.json','utf8')).scripts.test.split(' && '),start=Number(process.argv[2]||0),part=process.env.CC_PART31||'piece1',log='C:/OmniAgent/local/round31/'+part+'-suite-resume.log',proof='C:/OmniAgent/local/round31/'+part+'-suite-progress.json';
let history=fs.existsSync(proof)?JSON.parse(fs.readFileSync(proof,'utf8')):[];
for(let i=start;i<jobs.length;i++){const time=Date.now(),r=cp.spawnSync(jobs[i],{shell:true,cwd:process.cwd(),encoding:'utf8',maxBuffer:4*1024*1024});fs.appendFileSync(log,'\n'+jobs[i]+'\n'+(r.stdout||'')+(r.stderr||''));history.push({index:i,command:jobs[i],exit:r.status,seconds:(Date.now()-time)/1000});fs.writeFileSync(proof,JSON.stringify(history,null,2));console.log(JSON.stringify(history.at(-1)));if(r.status!==0){process.exitCode=r.status||1;break;}}
