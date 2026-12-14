/* Content-addressed photo storage and bounded CPU jobs. No user record migration. */
(function(root){'use strict';
 const MAX_PHOTO=2400000,MAX_PACK=8000000;
 const stop=s=>{if(s?.aborted)throw Error('中止')},hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
 async function hash(bytes){return hex(await root.crypto.subtle.digest('SHA-256',bytes));}
 async function verifyPack(bytes,p){
  if(bytes.byteLength!==p.bytes||bytes.byteLength>MAX_PACK)throw Error('分割容量不一致');
  if(await hash(bytes)!==p.sha256)throw Error('分割ハッシュ不一致');
  const rows=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
  if(!Array.isArray(rows)||rows.length>150)throw Error('分割レコード不正');
  if(Array.isArray(p.ids)){const ids=new Set(rows.map(r=>r?.key??r?.id));if(ids.size!==p.ids.length||p.ids.some(id=>!ids.has(id)))throw Error('分割ID不一致');}
  return rows;
 }
 async function decodePhoto(data){
  if(typeof data!=='string'||data.length>Math.ceil(MAX_PHOTO/3)*4+100)throw Error('画像容量不正');
  const m=/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(data);
  if(!m)throw Error('画像形式不正');
  const raw=root.atob(m[2]),bytes=new Uint8Array(raw.length);if(raw.length<16||raw.length>MAX_PHOTO)throw Error('画像容量不正');
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
  const mime=m[1],png=bytes[0]===137&&raw.slice(1,4)==='PNG'&&bytes[4]===13&&bytes[5]===10&&bytes[6]===26&&bytes[7]===10;
  if(!(mime==='image/png'?png:mime==='image/jpeg'?bytes[0]===255&&bytes[1]===216&&bytes[2]===255:raw.slice(0,4)==='RIFF'&&raw.slice(8,12)==='WEBP'))throw Error('画像署名不正');
  return {hash:await hash(bytes),mime,bytes};
 }
 function encodePhoto(bytes,mime){let s='';for(let i=0;i<bytes.length;i+=16384)s+=String.fromCharCode(...bytes.subarray(i,i+16384));return 'data:'+mime+';base64,'+root.btoa(s);}
 function task(kind,p){if(kind==='pack')return verifyPack(p.bytes,p.info);if(kind==='photo')return decodePhoto(p.data);throw Error('Unknown CPU job');}
 // One worker, bounded queue, priority for the active photo. Fall back to identical local algorithms.
 function makeCPU({workerFactory,timeout=12000,queueLimit=8}={}){
  let worker=null,active=null,localBusy=false,queue=[],serial=0,disabledUntil=0;const counters={worker:0,local:0,fallback:0};
  const disable=()=>{try{worker?.terminate()}catch{}worker=null;disabledUntil=Date.now()+60000;};
  function finish(job,ok,value){if(job.done)return;job.done=true;clearTimeout(job.timer);job.signal?.removeEventListener('abort',job.cancel);ok?job.resolve(value):job.reject(value);}
  async function local(job){localBusy=true;try{stop(job.signal);counters.local++;const v=await task(job.kind,job.payload);stop(job.signal);finish(job,true,v);}catch(e){finish(job,false,e);}finally{localBusy=false;pump();}}
  function failure(){const j=active;active=null;disable();if(j&&!j.done){clearTimeout(j.timer);counters.fallback++;local(j);}pump();}
  function pump(){
   if(active||localBusy)return;
   while(queue.length&&queue[0].done)queue.shift();
   const j=queue.shift();if(!j)return;
   if(!workerFactory||Date.now()<disabledUntil){local(j);return;}
   try{
    if(!worker){worker=workerFactory();worker.onmessage=e=>{const x=e.data,j=active;if(!j||x?.id!==j.id)return;active=null;if(x.ok){counters.worker++;finish(j,true,x.value);}else finish(j,false,Error(String(x.error||'処理失敗')));pump();};worker.onerror=e=>{e.preventDefault?.();failure();};worker.onmessageerror=failure;}
    active=j;j.timer=setTimeout(failure,timeout);const payload=j.kind==='pack'?{...j.payload,bytes:j.payload.bytes.slice()}:j.payload;worker.postMessage({id:j.id,kind:j.kind,payload},j.kind==='pack'?[payload.bytes.buffer]:[]);
   }catch{if(!active)active=j;failure();}
  }
  function run(kind,payload,signal,priority=0){
   if(signal?.aborted)return Promise.reject(Error('中止'));
   return new Promise((resolve,reject)=>{const j={id:++serial,kind,payload,signal,priority,resolve,reject,done:false,timer:null};
    j.cancel=()=>{finish(j,false,Error('中止'));if(active===j){active=null;try{worker?.terminate()}catch{}worker=null;pump();}else{queue=queue.filter(x=>x!==j);}};
    signal?.addEventListener('abort',j.cancel,{once:true});
    if(queue.length>=queueLimit){finish(j,false,Error('処理キューの上限'));return;}
    queue.push(j);queue.sort((a,b)=>b.priority-a.priority||a.id-b.id);pump();
   });
  }
  return {run,stats:()=>({...counters,queued:queue.length,active:!!active||localBusy})};
 }
 const workerURL=typeof document==='object'?new URL('castle-data-worker.js',document.baseURI).href:null;
 const cpu=makeCPU({workerFactory:workerURL&&typeof root.Worker==='function'&&root.isSecureContext?()=>new root.Worker(workerURL):null});
 // Ref and blob modifications share one IndexedDB transaction. Never delete legacy photos.
 function binaryLength(v){return v instanceof ArrayBuffer?v.byteLength:ArrayBuffer.isView(v)?v.byteLength:typeof Blob!=='undefined'&&v instanceof Blob?v.size:-1;}
 function binaryBytes(v){return v instanceof ArrayBuffer?Promise.resolve(new Uint8Array(v)):ArrayBuffer.isView(v)?Promise.resolve(new Uint8Array(v.buffer,v.byteOffset,v.byteLength)):v.arrayBuffer().then(b=>new Uint8Array(b));}
 function makePhotoDB(base,{indexedDB=root.indexedDB,deadline=20000}={}){
  const name='castle-photo-binary-v1:'+base;let opening=null,db=null;const corrupt=new Set();
  function open(){
   if(db)return Promise.resolve(db);if(opening)return opening;if(!indexedDB||!root.crypto?.subtle)return Promise.reject(Error('バイナリ保存非対応'));
   opening=new Promise((resolve,reject)=>{let done=false;const finish=(fn,v)=>{if(done)return;done=true;clearTimeout(t);fn(v);},t=setTimeout(()=>finish(reject,Error('写真DB応答タイムアウト')),deadline);
    let r;try{r=indexedDB.open(name,1);r.onupgradeneeded=()=>{if(done){r.transaction.abort();return;}const d=r.result;if(!d.objectStoreNames.contains('refs'))d.createObjectStore('refs',{keyPath:'key'});if(!d.objectStoreNames.contains('blobs'))d.createObjectStore('blobs',{keyPath:'hash'});};
     r.onerror=()=>finish(reject,r.error||Error('写真DB使用中'));r.onblocked=()=>finish(reject,Error('写真DB使用中'));r.onsuccess=()=>{const d=r.result;if(done){d.close();return;}db=d;d.onversionchange=()=>{d.close();if(db===d)db=null;};d.onclose=()=>{if(db===d)db=null;};finish(resolve,d);};
    }catch(e){finish(reject,e);}
   }).finally(()=>{opening=null;});return opening;
  }
  async function tx(mode,fn,signal){
   stop(signal);const d=await open();stop(signal);
   return new Promise((resolve,reject)=>{let t,done=false,error=null,value;const finish=(ok,x)=>{if(done)return;done=true;clearTimeout(timer);signal?.removeEventListener('abort',cancel);ok?resolve(x):reject(x);};
    const fail=e=>{error=e;try{t?.abort()}catch{}finish(false,e);},cancel=()=>fail(Error('中止')),timer=setTimeout(()=>fail(Error('写真DB書き込み応答タイムアウト')),deadline);
    signal?.addEventListener('abort',cancel,{once:true});try{t=d.transaction(['refs','blobs'],mode);t.oncomplete=()=>finish(true,value);t.onerror=event=>{error=error||event.target?.error||t.error;};t.onabort=()=>finish(false,error||t.error||Error('写真DB処理失敗'));fn(t.objectStore('refs'),t.objectStore('blobs'),v=>{value=v;},fail);}catch(e){fail(e);}
   });
  }
  async function get(key,signal){
   const x=await tx('readonly',(refs,blobs,set,fail)=>{const r=refs.get(key);r.onsuccess=()=>{try{if(!r.result){set(null);return;}const ref=r.result,q=blobs.get(ref.hash);q.onsuccess=()=>set({ref,blob:q.result});}catch(e){fail(e);}};},signal);
   if(!x)return null;const {ref,blob}=x;
   if(!blob||blob.size!==ref.size||blob.mime!==ref.mime||binaryLength(blob.data)!==ref.size){corrupt.add(ref.hash);throw Error('画像保存データ不一致');}
   const bytes=await binaryBytes(blob.data);stop(signal);
   if(await hash(bytes)!==ref.hash){corrupt.add(ref.hash);throw Error('画像ハッシュ不一致');}
   const record=ref.record;record.f.data=encodePhoto(bytes,ref.mime);return record;
  }
  async function put(key,record,signal){
   stop(signal);if(!record?.f?.data)throw Error('画像レコード不正');
   const result=await cpu.run('photo',{data:record.f.data},signal,10),{hash:h,mime,bytes}=result;stop(signal);
   const meta={...record,f:{...record.f,data:null}},size=bytes.byteLength,blob=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+size);
   // Do not reserve the same shared binary twice. IndexedDB serializes competing writers.
   await tx('readwrite',(refs,blobs,set,fail)=>{const old=refs.get(key);old.onsuccess=()=>{try{const prev=old.result,existing=blobs.get(h);existing.onsuccess=()=>{try{
     const row=existing.result,same=prev?.hash===h;
     if(row&&(!Number.isSafeInteger(row.count)||row.count<1))throw Error('画像参照数不正');
     const replace=!row||row.size!==size||row.mime!==mime||binaryLength(row.data)!==size||corrupt.has(h);
     if(replace||!same||!(row.data instanceof ArrayBuffer))blobs.put({hash:h,mime,size,count:row?row.count+Number(!same):1,data:replace||!(row.data instanceof ArrayBuffer)?blob:row.data});
     if(prev&&!same){const other=blobs.get(prev.hash);other.onsuccess=()=>{try{const v=other.result;if(v){if(!Number.isSafeInteger(v.count)||v.count<1)throw Error('画像参照数不正');if(v.count===1)blobs.delete(v.hash);else blobs.put({...v,count:v.count-1});}}catch(e){fail(e);}};}
     refs.put({key,hash:h,mime,size,record:meta});set({hash:h,size});
    }catch(e){fail(e);}};}catch(e){fail(e);}};},signal);
   corrupt.delete(h);stop(signal);
   const saved=await get(key,signal);if(!saved||JSON.stringify(saved)!==JSON.stringify(record))throw Error('画像保存後の再読込不一致');
   return true;
  }
  async function keys(){return tx('readonly',(refs,_,set)=>{const r=refs.getAllKeys();r.onsuccess=()=>set(r.result);});}
  async function stats(){return tx('readonly',(refs,blobs,set)=>{let records=0,unique=0,bytes=0,logical=0;const c=refs.count();c.onsuccess=()=>{records=c.result;};const r=blobs.openCursor();r.onsuccess=()=>{const cursor=r.result;if(cursor){const v=cursor.value;unique++;bytes+=v.size;logical+=v.size*v.count;cursor.continue();}else set({records,unique,bytes,logical,saved:logical-bytes});};});}
  return {open,get,put,keys,stats,close:()=>{db?.close();db=null;}};
 }
 const archives=new Map();
 function photoKey(base,key){const u=typeof key==='string'?key:key?.url||'';return u.startsWith(base+'__castle_saved_photo__/')||u.startsWith(base+'__castle_saved_gallery__/');}
 async function photoArchive(base,legacyName){
  const legacy=await root.caches.open(legacyName);
  // Standalone local HTML and older environments retain the old data path.
  if(root.location?.protocol==='file:'||!root.indexedDB||!root.crypto?.subtle)return legacy;
  let db=archives.get(base);if(!db){db=makePhotoDB(base);archives.set(base,db);}
  try{await db.open();}catch{return legacy;}
  const url=k=>typeof k==='string'?k:k?.url;
  const response=x=>new Response(JSON.stringify(x),{headers:{'Content-Type':'application/json'}});
  return {
   isPhotoKey:key=>photoKey(base,key),
   async getJSON(key,signal){if(photoKey(base,key)){try{const x=await db.get(url(key),signal);if(x)return x;}catch(e){stop(signal);}}const r=await legacy.match(key);return r?await r.json():null;},
   async match(key){if(!photoKey(base,key))return legacy.match(key);const x=await this.getJSON(key);return x?response(x):undefined;},
   async keys(){const old=await legacy.keys();try{const all=new Map(old.map(r=>[r.url,r]));for(const k of await db.keys())if(!all.has(k))all.set(k,new Request(k));return [...all.values()];}catch{return old;}},
   async putJSON(key,x,signal){if(!photoKey(base,key))throw Error('画像キー不正');return db.put(url(key),x,signal);},
   async put(key,r){if(!photoKey(base,key))return legacy.put(key,r);return db.put(url(key),await r.json());},
   stats:()=>db.stats()
  };
 }
 function parallelism(requested,nav=root.navigator,hidden=root.document?.hidden){
  const cap=Math.max(1,Math.min(4,Math.floor(requested)||3));if(hidden||nav?.connection?.saveData)return 1;
  if(Number.isFinite(nav?.deviceMemory)&&nav.deviceMemory<=2)return Math.min(cap,2);
  if(Number.isFinite(nav?.hardwareConcurrency)&&nav.hardwareConcurrency<=2)return Math.min(cap,2);
  return cap;
 }
 const api={hash,decodePhoto,encodePhoto,verifyPack,task,makeCPU,cpu,makePhotoDB,photoArchive,photoKey,parallelism};
 if(typeof module==='object'&&module.exports)module.exports=api;else root.CASTLE_DATA_ENGINE=api;
})(globalThis);
