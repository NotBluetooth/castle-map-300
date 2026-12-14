"use strict";
const VERSION='10.3.0';
const SCOPE=new URL(self.registration.scope),PREFIX='shiro-archive:'+SCOPE.href+':',CACHE=PREFIX+'v'+VERSION;
const FILES=["./","./index.html","./style.css","./app.js","./data.js","./coast.js","./borders.js","./extras.js","./manifest.webmanifest","./icon-192.png","./icon-512.png","./update.html","./update.js","./update.css","./prefectures.js","./research.js","./research-sync.js","./calendar.js","./daily.css","./daily-data.js","./daily.js","./premium.css","./premium-data.js","./castle-directory-data.js","./premium.js","./online-map.js","./accuracy-data.js","./accuracy.js","./accuracy.css","./museum-data.js","./historic-spots.js","./museums.js","./museums.css","./startup-update.js","./guide-data.js","./visit-guide.js","./related-videos.js","./guide.js","./people.js","./guide.css","./offline-download.js","./wiki-live.js","./wiki-live.css","./source-refresh.js","./castle-game.js","./castle-game.css","./offline-detail.js","./shared-map.js","./terrain-overview.js","./terrain.js","./map-shoreline-z6.js","./map-shoreline-z8.js","./map-shoreline-z9.js","./map-ferry-overview.js","./map-cartography.js","./local-scorebook.js","./castle-medals.js","./trophy-collection.js","./trophy-collection.css","./castle-bgm.js","./power-regions.js","./power-province-geometry.json","./power-sengoku-model.json","./POWER-DATA-SOURCES.md","./POWER-MODEL-LICENSE.txt","./universal-ui.css","./version.json"];
const ASSET_NAMES=["index.html","style.css","app.js","data.js","coast.js","borders.js","extras.js","manifest.webmanifest","icon-192.png","icon-512.png","update.html","update.js","update.css","prefectures.js","research.js","research-sync.js","calendar.js","daily.css","daily-data.js","daily.js","premium.css","premium-data.js","premium.js","online-map.js","accuracy-data.js","accuracy.js","accuracy.css","museum-data.js","museums.js","museums.css","startup-update.js","guide-data.js","guide.js","guide.css","offline-download.js","wiki-live.js","wiki-live.css","source-refresh.js","people.js","castle-game.js","castle-game.css","offline-detail.js","terrain.js","terrain-overview.js","shared-map.js","map-shoreline-z6.js","map-shoreline-z8.js","map-shoreline-z9.js","map-ferry-overview.js","map-cartography.js","local-scorebook.js","castle-medals.js","trophy-collection.js","trophy-collection.css","castle-bgm.js","historic-spots.js","castle-directory-data.js","power-regions.js","power-province-geometry.json","power-sengoku-model.json","POWER-DATA-SOURCES.md","POWER-MODEL-LICENSE.txt","visit-guide.js","related-videos.js","universal-ui.css"];
const MANIFEST_SHA='e52b6c98fa46f3219fed2768eabf483b58c49613372851438795d354e6b07a7d';
const abs=f=>new URL(f,SCOPE).href;
const UPDATE_POLICY=PREFIX+'update-policy-v1',POLICY_URL=abs('__castle_update_policy__'),APPROVAL_URL=abs('__castle_update_approval__');
async function allowedInstall(){if(!self.registration.active||!await caches.has(UPDATE_POLICY))return true;const c=await caches.open(UPDATE_POLICY);if(!await c.match(POLICY_URL))return true;const r=await c.match(APPROVAL_URL);if(!r)return false;try{const a=await r.json();return a.version===VERSION&&Number.isFinite(a.until)&&a.until>Date.now()&&a.until<Date.now()+900000;}catch{return false;}}
const allowed=new Set(FILES.map(abs));
const manifestURL=abs('./version.json');
async function sha(b){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('')}
async function verify(r,expected,size){if(!r||!r.ok||r.status!==200||r.type==='opaque')throw Error('Response missing or invalid');const b=await r.clone().arrayBuffer();if((size!==undefined&&b.byteLength!==size)||await sha(b)!==expected)throw Error('File integrity mismatch');return r}
async function net(url){const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),45000);try{const r=await fetch(new Request(url,{cache:'reload',credentials:'same-origin',redirect:'error',signal:ctrl.signal}));if(!r.ok||r.type==='opaque')return r;const b=await r.arrayBuffer();return new Response(b,{status:r.status,statusText:r.statusText,headers:r.headers});}finally{clearTimeout(timer);}}
async function reusableCaches(){
 const prefix=PREFIX+'v';
 const names=(await caches.keys()).filter(k=>k!==CACHE&&k.startsWith(prefix)&&/^\d+\.\d+\.\d+$/.test(k.slice(prefix.length))).sort((a,b)=>{const x=a.slice(prefix.length).split('.').map(Number),y=b.slice(prefix.length).split('.').map(Number);return y[0]-x[0]||y[1]-x[1]||y[2]-x[2]});
 return Promise.all(names.slice(0,2).map(async k=>{const cache=await caches.open(k);let assets=null;try{const r=await cache.match(manifestURL);assets=r?(await r.json()).assets:null;}catch{}return {cache,assets};}));
}
async function getReleaseAsset(oldCaches,n,a){
 for(const old of oldCaches){try{const hint=old.assets?.[n];if(hint&&(hint.sha256!==a.sha256||hint.bytes!==a.bytes))continue;const r=await old.cache.match(abs(n));if(r)return await verify(r,a.sha256,a.bytes)}catch{/* Only verified identical release bytes are reused; metadata is only a hint. */}}
 return verify(await net(abs(n)),a.sha256,a.bytes);
}
function validateManifest(j){if(!j||j.version!==VERSION||JSON.stringify(j.files)!==JSON.stringify(FILES)||!j.assets||Object.keys(j.assets).length!==ASSET_NAMES.length)throw Error('Release mismatch');for(const n of ASSET_NAMES){const m=j.assets[n];if(!m||!Number.isSafeInteger(m.bytes)||m.bytes<1||m.bytes>20000000||!(/^[a-f0-9]{64}$/.test(m.sha256)))throw Error('Invalid asset metadata');}return j}
async function fromCache(c){const m=await verify(await c.match(manifestURL),MANIFEST_SHA),j=validateManifest(await m.clone().json());for(let i=0;i<ASSET_NAMES.length;i+=8)await Promise.all(ASSET_NAMES.slice(i,i+8).map(async n=>verify(await c.match(abs(n)),j.assets[n].sha256,j.assets[n].bytes)));await verify(await c.match(abs('./')),j.assets['index.html'].sha256,j.assets['index.html'].bytes);return j}
self.addEventListener('install',event=>event.waitUntil((async()=>{
 if(!await allowedInstall())throw Error('Update not approved');
 const existed=await caches.has(CACHE),c=await caches.open(CACHE);
 // A retry can reuse a complete, verified cache. Do not erase any existing active cache.
 if(existed){try{await fromCache(c);await self.skipWaiting();return}catch{}}
 try{
  const m=await net(manifestURL);if(!m||!m.ok||m.status!==200||m.type==='opaque')throw Error('Response missing or invalid');const manifestBytes=await m.arrayBuffer();if(await sha(manifestBytes)!==MANIFEST_SHA)throw Error('File integrity mismatch');const j=validateManifest(JSON.parse(new TextDecoder().decode(manifestBytes)));
  const oldCaches=await reusableCaches();if(existed)oldCaches.unshift({cache:c,assets:null});
  let cursor=0,failed=false;
  const worker=async()=>{while(!failed&&cursor<ASSET_NAMES.length){const n=ASSET_NAMES[cursor++],a=j.assets[n];try{const r=await getReleaseAsset(oldCaches,n,a);if(n==='index.html')await c.put(abs('./'),r.clone());await c.put(abs(n),r)}catch(e){failed=true;throw e}}};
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
self.addEventListener('message',e=>{if(typeof e.source?.url!=='string'||!e.source.url.startsWith(SCOPE.href))return;if(e.data?.type==='CASTLE_VERSION')e.ports[0]?.postMessage({version:VERSION,total:FILES.length});if(e.data?.type==='CASTLE_BOOT_OK'&&e.data.version===VERSION)e.waitUntil((async()=>{try{const c=await caches.open(UPDATE_POLICY);await c.put(abs('__castle_boot_receipt__'),new Response(JSON.stringify({version:VERSION,at:Date.now()})));}catch{}})());});
self.addEventListener('fetch',e=>{
 const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);if(u.origin!==SCOPE.origin||!u.href.startsWith(SCOPE.href))return;
 if(u.pathname===new URL(manifestURL).pathname){e.respondWith(fetch(r,{cache:'no-store'}));return;}
 if(u.pathname===new URL('recover.html',SCOPE).pathname||u.pathname===new URL('recover.js',SCOPE).pathname)return;
 const canonical=abs('./'+u.pathname.slice(SCOPE.pathname.length));
 if(!allowed.has(canonical)||u.hash)return;
 // Only known query variants may use the saved updater or home document.
 if(u.search&&!(canonical===abs('update.html')&&['?start=1','?recover=1'].includes(u.search)))return;
 e.respondWith((async()=>{const c=await caches.open(CACHE),stored=await c.match(canonical);if(stored)return stored;
  // A deleted asset may be repaired only with exactly the same release bytes.
  const m=await verify(await c.match(manifestURL),MANIFEST_SHA),j=validateManifest(await m.json()),n=canonical===abs('./')?'index.html':u.pathname.slice(SCOPE.pathname.length),a=j.assets[n];if(!a)throw Error('Unlisted asset');const fetched=await verify(await net(abs(n)),a.sha256,a.bytes);await c.put(canonical,fetched.clone());return fetched;
 })());
});
