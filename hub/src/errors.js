import {randomUUID} from 'node:crypto';
export class HubError extends Error {
  constructor(status,code,message,source='hub'){super(message);Object.assign(this,{status,code,source});}
}
export const requireThat=(value,status,code,message)=>{if(!value)throw new HubError(status,code,message);};
export function errorResponse(error,requestId=randomUUID()) {
  const known=error instanceof HubError;
  const status=known?error.status:503;
  const reason=known?error.message:'Source unavailable; retry or check Hub health.';
  return {status,headers:{'content-type':'application/json','cache-control':'no-store'},jsonBody:{error:{code:known?error.code:'source_unavailable',message:reason,reason,source:known?error.source:'hub',lastGood:error.lastGood||null,retryable:status===404||status===409||status===429||status>=500,requestId}}};
}
export function safeReason(value){
  const text=String(value||'');
  requireThat(text.length<=500&&!/bearer\s|eyJ[A-Za-z0-9_-]+\.|(?:password|secret|token|api[_ -]?key)\s*[:=]|https?:\/\/[^\s]+[?&](?:sig|code|key)=/i.test(text),400,'invalid_reason','Error text must not contain credentials or signed URLs.');
  return text;
}
