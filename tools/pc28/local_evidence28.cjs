'use strict';
// Pure path selection for PRIVATE working CI captures; never copies/moves files.
const path=require('node:path'),os=require('node:os');
function within(base,value){const relative=path.relative(path.resolve(base),path.resolve(value));return relative===''||(!relative.startsWith('..'+path.sep)&&relative!=='..'&&!path.isAbsolute(relative));}
function workingDirectory(value,options={}){
 if(typeof value!=='string'||!value)throw Error('Explicit private evidence directory required');
 const home=options.home||os.homedir(),co=options.coRoot||path.join(home,'Omni Mechanical Inc','OmniMech - Documents','Open Construction Projects','Claude outputs');
 const local=options.localRoot||'C:/OmniAgent/local/evidence',absolute=path.resolve(value),working=path.join(co,'cc-fixes-1204','shots-28','addon-ci');
 if(within(local,absolute))return absolute;
 if(within(working,absolute))return path.join(local,'CO',path.relative(co,absolute));
 const syncRoots=options.syncRoots||[path.join(home,'OneDrive'),path.join(home,'OneDrive - Omni Mechanical Inc'),path.join(home,'Omni Mechanical Inc')];
 if(syncRoots.some(root=>within(root,absolute)))throw Error('Unclassified synced evidence destination requires explicit final-deliverable/owner review; no automatic relocation');
 return absolute; // Already-local unrelated tools/fixtures retain their explicit path.
}
module.exports={workingDirectory};
