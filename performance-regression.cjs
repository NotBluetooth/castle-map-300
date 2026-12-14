'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),{webcrypto,createHash}=require('node:crypto');
const source=fs.readFileSync('shared-map.js','utf8');
function section(from,to){const i=source.indexOf(from),j=source.indexOf(to,i);assert(i>=0&&j>i);return source.slice(i,j)}
(async()=>{
 const CHUNK=8*1024*1024,READ=2*CHUNK,check=(v,m)=>{if(!v)throw Error(m)};
 const virtualBlob=vm.runInNewContext(section('function virtualBlob(m,adapter,packApi){','async function installFile(file,')+'\nvirtualBlob',{CHUNK,READ,check,sourceInfo:m=>m,crypto:webcrypto});
 const left=Buffer.alloc(CHUNK,17),right=Buffer.alloc(8192,229);
 const parts=[left,right],manifest={archive:{bytes:left.length+right.length},packs:parts.map(b=>({bytes:b.length,sha256:createHash('sha256').update(b).digest('hex')}))};
 let reads=0;const pending=[];const adapter={getBlob:key=>{reads++;const i=manifest.packs.findIndex(p=>p.sha256===key);return new Promise(resolve=>pending.push(()=>resolve(new Blob([parts[i]]))))}};
 const b=virtualBlob(manifest,adapter,{}),a=b.slice(CHUNK-5,CHUNK+7).arrayBuffer(),same=b.slice(CHUNK-2,CHUNK+2).arrayBuffer();
 assert.equal(reads,2,'parallel and deduplicated');pending.splice(0).forEach(f=>f());
 assert.deepEqual(Buffer.from(await a),Buffer.concat([left.subarray(-5),right.subarray(0,7)]));assert.deepEqual(Buffer.from(await same),Buffer.concat([left.subarray(-2),right.subarray(0,2)]));
 assert.deepEqual(Buffer.from(await b.slice(0,3).arrayBuffer()),left.subarray(0,3));assert.equal(reads,2);
 assert.equal((await b.slice(0,0).arrayBuffer()).byteLength,0);assert.throws(()=>b.slice(-1,1));
 b.release();const reload=b.slice(0,1).arrayBuffer();assert.equal(reads,3);pending.splice(0).forEach(f=>f());assert.equal(Buffer.from(await reload)[0],17);
 const corrupt=virtualBlob(manifest,{getBlob:async()=>new Blob([Buffer.alloc(CHUNK,0)])},{});await assert.rejects(corrupt.slice(0,1).arrayBuffer(),/破損/);
 const start=source.indexOf('class Archive{'),end=source.indexOf('\n}',start);assert(start>=0&&end>start);
 let leafReads=0,finish,failNext=false;
 const Archive=vm.runInNewContext(source.slice(start,end+2)+'\nArchive',{M:1024*1024,assert:check,bytes:()=>{leafReads++;return failNext?Promise.reject(Error('read failed')):new Promise(resolve=>finish=()=>resolve(new Uint8Array([1,2,3])))},inflate:b=>b,directory:b=>Array.from(b)});
 const ar=new Archive({});ar.h={ll:1024,lo:0,ic:1};const e={off:0,len:3},p=ar.leaf(e),q=ar.leaf(e);assert.equal(leafReads,1);finish();assert.deepEqual(Array.from(await p),[1,2,3]);assert.strictEqual(await p,await q);assert.strictEqual(await ar.leaf(e),await p);assert.equal(leafReads,1);
 failNext=true;await assert.rejects(ar.leaf({off:9,len:3}),/read failed/);failNext=false;const retry=ar.leaf({off:9,len:3});finish();assert.deepEqual(Array.from(await retry),[1,2,3]);assert.equal(leafReads,3);
 console.log('PASS: lossless parallel range reads, duplicate-read elimination, cache release, corrupt data rejection, leaf retry');
})().catch(e=>{console.error(e);process.exitCode=1});

 // Compare indexed results with a full scan, including boundaries and stable source order.
 (()=>{const {spatialIndex,memoText}=require('./offline-download.js');const rows=Array.from({length:10000},(_,id)=>({id,lon:122+(id%100)*.32,lat:20+Math.floor(id/100)*.26}));rows.push({id:'missing',lat:null,lon:null});const index=spatialIndex(rows);for(const b of [[122,20,154,46],[139,35,140,36],[138,34,138,34],[180,80,181,81],[-180,-85,180,85]])assert.deepEqual(index.query(b),rows.filter(x=>Number.isFinite(x.lon)&&Number.isFinite(x.lat)&&x.lon>=b[0]&&x.lon<=b[2]&&x.lat>=b[1]&&x.lat<=b[3]));const city=index.query([139,35,140,36]);assert(city.length>0&&city.length<100);let calls=0;const value=memoText(x=>{calls++;return String(x.id)});for(let n=0;n<20;n++)for(const row of rows.slice(0,100))value(row);assert.equal(calls,100);console.log('PASS: 10,000 point spatial index, exact viewport equivalence, '+city.length+' local candidates, memoized search text');})();

(()=>{const index=fs.readFileSync('index.html','utf8'),manifest=JSON.parse(fs.readFileSync('version.json','utf8')),wiki=fs.readFileSync('wiki-live.js','utf8');for(const n of ['map-shoreline-z8.js','map-shoreline-z9.js']){assert(!index.includes('src="'+n+'"'));assert(!manifest.assets[n],'full-resolution monolith must not be installed by default');}const optional=Object.entries(manifest.optionalAssets);assert.equal(optional.length,48);assert(optional.every(([n])=>!manifest.files.includes('./'+n)));const deferred=optional.reduce((s,[,a])=>s+a.bytes,0);assert(index.includes('id="offline-save-lite"')&&wiki.includes('const mapFlags=light?{include:false,national:false,local:false}')&&wiki.includes('saveBgm=!light&&bgmInclude.checked'));console.log('PASS: '+deferred+' bytes of optional detailed shoreline excluded from mandatory installation; light save excludes detailed maps and extra BGM');})();
