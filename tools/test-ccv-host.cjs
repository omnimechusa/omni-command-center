const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const stores={'content/posts':{docs:{sample:{status:'pending'},removed:{_deleted:true}}}},intervals=new Set(),rpcCalls=[];
const context={window:{},C:{driveId:'fixture'},rpcOp:async(op,args)=>{rpcCalls.push({op,args});return null;},toast:()=>{},CCV:null,
 dbLoad:async(b,c)=>structuredClone(stores[b+'/'+c]||{docs:{}}),dbWrite:async(b,c,fn)=>{const j=stores[b+'/'+c]||(stores[b+'/'+c]={docs:{}});fn(j.docs,'fixture-time');return j;},
 setInterval:fn=>{intervals.add(fn);return fn;},clearInterval:fn=>intervals.delete(fn),console};
vm.runInNewContext(fs.readFileSync('lib/ccv-host.js','utf8'),context);
(async()=>{const a=context.window.SPDB.open('content'),b=context.window.SPDB.open('content');let collection,doc,notifications=0;
 const stop=a.collection('posts').onSnapshot(s=>{collection=s;notifications++;});const stopDoc=a.doc('posts/sample').onSnapshot(s=>doc=s);await new Promise(setImmediate);
 assert.equal(collection.docs.length,1);assert.equal(doc.data().status,'pending');await b.doc('posts/sample').update({status:'approved'});
 assert.equal(collection.docs[0].data().status,'approved');assert.equal(doc.data().status,'approved');assert.equal(notifications,2);
 await b.doc('posts/sample').delete();assert.equal(collection.docs.length,0);assert.equal(doc.exists,false);
 stop();stopDoc();assert.equal(intervals.size,0);await b.doc('posts/sample').set({status:'pending'});assert.equal(notifications,3);
 await a.transport.copy('source','folder','sample.txt');assert.equal(rpcCalls.at(-1).args.newName,'sample.txt');
 console.log('PASS CCV subscriptions: immediate cross-view updates, document updates, tombstone filtering, unsubscribe');
})().catch(e=>{console.error(e);process.exitCode=1;});
