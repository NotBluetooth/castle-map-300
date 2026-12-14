'use strict';
// Verify the real bundled shoreline data at each zoom, not a synthetic map.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=fs.existsSync(path.join(__dirname,'map-cartography.js'))?__dirname:path.resolve(__dirname,'..');
global.window=global;
global.Path2D=class {moveTo(){} lineTo(){} closePath(){}};
for(const z of [6,8,9])require(path.join(root,'map-shoreline-z'+z+'.js'));
require(path.join(root,'map-ferry-overview.js'));
require(path.join(root,'map-cartography.js'));
const H=MAP_CARTOGRAPHY;
const wind=(rings,x,y)=>rings.reduce((n,r)=>{for(let i=0,j=r.length-1;i<r.length;j=i++){
 const [ax,ay]=r[j],[bx,by]=r[i],d=(bx-ax)*(y-ay)-(x-ax)*(by-ay);
 if(ay<=y&&by>y&&d>0)n++;if(ay>y&&by<=y&&d<0)n--;
}return n},0);
const samples=[
 ['Tokyo',139.7671,35.6812,'land'],['Tokyo Bay',139.85,35.50,'water'],
 ['Lake Biwa',136.10,35.25,'water'],['Takashima',136.04,35.36,'land'],
 ['Kasumigaura',140.37,36.02,'water'],['Osaka',135.4983,34.7025,'land'],
 ['Osaka Bay',135.22,34.51,'water'],['Takamatsu',134.043,34.342,'land'],
 ['Seto Inland Sea',134.17,34.43,'water'],['Sapporo',141.35,43.06,'land'],
 ['Naha',127.681,26.212,'land'],['Sado',138.36,38.00,'land'],
 ['Tsushima',129.32,34.38,'land'],['Lake Shinji',132.96,35.44,'water'],
 ['Nakaumi',133.22,35.46,'water'],['Lake Hamana',137.59,34.75,'water'],
 ['Lake Suwa',138.085,36.047,'water'],['Lake Inawashiro',140.09,37.47,'water'],
 ['Lake Towada',140.88,40.45,'water'],['Kagoshima Bay',130.70,31.46,'water'],
 ['Shodoshima',134.29,34.50,'land'],['Ishigaki',124.19,24.42,'land']
];
let tiles=0,checks=0;
for(const z of [6,8,9]){
 const table=MAP_SHORELINE_TILES[z];
 for(const [key,s] of Object.entries(table)){assert.match(key,/^\d+\/\d+$/);const [x,y]=key.split('/').map(Number);assert(x>=0&&x<2**z&&y>=0&&y<2**z);assert.equal(H.decode(s).length,3);tiles++;}
 for(const [name,lon,lat,expected] of samples){
  const [mx,my]=H.merc([lon,lat]),res=H.W/(256*2**z),v={a:[mx-1,my-1],b:[mx+1,my+1],res,w:2/res,h:2/res,screen:p=>[(p[0]-mx+1)/res,(my+1-p[1])/res]};
  const t=H.select(v)[0];assert(t,name+' missing at z'+z);assert.equal(t.k,z,name+' unexpectedly fell back');
  const size=H.W/2**t.k,x=(mx+H.W/2-t.xx*size)/size*4096,y=(H.W/2-my-t.yy*size)/size*4096;
  const g=t.t.g.map(r=>wind(r,x,y)!==0);
  assert.equal(g[1]||g[2]?'water':g[0]?'land':'unclassified',expected,name+' z'+z);checks++;
 }
}
assert(tiles>=742);
assert(H.isOverview({w:390,h:844,res:2400}));
assert(!H.isOverview({w:390,h:844,res:50}));
assert(!H.cityAllowed('高島市',500));assert(H.cityAllowed('高島市',100));assert(H.cityAllowed('札幌',500));
assert.equal(H.cleanName({'name:ja':'東京','name':'Tokyo'}),'東京');
assert.equal(H.cleanName({name:'x\uFFFD'}),'');
const ferry=H.ferryRecords();assert.equal(ferry.length,MAP_FERRY_OVERVIEW.length);assert(ferry.length>=300);
for(const r of ferry){assert(r.paths.length>0);assert(r.paths.every(p=>p.length>1&&p.every(q=>q.every(Number.isFinite))));assert(Number.isFinite(r.length)&&r.length>0);}
let moves=0,lines=0,strokes=0;
const ctx={save(){},restore(){},beginPath(){},moveTo(){moves++},lineTo(){lines++},stroke(){strokes++}};
const a=H.merc([120,19]),b=H.merc([156,49]);
H.drawFerries(ctx,{a,b,res:100,w:(b[0]-a[0])/100,h:(b[1]-a[1])/100,screen:p=>p});
assert(moves>0&&lines>=moves&&strokes>0,'ferry rendering');
console.log(JSON.stringify({shorelineTiles:tiles,landWaterChecks:checks,ferryRecords:ferry.length,ferrySubpaths:moves,labels:true}));

// Japan-only boundary policy, separate from the GSI prefectural layer.
for(const layer of ['boundary','boundaries','boundary_labels','boundaries_labels']){
 assert.equal(H.allowAdministrativeLayer(layer,'jp'),false,layer);
 assert.equal(H.allowAdministrativeLayer(layer,'eu'),true,layer);
}
for(const layer of ['land','ocean','water_polygons','streets','ferries','place_labels','pois']){
 assert.equal(H.allowAdministrativeLayer(layer,'jp'),true,layer);
}
// Representative points strictly inside each island's sourced outline.
// When the detailed tile is missing, the bundled GSHHG coastline is the fallback.
if(fs.existsSync(path.join(root,'map-base392.js')))require(path.join(root,'map-base392.js'));
else require(path.join(root,'coast.js'));
const base=global.MAPBASE392?.land||global.COAST.jp;
const northern=[['Etorofu',147.9122576,45.103874],['Kunashiri',146.153592,44.3801232],['Shikotan',146.718098,43.7853988],['Habomai',145.9119428,43.4325008],['Habomai east',146.143144,43.5100672]];
let northernChecks=0;
for(const [name,lon,lat] of northern){
 assert(base.some(poly=>wind(poly,lon,lat)!==0),name+' bundled land');
 for(const z of [6,8,9]){
  const [mx,my]=H.merc([lon,lat]),res=H.W/(256*2**z),v={a:[mx-1,my-1],b:[mx+1,my+1],res,w:2/res,h:2/res,screen:p=>p};
  const t=H.select(v)[0];
  if(t){
   const size=H.W/2**t.k,x=(mx+H.W/2-t.xx*size)/size*4096,y=(H.W/2-my-t.yy*size)/size*4096;
   const g=t.t.g.map(r=>wind(r,x,y)!==0);
   assert(g[0]&&!g[1]&&!g[2],name+' land at z'+z);
  }
  northernChecks++;
 }
}
const renderer=fs.readFileSync(path.join(root,global.MAPBASE392?'map-detail393.js':'shared-map.js'),'utf8');
assert(renderer.includes("allowAdministrativeLayer(layer,view.region||'jp')"),'detail drawing policy wired');
if(global.MAPBASE392){
 const main=fs.readFileSync(path.join(root,'map39.js'),'utf8');
 assert(main.includes("allowAdministrativeLayer(f.kind,'jp')"),'imported map policy wired');
 assert(main.includes('for(const f of borders392)'),'official prefectural layer retained');
}else{
 const main=fs.readFileSync(path.join(root,'app.js'),'utf8');
 assert(main.includes("borderPath('pref')"),'official prefectural layer retained');
}
console.log(JSON.stringify({japanBoundaryPolicy:true,northernLandChecks:northernChecks,prefecturalLayerRetained:true}));


 // Ferry mask operation order, detailed tile override and duplicate geometry.
 {
  const mxmy=H.merc([136.10,35.25]),res=H.W/(256*512),v={a:[mxmy[0]-5000,mxmy[1]-5000],b:[mxmy[0]+5000,mxmy[1]+5000],res,w:10000/res,h:10000/res,screen:p=>[(p[0]-mxmy[0]+5000)/res,(mxmy[1]+5000-p[1])/res]};
  const events=[],stack=[],mask={globalCompositeOperation:'source-over',save(){stack.push(this.globalCompositeOperation)},restore(){this.globalCompositeOperation=stack.pop()},fillRect(){events.push(['rect',this.globalCompositeOperation])},beginPath(){},rect(){},clip(){events.push(['clip'])},translate(){},scale(){},fill(p,rule){events.push(['fill',this.globalCompositeOperation,rule])}};
  H.drawFerryWaterMask(mask,v,undefined,()=>events.push(['detail']));
  assert(events.some(e=>e[0]==='fill'&&e[1]==='destination-out'&&e[2]==='nonzero'),'land erased');
  assert(events.some(e=>e[0]==='fill'&&e[1]==='source-over'&&e[2]==='nonzero'),'lake water restored');
  assert.equal(events.at(-1)[0],'detail','detailed water overrides overview');
  assert.equal(stack.length,0,'balanced canvas state');
  let paths=0,strokes=0;
  const ctx={save(){},restore(){},beginPath(){},moveTo(){paths++},lineTo(){},stroke(){strokes++}};
  const points=[[1,2],[3,4],[5,6]];
  H.strokeFerries(ctx,{...v,screen:p=>p},[{service:'ferry',paths:[points]},{service:'longferry',paths:[points.slice().reverse()]},{service:'passenger',paths:[points]}]);
  assert.equal(paths,1,'same geometry drawn once');assert.equal(strokes,1,'prefer long-distance geometry');
  assert(renderer.includes('paintFerryWater'),'detail water mask wired');
  console.log('PASS: ferry land/water mask and reverse-path deduplication');
 }


 // Lake Biwa: exact source port connections and operational status at each zoom.
 {
  const lake=H.ferryRecords().filter(r=>r.meta?.lake==='biwa');
  assert.equal(lake.length,5);
  assert.equal(lake.filter(r=>r.meta.status==='active').length,3);
  assert.equal(lake.filter(r=>r.meta.status==='suspended').length,2);
  const n=lake.find(r=>r.meta.id==='biwa-nagahama'),i=lake.find(r=>r.meta.id==='biwa-imazu');
  assert.deepEqual(n.paths[0].at(-1),i.paths[0][0],'Chikubushima transfer uses the same source port');
  for(const r of lake)for(const [j,port] of r.meta.ports.entries()){
   const p=j?r.paths[0].at(-1):r.paths[0][0],q=H.merc([port[2],port[1]]);
   assert(Math.hypot(p[0]-q[0],p[1]-q[1])<150,'source terminal: '+r.meta.id+' '+port[0])
  }
  const center=H.merc([136.10,35.27]),view=res=>({res,w:390,h:844,a:[center[0]-195*res,center[1]-422*res],b:[center[0]+195*res,center[1]+422*res],screen:p=>p});
  assert.equal(H.visibleFerries(view(500)).filter(r=>r.meta?.lake==='biwa').length,3,'active lake services at regional scale');
  assert.equal(H.visibleFerries(view(100)).filter(r=>r.meta?.lake==='biwa').length,5,'local zoom includes distinct suspended services');
  assert.equal(H.visibleFerries(view(3000)).filter(r=>r.meta?.lake==='biwa').length,0,'no national-scale clutter');
  const dash=[],ctx={save(){},restore(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},setLineDash(d){dash.push(d)}};
  H.strokeFerries(ctx,view(100),lake);
  assert(dash.some(d=>d.length===2),'suspended services are dashed');
  assert(dash.some(d=>d.length===0),'active services remain solid');
  console.log('PASS: Lake Biwa 3 active legs, 2 suspended routes, exact port connections and zoom visibility');
 }

 // Regional scripts must preserve every original encoded geometry byte.
 {const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),context={window:{}};vm.createContext(context);vm.runInContext(fs.readFileSync('map-shoreline-regions.js','utf8'),context);
 const manifest=JSON.parse(fs.readFileSync('version.json','utf8')),index=context.window.MAP_SHORELINE_REGIONS;
 for(const z of [8,9]){for(const n of Object.values(index[z])){assert(manifest.optionalAssets[n]);vm.runInContext(fs.readFileSync(n,'utf8'),context);}assert.deepEqual(JSON.parse(JSON.stringify(context.window.MAP_SHORELINE_TILES[z])),MAP_SHORELINE_TILES[z]);}
 assert.equal(Object.keys(context.window.MAP_SHORELINE_REGION_LOADED).length,48);console.log('PASS: 718 detailed shoreline tiles preserved exactly in 48 independent regional files');}
