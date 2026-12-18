'use strict';
const cp=require('node:child_process');
function findings(file,text){
 const out=[];
 if(/(?:^|\/)(?:raw\d*|mail-archives|private-evidence)(?:\/|$)|(?:^|\/)boards\/finance\/.*\.json$|(?:^|\/)job-money31c\.json$/i.test(file))out.push('Private finance/raw data path must stay outside git.');
 if(file!=='tools/test-financial-privacy32.cjs')for(const paragraph of String(text).split(/\n\s*\n/)){
  const company=/\b(?:company\s+(?:billings|cash|revenue)|QBO\s+monthly|monthly\s+QBO|finance\/billing[0-9]*\.json|invoice\s+billings|customer\s+cash\s+received|checking\s+balance|monthly\s+(?:billings|billing|cash)|(?:December|November|January)\s+20\d\d.{0,40}(?:billings|cash))\b/i.test(paragraph);
  if(company&&(/\$\s*\d[\d,]*(?:\.\d{2})?/.test(paragraph)||/\b\d{4,}\.\d{2}\b/.test(paragraph)||/\b\d{1,3}(?:,\d{3})+\.\d{2}\b/.test(paragraph)||/\.(?:md|txt|csv|json|html)$/i.test(file)&&/\b\d{1,3}(?:,\d{3})+(?:\.\d{2})?\b/.test(paragraph))){out.push('Company financial amount beside a billing/cash/revenue label. Use authenticated SharePoint evidence.');break;}
 }
 return out;
}
function git(...args){return cp.execFileSync('git',args,{encoding:'utf8',maxBuffer:32*1024*1024});}
function scan(revision,files){let bad=0;for(const file of files){if(!file||!/\.(?:md|txt|json|html|js|cjs|py|csv|log|ya?ml)$/i.test(file))continue;let text;try{text=git('show',revision+':'+file);}catch{continue;}for(const reason of findings(file,text)){console.error(file+': '+reason);bad++;}}return bad;}
function incomingHeads(input){return [...new Set(String(input||'').trim().split(/\r?\n/).map(line=>line.trim().split(/\s+/)[1]).filter(sha=>/^[a-f0-9]{40,64}$/i.test(sha)&&!/^[0]+$/.test(sha)))];}
function messageFindings(text){return findings('COMMIT_MSG.md',text);}
if(require.main===module){let bad=0;const fs=require('node:fs');
 if(process.argv.includes('--message')){const file=process.argv[process.argv.indexOf('--message')+1];for(const reason of messageFindings(fs.readFileSync(file,'utf8'))){console.error('Commit message: '+reason);bad++;}}
 else if(process.argv.includes('--staged'))bad=scan('',git('diff','--cached','--name-only','--diff-filter=ACMR').trim().split('\n'));
 else if(process.argv.includes('--incoming')){const input=process.stdin.isTTY?'':fs.readFileSync(0,'utf8'),heads=incomingHeads(input);if(!heads.length&&!input.trim())heads.push('HEAD');const commits=new Set();for(const head of heads){if(git('cat-file','-t',head).trim()==='tag')for(const reason of messageFindings(git('cat-file','tag',head).split('\n\n').slice(1).join('\n\n'))){console.error('Tag: '+reason);bad++;}for(const sha of git('rev-list',head,'--not','--remotes').trim().split('\n').filter(Boolean))commits.add(sha);}for(const sha of commits){bad+=scan(sha,git('diff-tree','--root','--no-commit-id','--name-only','-r',sha).trim().split('\n'));for(const reason of messageFindings(git('show','-s','--format=%B',sha))){console.error('Commit message: '+reason);bad++;}}}
 else bad=scan('HEAD',git('ls-files').trim().split('\n'));
 if(bad)process.exitCode=1;else console.log('PASS financial privacy guard; no company financial snapshots or prohibited feed paths.');}
module.exports={findings,incomingHeads,messageFindings};
