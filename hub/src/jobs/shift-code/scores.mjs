import {SourceBlocked} from './common.mjs';
const G='#0B5D2E',N='#39FF14',K='#0E1A12',LINE='#D6E0D9',MUT='#5A6B60',FONT="'Segoe UI',Arial,Helvetica,sans-serif";
const e=s=>{if(typeof s!=='string')throw new SourceBlocked('score_string_missing');return s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#x27;');};
/** Exact binary-float ties-to-even, including Python's .1f display. */
export function fixedEven(value,digits=0){
 if(!Number.isFinite(value))throw new SourceBlocked('score_number_invalid');
 const buffer=new ArrayBuffer(8),view=new DataView(buffer);view.setFloat64(0,value,false);const bits=view.getBigUint64(0,false),negative=(bits>>63n)===1n;
 let exponent=Number((bits>>52n)&2047n),mantissa=bits&((1n<<52n)-1n);
 if(exponent){mantissa+=1n<<52n;exponent=exponent-1023-52;}else exponent=-1074;
 let numerator=mantissa*5n**BigInt(digits),denominator=1n;const shift=exponent+digits;
 if(shift>=0)numerator<<=BigInt(shift);else denominator<<=BigInt(-shift);
 let q=numerator/denominator;const r=numerator%denominator;if(r*2n>denominator||r*2n===denominator&&q%2n)q++;
 let s=q.toString().padStart(digits+1,'0');if(digits)s=s.slice(0,-digits)+'.'+s.slice(-digits);
 return (negative?'-':'')+s;
}
const round=x=>Number(fixedEven(x)),color=p=>p==null?MUT:p>=80?G:p>=70?'#8A6100':'#B42318';
const letter=p=>p==null?'':p>=90?'A':p>=80?'B':p>=70?'C':'D';
export function scorePerson(person,history){
 const p=structuredClone(person),counted=[];
 for(const g of p.groups){if(g.done==null||!g.of)g.pct=null;else{if(!Number.isFinite(g.done)||!Number.isFinite(g.of))throw new SourceBlocked('score_count_invalid');g.pct=round(g.done/g.of*100);counted.push(g.done/g.of*100);}}
 const avg=counted.length?counted.reduce((a,b)=>a+b,0)/counted.length:null;p.total=avg==null?null:round(avg);
 if(counted.length&&!p.math)p.math=`Week: (${counted.map(x=>fixedEven(x,1)).join(' + ')}) / ${counted.length} = ${fixedEven(avg,1)}, shown ${p.total}%.`;
 p.weeks=(history[p.who]||[]).filter(h=>h.total!=null);if(p.last_total==null&&p.weeks.length)p.last_total=p.weeks.at(-1).total;
 const all=[...p.weeks.map(h=>h.total),...(p.total==null?[]:[p.total])],mean=all.length?all.reduce((a,b)=>a+b,0)/all.length:null;
 p.running=mean==null?null:round(mean);if(all.length)p.rmath=`Running: (${all.join(' + ')}) / ${all.length} = ${fixedEven(mean,1)}, shown ${p.running}%.`;
 return p;
}
function bar(p){
 if(p==null)return '<table width="100%" cellpadding="0" cellspacing="0" style="background:#E3ECE6;height:8px"><tr><td style="font-size:0;line-height:0">&nbsp;</td></tr></table>';
 return `<table width="100%" cellpadding="0" cellspacing="0" style="background:#E3ECE6;height:8px"><tr><td width="${Math.max(0,Math.min(100,p))}%" style="background:${color(p)};height:8px;font-size:0;line-height:0">&nbsp;</td><td style="font-size:0;line-height:0">&nbsp;</td></tr></table>`;
}
function tile(p,wk){
 const t=p.total,lt=p.last_total,r=p.running;let mv;
 if(t!=null&&lt!=null){const delta=t-lt;mv=delta?`${delta>0?'up':'down'} ${Math.abs(delta)} from ${lt}%`:`even with ${lt}%`;}else mv=lt!=null?`last week ${lt}%`:'first week scored';
 const num=t==null?'-':t+'%',rn=r==null?'-':r+'%',nw=p.weeks.length+(t==null?0:1);
 return `<td width="33%" valign="top" style="padding:0 4px"><table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid ${LINE};border-top:4px solid ${N}"><tr><td style="padding:10px 12px"><div style="font:bold 10px ${FONT};letter-spacing:1px;color:${K}">${e(p.who.toUpperCase())}</div><table width="100%" cellpadding="0" cellspacing="0"><tr><td valign="bottom"><div style="font:10px ${FONT};color:${MUT}">WEEK ${e(wk)}</div><div style="font:bold 28px ${FONT};color:${color(t)}">${num} <span style="font-size:14px">${letter(t)}</span></div></td><td valign="bottom" align="right"><div style="font:10px ${FONT};color:${MUT}">RUNNING (${nw} WK)</div><div style="font:bold 20px ${FONT};color:${color(r)}">${rn}</div></td></tr></table><div style="font:11px/1.35 ${FONT};color:${MUT}">${e(mv)}</div></td></tr></table></td>`;
}
function card(p,wk){
 let rows='';for(const g of p.groups){const val=g.done==null?'Not checked':!g.of?'None this week':`${g.done} of ${g.of} = ${g.pct}%`,last=g.last!=null?`last week ${g.last}%`:'new marker';
  rows+=`<tr><td style="padding:9px 12px;border-bottom:1px solid ${LINE};font:13px/1.4 ${FONT};color:${K}"><table width="100%" cellpadding="0" cellspacing="0"><tr><td style="font:bold 13px ${FONT};color:${K}">${e(g.name)}</td><td align="right" style="font:bold 13px ${FONT};color:${color(g.pct)};white-space:nowrap">${e(val)}</td></tr></table><div style="padding:5px 0 4px">${bar(g.pct)}</div><div style="font:11px ${FONT};color:${MUT}">${e(last)}</div><div style="font:12px/1.4 ${FONT};color:${MUT};padding-top:3px">${e(g.evidence||'')}</div></td></tr>`;
 }
 let hist=p.weeks.map(h=>`${h.week}: ${h.total}%`).join(' | ');if(p.total!=null)hist=(hist?hist+' | ':'')+`${wk}: ${p.total}%`;
 rows+=`<tr><td style="padding:8px 12px;border-bottom:1px solid ${LINE};font:12px/1.4 ${FONT};color:${K}"><b>Weekly totals:</b> ${e(hist||'none yet')}</td></tr>`;
 const foot=[p.math||'',p.rmath||'',p.progress||''].filter(Boolean).join(' ');
 const head=`<table width="100%" cellpadding="0" cellspacing="0" style="margin-top:12px"><tr><td style="background:${K};color:${N};font:bold 13px ${FONT};letter-spacing:1.2px;padding:8px 12px">${e(p.who.toUpperCase())}</td><td align="right" style="background:${K};color:#FFFFFF;font:11px ${FONT};padding:8px 12px">${e(p.role||'')}</td></tr></table>`;
 const tail=foot?`<tr><td style="padding:7px 12px;background:#F6FAF7;font:12px/1.4 ${FONT};color:${MUT}">${e(foot)}</td></tr>`:'';
 return head+`<table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid ${LINE};border-top:0">${rows}${tail}</table>`;
}
export function renderScores(data){
 if(!Array.isArray(data.scores))throw new SourceBlocked('score_source_required');
 const wk=data.score_week??'this week',people=data.scores.map(p=>scorePerson(p,data.score_history||{}));
 const sub=data.scores_sub??"Weekly total and running total for each of us. Rules are in HOW WE'RE SCORED below.",title=data.scores_title??'TEAM SCORE';
 return `<table width="100%" cellpadding="0" cellspacing="0" style="margin-top:22px"><tr><td style="background:${G};border-left:8px solid ${N};padding:9px 14px;font:bold 14px ${FONT};letter-spacing:1.4px;color:#FFFFFF">${e(title)}</td></tr></table><div style="font:12px ${FONT};color:${MUT};padding-top:2px">${e(sub)}</div><div style="height:8px"></div><table width="100%" cellpadding="0" cellspacing="0" style="margin:0 -4px"><tr>${people.map(p=>tile(p,wk)).join('')}</tr></table>`+people.map(p=>card(p,wk)).join('');
}
