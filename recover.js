'use strict';
(()=>{
 const $=id=>document.getElementById(id),base=new URL('./',location.href),prefix='shiro-archive:'+base.href+':',policyName=prefix+'update-policy-v1',approval=new URL('__castle_update_approval__',base).href,infoMarker=new URL('__castle_info_update__',base).href;
 const delay=ms=>new Promise(r=>setTimeout(r,ms)),valid=v=>typeof v==='string'&&/^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(v);
 const say=s=>$('status').textContent=s;
 const timeout=(p,ms,label)=>new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(Error(label+'：応答がありません')),ms);Promise.resolve(p).then(v=>{clearTimeout(t);resolve(v);},e=>{clearTimeout(t);reject(e);});});
 function workerVersion(w=navigator.serviceWorker?.controller){return new Promise(resolve=>{if(!w)return resolve(null);const ch=new MessageChannel();let done=false;const finish=v=>{if(done)return;done=true;clearTimeout(timer);ch.port1.close();resolve(valid(v)?v:null);};const timer=setTimeout(()=>finish(null),1000);ch.port1.onmessage=e=>finish(e.data?.version);try{w.postMessage({type:'CASTLE_VERSION'},[ch.port2]);}catch{finish(null);}});}
 function parse(j){if(!j||!valid(j.version)||!Array.isArray(j.files)||j.files.length<5||j.files.length>256||new Set(j.files).size!==j.files.length||!j.files.includes('./')||!j.files.includes('./index.html')||!j.files.includes('./version.json')||!j.files.every(f=>typeof f==='string'&&f.length<=256&&(f==='./'||/^\.\/(?:[A-Za-z0-9][A-Za-z0-9_.-]{0,80}\/)*[A-Za-z0-9][A-Za-z0-9_.-]{0,80}$/.test(f)))||!j.assets||typeof j.assets!=='object'||Array.isArray(j.assets))throw Error('公開版の更新情報が不正です');const names=j.files.filter(f=>f!=='./'&&f!=='./version.json').map(f=>f.slice(2));if(Object.keys(j.assets).length!==names.length||!names.every(n=>{const a=j.assets[n];return Object.prototype.hasOwnProperty.call(j.assets,n)&&a&&Number.isSafeInteger(a.bytes)&&a.bytes>=1&&a.bytes<=20000000&&typeof a.sha256==='string'&&/^[a-f0-9]{64}$/.test(a.sha256)}))throw Error('公開版の更新情報が不正です');return j;}
 async function latest(){
  const u=new URL('version.json',base);u.searchParams.set('recovery',String(Date.now()));
  const ctrl=new AbortController(),t=setTimeout(()=>ctrl.abort(),15000);
  try{const r=await fetch(u,{cache:'no-store',credentials:'same-origin',redirect:'error',signal:ctrl.signal});if(!r.ok)throw Error('公開情報 HTTP '+r.status);
   const raw=new Uint8Array(await r.arrayBuffer()),j=parse(JSON.parse(new TextDecoder().decode(raw)));return {j,raw};
  }finally{clearTimeout(t);}
 }
 const verified=async(r,a)=>{if(!r||!r.ok||r.status!==200||r.type==='opaque')return false;const b=await r.clone().arrayBuffer();if(b.byteLength!==a.bytes)return false;return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),v=>v.toString(16).padStart(2,'0')).join('')===a.sha256;};
 const CACHE_TIMEOUT=20000,RELEASE=window.CASTLE_RELEASE_STORE,contentStore=RELEASE?.makeStore(base.href);
 async function cached(c,u,a){try{if(contentStore)return await timeout(contentStore.read(c,u,a),CACHE_TIMEOUT,'保存ファイルの検証');const r=await timeout(c.match(u),CACHE_TIMEOUT,'保存ファイルの読み込み');return await timeout(verified(r,a),CACHE_TIMEOUT,'保存ファイルの検証')?r:null;}catch{return null;}}
 async function networkAsset(n,a){
  const u=new URL(n,base);u.searchParams.set('recoveryAsset',String(Date.now()));
  const ctrl=new AbortController(),t=setTimeout(()=>ctrl.abort(),40000);
  try{const r=await fetch(u,{cache:'no-store',credentials:'same-origin',redirect:'error',signal:ctrl.signal});
   if(!r.ok)throw Error('HTTP '+r.status);const b=await r.arrayBuffer();
   const copy=new Response(b,{status:200,headers:r.headers});
   if(!await timeout(verified(copy,a),CACHE_TIMEOUT,'ファイル検証'))throw Error('公開ファイルの照合不一致');return copy;
  }finally{clearTimeout(t);}
 }
 async function useCurrent(version){const worker=navigator.serviceWorker?.controller;if(!worker)return false;const ch=new MessageChannel();try{return await timeout(new Promise(resolve=>{ch.port1.onmessage=e=>resolve(e.data?.ok===true&&e.data.version===version);worker.postMessage({type:'CASTLE_USE_CURRENT',version},[ch.port2]);}),30000,'新版の再検証');}catch{return false}finally{ch.port1.close()}}
 async function rangeAsset(n,start,end){const u=new URL(n,base);u.searchParams.set('recoveryAsset','range');const ctrl=new AbortController(),t=setTimeout(()=>ctrl.abort(),15000);try{const r=await fetch(u,{cache:'no-store',credentials:'same-origin',redirect:'error',headers:{Range:'bytes='+start+'-'+end},signal:ctrl.signal});const b=await r.arrayBuffer();return new Response(b,{status:r.status,headers:r.headers});}finally{clearTimeout(t)}}
 async function stage(j,raw){
  const name=prefix+'v'+j.version,c=await timeout(caches.open(name),CACHE_TIMEOUT,'新版の保存領域を開く');
  const oldNames=(await timeout(caches.keys(),CACHE_TIMEOUT,'保存領域の確認')).filter(k=>k!==name&&k.startsWith(prefix+'v')&&valid(k.slice((prefix+'v').length))).sort((a,b)=>b.localeCompare(a,undefined,{numeric:true})).slice(0,2);
  const previous=await Promise.all(oldNames.map(async k=>{const cache=await timeout(caches.open(k),CACHE_TIMEOUT,'旧版を開く');let assets=null;try{assets=(await (await cache.match(new URL('version.json',base).href)).json()).assets;}catch{}return {cache,assets};}));
  const dedup=j.storage==='cas-v1'&&!!contentStore;
  const put=(key,r,a)=>dedup?contentStore.write(c,key,r,a,true):c.put(key,r.clone());
  const assets=Object.entries(j.assets),total=j.files.length;let cursor=0,completed=0,failed=null;let missingBytes=0;for(const [n,a] of assets){if(!await cached(c,new URL(n,base).href,a)&&!(dedup&&await timeout(contentStore.byHash(a),CACHE_TIMEOUT,'共有データ確認').catch(()=>null)))missingBytes+=a.bytes;}try{const e=await timeout(Promise.resolve(navigator.storage?.estimate?.()),5000,'容量確認');if(e&&Number.isFinite(e.quota)&&Number.isFinite(e.usage)&&missingBytes>Math.max(0,e.quota-e.usage))throw Error('空き容量不足：旧版は保持');}catch(e){if(/空き容量不足/.test(String(e?.message)))throw e;}
  $('progress').value=0;
  const show=()=>{ $('progress').value=completed;say('Ver.'+j.version+'：'+completed+' / '+total+' ファイルを検証済み。アプリ本体を保存中…'); };
  show();
  async function work(){while(!failed&&cursor<assets.length){
   const [n,a]=assets[cursor++],u=new URL(n,base).href;
   try{
    let r=await cached(c,u,a);
    if(!r){if(dedup)r=await contentStore.byHash(a).catch(()=>null);let candidate=null;
     if(!r)for(const old of previous){r=await cached(old.cache,u,a);if(r)break;const hint=old.assets?.[n];if(!candidate&&a.chunks&&hint)candidate=await cached(old.cache,u,hint);}
     if(!r&&candidate&&RELEASE)try{const d=await timeout(RELEASE.delta(candidate,a,(s,e)=>rangeAsset(n,s,e)),90000,'差分取得');if(d)r=d.response;}catch{}
     if(!r)r=await timeout(networkAsset(n,a),65000,n+' の取得');
     await timeout(put(u,r,a),CACHE_TIMEOUT,n+' の保存');
    }
    completed++;
    if(n==='index.html'){await timeout(put(base.href,r,a),CACHE_TIMEOUT,'起動ページの保存');completed++;}
    if(!failed)show();
   }catch(e){if(!failed)failed=Error(n+'：'+String(e?.message||e));}
  }}
  await Promise.all(Array.from({length:4},work));
  if(failed)throw failed;
  // The manifest is the final commit marker, never written before all assets verify.
  await timeout(c.put(new URL('version.json',base).href,new Response(raw,{status:200,headers:{'Content-Type':'application/json'}})),CACHE_TIMEOUT,'更新情報の保存');
  $('progress').value=total;
 }
 let running=false;
 async function check(){if(running)return;const locks=navigator.locks;if(!locks?.request)return checkLocked();return locks.request('castle-update:'+base.href,{mode:'exclusive',ifAvailable:true},lock=>lock?checkLocked():say('別画面で更新中。終了後に再試行してください。'));}
 async function checkLocked(){
  if(running)return;running=true;$('recover').disabled=true;$('open').hidden=true;
  let policy=null,j=null,attempt=null,approved=false,reg=null;
  try{
   if(!isSecureContext||!navigator.serviceWorker||!window.caches||!window.crypto?.subtle)throw Error('この環境はオフライン更新に対応していません');
   if(navigator.onLine===false)throw Error('インターネットに接続してください');
   say('公開版と端末の保存済み版を照合中…');
   const release=await timeout(latest(),20000,'公開版の確認');j=release.j;
   $('latest').textContent='公開版：Ver.'+j.version;$('progress').max=j.files.length;
   let active=await workerVersion();$('current').textContent='稼働版：'+(active?'Ver.'+active:'未確認');
   await stage(j,release.raw);
   if(active!==j.version&&await useCurrent(j.version))active=await workerVersion();
   policy=await timeout(caches.open(policyName),CACHE_TIMEOUT,'更新設定を開く');
   if(active!==j.version){
    say('全ファイルの検証完了。公開版の再確認中…');
    const now=await timeout(latest(),20000,'公開版の再確認');
    if(now.j.version!==j.version||now.raw.length!==release.raw.length||!now.raw.every((v,i)=>v===release.raw[i]))throw Error('復旧中に公開版が変更されました。再試行してください');
    attempt=String(Date.now())+'-'+Math.random().toString(36).slice(2);const prior=await timeout(policy.match(approval),5000,'既存承認の確認'),previous=prior&&await timeout(prior.json(),5000,'既存承認の確認');if(previous?.until>Date.now()&&previous?.attempt!==attempt)throw Error('別の更新が進行中。再試行してください');
    await timeout(policy.put(approval,new Response(JSON.stringify({version:j.version,until:Date.now()+600000,mode:new URLSearchParams(location.search).get('mode')==='full'?'full':'app-only',attempt}))),CACHE_TIMEOUT,'更新を承認');approved=true;
    say('全ファイルの検証完了。更新プログラムを起動中…');
    reg=await timeout(navigator.serviceWorker.getRegistration(base.href),20000,'既存の更新プログラムの確認');
    if(!reg)reg=await timeout(navigator.serviceWorker.register(new URL('sw.js',base),{scope:base.href,updateViaCache:'none'}),30000,'更新プログラムの登録');
    let updateError=null,updateDone=false;
    // Explicitly request an update, even when a prior registration exists.
    if(!reg.installing&&!reg.waiting)timeout(reg.update(),30000,'新版の更新プログラムの確認').then(()=>{updateDone=true;},e=>{updateError=e;updateDone=true;});
    else updateDone=true;
    const until=Date.now()+180000;let lastState='',lastChange=Date.now(),retried=false;
    while(Date.now()<until){
     active=await workerVersion();$('current').textContent='稼働版：'+(active?'Ver.'+active:'切り替え中');
     if(active===j.version)break;
     const state=reg.installing?.state||reg.waiting?.state||reg.active?.state||'確認中';
     if(state!==lastState){lastState=state;lastChange=Date.now();}
     const elapsed=Math.floor((Date.now()-(until-180000))/1000);
     say('全 '+j.files.length+' ファイル検証済み。稼働版の切り替え中（'+state+'・'+elapsed+'秒）');
     if(updateDone&&!reg.installing&&!reg.waiting&&Date.now()-lastChange>12000){
      if(retried)throw updateError||Error('新版の起動を確認できませんでした。通信またはサービスワーカーの状態を確認してください');
      retried=true;lastChange=Date.now();updateDone=false;updateError=null;
      timeout(reg.update(),30000,'新版の再確認').then(()=>{updateDone=true;},e=>{updateError=e;updateDone=true;});
     }
     await delay(700);
    }
    if(active!==j.version)throw Error('稼働版の切り替えを確認できませんでした。保存済みファイルは次回も利用できます');
   }
   try{if(new URLSearchParams(location.search).get('mode')==='full')await timeout(policy.put(infoMarker,new Response(JSON.stringify({version:j.version,until:Date.now()+600000}))),5000,'追加取得の準備');else await timeout(policy.delete(infoMarker),5000,'追加取得の停止');}catch{}
   try{sessionStorage.removeItem('castle-unified-sync-return');}catch{}
   $('progress').value=$('progress').max;say('Ver.'+j.version+' の保存・稼働確認が完了しました。記録はそのままです。');$('open').hidden=false;$('recover').textContent='再確認';
  }catch(e){say('更新できません：'+String(e?.message||e).slice(0,260)+'。訪問記録・地図は削除していません。');$('recover').textContent='再試行';}
  finally{
   if(approved&&policy)try{const r=await timeout(policy.match(approval),3000,'承認の確認'),x=r&&await timeout(r.json(),3000,'承認の確認');if(x?.attempt===attempt)await timeout(policy.delete(approval),3000,'承認の終了');}catch{}running=false;$('recover').disabled=false;
  }
 }
 $('recover').addEventListener('click',check);
 if(new URLSearchParams(location.search).get('start')==='1')check();
 else{
  workerVersion().then(v=>$('current').textContent='稼働版：'+(v?'Ver.'+v:'未確認'));
  latest().then(({j})=>$('latest').textContent='公開版：Ver.'+j.version).catch(e=>$('latest').textContent='公開版：'+String(e?.message||e).slice(0,100));
 }
})();
