'use strict';
// An independent, bounded, resumable pack builder. Run on the publisher, not on visitors' phones.
const fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto'),assert=require('node:assert/strict');
const root=__dirname,output=path.resolve(process.argv[2]||'photo-packs-out'),maxSites=Number(process.env.PACK_MAX_SITES)||600,MAX_SHARD=8000000,MAX_TOTAL=750000000,REQUEST_LIMIT=Math.max(300,Math.min(650,Number(process.env.PACK_MAX_REQUESTS)||600));
const digest=b=>createHash('sha256').update(b).digest('hex');
const atomic=(file,data)=>{fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file+'.tmp',data);fs.renameSync(file+'.tmp',file);};
const encode=x=>Buffer.from(JSON.stringify(x));
function shard(rows){const b=encode(rows),sha256=digest(b);assert(b.length<=MAX_SHARD&&rows.length<=150);return {b,info:{sha256,path:'packs/'+sha256+'.json',bytes:b.length,ids:[...new Set(rows.map(r=>r.id))],representativeIds:[...new Set(rows.filter(r=>r.representative===true).map(r=>r.id))]}};}
function verifyIndex(j,dir){assert.equal(j.schema,1);const ids=new Set();for(const p of j.packs){assert.match(p.sha256,/^[a-f0-9]{64}$/);assert.equal(p.path,'packs/'+p.sha256+'.json');const b=fs.readFileSync(path.join(dir,p.path));assert.equal(b.length,p.bytes);assert.equal(digest(b),p.sha256);const records=JSON.parse(b.toString('utf8'));assert(Array.isArray(records)&&records.length<=150);const actual=[...new Set(records.map(r=>r.id))];assert.deepEqual(actual,p.ids);p.representativeIds=[...new Set(records.filter(r=>r.representative===true).map(r=>r.id))];for(const id of p.representativeIds)ids.add(id);}return ids;}
if(process.argv.includes('--verify-only')){const dir=path.resolve(process.argv[2]);const index=JSON.parse(fs.readFileSync(path.join(dir,'index.json'),'utf8')),covered=verifyIndex(index,dir);assert.equal(index.covered,covered.size);assert(Number.isSafeInteger(index.target)&&index.target>=covered.size);console.log('PASS: verified '+index.packs.length+' published shards, '+covered.size+' covered locations');process.exit(0);}
if(process.argv.includes('--selftest')){const x=shard([{id:'a',representative:true,f:{data:'test'}}]);assert.equal(x.info.ids[0],'a');assert.equal(x.info.bytes,x.b.length);assert.equal(x.info.path,'packs/'+digest(x.b)+'.json');console.log('Pack builder format self-test passed');process.exit(0);}
global.window=global;for(const f of ['data.js','premium-data.js','research.js','extras.js','accuracy-data.js','museum-data.js','castle-directory-data.js','historic-spots.js','guide-data.js','guide.js','people.js','museums.js'])require('./'+f);
const he=require('he');global.location={href:'https://notbluetooth.github.io/castle-map-300/'};
global.document={readyState:'loading',addEventListener(){},dispatchEvent(){},createElement(tag){if(tag!=='textarea')throw Error('Unexpected DOM use');return {value:'',set innerHTML(s){this.value=he.decode(String(s));}};}};
if(typeof global.CustomEvent!=='function')global.CustomEvent=class{constructor(type,options){this.type=type;this.detail=options?.detail;}};
const originalFetch=global.fetch,UA='CastlePhotoPackBuilder/1.0 (https://github.com/NotBluetooth/castle-map-300; contact via repository issues)';
let blocked=false,requests=0,publisherPauseUntil=0;
global.fetch=async(input,opts={})=>{
 const u=new URL(typeof input==='string'||input instanceof URL?input:input.url);
 if(u.protocol!=='https:'||!['ja.wikipedia.org','en.wikipedia.org','www.wikidata.org','commons.wikimedia.org','upload.wikimedia.org'].includes(u.hostname))throw Error('Unexpected source');
 if(blocked||requests>=REQUEST_LIMIT)throw Error('Publisher request budget reached');
 requests++;const headers=new Headers(opts.headers||{});headers.set('User-Agent',UA);headers.delete('Api-User-Agent');headers.set('Accept-Encoding','gzip');
 const r=await originalFetch(input,{...opts,headers});if([429,503].includes(r.status)||(r.status===403&&u.hostname!=='upload.wikimedia.org')){blocked=true;const raw=r.headers.get('retry-after'),seconds=Number(raw),date=Date.parse(raw||'');publisherPauseUntil=Math.max(publisherPauseUntil,Date.now()+(r.status===403?21600000:1800000),raw&&Number.isFinite(seconds)?Date.now()+seconds*1000:0,Number.isFinite(date)?date:0);}return r;
};
global.__CASTLE_PACK_BUILD__=true;require('./wiki-live.js');const api=CASTLE_PHOTO_PACK_BUILDER;
const targets=[...new Map([...api.selectPhotoPack(CASTLES,[...CASTLE_PREMIUM_DATA,...CASTLE_DIRECTORY_DATA],'all','',api.photoIdentity),...CASTLE_MUSEUM_LAYER.catalogue().filter(c=>c?.id!=null&&c.name)].map(c=>[api.photoIdentity(c),c])).values()];
const filename=path.join(output,'index.json'),stateFile=path.join(output,'builder-state.json');
fs.mkdirSync(output,{recursive:true});let index=fs.existsSync(filename)?JSON.parse(fs.readFileSync(filename,'utf8')):{schema:1,packs:[]},state=fs.existsSync(stateFile)?JSON.parse(fs.readFileSync(stateFile,'utf8')):{checked:{}};
if(state.revision!==4){state.checked={};state.alternateChecked={};state.galleryChecked={};state.revision=4;}state.alternateChecked=state.alternateChecked||{};state.galleryChecked=state.galleryChecked||{};const covered=verifyIndex(index,output);let total=index.packs.reduce((n,p)=>n+p.bytes,0),buffer=[],size=2,saved=0,processed=0;
publisherPauseUntil=Number(state.pauseUntil)||0;if(publisherPauseUntil>Date.now())blocked=true;
const saveIndex=()=>{state.pauseUntil=publisherPauseUntil;index.updatedAt=index.updatedAt||new Date().toISOString();index.lastAttemptAt=new Date().toISOString();index.target=targets.length;index.covered=covered.size;atomic(filename,encode(index));atomic(stateFile,encode(state));};
function flush(){if(!buffer.length){saveIndex();return;}const x=shard(buffer);if(total+x.b.length>MAX_TOTAL)throw Error('Publisher storage budget reached');atomic(path.join(output,x.info.path),x.b);index.packs.push(x.info);index.updatedAt=new Date().toISOString();total+=x.b.length;for(const id of x.info.representativeIds)covered.add(id);buffer=[];size=2;saveIndex();}
function appendRecord(x){const n=encode(x).length+1;if(size+n>MAX_SHARD||buffer.length>=100)flush();if(total+size+n>MAX_TOTAL)throw Error('Publisher storage budget reached');buffer.push(x);size+=n;saved++;return true;}
async function add(c,f,kind,signal){
 const id=api.photoIdentity(c);if(covered.has(id)||buffer.some(r=>r.id===id))return true;
 const data=await api.thumbnailData(f,signal),x={id,at:Date.now(),kind,representative:true,f:{...f,data}};
 if(!api.validSavedPhoto(c,x))throw Error('Invalid or unlicensed photo');
 return appendRecord(x);
}
function due(st,id,now,age){return !Number.isFinite(st[id])||now-st[id]>=age;}
function ordered(list,st){return list.sort((a,b)=>(Number(st[api.photoIdentity(a)])||0)-(Number(st[api.photoIdentity(b)])||0));}
function recordsFor(ids){const records=new Map();for(const p of index.packs){if(!p.ids.some(id=>ids.has(id)))continue;for(const row of JSON.parse(fs.readFileSync(path.join(output,p.path),'utf8'))){if(!ids.has(row.id))continue;const list=records.get(row.id)||[];list.push(row);records.set(row.id,list);}}return records;}
async function gatherGallery(c,rows,signal){
 const cache=new Map(),id=api.photoIdentity(c),rep=rows.find(x=>x.representative===true);if(!rep)return false;
 for(const row of rows)cache.set(row.representative?api.imageKey(c):api.galleryKey(c,row.f),row);
 const store={match:async key=>{const x=cache.get(String(key));return x?new Response(JSON.stringify(x)):undefined;},put:async(key,response)=>{const x=await response.json();if(!api.validSavedPhoto(c,x))throw Error('Invalid gallery record');if(cache.has(String(key)))return;const row={...x,representative:false};appendRecord(row);cache.set(String(key),row);}};
 const seed=(await api.prefetchPhotoBatch([c],signal,()=>false)).get(id);if(!seed?.p)return false;
 seed.resolvedArticle=seed.p;const known=()=>[...cache.values()].filter(x=>!x.representative).map(x=>x.f);
 for(const run of [()=>api.saveExtraPhotos(c,rep,known(),store,signal,6,seed),()=>api.saveHistoricPhotos(c,known(),store,signal,seed),()=>api.saveGuideMaps(c,known(),store,signal,seed)]){if(signal.aborted||blocked||requests>=REQUEST_LIMIT)throw Error('Publisher request budget reached');await run();}
 return true;
}
(async()=>{
 const now=Date.now();state.quickAttempts=state.quickAttempts||{};const queue=ordered(targets.filter(c=>!covered.has(api.photoIdentity(c))&&due(state.checked,api.photoIdentity(c),now,86400000)),state.quickAttempts).slice(0,maxSites);
 console.log('Pack coverage',covered.size,'of',targets.length,'; selected',queue.length);
 for(let i=0;i<queue.length&&!blocked&&requests<Math.floor(REQUEST_LIMIT*.78)&&total<MAX_TOTAL;i+=20){
  const batch=queue.slice(i,i+20),ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),180000);for(const c of batch)state.quickAttempts[api.photoIdentity(c)]=Date.now();saveIndex();
  try{let r;for(let attempt=0;;attempt++){try{r=await api.quickRepresentativeBatch(batch,ctrl.signal,(c,f,kind)=>add(c,f,kind,ctrl.signal),s=>console.log(s));break;}catch(e){if(blocked||ctrl.signal.aborted||attempt>=2||!/maxlag/i.test(String(e?.message||e)))throw e;const delay=Math.max(15000,Number(CASTLE_MEDIA_NETWORK.stats().pauseUntil||0)-Date.now());if(delay>90000)throw e;console.log('Wikimedia maxlag: respecting cooldown, retry '+(attempt+1));await new Promise(resolve=>setTimeout(resolve,delay+250));if(ctrl.signal.aborted)throw e;}}if(!ctrl.signal.aborted&&!blocked&&!r.warnings.length)for(const c of batch)state.checked[api.photoIdentity(c)]=Date.now();if(r.warnings.length)console.log('Warnings',r.warnings.slice(0,4));processed+=batch.length;}
  catch(e){console.log('Batch incomplete:',String(e?.message||e));if(api.photoRateLimited(e)){blocked=true;publisherPauseUntil=Math.max(publisherPauseUntil,Date.now()+1800000);}else if(/budget/i.test(String(e)))blocked=true;}finally{clearTimeout(timer);ctrl.abort();flush();}
 }
 const alternate=ordered(targets.filter(c=>!covered.has(api.photoIdentity(c))&&Number.isFinite(state.checked[api.photoIdentity(c)])&&due(state.alternateChecked,api.photoIdentity(c),now,86400000)),state.alternateChecked).slice(0,30);
 for(const c of alternate){if(blocked||requests>=Math.floor(REQUEST_LIMIT*.94)||total>=MAX_TOTAL)break;const id=api.photoIdentity(c),ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),25000);
  try{const found=await api.representativePhoto(c,ctrl.signal,true,null,true);if(found?.f)await add(c,found.f,found.kind,ctrl.signal);if(!ctrl.signal.aborted&&!blocked)state.alternateChecked[id]=Date.now();}
  catch(e){console.log('Alternate',c.name,String(e?.message||e).slice(0,100));if(api.photoRateLimited(e)){blocked=true;publisherPauseUntil=Math.max(publisherPauseUntil,Date.now()+1800000);}else if(/budget/i.test(String(e)))blocked=true;}
  finally{clearTimeout(timer);ctrl.abort();flush();}
 }
 const galleries=covered.size<targets.length*.9?[]:ordered(targets.filter(c=>covered.has(api.photoIdentity(c))&&due(state.galleryChecked,api.photoIdentity(c),now,30*86400000)),state.galleryChecked).slice(0,12);
 const records=recordsFor(new Set(galleries.map(api.photoIdentity)));let galleryProcessed=0;
 for(const c of galleries){if(blocked||requests>=Math.floor(REQUEST_LIMIT*.98)||total>=MAX_TOTAL)break;const id=api.photoIdentity(c),ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),60000);
  try{const ok=await gatherGallery(c,records.get(id)||[],ctrl.signal);if(ok&&!ctrl.signal.aborted&&!blocked){state.galleryChecked[id]=Date.now();galleryProcessed++;}}
  catch(e){console.log('Gallery',c.name,String(e?.message||e).slice(0,100));if(api.photoRateLimited(e)){blocked=true;publisherPauseUntil=Math.max(publisherPauseUntil,Date.now()+1800000);}else if(/budget/i.test(String(e)))blocked=true;}
  finally{clearTimeout(timer);ctrl.abort();flush();}
 }
 flush();verifyIndex(index,output);index.lastRun={at:new Date().toISOString(),status:publisherPauseUntil>Date.now()?'rate-limited':requests>=REQUEST_LIMIT?'budget-exhausted':saved?'published':'no-progress',saved,processed,requests,pauseUntil:publisherPauseUntil,covered:covered.size};saveIndex();if(blocked||!saved&&covered.size<targets.length)console.log('::warning::Photo coverage did not advance: '+index.lastRun.status+'; '+covered.size+'/'+targets.length);console.log(JSON.stringify({processed,galleryProcessed,saved,requests,blocked,covered:covered.size,target:targets.length,totalBytes:total,metadataRejections:api.photoRejects()}));
})().catch(e=>{console.error(e);process.exitCode=1;});
