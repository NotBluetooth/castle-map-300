'use strict';
(()=>{
const $=id=>document.getElementById(id),root=$('ai-trip-dialog'),ns='http://www.w3.org/2000/svg';
if(!root)return;
const STORE='castle.ai.trip.v1',MAX_MESSAGES=36,MAX_TRIPS=20;
const fresh=()=>({version:1,conditions:'',threads:[{id:'initial',title:'新しい相談',messages:[],plan:null,sources:[],checkedAt:''}],active:'initial'});
let state=fresh(),storageError=false;
try{const raw=localStorage.getItem(STORE);if(raw){const v=JSON.parse(raw);if(v.version!==1||!Array.isArray(v.threads)||!v.threads.length||!v.threads.some(t=>t.id===v.active)||!v.threads.every(t=>t&&Array.isArray(t.messages)&&t.messages.every(m=>m&&typeof m.text==='string')&&(!t.plan||Array.isArray(t.plan.days))))throw Error('invalid');state=v;}}catch{storageError=true;}
let tab='chat',controller=null,requestId=0,dayFilter='all',lastContext=null,progressTimer=null,deadlineTimer=null,progress=null,activeDraft='',freshSources=[],failedDraft='',failedMessage='';
const thread=()=>state.threads.find(t=>t.id===state.active);
const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
const btn=(text,fn,cls)=>{const b=node('button',text,cls);b.type='button';b.addEventListener('click',fn);return b;};
function save(){if(storageError){status('端末内の保存データを保護しています。書き込みできません。');return false;}try{localStorage.setItem(STORE,JSON.stringify(state));return true;}catch{status('保存容量が不足しています。現在の画面の内容は残っています。');return false;}}
function status(s){const p=$('ai-trip-status');p.textContent=s;p.hidden=!s;}
function paintProgress(){
 if(!progress)return;
 const elapsed=Math.floor((Date.now()-progress.start)/1000),stageElapsed=Math.floor((Date.now()-progress.last)/1000);
 $('ai-trip-progress-time').textContent=Math.floor(elapsed/60)+':'+String(elapsed%60).padStart(2,'0');
 $('ai-trip-progress-hint').textContent=stageElapsed>=30?'応答待ち・中止できます':(progress.meta.total?' '+Math.min(progress.meta.total,progress.meta.done||0)+' / '+progress.meta.total:progress.meta.pages?'参照 '+progress.meta.pages+' 件':'');
 $('ai-trip-progress').classList.toggle('ai-waiting',stageElapsed>=30);
}
function updateProgress(label,meta={}){
 if(!progress)return;
 progress.label=label;progress.meta=meta;progress.last=Date.now();if(Array.isArray(meta.sources)&&meta.sources.length){freshSources=meta.sources;renderResearch();}
 $('ai-trip-progress-label').textContent=label;
 paintProgress();
}
function startProgress(rid){
 stopProgress();status('');
 const now=Date.now();progress={start:now,last:now,meta:{}};
 $('ai-trip-progress').hidden=false;
 updateProgress('調査を開始しています',{stage:'prepare'});
 progressTimer=setInterval(()=>{if(rid===requestId)paintProgress();},1000);
 deadlineTimer=setTimeout(()=>{if(rid===requestId&&controller)cancel(true,'AIの応答が時間内に届きませんでした。もう一度送信できます。');},180000);
}
function renderResearch(){
 const p=$('ai-trip-research');p.replaceChildren();p.hidden=!freshSources.length&&!failedMessage;
 if(failedMessage){const warning=node('div',null,'ai-failure');warning.append(node('p',failedMessage));if(failedDraft)warning.append(btn('もう一度送信',()=>{const draft=failedDraft;failedDraft='';failedMessage='';switchTab('chat');send(draft);},'ai-retry'));p.append(warning);}
 if(freshSources.length){const details=sourceDetails(freshSources,freshSources[0].checkedAt);if(details){details.open=!!failedMessage;details.querySelector('summary').textContent='今回取得した情報 '+freshSources.length+'件';p.append(details);if(failedMessage)p.append(node('small','取得した資料は会話画面にも保存しました。','ai-excerpt-note'));}}
}
function clearResearch(){freshSources=[];failedMessage='';failedDraft='';renderResearch();}
function stopProgress(){
 if(progressTimer!==null)clearInterval(progressTimer);
 if(deadlineTimer!==null)clearTimeout(deadlineTimer);
 progressTimer=null;deadlineTimer=null;progress=null;
 $('ai-trip-progress').hidden=true;
}
function url(value){try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password?u.href:null;}catch{return null;}}
function link(title,href){const u=url(href);if(!u)return node('span',title);const a=node('a',title);a.href=u;a.target='_blank';a.rel='noopener noreferrer';return a;}
const available=()=>document.querySelector('meta[name="castle-ai-mode"]')?.content==='anonymous'&&typeof window.CASTLE_AI_ANON?.chat==='function';
const CONSENT_KEY='castle.ai.consent.anonymous.v1';
let consentForPage=false;
function hasAIConsent(){
 if(consentForPage)return true;
 try{if(localStorage.getItem(CONSENT_KEY)==='yes'){consentForPage=true;return true;}}catch{}
 let previous=false;
 try{previous=sessionStorage.getItem(CONSENT_KEY)==='yes';}catch{}
 if(!previous&&!confirm('相談内容・前提条件・関連地点の訪問状況をOVHcloudのGPT-OSS（120B・混雑時20B）へ、調査用検索語をExaへ送信します。個人情報を含めずに続けますか？（この端末では初回のみ）'))return false;
 consentForPage=true;
 try{localStorage.setItem(CONSENT_KEY,'yes');}catch{}
 try{sessionStorage.setItem(CONSENT_KEY,'yes');}catch{}
 return true;
}
const labels={walk:'徒歩',transit:'公共交通',bus:'バス',rail:'電車',car:'車',ferry:'船',other:'移動'};
function switchTab(t){tab=t;for(const b of root.querySelectorAll('[data-ai-tab]'))b.setAttribute(b.getAttribute('role')==='tab'?'aria-selected':'aria-pressed',String(b.dataset.aiTab===t));for(const p of root.querySelectorAll('[data-ai-panel]'))p.hidden=p.dataset.aiPanel!==t;if(t==='plan')renderPlan();if(t==='map')renderMap();if(t==='history')renderHistory();if(t==='conditions')$('ai-trip-conditions').value=state.conditions||'';}
function richText(value,sources=[]){
 const body=node('div',null,'ai-msg-body');
 const inline=(parent,text)=>{const pattern=/(\*\*[^*\n]+\*\*|\[\d{1,3}\]|【\d{1,3}】)/g;let at=0;for(const m of text.matchAll(pattern)){parent.append(document.createTextNode(text.slice(at,m.index)));const token=m[0],n=Number(token.match(/\d+/)?.[0]);if(token.startsWith('**'))parent.append(node('strong',token.slice(2,-2)));else if(sources[n-1]){const a=link(token,sources[n-1].url);a.className='ai-citation';parent.append(a);}else parent.append(document.createTextNode(token));at=m.index+token.length;}parent.append(document.createTextNode(text.slice(at)));};
 for(const raw of String(value||'').split('\n')){const line=raw.trim();if(!line)continue;const heading=/^#{1,4}\s+(.+)/.exec(line),bullet=/^[-*・]\s*(.+)/.exec(line);const p=node(heading?'h4':'p',null,bullet?'ai-bullet':'');inline(p,heading?heading[1]:bullet?bullet[1]:line);body.append(p);}
 return body;
}
function sourceDetails(sources,checkedAt){
 if(!sources?.length)return null;
 const d=node('details',null,'ai-sources');d.append(node('summary','参照したサイト '+sources.length+'件'));
 if(checkedAt)d.append(node('small','本文取得：'+formatTime(checkedAt)));
 sources.forEach((s,i)=>{const a=link((i+1)+'. '+(s.title||s.url),s.url);a.className='ai-source-link';d.append(a);if(s.publishedDate)d.append(node('small','公開：'+s.publishedDate.slice(0,10)));});return d;
}
function renderChat(scroll=true){
 const p=$('ai-trip-messages');p.replaceChildren();const t=thread();
 if(!t.messages.length){const w=node('div',null,'ai-welcome');w.append(node('h3','どこへ行きますか？'),node('p','行きたい場所や日程を伝えるだけ。'));
 for(const [s,q] of [['日帰り旅行','新宿駅から日帰りで城を巡りたい。'],['泊まりの旅行','2泊3日で城を巡る旅行を計画したい。'],['城の情報を調べる','城の営業時間・アクセス・料金を調べたい。']])w.append(btn(s+'  ›',()=>{$('ai-trip-input').value=q;resizeComposer();$('ai-trip-input').focus();},'ai-suggestion'));p.append(w);}
 let latest=-1;for(let i=t.messages.length-1;i>=0;i--)if(t.messages[i].role==='assistant'){latest=i;break;}
 for(const [i,m] of t.messages.entries()){
  const box=node('article',null,'ai-message ai-'+m.role);
  if(m.role==='user')box.append(node('div',m.text,'ai-msg-body'));else if(m.role==='research'){
   box.classList.add('ai-research-message');box.append(node('span','Web調査結果（AI未応答）','ai-msg-label'),node('p',m.text,'ai-answer-note'));
   for(const source of (Array.isArray(m.sources)?m.sources:[]).slice(0,6)){const card=node('div',null,'ai-research-card');card.append(link(source.title||source.url,source.url),node('p',source.excerpt||'本文へのリンクをご確認ください。'));box.append(card);}
   const d=sourceDetails(m.sources||[],m.checkedAt);if(d)box.append(d);
  }else{
   const sources=Array.isArray(m.sources)?m.sources:(i===latest&&Array.isArray(t.sources)?t.sources:[]);
   box.append(node('span','城巡りAI','ai-msg-label'),richText(m.text,sources));if(m.warning)box.append(node('p',m.warning,'ai-answer-note'));
   if(i===latest&&t.plan){const r=node('div',null,'ai-inline-actions ai-plan-shortcuts');r.append(btn('日程を見る',()=>switchTab('plan')),btn('地図を見る',()=>switchTab('map')));box.append(r);}
   const d=sourceDetails(sources,m.checkedAt||(i===latest?t.checkedAt:''));if(d)box.append(d);
  }p.append(box);
 }
 if(scroll)p.scrollTop=p.scrollHeight;
 $('ai-trip-thread-title').textContent=t.title||'新しい相談';
 $('ai-trip-send').disabled=!!controller||!available();
 $('ai-trip-config-note').hidden=!!available();
}
function formatTime(v){const d=new Date(v);return Number.isFinite(d.getTime())?d.toLocaleString('ja-JP',{timeZone:'Asia/Tokyo'}):'不明';}
function resizeComposer(){const f=$('ai-trip-input');f.style.height='auto';f.style.height=Math.min(f.scrollHeight,144)+'px';}
function renderHistory(){const p=$('ai-trip-history');p.replaceChildren();for(const t of state.threads){const row=node('div',null,'ai-history-row');const b=btn(t.title||'新しい相談',()=>{cancel();clearResearch();state.active=t.id;dayFilter='all';save();renderChat();switchTab('chat');});if(t.id===state.active)b.setAttribute('aria-current','true');row.append(b,btn('削除',()=>{if(!confirm('この会話と旅行計画を削除しますか？'))return;cancel();state.threads=state.threads.filter(x=>x.id!==t.id);if(!state.threads.length)state.threads=fresh().threads;if(state.active===t.id)state.active=state.threads[0].id;save();renderHistory();renderChat(false);},'ai-quiet'));p.append(row);}}
function newThread(){cancel();clearResearch();$('ai-trip-input').value='';resizeComposer();if(state.threads.length>=MAX_TRIPS){status('会話は20件まで保存できます。不要な会話を履歴から削除してください。');return;}const id=Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7);state.threads.unshift({id,title:'新しい相談',messages:[],plan:null,sources:[],checkedAt:''});state.active=id;dayFilter='all';save();switchTab('chat');renderChat();}
function renderPlan(){const p=$('ai-trip-plan');p.replaceChildren();const t=thread(),plan=t.plan;if(!plan){p.append(node('p','会話から旅行計画を作成してください。','ai-empty'));return;}
 p.append(node('h3',plan.title||'旅行計画'),node('small',(plan.days?.length||0)+'日間 ・ 調査 '+formatTime(t.checkedAt)),node('p',plan.summary||''));
 const top=node('div',null,'ai-inline-actions ai-plan-shortcuts');top.append(btn('地図を見る',()=>switchTab('map')),btn('最新情報を確認',()=>{switchTab('chat');send('現在の旅行計画を最新情報で再確認して。変更が必要な箇所だけ修正して。');}));p.append(top);
 p.append(node('small','時刻は予定を含みます。未確認の交通・営業情報は要確認。'));
 if(plan.warnings?.length){const d=node('details',null,'ai-checks ai-warning');d.open=true;d.append(node('summary','要確認 '+plan.warnings.length+'件'));for(const w of plan.warnings)d.append(node('p',w));p.append(d);}
 for(const day of plan.days||[]){const card=node('section',null,'ai-day');card.append(node('h4',[day.label,day.date].filter(Boolean).join('　')||'日程'));for(const item of day.items||[]){const row=node('div',null,'ai-item');row.append(node('span',item.time||'未確認','ai-time'));const body=node('div');body.append(node('strong',item.title),richText(item.detail||'',t.sources||[]));if(item.sourceIds?.length){const links=node('div',null,'ai-inline-actions ai-item-sources');for(const i of item.sourceIds){const s=t.sources?.[i-1];if(s)links.append(link('出典 '+i,s.url));}body.append(links);}row.append(body);card.append(row);}p.append(card);}
 if(Array.isArray(plan.checks)){const d=node('details',null,'ai-checks');d.append(node('summary','旅行前の確認事項'));for(const c of plan.checks)d.append(node('strong',c.label),node('p',c.detail));p.append(d);}const actions=node('div',null,'ai-inline-actions');actions.append(btn('計画を書き出す',()=>exportPlan()));p.append(actions);}
function exportPlan(){const t=thread();if(!t.plan)return;const a=document.createElement('a'),u=URL.createObjectURL(new Blob([JSON.stringify({plan:t.plan,sources:t.sources,checkedAt:t.checkedAt},null,2)],{type:'application/json'}));a.href=u;a.download='castle-ai-trip.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}
const svg=(tag,attrs)=>{const n=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs||{}))n.setAttribute(k,String(v));return n;};
function validCoord(p){return p&&Number.isFinite(p.lat)&&Number.isFinite(p.lon)&&Math.abs(p.lat)<=85&&Math.abs(p.lon)<=180;}
function renderMap(){const p=$('ai-trip-map'),sel=$('ai-trip-map-day');p.replaceChildren();const plan=thread().plan,days=plan?.days||[];sel.replaceChildren(new Option('全日程','all'),...days.map((d,i)=>new Option(d.label||d.date||('第'+(i+1)+'日'),String(i))));if(dayFilter!=='all'&&!days[Number(dayFilter)])dayFilter='all';sel.value=dayFilter;
 const selected=dayFilter==='all'?days:[days[Number(dayFilter)]].filter(Boolean),items=selected.flatMap(d=>d.items||[]),points=items.filter(x=>validCoord(x.point));
 if(!points.length){p.append(node('p','位置が確認できた地点がまだありません。','ai-empty'));return;}
 const map=svg('svg',{viewBox:'0 0 700 420',role:'img','aria-label':'旅行のルートイメージ'});const W=700,H=420,M=46;const merc=(lon,lat)=>[(lon+180)/360,(1-Math.log(Math.tan(lat*Math.PI/180)+1/Math.cos(lat*Math.PI/180))/Math.PI)/2];
 const coords=points.map(x=>merc(x.point.lon,x.point.lat)),routePoints=points.flatMap(x=>Array.isArray(x.route?.geometry)?x.route.geometry.filter(c=>Array.isArray(c)&&c.length===2&&validCoord({lon:c[0],lat:c[1]})).map(c=>merc(c[0],c[1])):[]),all=coords.concat(routePoints);
 let minX=Math.min(...all.map(c=>c[0])),maxX=Math.max(...all.map(c=>c[0])),minY=Math.min(...all.map(c=>c[1])),maxY=Math.max(...all.map(c=>c[1]));const spanX=Math.max(maxX-minX,.0008),spanY=Math.max(maxY-minY,.0008),scale=Math.min((W-M*2)/spanX,(H-M*2)/spanY),cx=(minX+maxX)/2,cy=(minY+maxY)/2,xy=c=>[W/2+(c[0]-cx)*scale,H/2+(c[1]-cy)*scale];
 map.append(svg('rect',{width:W,height:H,fill:'#eef3ed'}));
 // GSI standard map: fetch only visible tiles, cap count; schematic line remains visible offline.
 const z=Math.max(2,Math.min(17,Math.floor(Math.log2(scale/256)))),n=2**z,px=scale/n,x0=Math.max(0,Math.floor((cx-W/2/scale)*n)),x1=Math.min(n-1,Math.floor((cx+W/2/scale)*n)),y0=Math.max(0,Math.floor((cy-H/2/scale)*n)),y1=Math.min(n-1,Math.floor((cy+H/2/scale)*n));
 if((x1-x0+1)*(y1-y0+1)<=35){for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++){const pos=xy([x/n,y/n]);map.append(svg('image',{x:pos[0],y:pos[1],width:px+.5,height:px+.5,href:'https://cyberjapandata.gsi.go.jp/xyz/std/'+z+'/'+x+'/'+y+'.png'}));}}
 let prev=null;const colors={walk:'#198052',rail:'#2765b4',transit:'#2765b4',bus:'#b46816',car:'#6753a1',ferry:'#1685a1',other:'#626a73'};
 for(const [i,x] of points.entries()){const here=xy(coords[i]);if(prev){const r=x.route,geo=Array.isArray(r?.geometry)&&r.geometry.length>1?r.geometry.filter(c=>Array.isArray(c)&&c.length===2&&validCoord({lon:c[0],lat:c[1]})):[];const actual=geo.length>1&&r.verified===true;const path=actual?geo.map(c=>xy(merc(c[0],c[1])).join(',')).join(' '):[prev,here].map(c=>c.join(',')).join(' ');map.append(svg('polyline',{points:path,fill:'none',stroke:colors[x.mode]||colors.other,'stroke-width':actual?4:2.8,'stroke-linecap':'round','stroke-linejoin':'round',...(actual?{}:{'stroke-dasharray':'8 6'})}));}prev=here;}
 points.forEach((x,i)=>{const [a,b]=xy(coords[i]);map.append(svg('circle',{cx:a,cy:b,r:12,fill:'#175c50',stroke:'white','stroke-width':2}));const t=svg('text',{x:a,y:b+4,'text-anchor':'middle','font-size':12,fill:'white','font-weight':700});t.textContent=i+1;map.append(t);});
 p.append(map,node('small','地図：国土地理院　実線＝取得した経路　破線＝位置関係のみ（道順ではありません）','ai-map-note'));p.append(link('地理院地図の出典','https://maps.gsi.go.jp/development/ichiran.html'));
 points.forEach((x,i)=>{const row=node('div',null,'ai-map-stop');row.append(node('strong',(i+1)+'  '+x.title),node('small',i?labels[x.mode]||'移動':'出発・訪問'));if(i){const from=points[i-1].point,to=x.point,mode=x.mode==='walk'?'w':x.mode==='car'?'d':'r';const href='https://maps.apple.com/?saddr='+encodeURIComponent(from.lat+','+from.lon)+'&daddr='+encodeURIComponent(to.lat+','+to.lon)+'&dirflg='+mode;row.append(link('Appleマップで道順',href));if(x.route?.verified)row.append(node('small',Math.round(x.route.minutes)+'分・約'+(x.route.metres/1000).toFixed(1)+'km'));else row.append(node('small','経路未確認'));}p.append(row);});}
function cancel(restore=false,message='中止しました。もう一度送信できます。'){
 const draft=activeDraft,ac=controller;
 if(ac){controller=null;requestId++;ac.abort();}
 activeDraft='';stopProgress();
 if(restore&&ac){failedDraft=draft;failedMessage=message;if(draft&&!$('ai-trip-input').value)$('ai-trip-input').value=draft;resizeComposer();renderResearch();}
 else clearResearch();
 try{renderChat(false);}catch{}
 status(restore&&ac&&tab!=='chat'?message:'');
}
async function send(explicit){
 if(controller)return;
 const field=$('ai-trip-input'),text=String(explicit||field.value||'').trim();if(!text){field.focus();return;}
 if(text.length>1800){status('1回の入力は1,800文字までです。');return;}
 if(!available()){status('AIを起動できません。アプリ本体を更新してください。');return;}
 if(!navigator.onLine){status('オフラインです。接続を確認してください。');return;}
 if(!hasAIConsent())return;
 const t=thread(),rid=++requestId,ac=new AbortController();controller=ac;activeDraft=text;
 try{
  clearResearch();startProgress(rid);$('ai-trip-send').disabled=true;await new Promise(resolve=>setTimeout(resolve,0));if(rid!==requestId||ac.signal.aborted)return;
  // Protect every preflight operation. A catalogue/storage failure must not lock Send.
  let ctx={},catalogueAvailable=true;
  try{
   const priorIds=(t.plan?.days||[]).flatMap(d=>(d.items||[]).map(x=>x.catalogId)).filter(Boolean);
   if(typeof window.CASTLE_AI_CONTEXT!=='function')throw Error('catalogue unavailable');
   ctx=window.CASTLE_AI_CONTEXT(text+' '+(state.conditions||'')+' '+t.messages.filter(m=>m.role!=='research').slice(-6).map(m=>m.text).join(' '),{focus:text,priorIds})||{};
   if(!Array.isArray(ctx.catalog))throw Error('catalogue unavailable');
  }catch(e){catalogueAvailable=false;ctx={catalog:[],visited:[]};console.warn('Castle AI catalogue unavailable',e);}
  lastContext=ctx;const payload={message:text,conditions:String(state.conditions||'').slice(0,4000),history:t.messages.filter(m=>m.role==='user'||m.role==='assistant').slice(-12).map(m=>({role:m.role,text:String(m.text||'').slice(0,3500)})),plan:t.plan,catalog:ctx.catalog||[],visited:ctx.visited||[],catalogueAvailable,date:new Date().toISOString()};
  if(t.messages[t.messages.length-1]?.role==='research'&&t.messages[t.messages.length-1]?.question===text)t.messages.pop();
  if(t.messages[t.messages.length-1]?.role!=='user'||t.messages[t.messages.length-1]?.text!==text)t.messages.push({role:'user',text});
  t.messages=t.messages.slice(-MAX_MESSAGES);if(t.title==='新しい相談')t.title=text.slice(0,35);
  if(!explicit||field.value.trim()===text)field.value='';resizeComposer();save();renderChat();
  const j=await window.CASTLE_AI_ANON.chat(payload,{signal:ac.signal,onStatus:(label,meta)=>{if(rid===requestId)updateProgress(label,meta);}});
  if(rid!==requestId)return;
  if(!j||typeof j.answer!=='string'||!j.research?.freshRequested||!j.sources?.length)throw Error('最新のWeb本文に基づく回答を確認できませんでした。');
  const warning=[j.warning||'',!catalogueAvailable?'端末の城・訪問記録を読み取れませんでした。訪問状況は未確認です。':''].filter(Boolean).join(' ');
  t.messages.push({role:'assistant',text:j.answer.slice(0,14000),warning,sources:j.sources,checkedAt:j.checkedAt||''});
  t.messages=t.messages.slice(-MAX_MESSAGES);
  if(j.plan&&Array.isArray(j.plan.days)){t.plan=j.plan;dayFilter='all';t.sources=j.sources;t.checkedAt=j.checkedAt;}
  else if(!t.plan){t.sources=j.sources;t.checkedAt=j.checkedAt;}
  clearResearch();if(save())status('');
 }catch(e){
  if(rid!==requestId)return;
  failedDraft=text;failedMessage=ac.signal.aborted?'通信を中止しました。':String(e?.message||'通信に失敗しました。');
  if(!ac.signal.aborted&&freshSources.length&&t.messages[t.messages.length-1]?.role==='user'){
   // Research-only results are saved separately, never treated as model answers or itineraries.
   t.messages.push({role:'research',question:text,text:'AIに接続できなかったため、今回取得したWeb本文の抜粋を表示しています。営業日・適用日などは原文をご確認ください。日程は変更していません。',sources:freshSources.slice(0,9),checkedAt:freshSources[0]?.checkedAt||new Date().toISOString()});
   t.messages=t.messages.slice(-MAX_MESSAGES);save();
  }
  if(!field.value)field.value=text;resizeComposer();renderResearch();status('');
 }finally{
  if(rid===requestId){controller=null;activeDraft='';stopProgress();$('ai-trip-send').disabled=!available();
   try{renderChat();if(tab==='plan')renderPlan();if(tab==='map')renderMap();if(tab==='chat'&&!failedMessage){const p=$('ai-trip-messages'),last=p.querySelector('.ai-assistant:last-of-type');if(last&&p.lastElementChild===last)p.scrollTop=last.offsetTop;}}catch(e){console.warn('Castle AI render',e);status('画面の表示を更新できませんでした。会話履歴を開き直してください。');}
  }
 }
}
for(const b of root.querySelectorAll('[data-ai-tab]'))b.addEventListener('click',()=>switchTab(b.dataset.aiTab));
$('ai-trip-launch').addEventListener('click',()=>{if(root.open)return;root.show();renderChat(false);switchTab('chat');resizeComposer();});
$('ai-trip-new').addEventListener('click',newThread);$('ai-trip-stop').addEventListener('click',()=>cancel(true));$('ai-trip-form').addEventListener('submit',e=>{e.preventDefault();send();});
$('ai-trip-save-conditions').addEventListener('click',()=>{state.conditions=$('ai-trip-conditions').value.slice(0,4000);if(save())status('前提条件を保存しました。');});
$('ai-trip-map-day').addEventListener('change',e=>{dayFilter=e.target.value;renderMap();});
$('ai-trip-input').addEventListener('input',resizeComposer);
$('ai-trip-input').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing&&e.keyCode!==229&&!e.shiftKey&&(e.metaKey||e.ctrlKey||matchMedia('(pointer:fine)').matches)){e.preventDefault();send();}});
window.addEventListener('offline',()=>{if(controller)cancel(true,'通信が切断されました。接続を確認してください。');});
root.addEventListener('close',()=>{if(controller)cancel();});
window.CASTLE_AI_TRIP={addPlace(c){if(!c?.name)return;$('primary-ai').click();switchTab('chat');const field=$('ai-trip-input');field.value+=(field.value?'、':'')+c.name;field.focus();}};
renderChat(false);
})();
