'use strict';
const fs=require('node:fs');

const check=(ok,msg)=>{if(!ok)throw Error(msg)};
const makeStore=(code)=>new Function('validate','valid','check','digest',code.slice(code.indexOf('function mapIO('),code.indexOf('async function idbAdapter('))+';return store')((m)=>m,async(blob,p)=>!!blob&&blob.size===p.bytes&&blob.hash===p.sha256,check,()=>{});
async function test(mapCode,wikiCode){
 const store=makeStore(mapCode),packs=Array.from({length:9},(_,i)=>({id:'p'+i,sha256:'h'+i,bytes:8})),manifest={datasetVersion:'test',packs};
 let active=null,commits=0,concurrent=0,peak=0,calls=0;const blobs=new Map();
 const adapter={getActive:async()=>active,getBlob:async key=>blobs.get(key),putBlob:async(key,blob)=>{blobs.set(key,blob)},activate:async(previous,next)=>{check(active===previous,'stale pointer');active=next;commits++;return true;}};
 const load=async p=>{calls++;concurrent++;peak=Math.max(peak,concurrent);await Promise.resolve();await Promise.resolve();concurrent--;return {size:8,hash:p.sha256};};
 await store(adapter).install(manifest,{load,parallel:3});check(peak===3&&calls===9&&commits===1,'parallel install');check(blobs.size===9,'missing chunks');
 const previous=active;blobs.delete('h0');blobs.delete('h1');blobs.delete('h2');calls=0;
 let failed=false;try{await store(adapter).install(manifest,{parallel:3,load:async p=>{if(p.id==='p1')throw Error('network');return load(p)}})}catch{failed=true;}
 check(failed&&active===previous&&commits===1&&blobs.has('h0')&&blobs.has('h2')&&!blobs.has('h1'),'partial failure preserves completed chunks and active pointer');
 calls=0;await store(adapter).install(manifest,{load,parallel:3});check(calls===1&&commits===2,'resume only missing chunk');
 const retry=new Function('photoRateLimited',wikiCode.slice(wikiCode.indexOf('async function retryBulkPhoto('),wikiCode.indexOf('function explicitPrepAllowed('))+';return retryBulkPhoto')((e)=>/429|503/.test(e.message));
 let tries=0,waits=0;check(await retry(async()=>{if(++tries<=2)throw Error('HTTP 429');return true},{aborted:false},()=>{},()=>Date.now()+15000,async()=>{waits++})===true&&tries===3&&waits===2,'retry after repeated throttle');
 tries=0;failed=false;try{await retry(async()=>{tries++;throw Error('HTTP 429')},{aborted:false},()=>{},()=>Date.now()+600000,async()=>{throw Error('should not wait')})}catch(e){failed=/再取得制限/.test(e.message)}check(failed&&tries===1,'long server pause respected');
 const history=new Function(wikiCode.slice(wikiCode.indexOf('async function syncHistoryBatches('),wikiCode.indexOf('function travelPrepCounts('))+';return syncHistoryBatches')();
 let batches=0;let result=await history(async()=>{batches++;return {ok:batches===3,remaining:Math.max(0,500-batches*200),downloaded:batches===3?100:200} },new Set(Array.from({length:500},(_,i)=>i)),{aborted:false});check(result.ok&&batches===3,'all history batches');
 batches=0;result=await history(async()=>{batches++;return {ok:false,remaining:100,failed:1,status:'HTTP 429'}},new Set([1]),{aborted:false});check(!result.ok&&batches===1,'history failure not complete');
 return {mapParallel:peak,resumeMissing:1,rateLimitRetries:2,historyBatches:3};
}
test(fs.readFileSync(__dirname+'/shared-map.js','utf8'),fs.readFileSync(__dirname+'/wiki-live.js','utf8')).then(r=>console.log('PASS bulk download',r),e=>{console.error(e);process.exitCode=1;});

async function extraTests(wiki,map){
 const extract=(source,from,to,ret,args=[],vals=[])=>new Function(...args,source.slice(source.indexOf(from),source.indexOf(to))+';return '+ret)(...vals);
 const idle=extract(wiki,'function idlePrep(','async function runTravelInfoSteps(','idlePrep',['AbortController','setTimeout','clearTimeout'],[AbortController,setTimeout,clearTimeout]);
 let child,stopped=false;const ctl=new AbortController();
 try{await idle(s=>{child=s;return new Promise(()=>{})},ctl.signal,()=>{},15)}catch(e){stopped=/応答が途絶/.test(e.message);}
 if(!stopped||!child.aborted||ctl.signal.aborted)throw Error('isolated idle watchdog failed');
 const order=extract(wiki,'function resumePhotoOrder(','function travelPrepCounts(','resumePhotoOrder');
 const rows=order(['old','new','saved'],x=>x,x=>x==='saved',{old:10});if(rows.join(',')!=='saved,new,old')throw Error('fair resume order failed');
 const io=extract(map,'function mapIO(','function store(adapter','mapIO',['setTimeout','clearTimeout'],[setTimeout,clearTimeout]);
 let late=false;try{await io(new Promise(()=>{}),15,()=>{late=true})}catch(e){if(!late||!/保存領域/.test(e.message))throw e;}
 if(!late)throw Error('map I/O timeout failed');
 return {idle:true,rotation:true,storage:true};
}

extraTests(fs.readFileSync(__dirname+'/wiki-live.js','utf8'),fs.readFileSync(__dirname+'/shared-map.js','utf8')).then(r=>console.log('PASS',r),e=>{console.error(e);process.exitCode=1});


async function bulkProviderPauseRegression(code){
 const check=(v,m)=>{if(!v)throw Error(m)};
 const guard=code.slice(code.indexOf('function bulkPhotoPauseReason('),code.indexOf('// Explicit bulk downloads:'));
 const tests=new Function('AbortController','Date','localStorage',`
  let mediaPauseUntil=0,active=null;const MEDIA_COOLDOWN_KEY='test',bulkPhotoPauseListeners=new Set();
  const pumpMedia=()=>{},readMediaCooldown=()=>Number(localStorage.getItem('test'))||0,photoRateLimited=e=>/429|503/.test(e.message);
  const boundedPrep=async(parent,_ms,run)=>{active=parent;return new Promise((resolve,reject)=>{parent.addEventListener('abort',()=>reject(Error('中止')),{once:true});Promise.resolve().then(()=>run(parent)).then(resolve,reject);});};
  ${guard}
  return {run:runBulkPhotoRequest,trigger:()=>{mediaPauseUntil=Date.now()+60000;for(const f of [...bulkPhotoPauseListeners])f();},listeners:()=>bulkPhotoPauseListeners.size,active:()=>active};
 `)(AbortController,Date,(()=>{const m=new Map();return {getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)};})());
 const c=new AbortController();let calls=0;
 const p=tests.run(()=>{calls++;return new Promise(()=>{});},c.signal,75000);
 await Promise.resolve();await Promise.resolve();tests.trigger();
 let failed=false;try{await p;}catch(e){failed=/429.*通信制限/.test(e.message);}
 check(failed&&calls===1&&!c.signal.aborted&&tests.active().aborted&&tests.listeners()===0,'rate limit must immediately release photo task without cancelling parent');
 failed=false;try{await tests.run(()=>{calls++;},c.signal,75000);}catch(e){failed=/429/.test(e.message);}
 check(failed&&calls===1,'cooldown must skip network retries');
 console.log('PASS bulk photo provider pause and independent cancellation');
}
bulkProviderPauseRegression(fs.readFileSync(__dirname+'/wiki-live.js','utf8')).catch(e=>{console.error(e);process.exitCode=1;});
