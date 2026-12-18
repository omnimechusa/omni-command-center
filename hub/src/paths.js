import {requireThat} from './errors.js';
export function normalizePath(input){
 requireThat(typeof input==='string'&&input.length>0&&input.length<=2048,400,'invalid_path','A library-relative file path is required.');
 // URLSearchParams has decoded the transport layer. Encoded components are not decoded again.
 requireThat(!/[\\?#:\x00-\x1f\x7f]/.test(input)&&!/%[0-9a-f]{2}/i.test(input)&&!input.startsWith('/')&&!input.endsWith('/')&&!input.includes('//'),400,'invalid_path','Ambiguous or absolute paths are not supported.');
 requireThat(input.split('/').every(p=>p!=='.'&&p!=='..'&&p===p.trim()&&!p.endsWith('.')),400,'invalid_path','Path traversal is not supported.');
 return input.normalize('NFC');
}
export const encodedPath=path=>normalizePath(path).split('/').map(encodeURIComponent).join('/');
