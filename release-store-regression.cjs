'use strict';
const assert=require('node:assert/strict'),R=require('./castle-release-store.js');
(async()=>{
 const base='https://test.example/',map=new Map(),storage={async open(n){if(!map.has(n))map.set(n,new Map());const m=map.get(n);return {match:async k=>m.get(k)?.clone(),put:async(k,r)=>{m.set(k,r.clone())},keys:async()=>[...m.keys()]};}};
 const S=R.makeStore(base,storage),a=await storage.open('a'),b=await storage.open('b'),bytes=new TextEncoder().encode('same verified content'),meta={bytes:bytes.length,sha256:await R.hash(bytes)};
 await S.write(a,base+'file.js',new Response(bytes,{headers:{'Content-Type':'text/javascript'}}),meta);await S.write(b,base+'file.js',new Response(bytes,{headers:{'Content-Type':'text/javascript'}}),meta);
 assert.equal(map.get(S.name).size,1);assert.equal(await(await a.match(base+'file.js')).text(),'');assert.equal(await(await S.read(b,base+'file.js',meta)).text(),'same verified content');assert.equal((await S.read(a,base+'file.js',meta)).headers.get('Content-Type'),'text/javascript; charset=utf-8');
 await(await storage.open(S.name)).put(S.contentKey(meta.sha256),new Response('corrupt'));assert.equal(await S.read(a,base+'file.js',meta),null);await S.write(b,base+'file.js',new Response(bytes),meta);assert(await S.read(a,base+'file.js',meta));
 await S.write(b,base+'legacy.js',new Response(bytes),meta,false);assert.equal(await(await S.read(b,base+'legacy.js',meta)).text(),'same verified content');
 let x=1;const before=new Uint8Array(900000);for(let i=0;i<before.length;i++){x^=x<<13;x^=x>>>17;x^=x<<5;before[i]=x&255;}
 const after=new Uint8Array(before.length+100);after.set(before.subarray(0,180000));after.fill(42,180000,180100);after.set(before.subarray(180000),180100);
 const info={bytes:after.length,sha256:await R.hash(after),chunks:await R.chunks(after)};assert(R.validChunks(info));assert(!R.validChunks({...info,chunks:info.chunks.slice(1)}));
 let requests=0;const result=await R.delta(new Response(before),info,async(s,e,total)=>{requests++;return new Response(after.slice(s,e+1),{status:206,headers:{'Content-Range':'bytes '+s+'-'+e+'/'+total,'Content-Type':'text/javascript'}})});
 assert(result&&result.reused>after.length/2&&result.network<after.length/2&&requests>0);assert.deepEqual(new Uint8Array(await result.response.arrayBuffer()),after);
 const full=await R.delta(new Response(before),info,async()=>new Response(after));assert(full&&!full.rangeSupported&&full.network===after.length);
 assert.equal(await R.delta(new Response(before),info,async(s,e,t)=>new Response(new Uint8Array(e-s+1),{status:206,headers:{'Content-Range':'bytes '+s+'-'+e+'/'+t}})),null);
 console.log('PASS: shared release content, corrupt object repair, legacy compatibility, content-defined delta reuse '+result.reused+'/'+after.length+' bytes, Range fallback and tampering rejection');
})().catch(e=>{console.error(e);process.exitCode=1});
