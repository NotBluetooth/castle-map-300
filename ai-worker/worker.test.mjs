import assert from 'node:assert/strict';
import test from 'node:test';
import worker,{DailyQuota} from './worker.mjs';

const origin='https://notbluetooth.github.io';
const makeRequest=(body={message:'小田原城へ旅行したい'},path='/chat',method='POST',from=origin)=>new Request('https://castle-test.workers.dev'+path,{method,headers:{Origin:from,'Content-Type':'application/json'},...(method==='POST'?{body:JSON.stringify(body)}:{})});
const lookup={queries:['小田原城 公式 開館 営業時間','小田原駅 交通']};
const plan={title:'小田原',days:[{label:'1日目',items:[{title:'小田原城',catalogId:'castle:23',time:'10:00',mode:'walk',sourceIds:[1],detail:'見学候補'},{title:'不明の施設',catalogId:'invented',time:'09:00',sourceIds:[999],detail:'未確認'}]}]};
const body={message:'小田原城へ旅行したい',catalog:[{id:'castle:23',name:'小田原城',lat:35.2509,lon:139.1539}]};
function mockEnv({searchOK=true,browseOK=true,quota=true,rate=true,enabled='true'}={}){
 const calls={model:0,search:0,browse:0};
 const env={AI_ENABLED:enabled,ALLOWED_ORIGIN:origin,
 AI:{run:async()=>{calls.model++;return{response:JSON.stringify(calls.model===1?lookup:{answer:'公式案内を確認 [1]',plan})}},
 websearch:async()=>{calls.search++;return searchOK?Response.json({items:[{title:'公式案内',url:'https://www.city.odawara.kanagawa.jp/test'}]}):new Response('',{status:503})}},
 BROWSER:{quickAction:async()=>{calls.browse++;return Response.json({success:browseOK,result:'公式サイトの試験本文です。'.repeat(15)})}},
 RATE_LIMITER:{limit:async()=>({success:rate})},
 DAILY_QUOTA:{idFromName:s=>s,get:()=>({fetch:async()=>Response.json({ok:quota})})}};
 return {env,calls};
}
test('requires genuine search results and browsed text before generating an answer',async()=>{
 const {env,calls}=mockEnv();const r=await worker.fetch(makeRequest(body),env);assert.equal(r.status,200);const data=await r.json();
 assert.equal(calls.model,2);assert.equal(calls.search,2);assert.equal(calls.browse,1);
 assert.equal(data.research.pages,1);assert.equal(data.sources[0].url,'https://www.city.odawara.kanagawa.jp/test');
 assert.equal(data.plan.days[0].items[0].point.lat,35.2509);
 assert.equal(data.plan.days[0].items[1].time,'未確認');assert.equal(data.plan.days[0].items[1].point,undefined);
 assert.equal(data.plan.checks.length,6);
});
test('fails closed when search fails',async()=>{const {env,calls}=mockEnv({searchOK:false});const r=await worker.fetch(makeRequest(body),env);assert.equal(r.status,502);assert.equal(calls.model,1);assert.equal(calls.browse,0)});
test('fails closed when pages cannot be opened',async()=>{const {env,calls}=mockEnv({browseOK:false});const r=await worker.fetch(makeRequest(body),env);assert.equal(r.status,502);assert.equal(calls.model,1);assert.equal(calls.browse,1)});
test('quota, rate, origin and enabled gate prevent paid calls',async()=>{
 for(const [opts,from,expected] of [[{quota:false},origin,429],[{rate:false},origin,429],[{},'https://other.example',403],[{enabled:'false'},origin,503]]){
 const {env,calls}=mockEnv(opts);const r=await worker.fetch(makeRequest(body,'/chat','POST',from),env);assert.equal(r.status,expected);assert.equal(calls.model,0);assert.equal(calls.search,0)}
});
test('health and malformed input',async()=>{const {env}=mockEnv();assert.equal((await worker.fetch(makeRequest(null,'/health','GET'),env)).status,200);assert.equal((await worker.fetch(makeRequest({}),env)).status,400)});
test('daily limit is global and counts failed requests',async()=>{const map=new Map();const q=new DailyQuota({storage:{transaction:async fn=>fn({get:async k=>map.get(k),put:async(k,v)=>map.set(k,v)})}});for(let i=0;i<20;i++)assert.equal((await (await q.fetch()).json()).ok,true);assert.equal((await (await q.fetch()).json()).ok,false)});
