/* Independent offline download engine. Discovery is deliberately not part of this module. */
(function(root){'use strict';
 const BASE='https://raw.githubusercontent.com/NotBluetooth/castle-map-300/',MAX=8000000;
 const error=e=>String(e?.message||e).slice(0,180);
 function stop(signal){if(signal?.aborted)throw Error('中止');}
 function wait(promise,signal,ms=20000){return new Promise((resolve,reject)=>{let done=false,timer=null;const finish=(fn,v)=>{if(done)return;done=true;clearTimeout(timer);signal?.removeEventListener('abort',cancel);fn(v)};const cancel=()=>finish(reject,Error('中止'));Promise.resolve(promise).then(v=>finish(resolve,v),e=>finish(reject,e));if(signal?.aborted){cancel();return}signal?.addEventListener('abort',cancel,{once:true});timer=setTimeout(()=>finish(reject,Error('応答タイムアウト')),ms);});}
 function bounded(run,parent,report=()=>{},idle=120000,max=900000){return new Promise((resolve,reject)=>{const c=new AbortController();let finished=false,idleTimer=null,hardTimer=null;
  const finish=(fn,v)=>{if(finished)return;finished=true;clearTimeout(idleTimer);clearTimeout(hardTimer);parent?.removeEventListener('abort',cancel);c.abort();fn(v)};
  const cancel=()=>finish(reject,Error('中止')),reset=()=>{clearTimeout(idleTimer);idleTimer=setTimeout(()=>finish(reject,Error('通信・保存の進展がないため一時停止')),idle)};
  if(parent?.aborted){cancel();return}parent?.addEventListener('abort',cancel,{once:true});reset();hardTimer=setTimeout(()=>finish(reject,Error('処理時間の上限に到達。保存済みから再開できます')),max);
  Promise.resolve().then(()=>{stop(c.signal);return run(c.signal,(msg,detail)=>{if(finished)return;reset();report(msg,detail);});}).then(v=>finish(resolve,v),e=>finish(reject,e));
 });}
 async function runPlan(tasks,{signal,onState=()=>{}}={}){
  const ids=new Set();for(const t of tasks){if(!t.id||ids.has(t.id)||typeof t.run!=='function')throw Error('Invalid download plan');ids.add(t.id);}
  const rows=tasks.map(t=>({id:t.id,label:t.label||t.id,state:'waiting',status:'準備中'}));
  const emit=()=>{try{onState(rows.map(x=>({...x})));}catch(e){console.error('Download UI',e);}};
  emit();
  await Promise.all(tasks.map(async(t,i)=>{const row=rows[i];if(signal?.aborted){row.state='cancelled';row.status='中止';emit();return}
   row.state='running';row.status='確認中';emit();
   try{const result=await bounded(t.run,signal,(message,detail)=>{row.status=String(message||'取得中');if(detail&&typeof detail==='object')row.detail={...detail};emit()},t.idle||120000,t.max||900000);Object.assign(row,{...result,id:t.id,label:t.label||t.id,ok:!signal?.aborted&&result?.ok===true,state:signal?.aborted?'cancelled':result?.ok===true?'complete':'partial',status:result?.status||'結果未確認'});}
   catch(e){row.ok=false;row.state=signal?.aborted?'cancelled':'failed';row.status=(signal?.aborted?'中止：':'未完了：')+error(e)+'。保存済みは維持。';}emit();
  }));
  return {ok:!signal?.aborted&&rows.every(r=>r.ok===true),rows,completed:rows.filter(r=>r.ok===true).length,total:rows.length};
 }
 function rootFor(kind){if(!['photo','history'].includes(kind))throw Error('Unknown catalogue');return BASE+'castle-'+kind+'-packs-v1/';}
 function parseIndex(j){if(!j||j.schema!==1||!Array.isArray(j.packs)||j.packs.length>5000)throw Error('配信一覧が不正です');const seen=new Set();
  for(const p of j.packs){if(!p||!(/^[a-f0-9]{64}$/).test(p.sha256)||p.path!=='packs/'+p.sha256+'.json'||!Number.isSafeInteger(p.bytes)||p.bytes<2||p.bytes>MAX||!Array.isArray(p.ids)||p.ids.length<1||p.ids.length>150||p.ids.some(id=>typeof id!=='string'||!id||id.length>1000)||seen.has(p.path))throw Error('分割ファイル情報が不正です');seen.add(p.path);}
  return j;
 }
 async function readBytes(url,{signal,max,cache='force-cache',onBytes=()=>{},fetcher=fetch}){
  const r=await wait(fetcher(url,{signal,credentials:'omit',redirect:'error',cache}),signal,25000);if(!r.ok)throw Error('配信 HTTP '+r.status);if(Number(r.headers.get('content-length'))>max)throw Error('配信容量超過');let n=0;const chunks=[],reader=r.body?.getReader();
  if(!reader){const b=new Uint8Array(await wait(r.arrayBuffer(),signal,30000));if(b.length>max)throw Error('配信容量超過');onBytes(b.length);return b;}
  try{for(;;){stop(signal);const x=await wait(reader.read(),signal,25000);if(x.done)break;n+=x.value.byteLength;if(n>max)throw Error('配信容量超過');chunks.push(x.value);onBytes(n);}}
  finally{try{Promise.resolve(reader.cancel()).catch(()=>{})}catch{}try{reader.releaseLock()}catch{}}
  const bytes=new Uint8Array(n);let offset=0;for(const x of chunks){bytes.set(x,offset);offset+=x.length;}return bytes;
 }
 const decode=bytes=>JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
 async function index(kind,signal){return parseIndex(decode(await bounded(s=>readBytes(rootFor(kind)+'index.json',{signal:s,max:6000000,cache:'no-store'}),signal,()=>{},30000,60000)));}
 async function verify(bytes,p){if(bytes.byteLength!==p.bytes)throw Error('分割容量不一致');const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');if(hash!==p.sha256)throw Error('分割ハッシュ不一致');const rows=decode(bytes);if(!Array.isArray(rows)||rows.length>150)throw Error('分割レコード不正');return rows;}
 async function runShards(packs,{kind,signal,selected=()=>true,reuse=async()=>false,commit,report=()=>{},parallel=3,load,verifyBytes=verify,runBounded=bounded,waitFor=wait}){
  const jobs=packs.filter(p=>p.ids.some(selected)),total=jobs.reduce((n,p)=>n+p.bytes,0),active=new Map();let cursor=0,verified=0,received=0,reused=0,finished=0,halt=false,last=0;const errors=[];
  const emit=(force=false,message='分割を取得・検証中')=>{const now=Date.now();if(!force&&now-last<250)return;last=now;report(message,{finished,totalShards:jobs.length,verified,total,received:received+[...active.values()].reduce((n,v)=>n+v,0),reused,errors:errors.length});};
  emit(true,'配信一覧を確認済み');
  const worker=async()=>{while(!signal?.aborted&&!halt&&cursor<jobs.length){const p=jobs[cursor++];try{
   await runBounded(async(s,pulse)=>{const progress=n=>{active.set(p.path,n);pulse('受信中');emit();};let cached=false;try{cached=await reuse(p,s);}catch(err){stop(s);if(/quota/i.test(String(err?.name)))throw err;}if(cached){stop(s);reused+=p.bytes;return;}
    let bytes;for(let attempt=0;;attempt++){try{bytes=await (load?load(p,s,progress):readBytes(rootFor(kind)+p.path,{signal:s,max:p.bytes,onBytes:progress}));break;}catch(e){if(s.aborted||attempt>=1||!(/network|load failed|failed to fetch|タイムアウト|HTTP (408|500|502|504)\b/i.test(error(e))))throw e;await waitFor(new Promise(r=>setTimeout(r,1000)),s,3000);}}
    stop(s);const rows=await waitFor(verifyBytes(bytes,p),s,20000);received+=bytes.byteLength;active.delete(p.path);
    await commit(p,rows,s,()=>{pulse('保存中');emit();});stop(s);
   },signal,()=>emit(),90000,300000);verified+=p.bytes;
  }catch(e){if(!signal?.aborted){errors.push({path:p.path,message:error(e)});if(/quota|保存上限|空き容量/i.test(String(e?.name)+' '+error(e)))halt=true;}}
  finally{active.delete(p.path);finished++;emit(true);}
  }};
  await Promise.all(Array.from({length:Math.min(jobs.length,Math.max(1,Math.min(4,parallel|0)))},worker));
  return {ok:!signal?.aborted&&!errors.length&&verified===total&&finished===jobs.length,finished,totalShards:jobs.length,verified,total,received,reused,errors};
 }
 async function json(store,key,signal){const r=await wait(store.match(key),signal,15000);return r?await wait(r.json(),signal,15000):null;}
 async function write(store,key,value,signal){stop(signal);await wait(store.put(key,new Response(JSON.stringify(value),{headers:{'Content-Type':'application/json'}})),signal,20000);stop(signal);}
 const api={wait,bounded,runPlan,parseIndex,index,runShards,json,write,stop,verify};
 if(typeof module==='object'&&module.exports)module.exports=api;else root.CASTLE_OFFLINE_DOWNLOAD=api;
})(typeof window==='object'?window:globalThis);
