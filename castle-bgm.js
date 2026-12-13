/* Castle background music: shared, explicitly saved OFFLINE packs; no automatic network requests. */
(()=>{'use strict';
const TRACKS=[{"id":"morning","title":"Morning","author":"しゃろう","url":"https://opentracks.com/bgm/detail/2445","file":"bgm-pack-morning.bin","size":5838878,"audioSize":6611648,"sha256":"099f56ed17c2abb53405fd073215060a200091f1989a552579a44861700ee80b","compression":"gzip"},{"id":"irish","title":"爽やかなアイリッシュ的なBGM","author":"鷹尾まさき","url":"https://opentracks.com/bgm/detail/1836","file":"bgm-pack-irish.bin","size":3199502,"audioSize":3458897,"sha256":"cdc2eca20af5369ec8da046b9d5279b72b380d8513fde3b5075c28684ce78d1a","compression":"gzip"},{"id":"nighttrain","title":"夜行列車を待つ","author":"かずち","url":"https://opentracks.com/bgm/detail/3545","file":"bgm-pack-nighttrain.bin","size":2213748,"audioSize":2406016,"sha256":"adaca39a071cf121a2ac8665af6cfa47fa89fe5a6a5c1644eba57dc379744782","compression":"gzip"},{"id":"afternoon","title":"昼下がりのお遊戯的なBGM","author":"鷹尾まさき","url":"https://opentracks.com/bgm/detail/3442","file":"bgm-pack-afternoon.bin","size":3504840,"audioSize":3824607,"sha256":"aa9afff8ef9d5bd81bbb7288794ec88242194cf677392f1341d213fcd3170784","compression":"gzip"},{"id":"garden","title":"garden","author":"稿屋 隆","url":"https://opentracks.com/bgm/detail/146","file":"bgm-pack-garden.bin","size":1347234,"audioSize":1348996,"sha256":"942091855e7eee53633df70bfb4f59fc8ecd62ab6450ecb30c47661fcd080545","compression":"gzip"}];
const BY_ID=new Map(TRACKS.map(t=>[t.id,t]));
const BUILTIN='castle-study-original',BUILTIN_TITLE='城の記憶（内蔵・オリジナル）';
// Original instrumental loops rendered locally; no audio download required.
const LESSON_THEMES=Object.freeze({[BUILTIN]:{title:BUILTIN_TITLE,beat:.84,kind:'study',chords:[[57,60,64,69],[53,57,60,65],[55,59,62,67],[52,55,59,64],[57,60,64,69],[50,53,57,62],[53,57,60,65],[52,56,59,64]]},...{"castle-opening":{"title":"歴史の扉（導入）・内蔵","beat":0.77,"kind":"open","chords":[[55,59,62,67],[52,55,59,64],[48,52,55,60],[50,54,57,62],[55,59,62,67],[52,55,59,64],[48,52,55,60],[50,54,57,62]]},"castle-structure":{"title":"石垣と曲輪（地形・構造）・内蔵","beat":0.92,"kind":"structure","chords":[[50,57,62,65],[53,57,60,65],[55,62,67,70],[57,60,64,69],[50,57,62,65],[53,57,60,65],[55,62,67,70],[57,60,64,69]]},"castle-tension":{"title":"迫る時代（対立）・内蔵","beat":0.68,"kind":"tension","chords":[[45,52,57,60],[41,48,53,57],[43,50,55,58],[44,51,56,59],[45,52,57,60],[41,48,53,57],[43,50,55,58],[44,51,56,59]]},"castle-battle":{"title":"歴史の転機（合戦）・内蔵","beat":0.53,"kind":"battle","chords":[[50,57,62,65],[48,55,60,63],[46,53,58,62],[45,52,57,61],[50,57,62,65],[48,55,60,63],[46,53,58,62],[45,52,57,61]]},"castle-reflect":{"title":"残された記憶（追悼）・内蔵","beat":1.08,"kind":"reflect","chords":[[57,60,64,69],[53,57,60,65],[48,52,55,60],[52,55,59,64],[57,60,64,69],[53,57,60,65],[48,52,55,60],[52,55,59,64]]},"castle-outcome":{"title":"新しい時代（変化）・内蔵","beat":0.81,"kind":"outcome","chords":[[48,55,60,64],[55,59,62,67],[57,60,64,69],[53,57,60,65],[48,55,60,64],[55,59,62,67],[57,60,64,69],[53,57,60,65]]},"castle-visit":{"title":"城跡を歩く（現地）・内蔵","beat":0.96,"kind":"visit","chords":[[60,64,67,72],[55,59,62,67],[57,60,64,69],[53,57,60,65],[60,64,67,72],[55,59,62,67],[57,60,64,69],[53,57,60,65]]}}});
function lessonTheme(frame={},index=0,count=0){
 const t=String(frame.title||''),v=String(frame.visual||''),type=frame.studyCard?.type||'';
 if(/最期|戦死|犠牲|被害|悲劇|虐殺|追悼|壊滅|落命|自害|切腹|喪失|人々の苦しみ/.test(t))return 'castle-reflect';
 if(/落城|滅亡|敗走|撤退|崩壊/.test(t))return 'castle-reflect';
 if(/逆転|転機|奇襲|反撃|決起/.test(t))return 'castle-battle';
 if(/同盟|外交|交渉|密約|離反|政変/.test(t))return 'castle-tension';
 if(/進軍|出陣|行軍|遠征/.test(t))return 'castle-tension';
 if(/占領|領土|領地|勢力拡大|統一/.test(t))return 'castle-outcome';
 if(/現在|現地|見学|遺構|復元|展示|訪ね|史跡を歩|保存|資料館|博物館/.test(t)||type==='present')return 'castle-visit';
 if(/戦後|和睦|講和|降伏|結果|決着後|影響|再編|その後|歴史的意義|まとめ|終結|復習/.test(t))return 'castle-outcome';
 if(/構造|縄張り|地形|曲輪|石垣|堀|建築|防御|立地|改修/.test(t)||type==='structure')return 'castle-structure';
 if(/背景|導入|概要|位置|はじめ|時代の入口/.test(t)||index===0)return 'castle-opening';
 if(/前哨|対立|遠征|進出|準備|包囲|緊張|開戦前|集結|争い/.test(t))return 'castle-tension';
 if(/合戦|戦闘|攻防|開戦|戦い|進軍|決戦|攻城|激突|勝利|敗北/.test(t))return 'castle-battle';
 if(frame.battleState&&v==='battle')return 'castle-tension';
 if(count>1&&index===count-1)return 'castle-outcome';
 return BUILTIN;
}
function originalStudySamples(sampleRate=22050,id=BUILTIN){
 const {beat,chords,kind}=LESSON_THEMES[id]||LESSON_THEMES[BUILTIN],bars=8,n=Math.round(sampleRate*beat*4*bars),data=new Float32Array(n);
 const freq=m=>440*Math.pow(2,(m-69)/12);
 function pluck(m,at,amp,decay){const start=Math.round(at*sampleRate),f=freq(m),length=Math.round(Math.min(4,decay*5)*sampleRate);for(let i=0;i<length;i++){const t=i/sampleRate,env=(1-Math.exp(-t*95))*Math.exp(-t/decay),a=2*Math.PI*f*t;data[(start+i)%n]+=amp*env*(.76*Math.sin(a)+.19*Math.sin(2*a)+.05*Math.sin(3*a));}}
 for(let bar=0;bar<bars;bar++){const c=chords[bar],t=bar*4*beat;
 if(kind==='battle'||kind==='tension'){for(let k=0;k<8;k++){pluck(c[0]-12,t+k*beat/2,k%4===0?.10:.035,.22);if(k%2===0)pluck(c[k/2],t+k*beat/2,.055,.32)}pluck(c[2]-12,t+2*beat,.07,.4)}
 else if(kind==='reflect'){pluck(c[0]-12,t,.08,1.9);pluck(c[2],t+beat,.07,1.3);pluck(c[1],t+3*beat,.055,1.4);pluck(c[3],t+3.5*beat,.027,1)}
 else if(kind==='structure'){pluck(c[0]-12,t,.08,1.1);for(let k=0;k<4;k++)pluck(c[k],t+k*beat,.07,.75)}
 else if(kind==='visit'){pluck(c[0]-12,t,.07,1.2);for(let k=0;k<3;k++)pluck(c[[1,3,2][k]],t+(k+.4)*beat,.055,.95)}
 else{pluck(c[0]-12,t,.11,1.2);pluck(c[0]-12,t+2*beat,.07,.8);for(let k=0;k<4;k++){pluck(c[[0,2,1,3][k]],t+k*beat,.095,.62);if(k%2===0)pluck(c[(k+1)%4]+12,t+(k+.5)*beat,.037,.54)}}
 }
 for(let i=0;i<n;i++)data[i]=Math.max(-.75,Math.min(.75,data[i]));return data;
}
function selectMusic(id,available,mode,state,choice){if(state?.active&&state.track&&state.track!=='auto'){if(!lessonCanPlay(state))return null;if(Object.hasOwn(LESSON_THEMES,state.track))return choice==='declined'?null:state.track;if(safeIds.has(state.track))return choice==='accepted'&&available.has(state.track)?state.track:choice==='declined'?null:BUILTIN;}const selected=choice==='accepted'?choose(id,available,mode):null;return selected||(id&&choice!=='declined'&&state?.active&&lessonCanPlay(state)?BUILTIN:null)}
function downloadTrackUrl(t,origin){return new URL('/offline-tools/'+t.file,origin).href}
const KEY='castle-bgm-settings:v1',OWN='castle-bgm-packs:v1',SHARED='offline-game-bgm52';
const safeIds=new Set(TRACKS.map(t=>t.id));
function route(region,dialogs,mode='auto',gameResult=false){if(dialogs.includes('castle-bgm-consent'))return null;const game=dialogs.includes('castle-game-dialog');if(mode==='game'&&!game)return null;if(mode==='quiet')return 'nighttrain';if(game)return gameResult?'afternoon':'garden';if(dialogs.some(id=>/^(history-library-dialog|detail|museum-detail|premium-castle-detail|people-dialog|history-atlas-dialog|rail-dialog|wiki.*dialog)$/.test(id)))return 'nighttrain';if(dialogs.some(id=>/^(journal|daily-dialog|castle-medals-dialog|trophy.*dialog)$/.test(id)))return 'afternoon';return region==='eu'?'irish':'morning'}
function choose(id,available,mode='auto'){if(!id)return null;if(available.has(id)&&safeIds.has(id))return id;if(mode==='quiet')return null;return ['nighttrain','afternoon','morning','irish','garden'].find(x=>safeIds.has(x)&&available.has(x))||null}
function settings(raw){return {choice:['accepted','declined'].includes(raw?.choice)?raw.choice:'pending',enabled:raw?.enabled!==false,volume:Number.isFinite(raw?.volume)?Math.max(0,Math.min(35,raw.volume)):6,mode:['auto','quiet','game'].includes(raw?.mode)?raw.mode:'auto',se:raw?.se!==false,seVolume:Number.isFinite(raw?.seVolume)?Math.max(0,Math.min(100,raw.seVolume)):45}}
function lessonCanPlay(state){return !state?.active||!!state.playing&&!state.muted}
function lessonGain(volume,state){const base=volume/100;if(!state?.active)return base;if(!lessonCanPlay(state))return 0;return state.duck?Math.min(.06,base*.30):base*.8}
function lessonNarrating(state){return !!(state?.active&&state.playing&&state.spoken)}
function compatible(row,t){return !!row&&row.id===t.id&&row.packHash===t.sha256&&row.compression==='gzip'&&row.blob?.size===t.size&&typeof row.blob.arrayBuffer==='function'}
function header(id){return Uint8Array.from(('OFBGM1\0'+id+'\0').split(''),c=>c.charCodeAt(0))}
function unpackBytes(data,t){const h=header(t.id),b=new Uint8Array(data);if(b.length!==h.length+t.audioSize||h.some((v,i)=>b[i]!==v))throw Error('音源形式が一致しません');return b.slice(h.length).buffer}
// A blocked resume may stay pending until a real tap. Never let it lock out later gestures.
function setAudioSession(nav,playing){try{if(nav?.audioSession)nav.audioSession.type=playing?'playback':'auto'}catch{}}
function resumeAudio(c,ready){if(!c||c.state==='closed')return false;try{if(c.state==='running'){ready();return true}Promise.resolve(c.resume()).then(()=>{if(c.state==='running')ready()},()=>{});return true}catch{return false}}
// Short, original award jingles. Imported CC BY audio, when available, replaces these per tier.
const MEDAL_TIERS=Object.freeze(['bronze','silver','gold','crystal','legend']);
const MEDAL_AUDIO=Object.freeze({}); // MEDAL_AUDIO_GENERATED
const MEDAL_CUES=Object.freeze({
 bronze:{length:1.12,notes:[[72,0,.18,.17],[76,.14,.22,.17],[79,.31,.28,.16],[84,.49,.59,.18],[76,.49,.54,.06],[79,.49,.54,.07]]},
 silver:{length:1.86,notes:[[60,0,.25,.09],[72,0,.2,.14],[76,.17,.19,.15],[79,.34,.2,.15],[81,.51,.22,.13],[79,.75,.21,.15],[84,.94,.85,.19],[76,.94,.78,.08],[79,.94,.78,.08],[60,.94,.76,.08]]},
 gold:{length:2.80,notes:[[55,0,.36,.1],[67,0,.25,.16],[72,.24,.24,.16],[76,.48,.24,.15],[79,.72,.32,.18],[60,.72,.36,.09],[77,1.11,.27,.14],[74,1.39,.25,.14],[79,1.65,.24,.16],[84,1.90,.86,.19],[72,1.90,.82,.09],[76,1.90,.82,.09],[79,1.90,.82,.08],[60,1.90,.84,.11]]},
 crystal:{length:3.65,notes:[[60,0,.78,.07],[72,0,.38,.12],[76,.24,.34,.14],[79,.48,.34,.14],[83,.72,.38,.15],[86,1.05,.42,.15],[84,1.39,.42,.15],[81,1.72,.42,.13],[79,2.05,.35,.14],[84,2.36,1.23,.18],[88,2.55,.92,.10],[72,2.36,1.1,.08],[76,2.36,1.1,.07],[79,2.36,1.1,.07],[60,2.36,1.1,.08]]},
 legend:{length:5.25,notes:[[48,0,.56,.12],[60,0,.4,.16],[67,.32,.28,.14],[72,.59,.36,.16],[76,.9,.35,.16],[79,1.22,.48,.18],[55,1.22,.48,.10],[77,1.75,.32,.16],[74,2.06,.34,.14],[79,2.4,.39,.16],[83,2.78,.38,.17],[84,3.12,.46,.19],[72,3.12,.46,.10],[86,3.61,.36,.17],[88,3.97,1.22,.18],[84,3.97,1.2,.11],[79,3.97,1.16,.09],[76,3.97,1.15,.09],[60,3.97,1.12,.13]]}
});
function highestMedalTier(awards){let best=-1;for(const d of Array.isArray(awards)?awards:[]){const i=MEDAL_TIERS.indexOf(d?.tier);if(i>best)best=i;}return best<0?null:MEDAL_TIERS[best];}
if(typeof module==='object'&&module.exports)module.exports={MEDAL_TIERS,MEDAL_CUES,MEDAL_AUDIO,highestMedalTier,LESSON_THEMES,lessonTheme,TRACKS,route,choose,settings,compatible,header,unpackBytes,resumeAudio,setAudioSession,migrateBgmLevel,lessonCanPlay,lessonGain,lessonNarrating,originalStudySamples,selectMusic,downloadTrackUrl,BUILTIN};
if(typeof window==='undefined'||typeof document==='undefined')return;
function migrateBgmLevel(raw,done){const c=settings(raw);if(!done&&Number.isFinite(raw?.volume))c.volume=Math.round(c.volume*.45);return c}
let cfg=settings(null);try{cfg=migrateBgmLevel(JSON.parse(localStorage.getItem(KEY)||'null'),localStorage.getItem('castle-bgm-level-10119')==='1');localStorage.setItem(KEY,JSON.stringify(cfg));localStorage.setItem('castle-bgm-level-10119','1');if(localStorage.getItem('castle-se-level-10118')!=='1'){if(cfg.seVolume===12)cfg.seVolume=45;localStorage.setItem(KEY,JSON.stringify(cfg));localStorage.setItem('castle-se-level-10118','1')}}catch{}
const $=id=>document.getElementById(id),status=$('castle-bgm-status'),dlg=$('castle-bgm-consent'),toggle=$('castle-bgm-enabled'),volume=$('castle-bgm-volume'),volumeOut=$('castle-bgm-volume-value'),saveBtn=$('castle-bgm-save'),promptStatus=$('castle-bgm-prompt-status'),accept=$('castle-bgm-accept'),skip=$('castle-bgm-skip');
if(!dlg||!toggle||!volume)return;
let ctx=null,autoAttempted=false,active=true,items=new Map(),reading=null,job=null,serial=0,request=null,source=null,sourceGain=null,master=null,failed=null,currentId=null,storageError=false,gameResult=false,retiring=new Set(),decoded=new Map(),lastFx=-1000,lastFxKind='',lastGesture=-Infinity,fxSerial=0,ownIds=new Set(),sharedIds=new Set(),deleteBusy=false,failedIds=new Set(),lastError='',sessionTimer=null;
function audioSession(on){setAudioSession(navigator,!!(on||active&&!document.hidden&&lessonNarrating(lessonState)))}
let lessonState=null,medalActive=null;const fxNodes=new Set();
function effectiveVolume(){return lessonState?.active&&Number.isFinite(lessonState.volume)?lessonState.volume:cfg.volume}
function wantsMusic(){return lessonCanPlay(lessonState)&&(cfg.choice==='accepted'||cfg.choice!=='declined'&&lessonState?.active)&&cfg.enabled&&effectiveVolume()>0&&active&&!document.hidden&&!!scene()}
function persist(){try{localStorage.setItem(KEY,JSON.stringify(cfg))}catch{}}
function db(name,create){return new Promise((ok,no)=>{if(!window.indexedDB)return no(Error('端末内保存非対応'));const q=indexedDB.open(name,1);q.onupgradeneeded=()=>{if(!create){q.transaction.abort();return}if(!q.result.objectStoreNames.contains('tracks'))q.result.createObjectStore('tracks',{keyPath:'id'})};q.onerror=()=>no(q.error||Error('保存領域を開けません'));q.onblocked=()=>no(Error('保存領域が使用中'));q.onsuccess=()=>{if(!q.result.objectStoreNames.contains('tracks')){q.result.close();no(Error('音源未保存'))}else ok(q.result)}})}
async function rows(name,create){const d=await db(name,create);try{return await new Promise((ok,no)=>{const tx=d.transaction('tracks','readonly'),q=tx.objectStore('tracks').getAll();tx.oncomplete=()=>ok(q.result||[]);tx.onabort=tx.onerror=()=>no(tx.error||Error('読込失敗'))})}finally{d.close()}}
async function put(row){const d=await db(OWN,true);try{await new Promise((ok,no)=>{const tx=d.transaction('tracks','readwrite');tx.objectStore('tracks').put(row);tx.oncomplete=ok;tx.onabort=tx.onerror=()=>no(tx.error||Error('保存失敗'))})}finally{d.close()}}
async function load(){if(reading)return reading;reading=(async()=>{try{const result=await Promise.allSettled([rows(SHARED,false),rows(OWN,true)]),next=new Map();sharedIds=new Set();ownIds=new Set();for(let i=0;i<result.length;i++){const r=result[i];if(r.status!=='fulfilled')continue;for(const x of r.value){const t=BY_ID.get(x.id);if(t&&compatible(x,t)){(i===0?sharedIds:ownIds).add(x.id);if(!next.has(x.id))next.set(x.id,x)}}}items=next;storageError=result.every(r=>r.status==='rejected');failedIds.clear();failed=null;lastError=''}finally{reading=null;ui();sync()}})();return reading}
async function validate(blob,t){const data=await blob.arrayBuffer();if(data.byteLength!==t.size)throw Error('音源容量が一致しません');if(!globalThis.crypto?.subtle)throw Error('音源検証非対応');const h=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),x=>x.toString(16).padStart(2,'0')).join('');if(h!==t.sha256)throw Error('音源ハッシュ不一致');if(typeof DecompressionStream!=='function')throw Error('この端末は圧縮音源非対応です');const reader=new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip')).getReader(),out=new Uint8Array(t.audioSize+header(t.id).length);let n=0;try{for(;;){const {value,done}=await reader.read();if(done)break;if(n+value.length>out.length)throw Error('音源展開容量不一致');out.set(value,n);n+=value.length}}finally{await reader.cancel().catch(()=>{})}if(n!==out.length)throw Error('音源展開容量不一致');return unpackBytes(out,t)}
async function deleteOwned(){if(job||deleteBusy||!confirm('城郭マップ専用の保存音源だけ削除しますか？ OFFLINEの音源は残ります。'))return;deleteBusy=true;stop();decoded.clear();try{const d=await db(OWN,true);try{await new Promise((ok,no)=>{const tx=d.transaction('tracks','readwrite');tx.objectStore('tracks').clear();tx.oncomplete=ok;tx.onabort=tx.onerror=()=>no(tx.error||Error('削除失敗'))})}finally{d.close()}cfg.enabled=false;persist();await load()}catch(e){status.textContent='音源の削除に失敗しました。'}finally{deleteBusy=false;ui()}}
function decode(c,data){return new Promise((ok,no)=>{try{const p=c.decodeAudioData(data,ok,no);if(p?.then)p.then(ok,no)}catch(e){no(e)}})}
function ui(){const enabled=cfg.enabled&&cfg.choice!=='declined';toggle.checked=enabled;volume.value=String(cfg.volume);volumeOut.textContent=cfg.volume+'%';$('castle-bgm-mode').value=cfg.mode;$('castle-se-enabled').checked=cfg.se;$('castle-se-volume').value=String(cfg.seVolume);$('castle-se-volume-value').textContent=cfg.seVolume+'%';const quick=$('castle-bgm-quick');quick.textContent=enabled?'BGM：オン':'BGM：オフ';quick.setAttribute('aria-pressed',String(enabled));const count=items.size;const start=$('castle-bgm-start');if(start){start.hidden=!(active&&!document.hidden&&enabled&&cfg.volume>0&&scene()&&!dlg.open&&(cfg.choice==='pending'||!reading&&!currentId||ctx?.state!=='running'));const label=cfg.choice==='pending'||!count&&!reading?'♪ BGMを保存':lastError?'♪ BGMを復旧':request?'♪ BGMを準備中':'♪ BGMを再生';if(start.textContent!==label)start.textContent=label;}const label=count===TRACKS.length?'利用条件・BGM設定':'BGMを保存（'+count+'/'+TRACKS.length+'曲）';if(saveBtn.textContent!==label)saveBtn.textContent=label;accept.disabled=!!job||deleteBusy;skip.disabled=false;$('castle-bgm-delete').disabled=!!job||deleteBusy||!ownIds.size;accept.textContent=job?'保存中…':count===TRACKS.length?'同意してBGMを使う':'同意して保存';skip.textContent=job?'中止':'×';skip.setAttribute('aria-label',job?'保存を中止':'閉じる');const message=!enabled?'BGM：OFF':cfg.choice==='pending'&&!currentId?'BGM：内蔵教材BGM利用可・追加音源は初回同意が必要':storageError&&currentId!==BUILTIN?'音源保存領域を開けません':currentId?'再生中：'+(BY_ID.get(currentId)?.title||BUILTIN_TITLE)+' ／ '+(ctx?.state||'未開始'):lastError?'再生エラー：'+lastError:reading?'保存音源を確認中':!count?'BGM：音源未保存':request?'BGM：音源を展開・準備中':ctx?.state!=='running'?'BGM：再生許可待ち（'+(ctx?.state||'未開始')+'）':'BGM：再生準備中';if(status.textContent!==message)status.textContent=message;const saved=$('castle-bgm-storage');saved.textContent='共用 '+sharedIds.size+' 曲 ／ 城アプリ専用 '+[...ownIds].filter(id=>!sharedIds.has(id)).length+' 曲';}
function dispose(node,gain){try{node.stop()}catch{}try{node.disconnect();gain?.disconnect()}catch{}}
function stop(){serial++;request=null;if(source)dispose(source,sourceGain);source=null;sourceGain=null;currentId=null;for(const rec of retiring)dispose(rec.node,rec.gain);retiring.clear()}
function fadeOut(node,gain){if(!node)return;if(!gain||!ctx||ctx.state!=='running'){dispose(node,gain);return}const rec={node,gain};retiring.add(rec);node.onended=()=>{retiring.delete(rec);dispose(node,gain)};try{const t=ctx.currentTime;gain.gain.cancelScheduledValues(t);gain.gain.setValueAtTime(gain.gain.value,t);gain.gain.linearRampToValueAtTime(0,t+.45);node.stop(t+.48)}catch{retiring.delete(rec);dispose(node,gain)}}
async function getBuffer(id,entry){if(Object.hasOwn(LESSON_THEMES,id)){const cached=decoded.get(id);if(cached?.ctx===ctx)return cached.buffer;const raw=originalStudySamples(22050,id),buffer=ctx.createBuffer(1,raw.length,22050);buffer.getChannelData(0).set(raw);decoded.set(id,{ctx,buffer,memory:raw.byteLength,hash:'original-v2'});while(decoded.size>3)decoded.delete(decoded.keys().next().value);return buffer}const t=BY_ID.get(id),cached=decoded.get(id);if(cached?.hash===entry.packHash&&cached.ctx===ctx){decoded.delete(id);decoded.set(id,cached);return cached.buffer}const raw=await validate(entry.blob,t);let buffer;try{buffer=await decode(ctx,raw.slice(0))}catch(error){const AC=window.OfflineAudioContext||window.webkitOfflineAudioContext;if(!AC)throw error;buffer=await decode(new AC(1,1,24000),raw)}if(!buffer||buffer.duration<1||buffer.duration>600)throw Error('音源の長さが不正');const memory=buffer.length*buffer.numberOfChannels*4;if(memory<=28*1024*1024){decoded.set(id,{hash:entry.packHash,ctx,buffer,memory});let sum=[...decoded.values()].reduce((a,b)=>a+b.memory,0);while(decoded.size>2||sum>28*1024*1024){const key=decoded.keys().next().value;sum-=decoded.get(key).memory;decoded.delete(key)}}return buffer}
function unlock(user=true){if(!active||document.hidden||(!cfg.se&&(!cfg.enabled||cfg.choice==='declined')))return;try{if(wantsMusic())audioSession(true);const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;if(!ctx||ctx.state==='closed'){stop();decoded.clear();ctx=new AC();master=ctx.createGain();master.gain.value=cfg.volume/100;master.connect(ctx.destination);const captured=ctx;ctx.addEventListener?.('statechange',()=>{if(captured!==ctx)return;if(ctx.state==='running')sync();else{stop();ui()}})}if(ctx.state==='running'){sync();return}if(!user&&autoAttempted)return;if(!user)autoAttempted=true;const captured=ctx;resumeAudio(captured,()=>{if(captured===ctx&&active&&!document.hidden)sync()});ui()}catch{ui()}}
function autoStart(){if(wantsMusic())unlock(false)}
function recover(){if(cfg.choice!=='accepted'||!items.size&&!reading){openPrompt();return}failedIds.clear();failed=null;lastError='';decoded.clear();stop();if(wantsMusic()){try{if(navigator.audioSession)navigator.audioSession.type='ambient'}catch{}clearTimeout(sessionTimer);sessionTimer=setTimeout(()=>{if(wantsMusic()){audioSession(true);sync()}},0)}unlock(true);void load();sync()}
function scene(){if(lessonState?.active&&lessonState.track&&lessonState.track!=='auto'&&!dlg.open)return lessonState.track;const region=document.querySelector('[data-region="eu"][aria-pressed="true"]')?'eu':'jp';return route(region,[...document.querySelectorAll('dialog[open]')].map(x=>x.id),cfg.mode,gameResult)}
function sync(){let wanted=wantsMusic()?selectMusic(scene(),new Map([...items].filter(([id])=>!failedIds.has(id))),cfg.mode,lessonState,cfg.choice):null;if(wanted&&failedIds.has(wanted))wanted=lessonState?.active&&!failedIds.has(BUILTIN)?BUILTIN:null;if(!wanted){if(request||source||retiring.size)stop();if(!wantsMusic())audioSession(false);ui();return}if(!ctx||ctx.state!=='running'){ui();return}master.gain.setTargetAtTime(lessonGain(effectiveVolume(),lessonState)*(medalActive?.ctx===ctx? .22:1),ctx.currentTime,.12);if(wanted===currentId){if(request){serial++;request=null}ui();return}if(wanted===request||wanted===failed)return;request=wanted;const generation=++serial,entry=items.get(wanted);getBuffer(wanted,entry).then(buffer=>{if(generation!==serial||request!==wanted||!active||document.hidden||!cfg.enabled||ctx.state!=='running'){if(generation===serial)request=null;return}const next=ctx.createBufferSource(),gain=ctx.createGain(),t=ctx.currentTime;next.buffer=buffer;next.loop=true;gain.gain.value=0;next.connect(gain);gain.connect(master);next.start();gain.gain.linearRampToValueAtTime(1,t+.45);if(source)fadeOut(source,sourceGain);source=next;sourceGain=gain;currentId=wanted;request=null;failed=null;ui()}).catch(error=>{if(generation===serial){request=null;failed=wanted;failedIds.add(wanted);lastError=String(error?.message||error||'デコード失敗').slice(0,180);console.warn('Castle BGM',wanted,lastError);ui();sync()}})}
// Original synthesized UI earcons; frequency, delay, duration, gain, waveform, optional slide.
const UI_FX=Object.freeze({
 medalUnlock:[[523,0,.18,.12,'triangle'],[659,.13,.19,.12,'triangle'],[784,.26,.20,.12,'triangle'],[1047,.40,.55,.13,'sine'],[523,.40,.55,.08,'sine'],[659,.40,.55,.08,'sine'],[784,.40,.55,.08,'sine'],[1319,.56,.33,.07,'sine']],
 historyTurning:[[110,0,.25,.12,'triangle',55],[330,.13,.22,.09,'sine',660]],
 historyTerritory:[[220,0,.14,.09,'triangle',440],[523,.10,.18,.10,'sine',784]],
 historyImportant:[[392,0,.15,.09,'sine'],[587,.12,.24,.10,'sine']],
 historyFall:[[165,0,.25,.10,'triangle',82],[110,.15,.30,.08,'sine',55]],
 tap:[[420,0,.065,.12,'triangle',360]],
 select:[[523,0,.085,.16,'sine'],[659,.045,.10,.17,'sine']],
 open:[[330,0,.115,.16,'triangle',415],[523,.045,.13,.19,'sine',659],[784,.095,.11,.09,'sine']],
 close:[[659,0,.085,.16,'sine',523],[392,.045,.13,.17,'triangle',294]],
 region:[[392,0,.095,.17,'sine'],[523,.055,.115,.18,'sine']],
 tab:[[587,0,.07,.15,'sine'],[740,.033,.08,.10,'sine']],
 zoomIn:[[440,0,.085,.13,'sine',670]],
 zoomOut:[[540,0,.085,.13,'sine',345]],
 on:[[440,0,.075,.13,'triangle'],[660,.04,.09,.14,'sine']],
 off:[[500,0,.075,.13,'sine'],[330,.04,.09,.12,'triangle']],
 confirm:[[523,0,.105,.15,'sine'],[659,.055,.12,.16,'sine'],[784,.115,.16,.16,'sine']],
 undo:[[440,0,.08,.13,'triangle',340],[392,.042,.085,.1,'sine']],
 search:[[490,0,.075,.12,'sine',570]],
 link:[[660,0,.085,.12,'sine',810]],
 reset:[[370,0,.08,.12,'triangle'],[440,.045,.09,.14,'sine']],
 visit:[[392,0,.17,.16,'triangle'],[523,.12,.16,.17,'triangle'],[659,.24,.16,.17,'triangle'],[784,.36,.48,.16,'triangle'],[523,.36,.48,.10,'sine'],[659,.36,.48,.10,'sine'],[262,.36,.48,.07,'sine'],[1047,.44,.32,.08,'sine']]
});
function stopUIEffects(){fxSerial++;for(const o of fxNodes)try{o.stop()}catch{}fxNodes.clear();}
function finishMedal(rec){
 if(medalActive!==rec)return;
 medalActive=null;clearTimeout(rec.timer);
 for(const n of rec.nodes)try{n.stop();n.disconnect()}catch{}
 try{rec.bus?.disconnect()}catch{}
 if(active&&!document.hidden)sync();
}
function stopMedal(){if(medalActive)finishMedal(medalActive);}
function medalGain(rec){return Math.min(.85,Math.max(0,cfg.seVolume/100));}
function playMedal(awards){
 const tier=highestMedalTier(awards);
 if(!tier||!cfg.se||!cfg.seVolume||!active||document.hidden)return false;
 const rank=MEDAL_TIERS.indexOf(tier);
 if(medalActive&&MEDAL_TIERS.indexOf(medalActive.tier)>=rank)return false;
 stopMedal();stopUIEffects();lastFx=performance.now();lastFxKind='medalUnlock';
 if(!ctx||ctx.state==='closed')unlock(true);
 if(!ctx)return false;
 const captured=ctx,rec={ctx:captured,tier,nodes:[],bus:null,timer:null};
 medalActive=rec;
 const alive=()=>medalActive===rec&&captured===ctx&&captured.state==='running'&&cfg.se&&cfg.seVolume>0&&active&&!document.hidden;
 const start=async()=>{
  if(!alive()){finishMedal(rec);return;}
  try{
   rec.bus=captured.createGain();rec.bus.gain.value=medalGain(rec);rec.bus.connect(captured.destination);sync();
   const imported=MEDAL_AUDIO[tier];let buffer=null;
   if(imported?.data){try{const bytes=Uint8Array.from(atob(imported.data),c=>c.charCodeAt(0));buffer=await decode(captured,bytes.buffer);if(!(buffer.duration>0&&buffer.duration<=8))buffer=null;}catch{}}
   if(!alive()){finishMedal(rec);return;}
   if(buffer){const node=captured.createBufferSource();node.buffer=buffer;node.connect(rec.bus);rec.nodes.push(node);node.onended=()=>finishMedal(rec);node.start();rec.timer=setTimeout(()=>finishMedal(rec),Math.ceil(buffer.duration*1000)+350);return;}
   const cue=MEDAL_CUES[tier],t=captured.currentTime;
   for(const [m,delay,duration,amp] of cue.notes){
    const at=t+delay,o=captured.createOscillator(),g=captured.createGain();
    o.type=m>=79?'sine':'triangle';o.frequency.setValueAtTime(440*2**((m-69)/12),at);
    g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(amp,at+.018);g.gain.exponentialRampToValueAtTime(.0001,at+duration);
    o.connect(g);g.connect(rec.bus);rec.nodes.push(o);o.onended=()=>{try{o.disconnect();g.disconnect()}catch{}};o.start(at);o.stop(at+duration+.02);
   }
   rec.timer=setTimeout(()=>finishMedal(rec),Math.ceil(cue.length*1000)+100);
  }catch{finishMedal(rec);}
 };
 rec.timer=setTimeout(()=>finishMedal(rec),1600);
 const play=()=>{if(medalActive!==rec)return;clearTimeout(rec.timer);rec.timer=setTimeout(()=>finishMedal(rec),10000);void start();};
 if(captured.state==='running')play();else if(!resumeAudio(captured,play))finishMedal(rec);
 return true;
}
function effect(kind='select'){
 if(kind==='medalUnlock'){playMedal([{tier:'bronze'}]);return;}
 if(medalActive)return;
 if(!cfg.se||!cfg.seVolume||!active||document.hidden)return;
 if(!Object.prototype.hasOwnProperty.call(UI_FX,kind))kind='tap';
 if(lessonState?.duck&&kind!=='visit'&&kind!=='medalUnlock'&&!kind.startsWith('history'))return;
 const now=performance.now(),priority=['open','close','confirm','visit'].includes(kind);
 if(lastFxKind==='medalUnlock'&&kind!=='medalUnlock'&&now-lastFx<1050)return;
 if(lastFxKind==='visit'&&kind!=='visit'&&kind!=='medalUnlock'&&now-lastFx<850)return;
 if(kind!=='visit'&&kind!=='medalUnlock'&&now-lastFx<(priority&&kind!==lastFxKind?0:85))return;
 if(!ctx||ctx.state==='closed')return;
 const request=++fxSerial,captured=ctx;lastFx=now;lastFxKind=kind;
 const play=()=>{
  if(request!==fxSerial||captured!==ctx||ctx.state!=='running'||!cfg.se||!cfg.seVolume||!active||document.hidden||performance.now()-now>450)return;
  const t=ctx.currentTime;
  for(const [freq,delay,duration,level,type,end] of UI_FX[kind]){
   try{const o=ctx.createOscillator(),g=ctx.createGain(),at=t+delay,peak=Math.max(.0002,cfg.seVolume/100*level*(kind.startsWith('history')&&lessonState?.duck?.valueOf()? .35:1));
    o.type=type;o.frequency.setValueAtTime(freq,at);if(end)o.frequency.exponentialRampToValueAtTime(end,at+duration*.80);
    g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(peak,at+.008);g.gain.exponentialRampToValueAtTime(.0001,at+duration);
    o.connect(g);g.connect(ctx.destination);fxNodes.add(o);o.onended=()=>{fxNodes.delete(o);o.disconnect();g.disconnect()};o.start(at);o.stop(at+duration+.012);
   }catch{}
  }
 };
 if(ctx.state==='running')play();else if(now-lastGesture<450)resumeAudio(ctx,play);
}
function openPrompt(){failed=null;promptStatus.textContent='追加BGM '+TRACKS.length+' 曲。城アプリだけで直接保存できます。OFFLINEのインストールは不要です。内蔵教材BGMは保存不要です。全曲約 '+(TRACKS.reduce((a,t)=>a+t.size,0)/1048576).toFixed(1)+' MiB。';if(!dlg.open)dlg.showModal();ui();void load()}
async function download(){if(job)return;unlock();job=new AbortController();const j=job;ui();try{await load();for(const t of TRACKS){if(j.signal.aborted)throw Error('中止');if(items.has(t.id)){try{await validate(items.get(t.id).blob,t);continue}catch{items.delete(t.id)}}if(!navigator.onLine)throw Error('不足分の保存にはWi-Fi接続が必要です');promptStatus.textContent='保存中 '+(items.size+1)+' / '+TRACKS.length+'：'+t.title;const u=downloadTrackUrl(t,location.origin);const r=await fetch(u,{cache:'no-store',redirect:'error',signal:j.signal});if(!r.ok)throw Error('配布音源を取得できません');const blob=await r.blob();const raw=await validate(blob,t);const AC=window.OfflineAudioContext||window.webkitOfflineAudioContext;if(AC){const b=await decode(new AC(1,1,24000),raw);if(!b||b.duration<1||b.duration>600)throw Error('音源を再生できません')}const row={id:t.id,blob,compression:'gzip',packHash:t.sha256,savedAt:Date.now()};await put(row);ownIds.add(t.id);items.set(t.id,row)}if(j.signal.aborted)throw Error('中止');cfg.choice='accepted';cfg.enabled=true;persist();failed=null;dlg.close();sync()}catch(e){promptStatus.textContent=j.signal.aborted?'保存を中止しました。保存済みの曲は次回再利用します。':'保存できません：'+String(e.message||e)+'。再試行できます。'}finally{job=null;ui()}}
function decline(){if(job){job.abort();return}if(cfg.choice==='pending'){cfg.choice='declined';cfg.enabled=false;persist()}dlg.close();sync()}
function setEnabled(on){cfg.enabled=on;failed=null;failedIds.clear();lastError='';if(cfg.enabled&&cfg.choice!=='accepted'){cfg.choice='pending';persist();openPrompt()}else{persist();unlock();sync()}ui()}
toggle.onchange=()=>setEnabled(toggle.checked);
$('castle-bgm-quick').onclick=()=>setEnabled(!(cfg.enabled&&cfg.choice!=='declined'));
$('castle-bgm-mode').onchange=e=>{cfg.mode=settings({mode:e.target.value}).mode;failed=null;persist();sync();ui()};
$('castle-se-enabled').onchange=e=>{cfg.se=e.target.checked;persist();if(!cfg.se){stopMedal();stopUIEffects();}else{unlock();effect();}ui()};
$('castle-se-volume').oninput=e=>{cfg.seVolume=Number(e.target.value);persist();if(!cfg.seVolume)stopMedal();else if(medalActive?.bus)medalActive.bus.gain.value=medalGain(medalActive);ui()};
$('castle-medal-preview')?.addEventListener('click',()=>{stopMedal();playMedal([{tier:$('castle-medal-preview-tier').value}]);});
$('castle-bgm-delete').onclick=()=>void deleteOwned();
window.CASTLE_BGM={lessonTheme,lessonTracks(){return [{id:'auto',title:'場面に合わせて自動選曲',available:true},...Object.entries(LESSON_THEMES).map(([id,t])=>({id,title:t.title,available:!failedIds.has(id)})),...TRACKS.map(t=>({id:t.id,title:t.title,author:t.author,url:t.url,available:items.has(t.id)&&!failedIds.has(t.id)&&cfg.choice==='accepted'}))]},lessonMusicStatus(){return {currentId,requested:request,enabled:cfg.enabled&&cfg.choice!=='declined',error:lastError}},effect,playMedal,gameResult(value){gameResult=!!value;failed=null;sync()},setEnabled,lesson(state){const previous=lessonState;lessonState=state?.active?{active:true,playing:!!state.playing,spoken:!!state.spoken,muted:!!state.muted,duck:!!state.duck,track:Object.hasOwn(LESSON_THEMES,state.track)||safeIds.has(state.track)?state.track:'auto',volume:Number.isFinite(state.volume)?Math.max(0,Math.min(35,state.volume)):null}:null;sync();if(lessonState?.playing&&previous?.playing&&previous.track!==lessonState.track){const cue={'castle-battle':'historyTurning','castle-outcome':'historyTerritory','castle-reflect':'historyFall','castle-tension':'historyImportant'}[lessonState.track];if(cue)effect(cue)}},unlockLesson(){unlock(true);sync()},prepareLesson(){if(!cfg.enabled||cfg.choice==='declined'){setEnabled(true);return}recover()},useBuiltIn(){cfg.enabled=true;if(cfg.choice==='declined')cfg.choice='pending';persist();failed=null;failedIds.clear();unlock(true);sync()}};
volume.oninput=()=>{cfg.volume=Number(volume.value);persist();failed=null;sync()};
saveBtn.onclick=openPrompt;accept.onclick=()=>void download();skip.onclick=decline;dlg.addEventListener('cancel',e=>{e.preventDefault();decline()});
$('castle-bgm-retry').onclick=recover;
const list=$('castle-bgm-credits');for(const [tier,t] of Object.entries(MEDAL_AUDIO)){const p=document.createElement('li'),a=document.createElement('a'),license=document.createElement('a');a.href=t.page;a.target='_blank';a.rel='noopener noreferrer';a.textContent=t.title+' / OtoLogic';license.href='https://creativecommons.org/licenses/by/4.0/';license.target='_blank';license.rel='noopener noreferrer';license.textContent='CC BY 4.0';p.append(a,' ／ ',license,' ／ 短縮（必要時）・音量調整・再エンコード');list.append(p);}for(const t of TRACKS){const p=document.createElement('li'),a=document.createElement('a');a.href=t.url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=t.title+' / '+t.author;p.append(a);list.append(p)}
for(const name of ['pointerdown','pointerup','touchend','click','keydown'])document.addEventListener(name,e=>{if(e.isTrusted===false)return;lastGesture=performance.now();unlock(true);sync()},{capture:true,passive:true});
// Feedback follows real state changes. The game retains its own in-game audio.
const controls='button,[role="button"],[role="tab"],a[href],summary';
function controlKind(el,wasExpanded,wasPressed){
 const id=el.id||'',expanded=el.getAttribute('aria-expanded'),pressed=el.getAttribute('aria-pressed');
 if(expanded!==null&&expanded!==wasExpanded)return expanded==='true'?'open':'close';
 if(el.tagName==='SUMMARY')return el.parentElement?.open?'open':'close';
 if(id==='full-map')return pressed==='true'?'open':'close';
 if(['clear','full-clear','map-search-clear','people-back'].includes(id))return 'close';
 if(['zoom-in','outline-zoom','map-choice-zoom'].includes(id))return 'zoomIn';
 if(id==='zoom-out')return 'zoomOut';
 if(id==='reset'||/reset|clear-focus/.test(id))return 'reset';
 if(/undo/.test(id))return 'undo';
 if(el.matches('[data-region]')||id==='full-region')return 'region';
 if(el.matches('[role="tab"]')||/(?:^|-)tab(?:-|$)/.test(id))return 'tab';
 if(pressed!==null&&pressed!==wasPressed)return pressed==='true'?'on':'off';
 return el.tagName==='A'?'link':'tap';
}
function deferredControl(kind){
 const mark=fxSerial;setTimeout(()=>{if(mark===fxSerial&&active&&!document.hidden)effect(typeof kind==='function'?kind():kind)},0);
}
document.addEventListener('click',e=>{
 if(!e.isTrusted)return;
 const el=e.target?.closest?.(controls);
 if(!el||el.matches(':disabled,[aria-disabled="true"]')||el.closest('#castle-game-dialog'))return;
 const expanded=el.getAttribute('aria-expanded'),pressed=el.getAttribute('aria-pressed');
 deferredControl(()=>controlKind(el,expanded,pressed));
},true);
document.addEventListener('change',e=>{
 if(!e.isTrusted)return;
 const el=e.target;if(!el?.matches?.('select,input[type="checkbox"],input[type="radio"],input[type="range"],input[type="date"],input[type="color"]')||el.closest('#castle-game-dialog')||el.id==='castle-se-enabled')return;
 deferredControl(el.matches('input[type="checkbox"],input[type="radio"]')?(el.checked?'on':'off'):'select');
},true);
document.addEventListener('keydown',e=>{
 if(e.isTrusted&&!e.repeat&&e.key==='Enter'&&e.target?.matches?.('input[type="search"]'))deferredControl('search');
},true);
new MutationObserver(records=>{
 const changes=new Map();
 for(const r of records){
  const el=r.target,attr=r.attributeName;
  if(attr==='open'&&['DIALOG','DETAILS'].includes(el.tagName)||attr==='aria-expanded'&&el.matches('button,[role="button"]')){
   if(!changes.has(el))changes.set(el,r);
  }
 }
 let opened=false,closed=false;
 for(const [el,r] of changes){
  const was=r.attributeName==='open'?r.oldValue!==null:r.oldValue==='true';
  const is=r.attributeName==='open'?el.open:el.getAttribute('aria-expanded')==='true';
  if(was===is)continue;if(is)opened=true;else closed=true;
 }
 if(opened)effect('open');else if(closed)effect('close');
}).observe(document.body,{subtree:true,attributes:true,attributeOldValue:true,attributeFilter:['open','aria-expanded']});

$('castle-bgm-start').onclick=recover;
let scheduled=false;new MutationObserver(records=>{if(!records.some(r=>r.target.tagName==='DIALOG'||r.target.matches?.('[data-region]')))return;if(!scheduled){scheduled=true;requestAnimationFrame(()=>{scheduled=false;sync()})}}).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open','aria-pressed']});
document.addEventListener('visibilitychange',()=>{if(document.hidden){stopMedal();stopUIEffects();clearTimeout(sessionTimer);stop();decoded.clear();audioSession(false)}else{autoAttempted=false;failed=null;failedIds.clear();lastError='';autoStart();sync()}ui()});window.addEventListener('pagehide',()=>{active=false;stopMedal();stopUIEffects();clearTimeout(sessionTimer);stop();decoded.clear();audioSession(false)});window.addEventListener('pageshow',()=>{active=true;autoAttempted=false;failed=null;autoStart();if(cfg.choice==='accepted')void load();sync()});dlg.addEventListener('close',()=>sync());
ui();if(cfg.choice==='accepted'){autoStart();void load()}
})();
