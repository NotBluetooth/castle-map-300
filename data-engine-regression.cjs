'use strict';
const assert=require('node:assert/strict'),E=require('./castle-data-engine.js');
(async()=>{
 const png='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l2QAAAAASUVORK5CYII=';
 const r=await E.decodePhoto(png);assert.equal(r.mime,'image/png');assert.equal(E.encodePhoto(r.bytes,r.mime),png);assert.equal(r.hash,await E.hash(r.bytes));assert.equal(r.bytes.length,Buffer.from(png.split(',')[1],'base64').length);
 await assert.rejects(E.decodePhoto('data:image/jpeg;base64,'+png.split(',')[1]),/画像署名/);
 const bytes=new TextEncoder().encode('[{"id":"a"}]'),p={bytes:bytes.length,sha256:await E.hash(bytes),ids:['a']};
 assert.deepEqual(await E.verifyPack(bytes,p),[{id:'a'}]);await assert.rejects(E.verifyPack(bytes,{...p,ids:['b']}),/ID/);await assert.rejects(E.verifyPack(bytes,{...p,sha256:'a'.repeat(64)}),/ハッシュ/);
 const failed=E.makeCPU({workerFactory(){throw Error('worker unavailable');}});assert.deepEqual(await failed.run('pack',{bytes,info:p}),[{id:'a'}]);assert.equal(failed.stats().fallback,1);
 const local=E.makeCPU(),abort=new AbortController();abort.abort();await assert.rejects(local.run('pack',{bytes,info:p},abort.signal),/中止/);
 assert.equal(E.parallelism(4,{deviceMemory:2},false),2);assert.equal(E.parallelism(4,{hardwareConcurrency:1},false),2);assert.equal(E.parallelism(4,{connection:{saveData:true}},false),1);assert.equal(E.parallelism(4,{hardwareConcurrency:8},false),4);
 // Bounded worker queue and interactive priority, with preserved caller bytes.
 let fake;const cpu=E.makeCPU({workerFactory:()=>fake={postMessage(x){fake.jobs.push(x);},jobs:[],terminate(){}},timeout:2000,queueLimit:3});const work=()=>({bytes,info:p});
 const first=cpu.run('pack',work()),bulk=cpu.run('pack',work()),urgent=cpu.run('pack',work(),null,10);assert.equal(fake.jobs.length,1);const done=()=>{const j=fake.jobs.shift();fake.onmessage({data:{id:j.id,ok:true,value:[{id:'a'}]}});return j.id;};assert.equal(done(),1);assert.equal(done(),3);assert.equal(done(),2);await Promise.all([first,bulk,urgent]);assert.equal(bytes.byteLength,p.bytes);assert.equal(cpu.stats().worker,3);
 console.log('PASS: lossless binary round trip, SHA-256, malformed image and pack rejection, bounded priority Worker queue, local fallback, adaptive concurrency');
})().catch(e=>{console.error(e);process.exitCode=1});
