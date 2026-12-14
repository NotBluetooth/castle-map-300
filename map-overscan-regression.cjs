'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const app=fs.readFileSync(__dirname+'/app.js','utf8'),shared=fs.readFileSync(__dirname+'/shared-map.js','utf8');
const {mapOverscan,previewCovers}=new Function(app.slice(app.indexOf('function mapOverscan('),app.indexOf('let mapPadding='))+';return {mapOverscan,previewCovers}')(),p=mapOverscan(390,844);assert.deepEqual(p,{x:78,y:169});assert(previewCovers(390,844,p,1,60,-120));assert(!previewCovers(390,844,p,1,79,0));assert(previewCovers(390,844,p,.85,29.25,63.3));assert(!previewCovers(390,844,p,.6,78,168.8));
const plan=new Function('WORLD','clamp',shared.slice(shared.indexOf('function bufferedTilePlan('),shared.indexOf('function draw(ctx,view)'))+';return bufferedTilePlan')(40075000,(v,a,b)=>Math.min(b,Math.max(a,v)));
for(const [w,h,res] of [[390,844,8],[1440,900,30],[240,480,100],[2560,1440,2500]]){const p=mapOverscan(w,h),v={res,a:[-w*res/2,-h*res/2],b:[w*res/2,h*res/2]},expanded={res,visibleA:v.a,visibleB:v.b,a:[v.a[0]-p.x*res,v.a[1]-p.y*res],b:[v.b[0]+p.x*res,v.b[1]+p.y*res]},bounds={min:0,max:16},lo=[-20037500,-20037500],hi=[20037500,20037500],a=plan(v,bounds,lo,hi),b=plan(expanded,bounds,lo,hi);assert(a&&b);assert.equal(a.z,b.z);assert(b.tiles.length>=a.tiles.length&&b.tiles.length<=80);assert(a.tiles.every(t=>b.tiles.some(u=>t.x===u.x&&t.y===u.y)));}
console.log('PASS: bounded overscan, pan/zoom coverage, visible tile resolution and priority');

// The off-screen buffer and clipping geometry remain, but no coverage frame is painted.
const detailSource=fs.readFileSync(__dirname+'/offline-detail.js','utf8');
const renderSource=detailSource.slice(detailSource.indexOf('function render(v)'),detailSource.indexOf('function preview(root,c)'));
const make=(tag,attrs={})=>({tag,attrs,children:[],append(...nodes){this.children.push(...nodes)},replaceChildren(){this.children=[]},setAttribute(k,v){this.attrs[k]=v},classList:{contains:()=>false,toggle(){}}});
const layer=make('g'),credit={},mode={},atlas=make('svg'),$=id=>id==='atlas'?atlas:id==='offline-detail-map-state'?mode:null;
const render=new Function('layer','credit','packs','svg','box','ORDER','$','updateControls','let view,signature="",revision=1;'+renderSource+';return render;')(layer,credit,[{id:'outside-edge',region:'jp',paths:{main:'M .21 0 L .22 .01'}}],make,()=>[.21,-.01,.23,.01],['main'],$,()=>{});
const v={center:[0,0],width:400,height:300,scale:1000,region:'jp',padding:{x:80,y:60}};
render(v);assert.equal(layer.children.length,1,'off-screen detail still prepared');assert.deepEqual(layer.children[0].children.map(n=>n.tag),['clipPath','g']);assert.equal(layer.children[0].children[0].children[0].tag,'rect','invisible clip remains');assert.equal(layer.children[0].children[1].children[0].tag,'path','saved road remains visible');
render({...v,scale:500});assert.equal(layer.children.length,0,'no outline at overview zoom');assert(!mode.textContent.includes('枠'));
assert(fs.readFileSync(__dirname+'/style.css','utf8').includes('.offline-v-coverage{display:none}'));
const national=new Function(app.slice(app.indexOf('function nationalPrefFill('),app.indexOf('function drawPrefFill('))+';return nationalPrefFill')();
for(const fit of [8,12,26,64]){assert(national('jp',fit,fit,true));assert(national('jp',fit*.5,fit,true));assert(!national('jp',fit*1.25,fit,true));assert(!national('jp',fit*10,fit,true));assert(!national('jp',fit,fit,false));assert(!national('eu',fit,fit,true));}
console.log('PASS: hidden coverage frames, retained clipping/overscan and nationwide-only prefecture fill');
