import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const read=p=>readFile(new URL('../'+p,import.meta.url),'utf8');
const [html,app,js,sw,raw,css]=await Promise.all(['index.html','app.js','ai-trip.js','sw.js','version.json','ai-trip.css'].map(read));
const j=JSON.parse(raw),hash=s=>createHash('sha256').update(s).digest('hex');
assert.equal(sw.match(/MANIFEST_SHA='([^']+)'/)[1],hash(raw));
assert.deepEqual(JSON.parse(sw.match(/const FILES=(\[.*?\]);/)[1]),j.files);
assert.deepEqual(JSON.parse(sw.match(/const ASSET_NAMES=(\[.*?\]);/)[1]).sort(),Object.keys(j.assets).sort());
for(const [path,s] of Object.entries({'index.html':html,'app.js':app,'ai-trip.js':js,'ai-trip.css':css})){assert.equal(j.assets[path].bytes,Buffer.byteLength(s));assert.equal(j.assets[path].sha256,hash(s));}
assert.equal(html.match(/name="castle-version" content="([^"]+)"/)[1],j.version);
assert.equal(app.match(/const VERSION='([^']+)'/)[1],j.version);
assert.equal(sw.match(/const VERSION='([^']+)'/)[1],j.version);
const nav=html.match(/<nav id="primary-nav"[\s\S]*?<\/nav>/)[0];
assert.deepEqual([...nav.matchAll(/<button\b[^>]*\bid="primary-([^"]+)"/g)].map(x=>x[1]),['map','search','ai','record','more']);
assert.ok(app.includes("ai:['ai-trip-dialog','ai-trip-launch']"));
for(const id of new Set([...js.matchAll(/\$\('([^']+)'\)/g)].map(m=>m[1])))assert.equal([...html.matchAll(new RegExp('id="'+id+'"','g'))].length,1,id);
console.log('AI integration and release hashes verified');

if(j.assets['ai-anonymous.js']){const s=await read('ai-anonymous.js');assert.equal(j.assets['ai-anonymous.js'].bytes,Buffer.byteLength(s));assert.equal(j.assets['ai-anonymous.js'].sha256,hash(s));assert.ok(html.includes('src="ai-anonymous.js"'));}
