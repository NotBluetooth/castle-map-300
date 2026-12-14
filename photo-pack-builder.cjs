'use strict';
// An independent, bounded, resumable pack builder. Run on the publisher, not on visitors' phones.
const fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto'),assert=require('node:assert/strict');
const root=__dirname,output=path.resolve(process.argv[2]||'photo-packs-out'),maxSites=Number(process.env.PACK_MAX_SITES)||600,MAX_SHARD=8000000,MAX_TOTAL=750000000,REQUEST_LIMIT=Math.max(300,Math.min(650,Number(process.env.PACK_MAX_REQUESTS)||600));
const digest=b=>createHash('sha256').update(b).digest('hex');
const atomic=(file,data)=>{fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file+'.tmp',data);fs.renameSync(file+'.tmp',file);};
const encode=x=>Buffer.from(JSON.stringify(x));
function shard(rows){const b=encode(rows),sha256=digest(b);assert(b.length<=MAX_SHARD&&rows.length<=150);return {b,info:{sha256,path:'packs/'+sha256+'.json',bytes:b.length,ids:[...new Set(rows.map(r=>r.id))],representativeIds:[...new Set(rows.filter(r=>r.representative===true).map(r=>r.id))]}};}
function verifyIndex(j,dir,onRecord=()=>{}){assert.equal(j.schema,1);const ids=new Set();for(const p of j.packs){assert.match(p.sha256,/^[a-f0-9]{64}$/);assert.equal(p.path,'packs/'+p.sha256+'.json');const b=fs.readFileSync(path.join(dir,p.path));assert.equal(b.length,p.bytes);assert.equal(digest(b),p.sha256);const records=JSON.parse(b.toString('utf8'));assert(Array.isArray(records)&&records.length<=150);const actual=[...new Set(records.map(r=>r.id))];assert.deepEqual(actual,p.ids);p.representativeIds=[...new Set(records.filter(r=>r.representative===true).map(r=>r.id))];for(const id of p.representativeIds)ids.add(id);for(const row of records)onRecord(row);}return ids;}
if(process.argv.includes('--selftest')){const x=shard([{id:'a',representative:true,f:{data:'test'}}]);assert.equal(x.info.ids[0],'a');assert.equal(x.info.bytes,x.b.length);assert.equal(x.info.path,'packs/'+digest(x.b)+'.json');console.log('Pack builder format self-test passed');process.exit(0);}
global.window=global;for(const f of ['data.js','premium-data.js','research.js','extras.js','accuracy-data.js','museum-data.js','castle-directory-data.js','historic-spots.js','guide-data.js','guide.js','people.js','museums.js'])require('./'+f);
const he=require('he'),sharp=require('sharp');global.location={href:'https://notbluetooth.github.io/castle-map-300/'};
global.document={readyState:'loading',addEventListener(){},dispatchEvent(){},createElement(tag){if(tag!=='textarea')throw Error('Unexpected DOM use');return {value:'',set innerHTML(s){this.value=he.decode(String(s));}};}};
if(typeof global.CustomEvent!=='function')global.CustomEvent=class{constructor(type,options){this.type=type;this.detail=options?.detail;}};
const {collectAlternativeProviders}=require('./photo-providers.cjs');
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
if(state.revision!==4){state.checked={};state.alternateChecked={};state.galleryChecked={};state.revision=4;}state.alternateChecked=state.alternateChecked||{};state.galleryChecked=state.galleryChecked||{};const externalSeen=new Set(),externalCounts=new Map(),sourceCounts={};let externalBytes=0;
function remember(row){const f=row.f;if(!f)return;const source=f.source||'wikimedia';sourceCounts[source]=(sourceCounts[source]||0)+1;externalSeen.add(row.id+'\0'+f.page);if(f.source){externalSeen.add(row.id+'\0'+digest(f.data));externalCounts.set(row.id,(externalCounts.get(row.id)||0)+1);externalBytes+=encode(row).length;}}
const covered=verifyIndex(index,output,remember);let total=index.packs.reduce((n,p)=>n+p.bytes,0),buffer=[],size=2,saved=0,processed=0;
publisherPauseUntil=Number(state.pauseUntil)||0;if(publisherPauseUntil>Date.now())blocked=true;
const saveIndex=()=>{state.pauseUntil=publisherPauseUntil;index.updatedAt=new Date().toISOString();index.target=targets.length;index.covered=covered.size;index.sourceCounts=sourceCounts;atomic(filename,encode(index));atomic(stateFile,encode(state));};
function flush(){if(!buffer.length){saveIndex();return;}const x=shard(buffer);if(total+x.b.length>MAX_TOTAL)throw Error('Publisher storage budget reached');atomic(path.join(output,x.info.path),x.b);index.packs.push(x.info);total+=x.b.length;for(const id of x.info.representativeIds)covered.add(id);buffer=[];size=2;saveIndex();}
function appendRecord(x){const remaining=Math.max(0,targets.length-covered.size-buffer.filter(r=>r.representative).length);if(!x.representative&&total+size+encode(x).length+remaining*65000>MAX_TOTAL)return false;if(buffer.length&&!!buffer[0].f?.source!==!!x.f?.source)flush();const n=encode(x).length+1;if(size+n>MAX_SHARD||buffer.length>=100)flush();if(total+size+n>MAX_TOTAL)throw Error('Publisher storage budget reached');buffer.push(x);size+=n;saved++;remember(x);return true;}
// Representative photos are lightweight viewing copies; preserve source metadata and the original link.
async function compactRepresentative(f){
 const m=String(f.data||'').match(/^data:image\/(?:jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/);if(!m)throw Error('Invalid representative encoding');
 const input=Buffer.from(m[1],'base64');if(input.length<=46000)return f;
 let output;for(const [side,quality] of [[640,75],[560,65],[480,58],[400,48],[320,42]]){
  output=await sharp(input,{limitInputPixels:16000000,failOn:'error'}).rotate().resize({width:side,height:side,fit:'inside',withoutEnlargement:true}).flatten({background:'#ffffff'}).jpeg({quality,mozjpeg:true}).toBuffer();
  if(output.length<=46000)break;
 }
 if(!output||output.length>46000)throw Error('Representative exceeds compact photo budget');
 return {...f,data:'data:image/jpeg;base64,'+output.toString('base64'),credit:[f.credit,'配信用に縮小・JPEG再圧縮（原典リンクを保持）'].filter(Boolean).join(' ／ ')};
}
async function add(c,f,kind,signal){
 const id=api.photoIdentity(c);if(covered.has(id)||buffer.some(r=>r.id===id&&r.representative))return true;
 const data=await api.thumbnailData(f,signal),x={id,at:Date.now(),kind,representative:true,f:await compactRepresentative({...f,data})};
 if(!api.validSavedPhoto(c,x))throw Error('Invalid or unlicensed photo');
 return appendRecord(x);
}
async function addAlternative(c,f){
 const id=api.photoIdentity(c),hash=digest(f.data);
 if(externalSeen.has(id+'\0'+f.page)||externalSeen.has(id+'\0'+hash)||Number(externalCounts.get(id)||0)>=2)return false;
 // Only independently verified modern photographs may count as a representative.
 // Museum/NDL materials remain explicitly labeled historical images or maps.
 const representative=f.source==='flickr'&&!api.mapLike(f)&&!api.historicalKind(f)&&!covered.has(id)&&!buffer.some(r=>r.id===id&&r.representative);
 const row={id,at:Date.now(),representative,kind:representative?'外部提供元で名称・所在地・利用条件を照合した写真':'外部提供元の歴史資料・関連画像',f:representative?await compactRepresentative(f):f};
 if(!api.validSavedPhoto(c,row))throw Error('Invalid external source or licence');
 if(!representative&&externalBytes+encode(row).length>100000000)return false;
 return appendRecord(row);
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
 const alternatives=collectAlternativeProviders({targets,identity:api.photoIdentity,covered,add:addAlternative,state,flush,fetcher:originalFetch,env:process.env,log:s=>console.log(s)}).catch(e=>[{error:String(e.message).slice(0,120)}]);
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
 const galleries=ordered(targets.filter(c=>covered.has(api.photoIdentity(c))&&due(state.galleryChecked,api.photoIdentity(c),now,30*86400000)),state.galleryChecked).slice(0,covered.size<targets.length/2?2:12);
 const records=recordsFor(new Set(galleries.map(api.photoIdentity)));let galleryProcessed=0;
 for(const c of galleries){if(blocked||requests>=Math.floor(REQUEST_LIMIT*.98)||total>=MAX_TOTAL)break;const id=api.photoIdentity(c),ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),60000);
  try{const ok=await gatherGallery(c,records.get(id)||[],ctrl.signal);if(ok&&!ctrl.signal.aborted&&!blocked){state.galleryChecked[id]=Date.now();galleryProcessed++;}}
  catch(e){console.log('Gallery',c.name,String(e?.message||e).slice(0,100));if(api.photoRateLimited(e)){blocked=true;publisherPauseUntil=Math.max(publisherPauseUntil,Date.now()+1800000);}else if(/budget/i.test(String(e)))blocked=true;}
  finally{clearTimeout(timer);ctrl.abort();flush();}
 }
 const providerResults=await alternatives;flush();verifyIndex(index,output);console.log(JSON.stringify({processed,galleryProcessed,saved,requests,blocked,covered:covered.size,target:targets.length,totalBytes:total,sourceCounts,providerResults,metadataRejections:api.photoRejects()}));
})().catch(e=>{console.error(e);process.exitCode=1;});
