'use strict';
/* Terrain: GSI PNG elevation tiles (DEM5A/B/C, DEM10B, DEMGM).
 * https://maps.gsi.go.jp/development/demtile.html
 * https://maps.gsi.go.jp/development/ichiran.html
 * Personal, explicit downloads only; no inferred heights or automatic bulk downloads.
 * Source elevations are sampled, not surveyed by this app. Derived color/shading/contours
 * are for interpreting terrain, not navigation, construction or hazard decisions. */
(()=>{
const NS='http://www.w3.org/2000/svg',N=256,NA=-2147483648,MAX=128,PER_SAVE=16,ROOT='https://cyberjapandata.gsi.go.jp/xyz/';
const SRC={dem1a_png:'DEM1A',dem5a_png:'DEM5A',dem5b_png:'DEM5B',dem5c_png:'DEM5C',dem_png:'DEM10B',demgm_png:'DEMGM'};
const SOURCE_KEYS=Object.keys(SRC),SOURCE_RES=[1,5,5,5,10,500];
const SLOPE_COLORS=['#d8edc5','#a9d195','#f6df8d','#e6aa73','#bb726b','#805c88'];
const SLOPE_LIMITS=[5,15,25,35,45,Infinity];
const SLOPE_RGB=SLOPE_COLORS.map(c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)));
const modelCode=(t,i)=>t.codes?t.codes[i]:SOURCE_KEYS.indexOf(t.source)+1;
const modelName=(t,i)=>SRC[SOURCE_KEYS[modelCode(t,i)-1]]||'不明';
const modelMesh=(t,i)=>SOURCE_RES[modelCode(t,i)-1]||null;
function slopeColor(deg){return SLOPE_RGB[SLOPE_LIMITS.findIndex(n=>deg<n)];}
const PALETTE=[[50, '#cbe4ae'],[200,'#a4cb83'],[500,'#d5d59a'],[1000,'#e2bc83'],[2000,'#b38c68'],[Infinity,'#e9dfd1']];
const rgb=PALETTE.map(([h,c])=>[h,[1,3,5].map(i=>parseInt(c.slice(i,i+2),16))]);
const $=id=>document.getElementById(id);
const el=(tag,t,attrs={})=>{const n=document.createElement(tag);if(t!=null)n.textContent=t;for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));return n};
const svg=(tag,attrs={})=>{const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));return n};
const merc=lat=>180/Math.PI*Math.log(Math.tan(Math.PI/4+Math.max(-85.05112878,Math.min(85.05112878,lat))*Math.PI/360));
const lat=y=>180/Math.PI*(2*Math.atan(Math.exp(y*Math.PI/180))-Math.PI/2);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const key=t=>[t.region,t.z,t.x,t.y].join('/');
const span=z=>360/2**z;
function pointTile(region,z,lon,y){
 const n=2**z,d=span(z);return {region,z,x:clamp(Math.floor((lon+180)/d),0,n-1),y:clamp(Math.floor((180-y)/d),0,n-1)};
}
function rect(t){const d=span(t.z);return [-180+t.x*d,180-(t.y+1)*d,-180+(t.x+1)*d,180-t.y*d];}
function viewRect(v,padding={x:0,y:0}){const w=(v.width/2+padding.x)/v.scale,h=(v.height/2+padding.y)/v.scale;return [v.center[0]-w,v.center[1]-h,v.center[0]+w,v.center[1]+h];}
function intersects(a,b){return a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];}
function layout(v){
 if(!v||!['jp','eu'].includes(v.region)||!Number.isFinite(v.scale)||v.scale<=0||!v.center?.every(Number.isFinite)||v.width<=0||v.height<=0)return [];
 const b=viewRect(v),max=v.region==='jp'?17:8;
 const w=clamp(b[0],-180,180),s=clamp(b[1],-180,180),e=clamp(b[2],-180,180),n=clamp(b[3],-180,180);
 if(w>=e||s>=n)return [];
 for(let z=clamp(Math.round(Math.log2(v.scale*360/N)),1,max);z>=1;z--){
  const d=span(z),m=2**z-1,x0=clamp(Math.floor((w+180)/d),0,m),x1=clamp(Math.ceil((e+180)/d)-1,0,m),y0=clamp(Math.floor((180-n)/d),0,m),y1=clamp(Math.ceil((180-s)/d)-1,0,m);
  if((x1-x0+1)*(y1-y0+1)>PER_SAVE)continue;
  const out=[];for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)out.push({region:v.region,z,x,y});return out;
 }return [];
}
function castleTiles(region,lon,latitude,detail=15){
 if(!['jp','eu'].includes(region)||![lon,latitude].every(Number.isFinite)||Math.abs(lon)>=180||Math.abs(latitude)>=85)return [];
 const z=region==='jp'?(detail===17?17:15):8,t=pointTile(region,z,lon,merc(latitude)),m=2**z-1,out=[];
 for(let y=Math.max(0,t.y-1);y<=Math.min(m,t.y+1);y++)for(let x=Math.max(0,t.x-1);x<=Math.min(m,t.x+1);x++)out.push({region,z,x,y});
 return out;
}
function overviewTiles(region){
  if(region==='jp'){
  // Same national extent as the atlas, including remote southern/eastern islands.
  const b=[122.5,20.1,154.4,45.9],z=5,lo=pointTile(region,z,b[0],merc(b[1])),hi=pointTile(region,z,b[2],merc(b[3])),out=[];
  for(let y=hi.y;y<=lo.y;y++)for(let x=lo.x;x<=hi.x;x++)out.push({region,z,x,y});return out;
 }
 if(region!=='eu')return [];
 const b=[-11,35,51,61],v={region,center:[(b[0]+b[2])/2,(merc(b[1])+merc(b[3]))/2],width:640,height:640,scale:640/Math.max(b[2]-b[0],merc(b[3])-merc(b[1]))};
 return layout(v);
}
function parentTile(t){
 if(t.region!=='jp'||t.z<=8)return null;const z=t.z>15?15:t.z===15?14:Math.max(8,t.z-2),d=2**(t.z-z);return {region:t.region,z,x:Math.floor(t.x/d),y:Math.floor(t.y/d)};
}
function decodeRGB(r,g,b,a=255){
 if(a!==255)return NA;const x=r*65536+g*256+b;
 if(x===8388608)return NA;const h=x>8388608?x-16777216:x;
 // Guard against corrupt data; terrestrial heights outside this generous range are invalid.
 return h< -1200000||h>1000000?NA:h;
}
function paeth(a,b,c){const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);return pa<=pb&&pa<=pc?a:pb<=pc?b:c;}
function unfilter(raw,channels,width=N,height=N){
 const stride=width*channels;
 if(raw.length!==(stride+1)*height)throw Error('PNG展開サイズ不正');
 const out=new Uint8Array(stride*height);
 for(let y=0;y<height;y++){
  const f=raw[y*(stride+1)];if(f>4)throw Error('PNGフィルター不正');
  for(let x=0;x<stride;x++){
   const i=y*stride+x,a=x>=channels?out[i-channels]:0,b=y?out[i-stride]:0,c=y&&x>=channels?out[i-stride-channels]:0;
   out[i]=(raw[y*(stride+1)+1+x]+(f===0?0:f===1?a:f===2?b:f===3?Math.floor((a+b)/2):paeth(a,b,c)))&255;
  }
 }return out;
}
function rgbToElev(raw,channels){
 const h=new Int32Array(N*N);let valid=0,lo=Infinity,hi=-Infinity;
 for(let i=0;i<h.length;i++){
  const p=i*channels,v=decodeRGB(raw[p],raw[p+1],raw[p+2],channels===4?raw[p+3]:255);h[i]=v;
  if(v!==NA){valid++;lo=Math.min(lo,v);hi=Math.max(hi,v);}
 }
 return {cm:h,valid,min:valid?lo:null,max:valid?hi:null};
}
function pngParts(buf){
 const a=new Uint8Array(buf),d=new DataView(buf),sig=[137,80,78,71,13,10,26,10];
 if(a.length<33||!sig.every((v,i)=>a[i]===v))throw Error('標高データがPNGではありません');
 let channels=0,idat=[],end=false,header=false;
 for(let i=8;i+12<=a.length;){
  const len=d.getUint32(i);if(len>a.length-i-12)throw Error('PNGチャンク不正');
  const k=String.fromCharCode(...a.subarray(i+4,i+8)),p=i+8;
  if(k==='IHDR'){
   if(header||i!==8||len!==13||d.getUint32(p)!==N||d.getUint32(p+4)!==N||a[p+8]!==8||![2,6].includes(a[p+9])||a[p+10]||a[p+11]||a[p+12])throw Error('未対応の標高PNG形式');
   channels=a[p+9]===2?3:4;header=true;
  }else if(k==='IDAT'){if(!header)throw Error('PNGヘッダー不正');idat.push(a.slice(p,p+len));}
  else if(k==='IEND'){end=true;break;}
  i=p+len+4;
 }
 if(!end||!channels||!idat.length)throw Error('不完全な標高PNG');
 return {channels,idat};
}
async function parsePNG(buf){
 const {channels,idat}=pngParts(buf);
 // Lossless decoding avoids RGB color-space conversion changing centimeter values.
 if(typeof DecompressionStream==='function'){
  const rd=new Blob(idat).stream().pipeThrough(new DecompressionStream('deflate')).getReader();
  const expected=(N*channels+1)*N,raw=new Uint8Array(expected);let offset=0;
  try{for(;;){const r=await rd.read();if(r.done)break;if(offset+r.value.length>expected){await rd.cancel();throw Error('PNG展開サイズ超過');}raw.set(r.value,offset);offset+=r.value.length;}}finally{rd.releaseLock();}
  if(offset!==expected)throw Error('PNG展開サイズ不正');
  return rgbToElev(unfilter(raw,channels),channels);
 }
 // Legacy iOS uses the same canvas method as the GSI elevation sample.
 const blob=new Blob([buf],{type:'image/png'}),url=URL.createObjectURL(blob);
 try{
  const image=await new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>reject(Error('標高PNGを展開できません'));i.src=url;});
  if(image.naturalWidth!==N||image.naturalHeight!==N)throw Error('PNGサイズ不正');
  const canvas=document.createElement('canvas');canvas.width=canvas.height=N;const ctx=canvas.getContext('2d',{willReadFrequently:true});
  if(!ctx)throw Error('標高画像に非対応');ctx.drawImage(image,0,0);
  return rgbToElev(ctx.getImageData(0,0,N,N).data,4);
 }finally{URL.revokeObjectURL(url);}
}
const sources=t=>{
 if(t.region==='eu')return ['demgm_png'];
 if(t.z>15)return ['dem1a_png'];
 if(t.z===15)return ['dem1a_png','dem5a_png','dem5b_png','dem5c_png'];
 if(t.z>=12)return ['dem1a_png','dem5a_png','dem5b_png','dem5c_png','dem_png'];
 return t.z<=8?['dem_png','demgm_png']:['dem_png'];
};
function fillMissing(cm,codes,incoming,code){
 let filled=0;
 for(let i=0;i<cm.length;i++)if(cm[i]===NA&&incoming[i]!==NA){cm[i]=incoming[i];codes[i]=code;filled++;}
 return filled;
}
async function retrieve(t,signal){
 const cm=new Int32Array(N*N).fill(NA),codes=new Uint8Array(N*N);let valid=0,source=null,failed=false;
 for(const name of sources(t)){
  if(signal.aborted)throw Error('中止');
  const request=new AbortController(),cancel=()=>request.abort(),timeout=setTimeout(cancel,12000);
  signal.addEventListener('abort',cancel,{once:true});if(signal.aborted)cancel();
  try{
   const url=ROOT+name+'/'+t.z+'/'+t.x+'/'+t.y+'.png',r=await fetch(url,{credentials:'omit',signal:request.signal,cache:'default'});
   if(r.status===404||r.status===410)continue;
   if(!r.ok)throw Error('国土地理院から取得できません（HTTP '+r.status+'）');
   if(Number(r.headers.get('content-length'))>1024*1024)throw Error('標高タイルが大きすぎます');
   const b=await r.arrayBuffer();if(b.byteLength>1024*1024)throw Error('標高タイルが大きすぎます');
   const h=await parsePNG(b),n=fillMissing(cm,codes,h.cm,SOURCE_KEYS.indexOf(name)+1);if(n){source=source||name;valid+=n;}
  }catch(e){if(signal.aborted)throw e;failed=true;}finally{clearTimeout(timeout);signal.removeEventListener('abort',cancel);}
  if(valid===N*N)break;
 }
 if(!valid){if(failed)throw Error('標高タイルの一部を取得できません');return null;}
 let min=Infinity,max=-Infinity;for(const h of cm)if(h!==NA){min=Math.min(min,h);max=Math.max(max,h);}
 return {...t,id:key(t),cm,codes,valid,min,max,source,incomplete:failed&&valid<N*N,coverageVersion:2,savedAt:Date.now()};
}
function validTile(t){
 if(!(t&&['jp','eu'].includes(t.region)&&Number.isInteger(t.z)&&t.z>=1&&t.z<=(t.region==='jp'?17:8)&&[t.x,t.y].every(x=>Number.isInteger(x)&&x>=0&&x<2**t.z)&&t.id===key(t)&&sources(t).includes(t.source)&&t.cm instanceof Int32Array&&t.cm.length===N*N&&Number.isInteger(t.valid)&&t.valid>0&&t.valid<=N*N))return false;
 if(t.codes!=null){
  if(!(t.codes instanceof Uint8Array)||t.codes.length!==N*N)return false;
  const allowed=sources(t).map(s=>SOURCE_KEYS.indexOf(s)+1);let n=0;
  for(let i=0;i<t.cm.length;i++){if(t.cm[i]===NA){if(t.codes[i])return false;}else{if(!allowed.includes(t.codes[i]))return false;n++;}}
  if(n!==t.valid)return false;
 }
 return true;
}
function mergePrevious(next,prev){
 if(!prev)return next;if(!next)return prev;
 const cm=next.cm,codes=next.codes;
 for(let i=0;i<cm.length;i++){
  const oldCode=modelCode(prev,i);
  // Never erase a known height or replace higher-priority coverage with a lower source.
  if(prev.cm[i]!==NA&&(cm[i]===NA||oldCode<codes[i])){cm[i]=prev.cm[i];codes[i]=oldCode;}
 }
 let valid=0,min=Infinity,max=-Infinity,sourceCode=Infinity;
 for(let i=0;i<cm.length;i++)if(cm[i]!==NA){valid++;min=Math.min(min,cm[i]);max=Math.max(max,cm[i]);sourceCode=Math.min(sourceCode,codes[i]);}
 return {...next,valid,min,max,source:SOURCE_KEYS[sourceCode-1]};
}
const dbName=()=> 'castle-terrain-v1:'+new URL('./',location.href).pathname;
let dbPromise=null,tiles=new Map(),ready=false,enabled=true,contour=true,mode='elevation',layer=null,mask=null,panel=null,view=null,hooks=null,abort=null,revision=0,signature='',nodes=new Map(),images=new Map(),lastRequest=0;
try{const migrate='castle.terrain.default-on.v2';if(localStorage.getItem(migrate)!=='1'){localStorage.setItem('castle.terrain.enabled','1');localStorage.setItem(migrate,'1');}enabled=localStorage.getItem('castle.terrain.enabled')!=='0';contour=localStorage.getItem('castle.terrain.contour')!=='0';const m=localStorage.getItem('castle.terrain.mode');if(['elevation','shade','slope'].includes(m))mode=m;}catch{}
function openDB(){
 if(dbPromise)return dbPromise;
 dbPromise=new Promise((resolve,reject)=>{
  if(!window.indexedDB)return reject(Error('端末が保存に対応していません'));
  const r=indexedDB.open(dbName(),1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('tiles'))r.result.createObjectStore('tiles',{keyPath:'id'});};
  r.onsuccess=()=>{const d=r.result;d.onversionchange=()=>{d.close();dbPromise=null;};resolve(d);};r.onerror=()=>reject(r.error||Error('保存領域にアクセスできません'));r.onblocked=()=>reject(Error('ほかの画面を閉じてください'));
 }).catch(e=>{dbPromise=null;throw e;});return dbPromise;
}
async function tx(mode,fn){
 const db=await openDB();return new Promise((resolve,reject)=>{const t=db.transaction('tiles',mode);let r;try{r=fn(t.objectStore('tiles'));}catch(e){t.abort();reject(e);return;}t.oncomplete=()=>resolve(r?.result);t.onabort=t.onerror=()=>reject(t.error||r?.error||Error('保存失敗'));});
}
const say=s=>{const n=$('terrain-status');if(n&&n.textContent!==s)n.textContent=s};
function controls(){
 if(!panel)return;const c=hooks?.selected?.(),has=!!(c&&view&&Number.isFinite(c.lon)&&Number.isFinite(c.lat)&&(c.group===3?'eu':'jp')===view.region);
 $('terrain-castle-option').disabled=!has;$('terrain-castle-option').textContent=has?'城の周辺：'+c.name:'城の周辺（未選択）';
 $('terrain-castle-high').disabled=!has||view?.region!=='jp';
 if($('terrain-target').selectedOptions[0]?.disabled)$('terrain-target').value='view';
 const req=targetTiles();
 $('terrain-save').disabled=!ready||!!abort||!navigator.onLine||!req.length;
 $('terrain-cancel').hidden=!abort;$('terrain-clear').disabled=!!abort||!tiles.size;
 $('terrain-count').textContent=tiles.size+' / '+MAX+' 枚保存済み（標高配列・出典情報 約 '+(Array.from(tiles.values()).reduce((s,t)=>s+t.cm.byteLength+(t.codes?.byteLength||0),0)/1048576).toFixed(1)+' MB）／今回の基本取得 '+req.length+' 枚';
}
function targetTiles(){
 if(!view)return [];
 const target=$('terrain-target')?.value;
 if(target==='overview')return overviewTiles(view.region);
 if(target==='castle'||target==='castle1'){
  const c=hooks?.selected?.();return c&&(c.group===3?'eu':'jp')===view.region?castleTiles(view.region,c.lon,c.lat,target==='castle1'?17:15):[];
 }
 return layout(view);
}
function setEnabled(v){enabled=!!v;try{localStorage.setItem('castle.terrain.enabled',enabled?'1':'0')}catch{}signature='';hooks?.redraw();}
async function load(){
 try{const a=await tx('readonly',s=>s.getAll());tiles=new Map(a.filter(validTile).slice(0,MAX).map(t=>[t.id,t]));ready=true;revision++;controls();say(tiles.size?'保存済みの地形を表示できます。':'地形は表示できます。詳しい標高・等高線は保存が必要です。');hooks?.redraw();}
 catch{ready=false;controls();say('地形の端末保存領域を開けません。通常の地図は利用できます。');}
}
async function save(batch=null){
 const result=(ok,status)=>({ok,status});
 if(!ready||abort||!navigator.onLine||batch?.signal?.aborted)return result(false,'標高の保存を開始できません。');
 if(Date.now()-lastRequest<30000){const s='連続取得を避けるため、前回の要求から30秒以上空けてください。';say(s);return result(false,s);}
 const req=batch?.overview&&view?overviewTiles(view.region):targetTiles();if(!req.length){say('保存する範囲を選択してください。');return result(false,'標高の保存範囲がありません。');}
 const refresh=$('terrain-refresh').checked,missing=req.filter(t=>!tiles.has(key(t)));
 if(tiles.size+missing.length>MAX){say('保存上限です。地形保存を整理してください。');return result(false,'標高保存上限です。');}
 const conn=navigator.connection||navigator.webkitConnection||navigator.mozConnection;
 if(conn?.type==='cellular'){say('Wi-Fiに接続して保存してください。');return result(false,'Wi-Fiに接続してください。');}
 if(!batch&&!confirm('国土地理院からこの範囲の標高データ（基本'+req.length+'枚、欠測の場合は下位縮尺も）を取得し、端末内に保存します。Wi-Fi接続を確認しましたか？'))return result(false,'中止');
 const ac=new AbortController();const externalCancel=()=>ac.abort();batch?.signal?.addEventListener('abort',externalCancel,{once:true});if(batch?.signal?.aborted)ac.abort();abort=ac;lastRequest=Date.now();const timer=setTimeout(()=>ac.abort(),120000),attempted=new Set(),failures=new Set();let saved=0,unavailable=0,limited=false;
 controls();
 async function obtain(t){
  const id=key(t),prev=tiles.get(id);if(prev&&!refresh&&!prev.incomplete&&!(t.z<=8&&prev.coverageVersion!==2&&prev.valid<N*N))return prev;if(attempted.has(id))return tiles.get(id)||null;attempted.add(id);
  if(!prev&&tiles.size>=MAX){limited=true;return null;}
  let next;try{next=await retrieve(t,ac.signal);}catch(e){if(ac.signal.aborted)throw e;failures.add(id);return prev||null;}if(!next)return prev||null;const a=mergePrevious(next,prev);if(a.incomplete)failures.add(id);
  if(ac.signal.aborted)throw Error('中止');
  await tx('readwrite',s=>s.put(a));tiles.set(id,a);saved++;revision++;images.clear();hooks?.redraw();return a;
 }
 try{
  for(let i=0;i<req.length;i++){
   if(ac.signal.aborted)throw Error('中止');
   const t=req[i];const message='標高データ取得中 '+(i+1)+' / '+req.length+'（新規 '+saved+' 枚）';say(message);batch?.onProgress?.(message);
   const a=await obtain(t);
   let fallback=a,p=t;
   while((!fallback||fallback.valid<N*N)&&(p=parentTile(p))){const b=await obtain(p);if(b)fallback=b;}
   if(!fallback)unavailable++;
   await new Promise(r=>setTimeout(r,80));
  }
  setEnabled(true);
  say('保存完了：新規・更新 '+saved+' 枚。'+(unavailable?' '+unavailable+' 枚分は標高取得不可。':'')+(limited?' 保存上限に達しました。':'')+(failures.size?' 通信失敗・一部未取得 '+failures.size+' 枚（再実行で修復）。':'')+' 欠測値は表示しません。');return result(!limited&&!unavailable&&!failures.size,'標高：'+saved+'枚保存'+(unavailable?'／取得不可 '+unavailable+'枚':'')+(failures.size?'／通信失敗・一部未取得 '+failures.size+'枚':'')+(limited?'／上限到達':''));
 }catch(e){if(saved)setEnabled(true);say((ac.signal.aborted?'取得を中止しました。':(e.message||'取得に失敗しました。'))+' 保存済み '+saved+' 枚は維持しました。');return result(false,'標高：中断・未取得あり（保存済みは維持）');}
 finally{batch?.signal?.removeEventListener('abort',externalCancel);clearTimeout(timer);abort=null;controls();hooks?.redraw();}
}
function color(h){return rgb.find(p=>h<p[0])[1];}
function spacing(t,y){return 40075016.68557849/(N*2**t.z)*Math.cos(lat(180-(t.y+(y+.5)/N)*span(t.z))*Math.PI/180);}
function cell(t,x,y){
 const dx=Math.floor(x/N),dy=Math.floor(y/N);
 const a=dx||dy?tiles.get(key({region:t.region,z:t.z,x:t.x+dx,y:t.y+dy})):t;
 if(!a)return null;const i=((y%N+N)%N)*N+(x%N+N)%N,h=a.cm[i];return h===NA?null:{h,code:modelCode(a,i)};
}
function gradient(t,x,y){
 const p=[cell(t,x,y),cell(t,x-1,y),cell(t,x+1,y),cell(t,x,y-1),cell(t,x,y+1)];
 if(p.some(v=>!v)||p.some(v=>v.code!==p[0].code))return null;
 const m=spacing(t,y);if(!(m>0))return null;
 return [(p[2].h-p[1].h)/200/m,(p[3].h-p[4].h)/200/m];
}
function contourStep(t){return t.region==='eu'||t.z<12?0:t.z>=16?5:t.z===15?10:t.z===14?20:50;}
function visibleStep(t,v){const native=contourStep(t),px=span(t.z)*v.scale/N;return !contour||mode==='slope'||!native||px<.3?0:native*(px<.8?5:px<1.5?2:1);}

function segments(v,level){
 // Corner order NW, NE, SE, SW. Intersections use linear interpolation; no data => no line.
 if(v.some(x=>!Number.isFinite(x)||x===NA))return [];
 const pts=[[0,0],[1,0],[1,1],[0,1]],cross=[];
 for(let i=0;i<4;i++){const j=(i+1)%4;if((v[i]<level)===(v[j]<level))continue;const k=(level-v[i])/(v[j]-v[i]);cross.push([i,[pts[i][0]+k*(pts[j][0]-pts[i][0]),pts[i][1]+k*(pts[j][1]-pts[i][1])]]);}
 if(cross.length===2)return [[cross[0][1],cross[1][1]]];
 if(cross.length!==4)return [];
 const center=v.reduce((s,x)=>s+x,0)/4;
 return (center>=level)===(v[0]>=level)?[[cross[0][1],cross[1][1]],[cross[2][1],cross[3][1]]]:[[cross[0][1],cross[3][1]],[cross[1][1],cross[2][1]]];
}
function terrainImage(t,step,style,edge=0){
 const k=t.id+'|'+step+'|'+style+'|'+edge;
 if(images.has(k)){const v=images.get(k);images.delete(k);images.set(k,v);return v;}
 const canvas=document.createElement('canvas');canvas.width=canvas.height=N;const ctx=canvas.getContext('2d');if(!ctx)throw Error('地形描画に非対応');
 const data=ctx.createImageData(N,N);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const i=y*N+x,h=t.cm[i];if(h===NA)continue;
  const p=gradient(t,x,y);
  if(style==='slope'&&(!p||t.z<12||modelMesh(t,i)>=500))continue;
  if(style==='shade'&&!p)continue;
  const s=p?clamp(.58+.5*Math.max(0,(-.5*p[0]+.5*p[1]+.7071)/Math.hypot(p[0],p[1],1)),.55,1.12):.985;
  const c=style==='slope'?slopeColor(Math.atan(Math.hypot(...p))*180/Math.PI):style==='shade'?[205,205,205]:color(h/100),mul=style==='slope'?1:s;
  for(let j=0;j<3;j++)data.data[i*4+j]=Math.round(clamp(c[j]*mul,0,255));data.data[i*4+3]=255;
 }
 ctx.putImageData(data,0,0);
 if(step){
  const cmStep=step*100,minor=[],major=[];let label=null;
  for(let y=0;y<N-1;y++)for(let x=0;x<N-1;x++){
   const i=y*N+x,ids=[i,i+1,i+N+1,i+N],v=ids.map(j=>t.cm[j]),codes=ids.map(j=>modelCode(t,j));
   if(v.includes(NA)||codes.some(k=>k!==codes[0]))continue;
   const min=Math.min(...v),max=Math.max(...v);
   for(let l=Math.floor(min/cmStep+1)*cmStep;l<=max;l+=cmStep){
    for(const [a,b] of segments(v,l)){const p=[x+.5+a[0],y+.5+a[1],x+.5+b[0],y+.5+b[1]],main=l%(cmStep*5)===0;(main?major:minor).push(p);if(main&&!label&&x>40&&x<210&&y>40&&y<210)label=[p[0],p[1],l/100];}
   }
  }
  for(const [lines,w,c] of [[minor,.55,'rgba(78,59,38,.55)'],[major,.95,'rgba(70,49,29,.8)']]){ctx.beginPath();ctx.lineWidth=w;ctx.strokeStyle=c;for(const p of lines){ctx.moveTo(p[0],p[1]);ctx.lineTo(p[2],p[3]);}ctx.stroke();}
  if(label){ctx.font='9px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineWidth=2.8;ctx.strokeStyle='#fffaf0';ctx.strokeText(label[2]+'m',label[0],label[1]);ctx.fillStyle='#63482c';ctx.fillText(label[2]+'m',label[0],label[1]);}
 }
 // Fade the boundary only where the adjacent same-resolution tile is absent.
 if(edge){
  ctx.save();ctx.globalCompositeOperation='destination-in';
  const fade=t.z<=8?16:8;
  for(const [bit,x1,y1,x2,y2] of [[1,0,0,fade,0],[2,N,0,N-fade,0],[4,0,0,0,fade],[8,0,N,0,N-fade]])if(edge&bit){
   const gr=ctx.createLinearGradient(x1,y1,x2,y2);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(0,0,0,1)');ctx.fillStyle=gr;ctx.fillRect(0,0,N,N);
  }ctx.restore();
 }
 const url=canvas.toDataURL('image/png');images.set(k,url);while(images.size>30)images.delete(images.keys().next().value);return url;
}

function sample(available,lon,y){
 const list=[...available].sort((a,b)=>b.z-a.z);
 for(const t of list){
  const r=rect(t);if(lon<r[0]||lon>=r[2]||y>r[3]||y<=r[1])continue;
  const x=clamp(Math.floor((lon-r[0])/span(t.z)*N),0,N-1),row=clamp(Math.floor((r[3]-y)/span(t.z)*N),0,N-1),h=t.cm[row*N+x];if(h===NA)continue;
  const g=gradient(t,x,row);return {h:h/100,source:modelName(t,row*N+x),mesh:modelMesh(t,row*N+x),z:t.z,res:spacing(t,row),slope:g&&t.z>=12&&modelMesh(t,row*N+x)<500?Math.atan(Math.hypot(...g))*180/Math.PI:null};
 }return null;
}
function onLand(lon,y){
 const p=$('land')?.querySelector('path');
 try{if(p?.isPointInFill&&typeof DOMPoint==='function')return p.isPointInFill(new DOMPoint(lon,y));}catch{}
 return null;
}
function landSample(list,lon,y){
 if(onLand(lon,y)===false)return null;return sample(list,lon,y);
}
let profileKey='';
function profile(v,selected,list){
 const details=$('terrain-profile'),root=$('terrain-profile-graph');if(!details?.open)return;
 if(!selected||(selected.group===3?'eu':'jp')!==v.region){root.textContent='城を選択してください。';profileKey='';return;}
 const id=revision+'|'+selected.id+'|'+selected.lon+'|'+selected.lat;
 if(profileKey===id)return;profileKey=id;root.replaceChildren();
 const y=merc(selected.lat),deg=500/111320/Math.cos(selected.lat*Math.PI/180),rows=[];
 for(const axis of ['東西','南北']){
  const values=[];for(let j=0;j<=40;j++){const d=(j-20)/20,s=axis==='東西'?landSample(list,selected.lon+d*deg,y):landSample(list,selected.lon,merc(selected.lat+d*500/111320));values.push(s&&s.z>=12&&s.res<=80?s:null);}
  rows.push({axis,values});
 }
 const all=rows.flatMap(r=>r.values).filter(Boolean);
 if(!all.length){root.textContent='断面図には城周辺の詳細標高データの保存が必要です。';return;}
 const low=Math.floor(Math.min(...all.map(s=>s.h))/10)*10,high=Math.max(low+10,Math.ceil(Math.max(...all.map(s=>s.h))/10)*10);
 root.append(el('p','中心 ±500m、直線断面（登城ルートではありません）。縦軸 '+low+'–'+high+'m。欠測区間は線を描きません。'));
 for(const {axis,values} of rows){
  const chart=svg('svg',{viewBox:'0 0 300 76',role:'img','aria-label':axis+'断面'});chart.append(svg('path',{d:'M8 8V62H292M150 8V62',fill:'none',stroke:'currentColor','stroke-opacity':'.3'}));
  for(let i=1;i<values.length;i++){const a=values[i-1],b=values[i];if(!a||!b||a.source!==b.source)continue;const x=j=>8+j/40*284,h=s=>62-(s.h-low)/(high-low)*54;chart.append(svg('path',{d:'M'+x(i-1)+' '+h(a)+'L'+x(i)+' '+h(b),stroke:'currentColor','stroke-width':2,fill:'none'}));}
  const text=svg('text',{x:150,y:73,'text-anchor':'middle','font-size':9,fill:'currentColor'});text.textContent=axis+'／中心：城の登録座標';chart.append(text);root.append(chart);
 }
}
// At national scale use one continuous, bundled relief, not an arbitrary subset
// of saved elevation tiles. Crossfade numerical terrain only at closer scales.
function terrainDetailOpacity(v,hasBase,style){
 if(!hasBase||style==='slope')return 1;
 const extent=Math.max(v.width,v.height)/v.scale;
 return Math.min(clamp((12-extent)/6,0,1),clamp((Math.log2(v.scale*360/N)-6.5)/2,0,1));
}
function draw(v){
 view={...v,center:[...v.center]};if(!layer||!Number.isFinite(v.scale)||v.scale<=0)return;
 if($('options')?.open||$('travel-prep-dialog')?.open)controls();
 const info=$('terrain-info'),toggle=$('terrain-toggle'),quick=$('terrain-quick');
 toggle.setAttribute('aria-pressed',String(enabled));quick.setAttribute('aria-pressed',String(enabled));info.hidden=!enabled;
 $('atlas').classList.toggle('terrain-on',enabled);
 if(!enabled){if(layer.childNodes.length){layer.replaceChildren();nodes.clear();signature='';}return;}
 const live=$('atlas').classList.contains('online-map-active')||$('atlas').classList.contains('eu-vector-active'),anchor=live?$('pref-fill'):$('offline-vector-layer');
 // The detailed shoreline can wrap SVG groups. Move the whole wrapper, never
 // a child out of it, and always insert relative to a direct atlas child.
 const atlas=$('atlas'),root=n=>{while(n?.parentNode&&n.parentNode!==atlas)n=n.parentNode;return n?.parentNode===atlas?n:null;},surface=root(layer),before=root(anchor);
 if(surface&&before&&surface!==before&&surface.nextElementSibling!==before)atlas.insertBefore(surface,before);
 layer.setAttribute('opacity',live?'.68':'1');
 const land=$('land'),shape=land?.querySelector('path');if(shape&&mask){mask.setAttribute('d',shape.getAttribute('d')||'');mask.setAttribute('transform',land.getAttribute('transform')||'');}
 const coreBox=viewRect(v),box=viewRect(v,v.padding),base=window.CASTLE_TERRAIN_OVERVIEW?.[v.region];
 const br=base?[base.bounds[0],merc(base.bounds[1]),base.bounds[2],merc(base.bounds[3])]:null;
 // Keep the coarse relief as a fallback even when zoomed or a detailed map is present.
 const showBase=!!(mode!=='slope'&&base&&intersects(br,box));
 const all=[...tiles.values()].filter(t=>t.region===v.region&&intersects(rect(t),box)&&span(t.z)*v.scale>=3&&(mode!=='slope'||t.z>=12));
 const nearby=all.sort((a,b)=>a.z-b.z||Math.hypot((rect(a)[0]+rect(a)[2])/2-v.center[0],(rect(a)[1]+rect(a)[3])/2-v.center[1])-Math.hypot((rect(b)[0]+rect(b)[2])/2-v.center[0],(rect(b)[1]+rect(b)[3])/2-v.center[1]));
 // Preserve the complete coarse layer before filling the remaining budget
 // with nearby detail. The previous tail selection favoured distant tiles.
 const distanceToCenter=t=>{const r=rect(t);return Math.hypot((r[0]+r[2])/2-v.center[0],(r[1]+r[3])/2-v.center[1]);};
 const core=nearby.filter(t=>intersects(rect(t),coreBox)),coarse=core.filter(t=>t.z<=8),fine=core.filter(t=>t.z>8);
 const detailOpacity=terrainDetailOpacity(v,showBase,mode);
 const primary=detailOpacity===0?[]:core.length<=32?core:[...coarse.slice(0,32),...fine.sort((a,b)=>b.z-a.z||distanceToCenter(a)-distanceToCenter(b)).slice(0,Math.max(0,32-coarse.length))];
 const extra=detailOpacity===0?[]:nearby.filter(t=>!intersects(rect(t),coreBox)).sort((a,b)=>a.z-b.z||distanceToCenter(a)-distanceToCenter(b)).slice(0,Math.min(16,48-primary.length));
 const visible=[...primary,...extra].sort((a,b)=>a.z-b.z||distanceToCenter(a)-distanceToCenter(b));
 const displayedKeys=new Set(visible.map(key));
 const edge=t=>{let mask=0;if(!showBase||mode==='slope')return mask;for(const [dx,dy,bit] of [[-1,0,1],[1,0,2],[0,-1,4],[0,1,8]])if(!displayedKeys.has(key({...t,x:t.x+dx,y:t.y+dy})))mask|=bit;return mask;};
 const sig=revision+'|'+v.region+'|'+mode+'|'+showBase+'|'+visible.map(t=>t.id+':'+visibleStep(t,v)+':'+edge(t)).join(',');
 if(sig!==signature){
  signature=sig;layer.replaceChildren();nodes.clear();
  if(showBase){
   const im=svg('image',{href:base.src,'preserveAspectRatio':'none','pointer-events':'none',opacity:base.style==='color'?'.96':'.72',class:'terrain-overview-image'});
   if(mode==='shade'&&base.style==='color')im.setAttribute('filter','url(#terrain-overview-shade)');
   layer.append(im);nodes.set('overview',im);
  }
  const detail=svg('g',{class:'terrain-detail-images','pointer-events':'none'});layer.append(detail);nodes.set('detail',detail);
  for(const t of visible){
   try{const image=svg('image',{href:terrainImage(t,visibleStep(t,v),mode,edge(t)),'preserveAspectRatio':'none','pointer-events':'none'});detail.append(image);nodes.set(t.id,image);}
   catch{/* Keep continuous overview relief in an unavailable area. */}
  }
 }
 function position(n,r){if(!n)return;for(const [k,val] of Object.entries({x:v.width/2+(r[0]-v.center[0])*v.scale,y:v.height/2-(r[3]-v.center[1])*v.scale,width:(r[2]-r[0])*v.scale,height:(r[3]-r[1])*v.scale}))n.setAttribute(k,String(val));}
 if(showBase)position(nodes.get('overview'),br);
 nodes.get('detail')?.setAttribute('opacity',String(detailOpacity));
 for(const t of visible)position(nodes.get(t.id),rect(t));
 const displayed=visible.filter(t=>nodes.has(t.id)),available=[...tiles.values()].filter(t=>t.region===v.region),s=landSample(available,v.center[0],v.center[1]),c=hooks?.selected?.(),cs=c&&(c.group===3?'eu':'jp')===v.region?landSample(available,c.lon,merc(c.lat)):null;
 const fmt=s=>Math.round(s.h).toLocaleString('ja-JP')+' m（'+s.source+'／元モデル '+s.mesh+'m級・画素間隔 約'+Math.max(1,Math.round(s.res)).toLocaleString('ja-JP')+'m）';
 let line=s?'中心標高 約 '+fmt(s):showBase?'地形の概要を表示中':'標高は未取得';
 if(cs)line+=' ／ '+c.name+' 約 '+fmt(cs);
 if(s?.slope!=null)line+=' ／ 中心の推定傾斜 '+Math.round(s.slope)+'°';
 if(s&&span(s.z)*v.scale/N>3)line+=' ／ 元解像度以上に拡大中';
 if($('terrain-readout').textContent!==line)$('terrain-readout').textContent=line;
 const compact=s?'中心標高 約 '+Math.round(s.h).toLocaleString('ja-JP')+'m':showBase?'概要地形':'標高未収録';
 if($('terrain-compact-readout').textContent!==compact)$('terrain-compact-readout').textContent=compact;
 const kinds=[...new Set(displayed.flatMap(t=>t.codes?SOURCE_KEYS.filter((_,i)=>t.codes.includes(i+1)).map(k=>SRC[k]):[SRC[t.source]]))],steps=[...new Set(displayed.map(t=>visibleStep(t,v)).filter(Boolean))].sort((a,b)=>a-b);
 let label=displayed.length?'数値地形：'+kinds.join(' / ')+'。'+(steps.length?'等高線 '+steps.join(' / ')+'m。':'')+(kinds.includes('DEMGM')?'DEMGMは500m級の概観用。':''):'詳しい標高は未保存です。';
 if(showBase&&detailOpacity===0)label='全国共通の地形を表示中。';else if(showBase)label+=' 概要地形を併用しています。';
 if(mode==='slope')label+=' 傾斜の計算ができない領域は無色。';
 if(detailOpacity>0&&all.length>visible.length)label+=' 詳しい地形を一部省略しています。';
 label+='';
 if($('terrain-coverage').textContent!==label)$('terrain-coverage').textContent=label;
 $('terrain-legend').hidden=mode==='shade'||!displayed.length;
 if($('terrain-legend').dataset.mode!==mode){$('terrain-legend').dataset.mode=mode;renderLegend();}
 $('terrain-noaa').hidden=!showBase;
 profile(v,c,available);
}
function renderLegend(){
 const legend=$('terrain-legend');legend.replaceChildren();
 const colors=mode==='slope'?SLOPE_COLORS:PALETTE.map(x=>x[1]),labels=mode==='slope'?['0–5°','5–15°','15–25°','25–35°','35–45°','45°以上']:['50m未満','50–200m','200–500m','500–1000m','1000–2000m','2000m以上'];
 for(let i=0;i<colors.length;i++){const item=el('span',null,{class:'terrain-band'}),swatch=el('i',null,{class:'terrain-swatch '+(mode==='slope'?'terrain-slope-':'terrain-band-')+i,'aria-hidden':'true'});item.append(swatch,el('span',labels[i]));legend.append(item);}
}
function setMode(m){if(!['elevation','shade','slope'].includes(m))return;mode=m;try{localStorage.setItem('castle.terrain.mode',m)}catch{}signature='';renderLegend();hooks?.redraw();}

function init(b){
 hooks=b;layer=svg('g',{id:'terrain-layer','pointer-events':'none','aria-hidden':'true'});$('atlas').insertBefore(layer,$('offline-vector-layer'));
 const clip=svg('clipPath',{id:'terrain-land-mask',clipPathUnits:'userSpaceOnUse'});mask=svg('path',{'clip-rule':'evenodd','fill-rule':'evenodd'});clip.append(mask);$('atlas').querySelector('defs').append(clip);layer.setAttribute('clip-path','url(#terrain-land-mask)');
 const gray=svg('filter',{id:'terrain-overview-shade','color-interpolation-filters':'sRGB',x:0,y:0,width:1,height:1});gray.append(svg('feColorMatrix',{type:'saturate',values:0}));$('atlas').querySelector('defs').append(gray);
 const toggle=el('button','地形',{type:'button',id:'terrain-toggle','aria-pressed':'false'}),quick=el('button','地形表示',{type:'button',id:'terrain-quick','aria-pressed':'false'});
 const toggleAction=()=>setEnabled(!enabled);toggle.onclick=quick.onclick=toggleAction;$('quick-filters').append(quick);
 $('map-footer').insertBefore(toggle,$('scale'));
 const info=el('section',null,{id:'terrain-info','aria-label':'地形凡例'});info.hidden=true;
 const row=el('div',null,{class:'terrain-top'}),legend=el('div',null,{id:'terrain-legend',class:'terrain-legend','aria-label':'地形の色分け'});
 const settings=el('button','保存',{type:'button',id:'terrain-open'});settings.onclick=()=>{const c=hooks?.selected?.();$('terrain-target').value=c&&(c.group===3?'eu':'jp')===view?.region?'castle':'view';controls();window.CASTLE_SAVE_CENTER?.open('terrain-panel');};
 const modeSelect=el('select',null,{id:'terrain-display-mode','aria-label':'地形表示モード'});for(const [value,label] of [['elevation','標高・起伏'],['shade','陰影のみ'],['slope','傾斜角']])modeSelect.append(el('option',label,{value}));modeSelect.value=mode;modeSelect.onchange=()=>setMode(modeSelect.value);
 settings.hidden=true;row.append(modeSelect,settings);
 const details=el('details',null,{id:'terrain-profile'});details.append(el('summary','城周辺の標高断面図'),el('div',null,{id:'terrain-profile-graph'}));details.addEventListener('toggle',()=>hooks?.redraw());
 const infoDetails=el('details',null,{id:'terrain-info-details'}),infoSummary=el('summary','地形情報 ');infoSummary.append(el('span','',{id:'terrain-compact-readout'}));infoDetails.append(infoSummary);infoDetails.addEventListener('toggle',()=>{if(infoDetails.open)hooks?.redraw()});
 infoDetails.append(row,legend,el('p','',{id:'terrain-readout'}),el('p','',{id:'terrain-coverage'}),details,el('a','出典：国土地理院・標高タイル（加工）',{href:'https://maps.gsi.go.jp/development/ichiran.html',target:'_blank',rel:'noopener noreferrer'}),el('a',' ／ NOAA/NCEI ETOPO1（縮小・再投影）',{id:'terrain-noaa',href:'https://doi.org/10.7289/V5C8276M',target:'_blank',rel:'noopener noreferrer'}));

 info.append(infoDetails);$('map-footer').after(info);renderLegend();
 panel=el('section',null,{id:'terrain-panel',class:'v5-settings'});
 panel.append(el('h3','地形のオフライン保存'),el('p','詳しい標高や等高線を保存します。保存前でも地形の概要は表示できます。'));
 const select=el('select',null,{id:'terrain-target','aria-label':'地形を保存する範囲'});select.append(el('option','表示中の範囲',{value:'view'}),el('option','広域の地形',{value:'overview'}),el('option','城の周辺',{id:'terrain-castle-option',value:'castle'}),el('option','城の中心（高精度・日本）',{id:'terrain-castle-high',value:'castle1'}));select.onchange=controls;
 const check=el('input',null,{type:'checkbox',id:'terrain-contours'});check.checked=contour;check.onchange=()=>{contour=check.checked;try{localStorage.setItem('castle.terrain.contour',contour?'1':'0')}catch{}signature='';hooks?.redraw();};
 const label=el('label',' 等高線を表示（詳細データのみ）');label.prepend(check);
 const refresh=el('input',null,{type:'checkbox',id:'terrain-refresh'}),refreshLabel=el('label',' 保存済みの地形も更新');refreshLabel.prepend(refresh);
 const download=el('button','地形を取得・保存',{type:'button',id:'terrain-save',class:'primary'}),cancel=el('button','中止',{type:'button',id:'terrain-cancel'}),clear=el('button','保存した地形を全削除',{type:'button',id:'terrain-clear'});download.onclick=()=>save();cancel.onclick=()=>abort?.abort();
 clear.onclick=async()=>{if(abort||!confirm('保存した標高データだけを削除しますか？ 城・訪問記録・道路等の保存地図は削除されません。'))return;try{await tx('readwrite',s=>s.clear());tiles.clear();images.clear();revision++;controls();say('標高データを削除しました。');hooks?.redraw();}catch{say('地形を削除できませんでした。');}};
 const actions=el('div',null,{class:'actions'});actions.append(download,cancel,clear);
 panel.append(select,label,refreshLabel,actions,el('p','',{id:'terrain-count'}),el('p','保存領域を確認中…',{id:'terrain-status',role:'status','aria-live':'polite'}),el('p','標高や等高線は参考値です。登城路の安全性は公式情報をご確認ください。'),el('a','国土地理院：PNG標高タイルの仕様',{href:'https://maps.gsi.go.jp/development/demtile.html',target:'_blank',rel:'noopener noreferrer'}));
 document.querySelector('.online-map-settings').append(panel);
 window.addEventListener('online',controls);window.addEventListener('offline',()=>{abort?.abort();controls();});window.addEventListener('pagehide',()=>abort?.abort());
 controls();load();
}
window.CASTLE_TERRAIN={init,draw,saveBatch:options=>save(options),decodeRGB,unfilter,pngParts,rgbToElev,layout,castleTiles,overviewTiles,parentTile,fillMissing,mergePrevious,modelName,modelMesh,sources,rect,pointTile,merc,lat,spacing,gradient,sample,segments,contourStep,validTile,NA};
})();
