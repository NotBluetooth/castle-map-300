'use strict';
// One inventory for castles, historical sites, and museums, including unmapped entries.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const read=(p,d)=>{try{return JSON.parse(fs.readFileSync(p,'utf8'))}catch(e){if(e.code==='ENOENT')return d;throw e}};
const norm=s=>String(s??'').normalize('NFKC').trim();
function safe(raw){try{const u=new URL(raw);if(u.protocol!=='https:'||u.username||u.password||u.port||u.href.length>1600||/^(?:www\.google\.[a-z.]+|maps\.apple\.com|www\.openstreetmap\.org)$/.test(u.hostname))return '';u.hash='';return u.href}catch{return ''}}
function reference(c,r){
 if(!r||norm(r.name)!==norm(c.name)||norm(r.area)!==norm(c.area)||r.state!=='source_fidelity_pass'||r.sourceReproduced!==true||r.method!=='national'||!Array.isArray(r.sources)||!Array.isArray(r.paragraphs))return null;
 const p=r.sources[0];if(!p||!/^https:\/\/kunishitei\.bunka\.go\.jp\/heritage\/detail\/\d+\/\d+\/?$/.test(p.url)||p.policy!=='https://kunishitei.bunka.go.jp/top/policy'||!(/^[a-f0-9]{64}$/).test(p.evidenceDigest||''))return null;
 const paragraphs=r.paragraphs.filter(s=>typeof s==='string'&&s.length>=18&&s.length<=900&&!/<[^>]+>|\[\[|thumb\|/i.test(s)).slice(0,5);
 return paragraphs.length?{kind:'national_reference',url:p.url,policy:p.policy,credit:'文化庁 国指定文化財等データベース（抽出・整形した参考資料）',digest:p.evidenceDigest,paragraphs}:null;
}
if(process.argv.includes('--selftest')){
 assert.equal(safe('https://example.org/a#b'),'https://example.org/a');assert.equal(safe('http://example.org'),'');assert.equal(safe('https://user@example.org'),'');
 const r={name:'城',area:'県',state:'source_fidelity_pass',method:'national',sourceReproduced:true,sources:[{url:'https://kunishitei.bunka.go.jp/heritage/detail/401/1',policy:'https://kunishitei.bunka.go.jp/top/policy',evidenceDigest:'a'.repeat(64)}],paragraphs:['試験用の文化財資料の記載であって実際の史実ではありません。']};assert(reference({name:'城',area:'県'},r));assert.equal(reference({name:'城',area:'別県'},r),null);assert.equal(reference({name:'城',area:'県'},{...r,state:'reference_only'}),null);console.log('PASS: strict identity and licence gate');process.exit(0);
}
global.window=global;
for(const f of ['data.js','premium-data.js','research.js','extras.js','accuracy-data.js','museum-data.js','castle-directory-data.js','historic-spots.js','guide-data.js','visit-guide.js','guide.js','museums.js'])require(path.join(root,f));
const registry=read(path.join(root,'source-registry.json'),{}),history=process.argv[3]?read(path.resolve(process.argv[3]),{}):{},out=path.resolve(process.argv[2]||'research-work/offline-inventory.json');
const sites={},urls={};
for(const [type,list] of [['castle',[...CASTLES,...CASTLE_PREMIUM_DATA,...CASTLE_DIRECTORY_DATA]],['facility',CASTLE_MUSEUM_LAYER.catalogue()]])for(const c of list){
 if(c?.id==null||!c.name)continue;
 const id=type+':'+c.id,name=norm(c.name),area=norm(c.area);
 if(sites[id]){if(sites[id].name!==name||sites[id].area!==area)throw Error('Identity collision '+id);continue}
 const refs=new Map(),a=type==='castle'?CASTLE_GUIDE_ADDITIONS[c.id]||{}:{},d=type==='castle'?CASTLE_RESEARCH[c.id]||{}:{};
 function add(raw,kind){const url=safe(raw);if(!url)return;let x=refs.get(url);if(!x){x={url,kinds:[]};refs.set(url,x)}if(!x.kinds.includes(kind))x.kinds.push(kind)}
 const bear=CASTLE_VISIT_GUIDE.bearStatus(c,c.terrain||a.terrain||'');
 if(bear.siteConfirmed)for(const u of bear.sources||[])add(u,'safety');
 for(const u of [a.visitStatusSource,d.noticeSource,c.noticeSource])add(u,'safety');
 for(const u of [c.official,a.official,d.official,c.addressSource])add(u,'visit');
 for(const u of [a.accessSource,a.walkSource,a.terrainSource,d.accessSource,c.accessSource])add(u,'access');
 for(const u of [c.historySource,a.historySource,a.timelineSource,d.historySource,c.source])add(u,'history');
 for(const u of [c.positionSource])add(u,'position');
 for(const u of [...(c.sources||[]),...(a.extraSources||[]),...(d.extraSources||[])])add(u,'reference');
 // Use the current curated guide, not only the independently refreshed legacy registry.
 if(type==='castle'){
  const g=CASTLE_VISIT_GUIDE.build({site:c,addition:a,research:d});
  for(const x of (g.fields||[]).filter(f=>f.status==='sourced'))for(const u of x.sources||[])add(u,x.key==='restricted'?'safety':x.key==='school'?'history':x.key==='remains'?'history':'access');
  for(const x of g.transit||[])for(const u of [x.source,...(x.sources||[])])add(u,'access');
  if(g.service)for(const u of [g.service.source,...(g.service.sources||[])])add(u,'visit');
  for(const x of g.practical||[])for(const u of [x.source,...(x.sources||[])])add(u,'visit');
  for(const x of [...(a.museums||[]),...(d.museums||[])])for(const u of [x.official,...(x.sources||[])])add(u,'museum');
 }
 const registered=type==='castle'?registry.castles?.[String(c.id)]?.sources:registry.standaloneMuseums?.[String(c.id)]?.sources;
 for(const x of registered||[]){if(typeof x==='string')add(x,'visit');else for(const k of x.kinds||[])add(x.url,k==='official'?'visit':k)}
 const compiled=history.records?.[id],ref=reference(c,compiled);
 if(compiled&&norm(compiled.name)===name&&norm(compiled.area)===area&&compiled.sourceReproduced===true)for(const s of compiled.sources||[])add(s.url,'history_reference');
 // Snapshot the existing reviewed rating and coverage; never infer a rating
 // from a catalogue name, coordinates or straight-line distance.
 const b=CASTLE_GUIDE.beginnerAudit(c,type==='facility',false);
 const accessRating=type==='castle'?CASTLE_GUIDE.access(c):null;
 const ratingBase={beginner:{key:b.key,checked:b.checked||'',evidence:b.evidence||'',source:safe(b.sources?.[0])},fields:Object.fromEntries(Object.entries(b.fields||{}).map(([k,v])=>[k,!!(v.value&&safe(v.source))])),located:b.located===true,access:accessRating?{kind:accessRating.kind,grade:accessRating.grade,source:safe(accessRating.source)}:null};
 for(const [k,v] of Object.entries(b.fields||{}))if(v.value)add(v.source,k==='public'?'visit':k==='learning'?'history':'access');
 if(accessRating?.source)add(accessRating.source,'access');
 for(const u of [...(a.ratingSources||[]),...(d.ratingSources||[])])add(u,'timetable');
 const priority={safety:0,visit:1,access:2,museum:3,timetable:4,history:5,history_reference:6,reference:7,position:8};
 const sources=[...refs.values()].sort((x,y)=>Math.min(...x.kinds.map(k=>priority[k]??9))-Math.min(...y.kinds.map(k=>priority[k]??9))||x.url.localeCompare(y.url)).slice(0,24);
 for(const s of sources){const x=urls[s.url]||{names:[],kinds:[],sites:0};if(x.names.length<100&&!x.names.includes(name))x.names.push(name);for(const k of s.kinds)if(!x.kinds.includes(k))x.kinds.push(k);x.sites++;urls[s.url]=x}
 sites[id]={name,area,sources,reference:ref,ratingBase};
}
assert(Object.keys(sites).length>=300);
assert.equal(Object.keys(sites).filter(k=>k.startsWith("castle:")).length,CASTLES.length+CASTLE_PREMIUM_DATA.length+CASTLE_DIRECTORY_DATA.length,"all castle IDs included");
fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify({schema:1,sites,urls}));
console.log(JSON.stringify({sites:Object.keys(sites).length,uniqueUrls:Object.keys(urls).length,sourceLinked:Object.values(sites).filter(x=>x.sources.length).length,reusableNationalReferences:Object.values(sites).filter(x=>x.reference).length}));
