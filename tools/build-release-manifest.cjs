'use strict';
// Rebuild all hashes, optional regional data, and version declarations.
const fs=require('node:fs'),crypto=require('node:crypto'),R=require('../castle-release-store.js'),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const j=JSON.parse(fs.readFileSync('version.json')),v=process.argv[2]||j.version;if(!/^\d+\.\d+\.\d+$/.test(v))throw Error('Invalid version');
const index=JSON.parse(fs.readFileSync('map-shoreline-regions.js','utf8').match(/window\.MAP_SHORELINE_REGIONS=(.*);/)[1]),optional=Object.values(index).flatMap(x=>Object.values(x)),names=j.files.filter(n=>n!=='./'&&n!=='./version.json').map(n=>n.slice(2));j.version=v;
function replace(p,fn){const s=fs.readFileSync(p,'utf8');fs.writeFileSync(p,fn(s));}
replace('app.js',s=>s.replace(/^const VERSION='[^']+';/m,"const VERSION='"+v+"';").replace(/^const OFFLINE_ASSETS=.*;$/m,'const OFFLINE_ASSETS='+JSON.stringify(j.files)+';'));
replace('index.html',s=>s.replace(/(<meta name="castle-version" content=")[^"]+(")/,'$1'+v+'$2').replace(/>Ver\.\d+\.\d+\.\d+</g,'>Ver.'+v+'<'));
function info(n,withChunks=true){const b=fs.readFileSync(n),a={bytes:b.length,sha256:sha(b)};if(withChunks&&b.length>=250000)a.chunks=R.spans(b).map(([s,e])=>({bytes:e-s,sha256:sha(b.subarray(s,e))}));return a;}
j.assets=Object.fromEntries(names.map(n=>[n,info(n)]));j.optionalAssets=Object.fromEntries(optional.map(n=>[n,info(n,false)]));
const raw=JSON.stringify(j,null,2)+'\n';fs.writeFileSync('version.json',raw);
replace('sw.js',s=>s.replace(/^const VERSION='[^']+';/m,"const VERSION='"+v+"';").replace(/^const FILES=.*;$/m,'const FILES='+JSON.stringify(j.files)+';').replace(/^const ASSET_NAMES=.*;$/m,'const ASSET_NAMES='+JSON.stringify(names)+';').replace(/^const OPTIONAL_FILES=.*;$/m,'const OPTIONAL_FILES='+JSON.stringify(optional.map(n=>'./'+n))+';').replace(/^const MANIFEST_SHA='[a-f0-9]{64}';/m,"const MANIFEST_SHA='"+sha(raw)+"';"));
console.log('Manifest regenerated for '+v+'; run release-integrity.cjs to verify.');
