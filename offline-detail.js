'use strict';
/* Private, explicitly saved OSM vector extracts. Never download OSM public raster tiles.
   No inferred roads, buildings, boundaries or missing walking links. ODbL attribution:
   https://www.openstreetmap.org/copyright ; API: https://overpass-api.de/
   Store only processed local geometry and source metadata, separately from app releases. */
(()=>{
const NS='http://www.w3.org/2000/svg', END='https://overpass-api.de/api/interpreter',
 DB='castle-offline-vector-v1:'+new URL('./',location.href).pathname,
 MAX_PACKS=8,MAX_RAW=15*1024*1024,MAX_PACK=2*1024*1024,MAX_POINTS=130000,
 ORDER=['green','waterArea','building','stream','minor','path','main','rail'];
const $=id=>document.getElementById(id);
const svg=(tag,attrs={})=>{const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));return n;};
const node=(tag,text,attrs={})=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));return n;};
const valid=(lon,lat)=>Number.isFinite(lon)&&Number.isFinite(lat)&&Math.abs(lon)<180&&Math.abs(lat)<85;
const merc=lat=>180/Math.PI*Math.log(Math.tan(Math.PI/4+lat*Math.PI/360));
const lat=y=>180/Math.PI*(2*Math.atan(Math.exp(y*Math.PI/180))-Math.PI/2);
const round=x=>Number(x.toFixed(6));
function bounds(lon,latitude,km){
 if(!valid(lon,latitude)||Math.abs(latitude)>75||![0.5,1].includes(km))throw Error('保存対象の座標または範囲が不正です。');
 const dy=km/111.2,dx=dy/Math.cos(latitude*Math.PI/180);
 const b=[latitude-dy,lon-dx,latitude+dy,lon+dx].map(round);
 if(b[1]<=-180||b[3]>=180)throw Error('日付変更線をまたぐ範囲は未対応です。');
 return b;
}
function query(b){
 const a=b.join(','), filters=['[highway]','[railway~"^(rail|light_rail|subway|tram|narrow_gauge|monorail|funicular)$"]','[building][building!=no]','[waterway~"^(river|stream|canal|ditch|drain)$"]','[natural=water]','[water]','[natural=wood]','[landuse~"^(forest|grass|meadow|recreation_ground|village_green)$"]','[leisure=park]'];
 return '[out:json][timeout:25][maxsize:33554432];('+filters.map(f=>'way'+f+'('+a+');').join('')+'node[barrier]('+a+'););out geom;';
}
function type(t,closed){
 if(t.highway&&t.area!=='yes'&&!['construction','proposed','abandoned','razed','platform','raceway'].includes(t.highway)){
  if(['motorway','trunk','primary','secondary','tertiary','motorway_link','trunk_link','primary_link','secondary_link','tertiary_link'].includes(t.highway))return 'main';
  return ['footway','path','steps','cycleway','bridleway','pedestrian','track'].includes(t.highway)?'path':'minor';
 }
 if(/^(rail|light_rail|subway|tram|narrow_gauge|monorail|funicular)$/.test(t.railway||''))return 'rail';
 if(closed&&(t.natural==='water'||t.water||t.waterway==='riverbank'))return 'waterArea';
 if(/^(river|stream|canal|ditch|drain)$/.test(t.waterway||''))return 'stream';
 if(closed&&t.building&&t.building!=='no')return 'building';
 if(closed&&(t.natural==='wood'||/^(forest|grass|meadow|recreation_ground|village_green)$/.test(t.landuse||'')||t.leisure==='park'))return 'green';
 return null;
}
function compile(data){
 if(!Array.isArray(data?.elements)||data.remark)throw Error('地図提供元が完全な応答を返しませんでした。');
 const paths=Object.fromEntries(ORDER.map(k=>[k,''])),seen=new Set();let points=0,ways=0;
 for(const e of data.elements){
  if(e.type!=='way'||!Number.isSafeInteger(e.id)||seen.has(e.id)||!Array.isArray(e.geometry)||e.geometry.length<2)continue;
  seen.add(e.id);const g=e.geometry;
  if(!g.every(p=>p&&valid(p.lon,p.lat)))continue;
  const a=g[0],z=g[g.length-1],closed=g.length>=4&&a.lon===z.lon&&a.lat===z.lat,k=type(e.tags||{},closed);
  if(!k)continue;points+=g.length;if(points>MAX_POINTS)throw Error('範囲が大きすぎます。0.5 kmを選んでください。');
  const fill=['green','waterArea','building'].includes(k);
  paths[k]+=g.map((p,i)=>(i?'L':'M')+round(p.lon)+' '+round(merc(p.lat))).join('')+(fill?'Z':'');
  ways++;
 }
 if(!ways)throw Error('この範囲に描画できる地物がありません。');
 if(ORDER.reduce((n,k)=>n+paths[k].length,0)>MAX_PACK)throw Error('保存量の上限を超えました。0.5 kmを選んでください。');
 let walk=null,walkError='';try{walk=window.CASTLE_WALK_ROUTE.record(data);}catch(e){walkError=String(e.message||e);}
 return {paths,ways,points,walk,walkError,sourceDate:typeof data.osm3s?.timestamp_osm_base==='string'?data.osm3s.timestamp_osm_base:null};
}
let dbPromise=null,packs=[],ready=false,unavailable=false,view=null,hooks=null,layer=null,credit=null,panel=null,button=null,request=null,lastRequest=0,signature='',revision=0;
function openDB(){
 if(dbPromise)return dbPromise;
 dbPromise=new Promise((resolve,reject)=>{
  if(!window.indexedDB)return reject(Error('端末が地図保存に対応していません。'));
  const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('packs'))r.result.createObjectStore('packs',{keyPath:'id'});};
  r.onsuccess=()=>{const d=r.result;d.onversionchange=()=>{d.close();dbPromise=null;};resolve(d);};
  r.onerror=()=>reject(r.error||Error('保存領域を開けません。'));r.onblocked=()=>reject(Error('別画面の地図保存処理を閉じてください。'));
 }).catch(e=>{dbPromise=null;throw e;});
 return dbPromise;
}
async function transaction(mode,operation){
 const d=await openDB();
 return new Promise((resolve,reject)=>{const tx=d.transaction('packs',mode);let r;
  try{r=operation(tx.objectStore('packs'));}catch(e){tx.abort();reject(e);return;}
  tx.oncomplete=()=>resolve(r.result);tx.onerror=()=>reject(tx.error||r.error||Error('地図保存に失敗しました。'));tx.onabort=()=>reject(tx.error||Error('地図保存が中止されました。'));
 });
}
const say=t=>{if($('offline-detail-status'))$('offline-detail-status').textContent=t;};
function box(p){const [s,w,n,e]=p.b;return [w,merc(s),e,merc(n)];}
function validatePack(p){
 return p&&typeof p.id==='string'&&['jp','eu'].includes(p.region)&&Array.isArray(p.b)&&p.b.length===4&&p.b.every(Number.isFinite)&&p.b[0]<p.b[2]&&p.b[1]<p.b[3]&&valid(p.b[1],p.b[0])&&valid(p.b[3],p.b[2])&&typeof p.name==='string'&&p.paths&&ORDER.every(k=>typeof p.paths[k]==='string'&&/^[MLZ0-9 .-]*$/.test(p.paths[k]))&&ORDER.reduce((n,k)=>n+p.paths[k].length,0)<=MAX_PACK;
}
async function load(){
 try{const all=await transaction('readonly',s=>s.getAll());packs=all.filter(validatePack).slice(0,MAX_PACK);ready=true;unavailable=false;revision++;renderList();hooks?.redraw();}
 catch(e){unavailable=true;ready=false;say('端末内の地図保存領域を利用できません。基本地図は引き続き利用できます。');renderList();}
}
function target(){
 if(!view)return null;
 if($('offline-detail-target')?.value==='castle'){
  const c=hooks?.selected?.();if(c&&valid(c.lon,c.lat)&&(c.group===3?'eu':'jp')===view.region)return {lon:c.lon,lat:c.lat,name:c.name,region:view.region};
  return null;
 }
 return {lon:view.center[0],lat:lat(view.center[1]),name:'地図中心',region:view.region};
}
function updateControls(){
 if(!panel)return;
 const chosen=hooks?.selected?.(),opt=$('offline-detail-castle');
 const has=!!(chosen&&view&&valid(chosen.lon,chosen.lat)&&(chosen.group===3?'eu':'jp')===view.region);
 opt.disabled=!has;opt.textContent=has?'選択中：'+chosen.name:'選択中の城（未選択）';
 const t=target(),lbl=t?t.name+' '+t.lat.toFixed(4)+'°, '+t.lon.toFixed(4)+'°':'城を選択するか地図中心を指定してください。';
 if($('offline-detail-location').textContent!==lbl)$('offline-detail-location').textContent=lbl;
 $('offline-detail-download').disabled=!ready||unavailable||!!request||!navigator.onLine||!t;
 $('offline-detail-cancel').hidden=!request;
}
function renderList(){
 if(!panel)return;
 const list=$('offline-detail-list');list.replaceChildren();
 $('offline-detail-count').textContent=packs.length+' / '+MAX_PACKS+' 地域保存済み';
 for(const p of packs){
  const row=node('div',null,{class:'mini-row'}),body=node('div'),b=node('button','削除',{type:'button'});
  body.append(node('strong',p.name),node('small',' '+(p.km===1?'中心から1 km':'中心から0.5 km')+'／'+p.ways.toLocaleString()+'地物／取得 '+new Date(p.savedAt).toLocaleDateString('ja-JP')));
  b.onclick=async()=>{if(request||!confirm(p.name+' の保存地図を削除しますか？'))return;try{await transaction('readwrite',s=>s.delete(p.id));packs=packs.filter(x=>x.id!==p.id);revision++;renderList();hooks?.redraw();say('保存地図を削除しました。');}catch{say('地図を削除できませんでした。');}};
  const jump=node('button','表示',{type:'button'});jump.onclick=()=>{hooks?.focus?.(p);if($('travel-prep-dialog')?.open)$('travel-prep-dialog').close();else $('options')?.close();};
  row.append(body,jump,b);list.append(row);
 }
 updateControls();
}
async function limitedJSON(response){
 if(!response.ok)throw Error('地図提供元が応答できませんでした（HTTP '+response.status+'）。');
 const len=Number(response.headers.get('content-length'));if(len>MAX_RAW)throw Error('地図データが大きすぎます。');
 if(!response.body?.getReader){const s=await response.text();if(s.length>MAX_RAW)throw Error('地図データが大きすぎます。');return JSON.parse(s);}
 const reader=response.body.getReader(),dec=new TextDecoder(),chunks=[];let n=0;
 try{for(;;){const r=await reader.read();if(r.done)break;n+=r.value.byteLength;if(n>MAX_RAW){await reader.cancel();throw Error('地図データが大きすぎます。');}chunks.push(dec.decode(r.value,{stream:true}));}chunks.push(dec.decode());return JSON.parse(chunks.join(''));}
 finally{reader.releaseLock();}
}
async function save(batch=null){
 const result=(ok,status)=>({ok,status});if(request||!ready||unavailable||batch?.signal?.aborted)return result(false,'周辺地図を開始できません。');
 if(!navigator.onLine){say('通信できる場所で保存してください。');return result(false,'周辺地図：オフライン');}
 if(Date.now()-lastRequest<120000){say('地図提供元への負荷を抑えるため、前回の要求から2分以上空けてください。');return result(false,'周辺地図：再取得間隔の制限');}
 const t=target();if(!t){say('保存する場所を選択してください。');return result(false,'周辺地図：保存場所なし');}
 const km=Number($('offline-detail-size').value);let b;try{b=bounds(t.lon,t.lat,km);}catch(e){return say(e.message);}
 const id=t.region+':'+b.join(','),already=packs.some(p=>p.id===id);if(batch&&already&&window.CASTLE_WALK_ROUTE.valid(packs.find(p=>p.id===id)?.walk))return result(true,'周辺地図：保存済み');
 if(!already&&packs.length>=MAX_PACKS)return say('保存上限です。不要な地域を削除してから保存してください。');
 const net=navigator.connection||navigator.webkitConnection||navigator.mozConnection;
 if(net?.type==='cellular')return say('Wi-Fiに接続してから保存してください。');
 if(!batch&&!confirm(t.name+'の中心から東西南北約'+km+' kmの地図を取得します。座標をOverpass APIへ送信し、端末内に保存します。Wi-Fi接続を確認しましたか？'))return result(false,'中止');
 const ac=new AbortController(),externalCancel=()=>ac.abort();batch?.signal?.addEventListener('abort',externalCancel,{once:true});if(batch?.signal?.aborted)ac.abort();request=ac;lastRequest=Date.now();let timeout=setTimeout(()=>ac.abort(),45000);
 updateControls();say('道路・鉄道・建物・水域等を取得中…');batch?.onProgress?.('周辺地図：道路・鉄道・建物等を取得中');
 try{
  const r=await fetch(END,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded;charset=UTF-8'},body:'data='+encodeURIComponent(query(b)),credentials:'omit',signal:ac.signal});
  const raw=await limitedJSON(r);if(ac.signal.aborted)throw Error('取得を中止しました。');
  const compiled=compile(raw),p={id,b,km,region:t.region,name:t.name==='地図中心'?'地図中心 '+t.lat.toFixed(3)+', '+t.lon.toFixed(3):t.name,savedAt:Date.now(),...compiled};
  if(window.CASTLE_WALK_ROUTE.valid(packs.find(x=>x.id===id)?.walk)&&!window.CASTLE_WALK_ROUTE.valid(p.walk))throw Error('新しい経路用道路データを検証できませんでした。既存データを維持します。');
  await transaction('readwrite',s=>s.put(p));packs=[p,...packs.filter(x=>x.id!==id)];revision++;renderList();hooks?.redraw();
  say('保存完了：'+p.ways.toLocaleString()+'地物。機内モードでも表示できます。OSMデータの収録時点：'+(p.sourceDate||'不明')+(window.CASTLE_WALK_ROUTE.valid(p.walk)?'／徒歩案内対応':'／徒歩案内用データ未保存：'+(p.walkError||'対象道路なし')));return result(true,'周辺地図：保存完了');
 }catch(e){say(ac.signal.aborted?'取得を中止しました。保存済み地図は維持されます。':(e.message||'地図を取得できませんでした。')+' 保存済み地図は維持されます。');return result(false,'周辺地図：未取得・中断');}
 finally{batch?.signal?.removeEventListener('abort',externalCancel);clearTimeout(timeout);request=null;updateControls();}
}
function render(v){
 if(!layer)return;
 view={...v,center:[...v.center]};
 if(!v.center.every(Number.isFinite)||!Number.isFinite(v.scale)||v.scale<=0)return;
 if($('options')?.open||$('travel-prep-dialog')?.open)updateControls();
 const live=$('atlas').classList.contains('online-map-active')||$('atlas').classList.contains('eu-vector-active');
 const pad=v.padding||{x:0,y:0},halfW=(v.width/2+pad.x)/v.scale,halfH=(v.height/2+pad.y)/v.scale;
 const west=v.center[0]-halfW,east=v.center[0]+halfW,south=v.center[1]-halfH,north=v.center[1]+halfH;
 const visible=packs.filter(p=>{if(p.region!==v.region)return false;const [w,s,e,n]=box(p);return w<=east&&e>=west&&s<=north&&n>=south;});
 const detail=v.scale>=900;
 const key=revision+'|'+v.region+'|'+detail+'|'+visible.map(p=>p.id).join('|');
 if(signature!==key){
  signature=key;layer.replaceChildren();
  for(const [i,p] of visible.entries()){
   const [w,s,e,n]=box(p),g=svg('g'),id='castle-offline-clip-'+i,rect={x:w,y:s,width:e-w,height:n-s};
   if(detail){
    const cp=svg('clipPath',{id,clipPathUnits:'userSpaceOnUse'});cp.append(svg('rect',rect));const geom=svg('g',{'clip-path':'url(#'+id+')'});
    for(const k of ORDER)if(p.paths[k])geom.append(svg('path',{d:p.paths[k],class:'offline-v-'+k,'vector-effect':'non-scaling-stroke','fill-rule':'evenodd'}));
    g.append(cp,geom);
   }
   // Keep clipping geometry but do not draw saved-area frames.
   if(detail)layer.append(g);
  }
 }
 layer.setAttribute('transform','translate('+(v.width/2-v.center[0]*v.scale)+' '+(v.height/2+v.center[1]*v.scale)+') scale('+v.scale+' '+(-v.scale)+')');
 layer.classList.toggle('offline-v-close',v.scale>=5000);
 layer.setAttribute('visibility',live?'hidden':'visible');
 credit.hidden=live||!visible.length;
 credit.textContent='© OpenStreetMap contributors（保存地図 '+visible.length+'地域）';
 const mode=$('offline-detail-map-state');if(mode){
  mode.hidden=live;
  const s=visible.length?(detail?'保存地図を併用・範囲外は概略':'保存地図あり・拡大で地物表示'):'未保存範囲：概略地図';
  if(mode.textContent!==s)mode.textContent=s;
 }
}
function preview(root,c){
 if(!valid(c?.lon,c?.lat))return false;
 const region=c.group===3||c.region==='eu'?'eu':'jp',p=packs.filter(x=>x.region===region&&x.b[0]<=c.lat&&x.b[2]>=c.lat&&x.b[1]<=c.lon&&x.b[3]>=c.lon).sort((a,b)=>b.savedAt-a.savedAt)[0];
 if(!p)return false;
 const [w,s,e,n]=box(p),width=e-w,height=n-s;
 const map=svg('svg',{viewBox:[w,-n,width,height].join(' '),role:'img','aria-label':c.name+'を含む保存済み周辺地図',class:'guide-offline-map'});
 map.append(svg('rect',{x:w,y:-n,width,height,fill:'#f1f2e9'}));
 const group=svg('g',{transform:'scale(1,-1)'}),colors={green:'#c6d9b9',waterArea:'#b8ddec',building:'#c6bdb0',stream:'#74afcc',minor:'#9c9d96',path:'#8d7556',main:'#686e6a',rail:'#565458'};
 for(const k of ORDER)if(p.paths[k]){const fill=['green','waterArea','building'].includes(k);group.append(svg('path',{d:p.paths[k],fill:fill?colors[k]:'none',stroke:colors[k],'stroke-width':fill ? .5:k==='main'?1.7:1,'vector-effect':'non-scaling-stroke','fill-rule':'evenodd','stroke-linejoin':'round'}));}
 const radius=Math.max(width,height)*.022;group.append(svg('circle',{cx:c.lon,cy:merc(c.lat),r:radius,fill:'#a53f35',stroke:'#fff','stroke-width':2,'vector-effect':'non-scaling-stroke'}));map.append(group);
 root.append(map,node('p','赤い点＝'+c.name+'の収録座標。地図は取得時点の地物で、登城口・通行可否・現況は保証しません。',{class:'guide-note'}),node('small','取得：'+new Date(p.savedAt).toLocaleDateString('ja-JP')+' ／ OSMデータ：'+(p.sourceDate||'不明')));
 root.append(node('a','© OpenStreetMap contributors / ODbL',{href:'https://www.openstreetmap.org/copyright',target:'_blank',rel:'noopener noreferrer'}));
 const api=window.CASTLE_WALK_ROUTE,routePacks=packs.filter(x=>x.region===region&&api.valid(x.walk)),canRoute=routePacks.some(x=>x.b[0]<=c.lat&&x.b[2]>=c.lat&&x.b[1]<=c.lon&&x.b[3]>=c.lon);
 const routeBtn=node('button','現在地から徒歩案内',{type:'button'}),routeStatus=node('p',canRoute?'保存した徒歩道路から検索します。目的地は収録座標で、入口とは限りません。':'経路用道路データが未保存です。この周辺地図を再保存してください。',{role:'status'});routeBtn.disabled=!canRoute||!navigator.geolocation;root.append(routeBtn,routeStatus);
 let watch=null,observer=null,routeLine=null,routeData=null;
 const stop=()=>{if(watch!==null)navigator.geolocation.clearWatch(watch);watch=null;observer?.disconnect();observer=null;document.removeEventListener('visibilitychange',hide);window.removeEventListener('pagehide',stop);routeBtn.textContent='現在地から徒歩案内';};
 const hide=()=>{if(document.hidden)stop();};
 routeBtn.onclick=()=>{if(watch!==null){stop();return;}if(!canRoute)return;const g=api.graph(packs.filter(x=>x.region===region&&api.valid(x.walk)));routeData=null;routeLine?.remove();routeLine=null;
 routeStatus.textContent='現在地を取得中…';routeBtn.textContent='案内停止';
 if(typeof MutationObserver!=='undefined'){observer=new MutationObserver(()=>{if(!routeBtn.isConnected||routeBtn.closest('dialog:not([open])'))stop();});observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['open']});}
 document.addEventListener('visibilitychange',hide);window.addEventListener('pagehide',stop,{once:true});
 watch=navigator.geolocation.watchPosition(pos=>{if(!routeBtn.isConnected){stop();return;}const here=[pos.coords.longitude,pos.coords.latitude];try{if(!routeData){routeData=api.route(here,[c.lon,c.lat],g);routeLine=svg('polyline',{points:routeData.points.map(q=>q[0]+','+merc(q[1])).join(' '),fill:'none',stroke:'#087ed3','stroke-width':4,'vector-effect':'non-scaling-stroke','stroke-linecap':'round','stroke-linejoin':'round'});group.append(routeLine);}
 routeStatus.textContent='道路距離 '+Math.round(routeData.distance)+'m・'+api.guide(routeData.points,here).message+'（GPS精度 ±'+Math.round(pos.coords.accuracy)+'m）';
 }catch(e){routeStatus.textContent=e.message;stop();}},e=>{routeStatus.textContent='現在地を取得できません：'+e.message;stop();},{enableHighAccuracy:true,timeout:15000,maximumAge:5000});};return true;
}
function init(b){
 hooks=b;layer=svg('g',{id:'offline-vector-layer','pointer-events':'none','aria-hidden':'true'});$('atlas').insertBefore(layer,$('online-tiles'));
 credit=node('a','© OpenStreetMap contributors',{id:'offline-detail-credit',href:'https://www.openstreetmap.org/copyright',target:'_blank',rel:'noopener noreferrer'});credit.hidden=true;
 const state=node('span','未保存範囲：概略地図',{id:'offline-detail-map-state'});state.hidden=true;
 $('map-footer').insertBefore(credit,$('scale'));$('map-footer').insertBefore(state,$('scale'));
 panel=node('section',null,{id:'offline-detail-panel',class:'v5-settings'});
 panel.append(node('h3','周辺の詳細地図を保存'),node('p','通信できるときに城や地図中心の周辺を保存。圏外でも道路・鉄道・水域・公園・建物の収録線形を表示します。未収録地物、複合ポリゴン、標高、通行可否、現況を保証しません。保存範囲の外は従来の概略地図です。'));
 const targetSelect=node('select',null,{id:'offline-detail-target','aria-label':'保存場所'});targetSelect.append(node('option','地図中心',{value:'center'}),node('option','選択中の城',{value:'castle',id:'offline-detail-castle'}));
 const size=node('select',null,{id:'offline-detail-size','aria-label':'保存範囲'});size.append(node('option','中心から東西南北0.5 km',{value:'0.5'}),node('option','中心から東西南北1 km',{value:'1'}));
 const down=node('button','この周辺を保存',{id:'offline-detail-download',type:'button',class:'primary'}),cancel=node('button','取得を中止',{id:'offline-detail-cancel',type:'button'});cancel.hidden=true;down.onclick=()=>save();cancel.onclick=()=>request?.abort();targetSelect.onchange=updateControls;
 const row=node('div',null,{class:'actions'});row.append(down,cancel);
 const attribution=node('p','出典：OpenStreetMap contributors / ODbL。個人利用の小範囲をOverpass APIから取得（画像タイルの一括保存ではありません）。');attribution.append(node('a',' ライセンス',{href:'https://www.openstreetmap.org/copyright',target:'_blank',rel:'noopener noreferrer'}));
 panel.append(targetSelect,size,node('p','保存場所を確認中',{id:'offline-detail-location',class:'detail-note'}),row,node('p','保存領域を確認中…',{id:'offline-detail-status',role:'status','aria-live':'polite'}),node('p','0 / 8 地域保存済み',{id:'offline-detail-count'}),node('div',null,{id:'offline-detail-list'}),attribution);
 document.querySelector('.online-map-settings').append(panel);
 button=node('button','地図保存',{id:'offline-detail-open',type:'button'});$('quick-filters').append(button);
 button.hidden=true;button.onclick=()=>{if(hooks?.selected?.()&&!$('offline-detail-castle').disabled)targetSelect.value='castle';else targetSelect.value='center';updateControls();window.CASTLE_SAVE_CENTER?.open('offline-detail-panel');};
 window.addEventListener('online',updateControls);window.addEventListener('offline',()=>{request?.abort();updateControls();});window.addEventListener('pagehide',()=>request?.abort());
 updateControls();load();
}
window.CASTLE_OFFLINE_DETAIL={init,draw:render,saveBatch:options=>save(options),preview,bounds,query,compile,box,validatePack};
})();
