'use strict';
// Regenerate the manifest and worker hash after editing release assets.
// Usage: node tools/build-release-manifest.cjs [version]
const fs=require('node:fs'),crypto=require('node:crypto'),R=require('../castle-release-store.js'),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const j=JSON.parse(fs.readFileSync('version.json')),v=process.argv[2]||j.version;if(!/^\d+\.\d+\.\d+$/.test(v))throw Error('Invalid version');
j.version=v;for(const n of Object.keys(j.assets)){const b=fs.readFileSync(n),a={bytes:b.length,sha256:sha(b)};if(b.length>=250000)a.chunks=R.spans(b).map(([s,e])=>({bytes:e-s,sha256:sha(b.subarray(s,e))}));j.assets[n]=a;}
const raw=JSON.stringify(j,null,2)+'\n';fs.writeFileSync('version.json',raw);const sw=fs.readFileSync('sw.js','utf8').replace(/^const VERSION='[^']+';/m,"const VERSION='"+v+"';").replace(/^const MANIFEST_SHA='[a-f0-9]{64}';/m,"const MANIFEST_SHA='"+sha(raw)+"';");fs.writeFileSync('sw.js',sw);
