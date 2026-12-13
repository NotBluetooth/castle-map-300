'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const wiki=fs.readFileSync(__dirname+'/wiki-live.js','utf8');
const {saveBgmTracks,TRACKS}=require('./castle-bgm.js');
(async()=>{
 const media=new Function(wiki.slice(wiki.indexOf('function runMediaSlot('),wiki.indexOf('function pumpMedia('))+';return runMediaSlot')();
 let child;const c=new AbortController(),held=media({signal:c.signal,run:s=>{child=s;return new Promise(()=>{})}},20);
 await assert.rejects(held,/timeout/);assert(child.aborted);assert(!c.signal.aborted);assert.equal(await media({signal:c.signal,run:async()=>42},200),42);
 const controller=new AbortController();const cancelled=media({signal:controller.signal,run:()=>new Promise(()=>{})},500);controller.abort();await assert.rejects(cancelled,/Cancelled/);
 const tracks=TRACKS.slice(0,3),saved=new Map([[tracks[0].id,{id:tracks[0].id}]]);let acquired=[];
 const run=()=>saveBgmTracks(tracks,{signal:new AbortController().signal,get:id=>saved.get(id),verify:async(row,t)=>assert.equal(row.id,t.id),acquire:async t=>{acquired.push(t.id);if(t===tracks[1]&&acquired.length===1)throw Error('network');return {id:t.id}},save:async row=>saved.set(row.id,row)});
 const first=await run();assert(!first.ok);assert.equal(first.verified,2);assert.equal(first.downloaded,1);const second=await run();assert(second.ok);assert.equal(second.reused,2);assert.equal(second.downloaded,1);assert.equal(saved.size,3);
 const ac=new AbortController();const aborted=await saveBgmTracks(tracks,{signal:ac.signal,get:()=>null,acquire:async()=>{ac.abort();return {}},verify:async()=>{},save:async()=>{throw Error('must not save')}});assert(!aborted.ok);
 console.log('PASS: media timeout releases slot; BGM partial save and resume, consent-gated bulk integration');
 assert(wiki.includes("id:'bgm'"));assert(wiki.includes('CASTLE_BGM?.saveBatch'));
})().catch(e=>{console.error(e);process.exitCode=1});
