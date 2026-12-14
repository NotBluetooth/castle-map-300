"use strict";
importScripts("castle-release-store.js");
const VERSION='10.3.3';
const SCOPE=new URL(self.registration.scope),PREFIX='shiro-archive:'+SCOPE.href+':',CACHE=PREFIX+'v'+VERSION;
const FILES=["./","./index.html","./style.css","./app.js","./data.js","./coast.js","./borders.js","./extras.js","./manifest.webmanifest","./icon-192.png","./icon-512.png","./update.html","./update.js","./update.css","./prefectures.js","./research.js","./research-sync.js","./calendar.js","./daily.css","./daily-data.js","./daily.js","./premium.css","./premium-data.js","./castle-directory-data.js","./premium.js","./online-map.js","./accuracy-data.js","./accuracy.js","./accuracy.css","./museum-data.js","./historic-spots.js","./museums.js","./museums.css","./startup-update.js","./guide-data.js","./visit-guide.js","./related-videos.js","./guide.js","./people.js","./guide.css","./offline-download.js","./wiki-live.js","./wiki-live.css","./source-refresh.js","./castle-game.js","./castle-game.css","./offline-detail.js","./shared-map.js","./terrain-overview.js","./terrain.js","./map-shoreline-z6.js","./map-ferry-overview.js","./map-cartography.js","./local-scorebook.js","./castle-medals.js","./trophy-collection.js","./trophy-collection.css","./castle-bgm.js","./power-regions.js","./power-province-geometry.json","./power-sengoku-model.json","./POWER-DATA-SOURCES.md","./POWER-MODEL-LICENSE.txt","./universal-ui.css","./version.json","./castle-data-engine.js","./castle-data-worker.js","./castle-release-store.js","./map-shoreline-regions.js"];
const ASSET_NAMES=["index.html","style.css","app.js","data.js","coast.js","borders.js","extras.js","manifest.webmanifest","icon-192.png","icon-512.png","update.html","update.js","update.css","prefectures.js","research.js","research-sync.js","calendar.js","daily.css","daily-data.js","daily.js","premium.css","premium-data.js","premium.js","online-map.js","accuracy-data.js","accuracy.js","accuracy.css","museum-data.js","museums.js","museums.css","startup-update.js","guide-data.js","guide.js","guide.css","wiki-live.js","wiki-live.css","source-refresh.js","people.js","castle-game.js","castle-game.css","offline-detail.js","terrain.js","terrain-overview.js","shared-map.js","map-shoreline-z6.js","map-ferry-overview.js","map-cartography.js","local-scorebook.js","castle-medals.js","trophy-collection.js","trophy-collection.css","castle-bgm.js","historic-spots.js","castle-directory-data.js","power-regions.js","power-province-geometry.json","power-sengoku-model.json","POWER-DATA-SOURCES.md","POWER-MODEL-LICENSE.txt","visit-guide.js","related-videos.js","universal-ui.css","offline-download.js","castle-data-engine.js","castle-data-worker.js","castle-release-store.js","map-shoreline-regions.js"];
const MANIFEST_SHA='8ebd06ab526344e214f3a09e3426c6dbea4e9bfd1c3c27cc078282710ce35bba';
const abs=f=>new URL(f,SCOPE).href;
const RELEASE=globalThis.CASTLE_RELEASE_STORE,contentStore=RELEASE.makeStore(SCOPE.href);
const UPDATE_POLICY=PREFIX+'update-policy-v1',POLICY_URL=abs('__castle_update_policy__'),APPROVAL_URL=abs('__castle_update_approval__');
async function allowedInstall(){if(!self.registration.active||!await caches.has(UPDATE_POLICY))return true;const c=await caches.open(UPDATE_POLICY);if(!await c.match(POLICY_URL))return true;const r=await c.match(APPROVAL_URL);if(!r)return false;try{const a=await r.json();return a.version===VERSION&&Number.isFinite(a.until)&&a.until>Date.now()&&a.until<Date.now()+900000;}catch{return false;}}
const OPTIONAL_FILES=["./shore-z8-53-26.js","./shore-z8-53-27.js","./shore-z8-54-25.js","./shore-z8-54-26.js","./shore-z8-54-27.js","./shore-z8-55-24.js","./shore-z8-55-25.js","./shore-z8-55-26.js","./shore-z8-55-27.js","./shore-z8-56-22.js","./shore-z8-56-23.js","./shore-z8-56-24.js","./shore-z8-56-25.js","./shore-z8-56-26.js","./shore-z8-56-27.js","./shore-z8-56-28.js","./shore-z8-57-22.js","./shore-z8-57-23.js","./shore-z8-57-24.js","./shore-z8-57-25.js","./shore-z8-57-26.js","./shore-z8-57-27.js","./shore-z8-58-23.js","./shore-z8-59-27.js","./shore-z9-53-26.js","./shore-z9-53-27.js","./shore-z9-54-25.js","./shore-z9-54-26.js","./shore-z9-54-27.js","./shore-z9-55-24.js","./shore-z9-55-25.js","./shore-z9-55-26.js","./shore-z9-55-27.js","./shore-z9-56-22.js","./shore-z9-56-23.js","./shore-z9-56-24.js","./shore-z9-56-25.js","./shore-z9-56-26.js","./shore-z9-56-27.js","./shore-z9-56-28.js","./shore-z9-57-22.js","./shore-z9-57-23.js","./shore-z9-57-24.js","./shore-z9-57-25.js","./shore-z9-57-26.js","./shore-z9-57-27.js","./shore-z9-58-23.js","./shore-z9-59-27.js"];
const allowed=new Set([...FILES,...OPTIONAL_FILES].map(abs));
const manifestURL=abs('./version.json');
async function sha(b){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('')}
async function verify(r,expected,size){if(!r||!r.ok||r.status!==200||r.type==='opaque')throw Error('Response missing or invalid');const b=await r.clone().arrayBuffer();if((size!==undefined&&b.byteLength!==size)||await sha(b)!==expected)throw Error('File integrity mismatch');return r}
async function net(url,cache='reload'){const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),45000);try{const r=await fetch(new Request(url,{cache,credentials:'same-origin',redirect:'error',signal:ctrl.signal}));if(!r.ok||r.type==='opaque')return r;const b=await r.arrayBuffer();return new Response(b,{status:r.status,statusText:r.statusText,headers:r.headers});}finally{clearTimeout(timer);}}
async function reusableCaches(){
 const prefix=PREFIX+'v';
 const names=(await caches.keys()).filter(k=>k!==CACHE&&k.startsWith(prefix)&&/^\d+\.\d+\.\d+$/.test(k.slice(prefix.length))).sort((a,b)=>{const x=a.slice(prefix.length).split('.').map(Number),y=b.slice(prefix.length).split('.').map(Number);return y[0]-x[0]||y[1]-x[1]||y[2]-x[2]});
 return Promise.all(names.slice(0,2).map(async k=>{const cache=await caches.open(k);let assets=null;try{const r=await cache.match(manifestURL);assets=r?(await r.json()).assets:null;}catch{}return {cache,assets};}));
}
async function rangeAsset(n,start,end){const ctrl=new AbortController(),t=setTimeout(()=>ctrl.abort(),15000);try{const r=await fetch(new Request(abs(n),{cache:'no-store',credentials:'same-origin',redirect:'error',headers:{Range:'bytes='+start+'-'+end},signal:ctrl.signal}));const b=await r.arrayBuffer();return new Response(b,{status:r.status,headers:r.headers});}finally{clearTimeout(t)}}
async function getReleaseAsset(oldCaches,n,a){
 try{const same=await contentStore.byHash(a);if(same)return same;}catch{}
 let previous=null;
 for(const old of oldCaches){try{const hint=old.assets?.[n];if(hint&&(hint.sha256!==a.sha256||hint.bytes!==a.bytes)){if(!previous&&a.chunks)previous=await contentStore.read(old.cache,abs(n),hint);continue;}const r=await contentStore.read(old.cache,abs(n),a);if(r)return r;}catch{}}
 if(previous)try{const result=await RELEASE.delta(previous,a,(s,e)=>rangeAsset(n,s,e));if(result)return result.response;}catch{}
 const response=await net(abs(n),'force-cache');try{return await verify(response,a.sha256,a.bytes);}catch{return verify(await net(abs(n)),a.sha256,a.bytes);}
}
function validOptional(j){const x=j.optionalAssets;if(x===undefined)return true;return x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length<=100&&Object.entries(x).every(([n,a])=>/^shore-z[89]-\d{1,3}-\d{1,3}\.js$/.test(n)&&!Object.prototype.hasOwnProperty.call(j.assets,n)&&a&&Number.isSafeInteger(a.bytes)&&a.bytes>=1&&a.bytes<=20000000&&/^[a-f0-9]{64}$/.test(a.sha256||'')&&RELEASE.validChunks(a));}
function validateManifest(j){if(!j||j.version!==VERSION||JSON.stringify(j.files)!==JSON.stringify(FILES)||!j.assets||Object.keys(j.assets).length!==ASSET_NAMES.length)throw Error('Release mismatch');for(const n of ASSET_NAMES){const m=j.assets[n];if(!m||!Number.isSafeInteger(m.bytes)||m.bytes<1||m.bytes>20000000||!(/^[a-f0-9]{64}$/.test(m.sha256))||!RELEASE.validChunks(m))throw Error('Invalid asset metadata');}if(!validOptional(j)||JSON.stringify(Object.keys(j.optionalAssets||{}).map(n=>'./'+n))!==JSON.stringify(OPTIONAL_FILES))throw Error('Invalid optional asset metadata');return j}
async function requireStored(c,key,a){const r=await contentStore.read(c,key,a);if(!r)throw Error('File integrity mismatch');return r}
let currentManifest=null;
async function fromCache(c){const m=await verify(await c.match(manifestURL),MANIFEST_SHA),j=validateManifest(await m.clone().json());for(let i=0;i<ASSET_NAMES.length;i+=4)await Promise.all(ASSET_NAMES.slice(i,i+4).map(n=>requireStored(c,abs(n),j.assets[n])));await requireStored(c,abs('./'),j.assets['index.html']);currentManifest=j;return j}
self.addEventListener('install',event=>event.waitUntil((async()=>{
 if(!await allowedInstall())throw Error('Update not approved');
 const existed=await caches.has(CACHE),c=await caches.open(CACHE);
 // A retry can reuse a complete, verified cache. Do not erase any existing active cache.
 if(existed){try{await fromCache(c);await self.skipWaiting();return}catch{}}
 try{
  const m=await net(manifestURL);if(!m||!m.ok||m.status!==200||m.type==='opaque')throw Error('Response missing or invalid');const manifestBytes=await m.arrayBuffer();if(await sha(manifestBytes)!==MANIFEST_SHA)throw Error('File integrity mismatch');const j=validateManifest(JSON.parse(new TextDecoder().decode(manifestBytes)));
  const oldCaches=await reusableCaches();if(existed)oldCaches.unshift({cache:c,assets:null});
  let cursor=0,failed=false;
  const worker=async()=>{while(!failed&&cursor<ASSET_NAMES.length){const n=ASSET_NAMES[cursor++],a=j.assets[n];try{const r=await getReleaseAsset(oldCaches,n,a);if(n==='index.html')await contentStore.write(c,abs('./'),r,a,j.storage==='cas-v1');await contentStore.write(c,abs(n),r,a,j.storage==='cas-v1')}catch(e){failed=true;throw e}}};
  const results=await Promise.allSettled(Array.from({length:4},worker));const error=results.find(x=>x.status==='rejected');if(error)throw error.reason;
  // Commit marker last. No active worker can switch until all files have passed validation.
  await c.put(manifestURL,new Response(manifestBytes,{status:200,headers:m.headers}));await fromCache(c);
  await self.skipWaiting();
 }catch(e){/* Keep verified partial files for retry. */throw e;}
})()));
// Only release caches in this exact service-worker scope are disposable.
const CLEANUP_URL=abs('__castle_cleanup_receipt__');
function olderRelease(name){
 const p=PREFIX+'v';if(!name.startsWith(p))return false;
 const suffix=name.slice(p.length);if(!/^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(suffix))return false;
 const a=suffix.split('.').map(Number),b=VERSION.split('.').map(Number);
 for(let i=0;i<3;i++){if(a[i]!==b[i])return a[i]<b[i];}return false;
}
async function cleanVerifiedRelease(){
 const result={version:VERSION,verified:false,oldVersions:0,obsoleteFiles:0,failed:0};
 // Never clean anything if the new release is missing or fails its full SHA-256 validation.
 try{if(!await caches.has(CACHE))throw Error('Release missing');await fromCache(await caches.open(CACHE));result.verified=true;}catch{return result;}
 // Preserve all old release caches during this recovery release.
 if(['10.2.63','10.2.64'].includes(VERSION)){result.deferred=true;return result;}
 const current=await caches.open(CACHE);
 try{for(const request of await current.keys()){if(!allowed.has(request.url)){try{if(await current.delete(request))result.obsoleteFiles++;}catch{result.failed++;}}}}catch{result.failed++;}
 result.deferred=true;try{result.retained=(await caches.keys()).filter(olderRelease).length;}catch{result.failed++;}
 return result;
}
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const policy=await caches.open(UPDATE_POLICY);
 try{const r=await policy.match(APPROVAL_URL),a=r?await r.json():null;if(a?.version===VERSION&&a.mode!=='app-only'&&Number.isFinite(a.until)&&a.until>Date.now()&&a.until<Date.now()+900000)await policy.put(abs('__castle_info_update__'),new Response(JSON.stringify({version:VERSION,until:Date.now()+600000})));
 // Do not consume an approval for a newer version that is being prepared by another tab.
 if(a?.version===VERSION||!Number.isFinite(a?.until)||a.until<=Date.now())await policy.delete(APPROVAL_URL);
 }catch{}
 await policy.put(POLICY_URL,new Response('manual-v1'));
 const cleanup=await cleanVerifiedRelease();
 try{await policy.put(CLEANUP_URL,new Response(JSON.stringify(cleanup),{headers:{'Content-Type':'application/json'}}));}catch{}
 // The updater reports completion only after cleanup has been attempted.
 await self.clients.claim();
})()));

/* A fallback is a whole verified release, never a mixture of old and new scripts. */
const ROLLBACK_URL=abs('__castle_rollback__'),PIN_PREFIX=abs('__castle_release_client__/'),pins=new Map(),oldManifests=new Map();
let chosenRelease=null,rollbackJob=null;
const validVersion=v=>typeof v==='string'&&/^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(v),oldVersion=v=>validVersion(v)&&olderRelease(PREFIX+'v'+v),permitted=v=>v===VERSION||oldVersion(v);
function parseOld(j,v){if(!j||j.version!==v||!oldVersion(v)||!Array.isArray(j.files)||j.files.length<5||j.files.length>256||new Set(j.files).size!==j.files.length||!['./','./index.html','./app.js','./version.json'].every(n=>j.files.includes(n))||!j.files.every(n=>n==='./'||typeof n==='string'&&/^\.\/[A-Za-z0-9][A-Za-z0-9_.-]{0,80}$/.test(n))||!j.assets||Array.isArray(j.assets))throw Error('旧版の配信一覧が不正');const names=j.files.filter(n=>n!=='./'&&n!=='./version.json').map(n=>n.slice(2));if(Object.keys(j.assets).length!==names.length||!names.every(n=>{const x=j.assets[n];return Object.prototype.hasOwnProperty.call(j.assets,n)&&x&&Number.isSafeInteger(x.bytes)&&x.bytes>=1&&x.bytes<=20000000&&/^[a-f0-9]{64}$/.test(x.sha256)}))throw Error('旧版の検証情報が不正');if(!validOptional(j))throw Error('旧版の追加データ情報が不正');return j}
async function oldManifest(v){if(oldManifests.has(v))return oldManifests.get(v);if(!oldVersion(v)||!await caches.has(PREFIX+'v'+v))throw Error('旧版がありません');const c=await caches.open(PREFIX+'v'+v),r=await c.match(manifestURL);if(!r||!r.ok)throw Error('旧版の配信一覧がありません');const j=parseOld(await r.json(),v);oldManifests.set(v,j);return j}
async function verifyOld(v){oldManifests.delete(v);const j=await oldManifest(v),c=await caches.open(PREFIX+'v'+v);for(const n of Object.keys(j.assets)){const a=j.assets[n];await requireStored(c,abs(n),a);}const a=j.assets['index.html'];await requireStored(c,abs('./'),a);return j}
async function preferred(){if(chosenRelease!==null)return chosenRelease;try{const c=await caches.open(UPDATE_POLICY),r=await c.match(ROLLBACK_URL),x=r?await r.json():null;if(x?.worker===VERSION&&oldVersion(x.version)&&await caches.has(PREFIX+'v'+x.version))return chosenRelease=x.version;}catch{}return chosenRelease=VERSION}
const safeId=id=>typeof id==='string'&&/^[a-z0-9_-]{1,100}$/i.test(id);
async function pin(id,v){if(!safeId(id)||!permitted(v))return;pins.set(id,v);if(pins.size>1000)pins.delete(pins.keys().next().value);try{const c=await caches.open(UPDATE_POLICY);await c.put(PIN_PREFIX+encodeURIComponent(id),new Response(JSON.stringify({worker:VERSION,version:v})));}catch{}}
async function pinned(id){if(!safeId(id))return null;if(pins.has(id))return pins.get(id);try{const c=await caches.open(UPDATE_POLICY),r=await c.match(PIN_PREFIX+encodeURIComponent(id)),x=r?await r.json():null;if(x?.worker===VERSION&&permitted(x.version)){pins.set(id,x.version);return x.version}}catch{}return null}
async function setPreferred(v){if(!permitted(v))throw Error('Invalid release');const policy=await caches.open(UPDATE_POLICY);const before=await preferred();
 // Freeze existing document clients before changing the default for new navigations.
 if(self.clients.matchAll){const clients=await self.clients.matchAll({type:'window',includeUncontrolled:false});for(const c of clients){if(!c.url?.startsWith(SCOPE.href))continue;const path=new URL(c.url).pathname;if(path===new URL('recover.html',SCOPE).pathname||path===new URL('update.html',SCOPE).pathname)continue;if(!await pinned(c.id))await pin(c.id,before);}}
 if(v===VERSION)await policy.delete(ROLLBACK_URL);else await policy.put(ROLLBACK_URL,new Response(JSON.stringify({worker:VERSION,version:v,at:Date.now()})));
 chosenRelease=v;return v}
async function rollback(){if(rollbackJob)return rollbackJob;rollbackJob=(async()=>{const from=await preferred();if(from!==VERSION){try{await verifyOld(from);return from}catch{}}const candidates=(await caches.keys()).filter(olderRelease).sort((a,b)=>b.localeCompare(a,undefined,{numeric:true})).map(n=>n.slice((PREFIX+'v').length));for(const v of candidates){try{await verifyOld(v);return await setPreferred(v)}catch{}}throw Error('検証済みの旧版がありません');})();try{return await rollbackJob}finally{rollbackJob=null}}
async function responseFor(v,canonical){const c=await caches.open(PREFIX+'v'+v),n=canonical===abs('./')?'index.html':new URL(canonical).pathname.slice(SCOPE.pathname.length);
 if(v!==VERSION){const j=await oldManifest(v);if(!j.files.includes('./'+n)&&!j.optionalAssets?.[n]&&canonical!==abs('./'))throw Error('旧版にないファイル');if(n==='version.json')return c.match(manifestURL);const a=j.assets[n]||j.optionalAssets?.[n];if(!a)throw Error('旧版にないファイル');try{return await requireStored(c,canonical,a);}catch(e){if(!j.optionalAssets?.[n])throw e;let r=await contentStore.byHash(a).catch(()=>null);if(!r)r=await verify(await net(abs(n)),a.sha256,a.bytes);await contentStore.write(c,canonical,r,a,j.storage==='cas-v1');return requireStored(c,canonical,a);}}
 const j=currentManifest||(currentManifest=validateManifest(await (await verify(await c.match(manifestURL),MANIFEST_SHA)).json())),a=j.assets[n]||j.optionalAssets?.[n];if(!a)throw Error('Unlisted asset');
 try{const stored=await contentStore.read(c,canonical,a);if(stored)return stored;}catch{}
 let fetched=await contentStore.byHash(a).catch(()=>null);if(!fetched)fetched=await verify(await net(abs(n)),a.sha256,a.bytes);
 await contentStore.write(c,canonical,fetched,a,j.storage==='cas-v1');return requireStored(c,canonical,a);
}

self.addEventListener('message',e=>{if(typeof e.source?.url!=='string'||!e.source.url.startsWith(SCOPE.href))return;const type=e.data?.type,port=e.ports?.[0],id=e.source.id,path=new URL(e.source.url).pathname,home=path===SCOPE.pathname||path===new URL('index.html',SCOPE).pathname,updater=path===new URL('recover.html',SCOPE).pathname||path===new URL('update.html',SCOPE).pathname;
 if(type==='CASTLE_VERSION')e.waitUntil((async()=>{const version=updater?await preferred():await pinned(id)||await preferred();port?.postMessage({version,total:FILES.length,worker:VERSION});})());
 if(type==='CASTLE_BOOT_OK'&&e.data.version===VERSION&&home)e.waitUntil((async()=>{try{await pin(id,VERSION);const c=await caches.open(UPDATE_POLICY);await c.put(abs('__castle_boot_receipt__'),new Response(JSON.stringify({version:VERSION,at:Date.now()})));}catch{}})());
 if(type==='CASTLE_ROLLBACK'&&updater||type==='CASTLE_BOOT_FAILED'&&home&&e.data.version===VERSION)e.waitUntil((async()=>{try{const version=await rollback();port?.postMessage({ok:true,version});}catch(err){port?.postMessage({ok:false,message:String(err?.message||err).slice(0,120)});}})());
 if(type==='CASTLE_USE_CURRENT'&&updater&&e.data.version===VERSION)e.waitUntil((async()=>{try{await fromCache(await caches.open(CACHE));await setPreferred(VERSION);port?.postMessage({ok:true,version:VERSION});}catch(err){port?.postMessage({ok:false,message:String(err?.message||err).slice(0,120)});}})());
});

self.addEventListener('fetch',e=>{
 const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);if(u.origin!==SCOPE.origin||!u.href.startsWith(SCOPE.href))return;
 if(u.pathname===new URL(manifestURL).pathname){e.respondWith(fetch(r,{cache:'no-store'}).catch(()=>new Response(JSON.stringify({offline:true}),{status:503,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}})));return;}
 if(u.pathname===new URL('recover.html',SCOPE).pathname||u.pathname===new URL('recover.js',SCOPE).pathname)return;
 const canonical=abs('./'+u.pathname.slice(SCOPE.pathname.length));
 if(u.hash)return;
 const knownPath=allowed.has(canonical);if(!knownPath&&!/^\.\/[A-Za-z0-9][A-Za-z0-9_.-]{0,80}$/.test('./'+u.pathname.slice(SCOPE.pathname.length)))return;
 // Only known query variants may use the saved updater or home document.
 if(u.search&&!(canonical===abs('update.html')&&['?start=1','?recover=1'].includes(u.search)))return;
 const home=canonical===abs('./')||canonical===abs('index.html'),nav=r.mode==='navigate',updatePage=canonical===abs('update.html');
 if(!knownPath&&!e.clientId)return;
 e.respondWith((async()=>{let version=nav?await preferred():await pinned(e.clientId)||await preferred();
  // The recovery controls always come from the installed worker release, even while the old app is selected.
  if(updatePage)version=VERSION;
  if(!knownPath){if(version===VERSION)return fetch(r);try{const j=await oldManifest(version);if(!j.files.includes('./'+u.pathname.slice(SCOPE.pathname.length))&&!j.optionalAssets?.[u.pathname.slice(SCOPE.pathname.length)])return fetch(r);}catch{return fetch(r);}}
  if(nav&&home){try{const result=await responseFor(version,canonical);await pin(e.resultingClientId||e.clientId,version);return result;}catch(err){if(version!==VERSION)throw err;const old=await rollback(),result=await responseFor(old,canonical);await pin(e.resultingClientId||e.clientId,old);return result;}}
  if(nav&&updatePage)await pin(e.resultingClientId||e.clientId,VERSION);
  try{return await responseFor(version,canonical);}catch(e){return new Response('Saved asset unavailable',{status:503,headers:{'Content-Type':'text/plain'}});}
 })());
});
