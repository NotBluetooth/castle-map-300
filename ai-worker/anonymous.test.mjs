import assert from 'node:assert/strict';
import test from 'node:test';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chat,searchHits,fetchedPages,cleanPlan,rpcDecode,model,makeQueries}=require('../ai-anonymous.js');
const url='https://odawaracastle.com/info/';
const target=[{title:'公式',url}];
const body={message:'小田原城に行きたい',catalog:[{id:'castle:23',name:'小田原城',area:'神奈川県',lat:35.2509,lon:139.1539,official:url}]};
const pages={content:[{type:'text',text:'# 小田原城公式\nURL: '+url+'\n\n'+('開館時間と入館料についての公式案内。'.repeat(15))}]};
test('search output parsed without using snippets as page evidence',()=>{assert.deepEqual(searchHits({content:[{type:'text',text:'Title: 小田原城\nURL: '+url+'\nPublished: N/A\nHighlights:\n開館案内'}]}),[{title:'小田原城',url}]);assert.equal(fetchedPages(pages,target).length,1);assert.equal(fetchedPages(pages,[{title:'別',url:'https://example.org/'}]).length,0);});
test('coordinates and citations must be in the catalogue and fetched pages',()=>{const p=cleanPlan({days:[{items:[{title:'城',catalogId:'castle:23',sourceIds:[1],time:'10:00'},{title:'不明',catalogId:'fake',sourceIds:[999],time:'09:30'}]}]},body.catalog,[{}]);assert.equal(p.days[0].items[0].point.lat,35.2509);assert.equal(p.days[0].items[1].point,undefined);assert.equal(p.days[0].items[1].time,'未確認');assert.equal(p.checks.length,6);});
test('SSE and JSON-RPC errors are handled',()=>{assert.deepEqual(rpcDecode('data: {"jsonrpc":"2.0","id":2,"result":{"x":1}}\n\n',2),{x:1});assert.throws(()=>rpcDecode('{"id":2,"error":{"code":-1}}',2));});
test('chat requires model identity and web body before responding',async()=>{
 const original=globalThis.fetch;const calls=[];
 try{
 globalThis.fetch=async(url,opts)=>{const b=JSON.parse(opts.body);calls.push(b.method||b.model);if(b.model){assert.equal(b.model,'gpt-oss-120b');assert.equal(opts.credentials,'omit');const second=b.messages[0].content.includes('Web本文は');return Response.json({model,choices:[{message:{content:JSON.stringify(second?{answer:'公式案内 [1]',plan:{days:[{items:[{title:'小田原城',catalogId:'castle:23',sourceIds:[1]}]}]}}:{queries:['小田原城 公式']} )}}]});}const id=b.id;let result={};if(b.method==='initialize')result={protocolVersion:'2025-06-18'};else if(b.method==='notifications/initialized')return new Response(null,{status:202});else if(b.method==='tools/list')result={tools:[{name:'web_search_exa'},{name:'web_fetch_exa'}]};else if(b.params.name==='web_search_exa')result={content:[{type:'text',text:'Title: 公式\nURL: https://odawaracastle.com/info/\nHighlights: 案内'}]};else if(b.params.name==='web_fetch_exa')result=pages;return Response.json({jsonrpc:'2.0',id,result});};
 const r=await chat(body);assert.equal(r.model,'gpt-oss-120b');assert.equal(r.sources.length,1);assert.equal(r.plan.days[0].items[0].point.lat,35.2509);assert.equal(calls.filter(x=>x===model).length,1);
 const count=calls.length;await assert.rejects(async()=>{const old=globalThis.fetch;globalThis.fetch=async(u,o)=>{const b=JSON.parse(o.body);if(b.params?.name==='web_fetch_exa')return Response.json({jsonrpc:'2.0',id:b.id,result:{content:[]}});return old(u,o);};await chat(body);},/本文/);assert.ok(calls.length>count);
 }finally{globalThis.fetch=original;}
});

test('search query excludes explicitly labeled personal details',()=>{
 const q=makeQueries({message:'小田原城に行く。住所: 東京都中野区1-2-3',history:[],catalog:body.catalog,plan:null});
 assert.ok(q.length>0);assert.ok(q.every(x=>!x.includes('中野区1-2-3')));
});
