/* Data identity is distinct from the signed-in seat, only for a configured owner. */
(function(root){
 'use strict';
 const tom='tcm@omnimechusa.com';
 const profile=()=>root.CCProfiles?.profile;
 const isOwner=()=>root.CCProfiles?.owner()===true;
 const boardIdentity=()=>isOwner()?(profile()?.boardOf||profile()?.email||tom).toLowerCase():root.CCProfiles?.email;
 const mailbox=()=>isOwner()&&profile()?.mailbox&&profile().mailbox!=='self'?profile().mailbox.toLowerCase():boardIdentity();
 const backup=()=>isOwner()&&mailbox()!==root.CCProfiles.email;
 function graphPath(value){
  if(!backup())return value;
  const full=String(value).startsWith('https://graph.microsoft.com/v1.0'),prefix=full?'https://graph.microsoft.com/v1.0':'';
  const path=full?value.slice(prefix.length):value;
  return prefix+path.replace(/^\/me(?=\/(?:messages|mailFolders|calendar(?:View|s)?|events|outlook)(?:[/(?]|$))/, '/users/'+encodeURIComponent(mailbox()));
 }
 function filePath(value){
  if(!isOwner())return value;
  return String(value).replace('boards/people/'+root.CCProfiles.email+'/', 'boards/people/'+boardIdentity()+'/').replace('boards/people/'+encodeURIComponent(root.CCProfiles.email)+'/', 'boards/people/'+encodeURIComponent(boardIdentity())+'/');
 }
 function mailError(path,status,message){const error=new Error(message);if(backup()&&status===403&&/\/users\//.test(path)){error.mailboxGrant22=true;api.denied=true;}return error;}
 function grantCard(){return '<article class="card bad mailbox-grant22" role="alert"><h2>Access to Tom’s mailbox is missing</h2><p>Sign in as tcm@ to continue, or have the Exchange administrator grant the backup seat access. These commands have not been run.</p><pre>Add-MailboxPermission -Identity tcm@omnimechusa.com -User engineering@omnimechusa.com -AccessRights FullAccess -AutoMapping $false\nAdd-MailboxFolderPermission -Identity "tcm@omnimechusa.com:\\Calendar" -User engineering@omnimechusa.com -AccessRights Reviewer</pre><p>If a calendar permission already exists, use Set-MailboxFolderPermission with the same identity, user and Reviewer access.</p></article>';}
 const api={tom,boardIdentity,mailbox,backup,graphPath,filePath,mailError,grantCard,denied:false};root.CCOwner22=api;
})(globalThis);
