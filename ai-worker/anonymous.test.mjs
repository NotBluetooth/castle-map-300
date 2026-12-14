import assert from 'node:assert/strict';
import test from 'node:test';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chat,searchHits,fetchedPages,cleanPlan,rpcDecode,model,makeQueries,selectTargets,planWarnings,normalizedCitations,parse,freshPages}=require('../ai-anonymous.js');
const url='https://odawaracastle.com/info/';
const target=[{title:'公式',url}];
const body={message:'小田原城に行きたい',catalog:[{id:'castle:23',name:'小田原城',area:'神奈川県',lat:35.2509,lon:139.1539,official:url}]};
const fresh={results:[{title:'公式',url,text:'開館時間と入館料の公式案内。'.repeat(15),publishedDate:'2026-12-10'}]};
const pages={content:[{type:'text',text:'# 小田原城公式\nURL: '+url+'\n\n'+('開館時間と入館料についての公式案内。'.repeat(15))}]};
test('search output parsed without using snippets as page evidence',()=>{assert.deepEqual(searchHits({content:[{type:'text',text:'Title: 小田原城\nURL: '+url+'\nPublished: N/A\nHighlights:\n開館案内'}]}),[{title:'小田原城',url}]);assert.equal(fetchedPages(pages,target).length,1);assert.equal(fetchedPages(pages,[{title:'別',url:'https://example.org/'}]).length,0);});
test('coordinates and citations must be in the catalogue and fetched pages',()=>{const p=cleanPlan({days:[{items:[{title:'城',catalogId:'castle:23',sourceIds:[1],time:'10:00'},{title:'不明',catalogId:'fake',sourceIds:[999],time:'09:30'}]}]},body.catalog,[{}]);assert.equal(p.days[0].items[0].point.lat,35.2509);assert.equal(p.days[0].items[1].point,undefined);assert.equal(p.days[0].items[1].time,'未確認');assert.equal(p.checks.length,6);});
test('SSE and JSON-RPC errors are handled',()=>{assert.deepEqual(rpcDecode('data: {"jsonrpc":"2.0","id":2,"result":{"x":1}}\n\n',2),{x:1});assert.throws(()=>rpcDecode('{"id":2,"error":{"code":-1}}',2));});
test('chat requires model identity and web body before responding',async()=>{
 const original=globalThis.fetch;const calls=[];
 try{
 globalThis.fetch=async(url,opts)=>{const b=JSON.parse(opts.body);calls.push(b.method||b.model);if(b.model){assert.equal(b.model,'gpt-oss-120b');assert.equal(opts.credentials,'omit');assert.deepEqual(b.response_format,{type:'json_object'});const second=b.messages[0].content.includes('Web本文は');return Response.json({model,choices:[{message:{content:JSON.stringify(second?{answer:'公式案内 [1]',plan:{days:[{items:[{title:'小田原城',catalogId:'castle:23',sourceIds:[1]}]}]}}:{queries:['小田原城 公式']} )}}]});}const id=b.id;let result={};if(b.method==='initialize')result={protocolVersion:'2025-06-18'};else if(b.method==='notifications/initialized')return new Response(null,{status:202});else if(b.method==='tools/list')result={tools:[{name:'web_search_advanced_exa'}]};else if(b.params.name==='web_search_advanced_exa'){assert.equal(b.params.arguments.maxAgeHours,0);assert.equal(b.params.arguments.type,'auto');assert.ok(b.params.arguments.textMaxCharacters>0);result={content:[{type:'text',text:JSON.stringify(fresh)}]};}return Response.json({jsonrpc:'2.0',id,result});};
 const r=await chat(body);assert.equal(r.model,'gpt-oss-120b');assert.equal(r.sources.length,1);assert.equal(r.plan.days[0].items[0].point.lat,35.2509);assert.equal(calls.filter(x=>x===model).length,1);
 const count=calls.length;await assert.rejects(async()=>{const old=globalThis.fetch;globalThis.fetch=async(u,o)=>{const b=JSON.parse(o.body);if(b.params?.name==='web_search_advanced_exa')return Response.json({jsonrpc:'2.0',id:b.id,result:{content:[]}});return old(u,o);};await chat(body);},/本文/);assert.ok(calls.length>count);assert.equal(calls.filter(x=>x===model).length,1,'AI must not be invoked without fresh page text');
 }finally{globalThis.fetch=original;}
});

test('search query excludes explicitly labeled personal details',()=>{
 const q=makeQueries({message:'小田原城に行く。住所: 東京都中野区1-2-3',history:[],catalog:body.catalog,plan:null});
 assert.ok(q.length>0);assert.ok(q.every(x=>!x.includes('中野区1-2-3')));
});

test('travel searches cover transport, opening, safety and multi-day accommodation, and resolve relative dates',()=>{
 const queries=makeQueries({message:'明日から小田原城を2泊3日で巡りたい',conditions:'公共交通、出発は新宿駅',today:'2026-12-14',history:[],catalog:body.catalog});
 assert.ok(queries.some(q=>q.includes('2026-12-15')));
 for(const keyword of ['時刻表','休館日','熊','宿泊'])assert.ok(queries.some(q=>q.includes(keyword)));
 assert.ok(queries.some(q=>q.includes('新宿駅')));
});
test('unrelated historical question is not forced into the previous trip',()=>{
 const queries=makeQueries({message:'小田原城は誰が築城したの？',history:[{role:'user',text:'日帰り旅行を計画'}],catalog:body.catalog,plan:{title:'前の旅行'}});
 assert.equal(queries.length,1);assert.ok(!queries[0].includes('時刻表'));
});
test('source selection covers each search and avoids one domain monopolizing the evidence',()=>{
 const x=n=>({url:'https://one.example/'+n,title:'a'}),y={url:'https://rail.example/timetable',title:'rail'},z={url:'https://weather.example/forecast',title:'weather'};
 const result=selectTargets([[x(1),x(2),x(3)],[y],[z]],[x(0)],4);
 assert.ok(result.includes(y)&&result.includes(z));assert.equal(new Set(result.map(x=>x.url)).size,result.length);
});
test('invalid source numbers and impossible chronology are flagged',()=>{
 assert.equal(normalizedCitations('案内【1】、[99]',2),'案内[1]、[出典未確認]');
 const days=[{date:'2026-02-30',label:'1日目',items:[{time:'11:00',title:'A',detail:''},{time:'10:00',title:'B',detail:''}]}];
 const warnings=planWarnings(days);assert.equal(warnings.length,2);assert.equal(days[0].items[1].time,'未確認');assert.equal(days[0].date,'');
});

test('latest full text required; snippets, failed fetches and empty results are excluded',()=>{
 assert.equal(freshPages({content:[{type:'text',text:JSON.stringify(fresh)}]}).length,1);
 assert.equal(freshPages({structuredContent:fresh})[0].freshRequested,true);
 assert.equal(freshPages({results:[{title:'公式',url,highlights:['検索の抜粋']}] }).length,0);
 assert.equal(freshPages({results:fresh.results,statuses:[{id:url,status:'error'}]}).length,0);
 assert.equal(freshPages({results:[]}).length,0);
});
test('recover an intact answer from truncated or plain output without inventing an itinerary',()=>{
 assert.deepEqual(parse('前置き\n{"answer":"確認済み [1]","plan":null}\n終了'),{answer:'確認済み [1]',plan:null});
 assert.equal(parse('{"answer":"確認済み [1]","plan":{"days":[').formatRecovered,true);
 assert.equal(parse('{"answer":"確認済み [1]","plan":{"days":[').plan,null);
 assert.equal(parse('確認した情報です。[1]').plan,null);
 assert.throws(()=>parse('{"answer":"途中'),/途中/);
});
