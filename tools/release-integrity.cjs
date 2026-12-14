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
const optional=JSON.parse(sw.match(/^const OPTIONAL_FILES=(.*);$/m)[1]);assert.deepEqual(optional,Object.keys(manifest.optionalAssets||{}).map(n=>'./'+n));assert(optional.every(n=>!files.includes(n)));for(const [name,a] of Object.entries(manifest.optionalAssets||{})){assert.match(name,/^shore-z[89]-\d{1,3}-\d{1,3}\.js$/);const b=fs.readFileSync(name);assert.equal(b.length,a.bytes,name+' optional bytes');assert.equal(sha(b),a.sha256,name+' optional SHA-256');assert(R.validChunks(a));}
console.log('PASS: '+optional.length+' optional regional assets verified separately');
console.log('PASS: Ver.'+version+' manifest, worker hash, '+names.length+' asset checksums and '+files.length+' offline paths');
