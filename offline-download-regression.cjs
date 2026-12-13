'use strict';
const assert=require('node:assert/strict'),{runPlan,runShards,parseIndex,verify}=require('./offline-download.js');
const {createHash}=require('node:crypto');
(async()=>{
 const controller=new AbortController();let mapDone=false,bgmDone=false;const states=[];
 const result=await runPlan([{id:'photos',idle:30,max:100,run:()=>new Promise(()=>{})},{id:'map',run:async()=>{mapDone=true;return {ok:true,status:'verified'}}},{id:'bgm',run:async()=>{bgmDone=true;return {ok:true,status:'verified'}}}],{signal:controller.signal,onState:r=>states.push(r)});
 assert(mapDone&&bgmDone);assert(!result.ok);assert.equal(result.completed,2);assert.equal(result.rows[0].state,'failed');assert(!controller.signal.aborted);
 const bytes=new TextEncoder().encode('[]'),hash=createHash('sha256').update(bytes).digest('hex');assert.deepEqual(await verify(bytes,{bytes:2,sha256:hash}),[]);await assert.rejects(verify(bytes,{bytes:2,sha256:'a'.repeat(64)}),/ハッシュ/);
 const pack=i=>({path:'packs/'+String(i).repeat(64)+'.json',sha256:String(i).repeat(64),bytes:2,ids:['id'+i]});const packs=[pack(1),pack(2),pack(3)];assert.equal(parseIndex({schema:1,packs}).packs.length,3);assert.throws(()=>parseIndex({schema:1,packs:[{...pack(1),path:'../x'}]}));
 const saved=new Set();let loads=0,fail=true;
 const run=()=>runShards(packs,{kind:'history',signal:controller.signal,reuse:async p=>saved.has(p.path),load:async p=>{loads++;if(fail&&p===packs[1])throw Error('corrupt');return new Uint8Array(2)},verifyBytes:async b=>[],commit:async p=>saved.add(p.path),parallel:3});
 const first=await run();assert(!first.ok);assert.equal(first.verified,4);assert.equal(saved.size,2);fail=false;loads=0;const next=await run();assert(next.ok);assert.equal(next.reused,4);assert.equal(loads,1);assert.equal(saved.size,3);
 const {buildHistoryPacks}=require('./history-pack-builder.cjs'),digest=s=>({bytes:Buffer.byteLength(s),sha256:createHash('sha256').update(s).digest('hex')});const row={name:'城',area:'県',observation:{kind:'wiki_ccby_sa',referenceOnly:true,policy:'https://creativecommons.org/licenses/by-sa/4.0/',revision:1,url:'https://ja.wikipedia.org/w/index.php?oldid=1',articleUrl:'https://ja.wikipedia.org/wiki/%E5%9F%8E',historyEvidence:['本文'],credit:'CC BY-SA 4.0'}};
 const built=buildHistoryPacks({complete:true,checkedAt:'2026-12-09T15:10:32Z',scope:2,matches:{'castle:1':row,'facility:2':{...row,observation:{...row.observation,policy:'unknown'}}}},digest);assert.equal(built.index.covered,1);assert.equal(built.index.packs.length,1);
 console.log('PASS: independent plan, stalled provider isolation, immutable shard verification contract, partial resume, licensed history publisher');
})().catch(e=>{console.error(e);process.exitCode=1});
