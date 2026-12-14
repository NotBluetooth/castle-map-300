import assert from 'node:assert/strict';
import test from 'node:test';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chat,searchHits,fetchedPages,cleanPlan,rpcDecode,model,makeQueries,selectTargets,planWarnings,normalizedCitations,parseResponse,freshPages,previewSources}=require('../ai-anonymous.js');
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
 globalThis.fetch=async(url,opts)=>{const b=JSON.parse(opts.body);calls.push(b.method||b.model);if(b.model){assert.equal(b.model,'gpt-oss-120b');assert.equal(opts.credentials,'omit');const second=b.messages[0].content.includes('Web本文は');return Response.json({model,choices:[{message:{content:JSON.stringify(second?{answer:'公式案内 [1]',plan:{days:[{items:[{title:'小田原城',catalogId:'castle:23',sourceIds:[1]}]}]}}:{queries:['小田原城 公式']} )}}]});}const id=b.id;let result={};if(b.method==='initialize')result={protocolVersion:'2025-06-18'};else if(b.method==='notifications/initialized')return new Response(null,{status:202});else if(b.method==='tools/list')result={tools:[{name:'web_search_advanced_exa'}]};else if(b.params.name==='web_search_advanced_exa'){assert.equal(b.params.arguments.maxAgeHours,0);assert.equal(b.params.arguments.type,'auto');result={content:[{type:'text',text:JSON.stringify(fresh)}]};}return Response.json({jsonrpc:'2.0',id,result});};
 const r=await chat(body);assert.equal(r.model,'gpt-oss-120b');assert.equal(r.sources.length,1);assert.equal(r.plan.days[0].items[0].point.lat,35.2509);assert.equal(calls.filter(x=>x===model).length,1);
 const count=calls.length;await assert.rejects(async()=>{const old=globalThis.fetch;globalThis.fetch=async(u,o)=>{const b=JSON.parse(o.body);if(b.params?.name==='web_search_advanced_exa')return Response.json({jsonrpc:'2.0',id:b.id,result:{content:[]}});return old(u,o);};await chat(body);},/本文/);assert.ok(calls.length>count);assert.equal(calls.filter(x=>x===model).length,1,'No AI answer without fresh text');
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

test('recovers strict, fenced and prose-wrapped JSON without evaluating code',()=>{
 const obj={answer:'城の説明 { } と「引用」\n次の行',plan:null};
 for(const raw of [JSON.stringify(obj),'\x60\x60\x60json\n'+JSON.stringify(obj)+'\n\x60\x60\x60','回答はこちら。\n'+JSON.stringify(obj)+'\n以上'])assert.equal(parseResponse(raw).answer,obj.answer);
 assert.equal(parseResponse([{type:'text',text:JSON.stringify(obj)}]).answer,obj.answer);
});
test('malformed or truncated itinerary preserves completed answer and never saves a partial plan',()=>{
 for(const raw of ['{"answer":"確認済みの情報 [1]","plan":{"days":[','{"answer":"確認済みの情報 [1]","plan":oops}']){
  const r=parseResponse(raw,'length');assert.equal(r.answer,'確認済みの情報 [1]');assert.equal(r.plan,null);assert.ok(r.warning);
 }
});
test('plain text is displayed as conversation; absent or unusable JSON is explained',()=>{
 const r=parseResponse('小田原城の公式案内を確認しました。 [1]');assert.equal(r.plan,null);assert.ok(r.answer.includes('小田原城'));assert.ok(r.warning);
 assert.throws(()=>parseResponse('','length'),/上限/);
 assert.throws(()=>parseResponse('{"answer":','length'),/途中/);
});
test('a malformed model itinerary returns a usable conversation without a second paid inference',async()=>{
 const old=globalThis.fetch;let inferenceCount=0;
 try{globalThis.fetch=async(url,opts)=>{
 const b=JSON.parse(opts.body);
 if(b.model){inferenceCount++;return Response.json({model,choices:[{finish_reason:'length',message:{content:'{"answer":"本文取得済み [1]","plan":{"days":['}}]});}
 if(b.method==='notifications/initialized')return new Response(null,{status:202});
 let result={};if(b.method==='initialize')result={protocolVersion:'2025-06-18'};else if(b.method==='tools/list')result={tools:[{name:'web_search_advanced_exa'}]};else if(b.params?.name==='web_search_advanced_exa'){assert.equal(b.params.arguments.maxAgeHours,0);result={content:[{type:'text',text:JSON.stringify(fresh)}]};}
 return Response.json({jsonrpc:'2.0',id:b.id,result});
 };const states=[];const r=await chat(body,{onStatus:(s,meta)=>states.push(meta.stage)});assert.equal(r.answer,'本文取得済み [1]');assert.equal(r.plan,null);assert.ok(r.warning);assert.equal(inferenceCount,1);assert.ok(states.includes('search')&&states.includes('read')&&states.includes('answer')&&states.includes('verify'));
 }finally{globalThis.fetch=old;}
 function urlFixture(){return 'https://odawaracastle.com/info/';}
});

test('repairs common JSON punctuation and unescaped line breaks without filling missing fields',()=>{
 const r=parseResponse('{"answer":"説明\n次の行","plan":null,}');
 assert.equal(r.answer,'説明\n次の行');assert.equal(r.plan,null);
 const partial=parseResponse('{"answer":"公式案内を確認しました。営業情報については施設の公式サイトをご確認ください','length');
 assert.ok(partial.answer.includes('公式案内'));assert.ok(partial.warning);assert.equal(partial.plan,null);
});

test('latest full text required; snippets, failed fetches and empty results are excluded',()=>{
 assert.equal(freshPages({content:[{type:'text',text:JSON.stringify(fresh)}]}).length,1);
 assert.equal(freshPages({structuredContent:fresh})[0].freshRequested,true);
 assert.equal(freshPages({results:[{title:'公式',url,highlights:['検索の抜粋']}] }).length,0);
 assert.equal(freshPages({results:fresh.results,statuses:[{id:url,status:'error'}]}).length,0);
 assert.equal(freshPages({results:[]}).length,0);
});

test('a facility-hours query avoids unrelated travel categories',()=>{
 const q=makeQueries({message:'小田原城の営業時間と休館日を公式サイトで確認して',history:[],catalog:body.catalog,today:'2026-12-14'});
 assert.ok(q.length<=2&&q.length>0);assert.ok(q.every(x=>!x.includes('宿泊')));
});
test('provider failures identify the service and preserve already fetched current evidence',async()=>{
 const old=globalThis.fetch,stages=[];
 try{
  globalThis.fetch=async(url,opts)=>{const b=JSON.parse(opts.body);if(b.model)return new Response('rate limited',{status:429});if(b.method==='notifications/initialized')return new Response(null,{status:202});let result={};if(b.method==='initialize')result={protocolVersion:'2025-06-18'};else if(b.method==='tools/list')result={tools:[{name:'web_search_advanced_exa'}]};else if(b.params?.name==='web_search_advanced_exa')result={content:[{type:'text',text:JSON.stringify(fresh)}]};return Response.json({jsonrpc:'2.0',id:b.id,result});};
  await assert.rejects(()=>chat(body,{onStatus:(label,meta)=>stages.push(meta)}),/OVHcloud.*429/);
  assert.ok(stages.some(x=>x.sources?.length&&x.sources[0].freshRequested));
 }finally{globalThis.fetch=old;}
});

test('429 on the primary model uses only the approved backup and the same fresh evidence',async()=>{
 const p=require.resolve('../ai-anonymous.js');delete require.cache[p];const {chat:isolated}=require(p);
 const old=globalThis.fetch,calls=[];let queries=0;
 try{globalThis.fetch=async(url,opts)=>{const b=JSON.parse(opts.body);if(b.model){calls.push(b.model);if(b.model==='gpt-oss-120b')return new Response('',{status:429,headers:{'Retry-After':'60'}});assert.equal(b.model,'gpt-oss-20b');assert.ok(JSON.parse(b.messages[1].content).pages.length);return Response.json({model:b.model,choices:[{message:{content:'{"answer":"公式案内 [1]","plan":null}'}}]});}if(b.method==='notifications/initialized')return new Response(null,{status:202});let result={};if(b.method==='initialize')result={protocolVersion:'2025-06-18'};else if(b.method==='tools/list')result={tools:[{name:'web_search_advanced_exa'}]};else if(b.params?.name==='web_search_advanced_exa'){queries++;assert.equal(b.params.arguments.maxAgeHours,0);result={content:[{type:'text',text:JSON.stringify(fresh)}]};}return Response.json({jsonrpc:'2.0',id:b.id,result});};const out=await isolated({...body,message:'小田原城の営業時間'});assert.equal(out.model,'gpt-oss-20b');assert.deepEqual(calls,['gpt-oss-120b','gpt-oss-20b']);assert.equal(queries,1);assert.ok(out.research.freshRequested);assert.ok(out.warning.includes('20B'));}finally{globalThis.fetch=old;delete require.cache[p];}
});

test('a 503 from the main model switches to the backup without searching again',async()=>{
 const p=require.resolve('../ai-anonymous.js');delete require.cache[p];const {chat:isolated}=require(p);
 const old=globalThis.fetch,calls=[];let queries=0;
 try{
  globalThis.fetch=async(url,opts)=>{const b=JSON.parse(opts.body);if(b.model){calls.push(b.model);if(b.model==='gpt-oss-120b')return new Response('',{status:503});return Response.json({model:b.model,choices:[{message:{content:'{"answer":"公式案内 [1]","plan":null}'}}]});}if(b.method==='notifications/initialized')return new Response(null,{status:202});let result={};if(b.method==='initialize')result={protocolVersion:'2025-06-18'};else if(b.method==='tools/list')result={tools:[{name:'web_search_advanced_exa'}]};else if(b.params?.name==='web_search_advanced_exa'){queries++;result={content:[{type:'text',text:JSON.stringify(fresh)}]};}return Response.json({jsonrpc:'2.0',id:b.id,result});};
  const out=await isolated({...body,message:'小田原城の営業時間'});assert.equal(out.model,'gpt-oss-20b');assert.deepEqual(calls,['gpt-oss-120b','gpt-oss-20b']);assert.equal(queries,1);
 }finally{globalThis.fetch=old;delete require.cache[p];}
});
test('source excerpts are short and extracted from retrieved text, not fabricated',()=>{
 const text='公式の開館時間についての案内です。'.repeat(15);const out=previewSources([{title:'公式',url:'https://example.org/',content:text}],'開館時間');assert.equal(out.length,1);assert.ok(out[0].excerpt.length<=180);assert.ok(text.includes(out[0].excerpt));assert.equal(out[0].content,undefined);
});
