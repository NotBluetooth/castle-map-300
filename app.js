'use strict';
(()=>{
const $=s=>document.querySelector(s), C=window.CASTLES, byId=new Map(C.map(c=>[c.id,c])), NS='http://www.w3.org/2000/svg';
const EXTRA_CATALOG=[...(window.CASTLE_PREMIUM_DATA||[]),...(window.CASTLE_DIRECTORY_DATA||[])];
const validExtra=c=>Number.isFinite(c.lat)&&Number.isFinite(c.lon);
const EUROPE_LOCALITIES=["イニシュモア島","ウィンザー","ウォリック","エディンバラ","カーフィリー","カナーヴォン","コンウィ","ドーヴァー","ハーレック","ロンドン","ヨーク","フェラーラ","アンドリア","ナポリ","ヴェローナ","ローマ","イーモラ","ミラノ","サン・レーオ","アッシジ","ポルトヴェネレ","エルバ島ポルトフェッラーイオ","タリン","ハイデンライヒシュタイン","フォルヒテンシュタイン","ヴェルフェン","ザルツブルク","ラウンスドルフ","マーストリヒト","ナフプリオ周辺","ナフプリオ","ミキネス","ロドス島リンドス","ミストラ（スパルタ近郊）","ロドス島ロードス","パトモス島","ドゥブロヴニク","サンマリノ市","ヴェトー","ベリンツォーナ","マリエフレッド","グラナダ","コカ","シグエンサ","セゴビア","ベルモンテ（クエンカ県）","アビラ","コルドバ","トレド","スピシュスケー・ポドフラジエ","リュブリャナ","ベオグラード","プラハ","チェスキー・クルムロフ","ヘルシンゲル","ヒレレズ","アイゼナハ","コーブルク","ハイデルベルク","カウプ","ヴィーアシェム","ブラウバッハ","コッヘム","バート・ホンブルク","ニュルンベルク","ローテンブルク","イスタンブール","オスロ","ブダペスト","ヘルシンキ","アンジェ","アンボワーズ","ヴィトレ","レ・ザンドリ","シノン","タラスコン","マルセイユ沖イフ島","フジェール","モン・サン・ミシェル","エグ・モルト","カルカソンヌ","ヴィディン","ニャスヴィシュ","ディナン","ゲント","マルボルク","リスボン","シントラ","オビドス","バレッタ","リガ","ヴィリニュス","ファドゥーツ","フネドアラ","ブラン","ヴィアンデン","ルクセンブルク市","カザン","ヴェリーキー・ノヴゴロド","モスクワ"];
const placeJP=c=>c.group===3?(EUROPE_LOCALITIES[c.id-201]||c.name):c.place;
const VERSION='10.2.127';
const mapInfoToggle=$('#map-info-toggle');
mapInfoToggle.addEventListener('click',()=>{const expanded=$('#map-footer').classList.toggle('map-info-expanded');mapInfoToggle.setAttribute('aria-expanded',String(expanded));mapInfoToggle.textContent=expanded?'地図情報を閉じる':'地図情報';});
const FEATURES={prefFill:'訪問済み都道府県を塗りつぶす（全国表示のみ）',prefAuto:'城の訪問記録から都道府県を自動判定',accessInfo:'公式案内・交通評価を表示',accessColors:'アクセス評価でピンを色分け',cluster:'密集ピンをまとめる（全国表示は自動）',favoriteRings:'お気に入りを強調',rememberMap:'前回の地図位置を記憶',visitHistory:'再訪問・日付履歴',fieldInfo:'登城口・スタンプ・御城印情報',photos:'写真の縮小保存',historyMore:'歴史・文化財調査の案内',tripPlans:'旅行コース・予算・持ち物',extraStats:'訪問統計・カレンダー',record:'城巡り記録（御城印・スタンプ・メモ・予定）',nearby:'近くの名城（直線距離）',facilities:'関連資料館・博物館',materials:'歴史資料・発掘報告書',prep:'登城前の公式情報確認',journal:'達成率・記録一覧・訪問計画',largePins:'大きなピン',doubleZoom:'ダブルタップ・ダブルクリック拡大',countryBorders:'国境を表示',prefBorders:'都道府県境を表示',showScale:'縮尺を表示',visitColors:'訪問済みの色分け',directDetail:'城をタップして直接詳細を開く',hideFiltersFull:'全画面時は絞り込みボタンを省略',startFull:'起動時から全画面',hideSearchFull:'全画面時は検索欄も隠す',strongBorders:'境界線を濃くする',visitTicks:'訪問済みのチェックマーク',contrastMap:'海と陸の色をはっきりさせる',motionEffects:'アニメーション・御城印風の演出'};const PREF='shiro.archive.options.v4';let prefs={prefFill:true,prefAuto:true,accessInfo:true,accessColors:false,cluster:false,favoriteRings:true,rememberMap:true,visitHistory:true,fieldInfo:true,photos:false,historyMore:true,tripPlans:true,extraStats:true,record:true,nearby:true,facilities:true,materials:true,prep:true,journal:true,largePins:false,doubleZoom:true,countryBorders:true,prefBorders:true,showScale:true,visitColors:true,directDetail:false,hideFiltersFull:true,startFull:false,hideSearchFull:false,strongBorders:false,visitTicks:true,contrastMap:false,motionEffects:true};let filters={favorite:false,plan:false,noStamp:false,noGojoin:false,area:'',kind:'',access:''};let detailId=null;
const DEFAULT_PREFS={...prefs};
const PREF_NAMES=["北海道","青森県","岩手県","宮城県","秋田県","山形県","福島県","茨城県","栃木県","群馬県","埼玉県","千葉県","東京都","神奈川県","新潟県","富山県","石川県","福井県","山梨県","長野県","岐阜県","静岡県","愛知県","三重県","滋賀県","京都府","大阪府","兵庫県","奈良県","和歌山県","鳥取県","島根県","岡山県","広島県","山口県","徳島県","香川県","愛媛県","高知県","福岡県","佐賀県","長崎県","熊本県","大分県","宮崎県","鹿児島県","沖縄県"];const RESEARCH=window.CASTLE_RESEARCH||{};
// Local, sourced additions are merged without replacing newer named museum records from the feed.
function supplementResearch(id,value){const m=window.CASTLE_ACCURACY_DATA?.supplement?.museums?.[id];if(!m)return value;const old=value||{},list=old.museums||[];if(list.some(x=>x.name===m.name||x.official===m.url))return old;const x={name:m.name,official:m.url,source:m.url};if(m.address)x.address=m.address;if(m.start&&m.end){const values={};for(const k of ['hours','closed','fee'])if(m[k])values[k]=m[k];x.description='期間別の公式案内。対象期間外は最新の案内を確認してください。';x.temporary=[{start:m.start,end:m.end,text:m.note||'対象期間の利用案内',source:m.url,kind:'hours',precision:'day',values}];}else{for(const k of ['hours','closed','fee'])if(m[k])x[k]=m[k];if(m.note)x.description=m.note;}return {...old,museums:[...list,x],checked:old.checked||m.checked};}
for(const id of Object.keys(RESEARCH))RESEARCH[id]=window.CASTLE_GUIDE.mergeResearch(id,supplementResearch(id,RESEARCH[id]));const ACCESS_LABELS=['未判定','アクセス良好','アクセス普通','アクセスが悪い','アクセスがかなり悪い'];const ACCESS_COLORS=['#9ba4aa','#26865b','#286eb4','#c48116','#bd333d'];
function accessLevel(c){const r=window.CASTLE_GUIDE.access(c);return r.kind==='verified'?r.grade:0;}

const groups={1:'日本100名城',2:'続日本100名城',3:'ヨーロッパ100名城'}, colors={1:'#0055D9',2:'#D71936',3:'#5423B9'}, KEY='shiro.archive.records.v2', OLD='shiro.archive.records.v1', VIEW='shiro.archive.viewer.v2';
const bounds={jp:[122.5,20.1,154.4,45.9],eu:[-11,35,51,61]}, names={jp:'日本',eu:'ヨーロッパ'};
const svg=$('#atlas'), land=$('#land'), labels=$('#labels'), pins=$('#pins');
let fullMap=false;let region='jp',enabled=new Set([1,2]),selected=null,extraSelected=null,selectedMuseum=null,records=Object.create(null),viewer='',unvisited=false,W=1,H=1,center=[0,0],scale=1,base=1,frame=0,toastTimer;let cameraReady=false,zoomFloor=.08,mainHit=[],outlinePicked=null;
const project=(lon,lat)=>[lon,180/Math.PI*Math.log(Math.tan(Math.PI/4+Math.max(-85,Math.min(85,lat))*Math.PI/360))];
const xy=(lon,lat)=>{const p=project(lon,lat);return [W/2+(p[0]-center[0])*scale,H/2-(p[1]-center[1])*scale]};
const make=(tag,attrs={})=>{const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));return n};
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};

const visualMedia=window.matchMedia('(prefers-reduced-motion: reduce)');
let visualSelectionId=null,visualSeal=null,visualSealTimer=0;
const visualAnimations=new Map();
function visualEnabled(){return prefs.motionEffects!==false&&!visualMedia.matches;}
function visualMotion(node,kind='reveal'){
 if(!node||!visualEnabled()||typeof node.animate!=='function')return;
 try{visualAnimations.get(node)?.cancel();const frames=kind==='title'?[{opacity:.5,transform:'translateY(6px)'},{opacity:1,transform:'translateY(0)'}]:kind==='panel'?[{opacity:.6,transform:'translateY(9px)'},{opacity:1,transform:'translateY(0)'}]:[{opacity:.72},{opacity:1}];
 const anim=node.animate(frames,{duration:kind==='panel'?260:kind==='title'?210:150,easing:'cubic-bezier(.18,.85,.25,1)'});visualAnimations.set(node,anim);const clear=()=>{if(visualAnimations.get(node)===anim)visualAnimations.delete(node)};anim.onfinish=clear;anim.oncancel=clear;}catch{}
}
function visualClearSeal(){clearTimeout(visualSealTimer);if(visualSeal)visualSeal.remove();visualSeal=null;}
function visualStamp(name,kind='訪問済'){
 if(!visualEnabled()||!name||document.querySelector('.tc-celebration[open]'))return;
 visualClearSeal();const host=[...document.querySelectorAll('dialog[open]')].reverse().find(d=>{try{return d.matches(':modal')}catch{return true}})||document.body;
 const seal=el('div',undefined,'castle-visit-seal');seal.setAttribute('aria-hidden','true');seal.append(el('span','城巡り記録','castle-seal-kicker'),el('strong',kind,'castle-seal-kanji'),el('span',String(name),'castle-seal-name'));
 host.append(seal);visualSeal=seal;visualSealTimer=setTimeout(visualClearSeal,1450);
}
function visualApply(){
 const root=document.documentElement;root.dataset.motionEffects=visualEnabled()?'on':'off';
 if(!visualEnabled()){for(const a of visualAnimations.values())try{a.cancel()}catch{}visualAnimations.clear();visualClearSeal();}
}
function visualDrawSelection(c){
 const layer=$('#castle-selection-halo');if(!layer)return;
 const id=c?String(c.id):null;if(!c){layer.setAttribute('visibility','hidden');visualSelectionId=null;return;}
 const [x,y]=xy(c.lon,c.lat);
 if(!Number.isFinite(x)||!Number.isFinite(y)||outsideMap(x,y)){layer.setAttribute('visibility','hidden');return;}
 layer.setAttribute('visibility','visible');layer.setAttribute('transform','translate('+x.toFixed(2)+' '+y.toFixed(2)+')');
 const ring=layer.querySelector('.castle-halo-inner'),outer=layer.querySelector('.castle-halo-outer'),wave=layer.querySelector('.castle-halo-wave');
 const size=c===extraSelected?9:Math.max(9,((scale/base>3?7:scale/base>1.5?5:3.8)+(prefs.largePins?2:0))*mapOpts.pinSize/100);
 ring.setAttribute('r',String(size+5));outer.setAttribute('r',String(size+7));wave.setAttribute('r',String(size+7));
 if(id!==visualSelectionId){visualSelectionId=id;wave.classList.remove('castle-halo-animate');if(visualEnabled()){void wave.getBoundingClientRect();wave.classList.add('castle-halo-animate');}}
}
let visitUndoNotice=null,visitUndoTimer=0;
function clearVisitUndo(){clearTimeout(visitUndoTimer);visitUndoNotice?.remove();visitUndoNotice=null;}
function offerVisitUndo(name,marked,read,reverse){
 clearVisitUndo();
 const host=[...document.querySelectorAll('dialog[open]')].reverse().find(d=>{try{return d.matches(':modal')}catch{return false}})||document.body;
 const bar=el('div',undefined,'visit-undo-notice'),message=el('span',marked?name+'を訪問済みにしました':name+'の訪問記録を解除しました'),button=el('button','取り消す');
 message.setAttribute('role','status');button.type='button';
 button.onclick=()=>{clearVisitUndo();if(read()!==marked){toast('記録が変更されています。');return;}if(reverse())toast('取り消しました。');};
 bar.append(message,button);host.append(bar);visitUndoNotice=bar;visitUndoTimer=setTimeout(clearVisitUndo,10000);
 if(host!==document.body)host.addEventListener('close',()=>{if(visitUndoNotice===bar)clearVisitUndo();},{once:true});
}
window.CASTLE_VISUAL={motion:visualMotion,stamp:visualStamp,enabled:visualEnabled,visitUndo:offerVisitUndo};
visualMedia.addEventListener?.('change',visualApply);

const toast=text=>{const t=$('#toast');t.textContent=text;visualMotion(t);clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.textContent='',4000)};
function sanitize(input){if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).length>300)throw Error('記録形式が不正です');const out=Object.create(null);for(const [id,r] of Object.entries(input)){if(!/^[1-9]\d{0,2}$/.test(id)||!byId.has(+id)||!r||typeof r!=='object'||Array.isArray(r))throw Error('城番号または記録が不正です');const v={};for(const key of ['visited','stamp','g御','favorite','planned','facility']){if(r[key]!==undefined&&typeof r[key]!=='boolean')throw Error('記録値が不正です');v[key]=r[key]===true}for(const key of ['date','planDate','note']){const x=r[key]??'';if(typeof x!=='string'||x.length>(key==='note'?4000:10))throw Error('記録値が不正です');if(key!=='note'&&x&&!/^\d{4}-\d{2}-\d{2}$/.test(x))throw Error('日付形式が不正です');v[key]=x}out[id]=v;}return out;}
function validateViewer(s){const u=new URL(s);if(u.protocol!=='https:'||u.username||u.password||u.hash||u.search||u.href.length>500||u.origin===location.origin)throw Error('別オリジンのHTTPS URLを指定してください');return u.href;}
const SNAP='shiro.archive.preupdate.v4.2', SNAP_FLAG='shiro.archive.preupdate.v4.2.done';let recordsBlocked=false;
function readRecords(){const raw=localStorage.getItem(KEY)??localStorage.getItem(OLD);return raw===null?Object.create(null):sanitize(JSON.parse(raw));}
try{records=readRecords();if(localStorage.getItem(SNAP_FLAG)!=='1'){if(Object.keys(records).length&&!localStorage.getItem(SNAP))localStorage.setItem(SNAP,JSON.stringify(records));localStorage.setItem(SNAP_FLAG,'1')}}catch{try{records=readRecords()}catch{recordsBlocked=true;setTimeout(()=>toast('記録を読み込めません。上書きを停止しました。設定からバックアップを復元してください。'),200)}}
try{const v=localStorage.getItem(VIEW);if(v)viewer=validateViewer(v)}catch{}
try{const rawPref=localStorage.getItem(PREF);if(rawPref){const q=JSON.parse(rawPref);for(const k of Object.keys(prefs))if(typeof q?.[k]==='boolean')prefs[k]=q[k];}}catch{}
function refreshSnapshot(){const n=$('#snapshot-status');try{const raw=localStorage.getItem(SNAP);const data=raw?sanitize(JSON.parse(raw)):null;$('#snapshot-download').disabled=!data;n.textContent=recordsBlocked?'記録の読み込みに失敗。既存データへの書き込みを停止しています。':data?'更新前の端末内控え：'+Object.keys(data).length+'城（更新後の記録とは別）':'更新前の控えなし（新規利用など）。';}catch{n.textContent='端末内控えを読み込めません。';$('#snapshot-download').disabled=true;}}
function exportRecords(data,name){const b=new Blob([JSON.stringify({format:'shiro-archive',version:2,records:data},null,2)],{type:'application/json'}),u=URL.createObjectURL(b),a=el('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),3000);}

const visited=c=>records[c.id]?.visited===true;
let medalPanel=null,medalNews=[];
function medalMetrics(){if(recordsBlocked)return {};let visits={};try{visits=window.CASTLE_PREMIUM.backup().visited||{};}catch{}return window.CastleMedals.metrics(C,records,EXTRA_CATALOG,visits)}
function updateMedals(quiet=false){try{if(recordsBlocked)return;const b=window.CastleMedals.get(),metrics=medalMetrics(),r=b.evaluate(metrics,{derived:true,quiet});if(r.fresh.length){medalNews.push(...r.fresh);const played=window.TrophyCollection.celebrate?.(r,{motion:visualEnabled(),sound:()=>window.CASTLE_BGM?.effect('medalUnlock')});if(!played)toast('記念章獲得！ '+r.fresh.map(d=>d.name).join('・'));}if(medalNews.length>20)medalNews=medalNews.slice(-20);const n=$('#castle-medal-summary');if(n)n.textContent='城巡り記念章・展示室 '+b.rows(metrics).filter(d=>d.earned).length+' / '+b.defs.length;if(medalPanel&&$('#castle-medal-section').open)medalPanel.render();}catch{}}
function initMedals(){const section=$('#castle-medal-section');section.addEventListener('toggle',()=>{if(!section.open)return;updateMedals(true);if(!medalPanel)medalPanel=window.TrophyCollection.mount($('#castle-medal-shelf'),window.CastleMedals.get(),{title:'城巡り記念章',caption:'端末内の訪問・ゲーム記録に基づく非公式の記念章です。訪問を取り消すと該当する章は未獲得になります。認定日はこの機能で確認した日です。',metrics:medalMetrics});window.TrophyCollection.announce($('#castle-medal-notice'),{fresh:medalNews,failed:false},visualEnabled());medalNews=[];});}
function save(next,restore=false){if(!restore&&!recordsBlocked){try{if(JSON.stringify(readRecords())!==JSON.stringify(records)){toast('別の画面で訪問記録が変わりました。アプリを開き直してください。');return false;}}catch{recordsBlocked=true;}}if(recordsBlocked&&!restore){toast('記録を保護中です。設定からバックアップを復元してください。');return false;}try{next=sanitize(next);updateMedals(true);const prev=records;localStorage.setItem(KEY,JSON.stringify(next));if(!recordsBlocked&&!extraBlocked)undoPoint={records:prev,extra:extended};else undoPoint=null;records=next;recordsBlocked=false;refreshSnapshot();updateMedals(restore);return true;}catch{toast('保存できませんでした。');return false;}}

function updateDetailResearchFields(c){const get=id=>document.getElementById(id);
 const researched=RESEARCH[c.id]||{};get('detail-address').textContent=researched.address||(c.group===3?c.area+'・'+placeJP(c):c.address);
 get('detail-address-note').textContent=(researched.address||c.addressStatus==='official_reference')?'公式案内に掲載された所在地。':'市区町村・現地地名まで。詳細住所は未確認。';
 if(c.group===3&&!researched.address){get('detail-address-note').textContent=(c.addressStatus==='official_reference'?'公式所在地の現地表記：':'日本語化した地名（詳細住所は未確認）。経路案内用の現地表記：')+c.address;}
 get('detail-position-note').textContent=(c.positionNote||'座標は旧版の概算位置（個別照合未了）')+'。城の代表地点であり、登城口や入口とは限りません。';
 get('detail-owners').textContent=c.owners;
 get('detail-history').textContent=researched.history||c.history;
 get('detail-history-note').textContent=(researched.history||c.historyStatus==='official_reference')?'個別の公式資料を参照した概要。':'参考概要（個別の一次資料との照合は未了）。';
}
function fillDetails(c,groupName){
 const d=document.getElementById('detail'),get=id=>document.getElementById(id),errors=[],guide=window.CASTLE_GUIDE;
 get('detail-title').textContent=c.name;
 get('detail-group').textContent=groupName+(c.group!==3?' · No.'+c.num:'')+(c.kind?' · '+c.kind:'');
 // Always open on the original user action, before any optional rendering.
 checkedCastle=null;detailId=c.id;paintMainVisit(c);
 if(!d.open)d.showModal();
 d.scrollTop=0;
 const run=(label,fn)=>guide.detailTask(errors,label,fn);
 run('基本情報',()=>updateDetailResearchFields(c));
 run('経路案内',()=>{
  const route=(path,params)=>{const u=new URL('https://maps.apple.com/'+path);for(const [k,v] of Object.entries(params))u.searchParams.set(k,v);return u.href};
  get('route').href=route('directions',{destination:c.query||c.name+' '+c.area,mode:'transit'});
  get('walk').href=route('directions',{destination:c.query||c.name+' '+c.area,mode:'walking'});
  get('place').href=window.CASTLE_ACCURACY.apple(c);
 });
 run('史跡資料',()=>window.CASTLE_ACCURACY.detail(c));
 run('資料館',()=>window.CASTLE_MUSEUM_LAYER.attach(c,'castle-museums-open'));
 run('出典',()=>{
  const links=get('detail-sources');links.replaceChildren();const seen=new Set();
  for(const [label,url] of [['地図上の参考座標の出典',c.positionSource],['個別の公式歴史資料',c.historySource],['公式所在地案内',c.addressSource],['日本城郭協会・選定一覧',c.source]]){
   if(!url||seen.has(url))continue;let u;try{u=new URL(url)}catch{continue}if(u.protocol!=='https:')continue;seen.add(url);
   const a=document.createElement('a');a.textContent=label;a.href=u.href;a.target='_blank';a.rel='noopener noreferrer';links.append(a);
  }
 });
 if(!run('今日の城・しおり',()=>window.CASTLE_DAILY.detail(c)))get('daily-mark-panel').hidden=true;else get('daily-mark-panel').hidden=false;
 if(!run('訪問記録',()=>renderExtras(c)))for(const id of ['record-panel','nearby-panel','facility-panel','materials-panel','prep-panel'])get(id).hidden=true;
 if(!run('訪問履歴・写真',()=>renderV5Detail(c)))for(const id of ['visit-history-panel','field-panel','photo-panel','history-more-panel'])get(id).hidden=true;
 if(!run('交通・営業情報',()=>renderResearch(c)))get('research-panel').hidden=true;
 run('詳細画面',()=>guide.mount(c));
 guide.detailFeedback(d,errors,()=>fillDetails(c,groupName));
}


const inRegion=c=>region==='jp'?c.group!==3:c.group===3;
let mapBeginner='all';const beginnerVisible=c=>window.CASTLE_GUIDE.beginnerMatches(c,mapBeginner);
const resetBeginnerFor=c=>{if(!beginnerVisible(c)){mapBeginner='all';$('#map-beginner-filter').value='all';}};
const visible=()=>C.filter(c=>beginnerVisible(c)&&inRegion(c)&&(c.group===3||enabled.has(c.group))&&(!unvisited||!visited(c))&&(!filters.favorite||records[c.id]?.favorite)&&(!filters.plan||records[c.id]?.planned)&&(!filters.noStamp||!records[c.id]?.stamp)&&(!filters.noGojoin||(c.group!==3&&!records[c.id]?.['g御']))&&(!filters.area||c.area===filters.area)&&(!filters.kind||c.kind===filters.kind)&&(!filters.access||window.CASTLE_GUIDE.matchesAccess(c,filters.access)));
function maps(path,params){const u=new URL('https://maps.apple.com/'+path);for(const [k,v] of Object.entries(params))u.searchParams.set(k,v);return u.href;}
function fittedScale(){const [a,b,c,d]=bounds[region],p=project(a,b),q=project(c,d);return Math.max(.08,Math.min(Math.max(1,W-Math.min(36,W*.12))/(q[0]-p[0]),Math.max(1,H-Math.min(100,H*.26))/(q[1]-p[1])));}
function fit(){stopGlide();const [a,b,c,d]=bounds[region],p=project(a,b),q=project(c,d);base=fittedScale();zoomFloor=Math.max(.08,base*.25);center=[(p[0]+q[0])/2,(p[1]+q[1])/2];scale=base;cameraReady=true;lastTap=null;draw();}
function resize(){const w=svg.clientWidth,h=svg.clientHeight;if(w<2||h<2)return;if(cameraReady&&Math.abs(W-w)<.5&&Math.abs(H-h)<.5)return;W=w;H=h;$('#maparea').style.setProperty('--map-height',H+'px');svg.setAttribute('viewBox',`0 0 ${W} ${H}`);if(!cameraReady){fit();return;}base=fittedScale();scale=clampScale(scale);if(pointers.size)rebase();draw();}
// Reuse the last rendered SVG/Canvas during camera motion; settle into exact map coordinates.
// Pre-render a bounded ring outside the actual map viewport, not a larger camera.
function mapOverscan(width,height){const pad=n=>Math.min(192,Math.max(32,Math.round(n*.20)));return {x:pad(width),y:pad(height)};}
function previewCovers(width,height,padding,k,dx,dy){return Number.isFinite(k)&&k>0&&dx-k*padding.x<=.5&&dy-k*padding.y<=.5&&dx+k*(width+padding.x)>=width-.5&&dy+k*(height+padding.y)>=height-.5;}
let mapPadding=mapOverscan(1,1);
function outsideMap(x,y){return x< -mapPadding.x||x>W+mapPadding.x||y< -mapPadding.y||y>H+mapPadding.y;}
let cameraSnapshot=null,cameraDirty=false,previewTimer=0,fullRequested=false,previewDx=0,previewDy=0;
function cameraMatrix(from,to){const k=to.scale/from.scale;return {k,dx:to.width/2-from.width*k/2+(from.center[0]-to.center[0])*to.scale,dy:to.height/2-from.height*k/2+(to.center[1]-from.center[1])*to.scale};}
function previewTargets(){return [svg,$('#castle-shared-canvas')].filter(Boolean)}
function resetCameraPreview(){clearTimeout(previewTimer);previewTimer=0;cameraDirty=false;fullRequested=false;previewDx=previewDy=0;for(const n of previewTargets()){n.classList.remove('map-camera-preview');n.style.removeProperty('transform');}}
function paintCameraPreview(){
 const from=cameraSnapshot;if(!from||from.region!==region||from.width!==W||from.height!==H){draw();return}
 const {k,dx,dy}=cameraMatrix(from,{center,scale,width:W,height:H});
 // Limit the exposed area and the age of the cached viewport during long gestures.
 if(nationalPrefFill(region,from.scale,base,prefs.prefFill,from.center,from.width,from.height)!==prefOverviewNow()||k>1.45||!previewCovers(W,H,from.padding,k,dx,dy)||performance.now()-from.time>300){draw();return}
 previewDx=dx;previewDy=dy;const value='translate('+dx+'px,'+dy+'px) scale('+k+')';
 for(const n of previewTargets()){n.classList.add('map-camera-preview');n.style.transform=value}
}
function requestMapFrame(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;if(fullRequested||!cameraDirty)draw();else paintCameraPreview()})}
function schedule(){setPrefFillVisibility(prefOverviewNow());if(!cameraDirty)fullRequested=true;requestMapFrame()}
function scheduleCamera(){setPrefFillVisibility(prefOverviewNow());cameraDirty=true;clearTimeout(previewTimer);previewTimer=setTimeout(()=>finishCamera(),120);requestMapFrame()}
function finishCamera(immediate=false){if(!cameraDirty)return;clearTimeout(previewTimer);previewTimer=0;fullRequested=true;if(immediate)draw();else requestMapFrame()}
// The shoreline is projected once, not rebuilt on each drag or zoom.
const coastPaths=new Map();let drawnRegion='';

 // Reference locations only: do not invent outlines for sub-resolution islands.
 // Sources: MOFA Takeshima data; GSI national extreme points and Uotsuri map.
 const TERRITORY_POINTS=[{name:'竹島',lon:131+52/60,lat:37+14/60,always:true},{name:'沖ノ鳥島（南端）',lon:136+4/60+11/3600,lat:20+25/60+31/3600,always:true},{name:'南鳥島（東端）',lon:153+59/60+12/3600,lat:24+16/60+59/3600},{name:'尖閣諸島',lon:123.53,lat:25.77}];
 function renderTerritoryPoints(){
  const root=$('#territory-points');if(!root)return;root.replaceChildren();if(region!=='jp')return;
  // Actual island geometry stays visible; do not add anonymous dark markers in the ocean.
  if(scale<65)return;
  for(const p of TERRITORY_POINTS){const [x,y]=xy(p.lon,p.lat);if(outsideMap(x,y))continue;const n=make('text',{x,y:y-8,'text-anchor':'middle','font-size':11,class:'territory-reference-label','aria-label':p.name});n.textContent=p.name;const t=make('title',{});t.textContent=p.name+'：位置の参考表示（島の面積を示さない）';n.append(t);root.append(n)}
 }

function projectedRings(rings){let d='';for(const ring of rings){for(let i=0;i<ring.length;i++){const p=project(...ring[i]);d+=(i?'L':'M')+p[0].toFixed(5)+','+p[1].toFixed(5)}d+='Z';}return d;}
function prefectureWaterRings(){return [...window.PREFECTURE_LAKE_RINGS,window.MAP_HAMANA_WATER_RING];}
function coastPath(r){if(coastPaths.has(r))return coastPaths.get(r);const rings=r==='jp'?[...window.PREFECTURE_NATIONAL_RINGS,...prefectureWaterRings()]:window.COAST[r].flat();const d=projectedRings(rings);coastPaths.set(r,d);return d;}
let lakeClipPath=null;function prefectureWaterClip(){return lakeClipPath??=('M-180,-180L180,-180L180,180L-180,180Z'+projectedRings(prefectureWaterRings()));}
const borderPaths=new Map();
function borderPath(k){if(!borderPaths.has(k)){const d=((k==='pref'&&window.PREFECTURE_SHARED_LINES)||window.BORDERS[k]||[]).map(line=>line.map((pt,i)=>{const p=project(...pt);return (i?'L':'M')+p[0].toFixed(5)+','+p[1].toFixed(5)}).join('')).join('');borderPaths.set(k,d);}return borderPaths.get(k)}

 // Explicit opt-in geolocation. Never put coordinates into local storage,
 // analytics, search queries or records. A location-centered camera is not saved.
 let geoWatch=null,geoGeneration=0,geoFix=null,geoCameraPrivate=false,geoRunning=false;
 function geoRegion(p){for(const [r,b] of Object.entries(bounds))if(p.lon>=b[0]&&p.lon<=b[2]&&p.lat>=b[1]&&p.lat<=b[3])return r;return null;}
 function geoStatus(msg){const el=$('#current-location-status');if(el)el.textContent=msg;const b=$('#current-location');if(b){b.setAttribute('aria-pressed',String(geoRunning));b.setAttribute('aria-label',geoRunning?'現在地表示を停止':'現在地を表示');b.title=geoRunning?'現在地表示を停止':'現在地を表示';}}
 function stopGeo(msg='現在地表示を停止しました。',notify=true){geoGeneration++;if(geoWatch!==null){try{navigator.geolocation.clearWatch(geoWatch);}catch{}}geoWatch=null;geoRunning=false;geoFix=null;$('#current-location-panel').hidden=true;$('#current-location-explore').disabled=true;geoStatus(msg);schedule();if(notify)toast(msg);}
 function centerGeo(){if(!geoFix)return;const r=geoRegion(geoFix);if(!r){toast('現在地は収録地図の範囲外です。');return;}geoCameraPrivate=true;clearTimeout(viewTimer);if(r!==region)changeRegion(r);clearGesture();center=project(geoFix.lon,geoFix.lat);const metres=Math.max(geoFix.accuracy,100);const desired=111320*Math.max(.15,Math.cos(geoFix.lat*Math.PI/180))*Math.min(100,Math.max(40,Math.min(W,H)/4))/metres;scale=clampScale(Math.max(scale,Math.min(18000,desired)));schedule();}
 function startGeo(){
  if(!window.isSecureContext||!navigator.geolocation){toast('現在地を取得できません。HTTPS対応ブラウザと位置情報設定を確認してください。');return;}
  const generation=++geoGeneration;geoRunning=true;geoFix=null;$('#current-location-panel').hidden=false;$('#current-location-center').disabled=true;$('#current-location-explore').disabled=true;geoStatus('現在地を取得中…');
  const onPosition=p=>{if(generation!==geoGeneration||!geoRunning)return;const c=p.coords,lat=c.latitude,lon=c.longitude,accuracy=c.accuracy;if(![lat,lon,accuracy].every(Number.isFinite)||Math.abs(lat)>85||Math.abs(lon)>180||accuracy<0){geoStatus('現在地がわかりませんでした。');return;}const first=!geoFix;geoFix={lat,lon,accuracy};const r=geoRegion(geoFix);$('#current-location-center').disabled=!r;$('#current-location-explore').disabled=!r;geoStatus(r?'測位精度 半径約 '+(accuracy>=1000?(accuracy/1000).toFixed(1)+'km':Math.max(1,Math.round(accuracy))+'m'):'現在地は収録範囲外');if(first&&r)centerGeo();schedule();};
  const onError=e=>{if(generation!==geoGeneration)return;const msg=e.code===1?'位置情報の許可がありません。iPhoneの位置情報・Webサイト設定をご確認ください。':e.code===3?'位置情報の取得がタイムアウトしました。':'現在地を取得できませんでした。';stopGeo(msg);};
  try{const id=navigator.geolocation.watchPosition(onPosition,onError,{enableHighAccuracy:true,maximumAge:10000,timeout:20000});if(generation===geoGeneration&&geoRunning)geoWatch=id;else navigator.geolocation.clearWatch(id);}catch{stopGeo('現在地を取得できませんでした。');}
 }
 function drawGeo(){const layer=$('#current-location-layer');if(!layer)return;layer.replaceChildren();if(!geoFix||geoRegion(geoFix)!==region)return;const [x,y]=xy(geoFix.lon,geoFix.lat);const ppm=scale/(111320*Math.max(.15,Math.cos(geoFix.lat*Math.PI/180)));const radius=geoFix.accuracy*ppm;if(![x,y,radius].every(Number.isFinite))return;const maxR=Math.hypot(W,H)*4;if(radius>0&&radius<=maxR)layer.append(make('circle',{cx:x,cy:y,r:radius,fill:'#1877ed','fill-opacity':.14,stroke:'#1764cb','stroke-opacity':.6,'stroke-width':1.5}));if(x>=-15&&x<=W+15&&y>=-15&&y<=H+15){layer.append(make('circle',{cx:x,cy:y,r:9,fill:'#fff',stroke:'#0e376b','stroke-width':1}),make('circle',{cx:x,cy:y,r:6,fill:'#1877ed'}));}}
 function initGeo(){const b=$('#current-location');if(!b)return;b.onclick=()=>geoRunning?stopGeo():startGeo();$('#current-location-center').onclick=centerGeo;document.addEventListener('visibilitychange',()=>{if(document.hidden&&geoRunning)stopGeo('画面を離れたため測位を停止しました。',false);});window.addEventListener('pagehide',()=>{if(geoRunning)stopGeo('',false);});}

// Overview: preserve the prominence of designated 100 and sequel 100 castle pins.
function secondaryPinOpacity(region,zoom){return region==='jp'?Math.min(1,0.35+Math.max(0,zoom-1.2)*0.65/2.3):1;}
function draw(){if(frame){cancelAnimationFrame(frame);frame=0;}resetCameraPreview();mapPadding=mapOverscan(W,H);const out=$('#zoom-out'),inc=$('#zoom-in');out.disabled=scale<=minScale()+1e-8;inc.disabled=scale>=maxScale()-1e-8;svg.dataset.zoom=String(scale);const secondaryOpacity=secondaryPinOpacity(region,scale/base);labels.replaceChildren();pins.replaceChildren();if(drawnRegion!==region){land.replaceChildren(make('path',{d:coastPath(region),'fill-rule':'evenodd'}));$('#country-lines').setAttribute('d',region==='jp'?'':borderPath(region));$('#pref-lines').setAttribute('d',region==='jp'?borderPath('pref'):'');$('#claim-lines').setAttribute('d','');drawnRegion=region;}
const transform=`translate(${W/2-center[0]*scale} ${H/2+center[1]*scale}) scale(${scale} ${-scale})`;land.setAttribute('transform',transform);drawPrefFill(transform);$('#boundaries').setAttribute('transform',transform);$('#country-lines').classList.toggle('off',!prefs.countryBorders);$('#pref-lines').classList.toggle('off',!prefs.prefBorders||region!=='jp');$('#claim-lines').classList.toggle('off',!prefs.countryBorders||region!=='jp');$('#scale').hidden=!prefs.showScale;$('#map-credit').textContent=region==='jp'?'日本政府の領土表示基準（実効支配とは区別）・GSHHG / 国土地理院':'GSHHG / Natural Earth';renderTerritoryPoints();
const cs=visible();clusterHit=[];mainHit=[];const singles=clusterPins(cs);const pf=document.createDocumentFragment();for(const c of singles.sort((a,b)=>Number(a.id===selected?.id)-Number(b.id===selected?.id))){const [x,y]=xy(c.lon,c.lat);if(outsideMap(x,y))continue;const is=selected?.id===c.id,r=(scale/base>3?7:scale/base>1.5?5:3.8)+(prefs.largePins?2:0)+(c.group===1?3.7:c.group===2?2.8:c.group===3?2.3:0);const normalRadius=r*mapOpts.pinSize/100,radius=is?Math.max(10.5,normalRadius+1.5):normalRadius;mainHit.push({c,x,y,r:Math.max(12,radius+5)});const g=make('g',{class:'pin'+(is?' selected':''),transform:`translate(${x.toFixed(2)} ${y.toFixed(2)})`,role:'button',tabindex:x>=0&&x<=W&&y>=0&&y<=H?'0':'-1','aria-label':`${c.name} ${groups[c.group]}`, 'data-id':c.id,'data-map-priority':castlePriority(c),'data-map-selected':String(is)});g.append(make('circle',{r:Math.max(12,radius+5),fill:'transparent'}),(c.group===2?make('rect',{class:'dot',x:-radius*.88,y:-radius*.88,width:radius*1.76,height:radius*1.76,rx:radius*.27,fill:pinColor(c)}):c.group===3?make('path',{class:'dot',d:`M0 ${-radius*1.12} L${radius} 0 L0 ${radius*1.12} L${-radius} 0 Z`,fill:pinColor(c)}):make('circle',{class:'dot',r:radius,fill:pinColor(c)})));if(prefs.favoriteRings&&records[c.id]?.favorite)g.append(make('circle',{r:radius+3,stroke:'#b97a00','stroke-width':1.7,fill:'none','pointer-events':'none'}));if(visited(c)&&prefs.visitTicks){const tick=make('path',{d:'M-3 0 L-1 2 L3 -2',fill:'none',stroke:'white','stroke-width':1.5,'stroke-linecap':'round','pointer-events':'none'});g.append(tick)}g.addEventListener('click',e=>{if(e.detail===0)selectPin(c)});g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();selectPin(c)}});pf.append(g)}pins.append(pf);drawClusters();pins.replaceChildren(...Array.from(pins.children).sort(mainPinPriorityOrder));window.CASTLE_PREMIUM.draw({region,xy,make,width:W,height:H,padding:mapPadding,zoom:scale/base,unvisited,area:filters.area,excludeExtra:!!(filters.favorite||filters.plan||filters.noStamp||filters.noGojoin||filters.kind||filters.access),mainPoints:cs.map(c=>xy(c.lon,c.lat)),selectedExtra:extraSelected,beginnerFilter:mapBeginner,secondaryOpacity});window.CASTLE_ONLINE.draw({width:W,height:H,scale,center,region});window.CASTLE_OFFLINE_DETAIL.draw({width:W,height:H,scale,center,region,padding:mapPadding});window.CASTLE_TERRAIN.draw({width:W,height:H,scale,center,region,padding:mapPadding});window.CASTLE_ACCURACY.draw({xy,scale});window.CASTLE_MUSEUM_LAYER.draw({region,xy,make,width:W,height:H,padding:mapPadding,scale,zoom:scale/base,beginnerFilter:mapBeginner,secondaryOpacity});window.CASTLE_RAIL.draw({region,center,scale,width:W,height:H,padding:mapPadding,xy,make,inv:(x,y)=>[x,180/Math.PI*(2*Math.atan(Math.exp(y*Math.PI/180))-Math.PI/2)]});drawGeo();visualDrawSelection(selected||extraSelected||selectedMuseum);queueViewSave();
const kmPerPx=111.32*Math.cos((2*Math.atan(Math.exp(center[1]*Math.PI/180))-Math.PI/2))/scale,raw=kmPerPx*75,power=10**Math.floor(Math.log10(raw)),nice=[1,2,5,10].map(n=>n*power).reduce((a,b)=>Math.abs(a-raw)<Math.abs(b-raw)?a:b);$('#scale').textContent=`約 ${nice>=1?nice.toLocaleString()+' km':Math.round(nice*1000)+' m'}`;$('#scale').style.width=`${Math.min(180,Math.max(35,nice/kmPerPx))}px`;cameraSnapshot={center:center.slice(),scale,width:W,height:H,padding:{...mapPadding},region,time:performance.now()};}
function sync(){if(extraSelected&&(region!=='jp'||filters.area&&filters.area!==extraSelected.area||unvisited&&window.CASTLE_PREMIUM.isVisited(extraSelected)))extraSelected=null;renderPrefPanels();updateFilterSummary();const total=inRegion({group:3})?100:200;$('#count').textContent=`表示 ${visible().length} / ${total} · 訪問 ${C.filter(c=>inRegion(c)&&visited(c)).length}`;if(selected&&!visible().some(c=>c.id===selected.id))selected=null;$('#sub').textContent=selected?`${groups[selected.group]}${selected.group===3?'':' · No.'+selected.num}`:`${names[region]} · ${total}城`;$('#selected-name').textContent=selected?.name||'地図から城を選ぶ';$('#location').textContent=selected?`${selected.area} · ${placeJP(selected)} ・ ${window.CASTLE_GUIDE.beginner(selected).label}`:'城を選ぶと詳細を確認できます。';$('#actions').hidden=!selected;$('#clear').hidden=!selected;$('#full-selection').hidden=!fullMap||!selected;$('#full-name').textContent=selected?.name||'';if(selected){$('#visit').textContent=visited(selected)?'訪問済み ✓':'訪問済みにする';$('#apple-point').href=window.CASTLE_ACCURACY.apple(selected)}const picked=selected||extraSelected; if(extraSelected){$('#sub').textContent='追加城郭';$('#selected-name').textContent=extraSelected.name;$('#location').textContent=extraSelected.area+' ・ '+window.CASTLE_GUIDE.beginner(extraSelected).label;$('#actions').hidden=false;$('#clear').hidden=false;$('#full-selection').hidden=!fullMap;$('#full-name').textContent=extraSelected.name;$('#visit').textContent=window.CASTLE_PREMIUM.isVisited(extraSelected)?'訪問済み ✓':'訪問済みにする';$('#apple-point').href=window.CASTLE_ACCURACY.apple(extraSelected);}const sheet=$('#map-selection-card'),visitButton=$('#visit'),cardItem=picked||selectedMuseum,pickedKey=cardItem?(selectedMuseum?'museum:':'castle:')+String(cardItem.id):'';if(selectedMuseum){$('#sub').textContent=window.CASTLE_MUSEUM_LAYER.isCastleSite(selectedMuseum)?'城郭・城跡':window.CASTLE_MUSEUM_LAYER.isHistoric(selectedMuseum)?'歴史施設・史跡':'資料館・記念館';$('#selected-name').textContent=selectedMuseum.name;$('#location').textContent=(selectedMuseum.area||'')+' ・ '+window.CASTLE_GUIDE.beginner(selectedMuseum).label;$('#actions').hidden=false;$('#clear').hidden=false;$('#full-name').textContent=selectedMuseum.name;$('#apple-point').href=window.CASTLE_MUSEUM_LAYER.apple(selectedMuseum);}$('#full-name').textContent=cardItem?cardItem.name+' ／ '+window.CASTLE_GUIDE.beginner(cardItem).label:'';visitButton.hidden=!cardItem;$('#full-selection').hidden=!fullMap||!cardItem;sheet.hidden=fullMap||!cardItem;const marked=!!cardItem&&(selectedMuseum?window.CASTLE_MUSEUM_LAYER.isVisited(selectedMuseum):extraSelected?window.CASTLE_PREMIUM.isVisited(extraSelected):visited(selected));visitButton.textContent=marked?'訪問済み ✓':'訪問済みにする';visitButton.dataset.recorded=String(marked);visitButton.setAttribute('aria-pressed',String(marked));$('#full-visit').textContent=marked?'訪問済 ✓':'訪問';$('#full-visit').setAttribute('aria-pressed',String(marked));if(sheet.dataset.picked!==pickedKey){sheet.dataset.picked=pickedKey;if(cardItem){selectionSafePoint(cardItem);visualMotion($('#selected-name'),'title');visualMotion($('#full-name'),'title');}}$('#outline-zoom').hidden=!picked;sheet.classList.toggle('has-selection',!!cardItem);$('#map-outline-info').hidden=!picked;if(outlinePicked!==picked?.id){$('#map-outline-info').open=false;outlinePicked=picked?.id;}window.CASTLE_ACCURACY.select(picked);schedule();}
function changeRegion(r){if(!bounds[r])return;if(r!==region)window.CASTLE_BGM?.effect('region');rememberView();clearGesture();region=r;selected=null;extraSelected=null;selectedMuseum=null;if(r==='eu'){filters.noGojoin=false;$('#only-no-g御').checked=false;}dismissMapSearch(true);setMapTools(false);for(const b of document.querySelectorAll('[data-region]'))b.setAttribute('aria-pressed',String(b.dataset.region===r));$('#jp-filters').hidden=r!=='jp';$('#eu-filter').hidden=r!=='eu';refreshFilterOptions();fit();restoreView();sync()}
const RECENT_KEY='castle-recent:v1';function normalizeRecent(x){return Array.isArray(x)?[...new Set(x.filter(id=>typeof id==='string'&&id.length>0&&id.length<=50))].slice(0,8):[]}
function readRecent(){try{return normalizeRecent(JSON.parse(localStorage.getItem(RECENT_KEY)||'[]'))}catch{return []}}
function recordRecent(c){if(!c||c.id==null)return;try{const id=String(c.id),next=[id,...readRecent().filter(x=>x!==id)].slice(0,8);localStorage.setItem(RECENT_KEY,JSON.stringify(next))}catch{}}
function renderRecent(){const panel=$('#castle-recent'),target=$('#castle-recent-items');if(!panel||!target)return;target.replaceChildren();const all=[...C,...EXTRA_CATALOG];for(const id of readRecent()){const c=all.find(x=>String(x.id)===id);if(!c)continue;const b=el('button',undefined,'castle-recent-item');b.type='button';b.append(el('strong',c.name),el('small',c.area||''));b.onclick=()=>exploreOpenCastle(c,true);target.append(b)}panel.hidden=!!$('#explore-search')?.value.trim()||!target.children.length;$('#castle-recent-clear').onclick=()=>{try{localStorage.removeItem(RECENT_KEY)}catch{}renderRecent()};}
function choose(c,move){resetBeginnerFor(c);recordRecent(c);window.CASTLE_BGM?.effect('select');extraSelected=null;selectedMuseum=null;if(!inRegion(c))changeRegion(c.group===3?'eu':'jp');if(c.group!==3){enabled.add(c.group);document.querySelector(`[data-group="${c.group}"]`).setAttribute('aria-pressed','true')}if(unvisited&&visited(c)){unvisited=false;$('#only-unvisited').checked=false}if(!visible().some(x=>x.id===c.id)){resetFilters(false)}selected=c;dismissMapSearch(true);setMapTools(false);if(move)revealAtCurrentScale(c);sync();}
function selectExtra(c,move=true){resetBeginnerFor(c);if(!validExtra(c)){window.CASTLE_PREMIUM.detail(c);return;}recordRecent(c);window.CASTLE_BGM?.effect('select');selectedMuseum=null;if(region!=='jp')changeRegion('jp');if(filters.area&&filters.area!==c.area||unvisited&&window.CASTLE_PREMIUM.isVisited(c)||filters.favorite||filters.plan||filters.noStamp||filters.noGojoin||filters.kind||filters.access)resetFilters(false);selected=null;extraSelected=c;dismissMapSearch(true);setMapTools(false);if(move)revealAtCurrentScale(c);sync();}
function selectionSafePoint(c){
 if(!c||!validExtra(c)||W<80||H<80)return;
 const root=$('#maparea').getBoundingClientRect(),p=xy(c.lon,c.lat),margin=24;
 const blocks=['.floating','.controls',fullMap?'#full-selection':'#map-selection-card','#current-location-panel','#map-slide-pad'].map(sel=>document.querySelector(sel)).filter(n=>n&&!n.hidden&&n.getClientRects().length&&getComputedStyle(n).visibility!=='hidden').map(n=>{const r=n.getBoundingClientRect();return [r.left-root.left-10,r.top-root.top-10,r.right-root.left+10,r.bottom-root.top+10];});
 const safe=([x,y])=>x>=margin&&x<=W-margin&&y>=margin&&y<=H-margin&&!blocks.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b);
 if(safe(p))return;
 let best=null,score=Infinity;
 for(let i=1;i<=9;i++)for(let j=1;j<=9;j++){const q=[W*i/10,H*j/10];if(!safe(q))continue;const d=Math.hypot(q[0]-p[0],q[1]-p[1]);if(d<score){best=q;score=d;}}
 if(!best)return;
 const [x,y]=project(c.lon,c.lat);center=[x-(best[0]-W/2)/scale,y+(best[1]-H/2)/scale];limitCenter();
}
function revealAtCurrentScale(c){const [x,y]=xy(c.lon,c.lat);if(x<25||x>W-25||y<25||y>H-25)center=project(c.lon,c.lat);}
function zoom(f,x=W/2,y=H/2){stopGlide();if(!Number.isFinite(f)||f<=0)return;const old=scale,next=clampScale(old*f);if(!Number.isFinite(next)||Math.abs(next-old)<1e-10)return;const anchor=world([x,y]);scale=next;center=[anchor[0]-(x-W/2)/scale,anchor[1]+(y-H/2)/scale];limitCenter();scheduleCamera();}
function limitCenter(){center[0]=Math.max(-180,Math.min(180,center[0]));center[1]=Math.max(-180,Math.min(180,center[1]));}
let pointers=new Map(),gesture=null,moved=false,lastTap=null,lastTouch=0;
const maxScale=()=>Math.max(base*220,256*2**18/360);
const minScale=()=>zoomFloor;
const clampScale=v=>Math.max(minScale(),Math.min(maxScale(),Number.isFinite(v)&&v>0?v:base));
function selectMuseum(m){if(!m||!Number.isFinite(m.lon)||!Number.isFinite(m.lat))return;resetBeginnerFor(m);window.CASTLE_BGM?.effect('select');selected=null;extraSelected=null;selectedMuseum=m;dismissMapSearch(true);setMapTools(false);sync();}
function selectPin(c){choose(c,false);if(prefs.directDetail||fullMap&&prefs.directDetail)fillDetails(c,groups[c.group]);}
function local(e){const r=svg.getBoundingClientRect();return [e.clientX-r.left+previewDx,e.clientY-r.top+previewDy]}
function world(p){return [center[0]+(p[0]-W/2)/scale,center[1]-(p[1]-H/2)/scale]}
function rebase(){const ids=[...pointers.keys()].slice(0,2);if(!ids.length){gesture=null;return}const a=pointers.get(ids[0]),b=ids.length===2?pointers.get(ids[1]):null,mid=b?[(a[0]+b[0])/2,(a[1]+b[1])/2]:a.slice();gesture={ids,mid,anchor:world(mid),scale,dist:b?Math.hypot(a[0]-b[0],a[1]-b[1]):0};}
let glideFrame=0,glideLast=0,glideStart=0,dragVelocity=[0,0],dragTime=0,dragPinched=false;
function stopGlide(){if(glideFrame)cancelAnimationFrame(glideFrame);glideFrame=0;glideLast=0;}
function resetDrag(){stopGlide();dragVelocity=[0,0];dragTime=performance.now();dragPinched=false;}
function trackDrag(previous,two){const now=performance.now(),dt=Math.max(8,now-dragTime);if(two){dragPinched=true;dragVelocity=[0,0];}else{const cap=v=>Math.max(-2.2,Math.min(2.2,v));dragVelocity=[cap(.6*(center[0]-previous[0])*scale/dt+.4*dragVelocity[0]),cap(.6*(center[1]-previous[1])*scale/dt+.4*dragVelocity[1])];}dragTime=now;}
function startGlide(){
 if(dragPinched||!visualEnabled()||document.hidden||performance.now()-dragTime>100||Math.hypot(...dragVelocity)<.18)return false;
 let [vx,vy]=dragVelocity;glideStart=glideLast=performance.now();
 function step(now){glideFrame=0;if(document.hidden||pointers.size||!visualEnabled()||document.querySelector('dialog[open]')){finishCamera();return;}const dt=Math.min(32,Math.max(0,now-glideLast));glideLast=now;const k=Math.exp(-dt*.010);vx*=k;vy*=k;center=[center[0]+vx*dt/scale,center[1]+vy*dt/scale];limitCenter();scheduleCamera();if(now-glideStart<420&&Math.hypot(vx,vy)>.05)glideFrame=requestAnimationFrame(step);else finishCamera();}
 glideFrame=requestAnimationFrame(step);return true;
}
function clearGesture(){stopGlide();pointers.clear();gesture=null;moved=false;lastTap=null;finishCamera();}
function hit(p){let best=null,d=Infinity;for(const v of mainHit){const n=Math.hypot(v.x-p[0],v.y-p[1]);if(n<=v.r&&n<d){d=n;best=v.c;}}return best;}
// Shared priority: designated 100 > sequel 100 > European 100 > other castles > historic sites > museums.
function castlePriority(c){return c.group===1?0:c.group===2?1:c.group===3?2:3;}
function facilityPriority(c){return window.CASTLE_MUSEUM_LAYER.isCastleSite(c)?3:window.CASTLE_MUSEUM_LAYER.isHistoric(c)?4:5;}
function mapChoicePriority(row){return row.kind==='castle'?castlePriority(row.c):row.kind==='extra'?3:facilityPriority(row.c);}
function mainPinPriorityOrder(a,b){return Number(b.getAttribute('data-map-priority'))-Number(a.getAttribute('data-map-priority'))||Number(a.getAttribute('data-map-selected')==='true')-Number(b.getAttribute('data-map-selected')==='true');}
function compareMapChoices(a,b){return mapChoicePriority(a)-mapChoicePriority(b)||a.d-b.d||a.c.name.localeCompare(b.c.name,'ja');}
function mapChoicesAt(p){finishCamera(true);const rows=[],seen=new Set();const add=(kind,c,d)=>{const k=kind+':'+c.id;if(!seen.has(k)){seen.add(k);rows.push({kind,c,d});}};
 for(const v of mainHit){const d=Math.hypot(v.x-p[0],v.y-p[1]);if(d<=v.r)add('castle',v.c,d);}
 for(const g of clusterHit){if(Math.hypot(g.x-p[0],g.y-p[1])<=g.r+6)for(const c of g.items){const q=xy(c.lon,c.lat);add('castle',c,Math.hypot(q[0]-p[0],q[1]-p[1]));}}
 for(const v of window.CASTLE_PREMIUM.hits(p))add('extra',v.c,v.distance);
 for(const v of window.CASTLE_MUSEUM_LAYER.hits(p))add('museum',v.museum,v.distance);
 return rows.sort(compareMapChoices);
}
function useMapChoice(row){const d=$('#map-choice');if(d.open)d.close();if(row.kind==='castle')selectPin(row.c);else if(row.kind==='extra')selectExtra(row.c,false);else selectMuseum(row.c);}
function showMapChoices(rows,p){if(!rows.length)return;rows=[...rows].sort(compareMapChoices);if(rows.length===1){useMapChoice(rows[0]);return;}const d=$('#map-choice'),list=$('#map-choice-list');$('#map-choice-count').textContent=rows.length+'件の城・資料館が近接しています。';list.replaceChildren();for(const row of rows){const b=el('button',undefined,'result map-choice-item');b.type='button';const mark=el('span',row.kind==='museum'?(window.CASTLE_MUSEUM_LAYER.siteMark(row.c)):row.kind==='extra'?'🏯':'●','map-choice-symbol');mark.style.color=row.kind==='castle'?pinColor(row.c):'var(--accent)';const title=el('div');title.append(el('b',row.c.name),el('small',row.c.area||''),el('small',window.CASTLE_GUIDE.beginner(row.c).label,'beginner-list-label'));b.append(mark,title,el('span',row.kind==='museum'?(window.CASTLE_MUSEUM_LAYER.siteLabel(row.c)):row.kind==='extra'?'追加城郭':groups[row.c.group],'num'));b.onclick=()=>useMapChoice(row);list.append(b);}
 $('#map-choice-zoom').onclick=()=>{d.close();zoom(2.2,p[0],p[1]);};if(!d.open)d.showModal();list.scrollTop=0;}

svg.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button!==0)return;if(e.pointerType==='mouse'&&e.isPrimary&&pointers.size&&!pointers.has(e.pointerId))clearGesture();if(!pointers.size){resetDrag();finishCamera(true);moved=false;dismissMapSearch(false);setMapTools(false);}pointers.set(e.pointerId,local(e));if(pointers.size>1){dragPinched=true;moved=true;lastTap=null;}try{svg.setPointerCapture(e.pointerId)}catch{}rebase();});
svg.addEventListener('pointermove',e=>{
 if(!pointers.has(e.pointerId))return;
 if(e.pointerType==='mouse'&&e.buttons===0){clearGesture();return;}
 pointers.set(e.pointerId,local(e));
 if(!gesture||!gesture.ids.every(id=>pointers.has(id))){rebase();return;}
 const a=pointers.get(gesture.ids[0]),b=gesture.ids.length===2?pointers.get(gesture.ids[1]):null,mid=b?[(a[0]+b[0])/2,(a[1]+b[1])/2]:a,dist=b?Math.hypot(a[0]-b[0],a[1]-b[1]):0;
 if(!moved&&!b&&Math.hypot(mid[0]-gesture.mid[0],mid[1]-gesture.mid[1])<4)return;
 moved=true;lastTap=null;
 if(b&&(dist<8||gesture.dist<8)){rebase();return;}
 const previous=center.slice(),sensitivity=Math.max(.25,Math.min(2,mapOpts.sensitivity/100));
 scale=clampScale(b?gesture.scale*Math.pow(dist/gesture.dist,sensitivity):gesture.scale);
 const pan=b?1:sensitivity,effective=[gesture.mid[0]+(mid[0]-gesture.mid[0])*pan,gesture.mid[1]+(mid[1]-gesture.mid[1])*pan];
 center=[gesture.anchor[0]-(effective[0]-W/2)/scale,gesture.anchor[1]+(effective[1]-H/2)/scale];
 limitCenter();trackDrag(previous,!!b);rebase();scheduleCamera();
},{passive:true});
function release(e,cancel=false){
 if(!pointers.has(e.pointerId))return;if(!gesture){clearGesture();return;}
 const p=local(e),tap=!cancel&&!moved&&pointers.size===1&&Math.hypot(p[0]-gesture.mid[0],p[1]-gesture.mid[1])<7;
 pointers.delete(e.pointerId);if(e.pointerType==='touch')lastTouch=Date.now();
 if(pointers.size){moved=true;rebase();return;}gesture=null;finishCamera(tap);
 if(tap){const choices=mapChoicesAt(p);if(choices.length){lastTap=null;showMapChoices(choices,p);}else if(e.pointerType==='touch'&&prefs.doubleZoom){const t=Date.now();if(lastTap&&t-lastTap.t<330&&Math.hypot(p[0]-lastTap.x,p[1]-lastTap.y)<28){zoom(1.8,p[0],p[1]);lastTap=null}else lastTap={t,x:p[0],y:p[1]};}}else{lastTap=null;if(!cancel&&moved&&e.pointerType==='touch')startGlide();}moved=false;
}

svg.addEventListener('pointerup',e=>release(e));svg.addEventListener('pointercancel',e=>release(e,true));svg.addEventListener('lostpointercapture',e=>release(e,true));svg.addEventListener('pointerleave',e=>{if(!svg.hasPointerCapture(e.pointerId))release(e,true)});window.addEventListener('pointerup',e=>release(e));window.addEventListener('pointercancel',e=>release(e,true));window.addEventListener('blur',clearGesture);document.addEventListener('visibilitychange',()=>{if(document.hidden)clearGesture()});
svg.addEventListener('dblclick',e=>{if(!prefs.doubleZoom||Date.now()-lastTouch<450||mapChoicesAt(local(e)).length)return;const p=local(e);zoom(1.8,p[0],p[1]);});svg.addEventListener('wheel',e=>{e.preventDefault();if(pointers.size)clearGesture();const p=local(e),delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?H:1);zoom(Math.exp(Math.max(-2,Math.min(2,-delta*.0018*mapOpts.sensitivity/100))),p[0],p[1]);},{passive:false});
for(const event of ['gesturestart','gesturechange','gestureend'])svg.addEventListener(event,e=>{if(e.cancelable)e.preventDefault();},{passive:false});
// Keyboard navigation is scoped to the map; dialog/input keys remain native.
// Continuous keyboard navigation and opt-in analog pad.
const navKeys=new Set(),navDirs={w:[0,1],a:[-1,0],s:[0,-1],d:[1,0],arrowup:[0,1],arrowleft:[-1,0],arrowdown:[0,-1],arrowright:[1,0]};
let navFrame=0,navLast=0,navShift=false,padVec=[0,0],padPointer=null;
const pad=$('#map-slide-pad'),stick=$('#map-pad-stick'),thumb=$('#map-pad-thumb');
function navBlocked(){return document.hidden||!!document.querySelector('dialog[open]')||!!pointers.size}
function navStop(){navKeys.clear();navShift=false;padVec=[0,0];padPointer=null;thumb.style.transform='translate(0px,0px)';if(navFrame)cancelAnimationFrame(navFrame);navFrame=0;navLast=0}
function navMove(x,y,d){center[0]+=x*d/scale;center[1]+=y*d/scale;limitCenter();scheduleCamera()}
function navTick(now){navFrame=0;if(navBlocked()){navStop();return}let x=padVec[0],y=padVec[1];for(const k of navKeys){x+=navDirs[k][0];y+=navDirs[k][1]}const n=Math.hypot(x,y);if(n>1){x/=n;y/=n}if(!navKeys.size&&padPointer===null){navLast=0;return}const dt=navLast?Math.min(.05,(now-navLast)/1000):.016;navLast=now;if(n>.015)navMove(x,y,dt*(navShift?680:300));navFrame=requestAnimationFrame(navTick)}
function navStart(){stopGlide();if(!navFrame){navLast=0;navFrame=requestAnimationFrame(navTick)}}
function mapKeyTarget(t){return t===document.body||t===document.documentElement||t===svg||svg.contains(t)||t===stick}
document.addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(e.altKey||e.ctrlKey||e.metaKey||e.isComposing||!mapKeyTarget(e.target)||navBlocked())return;if(Object.prototype.hasOwnProperty.call(navDirs,k)){e.preventDefault();navShift=e.shiftKey;if(!navKeys.has(k)){navKeys.add(k);if(navKeys.size===1&&padPointer===null)navMove(...navDirs[k],navShift?22:10)}navStart();return}if(k==='+'||k==='='||k==='-'||k==='home'){e.preventDefault();if(k==='home')fit();else zoom(k==='-'?1/1.25:1.25)}});
document.addEventListener('keyup',e=>{navKeys.delete(e.key.toLowerCase());navShift=e.shiftKey});window.addEventListener('blur',navStop);document.addEventListener('visibilitychange',()=>{if(document.hidden)navStop()});svg.addEventListener('pointerdown',navStop);document.addEventListener('focusin',e=>{if(!mapKeyTarget(e.target)&&navKeys.size)navStop()});
function padVisible(on){pad.hidden=!on;$('#map-pad-toggle').setAttribute('aria-pressed',String(on));if(!on)navStop();try{localStorage.setItem('castle-map-pad',on?'on':'off')}catch{}}
$('#map-pad-toggle').onclick=()=>{padVisible(pad.hidden);setMapTools(false)};$('#map-pad-hide').onclick=()=>padVisible(false);try{if(localStorage.getItem('castle-map-pad')==='on')padVisible(true)}catch{}
function padPoint(e){const r=stick.getBoundingClientRect(),radius=Math.max(1,r.width*.34),x=(e.clientX-r.left-r.width/2)/radius,y=(e.clientY-r.top-r.height/2)/radius,n=Math.hypot(x,y),d=Math.max(1,n);thumb.style.transform='translate('+(x/d*radius).toFixed(1)+'px,'+(y/d*radius).toFixed(1)+'px)';const speed=n<.1?0:Math.min(1,(n-.1)/.9);padVec=n>0?[x/n*speed,-y/n*speed]:[0,0]}
stick.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button!==0||padPointer!==null||navBlocked())return;e.preventDefault();padPointer=e.pointerId;try{stick.setPointerCapture(e.pointerId)}catch{}padPoint(e);navStart()});
stick.addEventListener('pointermove',e=>{if(e.pointerId===padPointer)padPoint(e)});for(const type of ['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(type,e=>{if(e.pointerId!==padPointer)return;padPointer=null;padVec=[0,0];thumb.style.transform='translate(0px,0px)'});

svg.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button===0)svg.focus({preventScroll:true});});
function syncFullMapInsets(){
 if(!fullMap)return;
 const app=$('#app'),footer=$('#map-footer'),notice=$('#startup-update');
 app.style.setProperty('--full-map-footer-height',Math.ceil(footer.getBoundingClientRect().height)+'px');
 app.style.setProperty('--full-map-update-height',Math.ceil(notice.getBoundingClientRect().height)+'px');
}
function setFullMap(on){clearGesture();dismissMapSearch(false);setMapTools(false);$('#app').classList.remove('show-full-search');fullMap=on;$('#app').classList.toggle('full-map',on);syncFullMapInsets();visualMotion($('#map-tools-toggle'));$('#full-map').setAttribute('aria-pressed',String(on));$('#full-map').setAttribute('aria-label',on?'\u5168\u753b\u9762\u3092\u89e3\u9664':'\u5730\u56f3\u3092\u5168\u753b\u9762\u306b\u3059\u308b');$('#full-map').innerHTML=on?'<svg class="universal-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>':'<svg class="universal-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M9 3H3v6m12-6h6v6M3 15v6h6m12-6v6h-6"/></svg>';resize();sync();}
$('#full-map').onclick=()=>setFullMap(!fullMap);$('#full-settings').onclick=()=>$('#settings').click();$('#full-region').onclick=()=>changeRegion(region==='jp'?'eu':'jp');$('#full-detail').onclick=openSelectedDetail;$('#full-clear').onclick=()=>{selected=null;extraSelected=null;selectedMuseum=null;sync()};
function result(c){const b=el('button',undefined,'result');b.type='button';const mark=el('i',undefined,'mark g'+c.group);mark.style.background=pinColor(c);const d=el('div');d.append(el('b',c.name),el('small',`${c.area} · ${placeJP(c)}`),el('small',window.CASTLE_GUIDE.beginner(c).label,'beginner-list-label'));b.append(mark,d,el('span',c.group===3?'欧州':'No.'+c.num,'num'));b.onclick=()=>{if($('#list').open)$('#list').close();choose(c,true)};return b}
function matches(c,q){const s=[c.name,c.area,placeJP(c),c.place,c.query,c.owners,c.kind,verifiedHistory[c.id]?.era,verifiedHistory[c.id]?.designation,c.group===3?'':String(c.num)].join(' ').normalize('NFKC').toLowerCase();return q.split(/\s+/).every(x=>s.includes(x));}
function setMapTools(open){const panel=$('#map-display-tools'),changed=panel.hidden===open;panel.hidden=!open;if(open&&changed)visualMotion(panel,'panel');$('#map-tools-toggle').setAttribute('aria-expanded',String(open));if(open){dismissMapSearch(false);}}
function dismissMapSearch(clear=false){const input=$('#query');$('#search-results').hidden=true;if(clear)input.value='';$('#map-search-clear').hidden=!input.value;if(document.activeElement===input)input.blur();}
function searchNormalize(value){return String(value??'').normalize('NFKC').toLowerCase().replace(/[\u30a1-\u30f6]/g,ch=>String.fromCharCode(ch.charCodeAt(0)-0x60)).trim();}
function searchWords(value){return searchNormalize(value).split(/[\s、,]+/).filter(Boolean);}
function castleSearchMatch(c,query){
 const words=searchWords(query);if(!words.length)return {rank:0};
 const q=words.join(' '),name=searchNormalize(c.name),aliases=[c.reading,c.yomi,...(Array.isArray(c.aliases)?c.aliases:[])].map(searchNormalize).filter(Boolean),locations=[c.area,c.place,c.address].map(searchNormalize).filter(Boolean),number=c.num==null?'':String(c.num),owners=[c.owners,...(Array.isArray(c.people)?c.people:[])].map(searchNormalize).filter(Boolean);
 const names=[name,...aliases],primary=[...names,...locations],matches=(fields,t)=>fields.some(s=>s.includes(t));
 const numeric=t=>/^\d+$/.test(t);
 if(!words.every(t=>numeric(t)?number===t||matches(primary,t):matches([...primary,...owners],t)))return null;
 if(name===q)return {rank:0};
 if(name.startsWith(q))return {rank:1};
 if(name.includes(q))return {rank:2};
 if(aliases.includes(q))return {rank:3};
 if(aliases.some(s=>s.startsWith(q)))return {rank:4};
 if(aliases.some(s=>s.includes(q)))return {rank:5};
 if(words.every(t=>matches(names,t)||numeric(t)&&number===t))return {rank:6};
 if(words.every(t=>matches(primary,t)||numeric(t)&&number===t))return {rank:words.some(t=>matches(names,t))?7:8};
 return {rank:9};
}
function renderMapSearch(){
 const input=$('#query'),q=input.value.trim(),r=$('#search-results');r.replaceChildren();$('#map-search-clear').hidden=!input.value;r.hidden=!q;if(!q)return;setMapTools(false);
 const facilities=window.CASTLE_MUSEUM_LAYER,main=C.filter(c=>inRegion(c)&&beginnerVisible(c)),extra=region==='jp'?EXTRA_CATALOG.filter(beginnerVisible):[],museums=facilities.catalogue().filter(c=>c.region===region&&beginnerVisible(c));
 const candidates=[...main.map(c=>({c,type:'main'})),...extra.map(c=>({c,type:'extra'})),...museums.map(c=>({c,type:'museum'}))];
 let found=candidates.map(x=>({...x,hit:castleSearchMatch(x.c,q)})).filter(x=>x.hit),secondary=false;
 // Historical body text is a fallback, never above a matching place or castle name.
 if(!found.length){secondary=true;const museumHits=new Set(facilities.filtered(q).map(m=>String(m.id)));found=candidates.map(x=>({...x,hit:x.type==='museum'?(museumHits.has(String(x.c.id))?{rank:10}:null):x.c.directory?null:window.CASTLE_GUIDE.fullTextSearch(x.c,q)})).filter(x=>x.hit);}
 const priority=x=>x.type==='museum'?facilityPriority(x.c):castlePriority(x.c);
 found.sort((a,b)=>a.hit.rank-b.hit.rank||priority(a)-priority(b)||a.c.name.localeCompare(b.c.name,'ja')||String(a.c.id).localeCompare(String(b.c.id)));
 const head=el('div',undefined,'map-search-head');head.append(el('strong',found.length+'件'+(secondary&&found.length?'（関連情報）':'')),action('閉じる',()=>dismissMapSearch(false)));r.append(head);
 if(!found.length){r.append(el('p','城・資料館が見つかりません。','empty'),action('全地域の城を探す',()=>{openExplore(false,'all',true);$('#explore-search').value=q;renderExplore();}));return;}
 const list=el('div',undefined,'map-search-list');r.append(list);visualMotion(list);
 for(const {c,type,hit} of found.slice(0,100)){
  if(type==='main'){const b=result(c);if(hit.snippet)b.querySelector('div').append(el('small',hit.snippet));list.append(b);continue;}
  const b=el('button',undefined,'result'+(type==='museum'?' museum-search-result':''));b.type='button';const d=el('div');
  if(type==='extra'){d.append(el('b',c.name),el('small',[c.area,c.place,validExtra(c)?'':'場所未確認'].filter(Boolean).join(' · ')),el('small',window.CASTLE_GUIDE.beginner(c).label,'beginner-list-label'));if(hit.snippet)d.append(el('small',hit.snippet));b.append(el('span','🏯','extra-castle-symbol'),d,el('span','追加城郭','num'));b.onclick=()=>{dismissMapSearch(true);window.CASTLE_PREMIUM.detail(c);};}
  else{d.append(el('b',c.name),el('small',[c.area,...(c.people||[])].filter(Boolean).join(' · ')),el('small',window.CASTLE_GUIDE.beginner(c).label,'beginner-list-label'));const hist=facilities.isHistoric(c);b.append(el('span',facilities.siteMark(c),'museum-mark'+(hist?' historic-mark':'')),d,el('span',facilities.siteLabel(c),'num'));b.onclick=()=>{dismissMapSearch(true);facilities.detail(c);};}
  list.append(b);
 }
 if(found.length>100)list.append(el('p','検索語を追加すると候補を絞り込めます。','empty'));
}
$('#query').oninput=renderMapSearch;$('#query').onfocus=()=>{if($('#query').value.trim())renderMapSearch();};$('#query').onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();dismissMapSearch(false);}else if(e.key==='Enter'&&!$('#search-results').hidden){const results=$('#search-results').querySelectorAll('.result');if(results.length===1){e.preventDefault();results[0].click();}else if(results.length){e.preventDefault();results[0].focus();}}};
$('#map-search-clear').onclick=()=>{dismissMapSearch(true);$('#query').focus();};$('#map-tools-toggle').onclick=()=>setMapTools($('#map-display-tools').hidden);
$('#full-search').onclick=()=>{const app=$('#app');app.classList.toggle('show-full-search');if(app.classList.contains('show-full-search'))$('#query').focus();else{dismissMapSearch(false);setMapTools(false);}};

for(const b of document.querySelectorAll('[data-region]'))b.onclick=()=>changeRegion(b.dataset.region);for(const b of document.querySelectorAll('[data-group]'))b.onclick=()=>{const g=+b.dataset.group;if(enabled.has(g))enabled.delete(g);else enabled.add(g);b.setAttribute('aria-pressed',String(enabled.has(g)));sync()};
$('#map-outdoor').onclick=()=>{prefs.contrastMap=!prefs.contrastMap;applyPrefs();};$('#map-beginner-filter').onchange=e=>{mapBeginner=e.target.value;if(selected&&!beginnerVisible(selected))selected=null;if(extraSelected&&!beginnerVisible(extraSelected))extraSelected=null;if(selectedMuseum&&!beginnerVisible(selectedMuseum))selectedMuseum=null;sync();};
$('#zoom-in').onclick=()=>{clearGesture();zoom(1.65)};$('#zoom-out').onclick=()=>{clearGesture();zoom(1/1.65)};$('#reset').onclick=()=>{clearGesture();fit()};$('#clear').onclick=()=>{selected=null;extraSelected=null;selectedMuseum=null;sync()};$('#outline-zoom').onclick=()=>{const c=selected||extraSelected;if(!c)return;center=project(c.lon,c.lat);scale=clampScale(Math.max(scale,25000));schedule()};function paintMainVisit(c){const b=$('#detail-quick-visit');if(!b||!c)return;const mark=visited(c);b.textContent=mark?'訪問済み ✓（解除）':'訪問済みにする';b.setAttribute('aria-pressed',String(mark));b.dataset.recorded=String(mark);}
function toggleMainVisit(c,undo=false){if(!c)return false;const n=Object.assign(Object.create(null),records),old=n[c.id]||{},mark=!visited(c);n[c.id]={...old,visited:mark};if(!save(n))return false;window.CASTLE_BGM?.effect(mark?'visit':'undo');sync();if(detailId===c.id){paintMainVisit(c);const field=document.getElementById('rec-visited');if(field)field.checked=mark;}if(mark&&!undo)visualStamp(c.name);if(!undo)offerVisitUndo(c.name,mark,()=>visited(c),()=>toggleMainVisit(c,true));return true;}
$('#visit').onclick=()=>{if(selectedMuseum){window.CASTLE_MUSEUM_LAYER.toggleVisit(selectedMuseum);sync();return;}if(extraSelected){window.CASTLE_PREMIUM.toggleVisit(extraSelected);return;}toggleMainVisit(selected);};$('#full-visit').onclick=()=>$('#visit').click();$('#detail-quick-visit').onclick=()=>toggleMainVisit(byId.get(detailId));
function openSelectedDetail(){
 const c=selectedMuseum||extraSelected||selected;if(!c){toast('地図から場所を選択してください。');return;}
 const id=selectedMuseum?'museum-detail':extraSelected?(c.directory?'directory-castle-detail':'premium-castle-detail'):'detail';
 const title=selectedMuseum?'museum-detail-name':extraSelected?(c.directory?'directory-name':'premium-castle-name'):'detail-title';
 try{
  if(selectedMuseum)window.CASTLE_MUSEUM_LAYER.detail(c);
  else if(extraSelected)window.CASTLE_PREMIUM.detail(c);
  else fillDetails(c,groups[c.group]);
 }catch(e){
  console.error('[城アプリ] 詳細を開く',e);
  const d=document.getElementById(id),heading=document.getElementById(title);
  if(heading)heading.textContent=c.name;
  if(d){if(!d.open)d.showModal();window.CASTLE_GUIDE.detailFeedback(d,['詳細画面'],openSelectedDetail);}
  else toast('詳細を開けませんでした。もう一度お試しください。');
 }
}
$('#detail-open').onclick=openSelectedDetail;$('#detail-close').onclick=()=>$('#detail').close();

 // Offline-first exploration: no network request for search, sorting or records.
 let exploreOrigin=null,exploreGeneration=0,exploreLimit=40,exploreInitialized=false,exploreScroll=0,exploreRegion=null,exploreReturn=null;
 const exploreExtra=c=>typeof c.id==='string';
 const exploreVisited=c=>exploreExtra(c)?window.CASTLE_PREMIUM.isVisited(c):visited(c);
 const exploreNorm=s=>String(s??'').normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g,ch=>String.fromCharCode(ch.charCodeAt(0)-96));
 const exploreSortName=(a,b)=>a.name.localeCompare(b.name,'ja')||String(a.id).localeCompare(String(b.id));
 function explorePool(scope){
  if(scope==='map')return visible();
  const main=C.filter(c=>scope==='all'||(scope==='eu')===(c.group===3));
  return scope==='jp'||scope==='all'?[...main,...EXTRA_CATALOG]:main;
 }
 function exploreStatusMatch(c,mode){
  const r=exploreExtra(c)?{}:(records[c.id]||{});
  switch(mode){case 'beginner-recommended':return window.CASTLE_GUIDE.beginner(c).key==='recommended';case 'beginner-conditional':return window.CASTLE_GUIDE.beginner(c).key==='conditional';case 'beginner-caution':return window.CASTLE_GUIDE.beginner(c).key==='caution';case 'beginner-not-recommended':return window.CASTLE_GUIDE.beginner(c).key==='not_recommended';case 'beginner-unknown':return window.CASTLE_GUIDE.beginner(c).key==='unknown';case 'missing-position':return !validExtra(c);case 'new':return !exploreVisited(c);case 'visited':return exploreVisited(c);case 'planned':return r.planned===true;case 'favorite':return r.favorite===true;case 'gojoin':return !exploreExtra(c)&&c.group!==3&&!r['g御'];case 'stamp':return !exploreExtra(c)&&!r.stamp;default:return true;}
 }
 function exploreResetOrigin(message){
  exploreGeneration++;exploreOrigin=null;$('#explore-gps').disabled=false;
  const sort=$('#explore-sort');sort.querySelector('[value=near]').disabled=true;if(sort.value==='near')sort.value='number';
  $('#explore-origin').textContent=message||'';
 }
 function exploreSetOrigin(origin,label){
  exploreOrigin={lat:origin.lat,lon:origin.lon};const sort=$('#explore-sort');sort.querySelector('[value=near]').disabled=false;sort.value='near';$('#explore-origin').textContent=label+'からの直線距離';exploreLimit=40;renderExplore();
 }
 function exploreOpenCastle(c,detail){
  const list=$('#list');exploreScroll=list.scrollTop;
  if(detail)exploreReturn={id:String(c.id),scroll:exploreScroll};
  else{exploreReturn=null;list.close();}
  if(exploreExtra(c)){if(detail)window.CASTLE_PREMIUM.detail(c);else selectExtra(c);}
  else{choose(c,true);if(detail)fillDetails(c,groups[c.group]);}
 }
 for(const id of ['detail','premium-castle-detail','directory-castle-detail','museum-detail']){
  $('#'+id).addEventListener('close',()=>requestAnimationFrame(()=>{
   if(!exploreReturn||!$('#list').open||['detail','premium-castle-detail','directory-castle-detail','museum-detail'].some(id=>$('#'+id).open))return;
   const saved=exploreReturn;exploreReturn=null;renderExplore();renderRecent();
   const list=$('#list');list.scrollTop=saved.scroll;exploreScroll=list.scrollTop;
   const row=[...$('#list-items').querySelectorAll('[data-explore-id]')].find(n=>n.dataset.exploreId===saved.id);
   (row?.querySelector('.explore-main')||$('#explore-search')).focus({preventScroll:true});
  }));
 }
 function exploreToggleCandidate(c){
  if(exploreExtra(c))return;
  const next=Object.assign(Object.create(null),records),before=next[c.id]||{};
  next[c.id]={...before,planned:!before.planned};
  try{if(save(sanitize(next))){sync();renderExplore();const btn=[...$('#list-items').querySelectorAll('[data-explore-plan]')].find(b=>b.dataset.explorePlan===String(c.id));(btn||$('#explore-status')).focus({preventScroll:true});toast(before.planned?'訪問候補から外しました':'訪問候補に保存しました');}}catch(e){toast(e.message);}
 }
 function renderExplore(){
  const scope=$('#explore-scope').value,mode=$('#explore-status').value,order=$('#explore-sort').value,q=$('#explore-search').value.trim();
  const pool=explorePool(scope),items=pool.filter(c=>exploreStatusMatch(c,mode)).map(c=>({c,hit:castleSearchMatch(c,q),d:exploreOrigin?(validExtra(c)?distance(exploreOrigin,c):Infinity):null})).filter(x=>x.hit);
  items.sort((a,b)=>{if(q&&a.hit.rank!==b.hit.rank)return a.hit.rank-b.hit.rank;if(order==='near'&&exploreOrigin)return a.d-b.d||exploreSortName(a.c,b.c);if(order==='area')return a.c.area.localeCompare(b.c.area,'ja')||exploreSortName(a.c,b.c);return castlePriority(a.c)-castlePriority(b.c)||(exploreExtra(a.c)?exploreSortName(a.c,b.c):a.c.id-b.c.id);});
  const recent=$('#castle-recent');if(recent)recent.hidden=!!q||!$('#castle-recent-items').children.length;
  $('#explore-unvisited').setAttribute('aria-pressed',String(mode==='new'));
  $('#explore-picked').disabled=!(selected||extraSelected);
  $('#explore-count').textContent=items.length+'城'+(items.length>exploreLimit?'（'+exploreLimit+'城を表示）':'');
  $('#explore-filter-summary').textContent=[{jp:'日本',eu:'欧州',all:'全地域',map:'地図で表示中'}[scope],mode!=='all'?$('#explore-status').selectedOptions[0]?.textContent:'',order==='near'?'距離順':order==='area'?'地域順':''].filter(Boolean).join('・');
  const list=$('#list-items');list.replaceChildren();
  if(!items.length){const empty=el('div',undefined,'explore-empty');empty.append(el('p','城が見つかりません。'));if(mode!=='all')empty.append(action('絞り込みを解除',()=>{$('#explore-status').value='all';renderExplore();}));if(scope!=='all')empty.append(action('全地域で探す',()=>{$('#explore-scope').value='all';renderExplore();}));list.append(empty);}
  const frag=document.createDocumentFragment();
  for(const {c,d} of items.slice(0,exploreLimit)){
   const extra=exploreExtra(c),record=extra?{}:(records[c.id]||{}),row=el('article',undefined,'explore-row'),main=action('',()=>exploreOpenCastle(c,true),'explore-main');row.dataset.exploreId=String(c.id);
   const mark=extra?el('span','🏯','extra-castle-symbol'):el('i',undefined,'mark');if(!extra)mark.style.background=pinColor(c);mark.setAttribute('aria-hidden','true');
   const content=el('div',undefined,'explore-main-copy');content.append(el('b',c.name),el('small',[c.area,c.group===3?placeJP(c):c.place,extra?(validExtra(c)?'その他の城':'場所未確認'):c.group===3?'欧州100名城':groups[c.group]+' No.'+c.num].filter(Boolean).join(' ・ ')));
   const state=[exploreVisited(c)?'訪問済み ✓':'未訪問',record.planned?'訪問候補':'',record.favorite?'お気に入り':'',record['g御']?'御城印 ✓':'',record.stamp?'スタンプ ✓':''].filter(Boolean).join(' ・ ');
   content.append(el('small',state,'explore-record'));const beginner=window.CASTLE_GUIDE.beginner(c),shortReview={recommended:'見学しやすい',conditional:'注意点あり',caution:'経験者向け',not_recommended:'初心者には非推奨',unknown:'見学条件未確認'};content.append(el('small',shortReview[beginner.key]||beginner.label,'beginner-list-label'));if(Number.isFinite(d))content.append(el('small','直線 約 '+(d<1?Math.round(d*1000)+' m':d.toFixed(d<10?1:0)+' km'),'explore-distance'));
   main.append(mark,content,el('span','›','explore-arrow'));main.setAttribute('aria-label',c.name+'の詳細を開く');
   const side=el('div',undefined,'explore-side');if(validExtra(c))side.append(action('地図',()=>exploreOpenCastle(c,false)));
   if(!extra){const p=action(record.planned?'候補 ✓':'候補 ＋',()=>exploreToggleCandidate(c));p.dataset.explorePlan=String(c.id);p.setAttribute('aria-pressed',String(!!record.planned));p.setAttribute('aria-label',c.name+(record.planned?'を訪問候補から外す':'を訪問候補に追加'));side.append(p);}
   row.append(main,side);frag.append(row);
  }
  list.append(frag);$('#explore-more').hidden=items.length<=exploreLimit;
 }
 function exploreGPS(){
  if(!window.isSecureContext||!navigator.geolocation){$('#explore-origin').textContent='現在地を使えません。選択中の城からも探せます。';return;}
  const token=++exploreGeneration;$('#explore-gps').disabled=true;$('#explore-origin').textContent='現在地を取得中…';
  const success=p=>{if(token!==exploreGeneration||!$('#list').open)return;$('#explore-gps').disabled=false;const {latitude:lat,longitude:lon,accuracy}=p.coords;if(![lat,lon,accuracy].every(Number.isFinite)||Math.abs(lat)>90||Math.abs(lon)>180||accuracy<0){$('#explore-origin').textContent='現在地がわかりませんでした。';return;}const r=geoRegion({lat,lon});if(r)$('#explore-scope').value=r;exploreSetOrigin({lat,lon},'現在地（測位精度 半径約 '+(accuracy>=1000?(accuracy/1000).toFixed(1)+' km':Math.max(1,Math.round(accuracy))+' m')+'）');};
  const fail=()=>{if(token!==exploreGeneration||!$('#list').open)return;$('#explore-gps').disabled=false;$('#explore-origin').textContent='現在地を取得できません。位置情報の設定をご確認ください。';};
  try{navigator.geolocation.getCurrentPosition(success,fail,{enableHighAccuracy:false,timeout:12000,maximumAge:15000});}catch{fail();}
 }
 function openExplore(useGeo=false,scopeOverride=null,reset=false){
  const dlg=$('#list');dismissMapSearch(false);setMapTools(false);
  const currentRegion=region;
  if(!exploreInitialized||useGeo||scopeOverride||reset){
   exploreInitialized=true;exploreScroll=0;exploreReturn=null;$('#explore-filters').open=false;exploreResetOrigin();exploreLimit=40;$('#explore-search').value='';$('#explore-scope').value=scopeOverride||(dlg.dataset.primaryScreen?region:'map');$('#explore-status').value='all';$('#explore-sort').value='number';
  }else if(exploreRegion!==currentRegion&&['jp','eu'].includes($('#explore-scope').value)){$('#explore-scope').value=currentRegion;exploreScroll=0;}
  exploreRegion=currentRegion;$('#list-title').textContent='探す';
  if(!dlg.open){if(dlg.dataset.primaryScreen)dlg.show();else dlg.showModal();}
  if(useGeo&&geoFix){const r=geoRegion(geoFix);if(r)$('#explore-scope').value=r;$('#explore-status').value='new';exploreSetOrigin(geoFix,'現在地');}
  else renderExplore();renderRecent();dlg.scrollTop=exploreScroll;
 }
 $('#list-open').onclick=()=>{const dlg=$('#list');if(dlg.dataset.primaryScreen){if($('#explore-scope').value==='map')openExplore(false,region);else openExplore();}else if($('#explore-scope').value!=='map')openExplore(false,'map');else openExplore();};
 $('#current-location-explore').onclick=()=>openExplore(true);
 $('#explore-search').oninput=()=>{exploreLimit=40;exploreScroll=0;renderExplore();};$('#explore-search').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){const results=$('#list-items').querySelectorAll('.explore-main');if(results.length){e.preventDefault();if(results.length===1)results[0].click();else results[0].focus({preventScroll:true});}}};
 for(const id of ['explore-scope','explore-status','explore-sort'])$('#'+id).onchange=()=>{exploreLimit=40;renderExplore();};
 $('#explore-unvisited').onclick=()=>{const n=$('#explore-status');n.value=n.value==='new'?'all':'new';exploreLimit=40;renderExplore();};
 $('#explore-gps').onclick=exploreGPS;
 $('#explore-picked').onclick=()=>{const c=selected||extraSelected;if(c){exploreGeneration++;$('#explore-gps').disabled=false;$('#explore-scope').value=c.group===3?'eu':'jp';exploreSetOrigin(c,c.name);}};
 $('#explore-reset').onclick=()=>openExplore(false,null,true);
 $('#explore-more').onclick=()=>{exploreLimit+=40;renderExplore();};
 $('#list').addEventListener('scroll',()=>{if($('#list').open)exploreScroll=$('#list').scrollTop;},{passive:true});$('#list').addEventListener('close',()=>{if(!$('#list').open){exploreReturn=null;exploreResetOrigin();}});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&$('#list').open){exploreResetOrigin('画面を離れたため距離順の地点を解除しました。');renderExplore();}});

$('#settings').onclick=()=>{$('#viewer-url').value=viewer;for(const d of $('#options').querySelectorAll('.universal-settings-group'))d.open=false;$('#options').showModal();$('#options').scrollTop=0;checkOffline();refreshV5Settings()};for(const b of document.querySelectorAll('[data-close]'))b.onclick=()=>document.getElementById(b.dataset.close).close();$('#only-unvisited').onchange=e=>{unvisited=e.target.checked;sync()};
$('#save-viewer').onclick=()=>{try{const v=validateViewer($('#viewer-url').value.trim());if(!confirm('自分が管理するビューアですか？城番号のみを渡します。'))return;localStorage.setItem(VIEW,v);viewer=v;applyPrefs();toast('登録しました')}catch(e){toast(e.message)}};$('#clear-viewer').onclick=()=>{try{localStorage.removeItem(VIEW);viewer='';$('#viewer-url').value='';applyPrefs();toast('解除しました')}catch{toast('解除できませんでした')}};
$('#apple-open').onclick=()=>{if(!viewer){$('#settings').click();toast('Apple地図ビューアの設定が必要です。');return}const u=new URL(viewer);u.hash=new URLSearchParams({region,groups:region==='jp'?[...enabled].sort().join(','):'3',castle:selected?.id??''}).toString();window.open(u.href,'_blank','noopener,noreferrer')};
$('#backup').onclick=()=>{if(recordsBlocked){toast('記録を読み込めないため書き出しできません。端末内控えを確認してください。');return;}exportRecords(records,'castle-map-records.json');};
$('#snapshot-download').onclick=()=>{try{const raw=localStorage.getItem(SNAP);if(!raw)return;exportRecords(sanitize(JSON.parse(raw)),'castle-map-before-v42.json');}catch{toast('控えを読み込めません。')}};
$('#restore').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{if(f.size>3000000)throw Error('ファイルが大きすぎます');const p=JSON.parse(await f.text());if(p.format!=='shiro-archive'||![1,2].includes(p.version))throw Error('バックアップ形式が不正です');const n=sanitize(p.records);if(confirm(`現在の訪問記録を置き換えますか？（${Object.keys(n).length}件）`)&&save(n,true)){sync();toast('復元しました')}}catch(e){toast('復元できません：'+e.message)}};
for(const [t,u] of [['日本100名城・公式一覧','https://jokaku.jp/business/great-castles/'],['続日本100名城・公式一覧','https://jokaku.jp/business/great-castles-sequel/'],['ヨーロッパ100名城・公式案内','https://jokaku.jp/business/europe/'],['参考：200名城マップ','https://castles-in-japan.com/２００名城マップ/'],['GSHHG・日本地図の海岸線データ（LGPL）','https://www.soest.hawaii.edu/wessel/gshhg/'],['NOAA・海岸線データの説明','https://www.ngdc.noaa.gov/mgg/shorelines/shorelines.html'],['basemap-data・データ配布元','https://pypi.org/project/basemap-data/'],['Natural Earth・欧州地図利用条件','https://www.naturalearthdata.com/about/terms-of-use/']]){const a=el('a',t);a.href=u;a.target='_blank';a.rel='noopener noreferrer';$('#sources').append(a)}
for(const [label,url] of [["\u5730\u7403\u5730\u56f3\u65e5\u672c\uff08\u56fd\u571f\u5730\u7406\u9662\uff09", "https://www.gsi.go.jp/kankyochiri/gm_jpn.html"], ["dataofjapan/land", "https://github.com/dataofjapan/land"], ["Natural Earth\uff1a\u5883\u754c\u30dd\u30ea\u30b7\u30fc", "https://www.naturalearthdata.com/about/disputed-boundaries-policy/"], ["\u5916\u52d9\u7701\uff1a\u5317\u65b9\u9818\u571f", "https://www.mofa.go.jp/mofaj/area/hoppo/mondai_qa.html"], ["\u5916\u52d9\u7701\uff1a\u30a6\u30af\u30e9\u30a4\u30ca\u306e\u9818\u571f\u4e00\u4f53\u6027", "https://www.mofa.go.jp/mofaj/erp/c_see/ua/page4_005698.html"]]){const x=el('a',label);x.href=url;x.target='_blank';x.rel='noopener noreferrer';$('#sources').append(x)}
// Optional local features. No external API or location access.
const boolFields={visited:'rec-visited',stamp:'rec-stamp','g御':'rec-gojoin',favorite:'rec-favorite',planned:'rec-plan',facility:'rec-facility'};
function link(label,url){const a=el('a',label);try{const u=new URL(url);if(u.protocol!=='https:'||u.username||u.password)return null;a.href=u.href;}catch{return null}a.target='_blank';a.rel='noopener noreferrer';return a;}
function addLink(parent,label,url){const a=link(label,url);if(a)parent.append(a);}
function appendEntries(parent,entries,isFacility){parent.replaceChildren();if(!entries?.length){parent.append(el('p','個別の資料は未収録です。下の検索・確認先をご利用ください。','detail-note'));return;}for(const x of entries){const b=el('div',undefined,'extra-entry');b.append(el('b',x.name),el('p',x.description),el('small',x.detail));addLink(b,'公式資料・案内を開く ↗',x.url);if(isFacility)addLink(b,'Appleマップで場所を確認 ↗',maps('search',{query:x.name+' '+x.detail}));parent.append(b);}}
function distance(a,b){const rad=Math.PI/180,dlat=(b.lat-a.lat)*rad,dlon=(b.lon-a.lon)*rad;const h=Math.sin(dlat/2)**2+Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*Math.sin(dlon/2)**2;return 6371*2*Math.asin(Math.min(1,Math.sqrt(h)));}
function renderExtras(c){const record=records[c.id]||{};for(const [k,id] of Object.entries(boolFields))$('#'+id).checked=record[k]===true;$('#gojoin-label').hidden=c.group===3;$('#rec-date').value=record.date||'';$('#rec-planDate').value=record.planDate||'';$('#rec-note').value=record.note||'';$('#record-status').textContent='変更したら保存してください。';for(const [id,k] of [['record-panel','record'],['nearby-panel','nearby'],['facility-panel','facilities'],['materials-panel','materials'],['prep-panel','prep']])$('#'+id).hidden=!prefs[k];const ex=window.CASTLE_EXTRAS[c.id]||{};appendEntries($('#facility-items'),ex.facilities,true);appendEntries($('#materials-items'),ex.materials,false);$('#museum-search').href=maps('search',{query:(c.group===3?'history museum near ':'歴史資料館 博物館 ')+c.query});const near=$('#nearby-items');near.replaceChildren();for(const item of C.filter(x=>x.id!==c.id&&(x.group===3)===(c.group===3)).map(x=>({c:x,d:distance(c,x)})).sort((a,b)=>a.d-b.d).slice(0,8)){const b=el('button',undefined,'result');b.append(el('b',item.c.name),el('span','約 '+(item.d<1?'<1':Math.round(item.d))+' km','num'));b.onclick=()=>{$('#detail').close();choose(item.c,true);fillDetails(item.c,groups[item.c.group])};near.append(b);}const res=$('#research-links');res.replaceChildren();if(c.group!==3){addLink(res,'全国遺跡報告総覧（城名で検索）','https://sitereports.nabunken.go.jp/ja');addLink(res,'文化遺産オンライン','https://bunka.nii.ac.jp/');addLink(res,'国立公文書館デジタルアーカイブ','https://www.digital.archives.go.jp/');}else addLink(res,'Europeana（欧州の文化遺産資料）','https://www.europeana.eu/');const prep=$('#prep-links');prep.replaceChildren();addLink(prep,'選定一覧・公式確認先',c.source);if(c.addressSource)addLink(prep,'所在地・公式案内',c.addressSource);if(c.group!==3)addLink(prep,'環境省・クマ出没情報（都道府県別）','https://www.env.go.jp/nature/choju/effort/effort12/kuma-info-citizen.html');}
function refreshFilterOptions(){for(const [id,key] of [['area-filter','area'],['kind-filter','kind']]){const n=$('#'+id),vals=[...new Set(C.filter(inRegion).map(c=>c[key]).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ja'));if(!vals.includes(filters[key]))filters[key]='';n.replaceChildren(new Option('すべて',''),...vals.map(x=>new Option(x,x)));n.value=filters[key];}}
function resetFilters(run=true){unvisited=false;filters={favorite:false,plan:false,noStamp:false,noGojoin:false,area:'',kind:'',access:''};for(const id of ['only-unvisited','only-favorite','only-plan','only-no-stamp','only-no-g御'])$('#'+id).checked=false;refreshFilterOptions();$('#access-filter').value='';if(run)sync();}
function updateFilterSummary(){const labels=[unvisited?'未訪問':'',filters.favorite?'お気に入り':'',filters.plan?'候補':'',filters.noStamp?'スタンプ未取得':'',filters.noGojoin?'御城印未取得':'',filters.area,filters.kind,filters.access?ACCESS_LABELS[+filters.access]:''].filter(Boolean);$('#filter-summary').hidden=!labels.length;$('#filter-summary').textContent=labels.join('・');}
function applyPrefs(){visualApply();$('#map-outdoor').setAttribute('aria-pressed',String(prefs.contrastMap));$('#map-outdoor').textContent=prefs.contrastMap?'屋外表示：オン':'屋外表示';$('#app').classList.toggle('compact-full',prefs.hideFiltersFull);for(const [cls,key] of [['hide-search-full','hideSearchFull'],['strong-borders','strongBorders'],['contrast-map','contrastMap']])$('#app').classList.toggle(cls,prefs[key]);for(const [k,v] of Object.entries(prefs))$('#pref-'+k).checked=v;renderPrefPanels();$('#journal-open').hidden=!prefs.journal;$('#apple-open').hidden=!viewer;applyMapOptions();try{localStorage.setItem(PREF,JSON.stringify(prefs))}catch{}schedule();}
function renderJournal(){updateMedals(true);const cards=$('#progress-cards');cards.replaceChildren();renderStats();renderTrips();for(const g of [1,2,3]){const all=C.filter(c=>c.group===g),n=all.filter(visited).length,st=all.filter(c=>records[c.id]?.stamp).length,go=all.filter(c=>records[c.id]?.['g御']).length;const box=el('div',undefined,'progress-card');box.append(el('b',groups[g]),el('strong',n+' / '+all.length+'城'));const bar=el('progress');bar.max=all.length;bar.value=n;box.append(bar,el('small','訪問 '+Math.round(n/all.length*100)+'% ・スタンプ '+st+(g===3?'':' ・御城印 '+go)));cards.append(box);}const other=Array.from(new Map(EXTRA_CATALOG.map(c=>[String(c.id),c])).values()).filter(c=>!C.some(m=>String(m.id)===String(c.id)));const otherN=other.filter(c=>window.CASTLE_PREMIUM.isVisited(c)).length;const otherBox=el('div',undefined,'progress-card'),otherBar=el('progress');otherBar.max=Math.max(1,other.length);otherBar.value=otherN;otherBox.append(el('b','その他の城'),el('strong',otherN+' / '+other.length+'城'),otherBar,el('small','訪問 '+(other.length?Math.round(otherN/other.length*100):0)+'% ・位置未確認の収録城も含む'));cards.append(otherBox);const sites=window.CASTLE_MUSEUM_LAYER.catalogue(),siteN=sites.filter(window.CASTLE_MUSEUM_LAYER.isVisited).length,siteBox=el('div',undefined,'progress-card'),siteBar=el('progress');siteBar.max=Math.max(1,sites.length);siteBar.value=siteN;siteBox.append(el('b','史跡・資料館'),el('strong',siteN+' / '+sites.length+'件'),siteBar);cards.append(siteBox);const regionKey=$('#progress-region').value,cs=C.filter(c=>(c.group===3)===(regionKey==='eu')),areas=$('#area-progress');areas.replaceChildren();for(const area of [...new Set(cs.map(c=>c.area))].sort((a,b)=>a.localeCompare(b,'ja'))){const list=cs.filter(c=>c.area===area),n=list.filter(visited).length;const b=el('button',undefined,'result');b.append(el('b',area),el('span',n+' / '+list.length,'num'));b.onclick=()=>{$('#journal').close();changeRegion(regionKey);resetFilters(false);filters.area=area;refreshFilterOptions();sync();openExplore(false,'map')};areas.append(b);}const mode=$('#journal-mode').value,items=$('#journal-items');items.replaceChildren();let list=C.filter(c=>mode==='notes'?!!records[c.id]?.note:records[c.id]?.[mode]===true);if(mode==='planned')list.sort((a,b)=>(records[a.id].planDate||'9999').localeCompare(records[b.id].planDate||'9999'));if(mode==='visited')list.sort((a,b)=>(records[b.id].date||'').localeCompare(records[a.id].date||''));for(const c of list){const b=result(c);const d=records[c.id];if(d.planDate&&mode==='planned'||d.date&&mode==='visited')b.append(el('small',mode==='planned'?d.planDate:d.date));b.onclick=()=>{$('#journal').close();choose(c,true);fillDetails(c,groups[c.group])};items.append(b);}if(mode==='visited'||mode==='facility'){if(mode==='visited')for(const c of other.filter(c=>window.CASTLE_PREMIUM.isVisited(c))){const b=el('button',undefined,'result');b.append(el('b',c.name),el('small',c.area+' ・その他の城'),el('span','訪問済 ✓','num'));b.onclick=()=>{$('#journal').close();window.CASTLE_PREMIUM.detail(c);};items.append(b);}for(const m of sites.filter(x=>window.CASTLE_MUSEUM_LAYER.isVisited(x)&&(mode==='visited'||!window.CASTLE_MUSEUM_LAYER.isHistoric(x)))){const b=el('button',undefined,'result');b.append(el('b',m.name),el('small',m.area+' ・'+window.CASTLE_MUSEUM_LAYER.siteLabel(m)),el('span','訪問済 ✓','num'));b.onclick=()=>{$('#journal').close();window.CASTLE_MUSEUM_LAYER.detail(m);};items.append(b);}}if(!items.children.length)items.append(el('p','まだ記録がありません。城・史跡の詳細から登録できます。','empty'));}
function downloadCsv(){const rows=[['区分','番号','城名','地域','訪問済','訪問日','スタンプ','御城印','お気に入り','訪問候補','予定日','資料館見学','メモ']];for(const c of C){const d=records[c.id];if(!d)continue;rows.push([groups[c.group],String(c.num),c.name,c.area,d.visited?'済':'',d.date||'',d.stamp?'済':'',d['g御']?'済':'',d.favorite?'○':'',d.planned?'○':'',d.planDate||'',d.facility?'済':'',d.note||'']);}const csv=rows.map(r=>r.map(v=>'"'+(/^[\s]*[=+@-]/.test(v)?"'"+v:v).replaceAll('"','""')+'"').join(',')).join('\r\n');const b=new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}),u=URL.createObjectURL(b),a=el('a');a.href=u;a.download='castle-records.csv';a.click();setTimeout(()=>URL.revokeObjectURL(u),3000);}
function initExtras(){for(const [k,label] of Object.entries(FEATURES)){const l=el('label',undefined,'check'),input=el('input');input.type='checkbox';input.id='pref-'+k;input.checked=prefs[k];input.onchange=()=>{prefs[k]=input.checked;applyPrefs()};l.append(input,document.createTextNode(' '+label));$('#feature-options').append(l);}applyPrefs();refreshFilterOptions();$('#filter-toggle').onclick=()=>{$('#settings').click();const panel=$('#filter-panel');if(panel){const fold=panel.closest('details');if(fold)fold.open=true;panel.scrollIntoView({block:'start'});}};$('#filters-reset').onclick=()=>resetFilters();for(const [id,k] of [['only-favorite','favorite'],['only-plan','plan'],['only-no-stamp','noStamp'],['only-no-g御','noGojoin']])$('#'+id).onchange=e=>{filters[k]=e.target.checked;sync()};for(const [id,k] of [['area-filter','area'],['kind-filter','kind']])$('#'+id).onchange=e=>{filters[k]=e.target.value;sync()};$('#record-save').onclick=()=>{if(!byId.has(detailId))return;const next=Object.assign(Object.create(null),records),rec={};for(const [k,id] of Object.entries(boolFields))rec[k]=$('#'+id).checked;rec.date=$('#rec-date').value;rec.planDate=$('#rec-planDate').value;rec.note=$('#rec-note').value;try{next[detailId]=rec;const clean=sanitize(next),prior=records[detailId]||{},c=byId.get(detailId);if(save(clean)){window.CASTLE_BGM?.effect(rec.visited&&!prior.visited?'visit':'confirm');$('#record-status').textContent='この端末に保存しました。';paintMainVisit(c);sync();toast('記録を保存しました。');const kind=rec['g御']&&!prior['g御']?'御城印':rec.stamp&&!prior.stamp?'押印済':rec.visited&&!prior.visited?'訪問済':'';if(kind)visualStamp(c.name,kind);}}catch(e){$('#record-status').textContent=e.message;}};initMedals();$('#journal-open').onclick=()=>{renderJournal();const page=$('#journal');if(!page.open){if(page.dataset.primaryScreen)page.show();else page.showModal();}};$('#journal-mode').onchange=renderJournal;$('#progress-region').onchange=renderJournal;$('#journal-backup').onclick=()=>$('#backup').click();$('#journal-export').onclick=downloadCsv;$('#offline-open').onclick=()=>openTravelPrep(false,'save-center-status');$('#offline-check').onclick=checkOffline;$('#persist-storage').onclick=async()=>{try{if(!navigator.storage?.persist){toast('この環境では保持リクエストに非対応です。');return;}const kept=await navigator.storage.persist();toast(kept?'保持が許可されました（永久保証ではありません）':'保持は許可されませんでした。バックアップしてください。');await checkOffline();}catch{toast('保持状態を確認できませんでした。')}};}
const OFFLINE_ASSETS=["./","./index.html","./style.css","./app.js","./data.js","./coast.js","./borders.js","./extras.js","./manifest.webmanifest","./icon-192.png","./icon-512.png","./update.html","./update.js","./update.css","./prefectures.js","./research.js","./research-sync.js","./calendar.js","./daily.css","./daily-data.js","./daily.js","./premium.css","./premium-data.js","./castle-directory-data.js","./premium.js","./online-map.js","./accuracy-data.js","./accuracy.js","./accuracy.css","./museum-data.js","./historic-spots.js","./museums.js","./museums.css","./startup-update.js","./guide-data.js","./visit-guide.js","./related-videos.js","./guide.js","./people.js","./guide.css","./offline-download.js","./wiki-live.js","./wiki-live.css","./source-refresh.js","./castle-game.js","./castle-game.css","./offline-detail.js","./map-route396.js","./castle-walk-route.js","./shared-map.js","./terrain-overview.js","./terrain.js","./map-shoreline-z6.js","./map-shoreline-z8.js","./map-shoreline-z9.js","./map-ferry-overview.js","./map-cartography.js","./local-scorebook.js","./castle-medals.js","./trophy-collection.js","./trophy-collection.css","./castle-bgm.js","./power-regions.js","./power-province-geometry.json","./power-sengoku-model.json","./POWER-DATA-SOURCES.md","./POWER-MODEL-LICENSE.txt","./universal-ui.css","./ai-trip.js","./ai-trip.css","./ai-anonymous.js","./version.json"];
const CACHE_NAME=(()=>{try{return 'shiro-archive:'+new URL('./',location.href).href+':v'+VERSION}catch{return ''}})();
async function cleanupReceipt(version=VERSION){
 try{const base=new URL('./',location.href),name='shiro-archive:'+base.href+':update-policy-v1';if(!await caches.has(name))return '';const cache=await caches.open(name),r=await cache.match(new URL('__castle_cleanup_receipt__',base).href),x=r?await r.json():null;if(x?.version!==version)return '';if(!x.verified)return '旧版の整理は保留（新版の再検証が必要）。';if(x.failed)return '旧版の整理を一部実行できませんでした。';return '不要データ整理済み：旧版 '+x.oldVersions+'世代・余分なファイル '+x.obsoleteFiles+'件を削除。';}catch{return '';}
}
async function checkOffline(){const status=$('#offline-status');if(location.protocol==='file:'){status.textContent='単体HTML保存版です。ホーム画面への追加にはHTTPS版が必要です。';return;}if(!isSecureContext||!('serviceWorker'in navigator)||!('caches'in window)){status.textContent='オフライン保存非対応。HTTPS版を開いてください。';return;}try{const exists=await caches.has(CACHE_NAME);if(!exists){status.textContent='まだ保存されていません。オンラインで開き直してください。';return;}const cache=await caches.open(CACHE_NAME),checks=await Promise.all(OFFLINE_ASSETS.map(x=>cache.match(new URL(x,location.href).href)));const n=checks.filter(Boolean).length,controlled=!!navigator.serviceWorker.controller;const cleanup=await cleanupReceipt();$('#offline-cleanup-status').textContent=cleanup||'正常なアップデート後に旧版を自動整理します。';let kept=false;try{kept=await navigator.storage?.persisted?.()||false}catch{}status.textContent=n===checks.length&&controlled?'オフライン保存済み（全'+n+'ファイル）。機内モードで再起動して確認してください。'+(kept?' 保持リクエスト許可済み。':''):'保存準備中・'+n+' / '+checks.length+'ファイル。ホーム画面からオンラインで開き直してください。';}catch{status.textContent='保存状態を確認できません。';}}
async function initOffline(){if(!isSecureContext||!('serviceWorker'in navigator)||location.protocol==='file:'){checkOffline();return;}try{navigator.serviceWorker.addEventListener('controllerchange',checkOffline);const reg=await navigator.serviceWorker.getRegistration();if(!reg?.active)await navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'});await navigator.serviceWorker.ready;await checkOffline();watchUpdates()}catch{toast('オフライン保存を開始できませんでした。');checkOffline();}}
// v5.0 local-only features. Existing v2 visit records remain authoritative.
const EXT_KEY='shiro.archive.extended.v5', MAP_KEY='shiro.archive.map.v5', CAM_KEY='shiro.archive.camera.v5', V5_SNAP='shiro.archive.preupdate.v5', V5_FLAG=V5_SNAP+'.done';
const DEFAULT_MAP={pinSize:100,sensitivity:100,theme:'system',c1:'#0055D9',c2:'#D71936',c3:'#5423B9',visited:'#536171',paletteVersion:2,sea:'#dceaf0',land:'#f3f3eb',border:'#96a59b',custom:false,prefFillColor:'#5a9975',prefFillOpacity:25};
const fieldTypes={entrance:'登城口',stamp:'スタンプ',gojoin:'御城印',museum:'資料館',other:'その他'}, photoKinds={gojoin:'御城印',stamp:'スタンプ',visit:'訪問写真'};
const COSTS=['交通費','入城・資料館','御城印・記念品','宿泊','食事','その他'];
const GEAR=['スタンプ帳','御城印帳','飲料水','モバイルバッテリー','雨具','歩きやすい靴','熊鈴（必要な場所）'];
const officialFields={
 15:[['stamp','鑁阿寺 本堂寺務所','足利市観光協会の案内','https://www.ashikaga-kankou.jp/en/faq/detail/id%3D17']],
 17:[['stamp','金山城 南曲輪休憩所','山麓のガイダンス施設では押印できません。','https://www.city.ota.gunma.jp/page/4140.html'],['gojoin','史跡金山城跡ガイダンス施設','市の頒布案内。種類・在庫は要確認。','https://www.city.ota.gunma.jp/page/4141.html'],['museum','史跡金山城跡ガイダンス施設','太田市金山町40番30号','https://www.city.ota.gunma.jp/page/4167.html']],
 41:[['stamp','駿府城公園 東御門・巽櫓 券売窓口','静岡市の案内','https://call.city.shizuoka.jp/47801'],['stamp','駿府城公園 坤櫓 券売窓口','静岡市の案内','https://call.city.shizuoka.jp/47801'],['gojoin','駿府城公園 東御門・巽櫓','施設内売店。販売状況は要確認。','https://call.city.shizuoka.jp/47801']],
 51:[['stamp','安土山受付','入山料が必要。','https://www.city.omihachiman.lg.jp/soshiki/kanko_seisaku/osirase/29066.html'],['stamp','安土城天主信長の館','開館時は入館せずに押印可能。','https://www.city.omihachiman.lg.jp/soshiki/kanko_seisaku/osirase/29066.html'],['stamp','安土城郭資料館','入館料が必要。','https://www.city.omihachiman.lg.jp/soshiki/kanko_seisaku/osirase/29066.html'],['stamp','城なび館','入館料が必要。','https://www.city.omihachiman.lg.jp/soshiki/kanko_seisaku/osirase/29066.html']]
};
const omi='https://www.city.omihachiman.lg.jp/soshiki/kanko_seisaku/osirase/29066.html';
officialFields[51].push(['entrance','安土山受付','有料の入山受付。最新の開場は公式案内で確認。',omi]);
officialFields[52]=[['stamp','観音正寺','拝観料が必要。',omi],['stamp','桑實寺','拝観料が必要。',omi],['stamp','安土城郭資料館','入館料が必要。',omi],['stamp','石寺楽座会館','開館日が限られるため事前連絡を推奨。',omi]];
officialFields[157]=[['stamp','村雲御所瑞龍寺','ロープウェイ運休時の代替設置については公式案内を確認。',omi]];
officialFields[42]=[['stamp','掛川城御殿','入館料・開館状況は要確認。','https://www.city.kakegawa.shizuoka.jp/kanko/spot-list/spot-news/12278.html'],['gojoin','掛川城御殿','販売状況は要確認。','https://www.city.kakegawa.shizuoka.jp/kanko/spot-list/spot-news/11935.html']];
const verifiedHistory={
17:{era:'戦国時代',owners:'岩松氏・横瀬氏（由良氏）・北条氏',designation:'国指定史跡',remains:'石垣、堀切、土塁など。現在見られる一部は整備・再現。',years:[['1469','岩松家純による築城'],['戦国期','横瀬・由良氏を経て北条氏の支配下へ'],['1590','小田原攻めに伴い廃城'],['1934','国史跡指定']],source:'https://www.city.ota.gunma.jp/page/4378.html'},
41:{era:'戦国・江戸時代',owners:'徳川家康、中村一氏、徳川忠長など',designation:'',remains:'堀・石垣・発掘された天守台遺構。天守は現存しない。',years:[['1585','家康が築城を開始'],['1590','中村一氏が城主となる'],['1607','大御所家康による大規模な修築'],['1635','火災で天守などが焼失、以後天守は再建されず']],source:'https://www.city.shizuoka.lg.jp/s6725/s005255.html',additional:'https://www.city.shizuoka.lg.jp/s6725/s005253.html'},
42:{era:'戦国・江戸時代',owners:'山内一豊（大規模な修築を実施）',designation:'',remains:'現天守は1994年の木造復元。',years:[['戦国期','山内一豊が城郭を修築'],['1854','安政の大地震で天守倒壊'],['1994','木造天守を復元']],source:'https://www.city.kakegawa.shizuoka.jp/kanko/kakegawajovr/'}
};
window.CASTLE_VISIT_LEGACY={fields:officialFields,history:verifiedHistory};
const blankExt=()=>({visits:{},trips:[],places:{},photos:{},prefectures:[],museumVisits:{}});
const obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
function requireV(ok){if(!ok)throw Error('データ形式または容量が不正です');}
const str=(s,max)=>{requireV(typeof s==='string'&&s.length<=max);return s;};
function validDate(s){if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s)||s<'0001-01-01'||s>'9999-12-31')return false;const d=new Date(s+'T00:00:00Z');return Number.isFinite(+d)&&d.toISOString().slice(0,10)===s;}
const localDay=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;};
const safeKey=k=>/^[1-9]\d{0,2}$/.test(k)&&byId.has(+k);
function normalizeExt(x){requireV(obj(x)&&obj(x.visits)&&Array.isArray(x.trips)&&obj(x.places)&&obj(x.photos));const out=blankExt();if(x.prefectures!==undefined){requireV(Array.isArray(x.prefectures)&&x.prefectures.length<=47&&x.prefectures.every(n=>PREF_NAMES.includes(n)));out.prefectures=PREF_NAMES.filter(n=>x.prefectures.includes(n));}if(x.museumVisits!==undefined){requireV(obj(x.museumVisits)&&Object.keys(x.museumVisits).length<=1000);for(const [k,v]of Object.entries(x.museumVisits)){const sep=k.indexOf(':');requireV(sep>0&&safeKey(k.slice(0,sep))&&k.length<=220&&validDate(v));out.museumVisits[k]=v;}}let photos=0,totalVisits=0,totalPlaces=0,ids=new Set();requireV(x.trips.length<=100);for(const [k,a] of Object.entries(x.visits)){requireV(safeKey(k)&&Array.isArray(a)&&a.length<=200&&a.every(validDate));out.visits[k]=[...new Set(a)].sort();totalVisits+=out.visits[k].length;}requireV(totalVisits<=5000);for(const t of x.trips){requireV(obj(t)&&typeof t.id==='string'&&/^[a-zA-Z0-9-]{1,60}$/.test(t.id)&&!ids.has(t.id));ids.add(t.id);requireV(Array.isArray(t.stops)&&t.stops.length<=300&&t.stops.every(k=>Number.isInteger(k)&&byId.has(k)));requireV(t.date===''||validDate(t.date));requireV(Array.isArray(t.costs)&&t.costs.length===6&&t.costs.every(n=>Number.isInteger(n)&&n>=0&&n<=100000000));requireV(Array.isArray(t.gear)&&t.gear.length<=30&&t.gear.every(g=>obj(g)&&typeof g.name==='string'&&g.name.length<=50&&typeof g.done==='boolean'));out.trips.push({id:t.id,name:str(t.name,80),date:t.date,stops:[...new Set(t.stops)],costs:t.costs.slice(),gear:t.gear.map(g=>({name:g.name,done:g.done})),note:str(t.note,2000)});}for(const[k,a]of Object.entries(x.places)){requireV(safeKey(k)&&Array.isArray(a)&&a.length<=20);out.places[k]=a.map(p=>{requireV(obj(p)&&Object.hasOwn(fieldTypes,p.type));return{type:p.type,name:str(p.name,160)};});totalPlaces+=a.length;}requireV(totalPlaces<=1000);for(const[k,a]of Object.entries(x.photos)){requireV(safeKey(k)&&Array.isArray(a)&&a.length<=3);out.photos[k]=a.map(p=>{requireV(obj(p)&&Object.hasOwn(photoKinds,p.kind)&&typeof p.data==='string'&&p.data.length<=65000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(p.data));photos+=p.data.length;return{kind:p.kind,data:p.data};});}requireV(photos<=650000&&JSON.stringify(out).length<=1000000);return out;}
function normalizeMap(x){let o={...DEFAULT_MAP};if(!obj(x))return o;for(const k of ['pinSize','sensitivity'])if(Number.isFinite(x[k]))o[k]=Math.round(Math.min(k==='pinSize'?180:150,Math.max(60,x[k]))/10)*10;if(['system','light','dark'].includes(x.theme))o.theme=x.theme;for(const k of ['c1','c2','c3','visited','sea','land','border','prefFillColor'])if(typeof x[k]==='string'&&/^#[a-fA-F0-9]{6}$/.test(x[k]))o[k]=x[k];o.custom=x.custom===true;const legacy={"c1":"#2563c9","c2":"#c83c40","c3":"#7851a9","visited":"#718291","sea":"#e1edf3","land":"#f4f5eb","border":"#84948c","prefFillColor":"#438b60"};if(!o.custom&&Object.keys(legacy).every(k=>o[k]===legacy[k]))for(const k of Object.keys(legacy))o[k]=DEFAULT_MAP[k];if(x.paletteVersion!==2){const former={c1:['#2b6098','#2563c9'],c2:['#b34e43','#c83c40'],c3:['#78549a','#7851a9'],visited:['#376c55','#718291']};for(const k of Object.keys(former))if(former[k].includes(o[k].toLowerCase()))o[k]=DEFAULT_MAP[k];}o.paletteVersion=2;if(Number.isFinite(x.prefFillOpacity))o.prefFillOpacity=Math.max(10,Math.min(90,Math.round(x.prefFillOpacity/5)*5));return o;}
let extended=blankExt(),extraBlocked=false,mapOpts={...DEFAULT_MAP},undoPoint=null,clusterHit=[],camera={},viewTimer=0,tripId='',calendarDay='',pendingUpdate=null,applyingUpdate=false;
try{const raw=localStorage.getItem(EXT_KEY);if(raw!==null)extended=normalizeExt(JSON.parse(raw));}catch{extraBlocked=true;}
try{mapOpts=normalizeMap(JSON.parse(localStorage.getItem(MAP_KEY)||'null'));}catch{}
try{const v=JSON.parse(localStorage.getItem(CAM_KEY)||'{}');if(obj(v))camera=v;}catch{}
const clone=x=>JSON.parse(JSON.stringify(x));
function localPut(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true;}catch{toast('保存容量が不足しています。バックアップして不要な写真を整理してください。');return false;}}
function extraFresh(){try{const raw=localStorage.getItem(EXT_KEY),fresh=raw===null?blankExt():normalizeExt(JSON.parse(raw));if(JSON.stringify(fresh)===JSON.stringify(extended))return true;}catch{}toast('別の画面で追加記録が変わりました。アプリを開き直してください。');return false;}
function mutateExt(fn){if(extraBlocked||recordsBlocked){toast('追加記録を保護中です。完全復元で修復してください。');return false;}try{const n=clone(extended);fn(n);const clean=normalizeExt(n);if(JSON.stringify(clean)===JSON.stringify(extended))return true;if(!extraFresh())return false;if(!localPut(EXT_KEY,clean))return false;undoPoint={records,extra:extended};extended=clean;return true;}catch(e){toast(e.message);return false;}}
function applyMapOptions(){const dark=mapOpts.theme==='dark'||(mapOpts.theme==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark-theme',dark);document.documentElement.classList.toggle('custom-map',mapOpts.custom);for(const [k,v] of Object.entries({g1:mapOpts.c1,g2:mapOpts.c2,g3:mapOpts.c3,visited:mapOpts.visited,'custom-sea':mapOpts.sea,'custom-land':mapOpts.land,'custom-border':mapOpts.border}))document.documentElement.style.setProperty('--'+k,v);const meta=$('meta[name=theme-color]');if(meta)meta.content=getComputedStyle(document.documentElement).getPropertyValue('--paper').trim()||(dark?'#192822':'#f6f7f3');}
function mapSettingsUI(){for(const [id,k] of [['pin-size','pinSize'],['sensitivity','sensitivity'],['theme-mode','theme'],['color-1','c1'],['color-2','c2'],['color-3','c3'],['color-visited','visited'],['color-sea','sea'],['color-land','land'],['color-border','border']])$('#'+id).value=mapOpts[k];$('#size-value').textContent=mapOpts.pinSize+'%';$('#sensitivity-value').textContent=mapOpts.sensitivity+'%';$('#custom-map-colors').checked=mapOpts.custom;$('#pref-fill-color').value=mapOpts.prefFillColor;$('#pref-fill-opacity').value=mapOpts.prefFillOpacity;$('#pref-fill-opacity-value').textContent=mapOpts.prefFillOpacity+'%';}
function updateMapOpts(change){mapOpts=normalizeMap({...mapOpts,...change});localPut(MAP_KEY,mapOpts);mapSettingsUI();applyMapOptions();schedule();}
function goodView(v){return obj(v)&&Array.isArray(v.center)&&v.center.length===2&&v.center.every(Number.isFinite)&&Math.abs(v.center[0])<=360&&Math.abs(v.center[1])<=180&&Number.isFinite(v.zoom)&&v.zoom>=.00001&&v.zoom<=20000000;}
function rememberView(){if(geoCameraPrivate||!prefs.rememberMap||!Number.isFinite(scale/base)||W<2||H<2)return;const v={center:center.slice(),zoom:scale/base};if(!goodView(v))return;camera[region]=v;camera.region=region;try{localStorage.setItem(CAM_KEY,JSON.stringify(camera));}catch{}}
function queueViewSave(){if(geoCameraPrivate||!prefs.rememberMap)return;clearTimeout(viewTimer);viewTimer=setTimeout(rememberView,350);}
function restoreView(){if(prefs.rememberMap&&goodView(camera[region])){center=camera[region].center.slice();scale=clampScale(base*camera[region].zoom);schedule();}}
function restoreInitialView(){if(!prefs.rememberMap)return;if(['jp','eu'].includes(camera.region)&&camera.region!==region){const v=clone(camera);changeRegion(v.region);camera=v;restoreView();}else restoreView();}
function clusterPins(cs){const zoom=scale/base;if(zoom>=5||(!prefs.cluster&&zoom>=2.2))return cs;const cell=zoom<2.2?30:22,bins=new Map(),singles=[];for(const c of cs){if(c.id===selected?.id){singles.push(c);continue;}const [x,y]=xy(c.lon,c.lat);if(outsideMap(x,y))continue;const key=c.group+':'+Math.floor(x/cell)+','+Math.floor(y/cell);if(!bins.has(key))bins.set(key,[]);bins.get(key).push({c,x,y});}for(const a of bins.values()){if(a.length===1){singles.push(a[0].c);continue;}clusterHit.push({x:a.reduce((n,o)=>n+o.x,0)/a.length,y:a.reduce((n,o)=>n+o.y,0)/a.length,r:Math.min(a[0].c.group===1?14:13,(a[0].c.group===1?9:a[0].c.group===2?8:7.5)+Math.log2(a.length))*mapOpts.pinSize/100,items:a.map(o=>o.c),group:a[0].c.group});}return singles;}
function expandCluster(g){showMapChoices(g.items.map(c=>({kind:'castle',c,d:Math.hypot(xy(c.lon,c.lat)[0]-g.x,xy(c.lon,c.lat)[1]-g.y)})).sort((a,b)=>a.d-b.d),[g.x,g.y]);}
function drawClusters(){for(const g of clusterHit){const a=make('g',{class:'cluster-pin',transform:`translate(${g.x} ${g.y})`,role:'button',tabindex:g.x>=0&&g.x<=W&&g.y>=0&&g.y<=H?0:-1,'aria-label':groups[g.group]+' '+g.items.length+'城の候補を表示','data-map-priority':castlePriority(g.items[0]),'data-map-selected':'false'});a.append(make('circle',{r:g.r+5,fill:'transparent'}),make('circle',{r:g.r,fill:mapOpts['c'+g.group],stroke:'white','stroke-width':2.4}),make('circle',{r:Math.max(1,g.r-3),fill:'none',stroke:'white','stroke-width':1.2}));a.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();expandCluster(g);}});a.addEventListener('click',e=>{if(e.detail===0)expandCluster(g);});pins.append(a);}}
function action(text,fn,cls){const b=el('button',text,cls);b.type='button';b.onclick=fn;return b;}
function visitDates(id){return [...new Set([...(extended.visits[id]||[]),...(validDate(records[id]?.date)&&records[id]?.visited?[records[id].date]:[])])].sort();}
function renderV5Detail(c){for(const [id,key]of [['visit-history-panel','visitHistory'],['field-panel','fieldInfo'],['photo-panel','photos'],['history-more-panel','historyMore']])$('#'+id).hidden=!prefs[key];$('#visit-history-date').value=localDay();const hist=$('#visit-history-items');hist.replaceChildren();for(const d of visitDates(c.id).reverse()){const row=el('div',undefined,'mini-row');row.append(el('span',d));if(extended.visits[c.id]?.includes(d))row.append(action('削除',()=>{if(!confirm(d+' の履歴を削除しますか？'))return;if(mutateExt(n=>n.visits[c.id]=n.visits[c.id].filter(x=>x!==d)))renderV5Detail(c);}));else row.append(el('small','元の訪問日'));hist.append(row);}if(!hist.childNodes.length)hist.append(el('p','日付の記録がありません。','detail-note'));
 const official=$('#field-items');official.replaceChildren();for(const [type,name,note,url]of officialFields[c.id]||[]){const a=el('div',undefined,'extra-entry');a.append(el('small',fieldTypes[type]+'・公式案内（2026-12-03確認）'),el('b',name),el('p',note));addLink(a,'公式案内 ↗',url);addLink(a,'現在地から公共交通で行く ↗',maps('directions',{destination:name+' '+c.area,mode:'transit'}));addLink(a,'徒歩で行く ↗',maps('directions',{destination:name+' '+c.area,mode:'walking'}));official.append(a);}if(!official.childNodes.length)official.append(el('p','この城の設置場所・登城口は個別確認が未完了です。','detail-note'));if(c.group!==3)addLink(official,'日本城郭協会公式トップ（スタンプラリーの最新情報） ↗','https://jokaku.jp/');
 const personal=$('#field-personal');personal.replaceChildren();for(const [i,p]of (extended.places[c.id]||[]).entries()){const box=el('div',undefined,'extra-entry');box.append(el('small','自分の登録・'+fieldTypes[p.type]),el('b',p.name));addLink(box,'Appleマップで検索 ↗',maps('search',{query:p.name+' '+c.area}));addLink(box,'公共交通で行く ↗',maps('directions',{destination:p.name+' '+c.area,mode:'transit'}));addLink(box,'徒歩で行く ↗',maps('directions',{destination:p.name+' '+c.area,mode:'walking'}));box.append(action('削除',()=>{if(confirm('自分の登録場所を削除しますか？')&&mutateExt(n=>n.places[c.id].splice(i,1)))renderV5Detail(c);}));personal.append(box);}$('#field-name').value='';
 const photo=$('#photo-items');photo.replaceChildren();for(const [i,p]of(extended.photos[c.id]||[]).entries()){const box=el('div',undefined,'photo-card'),im=el('img');im.src=p.data;im.alt=photoKinds[p.kind];box.append(im,el('small',photoKinds[p.kind]),action('削除',()=>{if(confirm('縮小写真を削除しますか？')&&mutateExt(n=>n.photos[c.id].splice(i,1)))renderV5Detail(c);}));photo.append(box);}$('#photo-status').textContent='1城3枚まで／全体約650KBまで。縮小画像のみ。';
 const vh=verifiedHistory[c.id];$('#history-more-text').textContent=vh?'自治体の公式案内を基にした年表・遺構（2026-12-03確認）。':'年表・遺構・文化財指定の個別確認は未完了です。上の歴史概要と公式資料を参照してください。';const links=$('#history-more-links');links.replaceChildren();if(vh){const b=el('div',undefined,'extra-entry');b.append(el('b',vh.era),el('p','主な関係者：'+vh.owners));if(vh.designation)b.append(el('p','指定：'+vh.designation));b.append(el('p',vh.remains));for(const [year,event] of vh.years){const row=el('div',undefined,'mini-row');row.append(el('small',year),el('span',event));b.append(row);}addLink(b,'公式歴史資料 ↗',vh.source);if(vh.additional)addLink(b,'発掘調査の公式資料 ↗',vh.additional);links.append(b);}addLink(links,'選定一覧・文化財や天守の区分を確認 ↗',c.source);if(c.group!==3){addLink(links,'文化遺産オンライン・詳細検索 ↗','https://online.bunka.go.jp/heritages/detail_search');addLink(links,'全国遺跡報告総覧・発掘資料 ↗','https://sitereports.nabunken.go.jp/ja');}else addLink(links,'Europeana・歴史資料 ↗','https://www.europeana.eu/');
}
function allDated(){const a=[];for(const c of C)for(const date of visitDates(c.id))a.push({c,date});return a.sort((a,b)=>b.date.localeCompare(a.date)||a.c.id-b.c.id);}
function showDetailFromJournal(c,day){$('#journal').close();choose(c,true);fillDetails(c,groups[c.group]);if(day){showVisitDate(c,day);window.CASTLE_GUIDE.selectTab('traffic');}}
function renderStats(){const panel=$('#stats-panel');panel.hidden=!prefs.extraStats;$('[data-jump=stats-panel]').hidden=!prefs.extraStats;if(!prefs.extraStats)return;const dated=allDated(),now=localDay(),y=now.slice(0,4),month=$('#calendar-month');if(!month.value)month.value=now.slice(0,7);const visits=C.filter(visited),area=visitedPrefectures();const stats=$('#v5-stats');stats.replaceChildren();for(const [label,value]of [['訪問済み',visits.length+' / 300城'],['訪問都道府県',area.size+' / 47'],['今年の日付付き訪問',dated.filter(x=>x.date.startsWith(y)).length+'回'],['再訪問（日付記録）',C.reduce((n,c)=>n+Math.max(0,visitDates(c.id).length-1),0)+'回'],['御城印取得済みの城',C.filter(c=>records[c.id]?.['g御']).length+'城'],['スタンプ取得済みの城',C.filter(c=>records[c.id]?.stamp).length+'城']]){const box=el('div',undefined,'stat-cell');box.append(el('small',label),el('strong',value));stats.append(box);}const ym=month.value;if(!/^\d{4}-\d{2}$/.test(ym))return;const [yy,mm]=ym.split('-').map(Number);if(yy<1||yy>9999||mm<1||mm>12)return;const first=new Date(0);first.setFullYear(yy,mm-1,1);first.setHours(12,0,0,0);const end=new Date(first);end.setMonth(end.getMonth()+1,0);const grid=$('#calendar-grid');grid.replaceChildren();for(const wd of ['日','月','火','水','木','金','土'])grid.append(el('small',wd));for(let i=0;i<first.getDay();i++)grid.append(el('span'));const monthly=dated.filter(x=>x.date.startsWith(ym)),planned=C.filter(c=>validDate(records[c.id]?.planDate)&&records[c.id].planDate.startsWith(ym)).map(c=>({c,date:records[c.id].planDate})).sort((a,b)=>a.date.localeCompare(b.date));for(let day=1;day<=end.getDate();day++){const date=ym+'-'+String(day).padStart(2,'0'),n=monthly.filter(x=>x.date===date).length,b=action(String(day),()=>{calendarDay=calendarDay===date?'':date;renderStats();},n?'calendar-hit':'');const p=planned.filter(x=>x.date===date).length,h=window.CASTLE_CALENDAR.holiday(date,true);if(p)b.classList.add('calendar-plan');if(h)b.classList.add('calendar-holiday');b.setAttribute('aria-label',date+' 訪問 '+n+'件・予定 '+p+'件'+(h?'・'+h:''));b.title=h||'';b.setAttribute('aria-pressed',String(calendarDay===date));grid.append(b);}const items=$('#calendar-items');items.replaceChildren();for(const x of monthly.filter(x=>!calendarDay||!calendarDay.startsWith(ym)||x.date===calendarDay)){items.append(action(x.date+' '+x.c.name,()=>showDetailFromJournal(x.c),'result'));}for(const x of planned.filter(x=>!calendarDay||!calendarDay.startsWith(ym)||x.date===calendarDay))items.append(action(x.date+' 予定：'+x.c.name+'（営業・休館を照合）',()=>showDetailFromJournal(x.c,x.date),'result'));if(!items.childNodes.length)items.append(el('p','日付付き訪問記録・予定がありません。','detail-note'));const ys=$('#year-stats');ys.replaceChildren();const counts={};for(const x of dated)counts[x.date.slice(0,4)]=(counts[x.date.slice(0,4)]||0)+1;for(const k of Object.keys(counts).sort().reverse()){const b=el('div',undefined,'mini-row');b.append(el('span',k+'年'),el('b',counts[k]+'回'));ys.append(b);}}
function currentTrip(){return extended.trips.find(t=>t.id===tripId);}
function tripForm(t){return {...t,stops:t.stops.slice(),costs:COSTS.map((_,i)=>Math.min(100000000,Math.max(0,Math.round(Number($('#cost-'+i).value)||0)))),note:$('#trip-note').value.slice(0,2000),gear:t.gear.map((g,i)=>({...g,done:$('#gear-'+i).checked}))};}
function autosaveTrip(){const t=currentTrip();if(!t)return;const n=tripForm(t);if(JSON.stringify(n)!==JSON.stringify(t))mutateExt(x=>{x.trips[x.trips.findIndex(v=>v.id===t.id)]=n;});}
function updateTrip(fn){const t=currentTrip();if(!t)return false;const n=tripForm(t);fn(n);if(mutateExt(x=>{const i=x.trips.findIndex(t=>t.id===n.id);if(i<0)throw Error('旅行が見つかりません');x.trips[i]=n;})){renderTrips();return true;}return false;}
function renderTrips(){const panel=$('#trip-panel');panel.hidden=!prefs.tripPlans;$('[data-jump=trip-panel]').hidden=!prefs.tripPlans;if(!prefs.tripPlans)return;const select=$('#trip-select');if(!currentTrip())tripId=extended.trips[0]?.id||'';select.replaceChildren(new Option('旅行を選択',''),...extended.trips.map(t=>new Option(t.name+(t.date?' / '+t.date:''),t.id)));select.value=tripId;const t=currentTrip();$('#trip-body').hidden=!t;if(!t)return;const stops=$('#trip-stops');stops.replaceChildren();let d=0;for(const [i,id]of t.stops.entries()){const c=byId.get(id),prev=byId.get(t.stops[i-1]);if(prev)d+=distance(prev,c);const box=el('div',undefined,'extra-entry'),row=el('div',undefined,'mini-row');row.append(el('b',(i+1)+'. '+c.name),action('↑',()=>updateTrip(n=>{if(i>0)[n.stops[i-1],n.stops[i]]=[n.stops[i],n.stops[i-1]];})),action('↓',()=>updateTrip(n=>{if(i<n.stops.length-1)[n.stops[i+1],n.stops[i]]=[n.stops[i],n.stops[i+1]];})),action('外す',()=>updateTrip(n=>n.stops.splice(i,1))));box.append(row);addLink(box,i===0?'現在地から公共交通 ↗':'前の城から公共交通 ↗',maps('directions',{...(prev?{source:prev.query}:{}),destination:c.query,mode:'transit'}));addLink(box,i===0?'現在地から徒歩 ↗':'前の城から徒歩 ↗',maps('directions',{...(prev?{source:prev.query}:{}),destination:c.query,mode:'walking'}));box.append(action('詳細・営業照合',()=>showDetailFromJournal(c,t.date||undefined)));if(t.date)box.append(el('small','旅行開始日で照合します。複数日の旅行では各城で日付を変更してください。','detail-note'));stops.append(box);}$('#trip-distance').textContent='城間の概算直線距離合計：'+Math.round(d).toLocaleString()+' km（交通距離・時間ではありません）';const costs=$('#trip-costs');costs.replaceChildren();for(const [i,k]of COSTS.entries()){const lab=el('label',k),inp=el('input');inp.id='cost-'+i;inp.type='number';inp.inputMode='numeric';inp.min=0;inp.max=100000000;inp.step=1;inp.value=t.costs[i];inp.oninput=()=>{$('#trip-total').textContent='合計：'+COSTS.reduce((n,_,j)=>n+Math.min(100000000,Math.max(0,Math.round(Number($('#cost-'+j).value)||0))),0).toLocaleString()+'円（変更時に保存・保存ボタンでも確定）';};inp.onchange=autosaveTrip;lab.append(inp);costs.append(lab);}$('#trip-total').textContent='合計：'+t.costs.reduce((a,b)=>a+b,0).toLocaleString()+'円';const gear=$('#trip-gear');gear.replaceChildren();for(const [i,g]of t.gear.entries()){const lab=el('label',undefined,'check'),ck=el('input');ck.id='gear-'+i;ck.type='checkbox';ck.checked=g.done;ck.onchange=autosaveTrip;lab.append(ck,document.createTextNode(g.name));gear.append(lab);}$('#trip-note').value=t.note;$('#trip-note').onchange=autosaveTrip;}
function downloadJSON(payload,name){const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}),u=URL.createObjectURL(blob),a=el('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),3000);}
function backupPayload(){return {format:'shiro-archive-complete',version:1,records,extended,prefs,map:mapOpts,daily:window.CASTLE_DAILY.backup(),premium:window.CASTLE_PREMIUM.backup()};}
function fullRestore(p){requireV(obj(p)&&p.format==='shiro-archive-complete'&&p.version===1);const n=sanitize(p.records),x=normalizeExt(p.extended),o=normalizeMap(p.map),pr={...DEFAULT_PREFS};requireV(obj(p.prefs));for(const k of Object.keys(pr))if(typeof p.prefs[k]==='boolean')pr[k]=p.prefs[k];if(!confirm('現在の記録・旅行計画・設定を完全バックアップで置き換えますか？'))return false;const keys=[KEY,EXT_KEY,PREF,MAP_KEY],values=[n,x,pr,o];if(p.daily!==undefined){keys.push(window.CASTLE_DAILY.KEY);values.push(window.CASTLE_DAILY.normalize(p.daily));}if(p.premium!==undefined){keys.push(window.CASTLE_PREMIUM.KEY);values.push(window.CASTLE_PREMIUM.normalize(p.premium));}const old=keys.map(k=>localStorage.getItem(k));try{for(let i=0;i<keys.length;i++)localStorage.setItem(keys[i],JSON.stringify(values[i]));}catch(e){for(let i=0;i<keys.length;i++){try{if(old[i]===null)localStorage.removeItem(keys[i]);else localStorage.setItem(keys[i],old[i]);}catch{}}throw Error('復元に失敗しました。空き容量を確認し、バックアップは残してください。');}undoPoint=recordsBlocked||extraBlocked?null:{records,extra:extended};records=n;extended=x;prefs=pr;mapOpts=o;recordsBlocked=false;extraBlocked=false;window.CASTLE_PREMIUM.reload();mapSettingsUI();applyPrefs();refreshSnapshot();sync();return true;}
function refreshV5Settings(){mapSettingsUI();renderPrefPanels();renderResearchProgress();$('#undo-record').disabled=!undoPoint||recordsBlocked||extraBlocked;try{$('#v5-snapshot').disabled=!localStorage.getItem(V5_SNAP);}catch{$('#v5-snapshot').disabled=true;}$('#storage-status').textContent=extraBlocked?'追加記録の読み込みに失敗。書き込みを保護しています。':'訪問記録 '+Object.keys(records).length+'城／旅行 '+extended.trips.length+'件／写真 '+Object.values(extended.photos).flat().length+'枚。';refreshUpdateUI();}
function snapshotV5(){try{if(localStorage.getItem(V5_FLAG)==='1'||recordsBlocked||extraBlocked)return;if(Object.keys(records).length||extended.trips.length||Object.keys(extended.visits).length||Object.keys(extended.photos).length||Object.keys(extended.places).length||extended.prefectures.length){localStorage.setItem(V5_SNAP,JSON.stringify(backupPayload()));}localStorage.setItem(V5_FLAG,'1');}catch{setTimeout(()=>toast('更新前の控えを作成できませんでした。完全バックアップを保存してください。'),400);}}
function refreshUpdateUI(){
 const apply=$('#update-apply'); if(!apply)return;
 // Keep an already verified update accessible, even when bulk saving is in progress.
 if(apply.hidden===false)return;apply.hidden=true;
}
function askWorkerVersion(){return new Promise(resolve=>{const w=navigator.serviceWorker?.controller;if(!w)return resolve(null);const ch=new MessageChannel();let done=false;const finish=v=>{if(done)return;done=true;clearTimeout(timer);ch.port1.close();resolve(v)};const timer=setTimeout(()=>finish(null),1200);ch.port1.onmessage=e=>finish(e.data?.version||null);try{w.postMessage({type:'CASTLE_VERSION'},[ch.port2])}catch{finish(null)}})}
async function showRunningVersion(){const v=await askWorkerVersion();if(v&&v!==VERSION){$('#update-status').textContent='新版 v'+v+' は保存済みです。編集を保存し、アプリを開き直すか更新確認を押してください。';$('#update-apply').hidden=false;$('#update-apply').textContent='保存済みの新版を開く';}}
function observeRegistration(reg){pendingUpdate=reg;reg.addEventListener('updatefound',()=>{const worker=reg.installing;if(!worker)return;$('#update-status').textContent='新版を検証・保存しています。';worker.addEventListener('statechange',()=>{if(worker.state==='redundant')$('#update-status').textContent='更新の取得に失敗しました。現在の版を維持します。';if(worker.state==='activated')showRunningVersion();});});}
async function watchUpdates(){try{const reg=await navigator.serviceWorker.getRegistration();if(reg&&!pendingUpdate)observeRegistration(reg);await showRunningVersion();}catch{}}
async function checkUpdate(e){if(e&&(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey))return;e?.preventDefault();const status=$('#update-status');if(!('serviceWorker'in navigator)||!isSecureContext||location.protocol==='file:'){status.textContent='公開HTTPS版から確認してください。';toast('公開HTTPS版から更新してください。');return;}if(!navigator.onLine){status.textContent='オフラインです。通信できる場所で確認してください。';toast('通信できる場所で更新してください。');return;}window.dispatchEvent(new CustomEvent('castle-prepare-app-update'));location.assign('./recover.html?start=1');}
function initV5(){$('#research-scope').onchange=renderResearchProgress;$('#research-mode').onchange=renderResearchProgress;$('#access-filter').onchange=e=>{filters.access=e.target.value;sync()};for(const b of document.querySelectorAll('[data-jump]'))b.onclick=()=>{const t=document.getElementById(b.dataset.jump);if(!t)return;if($('#travel-prep-dialog').contains(t)){openTravelPrep(true,t.id);return;}for(let p=t;p&&p!==$('#options');p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;t.scrollIntoView({block:'start'});};snapshotV5();mapSettingsUI();applyMapOptions();const bindings=[['pin-size','pinSize',true],['sensitivity','sensitivity',true],['theme-mode','theme',false],['color-1','c1',false],['color-2','c2',false],['color-3','c3',false],['color-visited','visited',false],['color-sea','sea',false],['color-land','land',false],['color-border','border',false],['pref-fill-color','prefFillColor',false],['pref-fill-opacity','prefFillOpacity',true]];for(const[id,k,num]of bindings)$('#'+id).onchange=e=>updateMapOpts({[k]:num?+e.target.value:e.target.value});$('#custom-map-colors').onchange=e=>updateMapOpts({custom:e.target.checked});$('#fit-visible').onclick=()=>{const cs=visible();if(!cs.length){toast('表示中の城がありません。');return;}if(cs.length===1){choose(cs[0],false);center=project(cs[0].lon,cs[0].lat);scale=clampScale(Math.max(base*12,scale,18000));schedule();}else{const ps=cs.map(c=>project(c.lon,c.lat)),xs=ps.map(p=>p[0]),ys=ps.map(p=>p[1]),lo=[Math.min(...xs),Math.min(...ys)],hi=[Math.max(...xs),Math.max(...ys)];center=[(lo[0]+hi[0])/2,(lo[1]+hi[1])/2];scale=clampScale(Math.min(Math.max(50,W-100)/Math.max(.02,hi[0]-lo[0]),Math.max(50,H-150)/Math.max(.02,hi[1]-lo[1])));schedule();}$('#options').close();};$('#reset-map-settings').onclick=()=>{if(!confirm('地図・表示設定だけ初期化します。訪問記録・保存済み地図は変更しません。'))return;window.CASTLE_ONLINE.offline();window.CASTLE_RAIL.setLayer(null);prefs={...DEFAULT_PREFS};mapOpts={...DEFAULT_MAP};localPut(MAP_KEY,mapOpts);mapSettingsUI();applyPrefs();resetFilters();};window.matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change',applyMapOptions);window.addEventListener('pagehide',rememberView);
 $('#visit-history-add').onclick=()=>{const c=byId.get(detailId),d=$('#visit-history-date').value;if(!c||!validDate(d)){toast('訪問日を入力してください。');return;}if(visitDates(c.id).includes(d)){toast('この日付は登録済みです。');return;}if(recordsBlocked||extraBlocked||!extraFresh()){toast('記録を保護中です。開き直して確認してください。');return;}const prev=records,old=extended;try{const next=clone(extended);(next.visits[c.id]||=[]).push(d);const clean=normalizeExt(next),n=Object.assign(Object.create(null),records);n[c.id]={...(n[c.id]||{}),visited:true,date:n[c.id]?.date||d};const r=sanitize(n);if(!localPut(EXT_KEY,clean))return;if(!save(r)){localPut(EXT_KEY,old);return;}extended=clean;undoPoint={records:prev,extra:old};sync();$('#rec-visited').checked=true;$('#rec-date').value=records[c.id].date;renderV5Detail(c);toast('訪問日を追加しました。');}catch(e){toast(e.message);}};
 $('#field-add').onclick=()=>{const c=byId.get(detailId),name=$('#field-name').value.trim(),type=$('#field-type').value;if(!c||!name)return;if(mutateExt(n=>(n.places[c.id]||=[]).push({name,type})))renderV5Detail(c);};
 $('#photo-file').onchange=async e=>{const f=e.target.files[0],id=detailId,kind=$('#photo-kind').value;e.target.value='';if(!f||!byId.has(id))return;if(!/^image\/(jpeg|png|webp|heic|heif)$/i.test(f.type)&&!(f.type===''&&/\.(jpe?g|png|webp|heic|heif)$/i.test(f.name))){toast('JPEG・PNG・WebP・HEIC形式の画像を選んでください。');return;}if(f.size>15000000){toast('画像は15MB以内にしてください。');return;}if(!Object.hasOwn(photoKinds,kind))return;let u='';try{u=URL.createObjectURL(f);const im=new Image();im.src=u;await im.decode();if(!im.width||!im.height||im.width*im.height>60000000)throw Error('画像が大きすぎます');const cv=el('canvas'),ratio=Math.min(1,480/Math.max(im.width,im.height));cv.width=Math.max(1,Math.round(im.width*ratio));cv.height=Math.max(1,Math.round(im.height*ratio));const ctx=cv.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,cv.width,cv.height);ctx.drawImage(im,0,0,cv.width,cv.height);let data=cv.toDataURL('image/jpeg',.75);for(let q=.65;data.length>65000&&q>.15;q-=.1)data=cv.toDataURL('image/jpeg',q);if(data.length>65000)throw Error('縮小しても容量上限を超えます');if(mutateExt(n=>(n.photos[id]||=[]).push({kind,data}))&&detailId===id)renderV5Detail(byId.get(id));}catch(e){toast('画像を保存できません：'+e.message);}finally{if(u)URL.revokeObjectURL(u);}};
 $('#calendar-month').onchange=()=>{calendarDay='';renderStats();};$('#trip-castle').replaceChildren(...C.map(c=>new Option(c.name+' ・ '+c.area,c.id)));$('#trip-create').onclick=()=>{const name=$('#trip-name').value.trim(),date=$('#trip-date').value;if(!name){toast('旅行の名前を入力してください。');return;}if(date&&!validDate(date)){toast('日付が不正です。');return;}const id=globalThis.crypto?.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2);if(mutateExt(n=>n.trips.push({id,name,date,stops:[],costs:[0,0,0,0,0,0],gear:GEAR.map(name=>({name,done:false})),note:''}))){tripId=id;$('#trip-name').value='';renderTrips();}};$('#trip-select').onchange=e=>{const target=e.target.value;if(currentTrip())autosaveTrip();tripId=target;renderTrips();};$('#trip-add').onclick=()=>updateTrip(n=>{const id=+$('#trip-castle').value;if(byId.has(id)&&!n.stops.includes(id))n.stops.push(id);});$('#gear-add').onclick=()=>{const name=$('#gear-custom').value.trim();if(name)updateTrip(n=>{if(!n.gear.some(g=>g.name===name))n.gear.push({name,done:false});});$('#gear-custom').value='';};$('#trip-save').onclick=()=>{if(updateTrip(()=>{}))toast('計画を保存しました。');};$('#trip-delete').onclick=()=>{if(currentTrip()&&confirm('この旅行を削除しますか？訪問記録は残ります。')&&mutateExt(n=>n.trips=n.trips.filter(t=>t.id!==tripId))){tripId='';renderTrips();}};
 $('#full-backup').onclick=()=>{if(recordsBlocked||extraBlocked){toast('読み込みに問題があります。更新前の控えを確認してください。');return;}downloadJSON(backupPayload(),'castle-map-complete-'+localDay()+'.json');};$('#full-restore').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{requireV(f.size<=5000000);if(fullRestore(JSON.parse(await f.text()))){refreshV5Settings();toast('完全復元しました。');}}catch(e){toast('復元できません：'+e.message);}};$('#v5-snapshot').onclick=()=>{try{const p=JSON.parse(localStorage.getItem(V5_SNAP));if(p)downloadJSON(p,'castle-map-before-v5.json');}catch{toast('控えがありません。');}};$('#undo-record').onclick=()=>{if(!undoPoint||recordsBlocked||extraBlocked||!extraFresh())return;if(!confirm('直前の記録・旅行などの変更を取り消しますか？'))return;const u=undoPoint,cur=extended;if(!localPut(EXT_KEY,u.extra))return;if(!save(u.records)){localPut(EXT_KEY,cur);return;}extended=u.extra;undoPoint=null;sync();refreshV5Settings();toast('直前の変更を取り消しました。');};$('#diagnostics').onclick=async()=>{const a=$('#diagnostic-text');let estimate='取得不可';try{const n=await navigator.storage.estimate();estimate=Math.round(n.usage/1024)+' KB';}catch{}let cache='不明';try{if(!await caches.has(CACHE_NAME))throw Error('no cache');const c=await caches.open(CACHE_NAME);const results=await Promise.all(OFFLINE_ASSETS.map(x=>c.match(new URL(x,location.href).href)));cache=results.filter(Boolean).length+'/'+OFFLINE_ASSETS.length;}catch{}a.textContent=['バージョン '+VERSION,'オンライン '+navigator.onLine,'キャッシュ '+cache,'保存領域使用量（概算） '+estimate,'記録読み込み '+(!recordsBlocked&&!extraBlocked?'正常':'要復旧'),'表示方式 '+(matchMedia('(display-mode: standalone)').matches?'アプリ':'ブラウザ')].join('\n');a.hidden=false;};$('#update-check').onclick=checkUpdate;$('#update-apply').onclick=()=>{window.dispatchEvent(new CustomEvent('castle-prepare-app-update'));location.reload();};if('serviceWorker'in navigator)navigator.serviceWorker.addEventListener('controllerchange',showRunningVersion);if(extraBlocked)setTimeout(()=>toast('追加記録の読み込みに失敗したため、書き込みを停止しています。'),600);
}


function pinColor(c){return prefs.accessColors?ACCESS_COLORS[accessLevel(c)]:visited(c)&&prefs.visitColors?mapOpts.visited:mapOpts['c'+c.group];}
function autoPrefectures(){const out=new Set();if(prefs.prefAuto)for(const n of window.CASTLE_PREMIUM.visitedPrefectures())if(PREF_NAMES.includes(n))out.add(n);if(prefs.prefAuto)for(const c of C)if(c.group!==3&&visited(c)&&PREF_NAMES.includes(c.area))out.add(c.area);return out;}
function visitedPrefectures(){return new Set([...autoPrefectures(),...extended.prefectures]);}
function renderPrefPanels(){const grid=$('#pref-visit-grid');if(!grid)return;const auto=autoPrefectures(),manual=new Set(extended.prefectures),all=visitedPrefectures();$('#pref-visit-count').textContent=all.size+' / 47';if(grid.children.length!==47){grid.replaceChildren();for(const name of PREF_NAMES){const b=el('button',undefined,'pref-visit-tile');b.type='button';b.dataset.pref=name;b.append(el('b',name),el('small'));b.onclick=()=>{if(mutateExt(n=>{const i=n.prefectures.indexOf(name);if(i>=0)n.prefectures.splice(i,1);else n.prefectures.push(name)})){sync();refreshV5Settings();}};grid.append(b);}}for(const b of grid.children){const n=b.dataset.pref,m=manual.has(n),a=auto.has(n);b.setAttribute('aria-pressed',String(m));b.classList.toggle('pref-hit',all.has(n));b.lastElementChild.textContent=a&&m?'城・手動':a?'城':m?'手動':'未訪問';b.setAttribute('aria-label',n+' '+b.lastElementChild.textContent+'。手動登録を切り替え');b.disabled=recordsBlocked||extraBlocked;}}
const prefPaths=new Map();let lastPrefDraw='';
// Use the actual visible viewport, never the padded map canvas.
function nationalPrefFill(r,z,fitScale,enabled,c,w,h){
 if(r!=='jp'||!enabled||!Number.isFinite(z)||!Number.isFinite(fitScale)||fitScale<=0||z<=0||z>fitScale*1.01||!Array.isArray(c)||c.length!==2||!c.every(Number.isFinite)||!Number.isFinite(w)||!Number.isFinite(h)||w<2||h<2)return false;
 const [west,south,east,north]=bounds.jp,p=project(west,south),q=project(east,north);
 const dx=w/(2*z),dy=h/(2*z),eps=1/z;
 return c[0]-dx<=p[0]+eps&&c[0]+dx>=q[0]-eps&&c[1]-dy<=p[1]+eps&&c[1]+dy>=q[1]-eps;
}
function setPrefFillVisibility(show){const g=$('#pref-fill');g.setAttribute('display',show?'inline':'none');g.dataset.overview=show?'on':'off';}
function prefOverviewNow(){return nationalPrefFill(region,scale,base,prefs.prefFill,center,W,H);}
function drawPrefFill(transform){const g=$('#pref-fill'),show=prefOverviewNow(),all=show?[...visitedPrefectures()].sort():[];setPrefFillVisibility(show);g.setAttribute('transform',transform);g.setAttribute('fill',mapOpts.prefFillColor);g.setAttribute('opacity',String((window.CASTLE_ONLINE.isActive()?Math.min(28,mapOpts.prefFillOpacity):mapOpts.prefFillOpacity)/100));g.setAttribute('fill-opacity','1');const key=region+'|'+Number(show)+'|'+all.join('|');if(!show){if(g.children.length)g.replaceChildren();lastPrefDraw=key;return;}if(key===lastPrefDraw)return;lastPrefDraw=key;g.replaceChildren();if(!all.length)return;// Prefectures share the exact outline; only subtract water, not an unrelated coastline.
$('#pref-clip-path').setAttribute('d',prefectureWaterClip());for(const n of all){if(!prefPaths.has(n)){const rings=window.PREFECTURE_SHAPES[n]||[];prefPaths.set(n,projectedRings(rings));}g.append(make('path',{d:prefPaths.get(n),'data-pref':n,'fill-rule':'evenodd'}));}}
function renderResearchProgress(){const root=$('#research-progress-count');if(!root)return;const cs=C.filter(c=>c.group===3?$('#research-scope').value==='eu'||$('#research-scope').value==='all':$('#research-scope').value!=='eu'),docs=cs.filter(c=>RESEARCH[c.id]?.checked),has=(c,k)=>!!RESEARCH[c.id]?.[k];root.textContent='協会基本情報 '+cs.filter(c=>has(c,'catalog')).length+'城・駅候補 '+cs.filter(c=>has(c,'stationCandidate')).length+'城・一部以上の個別調査 '+docs.length+' / '+cs.length+'城・公式案内 '+cs.filter(c=>has(c,'official')).length+'城・公式交通案内 '+cs.filter(c=>has(c,'route')).length+'城・評価確定 '+cs.filter(c=>accessLevel(c)>0).length+'城。';const rows=[...C,...(window.CASTLE_PREMIUM_DATA||[])].map(c=>window.CASTLE_GUIDE.audit(c));const n=k=>rows.filter(r=>r[k]).length;root.textContent+=' 全'+rows.length+'地点統合監査：出典付き歴史 '+n('historySourced')+'、関連施設 '+n('museum')+'、展示なしの回答記録 '+rows.filter(r=>r.museumAbsence).length+'、公式経路 '+n('route')+'、徒歩時間 '+n('walk')+'、総合評価 '+n('rating')+'。';const mode=$('#research-mode').value,match=c=>mode==='checked'?has(c,'checked'):mode==='missing'?!has(c,'checked'):mode==='museum'?!!RESEARCH[c.id]?.museums?.length:mode==='rated'?accessLevel(c)>0:mode==='unrated'?accessLevel(c)===0:true;const list=$('#research-progress-list');list.replaceChildren();for(const c of cs.filter(match)){const b=action(c.name+' ｜ '+(has(c,'checked')?'一部以上を個別調査':'未調査')+' ｜ '+ACCESS_LABELS[accessLevel(c)],()=>{$('#options').close();choose(c,true);fillDetails(c,groups[c.group]);});list.append(b);}}
function validTemporary(p){return !!p&&validDate(p.start)&&validDate(p.end)&&p.start<=p.end&&typeof p.text==='string'&&!!p.text&&typeof p.source==='string';}
function visibleTemporary(o,day=localDay()){return (Array.isArray(o.temporary)?o.temporary:[]).filter(p=>validTemporary(p)&&day<=p.end);}
function activeTemporary(o,day=localDay()){return visibleTemporary(o,day).filter(p=>p.start<=day);}
function periodValue(o,key,day=localDay()){let value=o[key];for(const p of activeTemporary(o,day)){if(typeof p.values?.[key]==='string'&&p.values[key])value=p.values[key];}return value;}
function periodLabel(p,day){const names={closure:'休館・休城',restriction:'通行・見学規制',hours:'営業時間変更',event:'期間限定展示',transport:'期間限定交通',schedule:'期間別案内',fee:'期間限定料金'};return (names[p.kind]||'期間限定情報')+'（'+(p.start>day?'予定':'対象期間中')+'）';}
function renderTemporary(parent,o,day){for(const p of visibleTemporary(o,day)){const box=el('div',undefined,'temporary-info');box.dataset.kind=p.kind;box.dataset.start=p.start;box.dataset.end=p.end;box.classList.toggle('temporary-active',p.start<=day);box.append(el('b',periodLabel(p,day)),el('p',p.text));const end=p.precision==='month'?p.end.slice(0,7).replace('-','年')+'月末（予定）':p.precision==='easter-weekend'?'2027年イースター週末（予定）':p.end;box.append(el('small','対象期間：'+p.start+' 〜 '+end,'detail-note'));addLink(box,'期間限定情報の出典 ↗',p.source);parent.append(box);}}
let researchRenderedDay='';
function refreshResearchDate(){const day=localDay();if(day===researchRenderedDay)return;const c=byId.get(detailId);if(c&&$('#detail')?.open)renderResearch(c);}
function renderResearch(c){const panel=$('#research-panel'),root=$('#research-items');panel.hidden=!prefs.accessInfo;root.replaceChildren();const d=RESEARCH[c.id]||{},has=!!d.checked,day=localDay();researchRenderedDay=day;showVisitDate(c);const summary=el('p',ACCESS_LABELS[accessLevel(c)],'access-label access-'+accessLevel(c));root.append(summary);const criteria=el('details');criteria.append(el('summary','アクセス評価の判定方針'),el('p','登城口までの徒歩・乗換・運行間隔・帰りの便・季節制限を総合判断。目安：良好は徒歩10分・運行間隔30分以内、普通は20分・60分以内、悪いは40分・120分以内、かなり悪いはそれ以上または公共交通なし。両方の条件のうち負担の大きい方を基準に、経路全体を検討する。時刻表等の照合が不足する場合は未判定。登城難易度は別に表示。','detail-note'));root.append(criteria);const row=(parent,label,value)=>{if(!value)return;const a=el('div',undefined,'research-row');a.append(el('b',label),el('p',value));parent.append(a);};
 if(has)root.append(el('small','個別確認日：'+d.checked+'（項目単位の確認。臨時変更・期間終了後の最新情報は公式サイトで確認）','detail-note'));else root.append(el('p','個別の公式情報は未調査です。下の検索先からご確認ください。','detail-note'));
 const watched=sourceWatch?.castles?.[c.id];if(watched){if(watched.changed){const warning=el('div',undefined,'source-change');warning.append(el('b','公式ページの変更を検知（内容の再確認が必要）'),el('p','掲載中の案内が変わっている可能性があります。出発前に公式情報を確認してください。','detail-note'));for(const u of watched.links)addLink(warning,'変更を検知した公式ページ ↗',u);root.append(warning);}if(watched.unavailable)root.append(el('p','監視対象の一部を確認できませんでした。最新の案内は公式サイトを参照してください。','detail-note'));}
 if(d.catalog){const cat=d.catalog;root.append(el('h4','日本城郭協会の選定資料'));row(root,'築城・改修年代（協会掲載）',cat.years||'不明');row(root,'築城・改修者（協会掲載）',cat.founder||'不明');row(root,'史跡・文化財（概要）',cat.status||'未確認');addLink(root,'協会の城別一覧（管理団体へのリンク） ↗',c.source);if(cat.host&&/^[a-zA-Z0-9.-]+$/.test(cat.host)&&cat.host.includes('.'))addLink(root,'協会掲載の管理団体サイト（トップページ候補） ↗','https://'+cat.host+'/');root.append(el('p','協会一覧に基づく基本情報。個別資料との照合やリンク先の現行ページ確認は別途必要。','detail-note'));}if(d.wikidata)addLink(root,'関連資料：ウィキデータ（日本語表示・参考） ↗',d.wikidata);
 root.append(el('h4','主な行き方・交通アクセス'));row(root,'公式案内による主な行き方',d.route||'公式の具体的な経路は未確認。現在地からの経路案内を利用し、往復の時刻表を確認してください。');if(d.stationCandidate){const st=d.stationCandidate;row(root,'鉄道駅候補（2024年末・旧座標に基づく参考値）',st.notSuggested||st.km>10?'地理的な候補は '+st.name+'（概算直線 '+st.km.toFixed(1)+'km）ですが、廃止・特殊鉄道・長距離・海峡等の可能性があり、推奨経路としては扱いません。':st.name+'（城の概算ピンから直線約 '+st.km.toFixed(1)+'km）');root.append(el('p','国土数値情報の2024年版と概算の城座標を使用。駅の現行営業、海や山を含む実際の歩行経路、登城口、運行本数は未確認。直線距離は徒歩距離・所要時間ではありません。','detail-note'));addLink(root,'駅データの出典：国土交通省・鉄道データ（2024年版） ↗','https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N02-2024.html');addLink(root,'加工データの出典（mlit-json） ↗','https://github.com/antfu/mlit-json');}else if(c.group===3){row(root,'交通の検索先（日本語表記）',placeJP(c)+' 周辺。具体的な鉄道駅・バス停・運行時刻は個別確認が必要。');}addLink(root,'公共交通での経路を検索 ↗',maps('directions',{destination:c.query,mode:'transit'}));if(c.group!==3)addLink(root,'全国鉄道路線図（NAVITIME・外部サイト） ↗','https://www.navitime.co.jp/maps/railway/');row(root,'評価根拠',d.ratingReason||'平日・休日の時刻表、帰路、入口までの歩行条件の照合が不足しているため未判定。');row(root,'登城時の注意',d.terrain);row(root,'開館・開城時間（通常または期間別）',periodValue(d,'hours',day)||'未確認');row(root,'定休日・閉鎖時期（通常）',periodValue(d,'closed',day)||'未確認');row(root,'料金',periodValue(d,'fee',day)||'未確認');renderTemporary(root,d,day);if(d.notice){row(root,'その他の注意',d.notice);if(d.noticeSource)addLink(root,'注意事項の公式案内 ↗',d.noticeSource);}
 if(d.official)addLink(root,'城の公式案内 ↗',d.official);if(c.group===1||c.group===2)addLink(root,'日本城郭協会：選定一覧・管理団体のリンク ↗',c.group===1?'https://jokaku.jp/business/great-castles/':'https://jokaku.jp/business/great-castles-sequel/');if(d.accessSource)addLink(root,'公式交通案内 ↗',d.accessSource);if(d.historySource)addLink(root,'歴史・文化財の公式資料 ↗',d.historySource);for(const [i,u]of(d.ratingSources||[]).entries())addLink(root,'交通事業者の時刻表 '+(i+1)+' ↗',u);for(const [i,u]of(d.extraSources||[]).entries())addLink(root,'個別の確認資料 '+(i+1)+' ↗',u);const fieldLabels={official:'公式案内',address:'所在地',hours:'営業時間',closed:'定休日',fee:'料金',route:'交通案内',history:'歴史',terrain:'地形・注意'};const fs=Object.entries(d.fieldSources||{}).filter(([k,u])=>fieldLabels[k]&&d[k]&&typeof u==='string');if(fs.length){const details=el('details');details.append(el('summary','項目ごとの出典'));for(const [k,u]of fs)addLink(details,fieldLabels[k]+'の根拠 ↗',u);root.append(details);}
 const wiki=new URL('https://ja.wikipedia.org/w/index.php');wiki.searchParams.set('search',c.name);addLink(root,'日本語版Wikipediaで検索 ↗',wiki.href);if(!d.official){const search=new URL('https://www.google.com/search');search.searchParams.set('q',c.name+' '+c.area+' 公式 見学 案内');addLink(root,'公式サイトを探す（検索） ↗',search.href);}
 if(d.museums?.length){root.append(el('h4','城・城主ゆかりの資料館（個別確認）'));for(const m of d.museums){const box=el('div',undefined,'extra-entry research-museum');box.append(el('b',m.name),el('p',m.description));const key=c.id+':'+m.name;const toggle=action(extended.museumVisits[key]?'見学済み '+extended.museumVisits[key]+'（解除）':'この施設を見学済みにする',()=>{if(extended.museumVisits[key]&&!confirm('この施設の見学済み記録を解除しますか？'))return;if(mutateExt(n=>{if(n.museumVisits[key])delete n.museumVisits[key];else n.museumVisits[key]=localDay();})){renderResearch(c);toast('施設の見学記録を更新しました。');}});toggle.classList.add('museum-visit-button');toggle.setAttribute('aria-pressed',String(!!extended.museumVisits[key]));box.append(toggle);row(box,'所在地',m.address);row(box,'開館時間（通常または期間別）',periodValue(m,'hours',day)||'未確認');row(box,'休館日（通常）',periodValue(m,'closed',day)||'未確認');row(box,'料金',periodValue(m,'fee',day)||'未確認');renderTemporary(box,m,day);if(m.notice)row(box,'その他の注意',m.notice);addLink(box,'資料館の公式案内 ↗',m.official);if(m.source)addLink(box,'追加の確認資料 ↗',m.source);if(m.notice&&m.noticeSource)addLink(box,'注意事項の出典 ↗',m.noticeSource);addLink(box,'資料館へ公共交通で行く ↗',maps('directions',{destination:m.name+' '+m.address,mode:'transit'}));root.append(box);}}else root.append(el('p','個別確認済みの資料館情報は未収録です。下の従来の関連資料欄も確認してください。','detail-note'));
}


let checkedCastle=null,checkFollowsToday=true;
function showVisitDate(c,requested){const input=$('#check-visit-date');if(!input)return;const cal=window.CASTLE_CALENDAR;if(checkedCastle!==c.id){checkedCastle=c.id;const p=requested||records[c.id]?.planDate;checkFollowsToday=!cal.valid(p);input.value=checkFollowsToday?localDay():p;}else if(requested&&cal.valid(requested)){input.value=requested;checkFollowsToday=false;}else if(checkFollowsToday)input.value=localDay();renderVisitDate(c);}
function renderVisitDate(c){const cal=window.CASTLE_CALENDAR,day=$('#check-visit-date').value,out=$('#check-date-results'),holidayLine=$('#check-date-holiday');out.replaceChildren();$('#check-planned').disabled=!cal.valid($('#rec-planDate').value||records[c.id]?.planDate);if(!cal.valid(day)){holidayLine.textContent='日付を選択してください。';return;}
 const h=cal.holiday(day,c.group!==3);holidayLine.textContent=day+'（'+'日月火水木金土'[cal.weekday(day)]+'）'+(h?'・'+h:h===null?'・祝休日データ対象外':'');const data=RESEARCH[c.id]||{};
 for(const [name,o]of [[c.name+'（登録された見学施設）',data],...(data.museums||[]).map(m=>[m.name,m])]){
  const res=cal.evaluate(o,day,c.group!==3),row=el('div',undefined,'calendar-status '+res.state),labels={closed:'休館条件に該当',warning:'注意・要確認',unknown:'要確認',clear:'登録休館なし'};
  row.append(el('strong',name),el('b',labels[res.state]),el('p',res.reason));if(res.hours)row.append(el('small','営業時間の登録情報：'+res.hours));if(res.closed)row.append(el('small','定休日の原文：'+res.closed));for(const p of res.active){row.append(el('p',p.text));addLink(row,'対象期間の公式出典 ↗',p.source);}if(o.notice){row.append(el('p','注意：'+o.notice));if(o.noticeSource)addLink(row,'注意事項の出典 ↗',o.noticeSource);}if(o.official)addLink(row,'最新の公式案内 ↗',o.official);out.append(row);
 }
 if(!data.museums?.length)out.append(el('p','資料館は個別情報未収録。公式施設一覧も確認してください。','detail-note'));
 const w=sourceWatch?.castles?.[c.id];if(w?.changed||w?.unavailable)out.append(el('p','公式ページに変更・取得失敗があります。判定の最新性を公式案内で確認してください。','detail-note'));
}
function initVisitDate(){const input=$('#check-visit-date');input.onchange=()=>{checkFollowsToday=false;const c=byId.get(detailId);if(c)renderVisitDate(c);};$('#check-today').onclick=()=>{checkFollowsToday=true;const c=byId.get(detailId);if(c)showVisitDate(c);};$('#check-planned').onclick=()=>{const c=byId.get(detailId),p=$('#rec-planDate').value||records[c?.id]?.planDate;if(c&&window.CASTLE_CALENDAR.valid(p))showVisitDate(c,p);};$('#rec-planDate').addEventListener('change',()=>{const c=byId.get(detailId);if(c){const p=$('#rec-planDate').value;if(window.CASTLE_CALENDAR.valid(p))showVisitDate(c,p);else renderVisitDate(c);}});}

let sourceWatch=null;
function refreshLiveResearch(){window.CASTLE_MUSEUM_LAYER.refreshCatalogue?.();window.CASTLE_GUIDE.resetSearch();sync();if($('#options').open)renderResearchProgress();const c=byId.get(detailId);if(c&&$('#detail').open){updateDetailResearchFields(c);renderResearch(c);window.CASTLE_GUIDE.mount(c,false,true);}}

async function unifiedRelease(signal,report=()=>{}){
 const base=new URL('./',location.href),key='shiro-archive:'+base.href+':update-policy-v1',approval=new URL('__castle_update_approval__',base).href,marker=new URL('__castle_info_update__',base).href;
 if(!isSecureContext||!navigator.serviceWorker||!window.caches)return {ok:false,status:'公開HTTPS版で更新してください'};
 const ctrl=new AbortController(),cancel=()=>ctrl.abort(),timeout=setTimeout(cancel,120000);
 if(signal?.aborted)cancel();else signal?.addEventListener('abort',cancel,{once:true});
 let policy=null,approved=false;
 try{
  const url=new URL('version.json',base);url.searchParams.set('check',String(Date.now()));
  const r=await fetch(url,{cache:'no-store',credentials:'same-origin',redirect:'error',signal:ctrl.signal});if(!r.ok)throw Error('公開版 HTTP '+r.status);
  const j=await r.json();if(!/^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(j.version||'')||!Array.isArray(j.files)||j.files.length<5||j.files.length>256||new Set(j.files).size!==j.files.length||!j.files.includes('./')||!j.files.includes('./index.html')||!j.files.includes('./version.json')||!j.files.every(f=>f==='./'||typeof f==='string'&&/^\.\/[A-Za-z0-9][A-Za-z0-9_.-]{0,80}$/.test(f)))throw Error('公開版の更新情報が不正です');
  if(j.version===VERSION&&await askWorkerVersion()===VERSION)return {ok:true,status:'最新 Ver.'+VERSION};
  if(j.version!==VERSION&&!window.CASTLE_STARTUP_UPDATE.newer(j.version,VERSION))throw Error('公開版が稼働版より古いため維持');
  if(ctrl.signal.aborted)throw Error('中止');
  policy=await caches.open(key);await policy.put(approval,new Response(JSON.stringify({version:j.version,until:Date.now()+600000})));approved=true;
  const reg=await navigator.serviceWorker.register(new URL('sw.js',base),{scope:base.href,updateViaCache:'none'});let failed=false;const observe=worker=>{if(!worker)return;worker.addEventListener('statechange',()=>{if(worker.state==='redundant')failed=true;},{signal:ctrl.signal});};observe(reg.installing);reg.addEventListener('updatefound',()=>observe(reg.installing),{signal:ctrl.signal});if(!reg.installing&&!reg.waiting)reg.update().catch(()=>{failed=true;});
  const name='shiro-archive:'+base.href+':v'+j.version;
  while(!ctrl.signal.aborted){
   let count=0;if(await caches.has(name)){const c=await caches.open(name),keys=new Set((await c.keys()).map(r=>r.url));count=j.files.filter(f=>keys.has(new URL(f,base).href)).length;}
   report('Ver.'+j.version+'：'+count+'/'+j.files.length+'ファイルを保存・検証中');
   if(count===j.files.length&&await askWorkerVersion()===j.version){await policy.delete(marker);return {ok:true,status:'Ver.'+j.version+' の保存・検証完了。'+(await cleanupReceipt(j.version)),reload:j.version!==VERSION,version:j.version};}
   if(failed&&!reg.installing&&!reg.waiting)throw Error('新版の取得に失敗');
   await new Promise(resolve=>setTimeout(resolve,750));
  }throw Error('中止またはタイムアウト');
 }catch(e){return {ok:false,status:'アプリ更新：'+String(e.message||e).slice(0,120)+'。旧版は維持。'};}
 finally{clearTimeout(timeout);ctrl.abort();signal?.removeEventListener('abort',cancel);if(approved)try{await policy.delete(approval)}catch{}}
}

let travelInfoSync=null,travelPrepReturn=null;
function openTravelPrep(fromSettings=false,target=''){const d=$('#travel-prep-dialog'),o=$('#options');if(!d.open){travelPrepReturn=fromSettings&&o.open?o.scrollTop:null;if(o.open)o.close();for(const section of d.querySelectorAll('details'))section.open=false;d.showModal();d.scrollTop=0;window.CASTLE_WIKI_LIVE?.refreshTravelPrep?.();}if(target){const node=document.getElementById(target);if(node&&d.contains(node)){for(let p=node;p&&p!==d;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;node.scrollIntoView({block:'start'});}}}
function initExperience(){const dialog=$('#experience-dialog'),button=$('#experience-settings'),key='castle.experience.v1',labels={beginner:'初心者',intermediate:'中級者',advanced:'上級者'};let level='';try{const value=localStorage.getItem(key);if(Object.hasOwn(labels,value))level=value;}catch{}const paint=()=>{$('#experience-current').textContent=labels[level]||'未選択';for(const b of dialog.querySelectorAll('[data-experience]'))b.setAttribute('aria-pressed',String(b.dataset.experience===level));};window.CASTLE_EXPERIENCE={level:()=>level||'beginner',tab:()=>'overview'};paint();let restore=false;const open=()=>{if(dialog.open)return;restore=$('#options').open;if(restore)$('#options').close();paint();dialog.showModal();};button.onclick=open;dialog.addEventListener('cancel',e=>{if(!level)e.preventDefault();});dialog.addEventListener('close',()=>{if(restore&&!$('#options').open){restore=false;$('#settings').click();button.focus();}});for(const b of dialog.querySelectorAll('[data-experience]'))b.onclick=()=>{level=b.dataset.experience;try{localStorage.setItem(key,level);}catch{}paint();dialog.close();};if(!level){const start=()=>{if(dialog.open||level)return;if(document.querySelector('dialog[open]')){setTimeout(start,300);return;}open();};setTimeout(start,350);}}
function initTravelPrepDialog(){const d=$('#travel-prep-dialog');window.CASTLE_SAVE_CENTER={open:target=>openTravelPrep(false,target)};$('#travel-prep-settings').onclick=()=>openTravelPrep(true);$('#unified-sync-open').onclick=()=>openTravelPrep(false);$('#full-sync-open').onclick=()=>openTravelPrep(false);$('#travel-prep-close').onclick=()=>d.close();d.addEventListener('close',()=>{const y=travelPrepReturn;travelPrepReturn=null;if(y!==null){$('#settings').click();$('#options').scrollTop=y;$('#travel-prep-settings').focus({preventScroll:true});}else (fullMap?$('#full-sync-open'):$('#unified-sync-open')).focus({preventScroll:true});});}

function initInfoSync(){const mode=$('#info-sync-mode'),button=$('#info-sync-now'),status=$('#info-sync-status'),quick=$('#info-sync-quick');try{const api=window.CASTLE_INFO_SYNC.start({baseline:{schema:1,revision:window.CASTLE_RESEARCH_REVISION,publishedAt:window.CASTLE_RESEARCH_PUBLISHED,castles:RESEARCH},onAllowed:context=>{window.CASTLE_VISIT_GUIDE?.syncBearReports?.(context);if(context.manual||context.mode==='wifi')return window.CASTLE_WIKI_LIVE?.syncPhotos?.(context)},onApply:data=>{for(const [id,v]of Object.entries(data))RESEARCH[id]=window.CASTLE_GUIDE.mergeResearch(id,supplementResearch(id,v));refreshLiveResearch();},onWatch:w=>{sourceWatch=w;const c=byId.get(detailId);if(c&&$('#detail').open)renderResearch(c);},onStatus:x=>{mode.value=x.mode;button.disabled=x.busy;status.textContent=x.status+(x.lastOK?' 最終取得：'+new Date(x.lastOK).toLocaleString('ja-JP'):'');$('#info-sync-revision').textContent='情報データ配信日：'+new Date(x.publishedAt).toLocaleString('ja-JP')+'（公式確認日とは別）';$('#info-sync-watch').textContent=x.watchAt?'公式ページの最終監視：'+new Date(x.watchAt).toLocaleString('ja-JP'):'公式ページの自動監視：まだ実行結果なし';}});travelInfoSync=api;window.CASTLE_WIKI_LIVE?.initPhotoStatus?.();window.CASTLE_WIKI_LIVE?.consumeApprovedUpdate?.(VERSION).then(approved=>{if(approved){window.CASTLE_WIKI_LIVE?.startUnifiedUpdate?.();}}).catch(()=>{});mode.onchange=()=>api.setMode(mode.value);button.onclick=()=>openTravelPrep(true);quick.onclick=()=>openTravelPrep(false);}catch{button.disabled=true;quick.onclick=()=>openTravelPrep(false);status.textContent='情報の自動更新を開始できませんでした。同梱の情報を維持します。';}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshResearchDate();});window.addEventListener('focus',refreshResearchDate);setInterval(refreshResearchDate,30000);window.CASTLE_DAILY.init(c=>{choose(c,true);fillDetails(c,groups[c.group]);});window.CASTLE_ONLINE.init({redraw:()=>{scale=clampScale(scale);schedule();},notify:toast});window.CASTLE_OFFLINE_DETAIL.init({redraw:schedule,selected:()=>selected||extraSelected,focus:p=>{if(region!==p.region)changeRegion(p.region);clearGesture();selected=null;extraSelected=null;selectedMuseum=null;center=project((p.b[1]+p.b[3])/2,(p.b[0]+p.b[2])/2);scale=clampScale(Math.max(900,Math.min(W/(p.b[3]-p.b[1]),H/(project(0,p.b[2])[1]-project(0,p.b[0])[1]))*.85));sync();}});window.CASTLE_TERRAIN.init({redraw:schedule,selected:()=>selected||extraSelected});window.CASTLE_ACCURACY.init({redraw:schedule});window.CASTLE_MUSEUM_LAYER.init({redraw:schedule,select:selectMuseum,selected:()=>selectedMuseum,focus:m=>{if(region!==m.region)changeRegion(m.region);center=project(m.lon,m.lat);if(m.imported)scale=clampScale(Math.max(scale,900));selectMuseum(m);}});window.CASTLE_PREMIUM.init({refresh:()=>{sync();if($('#journal').open)renderJournal();},notify:toast,visitChanged:()=>updateMedals(false),focus:c=>selectExtra(c),select:c=>selectExtra(c,false)});initVisitDate();initV5();initExtras();refreshSnapshot();new ResizeObserver(resize).observe(svg);const fullMapOverlayObserver=new ResizeObserver(syncFullMapInsets);fullMapOverlayObserver.observe($('#map-footer'));fullMapOverlayObserver.observe($('#startup-update'));if(prefs.startFull)setFullMap(true);else{resize();sync();}restoreInitialView();initOffline();initInfoSync();window.CASTLE_VISIT_GUIDE?.startBearSync?.();initTravelPrepDialog();const openCastleFromIndex=(id,dialog)=>{const c=byId.get(Number(id)),e=EXTRA_CATALOG.find(x=>String(x.id)===id);if(!c&&!e)return;const normal=$('#detail'),extra=$('#premium-castle-detail');if(normal.open&&!confirm('別の城を開きます。未保存の記録は保存されません。続けますか？'))return;if(dialog.open)dialog.close();for(const d of [normal,extra])if(d.open)d.close();if(c){choose(c,true);fillDetails(c,groups[c.group]);}else window.CASTLE_PREMIUM.detail(e);};window.CASTLE_PEOPLE.setOpenCastle(openCastleFromIndex);window.CASTLE_GUIDE.setOpenCastle(openCastleFromIndex);window.CASTLE_GUIDE.initAtlas();initGeo();window.CASTLE_RAIL.init({redraw:schedule,focus:station=>{const normal=$('#detail'),extra=$('#premium-castle-detail');if(normal.open&&!confirm('城の詳細を閉じます。未保存の記録は保存されません。続けますか？'))return false;for(const d of [normal,extra])if(d.open)d.close();if(region!=='jp')changeRegion('jp');clearGesture();selected=null;extraSelected=null;selectedMuseum=null;center=project(station.lon,station.lat);scale=clampScale(Math.max(scale,window.CASTLE_RAIL.stationTier(station).minScale));window.CASTLE_RAIL.setLayer(true);sync();return true;}});window.CASTLE_SOURCE_REFRESH.init(VERSION);window.CASTLE_OFFLINE_RESEARCH?.start();window.CASTLE_WIKI_LIVE?.setTravelPrepStatus?.(async()=>{await checkOffline();return {app:$('#offline-status').textContent,research:travelInfoSync?.getState?.(),sources:window.CASTLE_SOURCE_REFRESH?.getState?.()};});window.CASTLE_WIKI_LIVE?.setTravelInfoSteps?.(()=>[{id:'research',run:signal=>travelInfoSync?.check({manual:true,skipPhotos:true,signal})},{id:'sources',run:async signal=>{const [sources,bear]=await Promise.all([window.CASTLE_SOURCE_REFRESH?.check(true,{skipPhotos:true,signal}),window.CASTLE_VISIT_GUIDE?.syncBearReports?.({manual:true,signal})]);return {...sources,status:[sources?.status,bear?.status].filter(Boolean).join('／')};}},{id:'offline-info',run:(signal,report)=>window.CASTLE_OFFLINE_RESEARCH?.check(true,signal,report)},{id:'update',run:(signal,report)=>unifiedRelease(signal,report)}]);function initVisitCompare(){
 const dlg=$('#visit-compare'),guide=window.CASTLE_GUIDE,museums=window.CASTLE_MUSEUM_LAYER;
 if(!dlg)return;
 const key=(c,m)=>`${m?'museum':'castle'}:${String(c.id)}`;
 let slots=[],catalog=null;const cap=4;
 const norm=s=>String(s??'').normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g,x=>String.fromCharCode(x.charCodeAt(0)-96));
 function loadCatalogue(){
  if(catalog)return catalog;
  const found=new Map();
  for(const [list,m] of [[C,false],[EXTRA_CATALOG,false],[museums.catalogue(),true]])for(const c of list){
   if(!c?.name||c.id==null)continue;const id=key(c,m);if(found.has(id))continue;
   found.set(id,{id,c,m,name:norm(c.name),terms:norm([c.name,c.area,c.place,c.kind,c.siteCategory,c.reading,c.yomi,...(Array.isArray(c.aliases)?c.aliases:[])].filter(Boolean).join(' '))});
  }
  catalog=found;return catalog;
 }
 function restore(){
  try{const saved=JSON.parse(sessionStorage.getItem('castle.visit-compare.v1')||'[]');if(Array.isArray(saved)){const all=loadCatalogue();slots=[...new Set(saved.filter(x=>typeof x==='string'&&all.has(x)))].slice(0,cap).map(x=>all.get(x));}}catch{}
 }
 function persist(){try{sessionStorage.setItem('castle.visit-compare.v1',JSON.stringify(slots.map(x=>x.id)));}catch{}}
 function textValue(x){return typeof x==='string'?x.trim():typeof x==='number'&&Number.isFinite(x)?String(x):Array.isArray(x)?x.filter(y=>typeof y==='string'&&y.trim()).join(' ／ '):''}
 function link(root,label,url){try{const u=new URL(url);if(u.protocol!=='https:')return;const a=el('a',label);a.href=u.href;a.target='_blank';a.rel='noopener noreferrer';root.append(a);}catch{}}
 function field(value,source='',label='出典 ↗'){return {value:textValue(value),source,label};}
 function openEntry(item){
  dlg.close();if($('#list').open)$('#list').close();
  if(item.m){museums.detail(item.c);return;}
  if(typeof item.c.id==='string'){window.CASTLE_PREMIUM.detail(item.c);return;}
  choose(item.c,true);fillDetails(item.c,groups[item.c.group]);
 }
 function toggle(c,m=false){
  if(!c)return;const id=key(c,m),i=slots.findIndex(x=>x.id===id);
  if(i>=0)slots.splice(i,1);
  else if(slots.length<cap)slots.push(loadCatalogue().get(id)||{id,c,m});
  else{ $('#vc-status').textContent='比較は4件までです。いずれかを外してください。';return; }
  persist();render();
 }
 function show(c=null,m=false){
  if(c&&!slots.some(x=>x.id===key(c,m))){if(slots.length<cap){slots.push(loadCatalogue().get(key(c,m))||{id:key(c,m),c,m});persist();}}
  $('#vc-query').value='';$('#vc-date').value=$('#vc-date').value||localDay();render();if(!dlg.open)dlg.showModal();
  if(c&&!slots.some(x=>x.id===key(c,m)))$('#vc-status').textContent='比較は4件までです。いずれかを外してから追加してください。';
 }
 function type(item){return item.m?museums.siteLabel(item.c):(groups[item.c.group]||'追加城郭');}
 function pos(item){return item.m?museums.valid(item.c):validExtra(item.c);}
 function info(item,first){
  const {c,m}=item,b=guide.beginner(c),h=m?null:guide.history(c),a=h?.addition||{},d=m?c:RESEARCH[c.id]||{},r=m?null:guide.access(c),date=$('#vc-date').value||localDay(),official=d.official||c.official||'',closed=d.closed||a.closed||'',hours=d.hours||a.hours||'',fee=d.fee||a.fee||'';
  let visitDate=field('登録された見学日条件なし');
  try{const cal=window.CASTLE_CALENDAR.evaluate(d,date,m?c.region!=='eu':c.group!==3);const labels={closed:'休館条件に該当',warning:'注意・要確認',unknown:'要確認',clear:'登録休館条件に該当なし（営業保証ではない）'};visitDate=field([labels[cal.state]||'要確認',cal.reason,...(cal.active||[]).map(x=>x.text)].filter(Boolean).join(' ／ '),(cal.active||[]).find(x=>x.source)?.source||official);}catch{}
  const km=pos(item)&&pos(first)?guide.distanceKm(first.c,c):Infinity;
  return [
   field([c.area,c.place,c.kind||a.kind||type(item)].filter(Boolean).join(' ／ ')),
   field([b.label,b.reason,b.checked?'個別確認日：'+b.checked:''].filter(Boolean).join(' ／ '),b.source),
   field(m?d.access||'': [r.label,r.route,r.detail].filter(Boolean).join(' ／ '),m?d.accessSource||official:r.source),
   field(Number.isFinite(km)?item.id===first.id?'基準地点':km<1?'約 '+Math.round(km*1000)+' m':'約 '+km.toFixed(1)+' km':'座標未収録のため比較不可'),
   visitDate,
   field(hours,d.hoursSource||official),
   field(closed,d.closedSource||official),
   field(fee,d.feeSource||official),
   field([d.notice,d.status,a.visitStatus].map(textValue).filter(Boolean).join(' ／ '),d.noticeSource||a.visitStatusSource||official),
   field(m?d.exhibits:a.highlights||c.highlights,m?official:a.highlightsSource||a.historySource||c.historySource),
   field(m?'施設の訪問記録には非対応':(typeof c.id==='string'?window.CASTLE_PREMIUM.isVisited(c):visited(c))?'訪問済み':'未訪問'),
   field(official?'施設・自治体の公式案内':'登録されている個別資料',official||c.historySource||c.positionSource||c.sources?.[0]||c.source)
  ];
 }
 const labels=['所在地・種類','初心者向け判定','交通・徒歩負担','最初の地点からの直線距離','指定日の公開条件','開館・公開時間','定休日','料金','公開制限・注意','見どころ','訪問記録','参照資料'];
 function renderResults(){
  const root=$('#vc-results');root.replaceChildren();const q=norm($('#vc-query').value.trim()),terms=q.split(/\s+/).filter(Boolean);
  if(!terms.length){root.append(el('p','城名・史跡名・地域名を入力して比較候補を探せます。','detail-note'));return;}
  const rows=[...loadCatalogue().values()].filter(x=>terms.every(t=>x.terms.includes(t))).sort((a,b)=>Number(b.name===q)-Number(a.name===q)||Number(b.name.startsWith(q))-Number(a.name.startsWith(q))||a.c.name.localeCompare(b.c.name,'ja'));
  $('#vc-found').textContent=rows.length+'件'+(rows.length>30?'（先頭30件）':'');
  for(const item of rows.slice(0,30)){const on=slots.some(x=>x.id===item.id),row=el('div',undefined,'vc-result'),copy=el('div');copy.append(el('strong',item.c.name),el('small',[item.c.area,type(item)].filter(Boolean).join(' ／ ')));const btn=action(on?'外す':'追加',()=>toggle(item.c,item.m));btn.setAttribute('aria-pressed',String(on));btn.setAttribute('aria-label',item.c.name+(on?'を比較から外す':'を比較に追加'));btn.disabled=!on&&slots.length>=cap;row.append(copy,btn);root.append(row);}
 }
 function render(){
  $('#vc-status').textContent=slots.length+' / '+cap+'件選択中';$('#vc-found').textContent='';$('#vc-clear').disabled=!slots.length;
  const root=$('#vc-table');root.replaceChildren();
  if(!slots.length){root.append(el('p','地図で選んだ場所、または検索結果から最大4件を追加してください。','detail-note'));renderResults();return;}
  const table=el('table'),head=el('thead'),hr=el('tr'),blank=el('th','比較項目');blank.scope='col';hr.append(blank);
  for(const item of slots){const th=el('th');th.scope='col';th.append(el('strong',item.c.name),el('small',type(item)));const b=action('外す',()=>toggle(item.c,item.m));b.setAttribute('aria-label',item.c.name+'を比較から外す');th.append(b);hr.append(th);}
  head.append(hr);table.append(head);const body=el('tbody'),all=slots.map(x=>info(x,slots[0]));
  labels.forEach((label,i)=>{const row=el('tr'),th=el('th',label);th.scope='row';row.append(th);for(const list of all){const f=list[i],td=el('td',f.value||'個別情報の収録なし');if(f.source)link(td,f.label,f.source);row.append(td);}body.append(row);});
  const bottom=el('tr'),th=el('th','詳細を確認');th.scope='row';bottom.append(th);
  for(const item of slots){const td=el('td');td.append(action('詳細を見る',()=>openEntry(item)));if(pos(item)){const u=item.m?museums.apple(item.c):window.CASTLE_ACCURACY.apple(item.c);link(td,'Appleマップ ↗',u);}bottom.append(td);}
  body.append(bottom);table.append(body);root.append(table);renderResults();
 }
 $('#vc-query').addEventListener('input',()=>{$('#vc-found').textContent='';renderResults();});
 $('#vc-date').addEventListener('change',render);$('#vc-close').onclick=()=>dlg.close();
 $('#vc-clear').onclick=()=>{slots=[];persist();render();};
 $('#vc-open').onclick=()=>show();$('#vc-list-open').onclick=()=>show();$('#vc-selected').onclick=()=>show(selectedMuseum||extraSelected||selected,!!selectedMuseum);$('#vc-full').onclick=$('#vc-selected').onclick;
 restore();
}
window.CASTLE_STARTUP_UPDATE.init(VERSION);initVisitCompare();
function initModeHub($,clearGesture,dismissMapSearch,setMapTools){
 const dlg=$('#mode-hub'),launchers=[$('#mode-hub-open'),$('#full-mode-hub-open')];
 if(!dlg||dlg.dataset.ready)return;
 dlg.dataset.ready='1';
 const syncExpanded=()=>{for(const b of launchers)b.setAttribute('aria-expanded',String(dlg.open));};
 const close=()=>{if(dlg.open)dlg.close();syncExpanded();};
 const open=()=>{clearGesture();dismissMapSearch(false);setMapTools(false);if(!dlg.open){if(dlg.dataset.primaryScreen)dlg.show();else dlg.showModal();dlg.scrollTop=0;}syncExpanded();};
 for(const b of launchers)b.addEventListener('click',open);
 $('#mode-hub-close').addEventListener('click',close);
 dlg.addEventListener('close',syncExpanded);
 dlg.addEventListener('click',e=>{const b=e.target.closest('button[data-mode-entry]');if(b&&dlg.contains(b)&&!b.disabled)close();},true);
 $('#mode-map').addEventListener('click',close);
 $('#mode-castle-list').addEventListener('click',()=>$('#list-open').click());

 // Primary destinations are page-sized non-modal screens, not stacked modal dialogs.
 // Keep the map mounted at the same dimensions to preserve its camera.
 const app=$('#app'),nav=$('#primary-nav'),destinations={search:['list','list-open'],ai:['ai-trip-dialog','ai-trip-launch'],record:['journal','journal-open'],more:['mode-hub','mode-hub-open']};
 let activePage='map',activeScreen=null;
 const managed=new WeakSet(),inertMap=new Map();
 const paintPage=key=>{
  activePage=key;app.dataset.primaryPage=key;
  for(const b of nav.querySelectorAll('button')){if(b.id==='primary-'+key)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');}
  if(key!=='map'){for(const node of app.children){if(node===nav||node.tagName==='DIALOG'||inertMap.has(node))continue;inertMap.set(node,!!node.inert);node.inert=true;}}
  else{for(const [node,old] of inertMap)node.inert=old;inertMap.clear();}
 };
 const releaseScreen=()=>{
  const prior=activeScreen;activeScreen=null;
  if(prior){delete prior.dataset.primaryScreen;if(prior.open)prior.close();}
 };
 const showPrimary=key=>{
  if(key===activePage&&activeScreen?.open)return;
  releaseScreen();clearGesture();dismissMapSearch(false);setMapTools(false);
  if(key==='map'){paintPage('map');$('#atlas').focus({preventScroll:true});return;}
  const entry=destinations[key],screen=entry&&document.getElementById(entry[0]),launcher=entry&&document.getElementById(entry[1]);
  if(!screen||!launcher){paintPage('map');return;}
  // A previously opened secondary modal must not remain in the top layer.
  if(screen.open)screen.close();
  screen.dataset.primaryScreen=key;activeScreen=screen;
  if(!managed.has(screen)){
   managed.add(screen);
   screen.addEventListener('close',()=>{if(activeScreen!==screen||screen.open)return;activeScreen=null;delete screen.dataset.primaryScreen;paintPage('map');});
  }
  paintPage(key);
  try{launcher.click();if(!screen.open)throw Error('Primary screen failed to open');if(key!=='search')screen.scrollTop=0;}
  catch(e){console.error('[城アプリ] メニューの画面切り替え',e);releaseScreen();paintPage('map');}
 };
 for(const key of ['map',...Object.keys(destinations)])$('#primary-'+key).addEventListener('click',()=>showPrimary(key));
 $('#mode-ai-trip').addEventListener('click',()=>showPrimary('ai'));
 $('#ai-trip-add-picked').addEventListener('click',()=>window.CASTLE_AI_TRIP?.addPlace(selected||extraSelected||selectedMuseum));
 $('#mode-prep-feature').addEventListener('click',()=>$('#unified-sync-open').click());
 paintPage('map');

 const prep=$('#offline-photo-panel');
 if(prep){const inputs={include:$('#offline-photo-include'),history:$('#travel-prep-history-include'),related:$('#travel-prep-related'),old:$('#travel-prep-old-include'),maps:$('#travel-prep-maps-include'),individual:$('#prep-individual-search'),depth:$('#offline-photo-depth')};
  const presets={light:{include:true,history:false,related:false,old:false,maps:false,individual:true,depth:'1'},standard:{include:true,history:true,related:true,old:true,maps:true,individual:true,depth:'3'},full:{include:true,history:true,related:true,old:true,maps:true,individual:true,depth:'6'}};
  const get=k=>k==='depth'?inputs[k].value:inputs[k].checked;
  const summary=()=>{const active=Object.keys(presets).find(k=>Object.entries(presets[k]).every(([n,v])=>get(n)===v));for(const b of prep.querySelectorAll('[data-prep-preset]')){b.setAttribute('aria-pressed',String(active===b.dataset.prepPreset));b.disabled=$('#offline-photo-stop').hidden===false;}const labels=[get('include')?'写真 最大'+get('depth')+'枚/地点':null,get('include')&&get('old')?'古写真':null,get('include')&&get('maps')?'案内図':null,get('history')?'歴史資料':null,get('related')&&(get('include')||get('history'))?'関連施設':null].filter(Boolean);$('#prep-preset-summary').textContent=(active?'':'カスタム：')+['アプリ・最新情報',...labels].join(' ／ ');};
  for(const b of prep.querySelectorAll('[data-prep-preset]'))b.addEventListener('click',()=>{if(!$('#offline-photo-stop').hidden)return;for(const [k,v] of Object.entries(presets[b.dataset.prepPreset])){if(k==='depth')inputs[k].value=v;else inputs[k].checked=v;}inputs.depth.dispatchEvent(new Event('change',{bubbles:true}));summary();});
  prep.addEventListener('change',summary);new MutationObserver(summary).observe($('#offline-photo-stop'),{attributes:true,attributeFilter:['hidden']});summary();
 }
}
initModeHub($,clearGesture,dismissMapSearch,setMapTools);
 // Read-only AI catalogue bridge. Send only matched public locations; never notes, photos or record dates.
 window.CASTLE_AI_CONTEXT=(query,{focus='',priorIds=[]}={})=>{
   const norm=s=>String(s||'').normalize('NFKC').replace(/[\s　]/g,'').toLowerCase(),q=norm(query);
   const areaQuery=q.replace(/東京都/g,'東京'),fq=norm(focus),prior=new Set(priorIds);
   const areas=PREF_NAMES.filter(x=>areaQuery.includes(norm(x))||areaQuery.includes(norm(x.replace(/[県府]$/,'').replace(/東京都$/,'東京'))));
   const regions={'関東':['東京都','神奈川県','埼玉県','千葉県','茨城県','栃木県','群馬県'],'関西':['大阪府','京都府','兵庫県','滋賀県','奈良県','和歌山県'],'近畿':['大阪府','京都府','兵庫県','滋賀県','奈良県','和歌山県'],'四国':['香川県','徳島県','愛媛県','高知県'],'東北':['青森県','岩手県','宮城県','秋田県','山形県','福島県'],'九州':['福岡県','佐賀県','長崎県','熊本県','大分県','宮崎県','鹿児島県'],'北陸':['富山県','石川県','福井県','新潟県'],'中国地方':['鳥取県','島根県','岡山県','広島県','山口県'],'東海':['静岡県','愛知県','岐阜県','三重県']};for(const [k,list] of Object.entries(regions))if(areaQuery.includes(k))for(const name of list)if(!areas.includes(name))areas.push(name);
   const has=x=>typeof x==='string'&&norm(x).length>=2&&q.includes(norm(x));
   const rows=[],seen=new Set();
   function add(c,kind,mark){
     if(!c?.name||c.id==null)return;const key=kind+':'+String(c.id);if(seen.has(key))return;seen.add(key);
     const name=c.name,area=c.area||'',nameHit=has(name)||has(name.replace(/[（(].*?[）)]/g,'')),regionHit=areas.includes(area),localHit=has(c.place);
     const priorHit=prior.has(key),focusHit=fq.includes(norm(name))||fq.includes(norm(name.replace(/[（(].*?[）)]/g,'')));if(!nameHit&&!regionHit&&!localHit&&!priorHit)return;
     const official=kind==='castle'?RESEARCH[c.id]?.official:c.official||c.officialUrl;
     const position=Number.isFinite(c.lat)&&Number.isFinite(c.lon)?{lat:c.lat,lon:c.lon}:{};
     rows.push({score:(focusHit?2000:0)+(nameHit?1000:0)+(priorHit?700:0)+(localHit?100:0)+(regionHit?20:0)+(kind==='castle'?10:0)+(mark?0:2),id:key,name,area,visited:!!mark,official:typeof official==='string'?official:'',...position});
   }
   for(const c of C)add(c,'castle',!recordsBlocked&&visited(c));
   for(const c of EXTRA_CATALOG)add(c,'extra',!!window.CASTLE_PREMIUM?.isVisited?.(c));
   for(const c of window.CASTLE_MUSEUM_LAYER?.catalogue?.()||[])add(c,'site',!!window.CASTLE_MUSEUM_LAYER?.isVisited?.(c));
   rows.sort((a,b)=>b.score-a.score||a.name.localeCompare(b.name,'ja'));
   const catalog=rows.slice(0,100).map(({score,...x})=>x);
   return {catalog,visited:catalog.filter(c=>c.visited).map(c=>c.name)};
 };

initExperience();
})();

/* Bundled history library: keep legacy updater's 64-file compatibility. */
'use strict';
(function main(collect,gaps){
 "use strict";
 const $=id=>document.getElementById(id),el=(tag,t,cls)=>{const n=document.createElement(tag);if(t!=null)n.textContent=t;if(cls)n.className=cls;return n;},btn=(t,f,cls)=>{const n=el("button",t,cls);n.type="button";n.onclick=f;return n;},opt=(v,t)=>{const n=el("option",t);n.value=v;return n;},link=(t,u)=>{const a=el("a",t);a.href=u;a.target="_blank";a.rel="noopener noreferrer";return a;},norm=s=>String(s||"").normalize("NFKC").toLowerCase().replace(/\s+/g,"");
 const K={castle:"城郭",battle:"古戦場",historic:"史跡",museum:"資料館"},WP={ja:"https://ja.wikipedia.org",en:"https://en.wikipedia.org"},base=new URL("./",location.href),prefix=new URL("__castle_history_article__/",base).href,cacheName="castle-history-library-v1:"+base.href,MAX=100000,MAXTOTAL=80*1024*1024,BATCH=40,MAX_BATCH=200;
 let batchSizes=null,batchTotal=0;let rows=[],byKey=new Map(),saved=new Set(),store=null,opening=null,mode="library",current=null,limit=60,busy=false,ctrl=null;
 let marks=new Set();try{marks=new Set(JSON.parse(localStorage.getItem("castle-history-marks")||"[]"));}catch{}
 const d=el("dialog",null,"history-library");d.id="history-library-dialog";d.setAttribute("aria-label","歴史資料");const head=el("header",null,"hl-head");head.append(el("h2","歴史資料"),btn("閉じる",()=>d.close()));const nav=el("nav",null,"hl-nav"),status=el("p","","hl-note"),body=el("div",null,"hl-body");status.setAttribute("role","status");d.append(head,nav,status,body);document.body.append(d);
 const tabs={library:"史跡を調べる",saved:"保存資料",audit:"収録状況"},buttons={};for(const [k,t] of Object.entries(tabs)){buttons[k]=btn(t,()=>switchTo(k));nav.append(buttons[k]);}
 const q=el("input");q.type="search";q.placeholder="城名・人物・歴史用語";q.setAttribute("aria-label","歴史資料検索");q.maxLength=120;
 const region=el("select"),kind=el("select"),quality=el("select");region.setAttribute("aria-label","地域");kind.setAttribute("aria-label","種類");quality.setAttribute("aria-label","情報充実度");kind.append(opt("","全種類"),...Object.entries(K).map(([k,t])=>opt(k,t)));quality.append(opt("","すべて"),opt("sourced","出典付き歴史解説"),opt("missing","歴史解説・出典不足"),opt("mark","しおり"));
 const say=t=>status.textContent=t,online=()=>navigator.onLine!==false,keyURL=k=>prefix+encodeURIComponent(k);
 function initRows(){const prev=region.value;rows=collect(window);byKey=new Map(rows.map(r=>[r.key,r]));for(const r of rows){r.gaps=gaps(r);r.search=norm([r.name,r.area,r.address,r.era,r.designation,r.history,r.exhibits,r.highlights,...r.people,...r.related,...r.timeline.flat()].join(" "));}region.replaceChildren(opt("","全地域"),...[...new Set(rows.map(r=>r.area))].sort((a,b)=>a.localeCompare(b,"ja")).map(x=>opt(x,x)));region.value=prev||"";}
 async function load(){if(opening)return opening;opening=(async()=>{try{store=await caches.open(cacheName);saved=new Set((await store.keys()).filter(x=>x.url.startsWith(prefix)).map(x=>decodeURIComponent(x.url.slice(prefix.length))));return true;}catch{return false;}})();return opening;}
 const valid=x=>x&&typeof x.key==="string"&&Object.hasOwn(WP,x.lang)&&typeof x.title==="string"&&Number.isSafeInteger(x.revid)&&x.revid>0&&Array.isArray(x.sections)&&x.sections.length<=100&&x.sections.every(s=>typeof s.title==="string"&&typeof s.text==="string")&&x.sections.reduce((n,s)=>n+s.text.length,0)<=MAX;
 async function read(key){if(!await load())return null;try{const r=await store.match(keyURL(key)),x=r&&await r.json();if(valid(x)&&x.key===key)return x;saved.delete(key);return null;}catch{return null;}}
 async function initBatchSizes(signal){const E=window.CASTLE_OFFLINE_DOWNLOAD,wait=p=>signal&&E?E.wait(p,signal,20000):p,sizes=new Map();let total=0;const keys=(await wait(store.keys())).filter(r=>r.url.startsWith(prefix));for(let i=0;i<keys.length;i+=8){if(signal?.aborted)throw Error("中止");await Promise.all(keys.slice(i,i+8).map(async req=>{const r=await wait(store.match(req));if(!r)return;const n=Number(r.headers.get("x-history-bytes"))||(await wait(r.arrayBuffer())).byteLength;sizes.set(req.url,n);total+=n;}));}if(signal?.aborted)throw Error("中止");batchSizes=sizes;batchTotal=total;}
 async function persist(x){if(!valid(x)||!byKey.has(x.key)||!await load())throw Error("端末保存を利用できません");const raw=JSON.stringify(x),bytes=new TextEncoder().encode(raw).length,k=keyURL(x.key),temp=!batchSizes;if(temp)await initBatchSizes();try{const prior=batchSizes.get(k)||0;if(batchTotal-prior+bytes>MAXTOTAL)throw Error("保存上限80MBに到達");await store.put(k,new Response(raw,{headers:{"content-type":"application/json","x-history-bytes":String(bytes)}}));batchTotal+=bytes-prior;batchSizes.set(k,bytes);saved.add(x.key);}finally{if(temp)batchSizes=null;}}
 function refresh(){for(const b of d.querySelectorAll("[data-net]"))b.disabled=busy||!online();for(const b of d.querySelectorAll("[data-stop]"))b.hidden=!busy;}
 function net(t,f){const b=btn(t,f);b.dataset.net="1";b.disabled=busy||!online();return b;}
 function stop(){const b=btn("中止",()=>ctrl?.abort());b.dataset.stop="1";b.hidden=!busy;return b;}
 function begin(){if(busy||!online())return null;const c=navigator.connection;if(c?.type==="cellular"||c?.saveData){say("モバイル通信・節約モードです。Wi-Fiで取得してください。");return null;}busy=true;ctrl=new AbortController();refresh();return ctrl;}
 function end(){busy=false;ctrl=null;refresh();}
 async function api(host,params,signal){const queue=window.CASTLE_MEDIA_NETWORK;return queue?queue.run(s=>apiRaw(host,params,s),signal):apiRaw(host,params,signal);}
 async function apiRaw(host,params,signal){const u=new URL("/w/api.php",host);for(const [k,v] of Object.entries({format:"json",formatversion:2,origin:"*",maxlag:5,...params}))u.searchParams.set(k,String(v));const c=new AbortController(),abort=()=>c.abort(),timer=setTimeout(abort,20000);if(signal.aborted)abort();else signal.addEventListener("abort",abort,{once:true});try{const r=await fetch(u,{credentials:"omit",referrerPolicy:"no-referrer",cache:"no-store",signal:c.signal});if(!r.ok){if([429,503].includes(r.status))window.CASTLE_MEDIA_NETWORK?.pause(r);throw Error("HTTP "+r.status);}if(Number(r.headers.get("content-length"))>4000000)throw Error("応答サイズ超過");let raw="";if(r.body?.getReader){const reader=r.body.getReader(),dec=new TextDecoder();let bytes=0;try{for(;;){const v=await reader.read();if(v.done)break;bytes+=v.value.byteLength;if(bytes>4000000)throw Error("応答サイズ超過");raw+=dec.decode(v.value,{stream:true});}raw+=dec.decode();}finally{try{await reader.cancel()}catch{}reader.releaseLock();}}else{raw=await r.text();if(raw.length>4000000)throw Error("応答サイズ超過");}const j=JSON.parse(raw);if(j.error){if(/maxlag|ratelimited/i.test(j.error.code||""))window.CASTLE_MEDIA_NETWORK?.pause(r);throw Error(j.error.code||"取得エラー");}return j;}finally{clearTimeout(timer);signal.removeEventListener("abort",abort);}}
 async function lookup(lang,title,signal){const j=await api(WP[lang],{action:"query",prop:"pageprops|revisions|extracts|coordinates",redirects:1,ppprop:"wikibase_item|disambiguation",rvprop:"ids|timestamp",exintro:1,explaintext:1,exchars:350,colimit:1,titles:title},signal);return (j.query?.pages||[]).filter(p=>!p.missing&&!p.invalid&&p.ns===0&&!Object.hasOwn(p.pageprops||{},"disambiguation")&&Number.isSafeInteger(p.revisions?.[0]?.revid)).map(p=>({lang,title:p.title,pageid:p.pageid,revid:p.revisions[0].revid,modified:p.revisions[0].timestamp,qid:p.pageprops?.wikibase_item||"",lead:p.extract||"",coordinate:p.coordinates?.[0]}));}
 async function exact(r,signal){if(!r.qid)return null;const j=await api("https://www.wikidata.org",{action:"wbgetentities",ids:r.qid,props:"sitelinks",sitefilter:"jawiki|enwiki"},signal);for(const lang of ["ja","en"]){const t=j.entities?.[r.qid]?.sitelinks?.[lang+"wiki"]?.title;if(t){const p=(await lookup(lang,t,signal)).find(p=>p.qid===r.qid);if(p)return p;}}return null;}
 function extract(html){if(typeof html!=="string")throw Error("本文形式不正");const tmp=document.createElement("template");tmp.innerHTML=html;const root=tmp.content;root.querySelectorAll("script,style,iframe,object,embed,table,figure,form,.reference,.reflist,.mw-editsection,.navbox,.metadata,.noprint,.hatnote,.infobox").forEach(n=>n.remove());const sections=[];let s={title:"概要",text:""},n=0,truncated=false;const flush=()=>{if(s.text.trim())sections.push({...s,text:s.text.trim()});};for(const e of root.querySelectorAll("h2,h3,h4,p,li,dd")){if(e.closest("li")&&e.tagName!=="LI"||e.tagName==="LI"&&e.querySelector("ul,ol"))continue;const t=(e.textContent||"").replace(/\s+/g," ").trim();if(!t)continue;if(/^H[234]$/.test(e.tagName)){flush();s={title:t.slice(0,300),text:""};if(sections.length>=99){truncated=true;break;}continue;}if(n+t.length+2>MAX){truncated=true;break;}s.text+=(s.text?"\n\n":"")+t;n+=t.length+2;}flush();if(!sections.length)throw Error("保存対象本文なし");return {sections,truncated};}
 const articleTransfers=new WeakMap();
 async function fetchArticle(r,p,signal){let cache=articleTransfers.get(signal);if(!cache){cache=new Map();articleTransfers.set(signal,cache);}const id=p.lang+":"+p.pageid+":"+p.revid;let pending=cache.get(id);if(!pending){pending=(async()=>{const j=await api(WP[p.lang],{action:"parse",oldid:p.revid,prop:"text|revid",disableeditsection:1,disablelimitreport:1},signal),a=j.parse;if(!a||a.revid!==p.revid||a.pageid!==p.pageid)throw Error("記事の識別子または版が不一致");return extract(a.text);})();cache.set(id,pending);if(cache.size>40)cache.delete(cache.keys().next().value);}let content;try{content=await pending;}catch(e){if(cache.get(id)===pending)cache.delete(id);throw e;}if(signal.aborted)throw Error("中止");return {key:r.key,lang:p.lang,title:p.title,pageid:p.pageid,revid:p.revid,qid:p.qid,savedAt:new Date().toISOString(),...content};}
 async function download(r,p,signal){await persist(await fetchArticle(r,p,signal));}

 async function lookupPack(targets,signal){
  const ids=[...new Set(targets.map(r=>r.qid))],matches=new Map();if(!ids.length)return matches;
  const e=await api("https://www.wikidata.org",{action:"wbgetentities",ids:ids.join("|"),props:"sitelinks",sitefilter:"jawiki|enwiki"},signal);
  for(const lang of ["ja","en"]){
   const pending=ids.filter(id=>!matches.has(id)).map(id=>e.entities?.[id]?.sitelinks?.[lang+"wiki"]?.title).filter(Boolean);
   if(!pending.length)continue;
   const j=await api(WP[lang],{action:"query",prop:"pageprops|revisions",redirects:1,ppprop:"wikibase_item|disambiguation",rvprop:"ids|timestamp",titles:[...new Set(pending)].join("|")},signal);
   for(const p of j.query?.pages||[]){const qid=p.pageprops?.wikibase_item;if(ids.includes(qid)&&!p.missing&&!p.invalid&&p.ns===0&&!Object.hasOwn(p.pageprops||{},"disambiguation")&&Number.isSafeInteger(p.revisions?.[0]?.revid))matches.set(qid,{lang,title:p.title,pageid:p.pageid,revid:p.revisions[0].revid,qid});}
  }
  return matches;
 }
 // Demand-driven reference article retrieval. A validated online article may be used
 // even when the device cannot persist it. Never auto-associate an ambiguous title.
 function autoHistoryAllowed(background=true){const n=navigator.connection||navigator.mozConnection||navigator.webkitConnection;return !document.hidden&&navigator.onLine!==false&&!n?.saveData&&n?.type!=='cellular'&&!['slow-2g','2g'].includes(n?.effectiveType)&&(!background||window.CASTLE_INFO_SYNC?.policy($("info-sync-mode")?.value||"auto",navigator.onLine,n)==="allow");}
 async function getLiveArticle(r){
  if(!r?.key||!r.qid||!autoHistoryAllowed(false)||busy)return null;
  const c=begin();if(!c)return null;const timer=setTimeout(()=>c.abort(),30000);
  try{const p=await exact(r,c.signal);if(!p||c.signal.aborted)return null;const x=await fetchArticle(r,p,c.signal);if(!valid(x)||x.qid!==r.qid||c.signal.aborted)return null;try{await persist(x)}catch{}return x;}catch{return null;}finally{clearTimeout(timer);end();}
 }
 function startAutomaticHistory(){
  let next=0,running=false;
  const run=async()=>{if(running||busy||Date.now()<next||!autoHistoryAllowed()||$("offline-photo-stop")?.hidden===false)return;
   running=true;next=Date.now()+360000;const controller=new AbortController(),stop=()=>{if(!autoHistoryAllowed())controller.abort();},timer=setTimeout(()=>controller.abort(),90000);window.addEventListener("offline",stop,{signal:controller.signal});document.addEventListener("visibilitychange",stop,{signal:controller.signal});$("info-sync-mode")?.addEventListener("change",stop,{signal:controller.signal});const conn=navigator.connection||navigator.mozConnection||navigator.webkitConnection;conn?.addEventListener?.("change",stop,{signal:controller.signal});
   try{const r=await syncPack({signal:controller.signal,limit:conn?.type==="wifi"||conn?.type==="ethernet"?4:2,automatic:true});if(r?.remaining===0)next=Date.now()+21600000;else if(!r?.ok&&r?.remaining===undefined||/失敗 [1-9]|上限|429|503|maxlag/i.test(r?.status||""))next=Date.now()+1800000;}catch{next=Date.now()+1800000;}finally{clearTimeout(timer);controller.abort();running=false;}
  };
  setTimeout(run,45000);setInterval(run,360000);window.addEventListener("online",run);document.addEventListener("visibilitychange",()=>{if(!document.hidden)run()});$("info-sync-mode")?.addEventListener("change",run);
 }
 // Pre-published exact-site, licensed excerpts. Full user-saved articles always win.
 async function savePublished({keys=null,signal,onProgress=()=>{}}={}){
  const E=window.CASTLE_OFFLINE_DOWNLOAD,c=begin();if(!E||!c){if(c)end();return {ok:false,status:"歴史資料：別の取得処理中または通信条件を確認"};}
  const cancel=()=>c.abort();if(signal?.aborted)cancel();else signal?.addEventListener('abort',cancel,{once:true});
  try{initRows();if(!await E.wait(load(),c.signal,20000))throw Error("保存領域を利用できません");
   const eligible=rows.filter(r=>!keys||keys.has(r.key)),bySource=new Map();for(const r of eligible){const aliases=[r.key,...(r.kind==="castle"?[]:["facility:"+r.id])];for(const k of aliases){const a=bySource.get(k)||[];a.push(r);bySource.set(k,a);}}
   const lookup=x=>{const matches=(bySource.get(x.key)||[]).filter(r=>r.name===x.name&&r.area===x.area);return matches.length===1?matches[0]:null;};
   const idx=await E.index('history',c.signal);await E.wait(initBatchSizes(c.signal),c.signal,120000);const receipt=p=>new URL('__castle_history_pack_receipt__/'+p.sha256,base).href;
   const signature=p=>JSON.stringify(p.ids.flatMap(k=>(bySource.get(k)||[]).map(r=>[k,r.key,r.name,r.area])).sort());const checked=new Map();
   const existing=async(key,s)=>{if(checked.has(key))return checked.get(key);let x;try{x=await E.json(store,keyURL(key),s);}catch(err){E.stop(s);return null;}const r=byKey.get(key);if(valid(x)&&x.key===key&&(x.kind!=="dump-excerpt"||r&&x.name===r.name&&x.area===r.area)){const {sections,...meta}=x;checked.set(key,meta);return meta;}return null;};
   const transfer=await E.runShards(idx.packs,{kind:'history',signal:c.signal,parallel:1,selected:k=>bySource.has(k),report:(message,p)=>onProgress("歴史パック "+p.finished+"/"+p.totalShards+"分割・"+(p.verified/1e6).toFixed(1)+"/"+(p.total/1e6).toFixed(1)+"MB 検証済み",p),
    reuse:async(p,s)=>{const r=await E.json(store,receipt(p),s);if(!r||r.signature!==signature(p)||!Array.isArray(r.keys)||r.keys.length>150)return false;for(const key of r.keys){if(!byKey.has(key)||!await existing(key,s))return false;}return true;},
    commit:async(p,entries,s,pulse)=>{const retained=[];for(const raw of entries){E.stop(s);if(!p.ids.includes(raw?.key))throw Error("資料キー不一致");const r=lookup(raw);if(!r)continue;if(raw.kind!=="dump-excerpt"||raw.license!=="CC BY-SA 4.0"||raw.lang!=="ja"||raw.source!=="https://ja.wikipedia.org/w/index.php?oldid="+raw.revid||typeof raw.articleUrl!=="string"||!raw.articleUrl.startsWith("https://ja.wikipedia.org/wiki/")||!valid(raw)||!raw.sections.length)throw Error("資料の出典・利用条件が不正");
      const old=await existing(r.key,s);if(!old||old.kind==="dump-excerpt"&&old.revid<raw.revid){const x={...raw,key:r.key};await E.wait(persist(x),s,20000);checked.delete(r.key);if(!await existing(r.key,s))throw Error("保存済み資料の再読込失敗");}retained.push(r.key);pulse();
    }await E.write(store,receipt(p),{signature:signature(p),keys:retained},s);}
   });
   let count=0;const cacheKeys=new Set((await E.wait(store.keys(),c.signal,20000)).map(x=>x.url));for(let i=0;i<eligible.length;i+=20){E.stop(c.signal);await Promise.all(eligible.slice(i,i+20).filter(r=>cacheKeys.has(keyURL(r.key))).map(async r=>{if(await existing(r.key,c.signal))count++;}));if(i%200===0||i+20>=eligible.length)onProgress("保存済み歴史資料の確認 "+Math.min(i+20,eligible.length)+"/"+eligible.length+"地点");}
   const ok=transfer.ok&&count===eligible.length;return {ok,status:"参考資料 "+count+"/"+eligible.length+"地点保存済み（配信 "+idx.covered+"地点・今回 "+transfer.finished+"/"+transfer.totalShards+"分割）"+(ok?"":"。未収録分は未保存。アプリ同梱の歴史解説は利用可能。")+(transfer.errors.length?" 分割エラー："+transfer.errors[0].message:"")};
  }catch(e){return {ok:false,status:"歴史資料："+String(e?.message||e).slice(0,160)+"。保存済み資料は維持。"};}
  finally{batchSizes=null;signal?.removeEventListener('abort',cancel);c.abort();end();}
 }

 async function syncPack({keys=null,signal,onProgress=()=>{},limit=BATCH,automatic=false}={}){
  if(busy)return {ok:false,status:"歴史資料の別の取得が実行中"};
  const c=begin();if(!c)return {ok:false,status:"通信状態を確認してください"};
  const cancel=()=>c.abort();if(signal?.aborted)cancel();else signal?.addEventListener("abort",cancel,{once:true});
  let ok=0,existing=0,miss=0,fail=0,done=0,targets=[],remaining=0;
  try{
   initRows();if(!await load())throw Error("端末保存を利用できません");
   const eligible=rows.filter(r=>r.qid&&(!keys||keys.has(r.key)));
   let attempts={};try{attempts=JSON.parse(localStorage.getItem("castle-history-pack-attempts-v1")||"{}")||{};}catch{}const queued=eligible.filter(r=>!saved.has(r.key)&&(!attempts[r.key]||Date.now()-Number(attempts[r.key])>=86400000)).sort((a,b)=>(Number(attempts[a.key])||0)-(Number(attempts[b.key])||0));
   const stale=[];if(queued.length<limit){for(const r of eligible){if(c.signal.aborted)break;if(!saved.has(r.key))continue;const x=await read(r.key);if(!x||Date.now()-Date.parse(x.checkedAt||x.savedAt)>30*86400000)stale.push(r);if(stale.length>=limit-queued.length)break;}}
   targets=[...queued,...stale].slice(0,Math.min(MAX_BATCH,limit));remaining=Math.max(0,queued.length-targets.filter(r=>!saved.has(r.key)).length);
   if(c.signal.aborted)throw Error("中止");
   if(!targets.length){const remaining=eligible.filter(r=>!saved.has(r.key)).length;return {ok:remaining===0,status:remaining?"再照合待ち "+remaining+"件（保存済み情報を利用）":"照合済み候補は保存済み（対象 "+eligible.length+"件）",remaining};}
   onProgress("記事識別子を一括照合中："+targets.length+"件");
   await initBatchSizes();if(automatic&&batchTotal>=MAXTOTAL-512000)return {ok:false,status:'歴史資料：端末保存上限に近いため自動取得を保留'};let halt=false;
   for(let offset=0;offset<targets.length&&!halt&&!c.signal.aborted;offset+=40){
    const group=targets.slice(offset,offset+40);const matches=await lookupPack(group,c.signal);
    for(let i=0;i<group.length&&!halt&&!c.signal.aborted;i+=6){
     const batch=group.slice(i,i+6),results=await Promise.allSettled(batch.map(async r=>{
      const p=matches.get(r.qid);if(!p)return {missing:true};
      const old=saved.has(r.key)?await read(r.key):null;if(old&&old.revid===p.revid&&old.qid===p.qid)return {unchanged:{...old,checkedAt:new Date().toISOString()}};
      return {article:await fetchArticle(r,p,c.signal)};
     }));
     for(let j=0;j<batch.length&&!c.signal.aborted;j++){const r=batch[j],out=results[j];try{
       if(out.status==='rejected')throw out.reason;
       if(out.value.missing){miss++;attempts[r.key]=Date.now();}
       else if(out.value.unchanged){await persist(out.value.unchanged);existing++;delete attempts[r.key];}
       else{await persist(out.value.article);ok++;delete attempts[r.key];}
      }catch(e){fail++;if(/429|503|maxlag|上限|quota/i.test(String(e?.name)+' '+String(e?.message)))halt=true;}
      done++;onProgress("歴史資料 "+done+"/"+targets.length+"件：新規・更新 "+ok+"／既存 "+existing+"／一致なし "+miss+"／失敗 "+fail);
     }
     try{localStorage.setItem("castle-history-pack-attempts-v1",JSON.stringify(attempts));}catch{}
    }
   }
   try{localStorage.setItem("castle-history-pack-attempts-v1",JSON.stringify(attempts));}catch{}remaining=eligible.filter(r=>!saved.has(r.key)).length;return {ok:!c.signal.aborted&&fail===0&&miss===0&&done===targets.length&&remaining===0,status:(c.signal.aborted?"中止：":"")+"保存・更新 "+ok+"件／既存 "+existing+"件／一致なし "+miss+"件／失敗 "+fail+"件／今回未処理 "+(targets.length-done)+"件／未保存の次回候補 "+remaining+"件",remaining,downloaded:ok,failed:fail,missing:miss,processed:done};
  }catch(e){return {ok:false,status:"歴史資料："+String(e.message||e).slice(0,120)+"。保存済みは維持。"};}
  finally{batchSizes=null;signal?.removeEventListener("abort",cancel);end();if(d.open&&!current&&["library","saved"].includes(mode))renderList();}
 }
 function field(root,t,v,u){if(!v)return;const a=el("section",null,"hl-section");a.append(el("h3",t),el("p",v));if(u)a.append(link("出典を確認（通信時）",u));root.append(a);}
 function renderArticle(root,r,x){const a=el("section",null,"hl-section");a.append(el("h3",(x.kind==='dump-excerpt'?"保存済み参考抜粋：":"保存済み参考記事：")+x.title),el("p","Wikipedia "+(x.lang==="ja"?"日本語":"英語")+"版／参照版 "+x.revid+"／保存 "+new Date(x.savedAt).toLocaleDateString("ja-JP"),"hl-note"),el("p","公式・学術資料と別枠の参考情報です。"+(x.kind==='dump-excerpt'?"公的ダンプから地点照合した参考抜粋（全文ではありません）。":"原文から見出し・本文を抽出し、表、画像、脚注等を省略。"+(x.truncated?" 容量制限により一部省略。":"")),"hl-note"));const links=el("div",null,"hl-actions");links.append(link("参照版",WP[x.lang]+"/w/index.php?oldid="+x.revid),link("執筆者・編集履歴",WP[x.lang]+"/w/index.php?title="+encodeURIComponent(x.title)+"&action=history"),link("CC BY-SA 4.0","https://creativecommons.org/licenses/by-sa/4.0/"));a.append(links);for(const [i,s] of x.sections.entries()){const z=el("details");z.open=i===0;z.append(el("summary",s.title),...s.text.split("\n\n").map(p=>el("p",p)));a.append(z);}a.append(btn("保存記事を削除",async()=>{if(busy||!confirm("この参考記事の端末保存だけを削除しますか？"))return;try{await store.delete(keyURL(r.key));saved.delete(r.key);detail(r.key);}catch{say("削除失敗");}}));root.append(a);}
 async function detail(key){window.CASTLE_RELATED_VIDEOS?.stop?.();const r=byKey.get(key);if(!r)return;current=key;body.replaceChildren();const top=el("div",null,"hl-actions"),mark=btn(marks.has(key)?"しおり済み":"しおりに追加",()=>{if(marks.has(key))marks.delete(key);else marks.add(key);try{localStorage.setItem("castle-history-marks",JSON.stringify([...marks]));}catch{}mark.textContent=marks.has(key)?"しおり済み":"しおりに追加";});top.append(btn("‹ 一覧",()=>renderList()),mark);body.append(top,el("p",r.area+" ／ "+K[r.kind],"hl-note"),el("h2",r.name));mountRelated(body,r,r.kind);field(body,"所在地",r.address||r.area);field(body,"時代・区分",[r.era,r.designation].filter(Boolean).join(" ／ "));if(r.history)field(body,r.historySource?"個別解説（出典あり）":"参考解説（出典未確認）",r.history,r.historySource);else body.append(el("p","この地点の個別歴史解説は未収録。台帳情報を史実確認済みとは数えません。","hl-note"));
 if(r.timeline.length){const a=el("section",null,"hl-section");a.append(el("h3","個別年表"));for(const [t,v] of r.timeline){const z=el("div",null,"hl-event");z.append(el("strong",t),el("span",v));a.append(z);}a.append(r.timelineSource?link("年表出典",r.timelineSource):el("p","年表出典未確認","hl-note"));body.append(a);}
 field(body,"関係人物・城主",r.people.join(" ／ "));field(body,"関連する名称・場所",r.related.join(" ／ "));field(body,r.kind==="museum"?"展示・収蔵資料":"文化財台帳の記載",r.exhibits);field(body,"見どころ",r.highlights);field(body,"訪問案内",[r.visit,r.hours,r.closed&&"休館："+r.closed,r.fee&&"料金："+r.fee].filter(Boolean).join("\n"));
 if(r.sources.length){const a=el("details",null,"hl-section");a.append(el("summary","出典・参照資料（"+r.sources.length+"件）"));for(const u of r.sources){const p=el("p");p.append(link(u,u));a.append(p);}if(r.checked)a.append(el("p","データ記載の確認日："+r.checked,"hl-note"));body.append(a);}
 const rel=rows.filter(x=>x.key!==key&&(r.people.length&&x.people.some(p=>r.people.includes(p))||r.related.includes(x.name)||x.related.includes(r.name))).slice(0,12);if(rel.length){const a=el("section",null,"hl-section");a.append(el("h3","関係人物・名称からたどる"));for(const x of rel)a.append(btn(x.name,()=>detail(x.key)));body.append(a);}
 const area=el("div");body.append(area);const cached=await read(key);if(current!==key||!area.isConnected)return;if(cached)renderArticle(area,r,cached);else if(!r.history||!r.historySource||!r.timeline.length){const auto=el("section",null,"hl-section");area.append(auto);window.CASTLE_WIKI_LIVE?.mountAutoReference?.(auto,{id:r.id,name:r.name,area:r.area,place:r.address,positionQid:r.qid,lat:r.lat,lon:r.lon,group:r.kind==="castle"?1:0},["history"]);}
 const a=el("details",null,"hl-section");a.append(el("summary",cached?"参考記事を更新する":"参考記事を事前保存する"),el("p","記事名が同じでも別地点の場合があるので内容を照合し、確認後に保存します。保存後は本文も圏外で読めます。","hl-note"));const title=el("input");title.type="search";title.value=r.name;title.maxLength=180;title.setAttribute("aria-label","記事名");const lang=el("select");lang.append(opt("ja","日本語"),opt("en","英語"));const preview=el("div");
 function candidate(p){preview.replaceChildren(el("h3",p.title),el("p",p.lead),el("p","識別子："+(p.qid||"不明")+" ／ 版："+p.revid,"hl-note"),link("記事を確認",WP[p.lang]+"/w/index.php?oldid="+p.revid));if(r.lat!==null&&Number.isFinite(p.coordinate?.lat)&&Number.isFinite(p.coordinate?.lon))preview.append(el("p","地点："+r.lat.toFixed(3)+","+r.lon.toFixed(3)+" ／ 記事："+p.coordinate.lat.toFixed(3)+","+p.coordinate.lon.toFixed(3),"hl-note"));preview.append(net("この地点の記事として保存",async()=>{if(!confirm(r.name+" に「"+p.title+"」を関連付けて保存しますか？"))return;const c=begin();if(!c)return;try{say("本文取得中");await download(r,p,c.signal);say("本文保存完了。オフラインで利用可能。");if(current===key)detail(key);}catch(e){say("保存失敗："+e.message);}finally{end();}}));}
 async function find(useId){if(!useId&&!title.value.trim()){say("記事名を入力してください。");return;}const c=begin();if(!c)return;preview.replaceChildren(el("p","照合中…"));try{const p=useId?await exact(r,c.signal):(await lookup(lang.value,title.value.trim(),c.signal))[0];if(current!==key)return;if(p)candidate(p);else preview.replaceChildren(el("p","記事を特定できません。別の名称で検索してください。"));}catch(e){preview.replaceChildren(el("p","取得失敗："+e.message));}finally{end();}}
 a.append(title,lang,net("記事名で照合",()=>find(false)));if(r.qid)a.append(net("登録識別子で照合",()=>find(true)));a.append(stop(),preview);area.append(a);refresh();body.scrollTop=0;}
 function filtered(){const words=q.value.trim().split(/\s+/).map(norm).filter(Boolean);return rows.filter(r=>(!region.value||r.area===region.value)&&(!kind.value||r.kind===kind.value)&&(mode!=="saved"||saved.has(r.key))&&(!quality.value||quality.value==="sourced"&&r.history&&r.historySource||quality.value==="missing"&&r.kind!=="museum"&&(!r.history||!r.historySource)||quality.value==="mark"&&marks.has(r.key))&&words.every(w=>r.search.includes(w)));}
 function renderList(){current=null;body.replaceChildren();const filters=el("div",null,"hl-filter");filters.append(q,region,kind,quality);body.append(filters);const rs=filtered();body.append(el("p",rs.length.toLocaleString("ja-JP")+"件 ／ 出典付き解説 "+rs.filter(r=>r.history&&r.historySource).length+"件 ／ 本文保存 "+rs.filter(r=>saved.has(r.key)).length+"件","hl-note"));
 if(mode==="library"){const actions=el("div",null,"hl-actions"),queue=rs.filter(r=>r.qid&&!saved.has(r.key));actions.append(net("選択範囲の参考記事を一括保存（最大40件）",async()=>{const keys=new Set(filtered().map(r=>r.key));if(!confirm("照合済み候補から最大40件の本文を取得します。Wi-Fi接続を確認してください。"))return;const result=await syncPack({keys,onProgress:say});say(result.status);}),stop(),el("p","登録識別子付き未保存候補："+queue.length+"件。識別子なしは個別照合。端末保存上限80MB。","hl-note"));body.append(actions);}
 const list=el("div",null,"hl-list");for(const r of rs.slice(0,limit)){const b=btn("",()=>detail(r.key),"hl-row");b.append(el("strong",r.name),el("span",r.area+"・"+K[r.kind]),el("small",(r.history&&r.historySource?"出典付き歴史解説":r.history?"出典未確認の解説":r.kind==="museum"?"施設情報":"台帳情報")+(saved.has(r.key)?" ／ 本文保存済み":"")));list.append(b);}if(!rs.length)list.append(el("p","一致する地点なし。検索条件を変更してください。"));if(rs.length>limit)list.append(btn("さらに表示",()=>{limit+=60;renderList();}));body.append(list);refresh();}

 // External videos only; retain sourced historical articles and offline storage.
 function mountRelated(root,c,kind="castle"){return window.CASTLE_RELATED_VIDEOS?.mount?.(root,c,kind)||null;}
 function report(){return {schema:1,total:rows.length,records:rows.map(r=>({key:r.key,name:r.name,area:r.area,kind:r.kind,gaps:r.gaps,historySource:r.historySource,timelineSource:r.timelineSource,sources:r.sources,qid:r.qid,savedReference:saved.has(r.key)}))};}
 function audit(){body.replaceChildren(el("h3","実データから不足項目を集計"),el("p","個別解説・年表・出典・訪問情報等を区別します。台帳登録やWikipedia保存を公式確認済みとは数えません。","hl-note"));const metrics=el("div",null,"hl-metrics");for(const [k,t] of Object.entries(K)){const rs=rows.filter(r=>r.kind===k),a=el("div",null,"hl-section");a.append(el("strong",t+" "+rs.length+"件"),el("p","不足項目あり "+rs.filter(r=>r.gaps.length).length+"件"));metrics.append(a);}body.append(metrics);const map=new Map();for(const r of rows)for(const g of r.gaps)map.set(g,(map.get(g)||0)+1);const a=el("section",null,"hl-section");a.append(el("h3","不足項目別"));for(const [k,v] of [...map].sort((x,y)=>y[1]-x[1]))a.append(el("p",k+"："+v+"件"));body.append(a,btn("全件の不足情報リストをJSON出力",()=>{const u=URL.createObjectURL(new Blob([JSON.stringify(report(),null,2)],{type:"application/json"}));const x=el("a");x.href=u;x.download="castle-history-audit.json";document.body.append(x);x.click();x.remove();setTimeout(()=>URL.revokeObjectURL(u),1000);}),btn("歴史情報が不足する地点を探す",()=>{q.value="";region.value="";kind.value="";quality.value="missing";switchTo("library");}));}
 function switchTo(k){window.CASTLE_RELATED_VIDEOS?.stop?.();mode=Object.hasOwn(buttons,k)?k:"library";current=null;limit=60;for(const [a,b] of Object.entries(buttons))b.setAttribute("aria-pressed",String(a===mode));if(mode==="audit")audit();else renderList();body.scrollTop=0;}
 for(const n of [q,region,kind,quality])n.addEventListener(n===q?"input":"change",()=>{limit=60;let pos=null;try{pos=q.selectionStart}catch{}renderList();if(n===q){q.focus();try{if(pos!==null)q.setSelectionRange(pos,pos)}catch{}}});
 async function open(k="library"){initRows();if(!d.open){if(d.dataset.primaryScreen)d.show();else d.showModal();}switchTo(k);say("同梱資料 "+rows.length+"件。通信なしで閲覧可能。");const ok=await load();if(d.open){say("同梱資料 "+rows.length+"件 ／ 保存記事 "+saved.size+"件"+(ok?"":"（追加保存領域を利用できません）"));if(!current&&["library","saved"].includes(mode))renderList();}}
 d.addEventListener("close",()=>{ctrl?.abort();window.CASTLE_RELATED_VIDEOS?.stop?.();});window.addEventListener("online",refresh);window.addEventListener("offline",refresh);$("history-library-open")?.addEventListener("click",()=>open("library"));$("history-library-prep")?.addEventListener("click",()=>{if($("travel-prep-dialog")?.open)$("travel-prep-dialog").close();if($("options")?.open)$("options").close();open("library");});startAutomaticHistory();
 window.CASTLE_HISTORY_LIBRARY={savePublished,open,mountRelated,collect:()=>collect(window),gaps,syncPack,openSite:async(id,kind="castle")=>{await open("library");const key=kind+":"+String(id);if(byKey.has(key))await detail(key);else say("この地点の個別資料は歴史資料一覧から検索してください。");}};
})(function collect(w){
 const out=[],seen=new Set(),s=v=>typeof v==="string"?v.trim():"",arr=v=>Array.isArray(v)?v.map(x=>typeof x==="string"?x:s(x?.name)).filter(Boolean):s(v)?[s(v)]:[],uniq=a=>[...new Set(a.filter(Boolean))],url=v=>typeof v==="string"&&/^https:\/\/[^/\s?#]+(?:[/?#]|$)/i.test(v)?v:"",real=v=>s(v)&&!/(個別あらすじ未調査|個別の出来事・人物・年代はまだ確認|^未調査$|^未確認$|^未収録$)/.test(v);
 function add(list,kind){for(const c of list||[]){if(!c?.name||c.id==null)continue;const id=String(c.id),key=kind+":"+id;if(seen.has(key))continue;seen.add(key);const g=w.CASTLE_GUIDE_ADDITIONS?.[id]||{},r=w.CASTLE_RESEARCH?.[id]||{},hist=[g,r,c].filter(x=>real(x.history)),h=hist.find(x=>url(x.historySource))||hist[0]||{},t=[g,r,c].find(x=>Array.isArray(x.timeline)&&x.timeline.some(y=>Array.isArray(y)&&s(y[0])&&s(y[1])))||{};
 const qid=[c.positionQid,c.qid,id].find(v=>typeof v==="string"&&/^Q[1-9]\d*$/.test(v))||"";
 const loc=Number.isFinite(c.lat)&&Number.isFinite(c.lon)&&Math.abs(c.lat)<=90&&Math.abs(c.lon)<=180;
 out.push({id,key,kind,name:s(c.name),area:s(c.area)||"地域不明",address:s(g.address)||s(r.address)||s(c.address)||s(c.place),era:s(c.era)||s(g.era),designation:s(c.designation)||s(c.kind)||s(c.siteCategory),history:s(h.history),historySource:url(h.historySource),timeline:(t.timeline||[]).filter(x=>Array.isArray(x)&&s(x[0])&&s(x[1])),timelineSource:url(t.timelineSource)||url(t.historySource),people:uniq([...arr(c.owners),...arr(g.owners),...arr(r.owners),...arr(c.people)]),related:uniq([...arr(c.castles),...arr(c.aliases)]),highlights:s(g.highlights)||s(r.highlights)||s(c.highlights),exhibits:s(c.exhibits),visit:s(g.visitStatus)||s(r.route)||s(g.route),hours:s(c.hours)||s(r.hours)||s(g.hours),closed:s(c.closed)||s(r.closed)||s(g.closed),fee:s(c.fee)||s(r.fee)||s(g.fee),qid,lat:loc?c.lat:null,lon:loc?c.lon:null,checked:s(g.checked)||s(r.checked)||s(c.checked),sources:uniq([h.historySource,t.timelineSource,c.official,c.source,c.positionSource,g.historySource,g.accessSource,r.historySource,r.accessSource,...arr(c.sources)].map(url))});}}
 add(w.CASTLES,"castle");add(w.CASTLE_PREMIUM_DATA,"castle");add(w.CASTLE_DIRECTORY_DATA,"castle");add(w.CASTLE_BATTLE_DIRECTORY,"battle");add(w.CASTLE_HISTORIC_SPOTS,"historic");add(w.CASTLE_MUSEUMS,"museum");return out;
},function gaps(r){const a=[];if(r.kind==="museum"){if(!r.exhibits||/個別展示・公開条件/.test(r.exhibits))a.push("展示内容");if(!r.hours)a.push("開館時間");if(!r.closed)a.push("休館日");if(!r.fee)a.push("料金");}else{if(!r.history)a.push("個別歴史解説");else if(!r.historySource)a.push("歴史の出典");if(!r.timeline.length)a.push("個別年表");else if(!r.timelineSource)a.push("年表の出典");if(r.kind==="castle"&&!r.people.length)a.push("城主・関係人物");if(r.kind==="castle"&&!r.highlights)a.push("見どころ");if(!r.visit)a.push("訪問案内");}if(!r.sources.length)a.push("出典");if(r.lat===null)a.push("代表座標");return a;});
