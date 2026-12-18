'use strict';
(()=>{
 const URL_REMOTE='https://raw.githubusercontent.com/NotBluetooth/castle-map-300/main/source-refresh.json';
 const KEY='castle-source-observations:'+new URL('./',location.href).href;
 const limit=5000000, interval=6*60*60*1000, states=['baseline','unchanged','changed','unavailable','link_only'];
 const labels={baseline:'初回取得',unchanged:'前回から変化なし',changed:'変更を検出',unavailable:'取得できず',link_only:'公式リンク・手動確認専用'};
 const kinds={history:'歴史',museum:'資料館',access:'アクセス',timetable:'時刻表',official:'関連公式案内'};
 const $=id=>document.getElementById(id), el=(tag,t)=>{const x=document.createElement(tag);if(t!=null)x.textContent=t;return x};
 const date=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(s)&&Number.isFinite(Date.parse(s));
 const short=(s,max=300)=>typeof s==='string'&&s.length<=max;
 const safe=u=>{try{const v=new URL(u);return short(u,1600)&&v.protocol==='https:'&&!v.username&&!v.password&&!v.port}catch{return false}};
 const object=x=>x&&typeof x==='object'&&!Array.isArray(x);
 const arr=(v,max,test)=>Array.isArray(v)&&v.length<=max&&v.every(test);
 const fact=f=>object(f)&&short(f.name,200)&&(!f.address||short(f.address))&&(!f.openingHours||arr(f.openingHours,14,x=>short(x,100)))&&(!f.openingHoursSpecification||arr(f.openingHoursSpecification,14,x=>object(x)&&Object.entries(x).every(([k,v])=>['dayOfWeek','opens','closes','validFrom','validThrough'].includes(k)&&(short(v,100)||arr(v,7,z=>short(z,100))))));
 const candidate=d=>object(d)&&['museum','access','timetable','walking'].includes(d.kind)&&safe(d.url)&&safe(d.from)&&short(d.label,160)&&states.includes(d.state)&&(!d.lastSuccess||date(d.lastSuccess))&&(d.kind!=='walking'||Number.isInteger(d.minutes)&&d.minutes>=1&&d.minutes<=300);
 const nearKinds={rail:'駅',bus:'バス停',ferry:'船のりば',museum:'資料館候補',visitor:'案内所候補'};
 const nearValid=v=>object(v)&&['ok','unavailable','not-yet'].includes(v.state)&&(!v.checkedAt||date(v.checkedAt))&&(!v.lastSuccess||date(v.lastSuccess))&&Array.isArray(v.position)&&v.position.length<=2&&v.position.every(Number.isFinite)&&arr(v.items,15,x=>object(x)&&Object.hasOwn(nearKinds,x.kind)&&short(x.name,160)&&Number.isFinite(x.km)&&x.km>=0&&x.km<=5&&typeof x.url==='string'&&/^https:\/\/www\.openstreetmap\.org\/(node|way|relation)\/\d+$/.test(x.url));
 const knownIds=()=>new Set([...(window.CASTLES||[]),...(window.CASTLE_PREMIUM_DATA||[])].map(c=>String(c.id)));
 function valid(x){const ids=knownIds();return object(x)&&x.schema===1&&short(x.version,24)&&/^\d+\.\d+\.\d+$/.test(x.version)&&date(x.checkedAt)&&Date.parse(x.checkedAt)<=Date.now()+300000&&object(x.castles)&&ids.size>=383&&Object.keys(x.castles).length===ids.size&&Object.entries(x.castles).every(([id,v])=>ids.has(id)&&object(v)&&(!v.nearby||nearValid(v.nearby))&&(!v.discoveries||arr(v.discoveries,12,candidate))&&arr(v.links,160,s=>object(s)&&safe(s.url)&&states.includes(s.state)&&date(s.checkedAt)&&(!s.lastSuccess||date(s.lastSuccess))&&(!s.changedAt||date(s.changedAt))&&arr(s.kinds,5,k=>Object.hasOwn(kinds,k))&&arr(s.facts,10,fact)))&&object(x.totals)&&states.every(k=>k==='link_only'&&x.totals[k]==null||Number.isInteger(x.totals[k])&&x.totals[k]>=0&&x.totals[k]<=10000)}
 let snapshot=null,busy=false,last=0,version='',status='自動収集結果はまだ取得していません。',activePanel=null;
 function mode(){return $('info-sync-mode')?.value||'auto'}
 function network(){if(navigator.onLine===false)return 'offline';const c=navigator.connection||navigator.mozConnection||navigator.webkitConnection;if(c?.saveData||c?.type==='cellular'||['slow-2g','2g'].includes(c?.effectiveType))return 'metered';return c?.type==='wifi'||c?.type==='ethernet'?'wifi':'unknown';}
 function pretty(t){return date(t)?new Date(t).toLocaleString('ja-JP'):'未取得';}
 function paint(){const root=$('source-refresh-status');if(root){root.textContent=status;const b=$('source-refresh-now');if(b)b.disabled=busy;const info=$('source-refresh-summary');if(info){info.replaceChildren();if(snapshot){const t=snapshot.totals;info.append(el('p','収集日時：'+pretty(snapshot.checkedAt)+' ／ 対象版 '+snapshot.version+(snapshot.version!==version?'（現在のアプリ版と異なります）':'')),el('p',`出典ページ：初回 ${t.baseline}・変化なし ${t.unchanged}・変更 ${t.changed}・取得失敗 ${t.unavailable}・手動確認 ${t.link_only||0}`));}}}if(activePanel?.root?.isConnected&&activePanel.root.querySelector('.source-observations'))render(activePanel.root,activePanel.c,activePanel.tab);}
 async function fromCache(){try{if(!('caches'in window))return;const cache=await caches.open(KEY),r=await cache.match(URL_REMOTE);if(r){const x=await r.json();if(valid(x)){snapshot=x;status='保存済みの収集結果を表示しています。';paint();}}}catch{}}
 async function check(manual=false,{skipPhotos=false,signal}={}){if(signal?.aborted)return {ok:false,status:'中止'};if(busy)return {ok:false,status:'別の出典更新が実行中です。'};const n=network();if(n==='offline'){status='オフライン：保存済み情報を使用。';paint();return {ok:false,status};}if(!manual&&(window.CASTLE_INFO_SYNC?.policy(mode(),navigator.onLine,navigator.connection||navigator.mozConnection||navigator.webkitConnection)!=='allow'||document.hidden||Date.now()-last<(snapshot?interval:900000))){if(!snapshot&&mode()==='manual'){status='手動更新：同梱・保存済み情報を使用。';paint();}else if(!snapshot&&n!=='wifi'&&mode()==='wifi'){status='Wi-Fiを判別できないため自動取得を保留。';paint();}return;}
  if(manual&&n==='metered'){status='モバイル通信または節約設定のため、情報の取得を保留しました。';paint();return {ok:false,status};}
  busy=true;last=Date.now();if(!skipPhotos&&(manual||mode()==='wifi'))try{Promise.resolve(window.CASTLE_WIKI_LIVE?.syncPhotos?.({manual,mode:mode()})).catch(()=>{})}catch{}status='全'+knownIds().size+'地点の最新の収集結果を確認中…';paint();const ctrl=new AbortController(),abort=()=>ctrl.abort(),timer=setTimeout(abort,20000);if(signal?.aborted)abort();else signal?.addEventListener('abort',abort,{once:true});
  try{const r=await fetch(URL_REMOTE,{cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:ctrl.signal});if(!r.ok)throw Error('収集結果未公開（HTTP '+r.status+'）');if(Number(r.headers.get('content-length'))>limit)throw Error('配信サイズ超過');const reader=r.body?.getReader();let raw='';if(reader){let bytes=0;const decoder=new TextDecoder('utf-8',{fatal:true});try{for(;;){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>limit)throw Error('配信サイズ超過');raw+=decoder.decode(value,{stream:true});}raw+=decoder.decode();}finally{try{await reader.cancel()}catch{}reader.releaseLock();}}else{raw=await r.text();if(raw.length>limit)throw Error('配信サイズ超過');}
   const x=JSON.parse(raw);if(!valid(x))throw Error('収集結果の形式が不正です');if(snapshot&&x.checkedAt<snapshot.checkedAt)throw Error('古い収集結果のため保持しました');if(signal?.aborted)throw Error('中止');
   let persisted=false;try{const cache=await caches.open(KEY);if(signal?.aborted)throw Error('中止');await cache.put(URL_REMOTE,new Response(raw,{headers:{'Content-Type':'application/json'}}));persisted=true;}catch{}if(signal?.aborted)throw Error('中止');snapshot=x;
   const stale=Date.now()-Date.parse(x.checkedAt)>8*3600000,t=x.totals;status=(persisted?'収集結果を保存：':'オンライン取得（端末保存未確認）：')+pretty(x.checkedAt)+'。変更 '+t.changed+'件／取得失敗 '+t.unavailable+'件／手動確認 '+(t.link_only||0)+'件。'+(stale?'8時間以上前の収集結果です。 ':'')+'個別の事実確認日は変更しません。';return {ok:!stale&&t.unavailable===0,status,date:x.checkedAt};
  }catch(e){status='収集結果を更新できませんでした。既存情報は維持します。（'+String(e.message||e).slice(0,100)+'）';return {ok:false,status:signal?.aborted?'中止：保存済み情報を維持。':status};}finally{clearTimeout(timer);signal?.removeEventListener('abort',abort);busy=false;paint();}}
 function render(root,c,tab){activePanel={root,c,tab};for(const prev of root.querySelectorAll('.source-observations,.source-candidates,.source-nearby'))prev.remove();if(!['overview','traffic','museum','hist'].includes(tab))return;const wrap=el('details');wrap.className='source-observations';wrap.append(el('summary','最新の出典収集結果'));const a=snapshot?.castles?.[String(c.id)];if(!a){wrap.append(el('p','自動収集結果は未取得です。同梱情報の確認日・公式リンクをご利用ください。'));root.append(wrap);return;}if(['traffic','museum'].includes(tab)){const n=el('details');n.className='source-nearby source-observations';n.append(el('summary',tab==='traffic'?'周辺の交通機関候補（地図データ）':'周辺の資料館候補（地図データ）'));const o=a.nearby;n.append(el('p','城の代表地点からの直線距離です。徒歩経路・運行本数・城との関連性は保証されません。公式確認済み件数には含めません。'));if(!o||o.state==='not-yet')n.append(el('p','地図データはまだ取得できていません。'));else{n.append(el('small','最終取得：'+pretty(o.lastSuccess)+(o.state==='unavailable'?'／最新取得失敗・前回データ保持':'')));const list=o.items.filter(i=>tab==='traffic'?['rail','bus','ferry'].includes(i.kind):['museum','visitor'].includes(i.kind));if(!list.length)n.append(el('p','登録された候補なし。施設・交通機関が存在しないという意味ではありません。'));for(const i of list){const x=el('div');x.className='source-observation';x.append(el('strong',i.name+'（'+nearKinds[i.kind]+'）'),el('small','直線約'+i.km.toFixed(2)+' km'));const l=el('a','地図で確認 ↗');l.href=i.url;l.target='_blank';l.rel='noopener noreferrer';x.append(l);n.append(x);}}const license=el('a','© OpenStreetMap contributors（ODbL）');license.href='https://www.openstreetmap.org/copyright';license.target='_blank';license.rel='noopener noreferrer';n.append(license);root.append(n);}const picks=(a.discoveries||[]).filter(d=>tab==='museum'?d.kind==='museum':tab==='traffic'?d.kind!=='museum':false);if(picks.length){const box=el('section');box.className='source-candidates';box.append(el('h4','関連情報の自動検出（確認前）'),el('p','登録済み出典から発見した候補です。施設の関連性や歩行区間は未確定で、公式確認済み情報には加算しません。'));for(const d of picks){const item=el('div');item.className='source-observation';item.append(el('strong',d.kind==='walking'?'徒歩時間の候補：約'+d.minutes+'分（'+d.label+'）':d.label),el('small',labels[d.state]+'／最終取得 '+pretty(d.lastSuccess)));const link=el('a','候補の出典を確認 ↗');link.href=d.url;link.target='_blank';link.rel='noopener noreferrer';item.append(link);box.append(item);}root.append(box);}const show=tab==='overview'?a.links:a.links.filter(s=>s.kinds.some(k=>tab==='hist'?k==='history':tab==='museum'?k==='museum'||k==='official':k==='access'||k==='timetable'||k==='official'));const review=a.review;if(review&&Array.isArray(review.missing)&&review.missing.length<=10&&review.missing.every(x=>['history','museum','museum-current-status','museum-details','route','walking','route-scope','rating'].includes(x))){const names={'history':'出典付き歴史','museum':'施設の特定','museum-current-status':'展示なし回答の現在状況','museum-details':'施設の利用条件','route':'公式経路','walking':'徒歩時間','route-scope':'経路全区間','rating':'往復時刻表・総合評価'};wrap.append(el('p','収集時点の未確認項目：'+(review.missing.map(x=>names[x]).join('、')||'なし（出典の変更は別途確認）')));}wrap.append(el('p','収集日時：'+pretty(snapshot.checkedAt)+'。ページの変化は、内容の事実確認とは異なります。'));if(!show.length)wrap.append(el('p','この項目の監視対象出典は未登録です。'));for(const s of show){const li=el('div');li.className='source-observation';li.append(el('strong',s.kinds.map(k=>kinds[k]).join('・')+'｜'+labels[s.state]));const link=el('a',new URL(s.url).hostname+' ↗');link.href=s.url;link.target='_blank';link.rel='noopener noreferrer';li.append(link,el('small','取得：'+pretty(s.checkedAt)+'／前回成功：'+pretty(s.lastSuccess)));if(s.changedAt)li.append(el('small','最終変化：'+pretty(s.changedAt)+'（内容要確認）'));for(const f of s.facts){const note=el('div');note.append(el('strong',f.name+'：公式ページの機械読取候補'));if(f.address)note.append(el('p','住所：'+f.address));for(const h of f.openingHours||[])note.append(el('p','営業時間の原データ：'+h));for(const h of f.openingHoursSpecification||[])note.append(el('p',[].concat(h.dayOfWeek||[]).map(v=>v.split('/').pop()).join(', ')+' '+(h.opens||'')+'〜'+(h.closes||'')+(h.validFrom?'（'+h.validFrom+'〜'+(h.validThrough||'')+'）':'')));note.append(el('small','臨時休館・祝日等は未判定。確認済みの値には反映しません。'));li.append(note);}wrap.append(li);}root.append(wrap);}
 let visibleCheck=null,visibleLast=0;
 function mountVisible(root,c,tab){render(root,c,tab);const update=()=>{if(!root.isConnected||document.hidden||network()==='offline'||network()==='metered')return;if(snapshot&&Date.now()-Date.parse(snapshot.checkedAt)<6*3600000)return;if(!visibleCheck&&Date.now()-visibleLast>=600000&&!busy){visibleLast=Date.now();visibleCheck=check(true,{skipPhotos:true}).finally(()=>{visibleCheck=null;});}visibleCheck?.then(()=>{if(root.isConnected)render(root,c,tab);});};update();const life=new AbortController();const obs=new MutationObserver(()=>{if(!root.isConnected)life.abort();});obs.observe(document.documentElement,{childList:true,subtree:true});life.signal.addEventListener('abort',()=>obs.disconnect(),{once:true});root.closest('dialog')?.addEventListener('close',()=>life.abort(),{once:true,signal:life.signal});window.addEventListener('online',update,{signal:life.signal});}
 function init(v){version=v;const btn=$('source-refresh-now');if(btn)btn.onclick=()=>check(true);$('info-sync-mode')?.addEventListener('change',()=>check());window.addEventListener('online',()=>{last=0;check()});document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()});(navigator.connection||navigator.mozConnection||navigator.webkitConnection)?.addEventListener?.('change',()=>check());setInterval(()=>check(),60000);fromCache().then(()=>check());}
 window.CASTLE_SOURCE_REFRESH={init,check,render,mountVisible,valid,getState:()=>({checkedAt:snapshot?.checkedAt||null,version:snapshot?.version||null,totals:snapshot?.totals||null,busy})};
})();

/* All-catalogue research data. Immutable content-addressed shards, independent of
 * app versions. No network access is required to read the installed snapshot. */
(()=>{
 const ROOT='https://raw.githubusercontent.com/NotBluetooth/castle-map-300/castle-information-packs-v1/',INDEX=ROOT+'index.json',CACHE='castle-offline-research-v1:'+new URL('./',location.href).href,N=32,LIMIT=3000000;
 const states={baseline:'初回取得',unchanged:'変更なし',changed:'変更を検出・要確認',unavailable:'最新取得失敗',link_only:'手動確認専用',pending:'未取得'};
 const kinds={safety:'熊・安全・規制',visit:'公式訪問案内',access:'交通・登城',museum:'資料館',timetable:'時刻表',history:'歴史',history_reference:'歴史資料候補',reference:'関連資料',position:'位置の出典'};
 const norm=s=>String(s??'').normalize('NFKC').trim(),str=(s,n=300)=>typeof s==='string'&&s.length<=n,object=x=>x&&typeof x==='object'&&!Array.isArray(x),array=(x,n,fn)=>Array.isArray(x)&&x.length<=n&&x.every(fn);
 const safe=u=>{try{const v=new URL(u);return str(u,1600)&&v.protocol==='https:'&&!v.username&&!v.password&&!v.port}catch{return false}};
 const date=s=>s===null||typeof s==='string'&&Number.isFinite(Date.parse(s))&&Date.parse(s)<=Date.now()+300000;
 const count=n=>Number.isSafeInteger(n)&&n>=0&&n<=100000;
 const hex=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
 function manifestValid(m){return object(m)&&m.schema===1&&m.buckets===N&&typeof m.generatedAt==='string'&&date(m.generatedAt)&&object(m.counts)&&['sites','sourceLinked','observed','structuredCandidates','historicalReferences'].every(k=>count(m.counts[k])&&m.counts[k]<=m.counts.sites)&&m.counts.sites>=300&&Array.isArray(m.shards)&&m.shards.length===N&&m.shards.every((p,i)=>object(p)&&p.bucket===i&&hex(p.sha256)&&p.path==='packs/'+p.sha256+'.json'&&Number.isSafeInteger(p.bytes)&&p.bytes>=2&&p.bytes<=LIMIT&&count(p.count))&&m.shards.reduce((n,p)=>n+p.count,0)===m.counts.sites;}
 const factValid=f=>object(f)&&Object.keys(f).every(k=>['address','hours','specs'].includes(k))&&(!f.address||str(f.address,300))&&(!f.hours||array(f.hours,14,x=>str(x,100)))&&(!f.specs||array(f.specs,14,x=>object(x)&&Object.entries(x).every(([k,v])=>['dayOfWeek','opens','closes','validFrom','validThrough'].includes(k)&&(str(v,100)||array(v,7,z=>str(z,100))))));
 const hintNames={hours:'公開時間',closed:'休館・休園日',fee:'料金',walk:'徒歩・登城時間',height:'標高・比高',history:'史料内の年号',remains:'遺構の記載',entrance:'登城口・経路',museum:'展示の記載',stamp:'御城印・スタンプ',safety:'冬季・規制の記載'};
 const guideNames={history:'歴史',remains:'遺構・見どころ',museum:'資料館・展示',visit:'利用条件',access:'交通・登城口',stamp:'御城印・スタンプ',safety:'冬季・通行規制'};
 const segmentValid=r=>object(r)&&['station','bus','trailhead'].includes(r.from)&&['castle','summit','trailhead','museum'].includes(r.to)&&Number.isInteger(r.minutes)&&Number.isInteger(r.maxMinutes)&&r.minutes>=0&&r.minutes<=r.maxMinutes&&r.maxMinutes<=300;
 const evalFields=['public','access','learning','walk','position'],signalNames={public:'公開・休館',access:'交通・登城経路',learning:'歴史・遺構・展示',terrain:'地形・高低差',fee:'料金',stamp:'御城印・スタンプ',safety:'冬季・規制'};
 const scoreNames={walk:'駅・停留所から城までの徒歩区間',hike:'登城口から城・山上まで',trailhead:'駅・停留所から登城口まで',museum:'資料館までの区間'},gradeNames=['未判定','短い','標準','長い','非常に長い'];
 function evaluationValid(x,n){const refs=(v,max)=>array(v,max,i=>Number.isInteger(i)&&i>=0&&i<n);return object(x)&&x.schema===1&&['recommended','conditional','caution','not_recommended','unknown'].includes(x.beginner)&&['verified','walk','distance','pending'].includes(x.accessKind)&&Number.isInteger(x.accessGrade)&&x.accessGrade>=0&&x.accessGrade<=4&&array(x.coverage,5,k=>evalFields.includes(k))&&['pending','conditions','burden','partial'].includes(x.candidate)&&object(x.signals)&&Object.entries(x.signals).every(([k,v])=>Object.hasOwn(signalNames,k)&&refs(v,4))&&object(x.measurements)&&Object.entries(x.measurements).every(([k,v])=>Object.hasOwn(scoreNames,k)&&object(v)&&Number.isInteger(v.min)&&Number.isInteger(v.max)&&v.min>=0&&v.min<=v.max&&v.max<=300&&Number.isInteger(v.gradeMin)&&Number.isInteger(v.gradeMax)&&v.gradeMin>=1&&v.gradeMin<=v.gradeMax&&v.gradeMax<=4&&refs(v.sources,8))&&refs(x.reviewSources,8);}
 const sourceValid=s=>object(s)&&safe(s.url)&&array(s.kinds,12,k=>Object.hasOwn(kinds,k))&&Object.hasOwn(states,s.state)&&date(s.checkedAt)&&date(s.lastSuccess)&&array(s.facts,3,factValid)&&(!s.hints||array(s.hints,45,h=>object(h)&&Object.hasOwn(hintNames,h.kind)&&str(h.value,100)))&&(!s.guideLinks||array(s.guideLinks,16,h=>object(h)&&Object.hasOwn(guideNames,h.kind)&&str(h.label,100)&&safe(h.url)))&&(!s.routes||array(s.routes,10,segmentValid));
 const referenceValid=r=>r===null||object(r)&&r.kind==='national_reference'&&/^https:\/\/kunishitei\.bunka\.go\.jp\/heritage\/detail\/\d+\/\d+\/?$/.test(r.url)&&r.policy==='https://kunishitei.bunka.go.jp/top/policy'&&str(r.credit,200)&&hex(r.digest)&&array(r.paragraphs,5,x=>str(x,900));
 const rowValid=r=>object(r)&&str(r.name,500)&&str(r.area,200)&&array(r.sources,24,sourceValid)&&array(r.candidates,8,x=>object(x)&&['safety','museum','access','timetable'].includes(x.kind)&&str(x.label,100)&&safe(x.url)&&safe(x.from))&&referenceValid(r.reference)&&(!r.evaluation||evaluationValid(r.evaluation,r.sources.length));
 const hash=async data=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),x=>x.toString(16).padStart(2,'0')).join('');
 let current=null,loading=null,running=null,lastAttempt=0,lastSuccess=0,liveIndex=null,liveIndexAt=0,liveIndexTask=null;const shardTasks=new Map();
 const memo=new Map(),listeners=new Set();
 function notify(){for(const fn of [...listeners])try{fn()}catch{}}
 async function init(){if(loading)return loading;loading=(async()=>{try{const s=await caches.open(CACHE),r=await s.match(INDEX);if(r){const j=await r.json();if(manifestValid(j))current=j;}}catch{}return current;})();return loading;}
 function networkOK(manual){if(navigator.onLine===false)return false;const n=navigator.connection||navigator.mozConnection||navigator.webkitConnection;return !n?.saveData&&n?.type!=='cellular'&&!['slow-2g','2g'].includes(n?.effectiveType)&&(manual||window.CASTLE_INFO_SYNC?.policy(document.getElementById('info-sync-mode')?.value||'auto',navigator.onLine,n)==='allow');}
 async function readBounded(url,signal,max){const r=await fetch(url,{cache:url===INDEX?'no-store':'force-cache',credentials:'omit',redirect:'error',signal});if(!r.ok)throw Error('HTTP '+r.status);const size=Number(r.headers.get('content-length'));if(size>max)throw Error('配信サイズ超過');
  const reader=r.body?.getReader();if(!reader){const b=new Uint8Array(await r.arrayBuffer());if(b.length>max)throw Error('配信サイズ超過');return b;}
  const chunks=[];let n=0;try{for(;;){const {done,value}=await reader.read();if(done)break;n+=value.byteLength;if(n>max)throw Error('配信サイズ超過');chunks.push(value);}}finally{try{await reader.cancel()}catch{}}
  const out=new Uint8Array(n);let offset=0;for(const x of chunks){out.set(x,offset);offset+=x.length;}return out;
 }
 async function verify(data,p){if(data.byteLength!==p.bytes||await hash(data)!==p.sha256)throw Error('情報パックの整合性エラー');const j=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(data));if(!object(j)||j.schema!==1||j.bucket!==p.bucket||!object(j.rows)||Object.keys(j.rows).length!==p.count||!Object.entries(j.rows).every(([id,r])=>/^(castle|facility):.{1,500}$/.test(id)&&rowValid(r)))throw Error('情報パックの形式エラー');return j.rows;}
 async function check(manual=false,signal,report=()=>{}){
  if(running)return running;
  if(!networkOK(manual))return {ok:false,status:'通信条件により保留。保存済み情報は閲覧できます。'};
  lastAttempt=Date.now();const ctrl=new AbortController(),cancel=()=>ctrl.abort(),timer=setTimeout(cancel,115000);
  if(signal?.aborted)cancel();else signal?.addEventListener('abort',cancel,{once:true});
  running=(async()=>{try{
   await init();report('全地点情報パックの配信確認中…');
   const data=await readBounded(INDEX,ctrl.signal,150000),m=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(data));
   if(!manifestValid(m))throw Error('配信情報が不正です');
   if(current&&Date.parse(m.generatedAt)<Date.parse(current.generatedAt))throw Error('古い配信情報');
   const store=await caches.open(CACHE);let cursor=0,done=0,reused=0,bytes=0;
   const worker=async()=>{while(cursor<m.shards.length){if(ctrl.signal.aborted)throw Error('中止');const p=m.shards[cursor++],url=ROOT+p.path;let valid=false;
    try{const r=await store.match(url);if(r){await verify(new Uint8Array(await r.arrayBuffer()),p);valid=true;reused++;}}catch{}
    if(!valid){const b=await readBounded(url,ctrl.signal,p.bytes);await verify(b,p);if(ctrl.signal.aborted)throw Error('中止');await store.put(url,new Response(b,{headers:{'Content-Type':'application/json'}}));bytes+=b.byteLength;}
    done++;report('情報パック '+done+'/'+N+'（再利用 '+reused+'、新規 '+(bytes/1048576).toFixed(1)+'MB）');
   }};
   await Promise.allSettled(Array.from({length:4},worker)).then(results=>{const e=results.find(x=>x.status==='rejected');if(e)throw e.reason;});
   if(ctrl.signal.aborted||done!==N)throw Error('中止');
   // Activate only a fully verified index; previous successful data survives failures.
   await store.put(INDEX,new Response(data,{headers:{'Content-Type':'application/json'}}));current=m;liveIndex=m;liveIndexAt=lastSuccess=Date.now();memo.clear();notify();
   // Delete only obsolete data in this dedicated cache, never user records or maps.
   const keep=new Set([INDEX,...m.shards.map(p=>ROOT+p.path)]);for(const req of await store.keys())if(req.url.startsWith(ROOT+'packs/')&&!keep.has(req.url))await store.delete(req);
   const c=m.counts;return {ok:true,status:'全'+c.sites+'地点の台帳を保存。出典取得済み '+c.observed+'地点、歴史参考資料 '+c.historicalReferences+'地点。未取得の出典は未取得のまま表示。',date:m.generatedAt};
  }catch(e){return {ok:false,status:'全地点情報パック：'+String(e?.message||e).slice(0,120)+'。前回の情報を維持。'};}finally{clearTimeout(timer);signal?.removeEventListener('abort',cancel);}})();
  try{return await running}finally{running=null;}
 }
 // A visible site can read its verified shard without waiting for the 32-shard offline installation.
 async function withDeadline(run){const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),20000);try{return await run(ctrl.signal)}finally{clearTimeout(timer)}}
 async function latestManifest(){
  if(liveIndex&&Date.now()-liveIndexAt<900000)return liveIndex;
  if(liveIndexTask)return liveIndexTask;
  if(Date.now()-liveIndexAt<60000)return liveIndex||current;
  liveIndexAt=Date.now();
  liveIndexTask=withDeadline(async signal=>{const data=await readBounded(INDEX,signal,150000),m=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(data));if(!manifestValid(m)||current&&Date.parse(m.generatedAt)<Date.parse(current.generatedAt))throw Error('配信情報が不正です');liveIndex=m;return m;}).catch(()=>current).finally(()=>{liveIndexTask=null;});
  return liveIndexTask;
 }
 async function siteShard(p,allowNetwork){
  if(memo.has(p.sha256))return memo.get(p.sha256);
  if(shardTasks.has(p.sha256))return shardTasks.get(p.sha256);
  const task=(async()=>{let cache=null,rows=null;try{cache=await caches.open(CACHE);const r=await cache.match(ROOT+p.path);if(r)rows=await verify(new Uint8Array(await r.arrayBuffer()),p);}catch{}
   if(!rows&&allowNetwork&&networkOK(true)&&!document.hidden){const b=await withDeadline(signal=>readBounded(ROOT+p.path,signal,p.bytes));rows=await verify(b,p);try{await cache?.put(ROOT+p.path,new Response(b,{headers:{'Content-Type':'application/json'}}))}catch{}}
   if(rows){memo.set(p.sha256,rows);if(memo.size>8)memo.delete(memo.keys().next().value);}return rows;
  })().catch(()=>null).finally(()=>shardTasks.delete(p.sha256));shardTasks.set(p.sha256,task);return task;
 }
 async function get(c,facility=false,{fresh=false}={}){await init();if(!c||c.id==null)return null;const id=(facility?'facility:':'castle:')+c.id,i=parseInt((await hash(new TextEncoder().encode(id))).slice(0,2),16)%N;
  const matches=rows=>{const row=rows?.[id];return row&&norm(row.name)===norm(c.name)&&norm(row.area)===norm(c.area)?row:null};
  if(fresh&&networkOK(false)&&!document.hidden){const m=await latestManifest();if(m){const row=matches(await siteShard(m.shards[i],true));if(row)return row;}}
  if(current){const local=matches(await siteShard(current.shards[i],false));if(local)return local;}
  if(!networkOK(!fresh)||document.hidden)return null;
  const m=await latestManifest();if(!m)return null;return matches(await siteShard(m.shards[i],true));
 }
 const el=(t,v)=>{const n=document.createElement(t);if(v!=null)n.textContent=v;return n};
 function link(root,text,url){if(!safe(url))return;const a=el('a',text);a.href=url;a.target='_blank';a.rel='noopener noreferrer';root.append(a);}
 function mountEvaluation(root,c,facility=false){
  if(root.querySelector('.auto-visit-evaluation'))return;
  const section=el('details');section.className='auto-visit-evaluation beginner-evidence';const summary=el('summary','自動評価・最新の判断材料');section.append(summary);const body=el('div');section.append(body);root.append(section);
  let seq=0,life=null;const render=async()=>{const token=++seq;let row;try{row=await get(c,facility,{fresh:true});}catch{}if(token!==seq||!section.isConnected)return;body.replaceChildren();const e=row?.evaluation;
   if(!e){body.append(el('p','自動評価の配信データは未取得です。収録評価は維持しています。'));return;}
   const status={pending:'判断材料不足',conditions:'冬季・通行規制などの記載を要確認',burden:'歩行負担の大きい候補経路あり',partial:'短い徒歩区間・公開条件・学べる内容の候補あり'};
   summary.textContent='自動評価：'+status[e.candidate];body.append(el('strong',status[e.candidate]),el('p','収録資料の根拠 '+e.coverage.length+'/5項目。自動取得は参考情報であり、現在の公開・安全・運行状況を保証しません。'));
   const used=new Set();function sources(indices){for(const i of indices){const s=row.sources[i];if(!s||used.has(i))continue;used.add(i);link(body,'出典 '+new URL(s.url).hostname+'（'+(s.lastSuccess?new Date(s.lastSuccess).toLocaleDateString('ja-JP'):'取得日不明')+'・'+states[s.state]+'）',s.url);body.append(el('p',''));}}
   for(const [k,x] of Object.entries(e.measurements)){body.append(el('p',scoreNames[k]+'：'+x.min+(x.min!==x.max?'〜'+x.max:'')+'分（'+gradeNames[x.gradeMin]+(x.gradeMin!==x.gradeMax?'〜'+gradeNames[x.gradeMax]:'')+'・経路候補）'));sources(x.sources);}
   for(const [k,indices] of Object.entries(e.signals)){body.append(el('p',signalNames[k]+'：関連記載あり・原資料で確認'));sources(indices);}
   if(e.reviewSources.length){body.append(el('p','変更または取得失敗の出典あり。従来の評価は再照合が必要です。'));sources(e.reviewSources);}
   if(e.accessKind!=='verified')body.append(el('small','総合交通評価：平日・休日の往復時刻表、乗換・登城路の照合が揃うまでは未確定。'));
  };
  const refresh=()=>{if(!section.isConnected){listeners.delete(refresh);return;}if(section.open)render();};section.addEventListener('toggle',refresh);listeners.add(refresh);queueMicrotask(()=>{if(section.isConnected)render()});if(listeners.size>128)for(const f of [...listeners])try{f()}catch{}
 }
 function mount(root,c,facility=false){
  const section=el('details');section.className='offline-research-card';section.append(el('summary','資料・公式案内（通信時に自動取得）'));const body=el('div');section.append(body);root.append(section);
  let generation=0;const render=async()=>{const token=++generation;let row;try{row=await get(c,facility)}catch{}if(token!==generation||!section.isConnected)return;body.replaceChildren();
   if(!row){body.append(el('p','照合済みの配信資料は未取得です。通信可能時に自動で再確認します。同梱の案内はそのまま使えます。'));return;}
   const known=row.sources.filter(s=>s.lastSuccess).length;
   body.append(el('p','登録出典 '+row.sources.length+'件・取得成功 '+known+'件。配信資料の確認結果です。最新の営業時間・熊の出没・規制を保証しません。'));
   if(row.reference){const r=row.reference,box=el('section');box.append(el('h4','歴史の原資料（参考・編集確認前）'),el('p','公式の個別資料を抽出・整形した参考資料です。確定解説とは分けています。'));for(const p of r.paragraphs)box.append(el('p',p));link(box,'出典：'+r.credit,r.url);link(box,'利用規約',r.policy);body.append(box);}
   for(const s of row.sources){const box=el('section');box.append(el('strong',s.kinds.map(k=>kinds[k]).join('・')+'｜'+states[s.state]),el('p','確認 '+(s.checkedAt?new Date(s.checkedAt).toLocaleString('ja-JP'):'未取得')+'／最終成功 '+(s.lastSuccess?new Date(s.lastSuccess).toLocaleString('ja-JP'):'なし')));link(box,'公式・原資料へのリンク',s.url);
    for(const f of s.facts){box.append(el('small','名称が一致した構造化情報の候補（未確認）'));if(f.address)box.append(el('p','住所候補：'+f.address));for(const h of f.hours||[])box.append(el('p','公開時間候補：'+h));for(const h of f.specs||[])box.append(el('p',[].concat(h.dayOfWeek||[]).map(v=>v.split('/').pop()).join('・')+' '+(h.opens||'')+'〜'+(h.closes||'')+(h.validFrom?'（'+h.validFrom+'〜'+(h.validThrough||'')+'）':'')));}
    if(s.hints?.length){const info=el('div');info.append(el('small','名称が一致するページの機械抽出候補。時期・対象・経路の詳細は掲載元で確認。'));for(const k of Object.keys(hintNames)){const vals=[...new Set(s.hints.filter(h=>h.kind===k).map(h=>h.value))];if(vals.length)info.append(el('p',hintNames[k]+'：'+vals.join('／')));}box.append(info);}
    if(s.guideLinks?.length){for(const x of s.guideLinks.slice(0,8)){link(box,guideNames[x.kind]+'：'+x.label,x.url);box.append(el('br'));}}
    body.append(box);
   }
   if(row.candidates.length){const list=el('section');list.append(el('h4','追加の公式案内候補（未照合）'));for(const x of row.candidates){link(list,kinds[x.kind]+'：'+x.label,x.url);list.append(el('br'));}body.append(list);}
  };
  section.addEventListener('toggle',()=>{if(section.open)render()});
  // No per-site network request: a visible detail re-renders from the installed snapshot.
  const refresh=()=>{if(!section.isConnected){listeners.delete(refresh);return;}if(section.open)render();};listeners.add(refresh);
  if(listeners.size>128){for(const f of [...listeners])try{f()}catch{}}
 }
 function start(){const auto=()=>{const now=Date.now();if(!document.hidden&&networkOK(false)&&!running&&now-lastAttempt>=900000&&now-lastSuccess>=6*3600000&&(!current||now-Date.parse(current.generatedAt)>=6*3600000))check(false).catch(()=>{});};const resume=()=>{if(!document.hidden){auto();notify();}};window.addEventListener('online',resume);document.addEventListener('visibilitychange',resume);document.getElementById('info-sync-mode')?.addEventListener('change',auto);(navigator.connection||navigator.mozConnection||navigator.webkitConnection)?.addEventListener?.('change',auto);setInterval(auto,60000);init().then(()=>setTimeout(auto,30000));}
 window.CASTLE_OFFLINE_RESEARCH={start,check,get,mount,mountEvaluation,evaluationValid,getState:()=>current?.counts||null,manifestValid};
})();


/* Visible site live visit checks. Sources are observations, never verified access conditions. */
(()=>{
 const DAY=86400000, TTL=300000, ROOT='https://raw.githubusercontent.com/yasumorishima/japan-wildlife-sightings/main/docs/data/', CREDIT='https://github.com/yasumorishima/japan-wildlife-sightings', LICENSES=CREDIT+'/blob/main/docs/licenses.md', OSM='https://overpass-api.de/api/interpreter';
 const norm=s=>String(s||'').normalize('NFKC').replace(/[\s・]/g,'').toLowerCase();
 const point=c=>Number.isFinite(c?.lat)&&Number.isFinite(c?.lon)&&Math.abs(c.lat)<=90&&Math.abs(c.lon)<=180;
 const km=(a,b)=>Math.hypot((a.lat-b.lat)*111.2,(a.lon-b.lon)*111.2*Math.cos(a.lat*Math.PI/180));
 const date=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(Date.parse(s)).toISOString().slice(0,10)===s;
 const clean=(s,n=180)=>typeof s==='string'?s.trim().slice(0,n):'';
 const el=(t,v)=>{const n=document.createElement(t);if(v!=null)n.textContent=v;return n;};
 const link=(root,t,url)=>{try{const u=new URL(url);if(u.protocol!=='https:'||u.username||u.password)return;const a=el('a',t);a.href=u.href;a.target='_blank';a.rel='noopener noreferrer';root.append(a);}catch{}};
 const online=()=>typeof navigator!=='undefined'&&navigator.onLine!==false&&!document.hidden&&window.CASTLE_INFO_SYNC?.policy(document.getElementById('info-sync-mode')?.value||'auto',navigator.onLine,navigator.connection||navigator.mozConnection||navigator.webkitConnection)==='allow';
 const fullNetwork=()=>{const n=navigator.connection||navigator.mozConnection||navigator.webkitConnection;return navigator.onLine!==false&&!document.hidden&&!n?.saveData&&!['slow-2g','2g'].includes(n?.effectiveType)};
 const japanPoint=c=>point(c)&&c.group!==3&&c.region!=='eu'&&c.lat>=24&&c.lat<=46&&c.lon>=122&&c.lon<=150;
 const prefectureNames='北海道 青森県 岩手県 宮城県 秋田県 山形県 福島県 茨城県 栃木県 群馬県 埼玉県 千葉県 東京都 神奈川県 新潟県 富山県 石川県 福井県 山梨県 長野県 岐阜県 静岡県 愛知県 三重県 滋賀県 京都府 大阪府 兵庫県 奈良県 和歌山県 鳥取県 島根県 岡山県 広島県 山口県 徳島県 香川県 愛媛県 高知県 福岡県 佐賀県 長崎県 熊本県 大分県 宮崎県 鹿児島県 沖縄県'.split(' ');
 function coverage(sources,c){const i=prefectureNames.indexOf(c.area);if(i<0)return [];const code=String(i+1).padStart(2,'0');return (sources||[]).filter(x=>x?.pref_code===code&&typeof x.label==='string'&&/クマ|くま|熊|ツキノワ|ヒグマ|bear/i.test(x.label));}
 function checkBear(c){if(!japanPoint(c))return Promise.resolve();return Promise.allSettled([window.CASTLE_VISIT_GUIDE?.syncBearReports?.({visible:true}),bearGet()]);}
 async function json(url,max,timeout=18000){
  const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),timeout);
  try{const r=await fetch(url,{cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:ctrl.signal});if(!r.ok||Number(r.headers.get('content-length'))>max)throw Error('HTTP '+r.status);let raw='';
   if(r.body?.getReader){const reader=r.body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true});let size=0;try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>max)throw Error('size');raw+=decoder.decode(value,{stream:true});}raw+=decoder.decode();}finally{try{await reader.cancel()}catch{}reader.releaseLock();}}
   else{raw=await r.text();if(raw.length>max)throw Error('size');}return JSON.parse(raw);
  }finally{clearTimeout(timer);}
 }
 function bearRows(j,now=Date.now()){if(j?.type!=='FeatureCollection'||!Array.isArray(j.features)||j.features.length>150000)throw Error('schema');
  const list=[];for(const f of j.features){const p=f?.properties,g=f?.geometry;if(g?.type!=='Point'||!Array.isArray(g.coordinates)||g.coordinates.length!==2||!p||!['tsukinowaguma','higuma','bear'].includes(p.s)||!date(p.d)||Date.parse(p.d)>now+DAY||now-Date.parse(p.d)>366*DAY)continue;
   const c={lon:g.coordinates[0],lat:g.coordinates[1],date:p.d,area:clean(p.p,20),credit:clean(p.a,150),category:clean(p.c,40)};
   if(point(c)&&c.lat>=24&&c.lat<=46&&c.lon>=122&&c.lon<=150&&c.credit)list.push(c);
  }return list;
 }
 function nearby(rows,c,now=Date.now()){if(!point(c))return[];const seen=new Set();return rows.filter(x=>now-Date.parse(x.date)<=90*DAY&&Date.parse(x.date)<=now+DAY&&km(x,c)<=5.1).map(x=>({...x,km:km(x,c)})).sort((a,b)=>b.date.localeCompare(a.date)||a.km-b.km).filter(x=>{const k=[x.date,x.lat,x.lon,x.credit].join('|');if(seen.has(k))return false;seen.add(k);return true;});}
 let bear=null,bearTask=null,bearAttempt=0,bearRestore=null;
 const bearCache='castle-live-bear-v1',bearKey=ROOT+'sightings.min.geojson';
 function validBearSnapshot(x){return x&&typeof x.generated==='string'&&date(x.generated.slice(0,10))&&Date.parse(x.generated+'+09:00')<=Date.now()+DAY&&Array.isArray(x.sources)&&x.sources.length<=100&&Array.isArray(x.rows)&&x.rows.length<=150000&&x.rows.every(r=>point(r)&&date(r.date)&&r.lat>=24&&r.lat<=46&&r.lon>=122&&r.lon<=150&&typeof r.credit==='string'&&r.credit.length<=150);}
 async function restoreBear(){if(bear)return;if(!bearRestore)bearRestore=(async()=>{try{const r=await (await caches.open(bearCache)).match(bearKey);if(r){const x=await r.json();if(validBearSnapshot(x)&&(!bear||x.generated>bear.generated))bear=x;}}catch{}})();await bearRestore;}
 async function bearGet(){if(bearTask)return bearTask;await restoreBear();if(bearTask)return bearTask;if(Date.now()-bearAttempt<TTL)return {data:bear,checked:false};if(!fullNetwork())return {data:bear,checked:false};bearAttempt=Date.now();
  bearTask=(async()=>{try{const meta=await json(ROOT+'meta.json',150000);if(typeof meta?.generated_at!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(meta.generated_at)||!date(meta.generated_at.slice(0,10))||Date.parse(meta.generated_at+'+09:00')>Date.now()+DAY||!Array.isArray(meta.sources)||meta.sources.length>100)throw Error('schema');
   if(bear&&meta.generated_at<bear.generated)throw Error('older feed');
   if(!bear||bear.generated!==meta.generated_at){const j=await json(ROOT+'sightings.min.geojson',26000000,35000);bear={generated:meta.generated_at,rows:bearRows(j),sources:meta.sources};try{await (await caches.open(bearCache)).put(bearKey,new Response(JSON.stringify(bear),{headers:{'Content-Type':'application/json'}}));}catch{}}return {data:bear,checked:true};
  }catch{return {data:bear,checked:false};}finally{bearTask=null;}})();return bearTask;
 }
 function osmMatch(j,c){if(!point(c)||!Array.isArray(j?.elements)||j.elements.length>500)return null;
  const names=new Set([c.name].filter(Boolean).map(norm));if(!names.size)return null;
  const hits=[];for(const x of j.elements){const t=x?.tags||{},p=x.type==='node'?x:x.center;if(!point({lat:p?.lat,lon:p?.lon})||!['node','way','relation'].includes(x.type)||!Number.isSafeInteger(x.id)||!['name','name:ja','name:en','official_name','alt_name'].some(k=>String(t[k]||'').split(';').some(n=>names.has(norm(n))))||km(c,p)>0.55)continue;
   if(!t.historic&&!t.tourism&&!t.leisure&&!t.museum&&!t.amenity)continue;
   const v={hours:clean(t.opening_hours),fee:clean(t.fee,50),charge:clean(t.charge),access:clean(t.access,50),url:'https://www.openstreetmap.org/'+x.type+'/'+x.id};if(v.hours||v.fee||v.charge||v.access)hits.push(v);
  }
  if(hits.length!==1)return null;return hits[0];
 }
 const osmCache=new Map(),osmTasks=new Map();let osmLast=0;
 async function osmGet(c){if(!online()||!point(c))return null;const k=[c.id,c.name,c.area,c.lat,c.lon].join('|');const old=osmCache.get(k);if(old&&Date.now()-old.at<15*60000)return {...old,stored:true};if(osmTasks.has(k))return osmTasks.get(k);if(Date.now()-osmLast<1500)return old?{...old,stored:true}:null;osmLast=Date.now();
  const q='[out:json][timeout:12];(nwr(around:550,'+c.lat+','+c.lon+')[name][opening_hours];nwr(around:550,'+c.lat+','+c.lon+')[name][fee];nwr(around:550,'+c.lat+','+c.lon+')[name][charge];);out tags center 200;';
  const t=(async()=>{try{const j=await json(OSM+'?data='+encodeURIComponent(q),1000000);const v=osmMatch(j,c),result={value:v,at:Date.now()};osmCache.set(k,result);if(osmCache.size>64)osmCache.delete(osmCache.keys().next().value);return result;}catch{return old?{...old,stored:true,failed:true}:null;}finally{osmTasks.delete(k);}})();osmTasks.set(k,t);return t;
 }
 // Show only unambiguous OSM rule tokens in Japanese; preserve the original expression for exceptions.
 function jaHours(value){const labels={Mo:'月',Tu:'火',We:'水',Th:'木',Fr:'金',Sa:'土',Su:'日',PH:'祝日',SH:'学校休暇',Jan:'1月',Feb:'2月',Mar:'3月',Apr:'4月',May:'5月',Jun:'6月',Jul:'7月',Aug:'8月',Sep:'9月',Oct:'10月',Nov:'11月',Dec:'12月',off:'休業',closed:'休業',open:'営業',sunrise:'日の出',sunset:'日の入り',dawn:'明け方',dusk:'夕暮れ',week:'週'};return String(value||'').replace(/"[^"]*"|24\/7|\b(?:Mo|Tu|We|Th|Fr|Sa|Su|PH|SH|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|off|closed|open|sunrise|sunset|dawn|dusk|week)\b/g,t=>t==='24/7'?'24時間・年中無休':labels[t]||t);}
 function jaFee(value){return String(value||'').replace(/\bJPY\b/g,'円').replace(/\bEUR\b/g,'ユーロ').replace(/\bGBP\b/g,'英ポンド').replace(/\bUSD\b/g,'米ドル');}
 function officialFacts(row){const result=[];for(const s of row?.sources||[]){if(!s.lastSuccess||!s.facts?.length||!s.kinds?.some(k=>['visit','museum','access'].includes(k)))continue;for(const f of s.facts){const hours=(f.hours||[]).map(x=>clean(x,100)).filter(Boolean);for(const spec of f.specs||[]){const d=[].concat(spec.dayOfWeek||[]).map(x=>clean(x,100).split('/').pop()).filter(Boolean);if(spec.opens&&spec.closes)hours.push(d.map(x=>({Monday:'月',Tuesday:'火',Wednesday:'水',Thursday:'木',Friday:'金',Saturday:'土',Sunday:'日'}[x]||x)).join('・')+' '+clean(spec.opens,30)+'〜'+clean(spec.closes,30)+(spec.validFrom?'（'+clean(spec.validFrom,20)+'〜'+clean(spec.validThrough,20)+'）':''));}
  if(hours.length)result.push({hours,source:s.url,success:s.lastSuccess,state:s.state});}}return result.slice(0,4);}
 function mount(root,c,facility=false,{bearOnly=false,visitOnly=false}={}){
  if(!root||!c?.name||root.querySelector('.visit-live-auto'))return;
  const section=el('section');section.className='visit-live-auto guide-source-fold';if(!bearOnly)section.append(el('h4','最新の見学情報（自動照合）'));const b=el('div'),v=el('div');if(!visitOnly)section.append(b);if(!bearOnly)section.append(v);root.append(section);
  const initial=window.CASTLE_VISIT_GUIDE?.bearStatus?.(c);if(initial)b.append(el('p',initial.label));v.append(el('p','公開時間・休館日・料金を確認中。'));
  const alive=()=>section.isConnected;
  const paintBear=async()=>{
   const draw=(current,extra=null,main=null)=>{
    if(!alive())return;
    b.replaceChildren();
    const near=extra?.data?nearby(extra.data.rows,c):[],covered=extra?.data?coverage(extra.data.sources,c):[];
    const severe=['reported','closure_notice','management_notice'].includes(current?.status);
    const label=severe?current.label:near.length?'周辺にクマ関連報告あり（90日以内・'+near.length+'件）':current?.label||'地点別報告未確認';
    const title=el('strong',label);title.className=severe||near.length?'bear-observed':'bear-neutral';b.append(title);
    if(severe||near.length){if(severe)b.append(el('p',current.text));for(const y of near.slice(0,3))b.append(el('p',y.date+' 約'+y.km.toFixed(1)+'km／'+(y.category?y.category+'／':'')+y.credit));}
    else if(['outside_regular_range','habitat_region','historical_report'].includes(current?.status))b.append(el('p',current.text));
    const details=el('details');details.append(el('summary','出典・照合状況'));if(current){if(!severe)details.append(el('p',current.text));if(current.checked)details.append(el('small','公式配信取得日 '+current.checked+'／最新記録 '+(current.sourceLatest||'不明')));for(const url of current.sources||[])link(details,'出典',url);if(current.guidance)details.append(el('p',current.guidance));}
    if(!japanPoint(c))details.append(el('p',!point(c)?'代表座標未確認のため距離照合不可。':'国内APIの対象外。'));
    else if(extra?.data){details.append(el('p','直近90日・代表地点約5km圏の掲載 '+near.length+'件（'+extra.data.generated.replace('T',' ')+' JST'+(extra.checked?'':'・前回取得分')+'）'));if(!near.length)details.append(el('p',covered.length?'収録分に該当報告なし。未報告・未収録は判定できません。':'対象の熊情報提供元未確認。出没を意味しません。'));for(const z of covered)details.append(el('small',z.label+'：最新記録 '+(z.latest||'不明')+(z.status==='ok'?'':'（更新停止・遅延等あり）')));for(const y of near.slice(3,5))details.append(el('p',y.date+' 約'+y.km.toFixed(1)+'km／'+(y.category?y.category+'／':'')+y.credit));link(details,'集約データの対象地域・更新状況',CREDIT);link(details,'自治体ごとの出典・利用条件',LICENSES);}
    else details.append(el('p','追加配信未取得。出没報告があるという意味ではありません。'));
    if(main?.status)details.append(el('small',main.status));b.append(details);
   };
   const current=()=>window.CASTLE_VISIT_GUIDE?.bearStatus?.(c);
   draw(current());if(!japanPoint(c))return;
   const [main,extra]=await Promise.allSettled([window.CASTLE_VISIT_GUIDE?.syncBearReports?.({visible:true}),bearGet()]);
   draw(current(),extra.status==='fulfilled'?extra.value:null,main.status==='fulfilled'?main.value:null);
  };
  const paintVisit=async()=>{try{const [row,osm]=await Promise.all([window.CASTLE_OFFLINE_RESEARCH?.get(c,facility,{fresh:true}).catch(()=>null),osmGet(c).catch(()=>null)]);if(!alive())return;v.replaceChildren();v.append(el('strong','公開時間・定休日・料金（取得候補）'));
   const facts=officialFacts(row);for(const f of facts){v.append(el('p','公式案内由来の公開時間：'+f.hours.join(' ／ ')),el('small','資料取得日 '+new Date(f.success).toLocaleString('ja-JP')+'／'+(f.state==='unavailable'?'前回成功分':'機械読取・臨時変更未判定')));link(v,'掲載元',f.source);}
   const candidates=[];for(const src of row?.sources||[]){if(!src.lastSuccess)continue;for(const h of src.hints||[]){if(!['hours','closed','fee'].includes(h.kind)||h.kind==='hours'&&facts.length||candidates.some(x=>x.kind===h.kind&&x.value===h.value))continue;candidates.push({...h,src});}}
   for(const h of candidates.slice(0,8)){v.append(el('p',({hours:'公開時間',closed:'休館日',fee:'料金'}[h.kind])+'候補：'+h.value),el('small','機械読取・対象や例外未確認／資料取得 '+new Date(h.src.lastSuccess).toLocaleString('ja-JP')+(h.src.state==='unavailable'?'（前回成功分）':'')));link(v,'掲載元',h.src.url);}
   if(osm?.value){const o=osm.value;if(o.hours){v.append(el('p','公開時間・休館日ルール：'+jaHours(o.hours)));if(jaHours(o.hours)!==o.hours)v.append(el('small','原データ：'+o.hours));}else v.append(el('p','公開時間・定休日：地図に登録なし'));if(o.fee||o.charge)v.append(el('p','料金：'+(jaFee(o.charge)||({yes:'有料（金額未登録）',no:'無料との登録',donation:'寄付制',permissive:'条件付き'}[o.fee]||o.fee))));else v.append(el('p','料金：未登録'));if(o.access)v.append(el('p','公開範囲・アクセス：'+({yes:'公開との登録',no:'非公開との登録',private:'私有・一般利用不可との登録',permissive:'管理者の許可による利用',customers:'利用者限定'}[o.access]||o.access)));v.append(el('small','取得 '+new Date(osm.at).toLocaleString('ja-JP')+(osm.stored?'（保存済み）':'')+'／地図登録の参考値、公式確認前'));link(v,'© OpenStreetMap contributors（ODbL）',o.url);v.append(el('br'));link(v,'地図データの利用条件','https://www.openstreetmap.org/copyright');}
   if(!facts.length&&!candidates.length&&!osm?.value)v.append(el('p','利用条件の一致する自動取得データなし。保存済み情報と公式案内をご確認ください。'));
   v.append(el('p','祝日・臨時休館・最終入場・年齢別料金は自動判定しません。'));if(c.official)link(v,'施設の公式案内',c.official);
  }catch{if(alive())v.replaceChildren(el('p','最新の利用条件を取得できませんでした。保存済み案内を確認してください。'));}};
  queueMicrotask(()=>{if(!alive())return;if(!visitOnly)paintBear();if(!bearOnly)paintVisit();});
 }
 window.CASTLE_VISIT_LIVE={mount,checkBear,japanPoint,coverage,nearby,bearRows,osmMatch,officialFacts,jaHours,jaFee};
})();
