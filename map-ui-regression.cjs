'use strict';
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{pathToFileURL}=require('node:url'),{spawn,spawnSync}=require('node:child_process');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'castle-map-cdp-'));
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function checkMap(){
 const $=id=>document.getElementById(id),check=(x,msg)=>{if(!x)throw Error(msg)},pause=ms=>new Promise(r=>setTimeout(r,ms));
 const zoom=()=>Number($('atlas').dataset.zoom);
 async function settle(){await pause(80);await new Promise(requestAnimationFrame);await pause(40);}
 const near=(a,b)=>Math.abs(a-b)<=Math.max(1e-7,a*1e-6);
 function change(id,v){const n=$(id);n.value=v;n.dispatchEvent(new Event('change',{bubbles:true}));}
 const colorCanvas=document.createElement('canvas');colorCanvas.width=colorCanvas.height=1;const colorCtx=colorCanvas.getContext('2d',{willReadFrequently:true});
 function rgba(s){check(CSS.supports('color',s),'Unexpected color '+s);colorCtx.clearRect(0,0,1,1);colorCtx.fillStyle=s;colorCtx.fillRect(0,0,1,1);return [...colorCtx.getImageData(0,0,1,1).data];}
 const blend=(fg,bg)=>fg.slice(0,3).map((v,i)=>Math.round(v*fg[3]/255+bg[i]*(1-fg[3]/255)));
 const hex=c=>'#'+c.slice(0,3).map(v=>Math.round(v).toString(16).padStart(2,'0')).join('');
 function bg(el){const layers=[];for(let n=el;n;n=n.parentElement){const c=rgba(getComputedStyle(n).backgroundColor);layers.push(c);if(c[3]===255)break;}let out=[255,255,255];for(const c of layers.reverse())out=blend(c,out);return out;}
 function contrast(el,name){check(!!el,name+' missing');const base=bg(el),fg=hex(blend(rgba(getComputedStyle(el).color),base)),b=hex(base),ratio=CASTLE_PREMIUM.contrast(fg,b);check(ratio>=4.49,name+' unreadable: '+fg+' / '+b+' ratio '+ratio);}
 try{
  for(let i=0;i<50&&!zoom();i++)await pause(100);
  check(zoom()>0,'actual app initialized');
  for(let i=0;i<40&&!$('experience-dialog').open&&!localStorage.getItem('castle.experience.v1');i++)await pause(50);if($('experience-dialog').open){$('experience-dialog').querySelector('[data-experience=beginner]').click();}check(localStorage.getItem('castle.experience.v1')==='beginner'||!!localStorage.getItem('castle.experience.v1'),'experience selection persisted');check($('terrain-quick').getAttribute('aria-pressed')==='true','terrain defaults on');
  check(!!document.querySelector('link[href="universal-ui.css"]')&&!!getComputedStyle(document.documentElement).getPropertyValue('--u-font').trim(),'universal interface stylesheet loaded');
  const primary=$('primary-nav');check(primary.querySelectorAll('button').length===5&&['primary-map','primary-search','primary-ai','primary-record','primary-more'].every(id=>primary.contains($(id)))&&!$('primary-learn'),'five primary destinations; former learning tab removed');const navRect=primary.getBoundingClientRect();check(navRect.bottom<=innerHeight+1&&navRect.height>=44,'primary navigation visible');
  // Real DOM integration, including an offline click that cannot request an external iframe.
  const videoHost=document.createElement('div');document.body.append(videoHost);const netDesc=Object.getOwnPropertyDescriptor(navigator,'onLine');try{Object.defineProperty(navigator,'onLine',{configurable:true,value:false});const section=CASTLE_RELATED_VIDEOS.mount(videoHost,{name:'姫路城',area:'兵庫県'},'castle');check(!!section&&!!section.querySelector('.related-youtube-card'),'related video cards mount');check([...section.querySelectorAll('a')].some(a=>a.href.includes('M8YT6BYWHjU')),'verified catalogue link');section.querySelector('.related-youtube-play').click();check(section.textContent.includes('オフラインです')&&!section.querySelector('iframe'),'offline video fallback');}finally{if(netDesc)Object.defineProperty(navigator,'onLine',netDesc);else delete navigator.onLine;videoHost.remove();}
  const navCamera=$('atlas').getAttribute('viewBox');
  $('primary-search').click();check($('list').open,'direct search');check($('list').dataset.primaryScreen==='search','search is a page');check(!$('list').matches(':modal'),'search is nonmodal');check($('explore-scope').value==='jp','primary search includes all Japanese castles');check($('primary-search').getAttribute('aria-current')==='page','search selected');check(primary.getBoundingClientRect().bottom<=innerHeight+1,'bottom bar stays on screen');
  $('primary-record').click();check($('journal').open&&!$('list').open,'one full page at a time');check($('journal').dataset.primaryScreen==='record','record is a page');check($('primary-record').getAttribute('aria-current')==='page','record selected');
  $('primary-map').click();check(!$('journal').open&&$('app').dataset.primaryPage==='map','map restores from record');check($('atlas').getAttribute('viewBox')===navCamera,'page switches preserve map viewBox');
  $('primary-more').click();check($('mode-hub').open,'direct menu');$('mode-prep-feature').click();check($('travel-prep-dialog').open&&!$('mode-hub').open,'featured update destination');
  for(const id of ['offline-panel','shared-map-panel','offline-detail-panel','terrain-panel','v5-storage','castle-bgm-save'])check($('travel-prep-dialog').contains($(id)),id+' is in unified save center');
  check([...$('travel-prep-dialog').querySelectorAll('details')].every(d=>!d.open),'advanced save controls initially collapsed');check($('offline-photo-go').textContent==='まとめて保存'&&$('batch-map-include').checked,'one bulk save includes map');check(typeof CASTLE_NATIONAL_MAP_SAVE==='function'&&typeof CASTLE_TERRAIN.saveBatch==='function'&&typeof CASTLE_OFFLINE_DETAIL.saveBatch==='function','bulk map providers ready');
  // Exercise the real save button with controlled providers; never download the 574 MB archive in CI.
  const savedNet=Object.getOwnPropertyDescriptor(navigator,'onLine'),savedNational=window.CASTLE_NATIONAL_MAP_SAVE,savedTerrain=CASTLE_TERRAIN.saveBatch,savedLocal=CASTLE_OFFLINE_DETAIL.saveBatch;
  const chosen=['offline-photo-include','travel-prep-history-include','batch-map-local','batch-bgm-include'].map(id=>[$(id),$(id).checked]);
  let resolveUpdate,startedMap=false;const delayed=new Promise(r=>resolveUpdate=r);
  const previousSteps=CASTLE_WIKI_LIVE.setTravelInfoSteps(()=>[{id:'update',run:()=>delayed},{id:'research',run:async()=>({ok:true,status:'情報保存済み'})},{id:'sources',run:async()=>({ok:true,status:'出典保存済み'})},{id:'offline-info',run:async()=>({ok:true,status:'資料保存済み'})}]);
  try{
   Object.defineProperty(navigator,'onLine',{configurable:true,value:true});for(const [node] of chosen)node.checked=false;
   window.CASTLE_NATIONAL_MAP_SAVE=async()=>{startedMap=true;return {ok:false,status:'テスト：地図容量不足'};};CASTLE_TERRAIN.saveBatch=async()=>({ok:true,status:'標高保存済み'});
   window.dispatchEvent(new Event('online'));$('offline-photo-go').click();
   for(let i=0;i<80&&!startedMap;i++)await pause(25);check(startedMap,'map saves while app update is pending');check($('offline-photo-go').disabled,'prevent duplicate save');
   resolveUpdate({ok:true,reload:true,version:'99.0.0',status:'新版保存済み'});
   for(let i=0;i<80&&$('offline-photo-panel').dataset.saveState!=='partial';i++)await pause(25);
   check($('offline-photo-panel').dataset.saveState==='partial','failed map never falsely succeeds');check($('bulk-failure-list').textContent.includes('地図容量不足'),'map error visible');check(!$('update-apply').hidden,'verified update can be applied after saving');
  }finally{resolveUpdate({ok:true,status:'終了'});CASTLE_WIKI_LIVE.setTravelInfoSteps(previousSteps);window.CASTLE_NATIONAL_MAP_SAVE=savedNational;CASTLE_TERRAIN.saveBatch=savedTerrain;CASTLE_OFFLINE_DETAIL.saveBatch=savedLocal;for(const [node,value]of chosen){node.checked=value;node.dispatchEvent(new Event('change',{bubbles:true}));}if(savedNet)Object.defineProperty(navigator,'onLine',savedNet);else delete navigator.onLine;window.dispatchEvent(new Event('offline'));$('update-apply').hidden=true;}

  const prep=$('offline-photo-panel'),preset=k=>prep.querySelector('[data-prep-preset="'+k+'"]');
  check($('offline-photo-scope').value==='all'&&$('offline-photo-depth').value==='6'&&$('travel-prep-related').checked&&$('travel-prep-history-include').checked&&$('travel-prep-old-include').checked&&$('travel-prep-maps-include').checked&&preset('full').getAttribute('aria-pressed')==='true','maximum download default');
  // Real browser image decode and render, with a local cache fixture and no external requests.
  const sample=CASTLES.find(c=>c.name==='松本城'),host=document.createElement('div'),cachedImage='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l2QAAAAASUVORK5CYII=',descriptor=Object.getOwnPropertyDescriptor(window,'caches'),originalCaches=window.caches,cacheRecord={id:String(sample.id)+':'+sample.name+':'+(sample.positionQid||sample.qid||'')+':'+sample.area,at:Date.now(),kind:'test fixture',f:{title:'fixture.png',data:cachedImage,src:'https://upload.wikimedia.org/wikipedia/commons/0/00/fixture.png',page:'https://commons.wikimedia.org/wiki/File:fixture.png',license:'CC0',author:'test fixture'}};
  try{Object.defineProperty(window,'caches',{configurable:true,value:{open:async()=>({match:async()=>new Response(JSON.stringify(cacheRecord)),keys:async()=>[]})}});document.body.append(host);CASTLE_WIKI_LIVE.preview(host,sample,{auto:false});let decoded=false;for(let i=0;i<40;i++){const img=host.querySelector('img');if(img?.complete&&img.naturalWidth>0&&host.querySelector('.ed-note')?.textContent.includes('オフライン対応')){decoded=true;break;}await pause(50);}check(decoded,'actual browser decodes stored image');check(host.querySelector('.ed-note').textContent.includes('オフライン対応'),'local image load confirmed');const gallery=document.createElement('div');document.body.append(gallery);try{CASTLE_WIKI_LIVE.mount(gallery,sample,'photos',{auto:false});for(let i=0;i<30&&!gallery.querySelector('.wiki-saved-gallery img');i++)await pause(40);check(!!gallery.querySelector('.wiki-saved-gallery img'),'saved gallery retained separately');}finally{CASTLE_WIKI_LIVE.stop(gallery);gallery.remove();}}finally{CASTLE_WIKI_LIVE.stopPreview(host);host.remove();if(descriptor)Object.defineProperty(window,'caches',descriptor);else{delete window.caches;if(window.caches!==originalCaches)Object.defineProperty(window,'caches',{configurable:true,value:originalCaches});}}
  // Exercise the real acquisition and persistence path with controlled Wikimedia-shaped responses.
  // No external site is required for this repeatable browser regression.
  const liveHost=document.createElement('div'),liveCastle=CASTLES.find(c=>c.name==='弘前城'),qid=liveCastle.positionQid,originalFetch=window.fetch,onlineDescriptor=Object.getOwnPropertyDescriptor(navigator,'onLine'),store=new Map(),requests=[];
  const reply=j=>new Response(JSON.stringify(j),{headers:{'Content-Type':'application/json'}});
  const file='Browser regression fixture.png',fileTitle='File:'+file,fileURL='https://upload.wikimedia.org/wikipedia/commons/0/00/Browser_regression_fixture.png';
  const imageBytes=Uint8Array.from(atob(cachedImage.split(',')[1]),c=>c.charCodeAt(0));
  try{
   check(!!qid,'known non-curated castle identifier');
   Object.defineProperty(navigator,'onLine',{configurable:true,value:true});
   Object.defineProperty(window,'caches',{configurable:true,value:{open:async()=>({match:async k=>store.get(typeof k==='string'?k:k.url)?.clone(),put:async(k,v)=>{store.set(typeof k==='string'?k:k.url,v.clone())},keys:async()=>[...store.keys()].map(url=>({url}))})}});
   window.fetch=async(input,options={})=>{const url=new URL(String(input));requests.push(url.hostname);if(url.hostname==='www.wikidata.org'){return reply({entities:{[qid]:{id:qid,labels:{ja:{value:liveCastle.name}},aliases:{},claims:{P625:[{rank:'normal',mainsnak:{datavalue:{value:{latitude:liveCastle.lat,longitude:liveCastle.lon,globe:'http://www.wikidata.org/entity/Q2'}}}}],P18:[{rank:'normal',mainsnak:{datavalue:{value:file}}}]}}}});}if(url.hostname==='commons.wikimedia.org'){return reply({query:{pages:[{ns:6,title:fileTitle,imageinfo:[{mime:'image/png',width:400,height:400,size:imageBytes.length,thumburl:fileURL,url:fileURL,descriptionurl:'https://commons.wikimedia.org/wiki/File:Browser_regression_fixture.png',extmetadata:{LicenseShortName:{value:'CC0'},Artist:{value:'Test fixture'},LicenseUrl:{value:'https://creativecommons.org/publicdomain/zero/1.0/'}}}]}]}});}if(url.href===fileURL)return new Response(imageBytes,{headers:{'Content-Type':'image/png','Content-Length':String(imageBytes.length)}});throw Error('Unexpected fixture fetch '+url.href);};
   document.body.append(liveHost);CASTLE_WIKI_LIVE.preview(liveHost,liveCastle);
   let saved=false;for(let i=0;i<120;i++){const im=liveHost.querySelector('img');if(im?.src.startsWith('data:image/png;')&&im.complete&&im.naturalWidth>0&&liveHost.querySelector('.ed-note')?.textContent.includes('オフライン対応')){saved=true;break;}await pause(50);}
   check(saved,'acquisition -> verified image metadata -> image bytes -> cache -> browser decode');
   check(requests.includes('www.wikidata.org')&&requests.includes('commons.wikimedia.org')&&requests.includes('upload.wikimedia.org'),'all three image acquisition phases executed');
   check([...store.keys()].some(k=>k.includes('__castle_saved_photo__')),'image persisted by actual photo engine');
   const requestCount=requests.length;Object.defineProperty(navigator,'onLine',{configurable:true,value:false});CASTLE_WIKI_LIVE.stopPreview(liveHost);liveHost.replaceChildren();CASTLE_WIKI_LIVE.preview(liveHost,liveCastle);
   let reopened=false;for(let i=0;i<40;i++){const im=liveHost.querySelector('img');if(im?.complete&&im.naturalWidth>0&&liveHost.querySelector('.ed-note')?.textContent.includes('オフライン対応')){reopened=true;break;}await pause(50);}
   check(reopened&&requests.length===requestCount,'saved image reopens offline without network');
   const referenceHost=document.createElement('div'),referenceSite={...liveCastle,id:'auto-reference-fixture'},refPage=12345,refRev=67890;
   const priorFetch=window.fetch;Object.defineProperty(navigator,'onLine',{configurable:true,value:true});
   let referenceRequests=0;
   window.fetch=async(input,options={})=>{const url=new URL(String(input));if(url.hostname==='www.wikidata.org'){referenceRequests++;return reply({entities:{[qid]:{id:qid,sitelinks:{jawiki:{title:referenceSite.name}}}}});}
    if(url.hostname==='ja.wikipedia.org'){referenceRequests++;if(url.searchParams.get('action')==='parse')return reply({parse:{pageid:refPage,revid:refRev,text:'<p>場所の概要。</p><h2>歴史</h2><p>個別の歴史資料。</p><h2>交通アクセス</h2><p>駅からの参考案内。</p><script>throw 123</script>'}});return reply({query:{pages:[{ns:0,title:referenceSite.name,pageid:refPage,pageprops:{wikibase_item:qid},coordinates:[{lat:referenceSite.lat,lon:referenceSite.lon}],revisions:[{revid:refRev}],extract:'場所の概要。'}]}});}return priorFetch(input,options);};
   try{document.body.append(referenceHost);CASTLE_WIKI_LIVE.mountAutoReference(referenceHost,referenceSite,['traffic']);let ready=false;for(let i=0;i<160;i++){if(referenceHost.textContent.includes('駅からの参考案内。')&&referenceHost.textContent.includes('保存済み参考資料')){ready=true;break;}await pause(50);}check(ready,'visible missing traffic automatically fetched and persisted');check(!referenceHost.textContent.includes('個別の歴史資料。'),'mode-specific text selection');check(referenceRequests>=3,'actual reference lookup and revision fetch executed');const before=referenceRequests;
    referenceHost.remove();const offlineHost=document.createElement('div');document.body.append(offlineHost);Object.defineProperty(navigator,'onLine',{configurable:true,value:false});try{CASTLE_WIKI_LIVE.mountAutoReference(offlineHost,referenceSite,['history']);for(let i=0;i<40&&!offlineHost.textContent.includes('個別の歴史資料。');i++)await pause(50);check(offlineHost.textContent.includes('個別の歴史資料。')&&referenceRequests===before,'reference reused offline across tabs');}finally{offlineHost.remove();}
   }finally{referenceHost.remove();window.fetch=priorFetch;}

  }finally{CASTLE_WIKI_LIVE.stopPreview(liveHost);liveHost.remove();window.fetch=originalFetch;if(onlineDescriptor)Object.defineProperty(navigator,'onLine',onlineDescriptor);else delete navigator.onLine;if(descriptor)Object.defineProperty(window,'caches',descriptor);else{delete window.caches;if(window.caches!==originalCaches)Object.defineProperty(window,'caches',{configurable:true,value:originalCaches});}}
  preset('light').click();check($('offline-photo-depth').value==='1'&&!$('travel-prep-old-include').checked&&!$('travel-prep-history-include').checked,'light preset');
  preset('full').click();check($('offline-photo-depth').value==='6'&&$('travel-prep-old-include').checked&&$('travel-prep-history-include').checked&&$('travel-prep-maps-include').checked,'full preset');
  preset('standard').click();check($('offline-photo-depth').value==='3'&&preset('standard').getAttribute('aria-pressed')==='true','standard preset state');
  $('travel-prep-close').click();check(!$('primary-learn'),'learning tab is replaced; archived lessons remain in the menu');
  $('mode-hub-open').click();$('history-library-open').click();const study=$('history-library-dialog');
  check(study.open&&!$('mode-hub').open,'historical records open independently');
  check(!!study.querySelector('.hl-filter')&&!!study.querySelector('.hl-row'),'historical records remain');
  check(![...study.querySelectorAll('.hl-nav button')].some(x=>x.textContent==='学習室'),'retired classroom absent');
  check(!CASTLE_HISTORY_LIBRARY.openLecture&&!CASTLE_HISTORY_LIBRARY.openPlaylist,'retired lecture APIs absent');
  study.querySelector('.hl-row').click();await settle();check(!!study.querySelector('h2'),'record detail still renders');
  study.close();
  const project=(x,y)=>new DOMPoint(x,180/Math.PI*Math.log(Math.tan(Math.PI/4+y*Math.PI/360)));
  const visits=[['東京都',139.691648,35.689185],['埼玉県',139.647804,35.857771],['長野県',138.180972,36.651282],['滋賀県',135.868588,35.004532],['北海道',141.347449,43.064359],['香川県',134.04297,34.34014]];
  $('reset').click();await settle();const beforePrefZoom=zoom();for(const [name] of visits){const b=[...$('pref-visit-grid').children].find(x=>x.dataset.pref===name);check(!!b,'missing prefecture toggle '+name);b.click();}await settle();
  check($('pref-fill').children.length===visits.length,'visited fill number');for(const [name,x,y] of visits){const p=[...$('pref-fill').children].find(n=>n.dataset.pref===name);check(!!p&&p.isPointInFill(project(x,y)),'actual visited prefecture path '+name);}
  const clip=$('pref-clip-path'),ctx=document.createElement('canvas').getContext('2d'),path=new Path2D(clip.getAttribute('d')),water=project(136.10,35.23),city=project(139.691648,35.689185);check(clip.getAttribute('d').startsWith('M-180,-180L180,-180'),'water-only clip');check(!ctx.isPointInPath(path,water.x,water.y,'evenodd'),'Lake Biwa fill knockout');check(ctx.isPointInPath(path,city.x,city.y,'evenodd'),'Tokyo remains visible');check(near(beforePrefZoom,zoom()),'record registration changed zoom');
  const prefLayer=$('pref-fill'),mapRect=$('atlas').getBoundingClientRect();check(getComputedStyle(prefLayer).display!=='none','national fill actually displayed');
  $('atlas').dispatchEvent(new WheelEvent('wheel',{bubbles:true,cancelable:true,deltaY:-30,clientX:mapRect.x+mapRect.width/2,clientY:mapRect.y+mapRect.height/2}));
  check(getComputedStyle(prefLayer).display==='none','small zoom hides fill immediately');await settle();check(zoom()>beforePrefZoom&&prefLayer.children.length===0,'small zoom clears prefecture geometry');
  $('reset').click();await settle();check(getComputedStyle(prefLayer).display!=='none','national reset restores visible fill');
  $('zoom-in').click();await settle();check(zoom()>beforePrefZoom&&$('pref-fill').children.length===0&&getComputedStyle(prefLayer).display==='none','prefecture fill hidden when zoomed');check(visits.every(([name])=>[...$('pref-visit-grid').children].find(x=>x.dataset.pref===name)?.classList.contains('pref-hit')),'zoom preserves visits');$('reset').click();await settle();check($('pref-fill').children.length===visits.length,'nationwide view restores prefecture fill');
  for(const [name] of visits)[...$('pref-visit-grid').children].find(x=>x.dataset.pref===name).click();await settle();check($('pref-fill').children.length===0,'unregister clears fill');
  const motion=$('pref-motionEffects');check(!!motion,'motion toggle exists');motion.checked=false;motion.dispatchEvent(new Event('change'));check(document.documentElement.dataset.motionEffects==='off','motion setting applied');check(!CASTLE_VISUAL.enabled(),'motion API disabled');CASTLE_VISUAL.stamp('テスト');check(!document.querySelector('.castle-visit-seal'),'no decorative overlay in reduced mode');motion.checked=true;motion.dispatchEvent(new Event('change'));check($('castle-selection-halo').getAttribute('pointer-events')==='none','halo never intercepts gestures');

  $('rail-explorer-open').click();check($('rail-dialog').open,'station to castle dialog');$('rail-station-query').value='松本駅';$('rail-station-query').dispatchEvent(new Event('input'));check($('rail-station-list').textContent.includes('松本駅'),'station search');$('rail-station-list').querySelector('button').click();check($('rail-station-result').textContent.includes('松本城'),'station finds castle');$('rail-station-result').querySelector('button').click();await settle();check(!$('rail-dialog').open,'station map focus closes dialog');check($('rail-layer-toggle').getAttribute('aria-pressed')==='true','station layer activated');check($('rail-stations-layer').children.length>0,'station viewport rendered');$('rail-layer-toggle').click();await settle();check($('rail-stations-layer').children.length===0,'station layer off');$('reset').click();await settle();

  // No real location or permission prompt in tests; simulate browser geolocation.
  let geoCalls=0,geoClear=0,geoSuccess,geoFail;const originalGeo=Object.getOwnPropertyDescriptor(navigator,'geolocation');Object.defineProperty(navigator,'geolocation',{configurable:true,value:{watchPosition(ok,err){geoCalls++;geoSuccess=ok;geoFail=err;return 42;},clearWatch(id){if(id===42)geoClear++;}}});
  check(geoCalls===0,'no location until requested');$('current-location').click();check(geoCalls===1,'explicit watch start');geoSuccess({coords:{latitude:35.68,longitude:139.76,accuracy:35}});await settle();check($('current-location-layer').querySelectorAll('circle').length===3,'current location marker and accuracy radius');check($('current-location').getAttribute('aria-pressed')==='true','location active');check($('current-location-status').textContent.includes('35m'),'accuracy shown');$('current-location').click();await settle();check(geoClear===1&&$('current-location-layer').children.length===0,'location stop clears marker');geoSuccess({coords:{latitude:35.68,longitude:139.76,accuracy:35}});await settle();check($('current-location-layer').children.length===0,'late location ignored');$('current-location').click();geoFail({code:1});await settle();check($('current-location').getAttribute('aria-pressed')==='false','permission denial resets location state');if(originalGeo)Object.defineProperty(navigator,'geolocation',originalGeo);else delete navigator.geolocation;
  $('reset').click();await settle();const initial=zoom();
  check($('map-display-tools').hidden,'map tools initially collapsed');$('map-tools-toggle').click();check(!$('map-display-tools').hidden,'map tools expand');$('map-tools-toggle').click();check($('map-display-tools').hidden,'map tools collapse');
  $('mode-hub-open').click();check($('mode-hub').open,'mode hub opens from header');check($('mode-hub-open').getAttribute('aria-expanded')==='true','mode hub expanded state');
  for(const id of ['mode-map','mode-castle-list','museum-open','rail-explorer-open','vc-open','info-sync-quick','history-atlas-open','people-open','daily-open','journal-open','castle-game-open'])check($('mode-hub').contains($(id)),'mode grouped: '+id);
  $('mode-map').click();check(!$('mode-hub').open,'map mode closes hub');
  $('mode-hub-open').click();$('mode-castle-list').click();check(!$('mode-hub').open&&$('list').open,'mode opens castle list directly');$('list').close();
  $('mode-hub-open').click();$('people-open').click();check(!$('mode-hub').open&&$('people-dialog').open,'mode opens people directly');$('people-dialog').close();
  $('mode-hub-open').click();$('history-atlas-open').click();check(!$('mode-hub').open&&$('history-atlas-dialog').open,'history mode opens independently of notebook');$('history-atlas-dialog').close();
  $('mode-hub-open').click();$('vc-open').click();check(!$('mode-hub').open&&$('visit-compare').open,'comparison mode opens directly');$('visit-compare').close();
  check(!$('app').querySelector('header #info-sync-quick'),'prep launcher removed from header');$('mode-hub-open').click();check($('info-sync-quick').querySelector('.mode-copy'),'prep card content retained');$('info-sync-quick').click();check(!$('mode-hub').open&&$('travel-prep-dialog').open,'prep opens dedicated dialog');$('travel-prep-close').click();check(!$('travel-prep-dialog').open,'prep closes');$('settings').click();check($('options').querySelectorAll('.universal-settings-group').length===7&&[...$('options').querySelectorAll('.universal-settings-group')].every(d=>!d.open),'settings grouped and collapsed');document.querySelector('[data-jump=filter-panel]').click();check($('filter-panel').closest('details').open,'settings filter jump opens section');$('travel-prep-settings').click();check(!$('options').open&&$('travel-prep-dialog').open,'settings opens prep directly');$('travel-prep-close').click();await pause(40);check($('options').open,'prep returns to settings');$('options').close();
  
  const input=$('query');input.value='五稜郭';input.dispatchEvent(new Event('input',{bubbles:true}));check(!$('search-results').hidden&&$('search-results').querySelector('.result b')?.textContent==='五稜郭','exact castle first');
  $('search-results').querySelector('.map-search-head button').click();check($('search-results').hidden&&input.value==='五稜郭','close search preserves query');$('map-search-clear').click();check(!input.value&&$('search-results').hidden,'clear search');input.blur();
  $('list-open').click();check($('list').open,'explorer opens');check($('explore-scope').value==='map','explorer preserves map scope');
  $('explore-scope').value='jp';$('explore-scope').dispatchEvent(new Event('change'));
  const eq=$('explore-search');eq.value='五稜郭';eq.dispatchEvent(new Event('input'));check($('list-items').querySelector('.explore-main b')?.textContent==='五稜郭','explorer matches castle name');
  check($('list-items').scrollWidth<=$('list-items').clientWidth+3,'explorer rows fit screen');
  eq.value='高崎城';eq.dispatchEvent(new Event('input'));check([...$('list-items').querySelectorAll('.explore-main b')].some(b=>b.textContent==='高崎城'),'extra castles searchable');
  $('explore-unvisited').click();check($('explore-status').value==='new','one tap unvisited filter');
  $('explore-reset').click();check(!$('explore-search').value&&$('explore-status').value==='all','explorer reset');$('list').close();

  const z=$('zoom-out'),r=z.getBoundingClientRect();
  check(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)===z,'zoom-out hit target is covered');
  z.click();await settle();check(zoom()<initial,'zoom out decreases scale');
  const first=zoom();z.click();await settle();check(zoom()<first,'second zoom out');
  for(let i=0;i<12;i++){z.click();await settle();}
  check(z.disabled,'minimum zoom indicated');const min=zoom();$('zoom-in').click();await settle();check(zoom()>min,'zoom in from minimum');
  $('reset').click();await settle();const normal=zoom();
  // National overview: secondary points remain visible but subdued when enabled.
  if(!CASTLE_PREMIUM.isExtraVisible())$('premium-extra-toggle').click();await settle();
  const overviewExtra=document.querySelector('#premium-pins .premium-pin:not(.selected)');check(!!overviewExtra,'national overview retains enabled extra castles');check(Number(overviewExtra.getAttribute('opacity'))<=.36,'national extra castles subdued');
  const overviewMuseum=document.querySelector('#museum-pins .museum-pin');check(!!overviewMuseum&&Number(overviewMuseum.getAttribute('opacity'))<=.36,'national historic facilities subdued');
  check([...document.querySelectorAll('#pins .pin,#pins .cluster-pin')].every(n=>!n.hasAttribute('opacity')||Number(n.getAttribute('opacity'))===1),'designated castles remain opaque');
  for(let i=0;i<8&&zoom()/normal<3.6;i++){$('zoom-in').click();await settle();}
  const zoomedExtra=document.querySelector('#premium-pins .premium-pin:not(.selected)');if(zoomedExtra)check(Number(zoomedExtra.getAttribute('opacity'))===1,'extra castles regain full opacity at local zoom');
  $('reset').click();await settle();
  const pin=document.querySelector('#pins .pin');check(!!pin,'pin exists');
  const layers=[...$('atlas').children].map(n=>n.id);check(layers.indexOf('museum-pins')<layers.indexOf('premium-pins')&&layers.indexOf('premium-pins')<layers.indexOf('pins'),'designated castle layer above all facilities and extra castles');pin.dispatchEvent(new MouseEvent('click',{bubbles:true,detail:0}));await settle();
  check(near(normal,zoom()),'pin selection changed zoom '+normal+' -> '+zoom());check($('castle-selection-halo').getAttribute('visibility')==='visible','selected castle halo visible');
  $('detail-open').click();await settle();check($('detail').open,'detail opens');check($('detail').querySelector('.guide-overview-photo'),'overview photograph area');const jumps=$('detail').querySelectorAll('.guide-purpose-grid button');check(jumps.length===6&&[...jumps].map(x=>x.querySelector('strong')?.textContent).join('|')==='城郭図・地図|遺構・見どころ|資料館|歴史を読む|写真・昔と今|訪問記録','six current detailed destinations');check($('detail').querySelector('.dialog-title').contains($('detail-quick-visit')),'visit action is in title');check(!!$('detail').querySelector('.visit-live-auto'),'live visit panel mounts on detail');$('detail').querySelector('.detail-secondary-action').click();check($('detail').querySelector('.guide-nav [data-tab=traffic]').getAttribute('aria-selected')==='true','overview link goes to transport');$('detail').close();await settle();check(near(normal,zoom()),'detail close changed zoom');
  const savedDaily=CASTLE_DAILY.detail;
  try{
   CASTLE_DAILY.detail=()=>{throw Error('intentional optional detail failure');};
   $('detail-open').click();await settle();check($('detail').open,'detail opens when optional daily module fails');
   check($('detail').querySelector('.detail-recovery-status'),'visible recovery action');
   CASTLE_DAILY.detail=savedDaily;
   $('detail').querySelector('.detail-recovery-status button').click();await settle();
   check($('detail').open&&!$('detail').querySelector('.detail-recovery-status'),'detail retry recovers without closing');
   $('detail').close();await settle();
  }finally{CASTLE_DAILY.detail=savedDaily;if($('detail').open)$('detail').close();}

  if(!CASTLE_PREMIUM.isExtraVisible())$('premium-extra-toggle').click();await settle();const extraZoom=zoom();CASTLE_PREMIUM.detail(CASTLE_PREMIUM_DATA[0]);await settle();check(near(extraZoom,zoom()),'additional castle selection changed zoom');$('premium-castle-detail').close();
  $('clear').click();await settle();$('reset').click();await settle();
  if(CASTLE_PREMIUM.isExtraVisible())$('premium-extra-toggle').click();await settle();
  const wanted=CASTLE_PREMIUM_DATA[0],beforeExtra=zoom();input.value=wanted.name;input.dispatchEvent(new Event('input',{bubbles:true}));const extraResult=[...$('search-results').querySelectorAll('.result')].find(b=>b.querySelector('b')?.textContent===wanted.name&&b.textContent.includes('追加城郭'));check(!!extraResult,'search additional castle while layer off');extraResult.click();await settle();check($('premium-castle-detail').open,'additional castle opens');$('premium-castle-detail').close();await settle();check($('selected-name').textContent===wanted.name,'selection remains while layer off');check(near(beforeExtra,zoom()),'extra search changed zoom');check(!!document.querySelector('.premium-pin.selected'),'selected extra marker visible');check(Number(document.querySelector('.premium-pin.selected').getAttribute('opacity'))===1,'selected secondary marker is fully opaque');$('clear').click();
  const clusterPref=$('pref-cluster');clusterPref.checked=true;clusterPref.dispatchEvent(new Event('change',{bubbles:true}));$('reset').click();await settle();
  const cluster=document.querySelector('#pins .cluster-pin');check(!!cluster,'cluster exists');const clusterScale=zoom();cluster.dispatchEvent(new MouseEvent('click',{bubbles:true,detail:0}));check($('map-choice').open,'cluster opens chooser');check($('map-choice-list').children.length>1,'cluster shows multiple castles');check(near(clusterScale,zoom()),'cluster opened without zoom');$('map-choice-list').firstElementChild.click();await settle();check(!$('map-choice').open&&near(clusterScale,zoom()),'choose from cluster without zoom');$('clear').click();clusterPref.checked=false;clusterPref.dispatchEvent(new Event('change',{bubbles:true}));$('reset').click();await settle();
  const atlas=$('atlas'),rect=atlas.getBoundingClientRect(),x=rect.left+rect.width*.45,y=rect.top+rect.height*.6;
  const pointer=(type,id,px,primary)=>atlas.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerId:id,pointerType:'touch',isPrimary:primary,clientX:px,clientY:y,buttons:type==='pointerup'?0:1,button:0}));
  const pre=zoom();pointer('pointerdown',31,x-60,true);pointer('pointerdown',32,x+60,false);pointer('pointermove',31,x-30,true);pointer('pointermove',32,x+30,false);await settle();check(zoom()<pre*.8,'pinch in failed to shrink');
  const shrunk=zoom();pointer('pointermove',32,x+50,false);await settle();check(zoom()>shrunk,'reverse pinch failed');pointer('pointerup',31,x-30,true);pointer('pointerup',32,x+50,false);
  $('full-map').click();await settle();const full=$('zoom-out').getBoundingClientRect();check(document.elementFromPoint(full.left+full.width/2,full.top+full.height/2)===$('zoom-out'),'full map zoom target covered');$('full-map').click();await settle();
  for(const theme of ['default','scroll','ink','night','forest','sakura'])for(const custom of [null,'#111111','#ffffff','#777777','#edc4c9','#253f95']){
   const p=CASTLE_PREMIUM.palette(theme,custom);
   for(const base of [p.paper,p.surface])for(const fg of [p.ink,p.muted,p.accent,p.warning])check(CASTLE_PREMIUM.contrast(fg,base)>=4.49,'palette '+theme+' '+custom);
   check(CASTLE_PREMIUM.contrast(p.onAccent,p.accent)>=4.49,'accent text '+theme);
  }
  for(const theme of ['default','night','scroll','ink','forest','sakura']){
   change('theme-mode','dark');change('premium-theme',theme);await settle();
   contrast($('zoom-in'),theme+' zoom');contrast(document.querySelector('.regions button[aria-pressed=true]'),theme+' region');contrast($('query'),theme+' search');
   const c=CASTLES[1];CASTLE_GUIDE.mount(c);$('detail').showModal();
   CASTLE_GUIDE.selectTab('museum');await settle();
   contrast(document.querySelector('#detail .guide-nav button[aria-selected=true]'),theme+' selected tab');
   const card=document.querySelector('#detail .guide-museum h4');if(card)contrast(card,theme+' facility name');$('detail').close();
   CASTLE_PEOPLE.open('アイヌの人々');await settle();contrast($('people-title'),theme+' dictionary');$('people-dialog').close();
  }
  change('premium-background','custom');change('premium-background-color','#101010');await settle();contrast($('zoom-in'),'custom dark zoom');contrast(document.querySelector('.regions button[aria-pressed=false]'),'custom dark inactive region');
  change('premium-background-color','#f5efb0');await settle();contrast($('query'),'custom light search');
  return {ok:true,width:innerWidth};
 }catch(e){return {ok:false,width:innerWidth,error:String(e.stack||e)};}
}

async function checkCompact(){
 const $=id=>document.getElementById(id),wait=()=>new Promise(r=>setTimeout(r,180)),check=(x,msg)=>{if(!x)throw Error(msg)},zoom=()=>+ $('atlas').dataset.zoom;
 const visible=id=>{const el=$(id),r=el.getBoundingClientRect();return r.width>0&&r.height>0&&r.left>=-1&&r.right<=innerWidth+1&&r.top>=-1&&r.bottom<=innerHeight+1&&document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)===el;};
 try{
  $('clear').click();$('reset').click();await wait();check($('maparea').getBoundingClientRect().height>=100,'usable map height');
  for(const id of ['zoom-in','zoom-out','reset','full-map'])check(visible(id),id+' clipped');
  const z=zoom();$('zoom-out').click();await wait();check(zoom()<z,'compact zoom out');$('reset').click();await wait();
  const pin=document.querySelector('#pins .pin');check(!!pin,'compact castle pins');pin.dispatchEvent(new MouseEvent('click',{bubbles:true,detail:0}));await wait();check(visible('zoom-out'),'selected zoom control uncovered');
  $('full-map').click();await wait();for(const id of ['zoom-in','zoom-out','reset','full-map','full-mode-hub-open','full-region'])check(visible(id),'full '+id+' clipped');
  check(visible('full-mode-hub-open'),'full map mode launcher visible');check($('full-mode-hub-open').parentElement.classList.contains('controls'),'mode reuses map controls');check(!visible('full-settings'),'settings no longer occupies map area');$('full-mode-hub-open').click();check($('mode-hub').open,'mode hub opens from full map');check(visible('full-settings'),'settings reachable inside mode hub');$('full-settings').click();check(!$('mode-hub').open&&$('options').open,'settings opens from mode hub');$('options').close();$('full-mode-hub-open').click();$('mode-hub-close').click();check(!$('mode-hub').open,'full map mode hub closes');
  const hide=$('pref-hideSearchFull');hide.checked=true;hide.dispatchEvent(new Event('change',{bubbles:true}));await wait();check(visible('full-search'),'search reachable when hidden in full map');$('full-search').click();await wait();check($('query').getBoundingClientRect().height>0,'search can be restored');$('full-search').click();hide.checked=false;hide.dispatchEvent(new Event('change',{bubbles:true}));$('full-map').click();$('clear').click();await wait();
  check(document.documentElement.scrollWidth<=innerWidth+1,'horizontal overflow');return {ok:true,width:innerWidth,height:innerHeight};
 }catch(e){return {ok:false,width:innerWidth,height:innerHeight,error:String(e.stack||e)};}
}

// Exercise the live app in desktop, ultrawide, portrait, and resized windows.
async function checkResponsiveRatio(){
 const $=id=>document.getElementById(id),check=(x,m)=>{if(!x)throw Error(m)},settle=()=>new Promise(r=>setTimeout(r,140));
 const bounds=(n,m)=>{const r=n.getBoundingClientRect();check(r.width>0&&r.height>0&&r.left>=-2&&r.top>=-2&&r.right<=innerWidth+2&&r.bottom<=innerHeight+2,m+' outside viewport '+JSON.stringify(r.toJSON()));return r};
 try{
  $('primary-map').click();await settle();
  const nav=$('primary-nav'),checkNav=()=>{const bar=bounds(nav,'primary navigation');for(const b of nav.querySelectorAll('button')){const r=bounds(b,b.id);check(r.width>=36&&r.height>=32&&r.top>=bar.top-2&&r.bottom<=bar.bottom+2,b.id+' clipped or undersized');const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);check(hit===b||b.contains(hit),b.id+' is covered by '+(hit?.id||hit?.tagName||'none')+'; open dialogs: '+[...document.querySelectorAll('dialog[open]')].map(d=>d.id).join(','));}return bar;};
  checkNav();check($('maparea').getBoundingClientRect().height>=Math.min(100,innerHeight/3),'map has no usable space');
  for(const [button,screen] of [['primary-search','list'],['primary-ai','ai-trip-dialog'],['primary-record','journal'],['primary-more','mode-hub']]){
   $(button).click();await settle();const d=$(screen);check(d.open&&!d.matches(':modal'),screen+' not a primary page');
   const r=bounds(d,screen),bar=checkNav();check(Math.abs(r.width-innerWidth)<=2,screen+' not filling available width: '+JSON.stringify(r.toJSON()));check(r.bottom<=bar.top+2,screen+' overlaps navigation');
   check(d.scrollWidth<=d.clientWidth+3,screen+' horizontal overflow');
  }
  $('primary-map').click();await settle();checkNav();
  const d=$('detail');$('detail-title').textContent=CASTLES[0].name;CASTLE_GUIDE.mount(CASTLES[0]);if(!d.open)d.showModal();await settle();
  bounds(d,'castle detail');const sc=d.querySelector('.guide-scroll');check(sc.clientHeight>=Math.min(80,innerHeight/5)&&sc.clientWidth>0,'detail reader squeezed');
  for(const k of ['overview','traffic','hist','record']){CASTLE_GUIDE.selectTab(k);await settle();check(sc.scrollWidth<=sc.clientWidth+3,k+' detail horizontal overflow');bounds(d.querySelector('.guide-nav'),'detail tabs');}
  if(innerWidth>=800&&innerHeight>=500)check(d.getBoundingClientRect().width>=innerWidth-52,'desktop detail should use available width');
  d.close();await settle();check(document.documentElement.scrollWidth<=innerWidth+2,'page horizontal overflow');
  return {ok:true,width:innerWidth,height:innerHeight};
 }catch(e){return {ok:false,width:innerWidth,height:innerHeight,error:String(e.stack||e)};}
}

async function checkUpdateRoute(){
 const $=id=>document.getElementById(id),check=(x,msg)=>{if(!x)throw Error(msg)};
 const banner=$('startup-update'),go=$('startup-update-go'),other=$('update-check'),previous=banner.hidden,net=Object.getOwnPropertyDescriptor(navigator,'onLine');
 let interrupted=0;const listener=()=>interrupted++;
 try{
  $('primary-map').click();banner.hidden=false;
  check(go.tagName==='A'&&other.tagName==='A','update links need a native fallback');
  for(const link of [go,other])check(link.getAttribute('href')==='./recover.html?start=1'&&!link.hasAttribute('disabled'),'direct app-only recovery route');
  const r=go.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
  check(r.width>0&&r.height>0&&(hit===go||go.contains(hit)),'visible update link covered');
  Object.defineProperty(navigator,'onLine',{configurable:true,value:true});
  window.addEventListener('castle-prepare-app-update',listener);go.addEventListener('click',e=>e.preventDefault(),{once:true});go.click();
  check(interrupted===1,'update must stop current bulk work');
  return {ok:true};
 }catch(e){return {ok:false,error:String(e.stack||e)};}
 finally{window.removeEventListener('castle-prepare-app-update',listener);banner.hidden=previous;if(net)Object.defineProperty(navigator,'onLine',net);else delete navigator.onLine;}
}
async function main(){
 const chrome=process.env.CHROME_BIN||['google-chrome','chromium','chromium-browser'].find(c=>spawnSync(c,['--version'],{stdio:'ignore'}).status===0);if(!chrome)throw Error('Chromium not installed');
 if(typeof WebSocket==='undefined')throw Error('Node 22+ WebSocket required');
 const profile=path.join(dir,'profile'),browser=spawn(chrome,['--headless=new','--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--allow-file-access-from-files','--disable-background-networking','--disable-background-timer-throttling','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:['ignore','ignore','pipe']});
 let stderr='',ws=null;const errors=[];browser.stderr.on('data',d=>{stderr=(stderr+d).slice(-6000)});
 try{
  let port;for(let i=0;i<100;i++){try{port=Number(fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split('\n')[0]);if(port)break}catch{}await delay(100);}
  if(!port)throw Error('Chrome debug port unavailable: '+stderr);
  const targets=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json(),target=targets.find(x=>x.type==='page');
  ws=new WebSocket(target.webSocketDebuggerUrl);await new Promise((resolve,reject)=>{ws.addEventListener('open',resolve,{once:true});ws.addEventListener('error',reject,{once:true})});
  let id=0;const pending=new Map();
  ws.addEventListener('message',e=>{const msg=JSON.parse(e.data);if(msg.id&&pending.has(msg.id)){const x=pending.get(msg.id);pending.delete(msg.id);clearTimeout(x.timer);if(msg.error)x.reject(Error(JSON.stringify(msg.error)));else x.resolve(msg.result);}else if(msg.method==='Runtime.exceptionThrown'){const d=msg.params.exceptionDetails;errors.push(d.exception?.description||d.text);}});
  const call=(method,params={},timeout=15000)=>new Promise((resolve,reject)=>{const n=++id,timer=setTimeout(()=>{pending.delete(n);reject(Error(method+' timeout'));},timeout);pending.set(n,{resolve,reject,timer});ws.send(JSON.stringify({id:n,method,params}));});
  await call('Page.enable');await call('Runtime.enable');
  await call('Emulation.setDeviceMetricsOverride',{width:390,height:740,deviceScaleFactor:1,mobile:true,screenWidth:390,screenHeight:740});
  await call('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
  await call('Page.addScriptToEvaluateOnNewDocument',{source:'try{localStorage.clear()}catch{};Object.defineProperty(navigator,"onLine",{configurable:true,value:false});window.confirm=()=>true;'});
  await call('Page.navigate',{url:pathToFileURL(path.join(__dirname,'index.html')).href});
  const evaluate=async(expression,awaitPromise=false,timeout=15000)=>{const r=await call('Runtime.evaluate',{expression,awaitPromise,returnByValue:true},timeout);if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result?.value;};
  let ready=false;for(let i=0;i<100;i++){try{ready=await evaluate('document.readyState==="complete" && !!document.querySelector("#atlas")?.dataset.zoom');if(ready)break;}catch{}await delay(100);}
  if(!ready)throw Error('Actual app did not initialize: '+errors.join('\n')+'\n'+stderr);
  const ratioOnly=process.env.CASTLE_RATIO_ONLY==='1';
  if(!ratioOnly){
  const r=await evaluate('('+checkMap.toString()+')()',true,45000);if(!r?.ok||r.width!==390)throw Error(JSON.stringify(r)+'\n'+errors.join('\n'));
  console.log('PASS: actual app at 390px: zoom, selection, search, overlapping castle chooser, hidden extra layer, themes');
  for(const [width,height] of [[320,568],[740,390],[768,900]]){
    await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:true,screenWidth:width,screenHeight:height});
    await delay(300);const c=await evaluate('('+checkCompact.toString()+')()',true,18000);if(!c?.ok)throw Error(JSON.stringify(c)+'\n'+errors.join('\n'));console.log('PASS: compact map '+width+'x'+height+' controls and search');
  }
  }
  if(ratioOnly){
  await evaluate(`(async()=>{const d=document.getElementById('experience-dialog');for(let i=0;i<60&&!d.open&&!localStorage.getItem('castle.experience.v1');i++)await new Promise(r=>setTimeout(r,50));if(d.open)d.querySelector('[data-experience=beginner]').click();if(!localStorage.getItem('castle.experience.v1')||d.open)throw Error('Experience onboarding did not finish');await new Promise(r=>setTimeout(r,100));})()`,true,10000);
  await call('Emulation.setTouchEmulationEnabled',{enabled:false});
  for(const [width,height] of [[240,480],[280,560],[320,568],[390,844],[430,932],[480,320],[540,1000],[740,390],[600,900],[768,1024],[800,600],[900,1600],[1024,768],[1024,360],[1280,800],[1366,768],[1440,900],[1512,982],[1920,1080],[2160,3840],[2560,720],[3440,1440],[3840,2160],[5120,1440],[7680,1080],[1200,320]]){
    await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false,screenWidth:width,screenHeight:height});
    await delay(250);const c=await evaluate('('+checkResponsiveRatio.toString()+')()',true,20000);
    if(!c?.ok)throw Error(JSON.stringify(c)+'\n'+errors.join('\n'));
    console.log('PASS: responsive navigation and detail '+width+'x'+height);
  }
  await call('Emulation.setDeviceMetricsOverride',{width:390,height:740,deviceScaleFactor:1,mobile:false,screenWidth:390,screenHeight:740});
  await delay(250);
  const updateResult=await evaluate('('+checkUpdateRoute.toString()+')()',true,10000);if(!updateResult?.ok)throw Error(JSON.stringify(updateResult));console.log('PASS: native update routes and cancel event');
  }
 }finally{ws?.close();browser.kill();await delay(400);fs.rmSync(dir,{recursive:true,force:true});}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
