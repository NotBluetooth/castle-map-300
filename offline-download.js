/* Independent offline download engine. Discovery is deliberately not part of this module. */
(function(root){'use strict';
 const BASE='https://raw.githubusercontent.com/NotBluetooth/castle-map-300/',MAX=8000000;
 const error=e=>String(e?.message||e).slice(0,180);
 const LOG='castle.stability.log.v1',validId=/^[a-z0-9_-]{1,40}$/i;let memoryLog=[];
 function readDiagnostics(){try{if(!root.localStorage)return memoryLog.slice();const x=JSON.parse(root.localStorage.getItem(LOG)||'[]');if(Array.isArray(x))return x.slice(-80).filter(v=>v&&Number.isFinite(v.at)&&validId.test(v.id||'')&&validId.test(v.state||'')).map(v=>({at:v.at,id:v.id,state:v.state,ms:Number.isFinite(v.ms)?v.ms:0,code:validId.test(v.code||'')?v.code:''}));}catch{}return memoryLog.slice();}
 function classify(e){const s=String(e?.name||'')+' '+error(e);return /quota|容量|空き/i.test(s)?'quota':/hash|ハッシュ|不一致|不正/i.test(s)?'integrity':/429|403|503|maxlag|rate.limit/i.test(s)?'provider':/timeout|タイムアウト|応答|進展/i.test(s)?'timeout':/abort|中止|中断/i.test(s)?'cancelled':/network|fetch|通信/i.test(s)?'network':'other';}
 function log(id,state,ms=0,code=''){if(!validId.test(id)||!validId.test(state))return;memoryLog=[...readDiagnostics(),{at:Date.now(),id,state,ms:Math.max(0,Math.min(86400000,Number(ms)||0)),code:validId.test(code)?code:''}].slice(-80);try{root.localStorage?.setItem(LOG,JSON.stringify(memoryLog))}catch{}}
 async function exclusive(name,run,unavailable){const locks=root.navigator?.locks;if(!locks?.request)return run();return locks.request(name,{mode:'exclusive',ifAvailable:true},lock=>lock?run():unavailable());}

 // Reserve estimated capacity only for work that actually needs new bytes.
 function makeBudget(estimate=()=>root.navigator?.storage?.estimate?.()){
  let held=0,tail=Promise.resolve();
  async function inspect(signal){let e=null;try{e=await wait(Promise.resolve().then(estimate),signal,5000)}catch{stop(signal)}return e&&Number.isFinite(e.quota)&&Number.isFinite(e.usage)&&e.quota>=0&&e.usage>=0?{usage:e.usage,quota:e.quota,free:Math.max(0,e.quota-e.usage-held),reserved:held}:null;}
  async function reserve(bytes,signal){if(!Number.isSafeInteger(bytes)||bytes<0)throw Error('容量見積り不正');let releaseGate;const previous=tail;tail=new Promise(r=>{releaseGate=r});try{await previous;stop(signal);const info=await inspect(signal);if(info&&bytes>info.free){const e=Error('空き容量不足：保存済みデータは保持します');e.name='QuotaExceededError';throw e;}held+=bytes;let released=false;return ()=>{if(!released){released=true;held-=bytes;}};}finally{releaseGate();}}
  async function withCapacity(bytes,signal,run){const release=await reserve(bytes,signal);try{stop(signal);return await run();}finally{release();}}
  return {inspect,reserve,withCapacity,reserved:()=>held};
 }
 const budget=makeBudget();
 function stop(signal){if(signal?.aborted)throw Error('中止');}
 function wait(promise,signal,ms=20000){return new Promise((resolve,reject)=>{let done=false,timer=null;const finish=(fn,v)=>{if(done)return;done=true;clearTimeout(timer);signal?.removeEventListener('abort',cancel);fn(v)};const cancel=()=>finish(reject,Error('中止'));Promise.resolve(promise).then(v=>finish(resolve,v),e=>finish(reject,e));if(signal?.aborted){cancel();return}signal?.addEventListener('abort',cancel,{once:true});timer=setTimeout(()=>finish(reject,Error('応答タイムアウト')),ms);});}
 function bounded(run,parent,report=()=>{},idle=120000,max=900000){return new Promise((resolve,reject)=>{const c=new AbortController();let finished=false,idleTimer=null,hardTimer=null;
  const finish=(fn,v)=>{if(finished)return;finished=true;clearTimeout(idleTimer);clearTimeout(hardTimer);parent?.removeEventListener('abort',cancel);c.abort();fn(v)};
  const cancel=()=>finish(reject,Error('中止')),reset=()=>{clearTimeout(idleTimer);idleTimer=setTimeout(()=>finish(reject,Error('通信・保存の進展がないため一時停止')),idle)};
  if(parent?.aborted){cancel();return}parent?.addEventListener('abort',cancel,{once:true});reset();hardTimer=setTimeout(()=>finish(reject,Error('処理時間の上限に到達。保存済みから再開できます')),max);
  Promise.resolve().then(()=>{stop(c.signal);return run(c.signal,(msg,detail)=>{if(finished)return;reset();report(msg,detail);});}).then(v=>finish(resolve,v),e=>finish(reject,e));
 });}
 async function runPlan(tasks,{signal,onState=()=>{},parallel=3}={}){
  const ids=new Set();for(const t of tasks){if(!t.id||ids.has(t.id)||typeof t.run!=='function')throw Error('Invalid download plan');ids.add(t.id);}
  const rows=tasks.map(t=>({id:t.id,label:t.label||t.id,state:'waiting',status:'準備中'}));
  const emit=()=>{try{onState(rows.map(x=>({...x})));}catch(e){console.error('Download UI',e);}};
  emit();
  let cursor=0;const run=async()=>{while(cursor<tasks.length){const i=cursor++,t=tasks[i],row=rows[i];if(signal?.aborted){row.state='cancelled';row.status='中止';row.ok=false;emit();continue}
   const started=Date.now();row.state='running';row.status='確認中';log(t.id,'start');emit();
   try{const result=await bounded(t.run,signal,(message,detail)=>{row.status=String(message||'取得中');if(detail&&typeof detail==='object')row.detail={...detail};emit()},t.idle||120000,t.max||900000);Object.assign(row,{...result,id:t.id,label:t.label||t.id,ok:!signal?.aborted&&result?.ok===true,state:signal?.aborted?'cancelled':result?.ok===true?'complete':'partial',status:result?.status||'結果未確認'});}
   catch(e){row.ok=false;row.state=signal?.aborted?'cancelled':'failed';row.code=classify(e);row.status=(signal?.aborted?'中止：':'未完了：')+error(e)+'。保存済みは維持。';}log(t.id,row.state,Date.now()-started,row.code||'');emit();
  }};await Promise.all(Array.from({length:Math.min(tasks.length,Math.max(1,(root.CASTLE_DATA_ENGINE?.parallelism(parallel)??Math.min(4,Math.floor(parallel)||3))))},run));
  return {ok:!signal?.aborted&&rows.every(r=>r.ok===true),rows,completed:rows.filter(r=>r.ok===true).length,total:rows.length};
 }
 function rootFor(kind){if(!['photo','history'].includes(kind))throw Error('Unknown catalogue');return BASE+'castle-'+kind+'-packs-v1/';}
 function parseIndex(j){if(!j||j.schema!==1||!Array.isArray(j.packs)||j.packs.length>5000)throw Error('配信一覧が不正です');const seen=new Set();
  for(const p of j.packs){if(!p||!(/^[a-f0-9]{64}$/).test(p.sha256)||p.path!=='packs/'+p.sha256+'.json'||!Number.isSafeInteger(p.bytes)||p.bytes<2||p.bytes>MAX||!Array.isArray(p.ids)||p.ids.length<1||p.ids.length>150||p.ids.some(id=>typeof id!=='string'||!id||id.length>1000)||seen.has(p.path))throw Error('分割ファイル情報が不正です');if(new Set(p.ids).size!==p.ids.length||p.representativeIds!==undefined&&(!Array.isArray(p.representativeIds)||new Set(p.representativeIds).size!==p.representativeIds.length||p.representativeIds.some(id=>!p.ids.includes(id))))throw Error('分割ID不正');seen.add(p.path);}
  return j;
 }
 async function readBytes(url,{signal,max,cache='force-cache',onBytes=()=>{},fetcher=fetch}){
  const ctl=new AbortController(),cancel=()=>ctl.abort();if(signal?.aborted)cancel();else signal?.addEventListener('abort',cancel,{once:true});try{const r=await wait(fetcher(url,{signal:ctl.signal,credentials:'omit',redirect:'error',cache}),ctl.signal,25000);if(!r.ok)throw Error('配信 HTTP '+r.status);if(Number(r.headers.get('content-length'))>max)throw Error('配信容量超過');let n=0;const chunks=[],reader=r.body?.getReader();
  if(!reader){const b=new Uint8Array(await wait(r.arrayBuffer(),signal,30000));if(b.length>max)throw Error('配信容量超過');onBytes(b.length);return b;}
  try{for(;;){stop(signal);const x=await wait(reader.read(),signal,25000);if(x.done)break;n+=x.value.byteLength;if(n>max)throw Error('配信容量超過');chunks.push(x.value);onBytes(n);}}
  finally{try{Promise.resolve(reader.cancel()).catch(()=>{})}catch{}try{reader.releaseLock()}catch{}}
  const bytes=new Uint8Array(n);let offset=0;for(const x of chunks){bytes.set(x,offset);offset+=x.length;}return bytes;}finally{ctl.abort();signal?.removeEventListener('abort',cancel);}
 }
 const decode=bytes=>JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
 const indexes=new Map();
 async function index(kind,signal){stop(signal);rootFor(kind);let cached=indexes.get(kind);if(cached?.value&&Date.now()-cached.at<60000)return cached.value;
  if(!cached?.promise){const controller=new AbortController();cached={controller,users:0,promise:null,at:0,value:null};const item=cached;cached.promise=bounded(s=>readBytes(rootFor(kind)+'index.json',{signal:s,max:6000000,cache:'no-cache'}),controller.signal,()=>{},30000,60000).then(bytes=>{const value=parseIndex(decode(bytes));item.value=value;item.at=Date.now();return value;}).finally(()=>{item.promise=null;if(!item.value&&indexes.get(kind)===item)indexes.delete(kind);});indexes.set(kind,cached);}
  cached.users++;try{return await wait(cached.promise,signal,65000);}finally{cached.users--;if(!cached.users&&cached.promise){cached.controller.abort();if(indexes.get(kind)===cached)indexes.delete(kind);}}
 }
 async function verify(bytes,p,signal){if(root.CASTLE_DATA_ENGINE)return root.CASTLE_DATA_ENGINE.cpu.run('pack',{bytes,info:p},signal,0);if(bytes.byteLength!==p.bytes)throw Error('分割容量不一致');const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');if(hash!==p.sha256)throw Error('分割ハッシュ不一致');const rows=decode(bytes);if(!Array.isArray(rows)||rows.length>150)throw Error('分割レコード不正');if(Array.isArray(p.ids)){const actual=new Set(rows.map(r=>r?.key??r?.id));if(actual.size!==p.ids.length||p.ids.some(id=>!actual.has(id)))throw Error('分割ID不一致');}return rows;}
 async function runShards(packs,{kind,signal,selected=()=>true,reuse=async()=>false,commit,report=()=>{},parallel=3,load,verifyBytes=verify,runBounded=bounded,waitFor=wait}){
  const jobs=packs.filter(p=>p.ids.some(selected)),total=jobs.reduce((n,p)=>n+p.bytes,0),active=new Map();let cursor=0,verified=0,received=0,reused=0,finished=0,halt=false,last=0;const errors=[];
  const emit=(force=false,message='分割を取得・検証中')=>{const now=Date.now();if(!force&&now-last<250)return;last=now;report(message,{finished,totalShards:jobs.length,verified,total,received:received+[...active.values()].reduce((n,v)=>n+v,0),reused,errors:errors.length});};
  emit(true,'配信一覧を確認済み');
  const worker=async()=>{while(!signal?.aborted&&!halt&&cursor<jobs.length){const p=jobs[cursor++];try{
   await runBounded(async(s,pulse)=>{const progress=n=>{active.set(p.path,n);pulse('受信中');emit();};let cached=false;try{cached=await reuse(p,s);}catch(err){stop(s);if(/quota/i.test(String(err?.name)))throw err;}if(cached){stop(s);reused+=p.bytes;return;}
    const release=await budget.reserve(p.bytes,s);try{let bytes,rows;for(let attempt=0;;attempt++){try{bytes=await (load?load(p,s,progress):readBytes(rootFor(kind)+p.path,{signal:s,max:p.bytes,onBytes:progress,cache:attempt?'reload':'force-cache'}));stop(s);rows=await waitFor(verifyBytes(bytes,p,s),s,40000);break;}catch(e){active.delete(p.path);if(s.aborted||attempt>=1||!(/network|load failed|failed to fetch|タイムアウト|HTTP (408|500|502|504)\b|分割(?:容量|ハッシュ)不一致/i.test(error(e))))throw e;log(kind+'-pack','retry',0,classify(e));await waitFor(new Promise(r=>setTimeout(r,1000)),s,3000);}}
    received+=bytes.byteLength;active.delete(p.path);
    await commit(p,rows,s,()=>{pulse('保存中');emit();});stop(s);}finally{release();}
   },signal,()=>emit(),90000,300000);verified+=p.bytes;
  }catch(e){if(!signal?.aborted){errors.push({path:p.path,message:error(e)});log(kind+'-pack','failed',0,classify(e));if(/quota|保存上限|空き容量/i.test(String(e?.name)+' '+error(e)))halt=true;}}
  finally{active.delete(p.path);finished++;emit(true);}
  }};
  await Promise.all(Array.from({length:Math.min(jobs.length,Math.max(1,(root.CASTLE_DATA_ENGINE?.parallelism(parallel)??Math.min(4,parallel|0))))},worker));
  return {ok:!signal?.aborted&&!errors.length&&verified===total&&finished===jobs.length,finished,totalShards:jobs.length,verified,total,received,reused,errors};
 }
 async function json(store,key,signal){if(store.getJSON)return wait(store.getJSON(key,signal),signal,30000);const r=await wait(store.match(key),signal,15000);return r?await wait(r.json(),signal,15000):null;}
 async function write(store,key,value,signal){stop(signal);if(store.isPhotoKey?.(key)&&store.putJSON){await wait(store.putJSON(key,value,signal),signal,60000);stop(signal);return;}const raw=JSON.stringify(value);await wait(store.put(key,new Response(raw,{headers:{'Content-Type':'application/json'}})),signal,20000);stop(signal);const r=await wait(store.match(key),signal,15000);if(!r||await wait(r.text(),signal,15000)!==raw)throw Error('保存後の再読込不一致');stop(signal);}

 // Fixed-cell spatial index. Query results retain the source order, including map priority ties.
 function spatialIndex(rows,valid=r=>Number.isFinite(r.lon)&&Number.isFinite(r.lat),step=1){
  if(!Number.isFinite(step)||step<=0)throw Error('Invalid spatial cell size');
  const cells=new Map(),located=[],cell=v=>Math.floor(v/step),key=(x,y)=>x+','+y;
  for(let i=0;i<rows.length;i++){const r=rows[i];if(!valid(r)||!Number.isFinite(r.lon)||!Number.isFinite(r.lat))continue;located.push(i);const k=key(cell(r.lon),cell(r.lat)),a=cells.get(k);if(a)a.push(i);else cells.set(k,[i]);}
  const validBounds=b=>Array.isArray(b)&&b.length===4&&b.every(Number.isFinite)&&b[0]<=b[2]&&b[1]<=b[3];
  return {query(b){if(!validBounds(b))return located.map(i=>rows[i]);const [left,bottom,right,top]=b,l=cell(left),r=cell(right),s=cell(bottom),n=cell(top);let candidates;
   if((r-l+1)*(n-s+1)>=cells.size*1.5)candidates=located;else{candidates=[];for(let x=l;x<=r;x++)for(let y=s;y<=n;y++){const a=cells.get(key(x,y));if(a)for(const i of a)candidates.push(i);}candidates.sort((a,b)=>a-b);}
   return candidates.filter(i=>{const p=rows[i];return p.lon>=left&&p.lon<=right&&p.lat>=bottom&&p.lat<=top}).map(i=>rows[i]);}};
 }
 function memoText(build){const cache=new WeakMap();return row=>{if(cache.has(row))return cache.get(row);const s=build(row);cache.set(row,s);return s;};}

 const api={wait,bounded,runPlan,parseIndex,index,runShards,json,write,stop,verify,exclusive,log,readDiagnostics,classify,makeBudget,capacity:budget.inspect,reserve:budget.reserve,withCapacity:budget.withCapacity,spatialIndex,memoText};
 if(typeof module==='object'&&module.exports)module.exports=api;else root.CASTLE_OFFLINE_DOWNLOAD=api;
})(typeof window==='object'?window:globalThis);
