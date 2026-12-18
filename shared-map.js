/* Same-origin Japan atlas: explicit one-button install, immutable 8MiB parts.
   Ordinary app update and all saved-map reads remain network-free. */
(()=>{'use strict';
const VERSION='japan-compact-20261206-z13',RELEASE='4.1.37',CHUNK=8*1024*1024,MAX=650*1024*1024;
const check=(x,m)=>{if(!x)throw Error(m)};
function prepare(meta,packApi,lib){
 const m=lib.sourceInfo(meta?.manifest,packApi);
 check(meta.zoom===13&&meta.validation?.municipalRecords===1916&&meta.validation.prefectures===47&&meta.validation.missingCount===0&&/^[a-f0-9]{64}$/.test(meta.sha256),'全国地図の検証情報が不正です');
 check(m.datasetVersion===VERSION&&m.archive.schema==='protomaps'&&m.archive.bytes<=MAX&&m.archive.chunkSize===CHUNK&&m.source.license==='ODbL-1.0','全国地図の配布版が不正です');
 const bounds=m.packs[0].bounds;
 for(let i=0;i<m.packs.length;i++)check(m.packs[i].file==='map-japan-compact-20261206-'+String(i).padStart(3,'0')+'.bin'&&m.packs[i].bounds.every((v,j)=>v===bounds[j]),'全国地図の分割情報が不正です');
 return m
}
async function fetchPart(p,{fetcher=fetch,base=location.href,signal,timeout=90000,onBytes=()=>{}}={}){
 const ctl=new AbortController(),cancel=()=>ctl.abort(),timer=setTimeout(cancel,timeout);if(signal?.aborted)cancel();else signal?.addEventListener('abort',cancel,{once:true});try{
 onBytes(0);const url=new URL(p.file,base);check(url.protocol==='https:'&&url.origin===new URL(base).origin,'地図配布URLが不正です');
 // Protocol 1 worker explicitly permits this URL only for user-initiated acquisition.
 url.searchParams.set('offline-install',RELEASE);
 const r=await fetcher(url.href,{signal:ctl.signal,cache:'no-store',credentials:'same-origin',redirect:'error'});
 if(r.status!==200||!r.body?.getReader){try{await r.body?.cancel()}catch{}throw Error('全国地図を取得できません（HTTP '+r.status+'・'+p.id+'）')}
 // Content-Length describes the encoded HTTP representation, not the decoded
 // Fetch body. GitHub Pages sends gzip (including incompressible chunks).
 // The bounded decoded-byte count and SHA-256 are authoritative.
 const rd=r.body.getReader(),parts=[];let received=0;
 try{for(;;){const x=await rd.read();if(x.done)break;received+=x.value.byteLength;check(received<=p.bytes,'展開後の地図データ容量超過：'+p.id);parts.push(x.value);onBytes(received)}}
 finally{try{await rd.cancel()}catch{}}
 check(received===p.bytes,'地図データ容量不一致：'+p.id+'（受信 '+received+' / 必要 '+p.bytes+' バイト）');
 return new Blob(parts,{type:'application/octet-stream'})
 }catch(e){if(ctl.signal.aborted&&!signal?.aborted)throw Error('全国地図の通信タイムアウト：'+p.id);throw e;}finally{clearTimeout(timer);signal?.removeEventListener('abort',cancel);}
}
// Retry interrupted transport only; keep hash, size and same-origin checks strict.
async function retryMapPart(p,options,stop=()=>{},wait=(ms,s)=>new Promise((resolve,reject)=>{if(s?.aborted){reject(Error('中止'));return;}const cancel=()=>{clearTimeout(timer);reject(Error('中止'));};const timer=setTimeout(()=>{s?.removeEventListener('abort',cancel);resolve()},ms);s?.addEventListener('abort',cancel,{once:true})})){
 for(let i=0;;i++){
  stop();
  try{return await fetchPart(p,options)}
  catch(e){stop();const message=String(e?.message||e);if(i>=2||options.signal?.aborted||(!/HTTP (408|500|502|503|504)\b|network|load failed|failed to fetch|接続|通信タイムアウト|展開後の地図データ容量不一致|地図データ容量不一致/i.test(message)&&!(e instanceof TypeError)))throw e;await wait(2000*2**i,options.signal);}
 }
}
async function install(meta,{adapter,packApi,lib,Archive,estimate,signal,onProgress=()=>{},allowed=()=>true,fetcher,base}){
 const m=prepare(meta,packApi,lib),total=m.archive.bytes;
 const stop=()=>check(!signal?.aborted&&allowed(),'通信を中止しました。再度ボタンを押すと再開できます');
 let reused=0,committed=0,lastPaint=0;const inFlight=new Map();const emit=(force=false)=>{const now=Date.now();if(!force&&now-lastPaint<250)return;lastPaint=now;const incoming=[...inFlight.values()].reduce((n,v)=>n+v,0);onProgress({phase:'download',loaded:Math.min(total,reused+committed),received:Math.min(total,reused+committed+incoming),total})};
 // Validate the complete stored archive before atomically replacing the active pointer.
 const facade={...adapter,activate:async(old,next)=>{
  stop();const blob=lib.virtualBlob(next,adapter,packApi);
  try{const a=await new Archive(blob).init();check(a.schema==='protomaps'&&a.h.max===13&&a.h.bounds.every((v,i)=>Math.abs(v-next.packs[0].bounds[i])<=1e-7),'保存した全国地図の範囲または形式が違います');stop();return await adapter.activate(old,next)}
  finally{blob.release()}
 }};
 stop();onProgress({phase:'check',loaded:0,total});
 const result=await packApi.store(facade,{estimate}).install(m,{signal,parallel:3,
 onInspect:v=>{stop();reused=v.reusedBytes;onProgress({phase:'check',loaded:reused,total})},
 load:async p=>{stop();const b=await retryMapPart(p,{signal,fetcher,base,onBytes:n=>{inFlight.set(p.id,n);emit();}},stop);stop();return b},
 onProgress:v=>{inFlight.delete(v.id);committed=v.downloaded;emit(true)},
 onVerify:v=>onProgress({phase:'verify',loaded:v.bytes,total})});
 onProgress({phase:'complete',loaded:total,total});
 return result
}
function isKnown(version){return version===VERSION||version==='japan-20261206'}
const api={VERSION,RELEASE,prepare,fetchPart,install,isKnown};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
if(typeof window!=='undefined')window.OFFLINE_COMPACT_MAP=api;
})();

/* ODbL 1.0. OpenStreetMap contributors / Protomaps / Natural Earth. */
window.OFFLINE_COMPACT_META={"manifest":{"schemaVersion":1,"datasetVersion":"japan-compact-20261206-z13","source":{"attribution":"OpenStreetMap contributors / Protomaps / Natural Earth","license":"ODbL-1.0"},"archive":{"bytes":573505015,"chunkSize":8388608,"name":"日本全国軽量地図（2026-12-06、最大z13）","schema":"protomaps"},"packs":[{"id":"part-0","file":"map-japan-compact-20261206-000.bin","bytes":8388608,"sha256":"54e5bc300be2d79987ac6a2ea1c24c0e1af4ebe52366c73702d38fb94a6d8d13","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-1","file":"map-japan-compact-20261206-001.bin","bytes":8388608,"sha256":"a74b6cfe01d484779459eec3ef858f404d49f65ac543468b3e7d17fddd1651a6","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-2","file":"map-japan-compact-20261206-002.bin","bytes":8388608,"sha256":"2419882eaf4e297c7329783cd3eb30b946d3bfceca8b41301df908c0590a32c2","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-3","file":"map-japan-compact-20261206-003.bin","bytes":8388608,"sha256":"856822b85ed6fc5201a3abc0d0a94617dbeeefd8c052c5fd3ff912fc4fca3cf4","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-4","file":"map-japan-compact-20261206-004.bin","bytes":8388608,"sha256":"9f0593abf558ba89de9bf3635a04fa61c2890406a0dfb1ebd9e13a35caf3d7ff","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-5","file":"map-japan-compact-20261206-005.bin","bytes":8388608,"sha256":"4e191db5bc00aa73dc3316526c9186246eec0799cb06398d493b72db5b76b522","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-6","file":"map-japan-compact-20261206-006.bin","bytes":8388608,"sha256":"95bc9938ae93f484283728f05ad8285cbd68c490074d7e05ca698ca2c457db94","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-7","file":"map-japan-compact-20261206-007.bin","bytes":8388608,"sha256":"57b697f54ca7da0d9267652f7e065d1467aeb4dd4fab2a60b876bf80d952da05","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-8","file":"map-japan-compact-20261206-008.bin","bytes":8388608,"sha256":"72705b9e42926c51b4335267f964477c2e560f2f7b9ca76b0e6321c7da29b62c","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-9","file":"map-japan-compact-20261206-009.bin","bytes":8388608,"sha256":"89803a5ef9dd2bbaae4d9afdd051794b3eb475263657b941e278ff66e8c60bc7","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-10","file":"map-japan-compact-20261206-010.bin","bytes":8388608,"sha256":"42f43021dffa2a71f26b71578c4998b109000bcb49208633e5a9fc4e528f400f","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-11","file":"map-japan-compact-20261206-011.bin","bytes":8388608,"sha256":"8a3dc6ca750dee62197c5a6b704250d318c8b949c89d9fe8e9f3439be59b6650","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-12","file":"map-japan-compact-20261206-012.bin","bytes":8388608,"sha256":"1f5f394bedda952cba6c4500ea5916c2783c8cac1454798c2fb969681702e96d","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-13","file":"map-japan-compact-20261206-013.bin","bytes":8388608,"sha256":"a302cc9fbc19549b4e1b6ee3e5df0e29fba66da23b997d860ac491f52928f691","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-14","file":"map-japan-compact-20261206-014.bin","bytes":8388608,"sha256":"6cb0706b785c3e0cff038ccda06e10e39b41238719539ba6b6b4cf17196e7c7d","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-15","file":"map-japan-compact-20261206-015.bin","bytes":8388608,"sha256":"822c5c45d3fe4106d5b8a6606d32c63c3b5250b69f5fdbaf1c56bf419a2a1dca","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-16","file":"map-japan-compact-20261206-016.bin","bytes":8388608,"sha256":"e580d5bb43153de3ef63106a8c8067137928375e921d5e9603b985ef6deaa414","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-17","file":"map-japan-compact-20261206-017.bin","bytes":8388608,"sha256":"e25093a53a5aa5478cdc0f80f61eed317725d23dacc523fd2039c2ac61070ab0","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-18","file":"map-japan-compact-20261206-018.bin","bytes":8388608,"sha256":"4b76ec9bd07e458e0e29fbc763bb3afc74ffe370b782edbe7fe5bd9c2591922c","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-19","file":"map-japan-compact-20261206-019.bin","bytes":8388608,"sha256":"3ef89768ff828909603d459553ecd0ac0b2238da370a741db48d764d5d20aaf6","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-20","file":"map-japan-compact-20261206-020.bin","bytes":8388608,"sha256":"8e54c062eb82f5cd4905949864b123b58eef4cc796e7b937e6fb656a947ec9e9","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-21","file":"map-japan-compact-20261206-021.bin","bytes":8388608,"sha256":"48148a7b78cd05f17c0be224650e92b7d81f3677f815d96bf3ec13318822aa9d","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-22","file":"map-japan-compact-20261206-022.bin","bytes":8388608,"sha256":"a9e24e5985459eda128cd761af5d4b30b2df524c0b60fc41b48d7df3f47bf79a","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-23","file":"map-japan-compact-20261206-023.bin","bytes":8388608,"sha256":"a231ec529f45c63d27dfdc0ac4179ac01b6f0006ca5a2a606ad81c4a39ed3d3f","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-24","file":"map-japan-compact-20261206-024.bin","bytes":8388608,"sha256":"1dd77a67a7ad24dee7ea90a489f6c2d42e8d99359f827a92d28b293a141e5d71","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-25","file":"map-japan-compact-20261206-025.bin","bytes":8388608,"sha256":"dbeb47178808ed6dbb6cf23ea1f06e9870c145838ca6db76db13fd726a58bb7d","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-26","file":"map-japan-compact-20261206-026.bin","bytes":8388608,"sha256":"802c9998d608a1cafda6492e44cdc396f3cd3e73cef8255dd513cfa7df71ce00","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-27","file":"map-japan-compact-20261206-027.bin","bytes":8388608,"sha256":"54396ce3718e93f1aaefdc887522f9797103bcf45078219f8085b3062b76e71c","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-28","file":"map-japan-compact-20261206-028.bin","bytes":8388608,"sha256":"f27953a200361a7146ef5304d782ba4e71f73665d4030f3075328132749a9dac","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-29","file":"map-japan-compact-20261206-029.bin","bytes":8388608,"sha256":"f4531a6f60bee5ee9c0e016632dfd59ab0ab1be6f32569fc2241fc1482de56e7","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-30","file":"map-japan-compact-20261206-030.bin","bytes":8388608,"sha256":"57985ce5c84d19df8c28af615b7af578910427134fb1dc1c9381056042567356","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-31","file":"map-japan-compact-20261206-031.bin","bytes":8388608,"sha256":"449bc553fdda234f5d4d192d8188ad87bfc797058593676b1314d1d0c95b668b","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-32","file":"map-japan-compact-20261206-032.bin","bytes":8388608,"sha256":"404628d141c8e63ce5351f852cb1dc39a28d584bd2a2c408130350dad3da75a1","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-33","file":"map-japan-compact-20261206-033.bin","bytes":8388608,"sha256":"7b129a5ad6425e5e29b0b21811dbbacfba568026f1338a8e53de7b35672f6852","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-34","file":"map-japan-compact-20261206-034.bin","bytes":8388608,"sha256":"b9c1d17404d28f034ce8dafda345a333de952865359a85f84df322fdbeac7aab","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-35","file":"map-japan-compact-20261206-035.bin","bytes":8388608,"sha256":"667d25a097c688d587a2b128d6ff662b16beafbefd188a93d388705ab5cfbf8f","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-36","file":"map-japan-compact-20261206-036.bin","bytes":8388608,"sha256":"1f99d2cda6fe2e868002f36865fae375b32ea21906cc1c7e1900a18390a09dd4","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-37","file":"map-japan-compact-20261206-037.bin","bytes":8388608,"sha256":"d65336c1f10bbb71e8f586a24f91262d1956ff69bf73b8c6a34faa953e007527","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-38","file":"map-japan-compact-20261206-038.bin","bytes":8388608,"sha256":"4459433f9fefb090520edfe87bac40496bdf306cc79fd79ba7ee2294eddec53a","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-39","file":"map-japan-compact-20261206-039.bin","bytes":8388608,"sha256":"06b8ca9fcf011210724084bc3f213da6d4c113a7b527acfa23fa62e16add4577","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-40","file":"map-japan-compact-20261206-040.bin","bytes":8388608,"sha256":"bb715163f4d3b147d29a7cc45cc5021b40fb835b664a3d6aeb2f290c21584647","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-41","file":"map-japan-compact-20261206-041.bin","bytes":8388608,"sha256":"ce28f2a76db31c8dc6e6325376acbc61150279e20081813f04c4a9b72beb6f4f","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-42","file":"map-japan-compact-20261206-042.bin","bytes":8388608,"sha256":"6d110279a2569b4d12f77fd9a16018f9cea6477d3b9aa4d4286dd4af30505d1c","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-43","file":"map-japan-compact-20261206-043.bin","bytes":8388608,"sha256":"d6521130d9272bba9acdf9fb744c5f6576035d59e5868f52affda97f92e7e645","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-44","file":"map-japan-compact-20261206-044.bin","bytes":8388608,"sha256":"2ab0da05825e9a54f9073de1bf85d9ecf9ed550f73ef2b07b2051d583dc8404a","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-45","file":"map-japan-compact-20261206-045.bin","bytes":8388608,"sha256":"f1a0442047b31f9cf79926c0c799b531e87373c8da777880e6edd0f6873b8e0d","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-46","file":"map-japan-compact-20261206-046.bin","bytes":8388608,"sha256":"21119e839320b01f51172957db0c38891b46fc360595adac90c1bdd8b0ff46a2","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-47","file":"map-japan-compact-20261206-047.bin","bytes":8388608,"sha256":"af5dc970996c14083269fc72380ae3c38b3f67b09ddaef968f06c0691a476fab","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-48","file":"map-japan-compact-20261206-048.bin","bytes":8388608,"sha256":"f15a8d8c5a167a0f70562f557f7ac1b9e480944b3c0b939c1931927096688e78","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-49","file":"map-japan-compact-20261206-049.bin","bytes":8388608,"sha256":"1201c235ce324019cad1fc65e88ce6aeacf048354ef67c33d396dae1710f727b","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-50","file":"map-japan-compact-20261206-050.bin","bytes":8388608,"sha256":"ee171a4b2579eb7c14d7d6c9c647f411444f4cd36aacadbbfa6b76ff5fb77de2","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-51","file":"map-japan-compact-20261206-051.bin","bytes":8388608,"sha256":"ed5939cd83239c251c74c75c3893835bd27e535abc538da1060162c1b04793df","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-52","file":"map-japan-compact-20261206-052.bin","bytes":8388608,"sha256":"bc08c2c4a7a167f6fdbfb8ca3b1259b1fe920af318d74aba9cb45f80715cdf6a","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-53","file":"map-japan-compact-20261206-053.bin","bytes":8388608,"sha256":"fc447f7d890dcf9c4b0366cc730fc7b07a4ca8af1d89ee9148093b0d1052f71f","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-54","file":"map-japan-compact-20261206-054.bin","bytes":8388608,"sha256":"1e7282fcc91b81ad2255de8887e422af561f89981a6d6c1f712db0a9d5a1944b","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-55","file":"map-japan-compact-20261206-055.bin","bytes":8388608,"sha256":"b8afe01b759a593e9d35176c0cba36b50c7febd2d85a07f297bdc0a1c62a1a93","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-56","file":"map-japan-compact-20261206-056.bin","bytes":8388608,"sha256":"bb56565ad8627f0f4224a7a15b3ba2840bd9d32b443666801e324ab7a23967f0","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-57","file":"map-japan-compact-20261206-057.bin","bytes":8388608,"sha256":"c4e129effa380766c09f914766a6971bd53cefd7b0d64b8487197ee0c1592870","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-58","file":"map-japan-compact-20261206-058.bin","bytes":8388608,"sha256":"3070a6ce7e7d6f95918cee6c903aa01729361f10707583ea93f170c39a27fe61","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-59","file":"map-japan-compact-20261206-059.bin","bytes":8388608,"sha256":"ae7dceee43c8455bcce2428dbb261216008745875823e99b3225d3b4813b13ab","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-60","file":"map-japan-compact-20261206-060.bin","bytes":8388608,"sha256":"45bee0cb2bac1e2b20304b9887abf1ba461416c9b480066b1d91056d359c71bc","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-61","file":"map-japan-compact-20261206-061.bin","bytes":8388608,"sha256":"d47edf3893db497ee3f2427fa1121a333b9e08bc7c97871aa4b4f4188fd2a52f","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-62","file":"map-japan-compact-20261206-062.bin","bytes":8388608,"sha256":"e0dd2cb69ea609b5f426d2c35bd10b945f31388b4196bdcd6cb46c3807a1bd09","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-63","file":"map-japan-compact-20261206-063.bin","bytes":8388608,"sha256":"794579b5983d713b66fca851973fabc400020d4a9e6db221512b41e744298853","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-64","file":"map-japan-compact-20261206-064.bin","bytes":8388608,"sha256":"f43196bdae2b202e61b7718788ef88c2986c7f0088135a6d6fc030dd78ee0f00","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-65","file":"map-japan-compact-20261206-065.bin","bytes":8388608,"sha256":"e4cd8bf3667302a6ec6f1f48ffee60a834145b6a29106f6d4d127ce670312c14","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-66","file":"map-japan-compact-20261206-066.bin","bytes":8388608,"sha256":"721368241a5fef298030d04e0c8aba2c8ce5dab2a077b60c13e50b048ad67ce2","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-67","file":"map-japan-compact-20261206-067.bin","bytes":8388608,"sha256":"48163241e5d0ae41f377c94e839edf9a0c911c1504f85a1d50909416104e8791","bounds":[122.5607,20.08228,154.4709,45.8153999]},{"id":"part-68","file":"map-japan-compact-20261206-068.bin","bytes":3079671,"sha256":"390fca6c4dabc1f68df80588b2791b55c5a8b8bc093faa90d5c0526cf74d7f3b","bounds":[122.5607,20.08228,154.4709,45.8153999]}]},"sha256":"db9da45f036d6d5ddc6d67460a8cdb1df67bd6fa2a69554f0d385ec373f586a1","zoom":13,"validation":{"municipalRecords":1916,"prefectures":47,"distinctTiles":1806,"missingCount":0}};


/* Reused from OFFLINE: map-inflate393.js. */
!function(e){if("object"==typeof exports&&"undefined"!=typeof module)module.exports=e();else if("function"==typeof define&&define.amd)define([],e);else{("undefined"!=typeof window?window:"undefined"!=typeof global?global:"undefined"!=typeof self?self:this).pako=e()}}(function(){return function r(o,s,f){function l(t,e){if(!s[t]){if(!o[t]){var i="function"==typeof require&&require;if(!e&&i)return i(t,!0);if(d)return d(t,!0);var n=new Error("Cannot find module '"+t+"'");throw n.code="MODULE_NOT_FOUND",n}var a=s[t]={exports:{}};o[t][0].call(a.exports,function(e){return l(o[t][1][e]||e)},a,a.exports,r,o,s,f)}return s[t].exports}for(var d="function"==typeof require&&require,e=0;e<f.length;e++)l(f[e]);return l}({1:[function(e,t,i){"use strict";var n="undefined"!=typeof Uint8Array&&"undefined"!=typeof Uint16Array&&"undefined"!=typeof Int32Array;i.assign=function(e){for(var t,i,n=Array.prototype.slice.call(arguments,1);n.length;){var a=n.shift();if(a){if("object"!=typeof a)throw new TypeError(a+"must be non-object");for(var r in a)t=a,i=r,Object.prototype.hasOwnProperty.call(t,i)&&(e[r]=a[r])}}return e},i.shrinkBuf=function(e,t){return e.length===t?e:e.subarray?e.subarray(0,t):(e.length=t,e)};var a={arraySet:function(e,t,i,n,a){if(t.subarray&&e.subarray)e.set(t.subarray(i,i+n),a);else for(var r=0;r<n;r++)e[a+r]=t[i+r]},flattenChunks:function(e){var t,i,n,a,r,o;for(t=n=0,i=e.length;t<i;t++)n+=e[t].length;for(o=new Uint8Array(n),t=a=0,i=e.length;t<i;t++)r=e[t],o.set(r,a),a+=r.length;return o}},r={arraySet:function(e,t,i,n,a){for(var r=0;r<n;r++)e[a+r]=t[i+r]},flattenChunks:function(e){return[].concat.apply([],e)}};i.setTyped=function(e){e?(i.Buf8=Uint8Array,i.Buf16=Uint16Array,i.Buf32=Int32Array,i.assign(i,a)):(i.Buf8=Array,i.Buf16=Array,i.Buf32=Array,i.assign(i,r))},i.setTyped(n)},{}],2:[function(e,t,i){"use strict";var f=e("./common"),a=!0,r=!0;try{String.fromCharCode.apply(null,[0])}catch(e){a=!1}try{String.fromCharCode.apply(null,new Uint8Array(1))}catch(e){r=!1}for(var l=new f.Buf8(256),n=0;n<256;n++)l[n]=252<=n?6:248<=n?5:240<=n?4:224<=n?3:192<=n?2:1;function d(e,t){if(t<65534&&(e.subarray&&r||!e.subarray&&a))return String.fromCharCode.apply(null,f.shrinkBuf(e,t));for(var i="",n=0;n<t;n++)i+=String.fromCharCode(e[n]);return i}l[254]=l[254]=1,i.string2buf=function(e){var t,i,n,a,r,o=e.length,s=0;for(a=0;a<o;a++)55296==(64512&(i=e.charCodeAt(a)))&&a+1<o&&56320==(64512&(n=e.charCodeAt(a+1)))&&(i=65536+(i-55296<<10)+(n-56320),a++),s+=i<128?1:i<2048?2:i<65536?3:4;for(t=new f.Buf8(s),a=r=0;r<s;a++)55296==(64512&(i=e.charCodeAt(a)))&&a+1<o&&56320==(64512&(n=e.charCodeAt(a+1)))&&(i=65536+(i-55296<<10)+(n-56320),a++),i<128?t[r++]=i:(i<2048?t[r++]=192|i>>>6:(i<65536?t[r++]=224|i>>>12:(t[r++]=240|i>>>18,t[r++]=128|i>>>12&63),t[r++]=128|i>>>6&63),t[r++]=128|63&i);return t},i.buf2binstring=function(e){return d(e,e.length)},i.binstring2buf=function(e){for(var t=new f.Buf8(e.length),i=0,n=t.length;i<n;i++)t[i]=e.charCodeAt(i);return t},i.buf2string=function(e,t){var i,n,a,r,o=t||e.length,s=new Array(2*o);for(i=n=0;i<o;)if((a=e[i++])<128)s[n++]=a;else if(4<(r=l[a]))s[n++]=65533,i+=r-1;else{for(a&=2===r?31:3===r?15:7;1<r&&i<o;)a=a<<6|63&e[i++],r--;1<r?s[n++]=65533:a<65536?s[n++]=a:(a-=65536,s[n++]=55296|a>>10&1023,s[n++]=56320|1023&a)}return d(s,n)},i.utf8border=function(e,t){var i;for((t=t||e.length)>e.length&&(t=e.length),i=t-1;0<=i&&128==(192&e[i]);)i--;return i<0?t:0===i?t:i+l[e[i]]>t?i:t}},{"./common":1}],3:[function(e,t,i){"use strict";t.exports=function(e,t,i,n){for(var a=65535&e|0,r=e>>>16&65535|0,o=0;0!==i;){for(i-=o=2e3<i?2e3:i;r=r+(a=a+t[n++]|0)|0,--o;);a%=65521,r%=65521}return a|r<<16|0}},{}],4:[function(e,t,i){"use strict";t.exports={Z_NO_FLUSH:0,Z_PARTIAL_FLUSH:1,Z_SYNC_FLUSH:2,Z_FULL_FLUSH:3,Z_FINISH:4,Z_BLOCK:5,Z_TREES:6,Z_OK:0,Z_STREAM_END:1,Z_NEED_DICT:2,Z_ERRNO:-1,Z_STREAM_ERROR:-2,Z_DATA_ERROR:-3,Z_BUF_ERROR:-5,Z_NO_COMPRESSION:0,Z_BEST_SPEED:1,Z_BEST_COMPRESSION:9,Z_DEFAULT_COMPRESSION:-1,Z_FILTERED:1,Z_HUFFMAN_ONLY:2,Z_RLE:3,Z_FIXED:4,Z_DEFAULT_STRATEGY:0,Z_BINARY:0,Z_TEXT:1,Z_UNKNOWN:2,Z_DEFLATED:8}},{}],5:[function(e,t,i){"use strict";var s=function(){for(var e,t=[],i=0;i<256;i++){e=i;for(var n=0;n<8;n++)e=1&e?3988292384^e>>>1:e>>>1;t[i]=e}return t}();t.exports=function(e,t,i,n){var a=s,r=n+i;e^=-1;for(var o=n;o<r;o++)e=e>>>8^a[255&(e^t[o])];return-1^e}},{}],6:[function(e,t,i){"use strict";t.exports=function(){this.text=0,this.time=0,this.xflags=0,this.os=0,this.extra=null,this.extra_len=0,this.name="",this.comment="",this.hcrc=0,this.done=!1}},{}],7:[function(e,t,i){"use strict";t.exports=function(e,t){var i,n,a,r,o,s,f,l,d,c,u,h,b,m,w,k,_,g,v,p,x,y,S,E,Z;i=e.state,n=e.next_in,E=e.input,a=n+(e.avail_in-5),r=e.next_out,Z=e.output,o=r-(t-e.avail_out),s=r+(e.avail_out-257),f=i.dmax,l=i.wsize,d=i.whave,c=i.wnext,u=i.window,h=i.hold,b=i.bits,m=i.lencode,w=i.distcode,k=(1<<i.lenbits)-1,_=(1<<i.distbits)-1;e:do{b<15&&(h+=E[n++]<<b,b+=8,h+=E[n++]<<b,b+=8),g=m[h&k];t:for(;;){if(h>>>=v=g>>>24,b-=v,0===(v=g>>>16&255))Z[r++]=65535&g;else{if(!(16&v)){if(0==(64&v)){g=m[(65535&g)+(h&(1<<v)-1)];continue t}if(32&v){i.mode=12;break e}e.msg="invalid literal/length code",i.mode=30;break e}p=65535&g,(v&=15)&&(b<v&&(h+=E[n++]<<b,b+=8),p+=h&(1<<v)-1,h>>>=v,b-=v),b<15&&(h+=E[n++]<<b,b+=8,h+=E[n++]<<b,b+=8),g=w[h&_];i:for(;;){if(h>>>=v=g>>>24,b-=v,!(16&(v=g>>>16&255))){if(0==(64&v)){g=w[(65535&g)+(h&(1<<v)-1)];continue i}e.msg="invalid distance code",i.mode=30;break e}if(x=65535&g,b<(v&=15)&&(h+=E[n++]<<b,(b+=8)<v&&(h+=E[n++]<<b,b+=8)),f<(x+=h&(1<<v)-1)){e.msg="invalid distance too far back",i.mode=30;break e}if(h>>>=v,b-=v,(v=r-o)<x){if(d<(v=x-v)&&i.sane){e.msg="invalid distance too far back",i.mode=30;break e}if(S=u,(y=0)===c){if(y+=l-v,v<p){for(p-=v;Z[r++]=u[y++],--v;);y=r-x,S=Z}}else if(c<v){if(y+=l+c-v,(v-=c)<p){for(p-=v;Z[r++]=u[y++],--v;);if(y=0,c<p){for(p-=v=c;Z[r++]=u[y++],--v;);y=r-x,S=Z}}}else if(y+=c-v,v<p){for(p-=v;Z[r++]=u[y++],--v;);y=r-x,S=Z}for(;2<p;)Z[r++]=S[y++],Z[r++]=S[y++],Z[r++]=S[y++],p-=3;p&&(Z[r++]=S[y++],1<p&&(Z[r++]=S[y++]))}else{for(y=r-x;Z[r++]=Z[y++],Z[r++]=Z[y++],Z[r++]=Z[y++],2<(p-=3););p&&(Z[r++]=Z[y++],1<p&&(Z[r++]=Z[y++]))}break}}break}}while(n<a&&r<s);n-=p=b>>3,h&=(1<<(b-=p<<3))-1,e.next_in=n,e.next_out=r,e.avail_in=n<a?a-n+5:5-(n-a),e.avail_out=r<s?s-r+257:257-(r-s),i.hold=h,i.bits=b}},{}],8:[function(e,t,i){"use strict";var z=e("../utils/common"),R=e("./adler32"),N=e("./crc32"),O=e("./inffast"),C=e("./inftrees"),I=1,D=2,T=0,U=-2,F=1,n=852,a=592;function L(e){return(e>>>24&255)+(e>>>8&65280)+((65280&e)<<8)+((255&e)<<24)}function r(){this.mode=0,this.last=!1,this.wrap=0,this.havedict=!1,this.flags=0,this.dmax=0,this.check=0,this.total=0,this.head=null,this.wbits=0,this.wsize=0,this.whave=0,this.wnext=0,this.window=null,this.hold=0,this.bits=0,this.length=0,this.offset=0,this.extra=0,this.lencode=null,this.distcode=null,this.lenbits=0,this.distbits=0,this.ncode=0,this.nlen=0,this.ndist=0,this.have=0,this.next=null,this.lens=new z.Buf16(320),this.work=new z.Buf16(288),this.lendyn=null,this.distdyn=null,this.sane=0,this.back=0,this.was=0}function o(e){var t;return e&&e.state?(t=e.state,e.total_in=e.total_out=t.total=0,e.msg="",t.wrap&&(e.adler=1&t.wrap),t.mode=F,t.last=0,t.havedict=0,t.dmax=32768,t.head=null,t.hold=0,t.bits=0,t.lencode=t.lendyn=new z.Buf32(n),t.distcode=t.distdyn=new z.Buf32(a),t.sane=1,t.back=-1,T):U}function s(e){var t;return e&&e.state?((t=e.state).wsize=0,t.whave=0,t.wnext=0,o(e)):U}function f(e,t){var i,n;return e&&e.state?(n=e.state,t<0?(i=0,t=-t):(i=1+(t>>4),t<48&&(t&=15)),t&&(t<8||15<t)?U:(null!==n.window&&n.wbits!==t&&(n.window=null),n.wrap=i,n.wbits=t,s(e))):U}function l(e,t){var i,n;return e?(n=new r,(e.state=n).window=null,(i=f(e,t))!==T&&(e.state=null),i):U}var d,c,u=!0;function H(e){if(u){var t;for(d=new z.Buf32(512),c=new z.Buf32(32),t=0;t<144;)e.lens[t++]=8;for(;t<256;)e.lens[t++]=9;for(;t<280;)e.lens[t++]=7;for(;t<288;)e.lens[t++]=8;for(C(I,e.lens,0,288,d,0,e.work,{bits:9}),t=0;t<32;)e.lens[t++]=5;C(D,e.lens,0,32,c,0,e.work,{bits:5}),u=!1}e.lencode=d,e.lenbits=9,e.distcode=c,e.distbits=5}function j(e,t,i,n){var a,r=e.state;return null===r.window&&(r.wsize=1<<r.wbits,r.wnext=0,r.whave=0,r.window=new z.Buf8(r.wsize)),n>=r.wsize?(z.arraySet(r.window,t,i-r.wsize,r.wsize,0),r.wnext=0,r.whave=r.wsize):(n<(a=r.wsize-r.wnext)&&(a=n),z.arraySet(r.window,t,i-n,a,r.wnext),(n-=a)?(z.arraySet(r.window,t,i-n,n,0),r.wnext=n,r.whave=r.wsize):(r.wnext+=a,r.wnext===r.wsize&&(r.wnext=0),r.whave<r.wsize&&(r.whave+=a))),0}i.inflateReset=s,i.inflateReset2=f,i.inflateResetKeep=o,i.inflateInit=function(e){return l(e,15)},i.inflateInit2=l,i.inflate=function(e,t){var i,n,a,r,o,s,f,l,d,c,u,h,b,m,w,k,_,g,v,p,x,y,S,E,Z=0,B=new z.Buf8(4),A=[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15];if(!e||!e.state||!e.output||!e.input&&0!==e.avail_in)return U;12===(i=e.state).mode&&(i.mode=13),o=e.next_out,a=e.output,f=e.avail_out,r=e.next_in,n=e.input,s=e.avail_in,l=i.hold,d=i.bits,c=s,u=f,y=T;e:for(;;)switch(i.mode){case F:if(0===i.wrap){i.mode=13;break}for(;d<16;){if(0===s)break e;s--,l+=n[r++]<<d,d+=8}if(2&i.wrap&&35615===l){B[i.check=0]=255&l,B[1]=l>>>8&255,i.check=N(i.check,B,2,0),d=l=0,i.mode=2;break}if(i.flags=0,i.head&&(i.head.done=!1),!(1&i.wrap)||(((255&l)<<8)+(l>>8))%31){e.msg="incorrect header check",i.mode=30;break}if(8!=(15&l)){e.msg="unknown compression method",i.mode=30;break}if(d-=4,x=8+(15&(l>>>=4)),0===i.wbits)i.wbits=x;else if(x>i.wbits){e.msg="invalid window size",i.mode=30;break}i.dmax=1<<x,e.adler=i.check=1,i.mode=512&l?10:12,d=l=0;break;case 2:for(;d<16;){if(0===s)break e;s--,l+=n[r++]<<d,d+=8}if(i.flags=l,8!=(255&i.flags)){e.msg="unknown compression method",i.mode=30;break}if(57344&i.flags){e.msg="unknown header flags set",i.mode=30;break}i.head&&(i.head.text=l>>8&1),512&i.flags&&(B[0]=255&l,B[1]=l>>>8&255,i.check=N(i.check,B,2,0)),d=l=0,i.mode=3;case 3:for(;d<32;){if(0===s)break e;s--,l+=n[r++]<<d,d+=8}i.head&&(i.head.time=l),512&i.flags&&(B[0]=255&l,B[1]=l>>>8&255,B[2]=l>>>16&255,B[3]=l>>>24&255,i.check=N(i.check,B,4,0)),d=l=0,i.mode=4;case 4:for(;d<16;){if(0===s)break e;s--,l+=n[r++]<<d,d+=8}i.head&&(i.head.xflags=255&l,i.head.os=l>>8),512&i.flags&&(B[0]=255&l,B[1]=l>>>8&255,i.check=N(i.check,B,2,0)),d=l=0,i.mode=5;case 5:if(1024&i.flags){for(;d<16;){if(0===s)break e;s--,l+=n[r++]<<d,d+=8}i.length=l,i.head&&(i.head.extra_len=l),512&i.flags&&(B[0]=255&l,B[1]=l>>>8&255,i.check=N(i.check,B,2,0)),d=l=0}else i.head&&(i.head.extra=null);i.mode=6;case 6:if(1024&i.flags&&(s<(h=i.length)&&(h=s),h&&(i.head&&(x=i.head.extra_len-i.length,i.head.extra||(i.head.extra=new Array(i.head.extra_len)),z.arraySet(i.head.extra,n,r,h,x)),512&i.flags&&(i.check=N(i.check,n,h,r)),s-=h,r+=h,i.length-=h),i.length))break e;i.length=0,i.mode=7;case 7:if(2048&i.flags){if(0===s)break e;for(h=0;x=n[r+h++],i.head&&x&&i.length<65536&&(i.head.name+=String.fromCharCode(x)),x&&h<s;);if(512&i.flags&&(i.check=N(i.check,n,h,r)),s-=h,r+=h,x)break e}else i.head&&(i.head.name=null);i.length=0,i.mode=8;case 8:if(4096&i.flags){if(0===s)break e;for(h=0;x=n[r+h++],i.head&&x&&i.length<65536&&(i.head.comment+=String.fromCharCode(x)),x&&h<s;);if(512&i.flags&&(i.check=N(i.check,n,h,r)),s-=h,r+=h,x)break e}else i.head&&(i.head.comment=null);i.mode=9;case 9:if(512&i.flags){for(;d<16;){if(0===s)break e;s--,l+=n[r++]<<d,d+=8}if(l!==(65535&i.check)){e.msg="header crc mismatch",i.mode=30;break}d=l=0}i.head&&(i.head.hcrc=i.flags>>9&1,i.head.done=!0),e.adler=i.check=0,i.mode=12;break;case 10:for(;d<32;){if(0===s)break e;s--,l+=n[r++]<<d,d+=8}e.adler=i.check=L(l),d=l=0,i.mode=11;case 11:if(0===i.havedict)return e.next_out=o,e.avail_out=f,e.next_in=r,e.avail_in=s,i.hold=l,i.bits=d,2;e.adler=i.check=1,i.mode=12;case 12:if(5===t||6===t)break e;case 13:if(i.last){l>>>=7&d,d-=7&d,i.mode=27;break}for(;d<3;){if(0===s)break e;s--,l+=n[r++]<<d,d+=8}switch(i.last=1&l,d-=1,3&(l>>>=1)){case 0:i.mode=14;break;case 1:if(H(i),i.mode=20,6!==t)break;l>>>=2,d-=2;break e;case 2:i.mode=17;break;case 3:e.msg="invalid block type",i.mode=30}l>>>=2,d-=2;break;case 14:for(l>>>=7&d,d-=7&d;d<32;){if(0===s)break e;s--,l+=n[r++]<<d,d+=8}if((65535&l)!=(l>>>16^65535)){e.msg="invalid stored block lengths",i.mode=30;break}if(i.length=65535&l,d=l=0,i.mode=15,6===t)break e;case 15:i.mode=16;case 16:if(h=i.length){if(s<h&&(h=s),f<h&&(h=f),0===h)break e;z.arraySet(a,n,r,h,o),s-=h,r+=h,f-=h,o+=h,i.length-=h;break}i.mode=12;break;case 17:for(;d<14;){if(0===s)break e;s--,l+=n[r++]<<d,d+=8}if(i.nlen=257+(31&l),l>>>=5,d-=5,i.ndist=1+(31&l),l>>>=5,d-=5,i.ncode=4+(15&l),l>>>=4,d-=4,286<i.nlen||30<i.ndist){e.msg="too many length or distance symbols",i.mode=30;break}i.have=0,i.mode=18;case 18:for(;i.have<i.ncode;){for(;d<3;){if(0===s)break e;s--,l+=n[r++]<<d,d+=8}i.lens[A[i.have++]]=7&l,l>>>=3,d-=3}for(;i.have<19;)i.lens[A[i.have++]]=0;if(i.lencode=i.lendyn,i.lenbits=7,S={bits:i.lenbits},y=C(0,i.lens,0,19,i.lencode,0,i.work,S),i.lenbits=S.bits,y){e.msg="invalid code lengths set",i.mode=30;break}i.have=0,i.mode=19;case 19:for(;i.have<i.nlen+i.ndist;){for(;k=(Z=i.lencode[l&(1<<i.lenbits)-1])>>>16&255,_=65535&Z,!((w=Z>>>24)<=d);){if(0===s)break e;s--,l+=n[r++]<<d,d+=8}if(_<16)l>>>=w,d-=w,i.lens[i.have++]=_;else{if(16===_){for(E=w+2;d<E;){if(0===s)break e;s--,l+=n[r++]<<d,d+=8}if(l>>>=w,d-=w,0===i.have){e.msg="invalid bit length repeat",i.mode=30;break}x=i.lens[i.have-1],h=3+(3&l),l>>>=2,d-=2}else if(17===_){for(E=w+3;d<E;){if(0===s)break e;s--,l+=n[r++]<<d,d+=8}d-=w,x=0,h=3+(7&(l>>>=w)),l>>>=3,d-=3}else{for(E=w+7;d<E;){if(0===s)break e;s--,l+=n[r++]<<d,d+=8}d-=w,x=0,h=11+(127&(l>>>=w)),l>>>=7,d-=7}if(i.have+h>i.nlen+i.ndist){e.msg="invalid bit length repeat",i.mode=30;break}for(;h--;)i.lens[i.have++]=x}}if(30===i.mode)break;if(0===i.lens[256]){e.msg="invalid code -- missing end-of-block",i.mode=30;break}if(i.lenbits=9,S={bits:i.lenbits},y=C(I,i.lens,0,i.nlen,i.lencode,0,i.work,S),i.lenbits=S.bits,y){e.msg="invalid literal/lengths set",i.mode=30;break}if(i.distbits=6,i.distcode=i.distdyn,S={bits:i.distbits},y=C(D,i.lens,i.nlen,i.ndist,i.distcode,0,i.work,S),i.distbits=S.bits,y){e.msg="invalid distances set",i.mode=30;break}if(i.mode=20,6===t)break e;case 20:i.mode=21;case 21:if(6<=s&&258<=f){e.next_out=o,e.avail_out=f,e.next_in=r,e.avail_in=s,i.hold=l,i.bits=d,O(e,u),o=e.next_out,a=e.output,f=e.avail_out,r=e.next_in,n=e.input,s=e.avail_in,l=i.hold,d=i.bits,12===i.mode&&(i.back=-1);break}for(i.back=0;k=(Z=i.lencode[l&(1<<i.lenbits)-1])>>>16&255,_=65535&Z,!((w=Z>>>24)<=d);){if(0===s)break e;s--,l+=n[r++]<<d,d+=8}if(k&&0==(240&k)){for(g=w,v=k,p=_;k=(Z=i.lencode[p+((l&(1<<g+v)-1)>>g)])>>>16&255,_=65535&Z,!(g+(w=Z>>>24)<=d);){if(0===s)break e;s--,l+=n[r++]<<d,d+=8}l>>>=g,d-=g,i.back+=g}if(l>>>=w,d-=w,i.back+=w,i.length=_,0===k){i.mode=26;break}if(32&k){i.back=-1,i.mode=12;break}if(64&k){e.msg="invalid literal/length code",i.mode=30;break}i.extra=15&k,i.mode=22;case 22:if(i.extra){for(E=i.extra;d<E;){if(0===s)break e;s--,l+=n[r++]<<d,d+=8}i.length+=l&(1<<i.extra)-1,l>>>=i.extra,d-=i.extra,i.back+=i.extra}i.was=i.length,i.mode=23;case 23:for(;k=(Z=i.distcode[l&(1<<i.distbits)-1])>>>16&255,_=65535&Z,!((w=Z>>>24)<=d);){if(0===s)break e;s--,l+=n[r++]<<d,d+=8}if(0==(240&k)){for(g=w,v=k,p=_;k=(Z=i.distcode[p+((l&(1<<g+v)-1)>>g)])>>>16&255,_=65535&Z,!(g+(w=Z>>>24)<=d);){if(0===s)break e;s--,l+=n[r++]<<d,d+=8}l>>>=g,d-=g,i.back+=g}if(l>>>=w,d-=w,i.back+=w,64&k){e.msg="invalid distance code",i.mode=30;break}i.offset=_,i.extra=15&k,i.mode=24;case 24:if(i.extra){for(E=i.extra;d<E;){if(0===s)break e;s--,l+=n[r++]<<d,d+=8}i.offset+=l&(1<<i.extra)-1,l>>>=i.extra,d-=i.extra,i.back+=i.extra}if(i.offset>i.dmax){e.msg="invalid distance too far back",i.mode=30;break}i.mode=25;case 25:if(0===f)break e;if(h=u-f,i.offset>h){if((h=i.offset-h)>i.whave&&i.sane){e.msg="invalid distance too far back",i.mode=30;break}h>i.wnext?(h-=i.wnext,b=i.wsize-h):b=i.wnext-h,h>i.length&&(h=i.length),m=i.window}else m=a,b=o-i.offset,h=i.length;for(f<h&&(h=f),f-=h,i.length-=h;a[o++]=m[b++],--h;);0===i.length&&(i.mode=21);break;case 26:if(0===f)break e;a[o++]=i.length,f--,i.mode=21;break;case 27:if(i.wrap){for(;d<32;){if(0===s)break e;s--,l|=n[r++]<<d,d+=8}if(u-=f,e.total_out+=u,i.total+=u,u&&(e.adler=i.check=i.flags?N(i.check,a,u,o-u):R(i.check,a,u,o-u)),u=f,(i.flags?l:L(l))!==i.check){e.msg="incorrect data check",i.mode=30;break}d=l=0}i.mode=28;case 28:if(i.wrap&&i.flags){for(;d<32;){if(0===s)break e;s--,l+=n[r++]<<d,d+=8}if(l!==(4294967295&i.total)){e.msg="incorrect length check",i.mode=30;break}d=l=0}i.mode=29;case 29:y=1;break e;case 30:y=-3;break e;case 31:return-4;case 32:default:return U}return e.next_out=o,e.avail_out=f,e.next_in=r,e.avail_in=s,i.hold=l,i.bits=d,(i.wsize||u!==e.avail_out&&i.mode<30&&(i.mode<27||4!==t))&&j(e,e.output,e.next_out,u-e.avail_out)?(i.mode=31,-4):(c-=e.avail_in,u-=e.avail_out,e.total_in+=c,e.total_out+=u,i.total+=u,i.wrap&&u&&(e.adler=i.check=i.flags?N(i.check,a,u,e.next_out-u):R(i.check,a,u,e.next_out-u)),e.data_type=i.bits+(i.last?64:0)+(12===i.mode?128:0)+(20===i.mode||15===i.mode?256:0),(0===c&&0===u||4===t)&&y===T&&(y=-5),y)},i.inflateEnd=function(e){if(!e||!e.state)return U;var t=e.state;return t.window&&(t.window=null),e.state=null,T},i.inflateGetHeader=function(e,t){var i;return e&&e.state?0==(2&(i=e.state).wrap)?U:((i.head=t).done=!1,T):U},i.inflateSetDictionary=function(e,t){var i,n=t.length;return e&&e.state?0!==(i=e.state).wrap&&11!==i.mode?U:11===i.mode&&R(1,t,n,0)!==i.check?-3:j(e,t,n,n)?(i.mode=31,-4):(i.havedict=1,T):U},i.inflateInfo="pako inflate (from Nodeca project)"},{"../utils/common":1,"./adler32":3,"./crc32":5,"./inffast":7,"./inftrees":9}],9:[function(e,t,i){"use strict";var I=e("../utils/common"),D=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258,0,0],T=[16,16,16,16,16,16,16,16,17,17,17,17,18,18,18,18,19,19,19,19,20,20,20,20,21,21,21,21,16,72,78],U=[1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577,0,0],F=[16,16,16,16,17,17,18,18,19,19,20,20,21,21,22,22,23,23,24,24,25,25,26,26,27,27,28,28,29,29,64,64];t.exports=function(e,t,i,n,a,r,o,s){var f,l,d,c,u,h,b,m,w,k=s.bits,_=0,g=0,v=0,p=0,x=0,y=0,S=0,E=0,Z=0,B=0,A=null,z=0,R=new I.Buf16(16),N=new I.Buf16(16),O=null,C=0;for(_=0;_<=15;_++)R[_]=0;for(g=0;g<n;g++)R[t[i+g]]++;for(x=k,p=15;1<=p&&0===R[p];p--);if(p<x&&(x=p),0===p)return a[r++]=20971520,a[r++]=20971520,s.bits=1,0;for(v=1;v<p&&0===R[v];v++);for(x<v&&(x=v),_=E=1;_<=15;_++)if(E<<=1,(E-=R[_])<0)return-1;if(0<E&&(0===e||1!==p))return-1;for(N[1]=0,_=1;_<15;_++)N[_+1]=N[_]+R[_];for(g=0;g<n;g++)0!==t[i+g]&&(o[N[t[i+g]]++]=g);if(0===e?(A=O=o,h=19):1===e?(A=D,z-=257,O=T,C-=257,h=256):(A=U,O=F,h=-1),_=v,u=r,S=g=B=0,d=-1,c=(Z=1<<(y=x))-1,1===e&&852<Z||2===e&&592<Z)return 1;for(;;){for(b=_-S,o[g]<h?(m=0,w=o[g]):o[g]>h?(m=O[C+o[g]],w=A[z+o[g]]):(m=96,w=0),f=1<<_-S,v=l=1<<y;a[u+(B>>S)+(l-=f)]=b<<24|m<<16|w|0,0!==l;);for(f=1<<_-1;B&f;)f>>=1;if(0!==f?(B&=f-1,B+=f):B=0,g++,0==--R[_]){if(_===p)break;_=t[i+o[g]]}if(x<_&&(B&c)!==d){for(0===S&&(S=x),u+=v,E=1<<(y=_-S);y+S<p&&!((E-=R[y+S])<=0);)y++,E<<=1;if(Z+=1<<y,1===e&&852<Z||2===e&&592<Z)return 1;a[d=B&c]=x<<24|y<<16|u-r|0}}return 0!==B&&(a[u+B]=_-S<<24|64<<16|0),s.bits=x,0}},{"../utils/common":1}],10:[function(e,t,i){"use strict";t.exports={2:"need dictionary",1:"stream end",0:"","-1":"file error","-2":"stream error","-3":"data error","-4":"insufficient memory","-5":"buffer error","-6":"incompatible version"}},{}],11:[function(e,t,i){"use strict";t.exports=function(){this.input=null,this.next_in=0,this.avail_in=0,this.total_in=0,this.output=null,this.next_out=0,this.avail_out=0,this.total_out=0,this.msg="",this.state=null,this.data_type=2,this.adler=0}},{}],"/lib/inflate.js":[function(e,t,i){"use strict";var c=e("./zlib/inflate"),u=e("./utils/common"),h=e("./utils/strings"),b=e("./zlib/constants"),n=e("./zlib/messages"),a=e("./zlib/zstream"),r=e("./zlib/gzheader"),m=Object.prototype.toString;function o(e){if(!(this instanceof o))return new o(e);this.options=u.assign({chunkSize:16384,windowBits:0,to:""},e||{});var t=this.options;t.raw&&0<=t.windowBits&&t.windowBits<16&&(t.windowBits=-t.windowBits,0===t.windowBits&&(t.windowBits=-15)),!(0<=t.windowBits&&t.windowBits<16)||e&&e.windowBits||(t.windowBits+=32),15<t.windowBits&&t.windowBits<48&&0==(15&t.windowBits)&&(t.windowBits|=15),this.err=0,this.msg="",this.ended=!1,this.chunks=[],this.strm=new a,this.strm.avail_out=0;var i=c.inflateInit2(this.strm,t.windowBits);if(i!==b.Z_OK)throw new Error(n[i]);if(this.header=new r,c.inflateGetHeader(this.strm,this.header),t.dictionary&&("string"==typeof t.dictionary?t.dictionary=h.string2buf(t.dictionary):"[object ArrayBuffer]"===m.call(t.dictionary)&&(t.dictionary=new Uint8Array(t.dictionary)),t.raw&&(i=c.inflateSetDictionary(this.strm,t.dictionary))!==b.Z_OK))throw new Error(n[i])}function s(e,t){var i=new o(t);if(i.push(e,!0),i.err)throw i.msg||n[i.err];return i.result}o.prototype.push=function(e,t){var i,n,a,r,o,s=this.strm,f=this.options.chunkSize,l=this.options.dictionary,d=!1;if(this.ended)return!1;n=t===~~t?t:!0===t?b.Z_FINISH:b.Z_NO_FLUSH,"string"==typeof e?s.input=h.binstring2buf(e):"[object ArrayBuffer]"===m.call(e)?s.input=new Uint8Array(e):s.input=e,s.next_in=0,s.avail_in=s.input.length;do{if(0===s.avail_out&&(s.output=new u.Buf8(f),s.next_out=0,s.avail_out=f),(i=c.inflate(s,b.Z_NO_FLUSH))===b.Z_NEED_DICT&&l&&(i=c.inflateSetDictionary(this.strm,l)),i===b.Z_BUF_ERROR&&!0===d&&(i=b.Z_OK,d=!1),i!==b.Z_STREAM_END&&i!==b.Z_OK)return this.onEnd(i),!(this.ended=!0);s.next_out&&(0!==s.avail_out&&i!==b.Z_STREAM_END&&(0!==s.avail_in||n!==b.Z_FINISH&&n!==b.Z_SYNC_FLUSH)||("string"===this.options.to?(a=h.utf8border(s.output,s.next_out),r=s.next_out-a,o=h.buf2string(s.output,a),s.next_out=r,s.avail_out=f-r,r&&u.arraySet(s.output,s.output,a,r,0),this.onData(o)):this.onData(u.shrinkBuf(s.output,s.next_out)))),0===s.avail_in&&0===s.avail_out&&(d=!0)}while((0<s.avail_in||0===s.avail_out)&&i!==b.Z_STREAM_END);return i===b.Z_STREAM_END&&(n=b.Z_FINISH),n===b.Z_FINISH?(i=c.inflateEnd(this.strm),this.onEnd(i),this.ended=!0,i===b.Z_OK):n!==b.Z_SYNC_FLUSH||(this.onEnd(b.Z_OK),!(s.avail_out=0))},o.prototype.onData=function(e){this.chunks.push(e)},o.prototype.onEnd=function(e){e===b.Z_OK&&("string"===this.options.to?this.result=this.chunks.join(""):this.result=u.flattenChunks(this.chunks)),this.chunks=[],this.err=e,this.msg=this.strm.msg},i.Inflate=o,i.inflate=s,i.inflateRaw=function(e,t){return(t=t||{}).raw=!0,s(e,t)},i.ungzip=s},{"./utils/common":1,"./utils/strings":2,"./zlib/constants":4,"./zlib/gzheader":6,"./zlib/inflate":8,"./zlib/messages":10,"./zlib/zstream":11}]},{},[])("/lib/inflate.js")});


/* Reused from OFFLINE: map-tile-schema.js. */
/* Offline vector tile schema adapters. Never invent geometry or access tags. */
(()=>{'use strict';
const types=(meta)=>new Set((Array.isArray(meta?.vector_layers)?meta.vector_layers:[]).map(x=>x.id));
function identify(meta){
 const n=types(meta);
 if(n.has('transportation')&&n.has('building')&&n.has('place'))return 'openmaptiles';
 if(n.has('roads')&&n.has('buildings')&&n.has('places'))return 'protomaps';
 if(!n.size||n.has('streets')||n.has('pois')||n.has('public_transport'))return 'shortbread';
 throw Error('対応していないベクトル地図形式です');
}
const rail=new Set(['rail','railway','transit','subway','tram','light_rail','monorail','narrow_gauge','funicular','disused','preserved']);
const roads=new Set(['motorway','trunk','primary','secondary','tertiary','residential','service','unclassified','road','path','footway','steps','track','pedestrian','cycleway','bridleway','living_street','minor','major','highway','raceway','corridor','sidewalk','crossing']);
function road(p){
 const k=String(p.kind||p.class||''),d=String(p.kind_detail||p.subclass||''),base=d.replace(/_link$/,'');
 if(rail.has(k)||rail.has(d))return {...p,kind:rail.has(d)?d:'rail',rail:true};
 if(k==='ferry'||d==='ferry')return {...p,kind:'ferry'};
 if(k==='aerialway'||d==='aerialway')return {...p,kind:'aerialway'};
 const actual=roads.has(base)?d:roads.has(k.replace(/_link$/,''))?k:'';
 if(!actual)return null;
 return {...p,kind:actual,tunnel:p.tunnel===true||p.tunnel==='yes'||p.brunnel==='tunnel'};
}
function normalize(features,schema){
 if(schema==='shortbread')return features;
 const out=[];
 function push(f,layer,props){out.push({...f,layer,props})}
 for(const f of features){
  const l=f.layer,t=f.type,p={...f.props};
  if(!p.kind&&p.class)p.kind=p.class;
  if(!p['name:ja']&&typeof p.name_ja==='string')p['name:ja']=p.name_ja;
  if(l==='roads'||l==='transportation'){
   const r=road(p);if(r&&t===2)push(f,r.kind==='ferry'?'ferries':r.kind==='aerialway'?'aerialways':'streets',r);
   else if(r&&t===3&&['pedestrian','footway','path'].includes(r.kind))push(f,'street_polygons',r);
   continue
  }
  if(l==='transportation_name'){if(t===1||t===2)push(f,'street_labels',p);continue}
  if(l==='building'||l==='buildings'){
   if(t===3)push(f,'buildings',p);
   else if(t===1&&(p.kind==='address'||p.addr_housenumber)){p.housenumber=p.housenumber||p.addr_housenumber;push(f,'addresses',p)}
   continue
  }
  if(l==='water'){if(t===3)push(f,p.kind==='ocean'?'ocean':'water_polygons',p);else if(t===2)push(f,'water_lines',p);else if(t===1)push(f,'water_labels',p);continue}
  if(l==='waterway'){if(t===2)push(f,'water_lines',p);continue}
  if(l==='water_name'){if(t===1||t===2)push(f,'water_labels',p);continue}
  if(l==='earth'){if(t===3)push(f,'land',p);continue}
  if(['landcover','landuse','natural','park'].includes(l)){if(t===3)push(f,l==='landcover'?'landcover':'landuse',p);continue}
  if(l==='boundary'||l==='boundaries'){if(t===2)push(f,'boundaries',p);continue}
  if(l==='place'||l==='places'){if(t===1)push(f,'place_labels',p);continue}
  if(l==='poi'||l==='pois'||l==='aerodrome_label'||l==='mountain_peak'||l==='physical_point'){if(t===1){if(p.kind==='shop'&&p.subclass)p.shop=p.subclass;if(p.subclass&&!p.kind_detail)p.kind_detail=p.subclass;if(p.kind_detail&&p.kind==='shop')p.kind=p.kind_detail;if(p.subclass&&['amenity','tourism','historic','railway','leisure'].includes(p.kind))p[p.kind]=p.subclass;push(f,'pois',p)}continue}
  if(l==='housenumber'&&t===1){push(f,'addresses',p);continue}
 }
 return out
}
const api={identify,normalize};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
if(typeof window!=='undefined')window.OFFLINE_TILE_SCHEMA=api;
})();


/* Reused from OFFLINE: map-quality394.js. */
/* Local search, metadata and geodesic utilities. No network access. */
(()=>{'use strict';
const cats={supermarket:'スーパー',convenience:'コンビニ',department_store:'百貨店',mall:'商業施設',chemist:'ドラッグストア',bakery:'パン屋',books:'書店',clothes:'衣料品店',electronics:'電器店',greengrocer:'青果店',butcher:'精肉店',hairdresser:'理美容店',restaurant:'飲食店',fast_food:'飲食店',food_court:'飲食店',cafe:'カフェ',pub:'飲食店',bar:'飲食店',hospital:'病院',clinic:'診療所',doctors:'診療所',dentist:'歯科',pharmacy:'薬局',school:'学校',university:'大学',toilets:'トイレ',bank:'銀行',atm:'ATM',fuel:'ガソリンスタンド',police:'警察',fire_station:'消防署',post_office:'郵便局',post_box:'郵便ポスト',library:'図書館',parking:'駐車場',bicycle_parking:'駐輪場',drinking_water:'飲料水',shelter:'屋根付き休憩所',museum:'博物館',gallery:'美術館',hotel:'ホテル',hostel:'宿泊施設',guest_house:'宿泊施設',attraction:'観光施設',information:'案内所',viewpoint:'展望地点',park:'公園',playground:'遊び場',sports_centre:'スポーツ施設',castle:'城',ruins:'遺跡',monument:'記念碑',memorial:'記念碑',station:'駅',halt:'駅',tram_stop:'停留所',bus_stop:'バス停',bus_station:'バスターミナル',subway_entrance:'地下鉄入口',ferry_terminal:'フェリー乗り場',aerodrome:'空港',aerialway_station:'索道駅',defibrillator:'AED'};
function category(p){for(const k of ['shop','amenity','tourism','leisure','historic','emergency','railway','public_transport','highway','kind']){if(p[k]&&cats[p[k]])return cats[p[k]]}return p.shop?'店舗':p.tourism?'観光施設':p.historic?'史跡':'施設'}
const text=v=>typeof v==='string'?v.trim().slice(0,200):'';
function key(s){return String(s??'').normalize('NFKC').toLowerCase().replace(/[\u30a1-\u30f6]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x60)).replace(/[\s・･‐‑−–—-]/g,'')}
function loose(s){return key(s).replace(/ー/g,'')}
const synonyms={'飲食店':['カフェ','レストラン','ファストフード','restaurant','fast_food','cafe','food_court','pub','bar'],'薬局':['ドラッグストア','chemist','pharmacy'],'病院':['診療所','歯科','hospital','clinic','doctors','dentist'],'駅':['地下鉄入口','停留所','station','halt','tram_stop'],'買い物':['スーパー','コンビニ','百貨店','商業施設','店舗','ドラッグストア'],'城':['城','城跡','castle']};
function matches(q,query){const words=String(query||'').normalize('NFKC').trim().split(/\s+/).filter(Boolean);if(!words.length)return 0;const n=key(q.name),all=key([q.name,q.kind,...(q.aliases||[])].join(' ')),l=loose(all);let rank=0;for(const w of words){const k=key(w),alias=synonyms[w]||[];if(!k)return null;if(n===k&&!q.unnamed)rank+=0;else if(n.startsWith(k)&&!q.unnamed)rank+=1;else if(all.includes(k))rank+=2;else if(alias.some(a=>key(q.kind)===key(a)||(q.aliases||[]).some(b=>key(a)===key(b))))rank+=3;else if(loose(k).length>=3&&l.includes(loose(k)))rank+=4;else return null}return rank}
function details(p){if(text(p['addr:full']))return text(p['addr:full']);return [p['addr:postcode'],p['addr:province'],p['addr:state'],p['addr:city'],p['addr:suburb'],p['addr:quarter'],p['addr:neighbourhood'],p['addr:street'],p.housenumber,p['addr:housenumber'],p.housename,p['addr:housename']].map(text).filter(Boolean).filter((x,i,a)=>a.indexOf(x)===i).join(' ')}
function place(p,kind,allowUnnamed=false){const name=text(p['name:ja']||p.name_ja||p.name),address=details(p),cat=kind||category(p);if(!name&&!address&&!allowUnnamed)return null;return {name:name||address||cat+'（名称未収録）',kind:cat,unnamed:!name,aliases:[p.name,p['name:ja'],p.name_ja,p.ref,p.brand,p.cuisine,p.iata,p.shop,p.amenity,p.tourism,p.leisure,p.historic,p.emergency,p.highway,p.kind,address].map(text).filter(Boolean),address}}
function coordinate(s){const m=/^\s*([+-]?\d{1,3}(?:\.\d+)?)\s*[,，、]\s*([+-]?\d{1,3}(?:\.\d+)?)\s*$/.exec(String(s).normalize('NFKC'));if(!m)return null;const lat=Number(m[1]),lon=Number(m[2]);return Math.abs(lat)<=85.05112878&&Math.abs(lon)<=180?[lon,lat]:null}
function bearing(a,b){const r=Math.PI/180,l=(b[0]-a[0])*r,x=Math.sin(l)*Math.cos(b[1]*r),y=Math.cos(a[1]*r)*Math.sin(b[1]*r)-Math.sin(a[1]*r)*Math.cos(b[1]*r)*Math.cos(l);return (Math.atan2(x,y)/r+360)%360}
function distance(a,b){const r=Math.PI/180,d=(b[1]-a[1])*r,l=(b[0]-a[0])*r,h=Math.sin(d/2)**2+Math.cos(a[1]*r)*Math.cos(b[1]*r)*Math.sin(l/2)**2;return 12742017.6*Math.asin(Math.sqrt(Math.max(0,Math.min(1,h))))}
function direction(a,b){if(distance(a,b)<1)return '同地点';return ['北','北東','東','南東','南','南西','西','北西'][Math.round(bearing(a,b)/45)%8]}
function total(points){let m=0;for(let i=1;i<points.length;i++)m+=distance(points[i-1],points[i]);return m}
function resultKey(q){return key(q.name)+'|'+key(q.kind)+'|'+q.p.map(n=>n.toFixed(5)).join(',')+(q.national==='stations'?'|'+key(q.details):'')}
function rank(list,query,p,radius,sort='match',limit=100){const seen=new Set(),all=[];for(const q of list){if(!q||!Array.isArray(q.p)||q.p.length!==2||!q.p.every(Number.isFinite)||Math.abs(q.p[0])>180||Math.abs(q.p[1])>85.052||!q.name)continue;const d=distance(p,q.p),match=matches(q,query);if(d>radius||match===null)continue;all.push({...q,d,match})}all.sort((a,b)=>(sort==='distance'?a.d-b.d:a.match-b.match||a.d-b.d)||((/^\d{4}-\d{2}-\d{2}/.test(b.sourceDate||'')?b.sourceDate:'').localeCompare(/^\d{4}-\d{2}-\d{2}/.test(a.sourceDate||'')?a.sourceDate:'')));const out=[];for(const q of all){const k=resultKey(q);if(seen.has(k))continue;seen.add(k);out.push(q)}return {total:out.length,items:out.slice(0,limit)}}
const api={category,key,loose,matches,details,place,coordinate,bearing,distance,direction,total,rank,resultKey};if(typeof window!=='undefined')window.OFFLINE_MAP394=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})();


/* Reused from OFFLINE: map-pack-store.js. */
(()=>{
'use strict';
// Independent map-pack storage core. No network access during reads.
// Adapter contract: immutable content-addressed blobs; atomic activation CAS.
const MAX=64*1024*1024, check=(v,m)=>{if(!v)throw Error(m)};
function validate(m){
 check(m?.schemaVersion===1&&typeof m.datasetVersion==='string'&&/^[a-zA-Z0-9_.-]{1,80}$/.test(m.datasetVersion),'invalid dataset version');
 check(m.source&&typeof m.source.attribution==='string'&&m.source.attribution.length&&typeof m.source.license==='string'&&m.source.license.length,'missing attribution');
 check(Array.isArray(m.packs)&&m.packs.length>0&&m.packs.length<=100000,'invalid pack count');
 const seen=new Set();
 for(const p of m.packs){
  check(/^[a-zA-Z0-9_-]{1,100}$/.test(p.id)&&!seen.has(p.id),'invalid or duplicate pack ID');seen.add(p.id);
  check(/^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,150}$/.test(p.file)&&p.file!=='.'&&p.file!=='..','invalid pack path');
  check(/^[a-f0-9]{64}$/.test(p.sha256)&&Number.isSafeInteger(p.bytes)&&p.bytes>0&&p.bytes<=MAX,'invalid pack hash or length');
  const b=p.bounds;check(Array.isArray(b)&&b.length===4&&b.every(Number.isFinite)&&b[0]>=-180&&b[2]<=180&&b[1]>=-90&&b[3]<=90&&b[0]<b[2]&&b[1]<b[3],'invalid pack bounds');
 }
 return JSON.parse(JSON.stringify(m));
}
async function digest(blob){
 const b=await blob.arrayBuffer(),h=await crypto.subtle.digest('SHA-256',b);
 return Array.from(new Uint8Array(h),n=>n.toString(16).padStart(2,'0')).join('');
}
async function valid(blob,p,hash){
 return !!blob&&blob.size===p.bytes&&await hash(blob)===p.sha256
}
function mapIO(promise,ms=25000,onTimeout=()=>{}){
 return new Promise((resolve,reject)=>{let finished=false;const timer=setTimeout(()=>{if(finished)return;finished=true;try{onTimeout()}catch{}reject(Error('地図の保存領域が応答しません。保存済み分を保持しました'));},ms);Promise.resolve(promise).then(v=>{if(finished)return;finished=true;clearTimeout(timer);resolve(v)},e=>{if(finished)return;finished=true;clearTimeout(timer);reject(e)});});
}
function store(adapter,{hash=digest,estimate=async()=>null}={}){
 let busy=false;
 async function install(manifest,{load,signal,parallel=1,onProgress=()=>{},onInspect=()=>{},onVerify=()=>{}}={}){
  check(!busy,'install already running');check(typeof load==='function','missing explicit loader');busy=true;
  const stop=()=>check(!signal?.aborted,'installation cancelled');
  try{
   const m=validate(manifest),previous=await mapIO(adapter.getActive()),unique=new Map(),missing=[];
   for(const p of m.packs){const old=unique.get(p.sha256);check(!old||old.bytes===p.bytes,'conflicting content length');if(!old)unique.set(p.sha256,p)}
   let pendingBytes=0,reusedBytes=0,inspected=0;for(const p of unique.values()){stop();if(!await mapIO(valid(await mapIO(adapter.getBlob(p.sha256)),p,hash))){missing.push(p);pendingBytes+=p.bytes}else reusedBytes+=p.bytes;onInspect({inspected:++inspected,total:unique.size,reusedBytes,pendingBytes})}
   check(Number.isSafeInteger(pendingBytes),'size overflow');
   const e=await mapIO(Promise.resolve().then(estimate),10000).catch(()=>null);if(e&&Number.isFinite(e.quota)&&Number.isFinite(e.usage))check(pendingBytes<=Math.max(0,e.quota-e.usage),'insufficient storage');
   let downloaded=0,cursor=0,failure=null;
   const worker=async()=>{while(!failure&&cursor<missing.length){const p=missing[cursor++];try{
    stop();const blob=await load(p,signal);stop();check(await valid(blob,p,hash),'pack hash or length mismatch: '+p.id);
    await mapIO(adapter.putBlob(p.sha256,blob),30000);stop();downloaded+=p.bytes;onProgress({downloaded,total:pendingBytes,id:p.id});
   }catch(e){failure=failure||e;}}};
   await Promise.all(Array.from({length:Math.min(missing.length,Math.max(1,Math.min(4,Math.floor(parallel)||1)))},worker));if(failure)throw failure;
   // Keep old active manifest on cancellation, quota failure or corrupt data.
   let verifiedBytes=0;for(const p of unique.values()){stop();check(await mapIO(valid(await mapIO(adapter.getBlob(p.sha256)),p,hash)),'stored pack failed verification: '+p.id);verifiedBytes+=p.bytes;onVerify({bytes:verifiedBytes,id:p.id})}
   stop();check(await mapIO(adapter.activate(previous,m),30000),'active dataset changed during installation');
   return {datasetVersion:m.datasetVersion,downloaded,reused:unique.size-missing.length,packs:m.packs.length};
  }finally{busy=false}
 }
 async function audit(){
  const m=await adapter.getActive();if(!m)return {ready:false,missing:[],version:null};
  const manifest=validate(m),missing=[];
  for(const p of manifest.packs){try{if(!await valid(await adapter.getBlob(p.sha256),p,hash))missing.push(p.id)}catch{missing.push(p.id)}}
  return {ready:!missing.length,missing,version:manifest.datasetVersion};
 }
 async function open(id){
  const m=await adapter.getActive();check(m,'no active dataset');const p=validate(m).packs.find(p=>p.id===id);check(p,'pack not in active dataset');
  const blob=await adapter.getBlob(p.sha256);check(blob&&blob.size===p.bytes,'pack missing or wrong length; repair required');
  // Read-only handles are released by callers; audit verifies content hashes.
  return {size:blob.size,slice(start,end){check(Number.isSafeInteger(start)&&Number.isSafeInteger(end)&&start>=0&&start<=end&&end<=blob.size,'range out of bounds');return blob.slice(start,end)}}
 }
 return {install,audit,open};
}
async function idbAdapter(name='offline-map-packs-v1'){
 let expired=false;const db=await mapIO(new Promise((ok,bad)=>{const r=indexedDB.open(name,1);r.onupgradeneeded=()=>{if(expired){r.transaction.abort();return;}r.result.createObjectStore('blobs');r.result.createObjectStore('control')};r.onsuccess=()=>{if(expired)r.result.close();else ok(r.result)};r.onerror=()=>bad(r.error);r.onblocked=()=>bad(Error('database upgrade blocked'))}),20000,()=>{expired=true;});
 function tx(table,mode,fn){let t;return mapIO(new Promise((ok,bad)=>{t=db.transaction(table,mode);const r=fn(t.objectStore(table));t.oncomplete=()=>ok(r?.result);t.onabort=t.onerror=()=>bad(t.error||Error('storage transaction failed'))}),20000,()=>t?.abort())}
 return {
  getActive:()=>tx('control','readonly',s=>s.get('active')).then(v=>v||null),
  getBlob:k=>tx('blobs','readonly',s=>s.get(k)),
  putBlob:(k,v)=>tx('blobs','readwrite',s=>s.put(v,k)),
  activate:(previous,next)=>new Promise((ok,bad)=>{
   const t=db.transaction(['control','blobs'],'readwrite'),s=t.objectStore('control'),b=t.objectStore('blobs'),r=s.get('active');let success=false;
   r.onsuccess=()=>{
    if(JSON.stringify(r.result||null)!==JSON.stringify(previous))return;
    const keys=[...new Set((next?.packs||[]).map(p=>p.sha256))];let left=keys.length,missing=false;
    const finish=()=>{if(!missing){s.put(next,'active');success=true}};
    if(!left){finish();return}
    for(const k of keys){const q=b.getKey(k);q.onsuccess=()=>{if(q.result===undefined)missing=true;if(--left===0)finish()}}
   };
   t.oncomplete=()=>ok(success);t.onabort=t.onerror=()=>bad(t.error||Error('activation failed'))
  }),
  clearAll:()=>new Promise((ok,bad)=>{const t=db.transaction(['control','blobs'],'readwrite');t.objectStore('control').clear();t.objectStore('blobs').clear();t.oncomplete=()=>ok();t.onabort=t.onerror=()=>bad(t.error||Error('clear failed'))}),
  close:()=>db.close()
 }
}
const api={validate,store,idbAdapter,digest,mapIO};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
if(typeof window!=='undefined')window.OFFLINE_MAP_PACKS=api;

})();


/* Reused from OFFLINE: map-adaptive-storage.js. */
/* Adaptive lossless storage for the national archive. Existing raw blobs remain valid. */
(()=>{'use strict';
const LIMIT=8*1024*1024,MIN=64*1024,MIN_GAIN=.08,TYPE='application/x-offline-map-gzip-v1';
const check=(v,m)=>{if(!v)throw Error(m)};
function supported(){try{new CompressionStream('gzip');new DecompressionStream('gzip');return true}catch{return false}}
async function transform(blob,stream,max,type){
 const reader=blob.stream().pipeThrough(stream).getReader(),parts=[];let size=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>max){await reader.cancel();throw Error('compressed data limit')}parts.push(value)}}
 finally{try{reader.releaseLock()}catch{}}
 return new Blob(parts,{type});
}
async function unpack(blob){
 if(!blob||blob.type!==TYPE)return blob;
 check(blob.size>0&&blob.size<=LIMIT,'invalid compressed chunk');
 return transform(blob,new DecompressionStream('gzip'),LIMIT,'application/octet-stream');
}
async function choose(blob,digest,expected,{canCompress=supported()}={}){
 check(blob&&blob.size>0&&blob.size<=LIMIT,'invalid map chunk');
 if(!canCompress||blob.size<MIN||blob.type===TYPE)return blob;
 try{
  const z=await transform(blob,new CompressionStream('gzip'),blob.size,TYPE);
  if(z.size>blob.size*(1-MIN_GAIN)||blob.size-z.size<MIN)return blob;
  const restored=await unpack(z);
  check(restored.size===blob.size&&await digest(restored)===expected,'lossless compression check failed');
  return z;
 }catch{return blob}
}
function wrap(adapter,packApi,{canCompress=supported()}={}){
 const getBlob=async key=>{
  const b=await adapter.getBlob(key);
  try{return await unpack(b)}catch{return undefined}
 };
 const putBlob=async(key,blob)=>{
  // The original storage layer verifies the hash before/after writes.
  check(await packApi.digest(blob)===key,'map chunk hash mismatch');
  const selected=await choose(blob,packApi.digest,key,{canCompress});
  return adapter.putBlob(key,selected);
 };
 async function stats(){
  const m=await adapter.getActive();if(!m)return null;
  let logical=0,stored=0,compressed=0,missing=0;
  const seen=new Set();
  for(const p of packApi.validate(m).packs){
   if(seen.has(p.sha256))continue;seen.add(p.sha256);logical+=p.bytes;
   const b=await adapter.getBlob(p.sha256);if(!b){missing++;continue}stored+=b.size;if(b.type===TYPE)compressed++;
  }
  return {logical,stored,compressed,missing};
 }
 async function optimize({signal,onProgress=()=>{}}={}){
  const m=await adapter.getActive();check(m,'保存済み地図がありません');
  const unique=[...new Map(packApi.validate(m).packs.map(p=>[p.sha256,p])).values()];
  let done=0,saved=0,changed=0,failed=0;
  for(const p of unique){
   check(!signal?.aborted,'圧縮を中止しました');
   const b=await adapter.getBlob(p.sha256);
   if(!b){failed++}else if(b.type!==TYPE){
    if(b.size!==p.bytes||await packApi.digest(b)!==p.sha256)failed++;
    else{
     const z=await choose(b,packApi.digest,p.sha256,{canCompress});
     check(!signal?.aborted,'圧縮を中止しました');
     if(z!==b){await adapter.putBlob(p.sha256,z);saved+=b.size-z.size;changed++}
    }
   }else{
    try{const raw=await unpack(b);if(raw.size!==p.bytes||await packApi.digest(raw)!==p.sha256)failed++}catch{failed++}
   }
   onProgress({done:++done,total:unique.length,saved,changed,failed});
  }
  return {done,saved,changed,failed};
 }
 return {...adapter,getBlob,putBlob,stats,optimize,compressionSupported:canCompress};
}
const api={TYPE,LIMIT,MIN_GAIN,supported,unpack,choose,wrap};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
if(typeof window!=='undefined')window.OFFLINE_MAP_COMPRESSION=api;
})();


/* Reused from OFFLINE: map-large-archive.js. */
/* Chunked local PMTiles archive. No network calls. */
(()=>{'use strict';
const CHUNK=8*1024*1024,MAX=16*1024*1024*1024,READ=16*1024*1024;
const check=(v,m)=>{if(!v)throw Error(m)};
function sourceInfo(manifest,packApi){
 const m=packApi.validate(manifest),a=m.archive;
 check(a&&Number.isSafeInteger(a.bytes)&&a.bytes>127&&a.bytes<=MAX&&a.chunkSize===CHUNK,'invalid national archive size');
 check(typeof a.name==='string'&&a.name.length<=160&&typeof a.schema==='string','invalid national archive metadata');
 check(m.packs.length===Math.ceil(a.bytes/CHUNK),'invalid archive chunk count');
 for(let i=0;i<m.packs.length;i++){const p=m.packs[i];check(p.id==='part-'+i&&p.bytes===Math.min(CHUNK,a.bytes-i*CHUNK),'invalid archive chunk sequence')}
 return m
}
function virtualBlob(m,adapter,packApi){
 m=sourceInfo(m,packApi);const size=m.archive.bytes,cache=new Map(),pending=new Map();let epoch=0;
 async function chunk(i){
  if(cache.has(i)){const b=cache.get(i);cache.delete(i);cache.set(i,b);return b}
  if(pending.has(i))return pending.get(i);
  const p=m.packs[i];check(p,'chunk out of range');const current=epoch;
  const q=(async()=>{const blob=await adapter.getBlob(p.sha256);check(blob&&blob.size===p.bytes,'地図データが不足しています');const raw=await blob.arrayBuffer();const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',raw)),n=>n.toString(16).padStart(2,'0')).join('');check(digest===p.sha256,'地図データが破損しています');const bytes=new Uint8Array(raw);if(epoch===current){cache.set(i,bytes);while(cache.size>6)cache.delete(cache.keys().next().value)}return bytes})();
  pending.set(i,q);try{return await q}finally{if(pending.get(i)===q)pending.delete(i)}
 }
 return {size,slice(start,end){
  check(Number.isSafeInteger(start)&&Number.isSafeInteger(end)&&start>=0&&start<=end&&end<=size&&end-start<=READ,'invalid archive read range');
  return {size:end-start,async arrayBuffer(){
   if(start===end)return new ArrayBuffer(0);
   const first=Math.floor(start/CHUNK),last=Math.floor((end-1)/CHUNK);
   if(first===last){const b=await chunk(first),local=start-first*CHUNK;check(local+end-start<=b.length,'chunk read failed');return b.slice(local,local+end-start).buffer}
   const parts=await Promise.all(Array.from({length:last-first+1},(_,j)=>chunk(first+j)));
   const out=new Uint8Array(end-start);let offset=start;
   for(let j=0;j<parts.length;j++){const b=parts[j],local=offset-(first+j)*CHUNK,n=Math.min(b.length-local,end-offset);check(n>0,'chunk read failed');out.set(b.subarray(local,local+n),offset-start);offset+=n}
   check(offset===end,'chunk read incomplete');return out.buffer
  }}
 },release(){epoch++;cache.clear();pending.clear()}};
}
async function installFile(file,{adapter,packApi,Archive,estimate,signal,onProgress=()=>{}}){
 check(file&&Number.isSafeInteger(file.size)&&file.size>127&&file.size<=MAX,'PMTilesは16GiB以下にしてください');
 const stop=()=>check(!signal?.aborted,'取り込みを中止しました');stop();
 const archive=await new Archive(file).init();
 const parts=[],bounds=archive.h.bounds;let hashed=0;
 for(let i=0,o=0;o<file.size;i++,o+=CHUNK){stop();const blob=file.slice(o,Math.min(file.size,o+CHUNK));const sha256=await packApi.digest(blob);parts.push({id:'part-'+i,file:'part-'+i+'.bin',bytes:blob.size,sha256,bounds});hashed+=blob.size;onProgress({phase:'hash',loaded:hashed,total:file.size})}
 stop();
 const identity=await packApi.digest(new Blob([parts.map(p=>p.sha256).join('')],{type:'text/plain'}));const name=String(file.name||'日本地図.pmtiles').slice(0,160),manifest={schemaVersion:1,datasetVersion:'archive-'+identity.slice(0,40),source:{attribution:String(archive.metadata.attribution||'OpenStreetMap contributors').slice(0,2000),license:'元ファイルの利用条件を確認'},archive:{bytes:file.size,chunkSize:CHUNK,name,schema:archive.schema},packs:parts};
 sourceInfo(manifest,packApi);
 const store=packApi.store(adapter,{estimate:estimate||(()=>Promise.resolve(null))});
 await store.install(manifest,{signal,load:async p=>{const i=Number(p.id.slice(5));return file.slice(i*CHUNK,i*CHUNK+p.bytes)},onProgress:v=>onProgress({phase:'save',loaded:v.downloaded,total:v.total})});
 return manifest
}
async function open({adapter,packApi,Archive}){
 const manifest=await adapter.getActive();if(!manifest)return null;const m=sourceInfo(manifest,packApi),blob=virtualBlob(m,adapter,packApi),archive=await new Archive(blob).init();
 check(archive.schema===m.archive.schema,'archive schema mismatch');
 return {id:'national-local-'+m.datasetVersion,name:m.archive.name,blob,archive,managed:true,saved:Date.now(),datasetVersion:m.datasetVersion}
}
const api={CHUNK,MAX,sourceInfo,virtualBlob,installFile,open};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
if(typeof window!=='undefined')window.OFFLINE_LARGE_ARCHIVE=api;
})();

/* Local PMTiles v3 / MVT reader. No map requests during drawing. */
(()=>{'use strict';
const Schema=typeof window!=='undefined'?window.OFFLINE_TILE_SCHEMA:require('./map-tile-schema.js');
const M=1024*1024,MAX=256*M,MAXZIP=100*M,PI=Math.PI,WORLD=2*PI*6371008.8,decoder=new TextDecoder(),clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
const fail=s=>{throw Error(s)};const assert=(ok,s)=>{if(!ok)fail(s)};
async function bytes(b,o,n){assert(Number.isSafeInteger(o)&&Number.isSafeInteger(n)&&o>=0&&n>=0&&o+n<=b.size,'地図ファイルが壊れています');return new Uint8Array(await b.slice(o,o+n).arrayBuffer())}
function dv(b){return new DataView(b.buffer,b.byteOffset,b.byteLength)}
function inflate(b,kind,limit){if(kind===1){assert(b.length<=limit,'データが大きすぎます');return b}assert(kind===2||kind===-1,'非対応の圧縮形式');const i=new pako.Inflate({raw:kind===-1,chunkSize:65536});let size=0,chunks=[];i.onData=c=>{size+=c.length;assert(size<=limit,'展開サイズの上限を超えました');chunks.push(c)};i.push(b,true);assert(!i.err&&i.ended,'圧縮データが不正です');const out=new Uint8Array(size);let o=0;for(const c of chunks){out.set(c,o);o+=c.length}return out}
function crc32(b){let c=-1;for(const n of b){c^=n;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0)}return(c^-1)>>>0}
async function unarchive(blob){assert(blob.size<=MAX,'1ファイル256MB以下にしてください');const sig=await bytes(blob,0,Math.min(8,blob.size));if(decoder.decode(sig.slice(0,7))==='PMTiles')return blob;assert(sig[0]===80&&sig[1]===75&&blob.size<=MAXZIP,'PMTiles v3 または100MB以下のZIPを選んでください');const last=await bytes(blob,Math.max(0,blob.size-65557),Math.min(blob.size,65557)),d=dv(last);let e=last.length-22;for(;e>=0;e--)if(d.getUint32(e,true)===0x06054b50&&e+22+d.getUint16(e+20,true)===last.length)break;assert(e>=0,'ZIP末尾が見つかりません');const count=d.getUint16(e+10,true),len=d.getUint32(e+12,true),off=d.getUint32(e+16,true);assert(d.getUint16(e+4,true)===0&&d.getUint16(e+6,true)===0&&count<1000&&len<4*M,'分割ZIP/ZIP64は非対応です');const c=await bytes(blob,off,len),v=dv(c);let p=0,found=null;for(let i=0;i<count;i++){assert(p+46<=c.length&&v.getUint32(p,true)===0x02014b50,'ZIP目次が不正です');const flags=v.getUint16(p+8,true),method=v.getUint16(p+10,true),crc=v.getUint32(p+16,true),compressed=v.getUint32(p+20,true),size=v.getUint32(p+24,true),nl=v.getUint16(p+28,true),el=v.getUint16(p+30,true),cl=v.getUint16(p+32,true),local=v.getUint32(p+42,true);assert(p+46+nl+el+cl<=c.length,'ZIP目次が不正です');const name=decoder.decode(c.slice(p+46,p+46+nl));p+=46+nl+el+cl;if(!/\.pmtiles$/i.test(name))continue;assert(!found,'ZIPにはPMTilesを1つだけ入れてください');assert(!(flags&1)&&(method===0||method===8)&&size<=MAX&&compressed<=MAXZIP,'暗号化または非対応のZIPです');found={method,crc,compressed,size,local}}
assert(found,'ZIPにPMTilesがありません');const h=dv(await bytes(blob,found.local,30));assert(h.getUint32(0,true)===0x04034b50,'ZIPヘッダーが不正です');const start=found.local+30+h.getUint16(26,true)+h.getUint16(28,true),packed=await bytes(blob,start,found.compressed),out=inflate(packed,found.method===0?1:-1,MAX);assert(out.length===found.size&&crc32(out)===found.crc,'ZIPの検査に失敗しました');return new Blob([out])}
class Reader{constructor(b){this.b=b;this.p=0}var(){let x=0,f=1;for(let i=0;i<10;i++){assert(this.p<this.b.length,'途中で切れたデータ');const n=this.b[this.p++];x+=(n&127)*f;if(n<128)return x;f*=128}fail('整数が不正です')}take(n){assert(Number.isSafeInteger(n)&&n>=0&&this.p+n<=this.b.length,'途中で切れたデータ');const v=this.b.subarray(this.p,this.p+n);this.p+=n;return v}block(){return this.take(this.var())}fields(fn){while(this.p<this.b.length){const t=this.var(),wire=t&7,num=Math.floor(t/8);assert(num>0,'protobuf field');let val;if(wire===0)val=this.var();else if(wire===2)val=this.block();else if(wire===1)val=this.take(8);else if(wire===5)val=this.take(4);else fail('protobuf wire');fn(num,wire,val)}}}
function directory(b){const r=new Reader(b),n=r.var();assert(n<=500000,'目次が大きすぎます');let a=[],last=0;for(let i=0;i<n;i++){last+=r.var();assert(Number.isSafeInteger(last),'tile id');a.push({id:last})}for(const e of a)e.run=r.var();for(const e of a){e.len=r.var();assert(e.len>0,'tile length')}let end=0;for(let i=0;i<n;i++){let o=r.var();assert(i||o>0,'tile offset');a[i].off=o?o-1:end;end=a[i].off+a[i].len}assert(r.p===b.length,'directory size');return a}
function tileId(z,x,y){let n=2**z,d=(n*n-1)/3;for(let s=n/2;s>=1;s/=2){const rx=(x&s)?1:0,ry=(y&s)?1:0;d+=s*s*((3*rx)^ry);if(!ry){if(rx){x=s-1-x;y=s-1-y}[x,y]=[y,x]}}return d}
function entry(a,id){let lo=0,hi=a.length-1;while(lo<=hi){const m=(lo+hi)>>1;if(a[m].id<=id)lo=m+1;else hi=m-1}const e=a[hi];return e&&(!e.run||id-e.id<e.run)?e:null}
function value(b){let v='';new Reader(b).fields((n,w,x)=>{if(n===1&&w===2)v=decoder.decode(x);else if(n===2&&w===5)v=dv(x).getFloat32(0,true);else if(n===3&&w===1)v=dv(x).getFloat64(0,true);else if((n===4||n===5)&&w===0)v=x;else if(n===6&&w===0)v=x%2?-(x+1)/2:x/2;else if(n===7&&w===0)v=!!x});return v}
function ints(b){const r=new Reader(b),out=[];while(r.p<b.length){out.push(r.var());assert(out.length<=2000000,'geometry too large')}return out}
function geom(b,type){const r=new Reader(b),paths=[];let x=0,y=0,path=null,count=0;const zz=v=>v%2?-(v+1)/2:v/2;while(r.p<b.length){const c=r.var(),n=Math.floor(c/8),cmd=c&7;assert(n>0&&n<=1000000,'geometry command');if(cmd===7){assert(path&&type===3,'polygon command');if(path.length)path.push(path[0]);continue}assert(cmd===1||cmd===2,'geometry command');for(let i=0;i<n;i++){assert(++count<=500000,'geometry too large');x+=zz(r.var());y+=zz(r.var());assert(Math.abs(x)<1e7&&Math.abs(y)<1e7,'coordinate range');if(cmd===1){path=[];paths.push(path)}assert(path,'geometry path');path.push([x,y]);if(type===1)path=null}}return paths}
function decodeTile(b){const out=[];let total=0;new Reader(b).fields((n,w,x)=>{if(n!==3||w!==2)return;let name='',extent=4096,keys=[],values=[],raw=[];new Reader(x).fields((f,w,v)=>{if(f===1&&w===2)name=decoder.decode(v);if(f===2&&w===2)raw.push(v);if(f===3&&w===2)keys.push(decoder.decode(v));if(f===4&&w===2)values.push(value(v));if(f===5&&w===0)extent=v});assert(extent>=1&&extent<=65536,'extent');for(const f of raw){assert(++total<=60000,'tile feature count');let tags=[],type=0,g=null;new Reader(f).fields((n,w,v)=>{if(n===2&&w===2)tags=ints(v);if(n===3&&w===0)type=v;if(n===4&&w===2)g=v});if(!g||type<1||type>3)continue;const props=Object.create(null);for(let j=0;j+1<tags.length;j+=2){const k=keys[tags[j]];if(k!==undefined)props[k]=values[tags[j+1]]}out.push({layer:name,type,props,paths:geom(g,type),extent})}});return out}
class Archive{constructor(blob){this.blob=blob;this.leaves=new Map();this.leafPending=new Map()}async init(){const b=await bytes(this.blob,0,127),v=dv(b),u=o=>{const n=v.getUint32(o,true)+4294967296*v.getUint32(o+4,true);assert(Number.isSafeInteger(n),'file offset');return n};assert(decoder.decode(b.slice(0,7))==='PMTiles'&&b[7]===3,'PMTiles v3 が必要です');this.h={ro:u(8),rl:u(16),mo:u(24),ml:u(32),lo:u(40),ll:u(48),to:u(56),tl:u(64),ic:b[97],tc:b[98],type:b[99],min:b[100],max:b[101],bounds:[102,106,110,114].map(o=>v.getInt32(o,true)/1e7),center:[119,123].map(o=>v.getInt32(o,true)/1e7)};const h=this.h;assert(h.type===1&&[1,2].includes(h.ic)&&[1,2].includes(h.tc)&&h.min<=h.max&&h.max<=24,'MVT・gzip/無圧縮のPMTiles v3に対応しています');for(const [o,n] of [[h.ro,h.rl],[h.mo,h.ml],[h.lo,h.ll],[h.to,h.tl]])assert(o+n<=this.blob.size,'file section');assert(h.ro+h.rl<=16384&&h.rl>0&&h.ml<=4*M,'PMTiles header');assert(h.bounds.every(Number.isFinite)&&h.bounds[0]<h.bounds[2]&&h.bounds[1]<h.bounds[3]&&Math.abs(h.bounds[0])<=180&&Math.abs(h.bounds[2])<=180&&Math.abs(h.bounds[1])<=85.052&&Math.abs(h.bounds[3])<=85.052,'地図範囲が不正です');const [rootBytes,metaBytes]=await Promise.all([bytes(this.blob,h.ro,h.rl),h.ml?bytes(this.blob,h.mo,h.ml):Promise.resolve(null)]);this.root=directory(inflate(rootBytes,h.ic,16*M));let metadata={};if(metaBytes)metadata=JSON.parse(decoder.decode(inflate(metaBytes,h.ic,8*M)));this.metadata=metadata;this.schema=Schema.identify(metadata);return this}
async leaf(e){const h=this.h,k=e.off+':'+e.len;assert(e.off+e.len<=h.ll&&e.len<=8*M,'leaf bounds');if(this.leaves.has(k)){const a=this.leaves.get(k);this.leaves.delete(k);this.leaves.set(k,a);return a}if(this.leafPending.has(k))return this.leafPending.get(k);const q=(async()=>{const a=directory(inflate(await bytes(this.blob,h.lo+e.off,e.len),h.ic,16*M));this.leaves.set(k,a);while(this.leaves.size>24)this.leaves.delete(this.leaves.keys().next().value);return a})();this.leafPending.set(k,q);try{return await q}finally{if(this.leafPending.get(k)===q)this.leafPending.delete(k)}}
 async tile(z,x,y){const h=this.h,id=tileId(z,x,y);let a=this.root;for(let i=0;i<5;i++){const e=entry(a,id);if(!e)return null;if(e.run){assert(e.off+e.len<=h.tl&&e.len<=8*M,'tile bounds');return Schema.normalize(decodeTile(inflate(await bytes(this.blob,h.to+e.off,e.len),h.tc,16*M)),this.schema)}assert(e.off+e.len<=h.ll&&e.len<=8*M,'leaf bounds');a=await this.leaf(e)}fail('directory depth')}
}

function tileXY(z,id){
 const n=2**z,base=(n*n-1)/3;let t=id-base,x=0,y=0;
 assert(Number.isSafeInteger(t)&&t>=0&&t<n*n,'invalid tile ID');
 for(let s=1;s<n;s*=2){const rx=1&(Math.floor(t/2)),ry=1&(t^rx);if(!ry){if(rx){x=s-1-x;y=s-1-y}[x,y]=[y,x]}x+=s*rx;y+=s*ry;t=Math.floor(t/4)}
 return [x,y]
}
async function* tileRunsAt(archive,z,fromId=0){
 const h=archive.h,n=2**z,first=(n*n-1)/3,last=first+n*n,start=Math.max(first,fromId);
 assert(Number.isInteger(z)&&z>=h.min&&z<=h.max&&Number.isSafeInteger(fromId)&&fromId>=0,'zoom or resume ID out of range');
 let previous=start;
 async function* walk(entries,depth,limit){
  assert(depth<=4,'directory depth');
  for(let i=0;i<entries.length;i++){
   const e=entries[i],next=Math.min(limit,entries[i+1]?.id??limit);
   if(e.id>=last)break;
   if(e.run){
    const lo=Math.max(e.id,start),end=Math.min(last,e.id+e.run,next);
    if(end<=lo)continue;
    assert(e.off+e.len<=h.tl&&e.len<=8*M&&lo>=previous,'tile bounds or order');previous=end;
    yield {z,start:lo,end,entry:e};
   }else if(next>start){
    assert(e.off+e.len<=h.ll&&e.len<=8*M,'leaf bounds');
    const key=e.off+':'+e.len;let leaf=archive.leaves.get(key);
    if(!leaf){leaf=directory(inflate(await bytes(archive.blob,h.lo+e.off,e.len),h.ic,16*M));if(archive.leaves.size>=24)archive.leaves.delete(archive.leaves.keys().next().value);archive.leaves.set(key,leaf)}
    yield* walk(leaf,depth+1,next)
   }
  }
 }
 yield* walk(archive.root,0,Infinity)
}
async function* tileEntriesAt(archive,z,fromId=0){for await(const t of tileRunsAt(archive,z,fromId))for(let id=t.start;id<t.end;id++)yield {z,id,xy:tileXY(z,id),entry:t.entry}}
async function readEntry(archive,e){const h=archive.h;assert(e.run&&e.off+e.len<=h.tl&&e.len<=8*M,'tile bounds');return Schema.normalize(decodeTile(inflate(await bytes(archive.blob,h.to+e.off,e.len),h.tc,16*M)),archive.schema)}

function merc(p){return [p[0]/360*WORLD,Math.log(Math.tan(PI/4+clamp(p[1],-85.051128,85.051128)*PI/360))*WORLD/(2*PI)]}function inv(p){return [p[0]/WORLD*360,(2*Math.atan(Math.exp(p[1]/WORLD*2*PI))-PI/2)*180/PI]}

const Q=window.OFFLINE_MAP394,$=id=>document.getElementById(id);
let records=[],active=null,cache=new Map(),pending=new Set(),queue=[],running=0,visiblePoints=[],hitPoints394=[],wanted=new Set(),hooks=null;
let layer,canvas,status,enabled=true,loading=false,connections=[],problem='',generation=0;
const say=s=>{problem=s;if(status)status.textContent=s};
const dataDate=rec=>{const m=rec.archive.metadata||{},d=m['planetiler:osm:osmosisreplicationtime']||m['osm:timestamp']||m['osm_timestamp']||m.timestamp||m.data_timestamp;return typeof d==='string'&&/^\d{4}-\d{2}-\d{2}/.test(d)?d.slice(0,10):'不明'};
function activate(rec){if(active===rec)return;active?.blob?.release?.();active=rec;generation++;tileRevision++;cache.clear();queue=[];pending.clear();wanted=new Set();problem='';lastPaintKey=''}
async function openExisting(name,stores){
 if(!window.indexedDB)return null;
 if(indexedDB.databases){try{const list=await indexedDB.databases();if(!list.some(d=>d.name===name))return null}catch{}}
 return new Promise((resolve,reject)=>{const req=indexedDB.open(name);let missing=false;req.onupgradeneeded=()=>{missing=true;req.transaction.abort()};req.onerror=()=>missing?resolve(null):reject(req.error);req.onblocked=()=>reject(Error('保存領域が使用中'));req.onsuccess=()=>{const db=req.result;if(!stores.every(s=>db.objectStoreNames.contains(s))){db.close();resolve(null);return}db.onversionchange=()=>db.close();resolve(db)}});
}
function read(db,store,fn){return new Promise((resolve,reject)=>{const t=db.transaction(store,'readonly'),r=fn(t.objectStore(store));t.oncomplete=()=>resolve(r.result);t.onerror=t.onabort=()=>reject(t.error||Error('保存領域を読み込めません'))})}
const packApi=window.OFFLINE_MAP_PACKS,lib=window.OFFLINE_LARGE_ARCHIVE;
function options(adapter){return {adapter,packApi,Archive}}
let storageSignature='';
async function refresh(force=true){
 if(loading)return;loading=true;const opened=[],next=[],sources=[];let failed=0;
 try{
  for(const name of ['offline-national-archive-v1','castle-transferred-map-v1']){
   const nat=await openExisting(name,['control','blobs']);
   if(!nat)continue;opened.push(nat);try{const manifest=await read(nat,'control',x=>x.get('active'));if(manifest)sources.push({name,nat,manifest})}catch{failed++}
  }
  const reg=await openExisting('offline-detail393',['archives']);
  let saved=[];
  if(reg){opened.push(reg);try{saved=await read(reg,'archives',x=>x.getAll(undefined,64))||[]}catch{failed++}}
  const signature=JSON.stringify([sources.map(x=>[x.name,x.manifest]),saved.map(x=>[x.id,x.saved,x.blob?.size])]);
  if(!force&&!failed&&signature===storageSignature){for(const c of opened)c.close();return}
  for(const {name,nat,manifest} of sources){try{const raw={getActive:()=>Promise.resolve(manifest),getBlob:key=>read(nat,'blobs',x=>x.get(key))},adapter=window.OFFLINE_MAP_COMPRESSION.wrap(raw,packApi);const rec=await lib.open(options(adapter));if(rec){rec.id=name+'/'+rec.id;next.push(rec)}}catch{failed++}}
  for(const rec of saved){try{if(!rec.blob||!rec.id)continue;next.push({...rec,archive:await new Archive(rec.blob).init()})}catch{failed++}}
  for(const r of records)r.blob.release?.();for(const c of connections)c.close();connections=opened;
  records=next;storageSignature=failed?'':signature;generation++;tileRevision++;active=null;lastPaintKey='';cache.clear();queue=[];pending.clear();wanted=new Set();problem='';
  status.textContent=records.length?'保存済み地図 '+records.length+'件・通信不要'+(failed?'（一部読み込み不可）':''):failed?'保存済み地図を読み込めません。元のアプリで修復してください。':'詳細地図未保存。全国地図の保存またはファイル取り込みをご利用ください。';
  hooks?.schedule();
 }catch(e){for(const c of opened)c.close();say('地図を確認できません：'+e.message)}
 finally{loading=false;window.CASTLE_MAP_STORAGE_STATUS?.()}
}
/* Verified, bounded-size file transfer between isolated iOS web apps. */
async function importTransfer(files,adapter,signal,onProgress){
 const metaFile=files.find(f=>f.name.endsWith('.json'));
 if(!metaFile){
  if(files.length!==1||!files[0].name.toLowerCase().endsWith('.pmtiles'))throw Error('PMTilesファイル1個、または転送用JSONと全分割ファイルを選択してください');
  return lib.installFile(files[0],{...options(adapter),estimate:()=>navigator.storage?.estimate?.(),signal,onProgress});
 }
 const check=(x,msg)=>{if(!x)throw Error(msg)};
 check(metaFile.size<4*1024*1024,'転送情報が大きすぎます');
 const meta=JSON.parse(await metaFile.text()),m=lib.sourceInfo(meta.manifest,packApi);
 check(meta.format==='offline-map-transfer-v1'&&meta.group===8&&typeof meta.id==='string'&&/^[a-f0-9]{24}$/.test(meta.id),'転送情報が不正です');
 const identity=await packApi.digest(new Blob([m.packs.map(p=>p.sha256).join('')]));
 check(identity.slice(0,24)===meta.id,'地図の転送IDが一致しません');
 const count=Math.ceil(m.packs.length/meta.group);
 check(files.length===count+1,'分割ファイルが不足しているか、余分なファイルがあります');
 const parts=[];
 for(let i=0;i<count;i++){
  const name='offline-map-'+meta.id+'-'+String(i+1).padStart(3,'0')+'.bin';
  const f=files.find(f=>f.name===name);
  const bytes=m.packs.slice(i*meta.group,(i+1)*meta.group).reduce((a,p)=>a+p.bytes,0);
  check(f&&f.size===bytes,'分割ファイル '+(i+1)+' の容量が一致しません');parts.push(f);
 }
 const verifiedAdapter={...adapter,activate:async(old,next)=>{const blob=lib.virtualBlob(next,adapter,packApi);try{const a=await new Archive(blob).init();check(a.schema===next.archive.schema,'地図形式が一致しません');return await adapter.activate(old,next)}finally{blob.release()}}};await packApi.store(verifiedAdapter,{estimate:()=>navigator.storage?.estimate?.()}).install(m,{signal,load:p=>{const i=Number(p.id.slice(5)),o=(i%meta.group)*lib.CHUNK;return parts[Math.floor(i/meta.group)].slice(o,o+p.bytes)},onInspect:v=>onProgress({phase:'hash',loaded:v.inspected,total:v.total}),onProgress:v=>onProgress({phase:'save',loaded:v.downloaded,total:v.total||1}),onVerify:v=>onProgress({phase:'verify',loaded:v.bytes,total:m.archive.bytes})});
 const rec=await lib.open(options(adapter));check(rec&&rec.datasetVersion===m.datasetVersion,'保存済み地図を開けません');rec.blob.release?.();return m;
}


/* Bidirectional map sharing: canonical store is identical to OFFLINE's. The
 * distribution is only read after a deliberate save/repair action. */
const COMMON_DB='offline-national-archive-v1',LEGACY_DB='castle-transferred-map-v1';
const ATLAS_BASE='https://notbluetooth.github.io/offline-tools/';
function mountAtlasControls(panel,h,importBusy){
 const make=(tag,label)=>{const n=document.createElement(tag);if(label)n.textContent=label;return n};
 const block=make('section');block.id='castle-atlas-save';block.className='v5-settings';
 const caption=make('p','日本全国軽量版：574 MB（最大ズーム13）。初回保存後は道路・鉄道・収録済み地名等を通信なしで表示します。未収録の建物・施設は表示できません。さらに詳しい地図はPMTilesで取り込めます。');
 const save=make('button','日本全国を保存（約574 MB）'),repair=make('button','全国地図を検証・修復'),stop=make('button','中止'),msg=make('p','保存状態を確認中…');
 save.type=repair.type=stop.type='button';stop.hidden=true;msg.setAttribute('role','status');
 const progress=make('progress');progress.max=1;progress.value=0;progress.hidden=true;
 const transfer=make('details'),summary=make('summary','OFFLINEに保存済み地図を渡す'),select=make('select'),prepare=make('button','書き出しを準備'),partBox=make('div'),ready=make('div'),note=make('p','同じブラウザ内の共通保存領域なら受け渡し不要です。iPhoneで別アプリとしてインストールした場合は、転送用JSONと全分割を「ファイル」に保存してOFFLINEで取り込みます。');
 select.setAttribute('aria-label','書き出す全国地図');prepare.type='button';partBox.className='actions';transfer.append(summary,note,select,prepare,partBox,ready);
 block.append(make('h3','日本全国のオフライン地図'),caption,save,repair,stop,progress,msg,transfer);panel.prepend(block);
 let ac=null,busy=false,snapshot=null,url=null,urlTimer=null,needsRepair=false,statusEpoch=0;
 const compact=window.OFFLINE_COMPACT_MAP,meta=window.OFFLINE_COMPACT_META;
 const clearURL=()=>{if(urlTimer)clearTimeout(urlTimer);urlTimer=null;if(url)URL.revokeObjectURL(url);url=null;ready.replaceChildren()};
 const say=s=>{msg.textContent=s};
 async function adapterFor(name,settings){return window.OFFLINE_MAP_COMPRESSION.wrap(await packApi.idbAdapter(name),packApi,settings)}
 function setBusy(v){busy=v;save.disabled=repair.disabled=prepare.disabled=select.disabled=v;for(const b of partBox.querySelectorAll('button'))b.disabled=v;stop.hidden=!(v&&ac)}
 async function syncStatus(){
  if(busy)return;
  const epoch=++statusEpoch;
  const current=records.find(r=>r.managed&&r.id.startsWith(COMMON_DB+'/'));
  let stored=null;try{const db=await openExisting(COMMON_DB,['control','blobs']);if(db){try{stored=await read(db,'control',x=>x.get('active'))}finally{db.close()}}}catch(e){if(epoch===statusEpoch&&!busy)say('保存領域を確認できません：'+e.message);return}
  if(busy||epoch!==statusEpoch)return;
  needsRepair=!!stored&&!current;
  save.textContent=needsRepair?'全国地図を修復・再開':current?'保存済み全国地図を開く':'日本全国を保存（約574 MB）';
  repair.hidden=!(stored?.datasetVersion===compact.VERSION);
  select.replaceChildren();
  for(const r of records.filter(r=>r.managed)){
   const n=make('option',r.name);n.value=r.id.startsWith(COMMON_DB+'/')?COMMON_DB:LEGACY_DB;select.append(n)
  }
  prepare.disabled=!select.options.length;select.disabled=!select.options.length;
  say(needsRepair?'保存済み地図を読み込めません。軽量版は不足分を修復できます。':current?'保存済み：'+current.name+'。OFFLINEでも共用できます（保存領域が同じ場合）。':'全国地図は未保存。地域地図・同梱地図は引き続き使えます。');
 }
 window.CASTLE_MAP_STORAGE_STATUS=syncStatus;
 async function acquire(force,batch=null){
  const result=(ok,status)=>({ok,status});if(busy||importBusy()||batch?.signal?.aborted)return result(false,'全国地図の保存を開始できません。');
  const existing=records.find(r=>r.managed&&r.id.startsWith(COMMON_DB+'/'));
  if(existing&&!force&&!needsRepair){await refresh(false);h.redraw();if(records.some(r=>r.managed&&r.id.startsWith(COMMON_DB+'/'))){say('保存済み全国地図を使用中。通信なし。');return result(true,'全国地図：保存済み');}needsRepair=true;}
  if(!navigator.onLine){say('初回保存・修復はWi-Fi接続が必要です。');return result(false,'全国地図：オフライン');}
  const conn=navigator.connection||navigator.webkitConnection||navigator.mozConnection,allowed=()=>navigator.onLine!==false&&(!conn?.type||['wifi','ethernet','unknown','other'].includes(conn.type));
  if(!allowed()){say('Wi-Fiに接続してください。');return result(false,'全国地図：Wi-Fiが必要です');}
  if(!batch&&!confirm('日本全国の軽量地図（最大約574 MB）を保存・検証します。Wi-Fi接続、モバイルデータ通信OFF、空き容量を確認してください。すでに保存した分割は再利用します。続けますか？'))return result(false,'中止');
  const ctl=new AbortController(),externalCancel=()=>ctl.abort();batch?.signal?.addEventListener('abort',externalCancel,{once:true});if(batch?.signal?.aborted)ctl.abort();ac=ctl;setBusy(true);progress.hidden=false;progress.value=0;
  const abort=()=>{if(!allowed())ctl.abort()};window.addEventListener('offline',abort);conn?.addEventListener?.('change',abort);
  let adapter;try{
   adapter=await adapterFor(COMMON_DB,{canCompress:false});const prev=await adapter.getActive(),target=compact.prepare(meta,packApi,lib);
   if(prev&&prev.datasetVersion!==target.datasetVersion)throw Error('別の全国地図が保存済みです。上書きせず既存地図を使用してください。');
   try{Promise.resolve(navigator.storage?.persist?.()).catch(()=>{})}catch{}
   await compact.install(meta,{...options(adapter),lib,base:ATLAS_BASE,estimate:()=>navigator.storage?.estimate?.(),signal:ctl.signal,allowed,onProgress:p=>{progress.value=Math.min(1,p.loaded/Math.max(1,p.total));say((p.phase==='check'?'保存済み分割を確認':p.phase==='verify'?'全分割を検証':'地図を保存')+' '+(p.loaded/1e6).toFixed(1)+' / '+(p.total/1e6).toFixed(1)+' MB'+(p.phase==='download'&&Number.isFinite(p.received)?'（受信 '+(p.received/1e6).toFixed(1)+' MB）':''));batch?.onProgress?.(msg.textContent,p)}});
   await packApi.mapIO((async()=>{while(loading){if(ctl.signal.aborted)throw Error('中止');await new Promise(r=>setTimeout(r,100));}await refresh();})(),30000);if(!records.some(r=>r.managed&&r.id.startsWith(COMMON_DB+'/')))throw Error('保存した全国地図を再度開けません');needsRepair=false;h.redraw();say('全国地図の保存・検証完了。通信なしで利用できます。');return result(true,'全国地図：保存・検証完了');
  }catch(e){say((ctl.signal.aborted?'保存を中止しました。':/insufficient storage|quota/i.test(String(e?.name)+' '+String(e?.message))?'端末の空き容量不足：全国地図を保存できません。':'保存できません：'+String(e?.message||e))+'。取得済み分割は保持し、次回再開できます。');return result(false,msg.textContent)}
  finally{batch?.signal?.removeEventListener('abort',externalCancel);const resultMessage=msg.textContent;adapter?.close();window.removeEventListener('offline',abort);conn?.removeEventListener?.('change',abort);ac=null;setBusy(false);progress.hidden=true;packApi.mapIO(syncStatus(),15000).catch(()=>{});say(resultMessage)}
 }
 save.onclick=()=>acquire(false);repair.onclick=()=>acquire(true);stop.onclick=()=>ac?.abort();
 const saveBlob=(blob,name)=>{clearURL();url=URL.createObjectURL(blob);const a=make('a',name+' を保存');a.download=name;a.href=url;ready.append(a);urlTimer=setTimeout(clearURL,180000);say('ファイルを準備しました。下のファイル名を押して保存してください。')};
 async function currentSnapshot(adapter){
  const m=await adapter.getActive();if(!snapshot||JSON.stringify(m)!==JSON.stringify(snapshot.manifest))throw Error('保存地図が変更されました。書き出しを準備し直してください');return m;
 }
 prepare.onclick=async()=>{
  if(busy||importBusy()||!select.value)return;setBusy(true);clearURL();partBox.replaceChildren();let a;
  try{
   const db=select.value;a=await adapterFor(db);const m=lib.sourceInfo(await a.getActive(),packApi);
   const rec=await lib.open(options(a));if(!rec)throw Error('保存済み地図がありません');rec.blob.release?.();
   const id=(await packApi.digest(new Blob([m.packs.map(p=>p.sha256).join('')]))).slice(0,24),group=8,count=Math.ceil(m.packs.length/group);
   snapshot={format:'offline-map-transfer-v1',id,group,manifest:m};const source=db;
   const metaButton=make('button','転送用JSONを準備');metaButton.type='button';metaButton.onclick=async()=>{if(busy||importBusy())return;let ad;try{ad=await adapterFor(source);await currentSnapshot(ad);saveBlob(new Blob([JSON.stringify(snapshot)],{type:'application/json'}),'offline-map-'+id+'.json')}catch(e){say(e.message)}finally{ad?.close()}};partBox.append(metaButton);
   for(let i=0;i<count;i++){const b=make('button','地図 '+(i+1)+' / '+count+' を準備');b.type='button';b.onclick=async()=>{
    if(busy||importBusy())return;setBusy(true);let ad;
    try{ad=await adapterFor(source);const man=await currentSnapshot(ad),chunks=man.packs.slice(i*8,(i+1)*8),out=[];for(let j=0;j<chunks.length;j++){const p=chunks[j],blob=await ad.getBlob(p.sha256);say('地図 '+(i+1)+' を検証中 '+(j+1)+' / '+chunks.length);if(!blob||blob.size!==p.bytes||await packApi.digest(blob)!==p.sha256)throw Error('地図が不足・破損しています');out.push(blob)}await currentSnapshot(ad);saveBlob(new Blob(out,{type:'application/octet-stream'}),'offline-map-'+id+'-'+String(i+1).padStart(3,'0')+'.bin')}catch(e){say('書き出せません：'+e.message)}finally{ad?.close();setBusy(false)}
   };partBox.append(b)}
   say('転送用JSONと '+count+' 個の分割を同じフォルダに保存してください。通信は不要です。')
  }catch(e){say('準備できません：'+e.message)}finally{a?.close();setBusy(false)}
 };
 select.onchange=()=>{snapshot=null;partBox.replaceChildren();clearURL()};window.addEventListener('pagehide',()=>{ac?.abort();clearURL()});
 return {syncStatus,isBusy:()=>busy,saveBatch:options=>acquire(false,options)};
}

function mount(h){
 hooks={schedule:h.redraw};canvas=document.createElement('canvas');canvas.id='castle-shared-canvas';canvas.setAttribute('aria-hidden','true');canvas.hidden=true;const atlas=$('atlas');atlas.parentNode.insertBefore(canvas,atlas);layer=canvas;
 // Local SVG detail also uses the national outline; its coordinates are in viewport space.
 const ns='http://www.w3.org/2000/svg',clip=document.createElementNS(ns,'clipPath'),shape=document.createElementNS(ns,'path');clip.id='castle-japan-detail-clip';clip.setAttribute('clipPathUnits','userSpaceOnUse');shape.setAttribute('clip-rule','evenodd');clip.append(shape);atlas.querySelector('defs').append(clip);
 
 status=document.createElement('span');status.id='coverage393';status.setAttribute('role','status');status.textContent='保存済み地図を確認中…';$('map-footer').insertBefore(status,$('scale'));
 const panel=document.createElement('section');panel.className='v5-settings';
 const title=document.createElement('h3');title.textContent='オフライン地図の保存・共用';
 const explanation=document.createElement('p');explanation.textContent='城アプリ単体で全国地図を保存できます。同じブラウザの保存済みPMTilesはOFFLINEと共用します。別々のiPhoneアプリの場合は、地図をファイルで渡してください。';
 const toggle=document.createElement('button');toggle.type='button';toggle.textContent='再利用地図：ON';toggle.setAttribute('aria-pressed','true');toggle.onclick=()=>{enabled=!enabled;toggle.textContent='再利用地図：'+(enabled?'ON':'OFF');toggle.setAttribute('aria-pressed',String(enabled));h.redraw()};
 const retry=document.createElement('button');retry.type='button';retry.textContent='保存済み地図を再確認';retry.onclick=refresh;
 const label=document.createElement('label');label.textContent='地図ファイルを取り込む（PMTiles、または転送用JSON＋全分割）';const file=document.createElement('input');file.type='file';file.accept='.pmtiles,.bin,.json';file.multiple=true;label.append(file);
 const msg=document.createElement('p');msg.setAttribute('role','status');const cancel=document.createElement('button');cancel.type='button';cancel.textContent='取り込み中止';cancel.hidden=true;let ac=null;const atlasControls=mountAtlasControls(panel,h,()=>!!ac);window.CASTLE_NATIONAL_MAP_SAVE=atlasControls.saveBatch;cancel.onclick=()=>ac?.abort();
 file.onchange=async()=>{const files=Array.from(file.files||[]);file.value='';if(!files.length||ac||atlasControls.isBusy())return;if(!confirm('端末内の地図を城アプリへ保存します。通信はしません。容量が必要です。続けますか？'))return;ac=new AbortController();file.disabled=true;cancel.hidden=false;let adapter;try{adapter=window.OFFLINE_MAP_COMPRESSION.wrap(await packApi.idbAdapter(COMMON_DB),packApi);if(await adapter.getActive()){adapter.close();adapter=window.OFFLINE_MAP_COMPRESSION.wrap(await packApi.idbAdapter(LEGACY_DB),packApi);if(await adapter.getActive()&&!confirm('城アプリ専用に取り込んだ地図を切り替えますか？ 共通地図は保持します。'))return;}await importTransfer(files,adapter,ac.signal,p=>{msg.textContent=(p.phase==='hash'?'整合性確認':p.phase==='verify'?'保存データ検証':'保存中')+' '+Math.min(100,Math.floor(p.loaded/Math.max(1,p.total)*100))+'%'});msg.textContent='保存完了。通信なしで使用できます。';await refresh()}catch(e){msg.textContent='取り込めません：'+e.message+'。既存の地図は維持します。'}finally{adapter?.close();ac=null;file.disabled=false;cancel.hidden=true}};
 const credit=document.createElement('a');credit.href='https://www.openstreetmap.org/copyright';credit.textContent='© OpenStreetMap contributors / ODbL';credit.target='_blank';credit.rel='noopener noreferrer';panel.append(title,explanation,toggle,retry,label,cancel,msg,credit);panel.id='shared-map-panel';document.querySelector('.online-map-settings')?.append(panel);
 $('map-footer').insertBefore(credit.cloneNode(true),$('scale'));document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!ac&&!atlasControls.isBusy())refresh(false)});refresh();
}


// These are conservative display windows, not a sovereignty polygon. Detailed
// tiles inside them may show their original coast; elsewhere use the outline
// clip to prevent foreign mainland/nearby island geometry appearing.

 // Conservative detailed-display windows; these are not international borders
 // or territorial-water claims. Outside them use the Japan-only coastline.
 const DOMESTIC_COAST_WINDOWS=[
 [131.35,33,142.55,41.72],[130.5,32.65,133.1,35.25],
 [129.0,30.5,132.9,34.05],[128,32.1,129.6,33.5],[129.02,34,129.74,34.83],
 [139,41.2,145.95,45.67],[145.1,43.05,147.1,44.67],[146.7,44.25,149.12,45.68],
 [122.85,24,128.55,27.7],[127.85,26.7,131.4,30.95],[131.1,25.7,131.5,26.1],
 [138.8,23.9,143.4,35.5],[136,20.35,136.16,20.5],[153.92,24.23,154.08,24.35],
 [131.82,37.18,131.93,37.29]
 ];
 
// Display windows are a union, not a land mask or an administrative border.
// A nonzero clip preserves overlaps and allows detailed shorelines and lake edges.
function clipDomestic(ctx,screen){
 ctx.beginPath();
 for(const r of DOMESTIC_COAST_WINDOWS){
  const p=screen(merc([r[0],r[3]])),q=screen(merc([r[2],r[1]]));
  ctx.rect(p[0],p[1],q[0]-p[0],q[1]-p[1]);
 }
 ctx.clip('nonzero');
}

 function domesticCoastWindow(lo,hi){return DOMESTIC_COAST_WINDOWS.some(b=>lo[0]>=b[0]&&lo[1]>=b[1]&&hi[0]<=b[2]&&hi[1]<=b[3])}
 // Only delete individually stored records wholly within these conservative
 // exclusion windows. Mixed national PMTiles must be kept intact.
 const FOREIGN_ONLY_WINDOWS=[[116,20,122.4,55],[122.4,33.9,128.9,55],[128.9,35,130.45,45.8],[130.45,45.85,156,60]];
 function foreignOnly(b){return Array.isArray(b)&&b.length===4&&b.every(Number.isFinite)&&b[0]<=b[2]&&b[1]<=b[3]&&FOREIGN_ONLY_WINDOWS.some(a=>b[0]>=a[0]&&b[1]>=a[1]&&b[2]<=a[2]&&b[3]<=a[3])}
let outlineCache={d:'',path:null},lastView=null,tileRevision=0,lastPaintKey='',tileFrame=0;
function scheduleTilePaint(){
 if(tileFrame||!lastView||document.hidden)return;
 tileFrame=requestAnimationFrame(()=>{tileFrame=0;if(lastView&&!document.hidden)renderShared(lastView)})
}
function trimTileCache(){
 while(cache.size>80){const k=[...cache.keys()].find(k=>!wanted.has(k));if(k===undefined)break;cache.delete(k)}
}
function renderShared(v){
 lastView={...v,center:[...v.center]};
 const viewport=v,pad=v.padding||{x:0,y:0};
 v={...v,width:v.width+2*pad.x,height:v.height+2*pad.y};
 const atlas=$('atlas'),land=$('land'),shape=land?.querySelector('path'),d=shape?.getAttribute('d')||'';
 const local=$('offline-vector-layer'),mask=$('castle-japan-detail-clip')?.firstElementChild;
 if(mask&&shape){const k=WORLD/360;const scope=DOMESTIC_COAST_WINDOWS.map(r=>{const a=merc(r.slice(0,2)).map(x=>x/k),b=merc(r.slice(2)).map(x=>x/k);return 'M'+a[0]+','+a[1]+'L'+b[0]+','+a[1]+'L'+b[0]+','+b[1]+'L'+a[0]+','+b[1]+'Z'}).join('');mask.setAttribute('clip-rule','nonzero');if(mask.getAttribute('d')!==scope)mask.setAttribute('d',scope);const tr=land.getAttribute('transform')||'';if(mask.getAttribute('transform')!==tr)mask.setAttribute('transform',tr)}
 if(local){if(v.region==='jp')local.setAttribute('clip-path','url(#castle-japan-detail-clip)');else local.removeAttribute('clip-path')}
 const hide=()=>{window.MAP_CARTOGRAPHY.clearMask();canvas.hidden=true;atlas.classList.remove('shared-map-active','shared-map-native-coast','map-street-detail');wanted.clear();for(const t of queue)pending.delete(t.k);queue=[];lastPaintKey=''};
 const show=(v.region==='jp'||enabled&&records.length)&&Number.isFinite(v.scale)&&v.scale>0&&v.width>0&&v.height>0&&d;
 if(!show){hide();return}
 const K=WORLD/360,res=K/v.scale,c=[v.center[0]*K,v.center[1]*K],a=[c[0]-v.width*res/2,c[1]-v.height*res/2],b=[c[0]+v.width*res/2,c[1]+v.height*res/2],visibleA=[c[0]-viewport.width*res/2,c[1]-viewport.height*res/2],visibleB=[c[0]+viewport.width*res/2,c[1]+viewport.height*res/2],cp=inv(c),target=Math.round(Math.log2(WORLD/(256*res)));
 // Keep a single national outline for overview, unsaved maps and visit fills.
 let nativeCoast=false;
 if(local){if(v.region==='jp')local.setAttribute('clip-path','url(#castle-japan-detail-clip)');else local.removeAttribute('clip-path')}
 const contains=r=>{const h=r.archive.h.bounds;return cp[0]>=h[0]&&cp[0]<=h[2]&&cp[1]>=h[1]&&cp[1]<=h[3]};
 const box=r=>{const h=r.archive.h.bounds,lo=merc(h.slice(0,2)),hi=merc(h.slice(2));return {lo,hi}};
 const overlaps=r=>{const {lo,hi}=box(r);return a[0]<hi[0]&&b[0]>lo[0]&&a[1]<hi[1]&&b[1]>lo[1]};
 const covers=r=>{const {lo,hi}=box(r);return visibleA[0]>=lo[0]&&visibleA[1]>=lo[1]&&visibleB[0]<=hi[0]&&visibleB[1]<=hi[1]};
 const ordered=(enabled?records:[]).filter(overlaps).sort((x,y)=>Number(contains(y))-Number(contains(x))||Number(covers(y))-Number(covers(x))||Math.abs(Math.min(target,x.archive.h.max)-target)-Math.abs(Math.min(target,y.archive.h.max)-target)||Number(y.managed)-Number(x.managed));
 if(ordered.length)activate(ordered[0]);else if(v.region!=='jp'){hide();return}else if(active){active=null;generation++;cache.clear();wanted.clear();queue=[];pending.clear();lastPaintKey=''}
 nativeCoast=v.region==='jp'&&!!active&&res<45;
 const dpr=Math.min(2,window.devicePixelRatio||1,4096/Math.max(v.width,v.height),Math.sqrt(8000000/(v.width*v.height))),w=Math.max(1,Math.round(v.width*dpr)),h=Math.max(1,Math.round(v.height*dpr));
 const landColor=getComputedStyle(shape).fill||'#e9eadf',seaColor=getComputedStyle($('maparea')).backgroundColor||'#b8d9eb';
 const paintKey=[v.region,v.center[0],v.center[1],v.scale,w,h,viewport.width,viewport.height,pad.x,pad.y,tileRevision,landColor,seaColor,nativeCoast,window.CASTLE_RAIL?.mapEnabled?.()].join('|');
 if(!canvas.hidden&&paintKey===lastPaintKey)return;
 // The canvas starts outside the viewport. Its transform origin remains the real camera origin.
 Object.assign(canvas.style,{left:-pad.x+'px',top:-pad.y+'px',right:'auto',bottom:'auto',width:v.width+'px',height:v.height+'px',transformOrigin:pad.x+'px '+pad.y+'px'});
 if(canvas.width!==w)canvas.width=w;if(canvas.height!==h)canvas.height=h;
 try{
  const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvasを利用できません');
  if(outlineCache.d!==d)outlineCache={d,path:new Path2D(d)};
  canvas.hidden=false;atlas.classList.add('shared-map-active');atlas.classList.toggle('shared-map-native-coast',nativeCoast);atlas.classList.toggle('map-street-detail',nativeCoast&&res<45);
  const rx=w/v.width,ry=h/v.height;
  ctx.setTransform(rx,0,0,ry,0,0);ctx.clearRect(0,0,v.width,v.height);ctx.lineJoin='round';ctx.lineCap='round';
  ctx.save();
  try{
   ctx.setTransform(rx*v.scale,0,0,-ry*v.scale,rx*(v.width/2-v.center[0]*v.scale),ry*(v.height/2+v.center[1]*v.scale));
   ctx.fillStyle=landColor;ctx.fill(outlineCache.path,'evenodd');
   ctx.setTransform(rx,0,0,ry,0,0);
   const view={a,b,visibleA,visibleB,res,w:v.width,h:v.height,viewportW:viewport.width,viewportH:viewport.height,padX:pad.x,padY:pad.y,region:v.region,nativeCoast,landColor,seaColor,screen:p=>[(p[0]-a[0])/res,(b[1]-p[1])/res],layers:{roads:true,rail:true,buildings:true,water:true,land:true,boundaries:v.region!=='jp',places:true}};
   if(v.region==='jp'){clipDomestic(ctx,view.screen);if(nativeCoast){const items=window.MAP_CARTOGRAPHY.draw(ctx,view);window.MAP_CARTOGRAPHY.svgMask(view,items)}else window.MAP_CARTOGRAPHY.clearMask();}else window.MAP_CARTOGRAPHY.clearMask();
   if(active)draw(ctx,view);else status.textContent='全国共通の日本地図・湖・航路を同梱表示中。道路の詳細地図は未保存です。';
  }finally{ctx.restore()}
  if(v.region==='jp'){const view={a,b,visibleA,visibleB,res,w:v.width,h:v.height,viewportW:viewport.width,viewportH:viewport.height,padX:pad.x,padY:pad.y,screen:p=>[(p[0]-a[0])/res,(b[1]-p[1])/res]};if(!window.MAP_CARTOGRAPHY.isOverview(view))window.MAP_CARTOGRAPHY.drawFerries(ctx,view,paintFerryWater);const pins=Array.from(document.querySelectorAll('#pins .pin')).map(n=>{const m=(n.getAttribute('transform')||'').match(/translate\(([-\d.]+)[ ,]+([-\d.]+)\)/);return m?[+m[1]+pad.x,+m[2]+pad.y]:null}).filter(Boolean);window.MAP_CARTOGRAPHY.majorLabels(ctx,view,pins)}else paintFerries(ctx);lastPaintKey=paintKey;if(problem)status.textContent=problem;
 }catch(e){hide();status.textContent='詳細地図を描画できません：'+e.message+'。概略地図を表示しています。'}
}
function requestTile(rec,z,x,y,k){if(cache.has(k)){const value=cache.get(k);cache.delete(k);cache.set(k,value);return}if(pending.has(k))return;pending.add(k);queue.push({rec,z,x,y,k})}
function pump(){while(running<3&&queue.length){const t=queue.shift();if(t.rec!==active||!wanted.has(t.k)){pending.delete(t.k);continue}running++;const gen=generation;t.rec.archive.tile(t.z,t.x,t.y).then(v=>{if(t.rec===active&&gen===generation){cache.set(t.k,v);tileRevision++;trimTileCache()}}).catch(e=>{if(t.rec===active&&gen===generation){cache.set(t.k,null);tileRevision++;say('一部の詳細地図を読み込めません：'+e.message)}}).finally(()=>{running--;if(gen===generation&&t.rec===active){pending.delete(t.k);scheduleTilePaint()}pump()})}}
const LAYERS=['land','landuse','landcover','sites','ocean','water_polygons','buildings','street_polygons','water_lines','dam_polygons','pier_polygons','dam_lines','pier_lines','boundaries','streets','bridges','ferries','aerialways','street_labels','place_labels','places','water_labels','water_lines_labels','water_polygons_labels','boundary_labels','street_labels_points','streets_polygons_labels','public_transport','pois','addresses'];
const layerCache394=new WeakMap();function groupLayers394(features){let grouped=layerCache394.get(features);if(!grouped){grouped=new Map();for(const f of features){if(!grouped.has(f.layer))grouped.set(f.layer,[]);grouped.get(f.layer).push(f)}layerCache394.set(features,grouped)}return grouped}

function stationKind(p,info){
 const tags=[p.kind,p.kind_detail,p.class,p.subclass,p.railway,p.public_transport,p.highway].map(x=>String(x||'').toLowerCase());
 if(tags.some(x=>/^(subway_entrance|entrance|tram_stop|bus_stop|bus_station|stop_position|platform|aerialway_station)$/.test(x))||['地下鉄入口','停留所','バス停','バスターミナル','索道駅'].includes(info?.kind))return 'minor';
 if(tags.some(x=>/^(station|halt|train_station|railway_station|subway_station|railway)$/.test(x))||info?.kind==='駅')return 'station';
 return ''
}
function showTileStation(p,info,lon,lat,view){
 const kind=stationKind(p,info);if(!kind)return true;
 const scale=WORLD/360/view.res,api=window.CASTLE_RAIL;
 if(view.region==='jp'&&api?.mapEnabled?.()===false)return false;
 if(kind==='station'&&view.region==='jp'&&api?.matchingStation?.(info?.name||p['name:ja']||p.name_ja||p.name,lon,lat))return false;
 return scale>=(kind==='minor'?30000:14000)
}

function poiGroup395(info,p){const k=info?.kind||'';if(p.shop||['スーパー','コンビニ','商業施設','百貨店','店舗','ドラッグストア'].includes(k))return 'shop';if(['駅','地下鉄入口','停留所','バス停','バスターミナル','空港','フェリー乗り場','索道駅'].includes(k))return 'transport';if(['飲食店','カフェ'].includes(k))return 'food';if(['病院','診療所','歯科','薬局','AED','トイレ','警察','消防署','飲料水'].includes(k))return 'essential';if(['城','遺跡','博物館','美術館','公園','観光施設','展望地点','記念碑','史跡'].includes(k))return 'sight';return 'other'}
function poiFilter395(info,p,mode){return mode==='all'||mode===poiGroup395(info,p)}

function mapLabelRank(p,layer,info,res){
 const H=window.MAP_CARTOGRAPHY,kind=String(p.kind||p.class||'').toLowerCase(),detail=String(p.kind_detail||p.subclass||'').toLowerCase(),group=poiGroup395(info,p),z=H.zoom(res);
 const tags=[kind,detail,p.historic,p.tourism,p.amenity].map(x=>String(x||'').toLowerCase());
 const historical=tags.some(x=>/^(castle|ruins|archaeological_site|museum|monument|historic|memorial|fort|fortress)$/.test(x))||['城','遺跡','博物館','史跡','記念碑'].includes(info?.kind);
 const poi=layer==='pois'||layer==='public_transport',name=H.cleanName(p);
 if([name,info?.name,p.name,p['name:ja'],p.name_ja,p['name:en'],p.name_en].some(n=>/^(お菓子の城|熱海城|Atami Castle|Okashi no Shiro)$/.test(String(n||'').trim())))return null;
 if(Number.isFinite(p.min_zoom)&&z+0.35<p.min_zoom)return null;
 if(layer==='public_transport'||group==='transport'&&poi)return res<=120?1:null;
 if(layer==='place_labels'||layer==='places'){
  const type=kind==='locality'?detail:kind;
  if(/^(country|state|province|region)$/.test(type))return res>180?0:null;
  if(type==='city')return H.cityAllowed(name,res)?1:null;
  if(/^(town|municipality|borough|suburb|quarter)$/.test(type))return res<=100?3:null;
  if(/^(village|hamlet|neighbourhood|isolated_dwelling)$/.test(type))return res<=22?6:null;
  if(/^(island|islet)$/.test(type))return res<=200?4:null;
  return res<=35?5:null;
 }
 if(/^water.*labels/.test(layer))return res<=350?2:null;
 if(poi){if(historical)return res<=90?0:null;if(group==='essential')return res<=8?3:null;if(group==='sight')return res<=10?4:null;if(group==='food'||group==='shop')return res<=3?7:null;return res<=2?8:null;}
 if(layer==='addresses')return res<=1.5?9:null;
 if(/^street/.test(layer))return res<=(/motorway|trunk|primary/.test(detail||kind)?20:4)?6:null;
 return res<=18?7:null;
}

function drawPoi395(ctx,x,y,g,res){const spec={shop:['#b86d26','店'],transport:['#2465a0','駅'],food:['#ad553d','食'],essential:['#b64c64','＋'],sight:['#7353a0','観'],other:['#527b59','・']}[g]||['#527b59','・'];const r=res<=3?7:4.5;ctx.save();ctx.beginPath();ctx.arc(x,y,r,0,2*PI);ctx.fillStyle=spec[0];ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=1.3;ctx.stroke();if(res<=3){ctx.font='bold 9px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#fff';ctx.fillText(spec[1],x,y+.5)}ctx.restore()}

// Keep native geometry in tile-local coordinates. Panning and pin-only
// refreshes no longer expand every vertex into screen coordinates.
const nativeGeometry=new WeakMap(),textWidths=new Map();
function featureGeometry(q){
 let g=nativeGeometry.get(q);if(g)return g;
 const path=q.type===1?null:new Path2D(),extent=q.extent||4096;
 let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
 for(const ring of q.paths){for(let i=0;i<ring.length;i++){
  const x=ring[i][0]/extent,y=ring[i][1]/extent;
  minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);
  if(path)i?path.lineTo(x,y):path.moveTo(x,y)
 }if(path&&q.type===3&&ring.length)path.closePath()}
 g={path,minX,minY,maxX,maxY};nativeGeometry.set(q,g);return g
}
function cachedTextWidth(ctx,name){if(textWidths.has(name))return textWidths.get(name);const w=Math.min(180,ctx.measureText(name).width);textWidths.set(name,w);if(textWidths.size>1024)textWidths.delete(textWidths.keys().next().value);return w}


 // Keep source line components separate. Do not close lines, join endpoints,
 // interpolate across missing tiles, or use the terrestrial coastline clip.
 let ferryFrame=null;
 function isFerry(q){return q.type===2&&(q.layer==='ferries'||q.props?.kind==='ferry'||q.props?.class==='ferry'||q.props?.route==='ferry')}
 function traceFerry(ctx,paths,px){
  for(const path of paths||[]){if(path.length<2)continue;for(let j=0;j<path.length;j++){const p=px(path[j]);if(j)ctx.lineTo(p[0],p[1]);else ctx.moveTo(p[0],p[1])}}
 }

 // Refine only loaded high-resolution coastline tiles. Unavailable tiles
 // retain the overview mask; do not fabricate missing water geometry.
 function paintFerryWater(ctx,frame=ferryFrame){
  if(!frame?.precise)return;
  const {tiles,step,view,lo,hi}=frame,width=step/view.res;
  ctx.save();ctx.fillStyle='#fff';ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
  const lower=view.screen(lo),upper=view.screen(hi);
  ctx.beginPath();ctx.rect(lower[0],upper[1],upper[0]-lower[0],lower[1]-upper[1]);ctx.clip();
  for(const t of tiles){
   const f=cache.get(t.k);if(!f)continue;const grouped=groupLayers394(f);
   const land=(grouped.get('land')||[]).filter(q=>q.type===3&&q.extent>0),ocean=(grouped.get('ocean')||[]).filter(q=>q.type===3&&q.extent>0),water=(grouped.get('water_polygons')||[]).filter(q=>q.type===3&&q.extent>0);
   if(!land.length&&!ocean.length&&!water.length)continue;
   const xy=view.screen([t.x*step-WORLD/2,WORLD/2-t.y*step]);
   ctx.save();ctx.beginPath();ctx.rect(xy[0],xy[1],width,width);ctx.clip();
   if(land.length||ocean.length){ctx.globalCompositeOperation='source-over';ctx.fillRect(xy[0],xy[1],width,width)}
   const fill=features=>{for(const q of features){ctx.beginPath();for(const path of q.paths||[]){if(path.length<3)continue;for(let i=0;i<path.length;i++){const p=path[i],x=xy[0]+p[0]/q.extent*width,y=xy[1]+p[1]/q.extent*width;i?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.closePath()}ctx.fill('nonzero')}};
   ctx.globalCompositeOperation='destination-out';fill(land);
   ctx.globalCompositeOperation='source-over';fill(ocean);fill(water);
   ctx.restore()
  }
  ctx.restore()
 }
 function paintFerries(ctx,frame=ferryFrame){
  if(!frame||!frame.view.layers.rail)return;
  const {tiles,step,view,lo,hi}=frame,width=step/view.res;
  ctx.save();ctx.strokeStyle='#537e9a';ctx.lineWidth=1.35;ctx.lineCap='butt';ctx.lineJoin='round';ctx.setLineDash([]);
  const lower=view.screen(lo),upper=view.screen(hi);ctx.beginPath();ctx.rect(lower[0],upper[1],upper[0]-lower[0],lower[1]-upper[1]);ctx.clip();
  for(const t of tiles){
   const f=cache.get(t.k);if(!f)continue;
   const grouped=groupLayers394(f),lines=[...(grouped.get('ferries')||[]),...(grouped.get('streets')||[]).filter(isFerry),...(grouped.get('bridges')||[]).filter(isFerry)];
   if(!lines.length)continue;
   const xy=view.screen([t.x*step-WORLD/2,WORLD/2-t.y*step]);
   ctx.save();ctx.beginPath();ctx.rect(xy[0],xy[1],width,width);ctx.clip();ctx.beginPath();
   for(const q of lines)if(isFerry(q)&&q.extent>0)traceFerry(ctx,q.paths,p=>[xy[0]+p[0]/q.extent*width,xy[1]+p[1]/q.extent*width]);
   ctx.stroke();ctx.restore()
  }ctx.restore()
 }

// Choose the resolution from the actual screen; the extra ring must not lower it.
function bufferedTilePlan(view,h,lo,hi){
 const a=view.a,b=view.b,va=view.visibleA||a,vb=view.visibleB||b;
 let z=clamp(Math.round(Math.log2(WORLD/(256*view.res))),h.min,h.max),step,core,outer;
 const range=(a,b,n,step)=>{if(a[0]>hi[0]||b[0]<lo[0]||a[1]>hi[1]||b[1]<lo[1])return null;const xf=v=>clamp(Math.floor((v+WORLD/2)/step),0,n-1),yf=v=>clamp(Math.floor((WORLD/2-v)/step),0,n-1);return [xf(Math.max(a[0],lo[0])),xf(Math.min(b[0],hi[0])),yf(Math.min(b[1],hi[1])),yf(Math.max(a[1],lo[1]))];};
 const count=r=>r?(r[1]-r[0]+1)*(r[3]-r[2]+1):0;
 for(;;){const n=2**z;step=WORLD/n;core=range(va,vb,n,step);outer=range(a,b,n,step);if(count(core)<=48||z<=h.min)break;z--;}
 if(!outer||count(core)>48||count(outer)>512)return null;
 const cx=((va[0]+vb[0])/2+WORLD/2)/step-.5,cy=(WORLD/2-(va[1]+vb[1])/2)/step-.5,priority=t=>(t.x-cx)**2+(t.y-cy)**2;
 const onScreen=t=>!!core&&t.x>=core[0]&&t.x<=core[1]&&t.y>=core[2]&&t.y<=core[3],tiles=[];
 for(let x=outer[0];x<=outer[1];x++)for(let y=outer[2];y<=outer[3];y++)tiles.push({x,y});
 tiles.sort((u,v)=>Number(onScreen(v))-Number(onScreen(u))||priority(u)-priority(v));
 return {z,step,tiles:tiles.slice(0,80),priority:t=>Number(!onScreen(t))*1e6+priority(t)};
}
function draw(ctx,view){ferryFrame=null;visiblePoints=[];hitPoints394=[];if(!active){if($('coverage393'))$('coverage393').textContent='概略地図 · 詳細地図を保存すると施設名・道路が表示されます';return}const rec=active,h=rec.archive.h,a=view.a,b=view.b,lo=merc(h.bounds.slice(0,2)),hi=merc(h.bounds.slice(2));if(a[0]>hi[0]||b[0]<lo[0]||a[1]>hi[1]||b[1]<lo[1]){$('coverage393').textContent='この範囲の詳細地図は未保存';wanted=new Set();return}const plan=bufferedTilePlan(view,h,lo,hi);
 if(!plan){wanted.clear();$('coverage393').textContent='広域表示：同梱地図を使用中';return}
 const {z,step,priority}=plan;const tiles=plan.tiles.map(t=>({...t,k:rec.id+'/'+z+'/'+t.x+'/'+t.y}));wanted=new Set(tiles.map(t=>t.k));queue=queue.filter(t=>{if(wanted.has(t.k))return true;pending.delete(t.k);return false});for(const t of tiles)requestTile(rec,z,t.x,t.y,t.k);queue.sort((u,v)=>priority(u)-priority(v));trimTileCache();pump();
ferryFrame={tiles,step,view,lo,hi,precise:rec.archive.schema==='protomaps'&&z>=10&&view.nativeCoast};let loaded=0,loading=0,labels=[],width=step/view.res;const layers=view.layers;ctx.save();for(const t of tiles){if(!cache.has(t.k)){loading++;continue}const f=cache.get(t.k);if(!f)continue;loaded++;const xy=view.screen([t.x*step-WORLD/2,WORLD/2-t.y*step]);ctx.save();ctx.beginPath();ctx.rect(xy[0],xy[1],width+.4,width+.4);ctx.clip();const lower=view.screen(lo),upper=view.screen(hi);ctx.beginPath();ctx.rect(lower[0],upper[1],upper[0]-lower[0],lower[1]-upper[1]);ctx.clip();const grouped=groupLayers394(f);const preciseBase=rec.archive.schema==='protomaps'&&z>=10&&view.nativeCoast&&(grouped.has('land')||grouped.has('ocean'));if(preciseBase){ctx.fillStyle=view.seaColor||'#bad8e8';ctx.fillRect(xy[0],xy[1],width,width)}const nx0=(-xy[0]-32)/width,ny0=(-xy[1]-32)/width,nx1=(view.w-xy[0]+32)/width,ny1=(view.h-xy[1]+32)/width;ctx.translate(xy[0],xy[1]);ctx.scale(width,width);for(const layer of LAYERS){if(!window.MAP_CARTOGRAPHY.allowAdministrativeLayer(layer,view.region||'jp'))continue;for(const q of grouped.get(layer)||[]){if(isFerry(q))continue;const p=q.props,kind=String(p.kind||''),rail=p.rail===true||/^(rail|subway|tram|light_rail|monorail|narrow_gauge|funicular)$/.test(kind);const geom=featureGeometry(q);if(geom.maxX<nx0||geom.minX>nx1||geom.maxY<ny0||geom.minY>ny1)continue;const px=v=>[xy[0]+v[0]/q.extent*width,xy[1]+v[1]/q.extent*width];if(q.type===3){let color=null;if((layer==='land'||layer==='ocean'||layer==='water_polygons')&&rec.archive.schema==='protomaps'&&(!view.nativeCoast||z<10))continue;if((layer==='ocean'||layer==='water_polygons')&&layers.water)color=view.seaColor||'#b8d9eb';if(['land','landuse','landcover','sites'].includes(layer)&&layers.land&&(layer==='land'||view.res<=350))color=/wood|forest|park|grass|garden|recreation/.test(kind)?'#d6e5c9':layer==='land'?(view.landColor||'#edf0e5'):'#e1e3d0';if(layer==='buildings'&&layers.buildings&&view.res<=5)color='#d8cdc2';if((layer==='dam_polygons'||layer==='pier_polygons')&&layers.water)color='#c5c0af';if(layer==='street_polygons'&&layers.roads)color='#fefbf4';if(!color)continue;ctx.fillStyle=color;ctx.fill(geom.path,'nonzero');if(layer==='buildings'&&view.res<=2.5){ctx.strokeStyle='#b4a79b';ctx.lineWidth=.65/width;ctx.stroke(geom.path)}}else if(q.type===2&&!/labels/.test(layer)){let color=null,w=1;if(['streets','bridges'].includes(layer)){if(rail&&layers.rail){color='#697b7b';w=1.6}else if(!rail&&layers.roads){const big=/motorway|trunk|primary|secondary/.test(kind);color=big?(kind==='motorway'?'#eec980':'#f7dfa9'):'#fffdf8';w=big?clamp(18/view.res,2,10):clamp(7/view.res,1,6)}}if(layer==='water_lines'&&layers.water){color='#a6cde5';w=2}if(['dam_lines','pier_lines'].includes(layer)&&layers.water){color='#989486';w=2}if(layer==='boundaries'&&layers.boundaries){color='#ae91b7';w=1}if(layer==='aerialways'&&layers.rail){color='#778f9f';w=1.3}if(!color)continue;if(['streets','bridges'].includes(layer)&&!rail&&view.res<10){ctx.strokeStyle='#bbb9ae';ctx.lineWidth=(w+1.4)/width;ctx.stroke(geom.path)}ctx.strokeStyle=color;ctx.lineWidth=w/width;if(rail||p.tunnel)ctx.setLineDash(rail?[6/width,3/width]:[4/width,4/width]);ctx.stroke(geom.path);ctx.setLineDash([])}if(!layers.places||view.region==='jp'&&window.MAP_CARTOGRAPHY.isOverview(view))continue;const poi=layer==='pois'||layer==='public_transport',address=layer==='addresses';const info=(poi||address)?Q.place(p,address?'住所番号':null,poi):null;if(poi&&!poiFilter395(info,p,$('poiMode395')?.value||'all'))continue;const name=window.MAP_CARTOGRAPHY.cleanName(p,/street|addresses/.test(layer))||(address&&!info?.unnamed?info?.name:'');if(!name||poi&&info?.unnamed)continue;if(!poi&&!address&&!/labels|places/.test(layer))continue;if(address&&view.res>1.5)continue;const priority=mapLabelRank(p,layer,info,view.res);if(priority===null)continue;if(!q.paths.length||!q.paths[0].length)continue;const g=q.paths[0][Math.floor(q.paths[0].length/2)],s=px(g);if(s[0]<xy[0]||s[0]>=xy[0]+width||s[1]<xy[1]||s[1]>=xy[1]+width||s[0]<0||s[1]<0||s[0]>view.w||s[1]>view.h)continue;const ll=inv([t.x*step-WORLD/2+g[0]/q.extent*step,WORLD/2-t.y*step-g[1]/q.extent*step]);if(!showTileStation(p,info,ll[0],ll[1],view))continue;labels.push({...info,name,p:ll,s,poi,kind:info?.kind||'地名',priority,shop:!!p.shop,group:poi?poiGroup395(info,p):'',source:rec.name,sourceDate:dataDate(rec)})}}ctx.restore()}
ctx.font='12px '+window.MAP_CARTOGRAPHY.font;ctx.textAlign='left';ctx.textBaseline='alphabetic';labels.sort((a,b)=>a.priority-b.priority||a.name.localeCompare(b.name,'ja'));const used=new Map(),markerCells=new Map(),seenLabels=new Set();const castleMarkers=Array.from(document.querySelectorAll('#pins .pin')).map(n=>{const m=(n.getAttribute('transform')||'').match(/translate\(([-\d.]+)[ ,]+([-\d.]+)\)/);return m?[+m[1]+(view.padX||0),+m[2]+(view.padY||0)]:null}).filter(Boolean);for(const l of labels){const [x,y]=l.s;const id=l.name+'|'+Math.round(x/12)+'|'+Math.round(y/12);if(seenLabels.has(id))continue;seenLabels.add(id);if(l.poi)visiblePoints.push(l);const tw=cachedTextWidth(ctx,l.name),box=[x-2,y-20,x+tw+12,y+3];if(castleMarkers.some(p=>box[0]<p[0]+15&&box[2]>p[0]-15&&box[1]<p[1]+15&&box[3]>p[1]-15))continue;const cells=[];for(let i=Math.floor(box[0]/96);i<=Math.floor(box[2]/96);i++)for(let j=Math.floor(box[1]/32);j<=Math.floor(box[3]/32);j++)cells.push(i+':'+j);if(cells.some(k=>(used.get(k)||[]).some(b=>box[0]<b[2]&&box[2]>b[0]&&box[1]<b[3]&&box[3]>b[1])))continue;for(const k of cells){if(!used.has(k))used.set(k,[]);used.get(k).push(box)}if(l.poi&&l.unnamed&&view.res>2.5)continue;if(l.poi){const mk=Math.floor(x/14)+':'+Math.floor(y/14);if(!markerCells.has(mk)){markerCells.set(mk,l);hitPoints394.push(l);drawPoi395(ctx,x,y,l.group,view.res)}}ctx.lineWidth=3;ctx.strokeStyle='#fff';ctx.strokeText(l.name,x+9,y-6,180);ctx.fillStyle='#273d34';ctx.fillText(l.name,x+9,y-6,180)}ctx.restore();$('coverage393').textContent=loaded?rec.name+(rec.bundled?' · 限定収録・通信なし':rec.datasetVersion==='japan-compact-20261206-z13'?' · 全国軽量版・通信なし（最大z13）':' · 保存済み詳細地図（通信なし）')+' · データ時点 '+dataDate(rec)+(loading?' · 表示準備中':'')+(rec.bundled||rec.datasetVersion==='japan-compact-20261206-z13'?' · 一部の施設・地物は未収録':view.res>12?' · 店舗を見るには拡大':' · 地図上の施設 '+visiblePoints.length+'件'):loading?'保存済み詳細地図を展開中…':'この範囲の詳細タイルはありません';}

window.CASTLE_MAP_PERF_TEST={bufferedTilePlan,domesticCoastWindow,featureGeometry,cachedTextWidth,stationKind,showTileStation,foreignOnly,traceFerry,isFerry};
const original=window.CASTLE_OFFLINE_DETAIL;
window.CASTLE_OFFLINE_DETAIL={...original,init(h){original.init(h);mount(h)},draw(v){renderShared(v);original.draw(v)}};
})();
