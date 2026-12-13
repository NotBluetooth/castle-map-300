/* Local collection engine. No network, server identity, or external assets. */
(function(root){
'use strict';
const validId=id=>typeof id==='string'&&/^[a-z0-9-]{1,80}$/.test(id);
const integer=v=>Number.isSafeInteger(v)&&v>=0;
const tiers=['bronze','silver','gold','crystal','legend'];
const tierName={bronze:'銅',silver:'銀',gold:'金',crystal:'水晶',legend:'伝説'};
const dateText=t=>new Date(t).toLocaleDateString('ja-JP');
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function create(storage,namespace,defs,clock=Date.now){
 if(!Array.isArray(defs)||defs.some(d=>!validId(d.id)||!integer(d.target)||d.target===0||!tiers.includes(d.tier)||typeof d.metric!=='string')||new Set(defs.map(d=>d.id)).size!==defs.length)throw Error('invalid trophy catalogue');
 const ids=new Set(defs.map(d=>d.id)),prefix=namespace+':',key=id=>prefix+'earned:'+id,showKey=prefix+'display';
 function get(k){try{return storage.getItem(k)}catch{return null}}
 function set(k,v){try{storage.setItem(k,v);return storage.getItem(k)===v}catch{return false}}
 function remove(k){try{storage.removeItem(k);return storage.getItem(k)===null}catch{return false}}
 function readDate(id){try{const v=JSON.parse(get(key(id)));return v&&integer(v.at)&&v.at<=8640000000000000?v.at:null}catch{return null}}
 function saveDate(id){const previous=readDate(id);if(previous!==null)return {ok:true,fresh:false,at:previous};const at=clock();if(!integer(at)||at>8640000000000000)return {ok:false};return {ok:set(key(id),JSON.stringify({at})),fresh:true,at}}
 function display(){try{const v=JSON.parse(get(showKey));return Array.isArray(v)?[...new Set(v.filter(id=>ids.has(id)))].slice(0,3):[]}catch{return []}}
 function rows(metrics={},options={}){
  const featured=new Set(display());return defs.map(d=>{const raw=metrics[d.metric],value=integer(raw)?Math.min(raw,d.target):0,at=readDate(d.id),earned=d.derived?value>=d.target:at!==null;return {...d,value:d.derived?value:earned?d.target:value,earned,at:earned?at:null,featured:earned&&featured.has(d.id)}})
 }
 function evaluate(metrics,{derived=false,quiet=false}={}){
  const fresh=[],revoked=[];let failed=false;
  const featured=display(),locked=new Set();
  for(const d of defs){
   if(!!d.derived!==derived||!integer(metrics?.[d.metric]))continue;
   if(metrics[d.metric]<d.target){
    // Derived awards are projections of current verified records, not permanent unlocks.
    if(derived){locked.add(d.id);const hadDate=get(key(d.id))!==null;if(hadDate||featured.includes(d.id))revoked.push(d);if(hadDate&&!remove(key(d.id)))failed=true;}
    continue;
   }
   const a=saveDate(d.id);if(!a.ok){failed=true;continue}if(a.fresh&&!quiet)fresh.push({...d,at:a.at});
  }
  if(derived&&featured.some(id=>locked.has(id))&&!set(showKey,JSON.stringify(featured.filter(id=>!locked.has(id)))))failed=true;
  return {fresh,revoked,failed};
 }
 function toggle(id,metrics={}){
  if(!rows(metrics).some(d=>d.id===id&&d.earned))return {ok:false,reason:'未獲得の記念品は飾れません。'};
  const old=display().filter(i=>rows(metrics).some(d=>d.id===i&&d.earned));
  if(!old.includes(id)&&old.length>=3)return {ok:false,reason:'展示は3個までです。'};
  const next=old.includes(id)?old.filter(i=>i!==id):[...old,id];
  return set(showKey,JSON.stringify(next))?{ok:true}:{ok:false,reason:'端末に保存できません。'};
 }
 return {rows,evaluate,display,toggle,defs};
}
function local(namespace,defs){let storage=null;try{storage=root.localStorage}catch{}return create(storage,namespace,defs)}
const shapes={
banner:"M24 92V10H76L66 30L76 50H24 M36 19H58 M36 32H58 M15 92H36",
helm:"M13 70Q13 25 50 17Q87 25 87 70L72 58L62 80H38L28 58Z M50 17V49 M15 42L5 23L37 37 M85 42L95 23L63 37 M39 55H61",
blossom:"M50 42C27 5 3 24 24 48C-1 62 23 91 44 68C51 100 86 84 72 61C104 47 87 16 62 36C70 7 35 4 50 42Z M50 43A8 8 0 1 0 50 59A8 8 0 1 0 50 43Z",
fan:"M50 86L8 27Q50 -2 92 27L50 86Z M50 86L25 18 M50 86V12 M50 86L75 18 M31 62Q50 53 69 62",
moon:"M73 12A40 40 0 1 0 86 76A34 34 0 1 1 73 12Z",
diamond:"M50 8L90 50L50 92L10 50Z M50 8V92 M10 50H90 M50 29L71 50L50 71L29 50Z",
wheel:"M50 12A38 38 0 1 0 50 88A38 38 0 1 0 50 12Z M50 28A22 22 0 1 0 50 72A22 22 0 1 0 50 28Z M50 12V28 M50 72V88 M12 50H28 M72 50H88 M23 23L34 34 M66 66L77 77 M23 77L34 66 M66 34L77 23",
coins:"M25 24A10 10 0 1 0 25 44A10 10 0 1 0 25 24Z M50 24A10 10 0 1 0 50 44A10 10 0 1 0 50 24Z M75 24A10 10 0 1 0 75 44A10 10 0 1 0 75 24Z M25 54A10 10 0 1 0 25 74A10 10 0 1 0 25 54Z M50 54A10 10 0 1 0 50 74A10 10 0 1 0 50 54Z M75 54A10 10 0 1 0 75 74A10 10 0 1 0 75 54Z",
triangle:"M50 10L91 82H9Z M50 10V58 M9 82L50 58L91 82 M27 50L73 50",
sword:"M18 15L29 18L76 66L66 76L18 29Z M17 83L81 19L85 8L71 12L12 71 M56 74L79 51 M26 57L47 78",
fort:"M50 8L63 33L91 37L71 57L76 85L50 72L24 85L29 57L9 37L37 33Z M50 31L65 51L50 70L35 51Z",
sun:"M50 26A24 24 0 1 0 50 74A24 24 0 1 0 50 26Z M50 8V19 M50 81V92 M8 50H19 M81 50H92 M20 20L29 29 M71 71L80 80 M20 80L29 71 M71 29L80 20",
gate:"M10 32H90L78 15H22Z M19 84V33 M81 84V33 M11 84H89 M34 84V56H66V84 M19 45H81",
mountain:"M5 85L35 25L50 50L65 14L95 85Z M25 44L35 25L47 45 M56 36L65 14L76 37 M5 85H95",
waves:"M10 62Q20 44 30 62T50 62T70 62T90 62 M10 80Q20 62 30 80T50 80T70 80T90 80 M29 42V27H21L50 9L79 27H71V42 M42 42V31H58V42",
compass:"M50 7A43 43 0 1 0 50 93A43 43 0 1 0 50 7Z M50 14L60 40L86 50L60 60L50 86L40 60L14 50L40 40Z M50 14V86 M14 50H86",

 crown:'M18 34L31 47L50 22L69 47L82 34L75 70H25Z M25 76H75V84H25Z',
 castle:'M14 80H86V88H14Z M24 76V61H18L50 42L82 61H76V76H57V64H43V76Z M28 43V35H21L50 14L79 35H72V43L50 30Z',
 crystal:'M50 8L81 40L65 88H35L19 40Z M50 8L50 88 M19 40H81',
 stone:'M12 50A38 38 0 1 0 88 50A38 38 0 1 0 12 50Z M24 48A26 17 0 1 0 76 48A26 17 0 1 0 24 48Z',
 rook:'M30 12H70L85 30L77 86H23L15 30Z M35 40H65 M50 29V70 M32 57H68',
 blocks:'M12 18H45V51H12Z M50 18H83V51H50Z M12 56H45V89H12Z M50 56H83V89H50Z',
 bomb:'M26 39A33 33 0 1 0 82 64A33 33 0 1 0 26 39Z M50 30L54 14L70 13L74 4 M72 17L86 14 M76 8L87 3',
 flask:'M39 9H61V42L81 76Q85 87 71 89H29Q15 87 19 76L39 42Z M31 67H69 M34 21H66',
 ball:'M15 50A35 35 0 1 0 85 50A35 35 0 1 0 15 50Z M31 33Q43 20 57 29',
 paddle:'M16 19H84V33H16Z M34 60A16 16 0 1 0 66 60A16 16 0 1 0 34 60Z M16 84H84V94H16Z',
 book:'M12 20H42L50 27L58 20H88V78H58L50 85L42 78H12Z M50 28V85 M22 35H39 M22 47H39 M61 35H78 M61 47H78',
 seal:'M50 9L63 21L80 19L83 36L94 50L83 64L80 81L63 79L50 91L37 79L20 81L17 64L6 50L17 36L20 19L37 21Z M26 50H74 M50 27V73',
 cup:'M27 16H73V38Q73 58 55 65V75H72V84H28V75H45V65Q27 58 27 38Z M27 24H13V38Q13 49 30 50 M73 24H87V38Q87 49 70 50'
};
function art(d,doc){const el=doc.createElement('span');el.className='tc-art';el.dataset.tier=d.tier;const ns='http://www.w3.org/2000/svg',svg=doc.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 100 100');svg.setAttribute('aria-hidden','true');const p=doc.createElementNS(ns,'path');p.setAttribute('d',shapes[d.shape]||shapes.cup);p.setAttribute('fill','none');p.setAttribute('stroke','currentColor');p.setAttribute('stroke-width','5');p.setAttribute('stroke-linejoin','round');p.setAttribute('stroke-linecap','round');svg.append(p);el.append(svg);return el}
function mount(parent,book,options={}){
 const doc=parent.ownerDocument,make=(tag,txt,cls)=>{const e=doc.createElement(tag);if(txt!==null&&txt!==undefined)e.textContent=txt;if(cls)e.className=cls;return e},button=(txt,fn,cls)=>{const e=make('button',txt,cls);e.type='button';e.onclick=fn;return e};
 const section=make('section',null,'tc-shelf'),heading=make('h2',options.title||'トロフィー展示室'),caption=make('p',options.caption||'この端末のプレイ実績です。全国ランキング・公式大会実績ではありません。','tc-muted'),total=make('strong',null,'tc-count'),controls=make('div',null,'tc-filters'),grid=make('div',null,'tc-grid'),notice=make('p','','tc-note');notice.setAttribute('role','status');
 const display=make('div',null,'tc-feature'),detail=make('section',null,'tc-detail');detail.hidden=true;detail.setAttribute('aria-label','記念品の詳細');
 let current='all',category='all',chosen=null,query='',page=0;const pageSize=60;
 function data(){try{return options.metrics?.()||{}}catch{return {}}}
 const filters=[['all','すべて'],['earned','獲得済み'],['locked','未獲得']];
 for(const [id,label] of filters){const b=button(label,()=>{current=id;page=0;render()});b.dataset.filter=id;controls.append(b)}
 const cats=make('select');cats.setAttribute('aria-label','種類');for(const value of ['all',...new Set(book.defs.map(d=>d.category))]){const o=make('option',value==='all'?'全種類':value);o.value=value;cats.append(o)}cats.onchange=()=>{category=cats.value;page=0;render()};controls.append(cats);const search=make('input');search.type='search';search.placeholder='記念章を検索';search.setAttribute('aria-label','記念章を検索');search.oninput=()=>{query=search.value.trim().normalize('NFKC').toLowerCase();page=0;render()};controls.append(search);const pager=make('div',null,'tc-filters');
 section.append(heading,caption,total,display,controls,notice,grid,pager,detail);parent.append(section);
 function show(id,focus=true){const metrics=data(),d=book.rows(metrics).find(d=>d.id===id);if(!d)return;chosen=id;detail.hidden=false;detail.replaceChildren();const title=make('h3',d.hidden&&!d.earned?'？？？':d.name);const back=button('詳細を閉じる',()=>{detail.hidden=true;chosen=null;grid.querySelector('[data-id="'+id+'"]')?.focus()});detail.append(title,back);
 if(d.earned){const preview=make('div',null,'tc-preview'),figure=art(d,doc);preview.append(figure);const label=make('label','鑑賞角度 '),range=make('input');range.type='range';range.min='0';range.max='360';range.step='5';range.value='0';range.oninput=()=>{figure.style.transform='rotateY('+Number(range.value)+'deg)'};label.append(range);detail.append(preview,label,make('p','認定日：'+(d.at===null?'未保存':dateText(d.at))+' ／ 端末内記念品'));
 }else detail.append(make('p','未獲得'));
 detail.append(make('p',d.hidden&&!d.earned?'条件は獲得するまで非公開です。':d.description),make('p',d.hidden&&!d.earned?'':d.value+' / '+d.target));
 if(d.earned)detail.append(button(d.featured?'展示から外す':'プロフィール・棚に飾る',()=>{const r=book.toggle(id,data());notice.textContent=r.ok?'展示を更新しました。':r.reason;render(false);show(id,false)}));
 if(focus){detail.scrollIntoView?.({block:'nearest',behavior:'auto'});back.focus()}
 }
 function tile(d){const tile=button('',()=>show(d.id),'tc-tile');tile.dataset.id=d.id;tile.dataset.locked=String(!d.earned);tile.append(art(d,doc),make('strong',d.hidden&&!d.earned?'？？？':d.name),make('small',d.earned?tierName[d.tier]+'・獲得済み':d.hidden?'条件非公開':d.value+' / '+d.target));return tile}
 function render(restore=true){
 const rows=book.rows(data()),earned=rows.filter(d=>d.earned);total.textContent=earned.length+' / '+rows.length+' 種類';display.replaceChildren(make('h3','展示中（最大3個）'));const featured=earned.filter(d=>d.featured);if(featured.length){const row=make('div',null,'tc-feature-row');for(const d of featured)row.append(tile(d));display.append(row)}else display.append(make('p','獲得済みの記念品を選んで飾れます。','tc-muted'));for(const b of controls.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.filter===current));
 const shown=rows.filter(d=>(category==='all'||category===d.category)&&(current==='all'||(current==='earned')===d.earned)&&(!query||(d.hidden&&!d.earned?'？？？':d.name+' '+d.description+' '+d.category).normalize('NFKC').toLowerCase().includes(query)));const pages=Math.max(1,Math.ceil(shown.length/pageSize));page=Math.min(page,pages-1);grid.replaceChildren(...shown.slice(page*pageSize,(page+1)*pageSize).map(tile));pager.replaceChildren();if(pages>1){const prev=button('前へ',()=>{page--;render()});prev.disabled=page===0;const next=button('次へ',()=>{page++;render()});next.disabled=page>=pages-1;pager.append(prev,make('span',(page+1)+' / '+pages+' ページ・'+shown.length+'種類'),next);}if(!shown.length)grid.append(make('p','該当する記念品はありません。','tc-muted'));if(restore&&chosen)show(chosen,false)
 }
 render();return {render,section,notice,show};
}
function announce(target,result,motion=true){if(!target||!result)return;target.hidden=!result.fresh.length&&!result.failed;target.textContent=result.fresh.length?'新しい記念品：'+result.fresh.map(d=>d.name).join('・')+(result.failed?'（一部保存失敗）':''):result.failed?'記念品を保存できません。':'';target.classList.toggle('tc-unlock',!!motion&&result.fresh.length>0)}
// Acknowledgement is explicit; record-derived medals can be revoked when their conditions cease to hold.
let celebration=null;
function celebrate(result,{motion=true,sound}={}){
 const awards=(result?.fresh||[]).filter(d=>validId(d.id)&&tiers.includes(d.tier)&&typeof d.name==='string');
 if(!awards.length||typeof root.document==='undefined')return false;
 const doc=root.document,make=(tag,text,cls)=>{const n=doc.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
 if(!celebration||!celebration.dialog.isConnected){
  const dialog=make('dialog',null,'tc-celebration');dialog.setAttribute('aria-labelledby','tc-celebration-title');
  const panel=make('section',null,'tc-celebration-panel'),eyebrow=make('p','城巡り記念章','tc-celebration-kicker'),heading=make('h2','記念章獲得！');heading.id='tc-celebration-title';
  const body=make('div',null,'tc-celebration-awards'),progress=make('p','','tc-celebration-count'),done=make('button','受け取る','tc-celebration-done');
  done.type='button';done.onclick=()=>dialog.close();
  panel.append(eyebrow,heading,body,progress,done);dialog.append(panel);doc.body.append(dialog);
  celebration={dialog,body,progress,done,items:new Map()};
  dialog.addEventListener('close',()=>{celebration.items.clear();body.replaceChildren();});
 }
 const c=celebration;
 for(const d of awards)c.items.set(d.id,d);
 c.dialog.dataset.motion=String(!!motion);c.body.replaceChildren();
 for(const d of c.items.values()){
  const row=make('article',null,'tc-celebration-award');row.dataset.tier=d.tier;row.dataset.id=d.id;
  const stage=make('div',null,'tc-celebration-stage'),rays=make('div',null,'tc-celebration-rays');rays.setAttribute('aria-hidden','true');
  for(let i=0;i<12;i++){const ray=make('i');ray.style.setProperty('--angle',(i*30)+'deg');rays.append(ray);}
  stage.append(rays,art(d,doc));row.append(stage,make('small',tierName[d.tier]+'の記念章','tc-celebration-tier'),make('h3',d.name),make('p',d.description||''));c.body.append(row);
 }
 c.progress.textContent=c.items.size+'個の記念章を獲得しました。展示室に保存済みです。';
 try{if(!c.dialog.open){c.dialog.showModal();c.done.focus({preventScroll:true});}sound?.();return true;}catch{return false;}
}
function reconcileCelebration(earnedIds){
 const c=celebration;if(!c)return;
 const allowed=new Set(earnedIds);for(const id of c.items.keys())if(!allowed.has(id))c.items.delete(id);
 for(const row of c.body.children)if(!allowed.has(row.dataset.id))row.hidden=true;
 if(!c.items.size){if(c.dialog.open)c.dialog.close();c.body.replaceChildren();}
 else c.progress.textContent=c.items.size+'個の記念章を獲得しました。展示室に保存済みです。';
}
root.TrophyCollection=Object.freeze({create,local,mount,announce,celebrate,reconcileCelebration});
})(typeof window==='undefined'?globalThis:window);
