// Structural CSV checks complement a feed's exact header/string schema.
// The original text is never rewritten and source values never enter errors.
export function validateCSVStructure(raw){
 raw=raw.replace(/^\uFEFF/,'');
 const table=[];let row=[],field='',quoted=false;
 for(let i=0;i<raw.length;i++){
  const c=raw[i];
  if(c==='"'){
   if(quoted&&raw[i+1]==='"'){field+='"';i++;}else quoted=!quoted;
  }else if(c===','&&!quoted){row.push(field);field='';}
  else if((c==='\n'||c==='\r')&&!quoted){
   if(c==='\r'&&raw[i+1]==='\n')i++;
   row.push(field);if(row.some(x=>x!==''))table.push(row);row=[];field='';
  }else field+=c;
 }
 if(quoted)throw new SyntaxError('Unterminated CSV field');
 if(field||row.length){row.push(field);if(row.some(x=>x!==''))table.push(row);}
 if(!table.length)throw new SyntaxError('Missing CSV header');
 const headers=table.shift();
 if(headers.length!==new Set(headers).size)throw new SyntaxError('Duplicate CSV headers');
 if(table.some(values=>values.length!==headers.length))throw new SyntaxError('CSV row/header width mismatch');
 return {headers,rows:table.length};
}
