'use strict';
// Read-only, same-origin data distribution. No personal data leaves the device.
(()=>{
const SCHEMA=1, MAX=1500000, INTERVAL=6*60*60*1000, RETRY=15*60*1000, MIN_RECONNECT=60*1000;
const object=x=>!!x&&typeof x==='object'&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype;
const text=x=>typeof x==='string'&&x.length<=8000;
const date=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x+'T00:00:00Z'))&&new Date(x+'T00:00:00Z').toISOString().slice(0,10)===x;
const time=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/.test(x)&&Number.isFinite(Date.parse(x));
const url=x=>{try{const u=new URL(x);return text(x)&&u.protocol==='https:'&&!u.username&&!u.password&&!!u.hostname&&!['localhost','127.0.0.1','[::1]'].includes(u.hostname)}catch{return false}};
const int=(x,min,max)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
const arr=(x,fn,max=80)=>Array.isArray(x)&&x.length<=max&&x.every(fn);
const keys=(x,allowed)=>object(x)&&Object.keys(x).every(k=>allowed.includes(k));
const stringFields=['address','history','route','terrain','hours','closed','fee','notice','ratingReason','name','description'];
const urlFields=['official','accessSource','historySource','noticeSource','source','wikidata'];
const common=['address','hours','closed','fee','notice','noticeSource','official','temporary'];
function temporary(p){return keys(p,['start','end','text','source','kind','precision','values'])&&date(p.start)&&date(p.end)&&p.start<=p.end&&text(p.text)&&p.text.length>0&&url(p.source)&&['closure','restriction','hours','event','transport','schedule','fee'].includes(p.kind)&&(!('precision'in p)||text(p.precision))&&(!('values'in p)||keys(p.values,['hours','closed','fee'])&&Object.values(p.values).every(text));}
function record(x,museum=false){
 const allowed=museum?[...common,'name','description','source','checked']:[...common,'history','route','terrain','ratingReason','accessSource','historySource','wikidata','checked','level','walk','ratingSources','extraSources','catalog','stationCandidate','fieldSources','museums'];
 if(!keys(x,allowed)||museum&&(!text(x.name)||!x.name||!url(x.official)))return false;
 for(const [k,v] of Object.entries(x)){
  if(stringFields.includes(k)&&!text(v))return false;
  if(urlFields.includes(k)&&!url(v))return false;
  if(k==='checked'&&!date(v)||k==='level'&&!int(v,0,4)||k==='walk'&&!(typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=10000))return false;
  if(['ratingSources','extraSources'].includes(k)&&!arr(v,url))return false;
  if(k==='temporary'&&!arr(v,temporary))return false;
  if(k==='museums'&&!arr(v,m=>record(m,true),50))return false;
  if(k==='catalog'&&!(keys(v,['host','years','founder','status'])&&Object.values(v).every(text)))return false;
  if(k==='stationCandidate'&&!(keys(v,['name','km','notSuggested'])&&text(v.name)&&typeof v.km==='number'&&Number.isFinite(v.km)&&v.km>=0&&(!('notSuggested'in v)||typeof v.notSuggested==='boolean')))return false;
  if(k==='fieldSources'&&!(keys(v,[...allowed.filter(k=>stringFields.includes(k)||urlFields.includes(k)),'walk'])&&Object.values(v).every(url)))return false;
 }
 return true;
}
function validFeed(f){return keys(f,['schema','revision','publishedAt','castles'])&&f.schema===SCHEMA&&int(f.revision,1,Number.MAX_SAFE_INTEGER)&&time(f.publishedAt)&&object(f.castles)&&Object.keys(f.castles).length===300&&Array.from({length:300},(_,i)=>String(i+1)).every(k=>Object.hasOwn(f.castles,k)&&record(f.castles[k]));}
function validMeta(m){return keys(m,['schema','revision','publishedAt','bytes','sha256'])&&m.schema===SCHEMA&&int(m.revision,1,Number.MAX_SAFE_INTEGER)&&time(m.publishedAt)&&int(m.bytes,1,MAX)&&typeof m.sha256==='string'&&/^[a-f0-9]{64}$/.test(m.sha256);}
function validWatch(w){return keys(w,['schema','checkedAt','castles'])&&w.schema===SCHEMA&&(w.checkedAt===null||time(w.checkedAt))&&object(w.castles)&&Object.keys(w.castles).length<=300&&Object.entries(w.castles).every(([id,x])=>/^[1-9]\d{0,2}$/.test(id)&&+id<=300&&keys(x,['checked','changed','unavailable','baseline','links'])&&['checked','changed','unavailable','baseline'].every(k=>int(x[k],0,1000))&&arr(x.links,url,100));}
const parse=(s,validate)=>{const x=JSON.parse(s);if(!validate(x))throw Error('配信データの形式が不正です');return x;};
function policy(mode,online,connection){if(online===false)return 'offline';if(mode==='manual')return 'manual';if(connection?.saveData===true||connection?.type==='cellular'||['slow-2g','2g'].includes(connection?.effectiveType))return 'metered';const type=connection?.type;if(type==='wifi'||type==='ethernet')return 'allow';return mode==='auto'?'allow':'unknown';}
async function readBytes(r,max){if(!r.ok||r.status!==200)throw Error('取得失敗（HTTP '+r.status+'）');const len=Number(r.headers.get('content-length'));if(len>max)throw Error('配信ファイルが大きすぎます');if(!r.body){const b=await r.arrayBuffer();if(b.byteLength>max)throw Error('配信ファイルが大きすぎます');return new Uint8Array(b);}const reader=r.body.getReader(),parts=[];let n=0;try{for(;;){const {done,value}=await reader.read();if(done)break;n+=value.byteLength;if(n>max)throw Error('配信ファイルが大きすぎます');parts.push(value);}}finally{try{await reader.cancel()}catch{}reader.releaseLock();}const out=new Uint8Array(n);let at=0;for(const p of parts){out.set(p,at);at+=p.byteLength;}return out;}
const decode=b=>new TextDecoder('utf-8',{fatal:true}).decode(b);
async function digest(b){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(v=>v.toString(16).padStart(2,'0')).join('');}
// A bundled, validated baseline supersedes only older/equal published feed copies.
function obsoleteFeed(raw,baseline){if(typeof raw!=='string'||!validFeed(baseline))return false;try{return parse(raw,validFeed).revision<=baseline.revision;}catch{return false;}}
function start({baseline,onApply,onWatch,onStatus,onAllowed}){
 if(!validFeed(baseline))throw Error('同梱データが不正です');
 let feed=baseline,watch=null,busy=false,lastAttempt=0,lastOK=0,mode='auto',status='端末内の情報を使用中（自動取得待機）';
 const conn=navigator.connection||navigator.mozConnection||navigator.webkitConnection;
 const supported=location.protocol!=='file:'&&isSecureContext&&!!globalThis.crypto?.subtle;
 const prefix='shiro.archive.research-sync.v1:'+new URL('./',location.href).href+':';
 const read=k=>{try{return localStorage.getItem(prefix+k)}catch{return null}};
 const write=(k,v)=>localStorage.setItem(prefix+k,v);
 try{const m=read('mode');if(['auto','wifi','manual'].includes(m))mode=m;const raw=read('feed');if(raw&&raw.length<=MAX){const f=parse(raw,validFeed);if(f.revision>feed.revision)feed=f;else if(obsoleteFeed(raw,baseline)&&read('feed')===raw){try{localStorage.removeItem(prefix+'feed')}catch{}}}const w=read('watch');if(w&&w.length<=MAX)watch=parse(w,validWatch);const t=Number(read('lastOK'));if(Number.isFinite(t)&&t<=Date.now()&&t>=0)lastOK=t;}catch{}
 const report=()=>onStatus({revision:feed.revision,publishedAt:feed.publishedAt,mode,status,lastOK,busy,supported,network:policy(mode,navigator.onLine,conn),watchAt:watch?.checkedAt||null});
 if(feed!==baseline)onApply(feed.castles);if(watch)onWatch(watch);report();
 async function fetchFile(name,max,signal){const controller=new AbortController(),abort=()=>controller.abort(),t=setTimeout(abort,25000);if(signal?.aborted)abort();else signal?.addEventListener('abort',abort,{once:true});try{return await readBytes(await fetch(new URL(name,location.href),{cache:'no-cache',credentials:'omit',redirect:'error',signal:controller.signal}),max)}finally{clearTimeout(t);signal?.removeEventListener('abort',abort);}}
 async function check({manual=false,reconnect=false,skipPhotos=false,signal}={}){
  if(signal?.aborted)return {ok:false,status:'中止'};
  if(busy)return {ok:false,status:'別の情報更新が実行中です。'};
  if(!supported){status='自動更新は公開HTTPS版で利用できます。単体HTMLは同梱情報のみ。';report();return {ok:false,status};}
  const p=policy(mode,navigator.onLine,conn),now=Date.now();
  if(manual&&(conn?.saveData===true||conn?.type==='cellular')){status='モバイル通信・節約設定のため取得を保留しました。';report();return {ok:false,status};}
  if(p==='offline'||!manual&&(p!=='allow'||document.hidden)){status=p==='offline'?'オフライン：保存済み情報を使用':p==='unknown'?'Wi-Fiを判別できないため待機中':p==='metered'?'モバイル通信・節約設定のため待機中':p==='manual'?'手動更新モード':'画面表示時に確認';report();return {ok:false,status};}
  if(!manual&&(now-lastAttempt<(reconnect?MIN_RECONNECT:RETRY)||!reconnect&&now-lastOK<INTERVAL))return;
  busy=true;lastAttempt=now;status='公開されている最新情報を確認中…';report();let changed=false,watchError=false,storageError=false;
  if(!skipPhotos)try{Promise.resolve(onAllowed?.({manual,mode})).catch(()=>{})}catch{}
  try{
   const watchTask=fetchFile('research-watch.json',MAX,signal).then(v=>({v}),error=>({error}));const meta=parse(decode(await fetchFile('research-feed-meta.json',4096,signal)),validMeta);
   if(meta.revision<feed.revision)throw Error('配信版が古いため保存済み情報を維持します');
   if(meta.revision>feed.revision){
    const bytes=await fetchFile('research-feed.json',MAX,signal);
    if(bytes.byteLength!==meta.bytes||await digest(bytes)!==meta.sha256)throw Error('整合性検査に失敗しました');
    const raw=decode(bytes),candidate=parse(raw,validFeed);
    if(candidate.revision!==meta.revision||candidate.publishedAt!==meta.publishedAt)throw Error('配信版が一致しません');
    // Commit to a dedicated storage key before making the data visible. Never touch visit records.
    if(signal?.aborted)throw Error('中止');try{write('feed',raw)}catch{storageError=true;}feed=candidate;onApply(candidate.castles);changed=true;
   }
   try{const watched=await watchTask;if(watched.error)throw watched.error;const raw=decode(watched.v),w=parse(raw,validWatch);if(signal?.aborted)throw Error('中止');if(!watch?.checkedAt||w.checkedAt&&w.checkedAt>watch.checkedAt){try{write('watch',raw)}catch{storageError=true;}watch=w;onWatch(w);}else if(!w.checkedAt||w.checkedAt<watch.checkedAt)watchError=true;}catch{watchError=true;}
   if(!watchError&&!signal?.aborted){lastOK=Date.now();try{write('lastOK',String(lastOK))}catch{}}
   status=(changed?(storageError?'確認済みの新しい情報をオンラインで表示中。':'確認済みの新しい情報を保存しました。'):'公開済み情報は最新です。')+(watchError?' 公式ページの監視結果は取得できませんでした。':'')+(storageError?' 端末への保存は未確認です。':'');
   return {ok:!watchError&&!signal?.aborted,status:signal?.aborted?'中止：取得済み情報は保持。':status,date:feed.publishedAt,watchAt:watch?.checkedAt||null};
  }catch(e){status='更新できませんでした。保存済み情報を使用します。'+(e.name==='AbortError'?'（通信タイムアウト）':'（'+String(e.message||'通信エラー').slice(0,150)+'）');return {ok:false,status:signal?.aborted?'中止：取得済み情報は保持。':status};}
  finally{busy=false;report();}
 }
 function setMode(m){if(!['auto','wifi','manual'].includes(m))return;mode=m;try{write('mode',m)}catch{}status=m==='manual'?'手動更新：バックグラウンド取得を停止':m==='wifi'?'Wi-Fi自動更新を有効にしました。':'通信可能時の自動取得を有効にしました。';report();if(m!=='manual')check({reconnect:true});}
 window.addEventListener('online',()=>check({reconnect:true}));window.addEventListener('offline',()=>{status='オフライン：保存済み情報を使用';report()});window.addEventListener('focus',()=>check());document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()});conn?.addEventListener?.('change',()=>check({reconnect:true}));setInterval(()=>check(),60000);setTimeout(()=>check(),0);
 return {check,setMode,getState:()=>({publishedAt:feed.publishedAt,revision:feed.revision,lastOK,watchAt:watch?.checkedAt||null,busy})};
}
window.CASTLE_INFO_SYNC={start,validFeed,validMeta,validWatch,policy,obsoleteFeed};
})();
