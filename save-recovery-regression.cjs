'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto'),path=require('node:path');
const read=n=>fs.readFileSync(path.join(__dirname,n),'utf8');
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const j=JSON.parse(read('version.json')),sw=read('sw.js');
assert.equal(hash(read('version.json')),sw.match(/MANIFEST_SHA='([^']+)'/)[1]);
assert.equal(j.version,sw.match(/const VERSION='([^']+)'/)[1]);
assert.equal(j.version,read('app.js').match(/const VERSION='([^']+)'/)[1]);
assert.equal(j.version,read('index.html').match(/name="castle-version" content="([^"]+)"/)[1]);
for(const [name,meta] of Object.entries(j.assets)){const b=fs.readFileSync(path.join(__dirname,name));assert.equal(b.length,meta.bytes,name+' size');assert.equal(hash(b),meta.sha256,name+' hash');if(name.endsWith('.js'))new Function(b.toString('utf8'));}
(async()=>{
 const passed=await (async()=>{
const source=read('offline-detail.js'),save=source.slice(source.indexOf('async function save(batch=null)'),source.indexOf('function render(v)')),bounds=source.slice(source.indexOf('function bounds('),source.indexOf('function query('));
const valid='const valid=(lon,lat)=>Number.isFinite(lon)&&Number.isFinite(lat)&&Math.abs(lon)<180&&Math.abs(lat)<85,round=x=>Number(x.toFixed(6));';
const run=new Function('fixture',"const {packs,ready,request,unavailable,navigator,lastRequest}=fixture;let status='';const say=s=>status=s,target=()=>fixture.target,$=()=>({value:fixture.km}),MAX_PACKS=8;"+valid+bounds+'\n'+save+'\nreturn save(fixture.batch).then(result=>({result,status}));');
const b=new Function('lon','lat',valid+bounds+'\nreturn bounds(lon,lat,.5)');
const target={lat:35,lon:139,region:'jp',name:'fixture'},base={packs:[],ready:true,request:null,unavailable:false,navigator:{onLine:true},lastRequest:0,target,km:'0.5',batch:{}},pack={id:'jp:'+b(139,35).join(',')};
const scenarios=[['cached offline',{packs:[pack],navigator:{onLine:false}},true,'保存済み'],['cached cooldown',{packs:[pack],lastRequest:Date.now()},true,'保存済み'],['offline miss',{navigator:{onLine:false}},false,'オフライン'],['bad bounds',{km:'9'},false,'座標または範囲'],['quota',{packs:Array.from({length:8},(_,i)=>({id:'fixture'+i}))},false,'保存上限'],['data saver',{navigator:{onLine:true,connection:{saveData:true}}},false,'データ節約'],['cooldown',{lastRequest:Date.now()},false,'再取得間隔'],['no target',{target:null},false,'場所'],['cancel',{batch:{signal:{aborted:true}}},false,'開始できません']];
for(const [name,opts,ok,match] of scenarios){const x=await run({...base,...opts});if(x.result?.ok!==ok||!x.result.status.includes(match)||x.status!==x.result.status)throw Error('failed '+name);}
return scenarios.map(x=>x[0]);})();
 const code=read('shared-map.js'),part=code.slice(code.indexOf('async function fetchPart('),code.indexOf('// Retry interrupted transport'));
 const fetchPart=new Function("const RELEASE='fixture',check=(x,m)=>{if(!x)throw Error(m)};"+part+'\nreturn fetchPart;')();
 const p={file:'part.bin',id:'fixture',bytes:3},baseURL='https://example.invalid/';
 const fixture=chunks=>async()=>new Response(new ReadableStream({start(c){for(const chunk of chunks)c.enqueue(Uint8Array.from(chunk));c.close();}}));
 assert.equal((await fetchPart(p,{base:baseURL,fetcher:fixture([[1],[2,3]])})).size,3);
 await assert.rejects(fetchPart(p,{base:baseURL,fetcher:fixture([[1,2]])}),/容量不一致/);
 await assert.rejects(fetchPart(p,{base:baseURL,fetcher:fixture([[1,2,3,4]])}),/容量超過/);
 const stalled=async(_,{signal})=>new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(Error('aborted')),{once:true}));
 await assert.rejects(fetchPart(p,{base:baseURL,fetcher:stalled,timeoutMs:5}),/タイムアウト/);
 const cancel=new AbortController();cancel.abort();await assert.rejects(fetchPart(p,{base:baseURL,fetcher:stalled,signal:cancel.signal}),/中止/);
 console.log('PASS: release integrity, '+passed.length+' local-map outcomes and 5 download transport outcomes');
})().catch(e=>{console.error(e);process.exitCode=1;});
