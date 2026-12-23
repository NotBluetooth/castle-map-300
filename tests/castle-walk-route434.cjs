const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto'),W=require('../castle-walk-route.js');
const way=(id,nodes,coords,tags={highway:'footway'})=>({type:'way',id,nodes,geometry:coords.map(([lon,lat])=>({lon,lat})),tags});
const p=[[139,35],[139.001,35],[139.002,35]],raw={elements:[way(1,[10,11],p.slice(0,2)),way(2,[11,12],p.slice(1)),way(3,[50,51],[[139.001,34.999],[139.001,35.001]]),way(4,[12,13],[[139.002,35],[139.003,35]],{highway:'motorway'})]};
test('saved graph uses shared OSM node identity, never coincident crossing',()=>{
 const walk=W.record(raw);assert.ok(W.valid(walk));const g=W.graph([{walk,savedAt:1}]);assert.ok(W.route(p[0],p[2],g).distance>180);assert.throws(()=>W.route(p[0],[139.001,35.001],g));assert.ok(!g.coords.has('13'));
 assert.throws(()=>W.route(p[0],p[2],W.graph([{paths:{},savedAt:1}])));
});
test('one-way walking restriction and barriers',()=>{
 const walk=W.record({elements:[way(1,[10,11],p.slice(0,2),{highway:'footway','oneway:foot':'yes'})]});const g=W.graph([{walk}]);assert.ok(W.route(p[0],p[1],g).distance>0);assert.throws(()=>W.route(p[1],p[0],g));
 const r=W.record({elements:[...raw.elements,{type:'node',id:11,tags:{barrier:'wall'}}]});assert.throws(()=>W.route(p[0],p[2],W.graph([{walk:r}])));
});
test('real existing compiler preserves old render paths with new walk graph, old data remains valid',()=>{
 const ctx={window:{CASTLE_WALK_ROUTE:W},location:{href:'https://example.org/castle/'},URL};vm.runInNewContext(fs.readFileSync('offline-detail.js','utf8'),ctx);const a=ctx.window.CASTLE_OFFLINE_DETAIL;
 const c=a.compile(raw);assert.ok(c.paths.path.includes('M'));assert.ok(W.valid(c.walk));assert.match(a.query([35,139,36,140]),/node\[barrier\]/);
 const base={id:'x',region:'jp',b:[35,139,36,140],name:'城',paths:c.paths};assert.ok(a.validatePack(base));assert.ok(!W.valid(base.walk));assert.ok(a.validatePack({...base,walk:c.walk}));
});
test('changed castle release assets, service worker manifest and versions match',()=>{
 const manifest=fs.readFileSync('version.json'),v=JSON.parse(manifest),sw=fs.readFileSync('sw.js','utf8'),sha=b=>crypto.createHash('sha256').update(b).digest('hex');assert.ok(sw.includes("const MANIFEST_SHA='"+sha(manifest)+"'"));assert.deepEqual(JSON.parse(sw.match(/const FILES=(\[[^\n]*\]);/)[1]),v.files);assert.deepEqual(JSON.parse(fs.readFileSync('app.js','utf8').match(/^const OFFLINE_ASSETS=(.*);$/m)[1]),v.files);
 assert.deepEqual(JSON.parse(sw.match(/const ASSET_NAMES=(\[[^\n]*\]);/)[1]).sort(),Object.keys(v.assets).sort());
 for(const f of ['index.html','app.js','offline-detail.js','map-route396.js','castle-walk-route.js']){const b=fs.readFileSync(f);assert.equal(v.assets[f].bytes,b.length);assert.equal(v.assets[f].sha256,sha(b));}assert.ok(fs.readFileSync('index.html','utf8').includes('castle-version" content="'+v.version+'"'));
});
