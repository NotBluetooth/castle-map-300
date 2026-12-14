'use strict';
const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const raw=fs.readFileSync('version.json'),manifest=JSON.parse(raw),sw=fs.readFileSync('sw.js','utf8'),app=fs.readFileSync('app.js','utf8'),index=fs.readFileSync('index.html','utf8');
const version=manifest.version;
assert.match(version,/^\d+\.\d+\.\d+$/);
assert.equal(sw.match(/^const VERSION='([^']+)';$/m)?.[1],version,'service worker version');
assert.equal(app.match(/^const VERSION='([^']+)';$/m)?.[1],version,'app version');
assert.ok(index.includes('<meta name="castle-version" content="'+version+'">'),'index version');
assert.equal(sw.match(/^const MANIFEST_SHA='([a-f0-9]{64})';$/m)?.[1],sha(raw),'Service worker has stale version.json SHA-256; update it AFTER writing manifest');
const files=JSON.parse(sw.match(/^const FILES=(.*);$/m)[1]),names=JSON.parse(sw.match(/^const ASSET_NAMES=(.*);$/m)[1]);
assert.deepEqual(files,manifest.files,'service worker release file list');
assert.deepEqual(JSON.parse(app.match(/^const OFFLINE_ASSETS=(.*);$/m)[1]),files,'app offline file list');
assert.equal(new Set(files).size,files.length,'duplicate release paths');
// Legacy installed updaters accept only flat ASCII release paths.
assert.ok(files.every(f=>f==='./'||/^\.\/[A-Za-z0-9][A-Za-z0-9_.-]{0,80}$/.test(f)),'legacy updater path compatibility');
assert.deepEqual([...names].sort(),Object.keys(manifest.assets).sort(),'manifest asset names');
assert.deepEqual(files.filter(f=>f!=='./'&&f!=='./version.json').map(f=>f.slice(2)).sort(),[...names].sort(),'all files are integrity checked');
const R=require('../castle-release-store.js');for(const name of names){const file=fs.readFileSync(name),a=manifest.assets[name];assert.equal(file.length,a.bytes,name+' bytes');assert.equal(sha(file),a.sha256,name+' SHA-256');assert(R.validChunks(a),name+' chunk metadata');if(a.chunks)assert.deepEqual(a.chunks,R.spans(file).map(([s,e])=>({bytes:e-s,sha256:sha(file.subarray(s,e))})),name+' chunk content');}
console.log('PASS: Ver.'+version+' manifest, worker hash, '+names.length+' asset checksums and '+files.length+' offline paths');
