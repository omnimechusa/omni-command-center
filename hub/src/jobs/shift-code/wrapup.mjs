import {renderWrapup,validatePublishedWrapup} from '../wrapup.mjs';
import {artifact,SourceBlocked} from './common.mjs';
import {renderScores} from './scores.mjs';
export const wrapupTiming={mtw:{days:['Mon','Tue','Wed'],readyBy:'14:15',existingSend:'14:30',timezone:'America/Los_Angeles'},thu:{days:['Thu'],timezone:'America/Los_Angeles',source:'gate/procedures/wrapup-thu.txt'},fri:{days:['Fri'],timezone:'America/Los_Angeles',source:'gate/procedures/wrapup-fri.txt'}};
/** Existing canonical raw JSON -> exact legacy HTML, no guessed aliases/cleaning. */
export function wrapupDraft(raw,options={}){
 const html=renderWrapup(raw,{...options,scoreHTML:undefined}).replace('<!--SCORE-->',options.scoreHTML??renderScores(raw));validatePublishedWrapup(html);
 return {artifact:artifact('wrapup/wrapup.html',html,{format:'html'}),html,
         recipient:'unchanged existing route; no send',send:false,livePublication:false};
}
export function fillNarrative(html,slots){
 for(const [id,text] of Object.entries(slots)){
  if(!/^[a-z][a-z0-9-]{0,39}$/.test(id)||typeof text!=='string')throw new SourceBlocked('narrative_slot_invalid');
  const start='<!--HUB:NARRATIVE:'+id+':START-->',end='<!--HUB:NARRATIVE:'+id+':END-->';
  if(html.split(start).length!==2||html.split(end).length!==2)throw new SourceBlocked('narrative_slot_missing_or_duplicate');
  const a=html.indexOf(start)+start.length,b=html.indexOf(end);if(b<a)throw new SourceBlocked('narrative_slot_order');
  html=html.slice(0,a)+text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#x27;')+html.slice(b);
 }
 return html;
}
