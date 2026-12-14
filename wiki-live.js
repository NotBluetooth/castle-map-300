'use strict';
/* Rights-checked photos load on the selected site; text references stay opt-in. No GPS or API key. */
(()=>{
const WP={ja:'https://ja.wikipedia.org',en:'https://en.wikipedia.org'}, WD='https://www.wikidata.org', COMMONS='https://commons.wikimedia.org';
const LICENSE='https://creativecommons.org/licenses/by-sa/4.0/';
const cache=new Map(), selection=new Map(), active=new WeakMap();
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
const clean=(str)=>{const raw=String(str||'').replace(/<br\s*\/?\s*>/gi,' ').replace(/<[^>]*>/g,' ');const t=document.createElement('textarea');t.innerHTML=raw.replace(/</g,'&lt;');return t.value.replace(/\s+/g,' ').trim();};
const normalized=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[\s・’'\-]/g,'');
function secure(url,hosts){try{const u=new URL(url);return u.protocol==='https:'&&hosts.includes(u.hostname)&&!u.username&&!u.password&&!u.port?u.href:null;}catch{return null;}}

// External images arrive only through verified publisher packs. Never request them directly from a visitor's device.
const EXTERNAL_PHOTO_PAGES=['jpsearch.go.jp','www.metmuseum.org','metmuseum.org','www.europeana.eu','www.flickr.com','flickr.com'];
function externalPhotoSource(f){
 const pairs={ndl:[['dl.ndl.go.jp','www.dl.ndl.go.jp'],['jpsearch.go.jp']],met:[['images.metmuseum.org'],['www.metmuseum.org','metmuseum.org']],europeana:[['gallica.bnf.fr','dams.llgc.org.uk','iiif.wellcomecollection.org'],['www.europeana.eu']],flickr:[['live.staticflickr.com'],['www.flickr.com','flickr.com']]};
 if(!Object.prototype.hasOwnProperty.call(pairs,f.source))return false;
 const [imageHosts,pageHosts]=pairs[f.source],src=secure(f.src,imageHosts),page=secure(f.page,pageHosts);
 if(!src||!page)return false;
 const s=new URL(src),p=new URL(page);
 if(f.source==='ndl'){const m=p.pathname.match(/^\/item\/dignl-(\d+)$/);return !!m&&s.pathname.startsWith('/api/iiif/'+m[1]+'/')&&/\/R\d+\/full\/[^/]+\/0\/(?:default|native)\.jpe?g$/i.test(s.pathname)&&/^(CC0 1\.0|PDM 1\.0)$/.test(f.license);}
 if(f.source==='met')return /^\/CRDImages\//.test(s.pathname)&&/^\/art\/collection\/search\/\d+\/?$/.test(p.pathname)&&f.license==='CC0 1.0';
 if(f.source==='europeana')return /^\/iiif\//.test(s.pathname)&&/\/full\/[^/]+\/0\/(?:default|native)\.jpe?g$/i.test(s.pathname)&&/^\/item\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(p.pathname);
 const id=p.pathname.match(/^\/photos\/[^/]+\/(\d+)\/?$/)?.[1];return !!id&&new RegExp('^/\\d+/'+id+'_[a-f0-9]+_z\\.jpg$','i').test(s.pathname);
}

function link(label,url,hosts=[...Object.values(WP).map(u=>new URL(u).hostname),'commons.wikimedia.org','creativecommons.org','www.wikidata.org',...EXTERNAL_PHOTO_PAGES]){const href=secure(url,hosts);if(!href)return null;const a=el('a',label);a.href=href;a.target='_blank';a.rel='noopener noreferrer';return a;}
function addLink(root,label,url,hosts){const a=link(label,url,hosts);if(a)root.append(a);return a;}
function btn(text,fn){const b=el('button',text,'wiki-btn');b.type='button';b.onclick=fn;return b;}
function note(root,text){root.append(el('p',text,'guide-note'));}
function onlineKnown(){const n=navigator.connection||navigator.mozConnection||navigator.webkitConnection;return navigator.onLine!==false&&(n?.type==='wifi'||n?.type==='ethernet')&&!n?.saveData;}
// A shared bounded queue for Wikimedia metadata, article text and image bytes.
const MEDIA_LIMIT=3,API_LIMIT=1,IMAGE_LIMIT=2,mediaQueue=[];
const MEDIA_COOLDOWN_KEY='castle-map:photo-provider-pause-v1',bulkPhotoPauseListeners=new Set();
function readMediaCooldown(){try{const n=Number(localStorage.getItem(MEDIA_COOLDOWN_KEY));return Number.isFinite(n)&&n>Date.now()?n:0;}catch{return 0;}}
let mediaRunning=0,apiRunning=0,imageRunning=0,mediaPauseUntil=readMediaCooldown(),apiNext=0,mediaTimer=null;
const mediaStats={api:0,image:0,bytes:0,merged:0,apiFinished:0,imageFinished:0,failures:0,lastFinished:0,lastError:''};
const reservations=[],foregroundMedia=new WeakSet();
function mediaPause(response){const header=response?.headers?.get?.('retry-after'),seconds=Number(header),date=Date.parse(header||'');mediaPauseUntil=Math.max(mediaPauseUntil,Date.now()+15000,header&&Number.isFinite(seconds)?Date.now()+seconds*1000:0,Number.isFinite(date)?date:0);for(const listener of [...bulkPhotoPauseListeners])listener();pumpMedia();}
function runMediaSlot(job,timeout=45000){
 return new Promise((resolve,reject)=>{const ctl=new AbortController();let done=false,timer=null;
  const finish=(fn,v)=>{if(done)return;done=true;clearTimeout(timer);job.signal?.removeEventListener('abort',cancel);ctl.abort();fn(v);};
  const cancel=()=>finish(reject,Error('Cancelled'));if(job.signal?.aborted){cancel();return;}
  job.signal?.addEventListener('abort',cancel,{once:true});timer=setTimeout(()=>finish(reject,Error('Media request timeout')),timeout);
  Promise.resolve().then(()=>{if(done)throw Error('Cancelled');return job.run(ctl.signal)}).then(v=>finish(resolve,v),e=>finish(reject,e));
 });
}
function pumpMedia(){
 if(mediaTimer!==null){clearTimeout(mediaTimer);mediaTimer=null;}
 const now=Date.now();
 for(let i=mediaQueue.length-1;i>=0;i--){const j=mediaQueue[i];if(j.signal?.aborted||mediaPauseUntil-now>120000){mediaQueue.splice(i,1);j.signal?.removeEventListener?.('abort',j.cancel);j.reject(Error(j.signal?.aborted?'Cancelled':'429: Wikimedia の再取得待ち'));}}
 if(now<mediaPauseUntil){if(mediaQueue.length)mediaTimer=setTimeout(()=>{mediaTimer=null;pumpMedia();},Math.max(1,mediaPauseUntil-now));return;}
 while(reservations.length&&reservations[0].at+10000<=now)reservations.shift();
 let wake=Infinity;
 while(mediaRunning<MEDIA_LIMIT&&mediaQueue.length){
  const used=reservations.reduce((n,r)=>n+r.bytes,0);
  const eligible=j=>{if(j.kind==='api'){if(apiRunning>=API_LIMIT)return false;if(now<apiNext){wake=Math.min(wake,apiNext);return false;}return true;}if(imageRunning>=IMAGE_LIMIT)return false;if(used+j.bytes>28000000){wake=Math.min(wake,(reservations[0]?.at||now)+10000);return false;}return true;};
  let ix=mediaQueue.findIndex(j=>j.signal&&foregroundMedia.has(j.signal)&&eligible(j));if(ix<0)ix=mediaQueue.findIndex(eligible);
  if(ix<0)break;
  const j=mediaQueue.splice(ix,1)[0],start=Date.now();j.signal?.removeEventListener?.('abort',j.cancel);mediaRunning++;let reservation=null;
  if(j.kind==='api'){apiRunning++;apiNext=start+220;mediaStats.api++;}
  else{imageRunning++;mediaStats.image++;reservation={at:start,bytes:j.bytes};reservations.push(reservation);}
  runMediaSlot(j).then(j.resolve,e=>{mediaStats.failures++;mediaStats.lastError=String(e?.message||e).slice(0,120);j.reject(e);}).finally(()=>{if(j.kind==='api')mediaStats.apiFinished++;else mediaStats.imageFinished++;mediaStats.lastFinished=Date.now();mediaRunning--;if(j.kind==='api'){apiRunning--;if(Date.now()-start>1000)apiNext=Math.max(apiNext,Date.now()+750);}else imageRunning--;pumpMedia();});
 }
 if(Number.isFinite(wake)&&mediaQueue.length)mediaTimer=setTimeout(()=>{mediaTimer=null;pumpMedia();},Math.max(1,wake-Date.now()));
}
function mediaRun(run,signal,kind='api',bytes=2400000){return new Promise((resolve,reject)=>{if(signal?.aborted){reject(Error('Cancelled'));return;}const j={run,signal,resolve,reject,kind:kind==='image'?'image':'api',bytes:Math.max(0,Math.min(2400000,Number(bytes)||2400000))};j.cancel=()=>{const i=mediaQueue.indexOf(j);if(i>=0){mediaQueue.splice(i,1);reject(Error('Cancelled'));pumpMedia();}};signal?.addEventListener?.('abort',j.cancel,{once:true});mediaQueue.push(j);pumpMedia();});}
window.CASTLE_MEDIA_NETWORK={run:mediaRun,pause:mediaPause,limit:MEDIA_LIMIT,stats:()=>({...mediaStats,queued:mediaQueue.length,apiRunning,imageRunning,pauseUntil:mediaPauseUntil})};
async function api(base,params,signal){return mediaRun(s=>apiRaw(base,params,s),signal);}
async function apiRaw(base,params,signal){const u=new URL('/w/api.php',base);for(const [k,v] of Object.entries({format:'json',formatversion:2,origin:'*',maxlag:5,...params}))if(v!=null)u.searchParams.set(k,String(v));const ctrl=new AbortController();const abort=()=>ctrl.abort();if(signal?.aborted)ctrl.abort();else signal?.addEventListener('abort',abort,{once:true});const timer=setTimeout(abort,14000);try{const r=await fetch(u,{credentials:'omit',referrerPolicy:'origin',headers:{'Api-User-Agent':'CastleMap300/10.2 (https://github.com/NotBluetooth/castle-map-300)'},signal:ctrl.signal,cache:'no-store'});if(!r.ok){if([429,503].includes(r.status))mediaPause(r);throw Error('HTTP '+r.status);}const j=await prepWait(r.json(),ctrl.signal,14000);if(j.error){if(/maxlag|ratelimited/i.test(j.error.code||''))mediaPause(r);throw Error(j.error.code||'API error');}return j;}finally{clearTimeout(timer);signal?.removeEventListener('abort',abort);}}
const keyOf=c=>JSON.stringify([String(c.id),String(c.name||''),String(c.area||''),qid(c)]);
function qid(c){const r=String(c.positionQid||c.qid||(/^Q\d+$/.test(String(c.id))?c.id:''));return /^Q[1-9]\d*$/.test(r)?r:'';}
function distance(c,p){if(!p||!Number.isFinite(p.lat)||!Number.isFinite(p.lon)||!Number.isFinite(c.lat)||!Number.isFinite(c.lon))return null;const rad=Math.PI/180;const a=Math.sin((p.lat-c.lat)*rad/2)**2+Math.cos(p.lat*rad)*Math.cos(c.lat*rad)*Math.sin((p.lon-c.lon)*rad/2)**2;return 6371*2*Math.asin(Math.min(1,Math.sqrt(a)));}
// The composite sites below are article-search hints, not verified identifiers.
const TITLE_HINTS={1:['根室半島チャシ跡群'],37:['一乗谷朝倉氏遺跡','一乗谷城'],124:['品川台場','台場 (東京都港区)'],153:['多気北畠氏城館跡','北畠氏館'],162:['出石城','有子山城'],174:['大内氏館','高嶺城'],179:['河後森城'],217:['Rocca Sforzesca (Imola)'],220:['Assisi'],221:['Porto Venere'],222:['Portoferraio'],229:['Maastricht'],236:['Monastery of Saint John the Theologian'],238:['Guaita','Cesta'],240:['Castles of Bellinzona'],248:['Historic centre of Córdoba'],249:['Toledo, Spain'],266:['Rothenburg ob der Tauber'],280:['Aigues-Mortes'],289:['Óbidos, Portugal'],290:['Valletta'],291:['Vecrīga'],292:['Vilnius Old Town'],297:['Bock (Luxembourg)']};
const articleUrl=(p,rev=false)=>{const u=new URL('/w/index.php',WP[p.lang]);u.searchParams.set(rev&&p.revid?'oldid':'curid',String(rev&&p.revid?p.revid:p.pageid));return u.href;};
const searchUrl=(c,lang='ja')=>{const u=new URL('/w/index.php',WP[lang]);u.searchParams.set('search',lang==='ja'?c.name:(c.place||c.name));return u.href;};
function articleFrom(raw,lang,c){if(!raw||raw.missing||raw.invalid||raw.ns!==0||Object.prototype.hasOwnProperty.call(raw.pageprops||{},'disambiguation'))return null;const p={lang,pageid:raw.pageid,title:raw.title,qid:raw.pageprops?.wikibase_item||'',lead:raw.extract||'',revid:raw.revisions?.[0]?.revid||raw.lastrevid,modified:raw.revisions?.[0]?.timestamp,primary:raw.pageimage||'',km:distance(c,raw.coordinates?.[0])};if(!Number.isInteger(p.pageid)||!p.title)return null;return p;}
function strongMatch(p,c){if(qid(c)&&p.qid&&qid(c)!==p.qid)return false;const same=!!qid(c)&&qid(c)===p.qid;const name=normalized(c.name),title=normalized(p.title);const exact=title===name||title.startsWith(name+'(')||title.startsWith(name+'（');const locality=c.place&&c.group!==3&&p.lead.includes(c.place);if(p.km!==null&&p.km>12)return false;const native=normalized(String(c.place||'').split(',')[0]), nativeTitle=!!native&&c.group===3&&(title===native||title.startsWith(native+'('));return (same||exact||nativeTitle)&&p.km!==null&&p.km<=3||(exact&&!!locality&&p.km===null)||(same&&(exact||nativeTitle)&&p.km===null);}
async function queryPages(lang,titles,c,signal,ids=false){if(!titles.length)return [];const j=await api(WP[lang],{action:'query',prop:'info|pageprops|coordinates|extracts|pageimages|revisions',redirects:1,ppprop:'wikibase_item|disambiguation',colimit:1,exintro:1,explaintext:1,exchars:1200,exlimit:10,piprop:'name',pilicense:'free',rvprop:'ids|timestamp',inprop:'url',[ids?'pageids':'titles']:titles.slice(0,6).join('|')},signal);return (j.query?.pages||[]).map(p=>articleFrom(p,lang,c)).filter(Boolean);}
async function resolve(c,signal,bulk=false,automatic=false){const picked=automatic?null:selection.get(keyOf(c));if(picked){const a=await queryPages(picked.lang,[picked.pageid],c,signal,true);if(a.length)return {chosen:a[0],candidates:a,manual:true};selection.delete(keyOf(c));}
const out=[], seen=new Set();const push=ps=>{for(const p of ps){const k=p.lang+':'+p.pageid;if(!seen.has(k)){seen.add(k);out.push(p);}}};
const q=qid(c);let sites={};if(q){try{const j=await api(WD,{action:'wbgetentities',ids:q,props:'sitelinks',sitefilter:'jawiki|enwiki'},signal);sites=Object.values(j.entities||{})[0]?.sitelinks||{};}catch(e){if(signal?.aborted)throw e;}}
const hints=TITLE_HINTS[c.id]||[];const jp=[sites.jawiki?.title,c.name,...hints.filter(x=>/[^\x00-\x7F]/.test(x)&&c.group!==3),c.group!==3?`${c.name} (${c.area})`:null].filter(Boolean);const en=[sites.enwiki?.title,...(c.group===3?hints:[]),c.group===3?String(c.place||'').split(',')[0].trim():null].filter(Boolean);
let error=null;for(const [lang,list] of [['ja',jp],['en',en]]){if(!list.length)continue;try{push(await queryPages(lang,[...new Set(list)],c,signal));}catch(e){if(signal?.aborted)throw e;error=e;}const matches=out.filter(p=>strongMatch(p,c)),identities=new Set(matches.map(p=>p.qid||p.lang+':'+p.pageid));if(matches.length&&identities.size===1)return {chosen:matches[0],candidates:out};}
// Search candidates are only auto-selected when the same strict name/QID and location checks pass. Bulk retrieval uses one bounded fallback search after direct lookup fails.
{const lang=c.group===3?'en':'ja',phrase=lang==='ja'?`${c.name} ${c.place||c.area}`:String(c.place||c.name).split(',')[0];try{const j=await api(WP[lang],{action:'query',list:'search',srsearch:phrase,srnamespace:0,srlimit:5},signal);push(await queryPages(lang,(j.query?.search||[]).map(x=>x.pageid),c,signal,true));}catch(e){if(signal?.aborted)throw e;error=e;}}
const exact=out.filter(p=>strongMatch(p,c));const ids=new Set(exact.map(p=>p.qid||p.lang+':'+p.pageid));if(exact.length&&ids.size===1)return {chosen:exact[0],candidates:out};if(!out.length&&error)throw error;return {chosen:null,candidates:out};}
function articleState(c,p){const k=keyOf(c)+':'+p.lang+':'+p.pageid+':'+(p.revid||'latest');if(cache.has(k))return cache.get(k);const s={p,queue:[],seen:new Set(),shown:new Map(),cont:null,started:false,done:false,sourceEnded:false,supplemented:false,sourceIndex:0,sources:[{type:'article',lang:p.lang,pageid:p.pageid,title:p.title,primary:p.primary}],sections:null};cache.set(k,s);if(cache.size>20)cache.delete(cache.keys().next().value);return s;}
function mapLike(f){const title=String(typeof f==='string'?f:(f?.title||'')).replace(/_/g,' ');return /縄張(?:り)?図|案内図|平面図|配置図|絵図|古地図|城郭図|城内図|城図|見取図|実測図|郭図|復元図|鳥瞰図|\b(?:site|ground|floor|castle|fortification|historical|historic|old|tourist|visitor)[ -]+(?:map|plan)\b|\b(?:map|plan) of .{0,90}(?:castle|fortress|citadel|fortification)\b|\b(?:grundriss|lageplan|burgplan)\b/i.test(title);}
// Use original production/capture metadata only. Filename and category hints never establish a date.
function originalYear(f){const s=String(f?.date||'').trim(),m=s.match(/^(?:(?:c(?:irca)?\.?|ca\.?|約)\s*)?(\d{4})(?:$|[-/]\d{1,2}(?:[-/]\d{1,2})?(?:[T ][\d:.+Z-]+)?$|年(?:\d{1,2}月(?:\d{1,2}日)?)?$)/i);if(!m)return 0;const n=Number(m[1]);return n>=1000&&n<=new Date().getFullYear()?n:0;}
function historicalHint(value){return /古写真|旧写真|古絵葉書|絵葉書|古葉書|浮世絵|古版画|錦絵|古絵図|戦前|明治期|大正期|昭和初期|幕末|(?:明治|大正|昭和)[0-9０-９]+年|historical (?:photo|image|view|illustration)|historic (?:photo|image|view)|old (?:photo|photograph|postcard|view|print)|postcard|before (?:the )?(?:war|destruction|demolition)|\b(?:ukiyo[- ]?e|woodblock print|engraving|gravure|alte ansicht|alte fotografie|ansichtskarte|estampe|carte postale)\b/i.test(String(value||'').replace(/_/g,' '));}
function historicalCategory(value){return historicalHint(value)||/(?:^|[\s:])(?:history of|historical images of|historic photographs of|old photographs of|historical views of|19th-century|18th-century|early 20th-century|before 1945|meiji era|taisho era)(?:\b|[\s:]|$)|歴史資料|昔の写真|明治時代|大正時代|古写真/i.test(String(value||'').replace(/_/g,' '));}
function historicalKind(f){if(mapLike(f))return '';const y=originalYear(f);if(y&&y<2000)return 'dated';if(historicalHint(f?.title)||historicalHint(f?.caption)||f?.historicContext&&historicalCategory(f.historicContext))return 'candidate';return '';}
function historicalRank(f){const y=originalYear(f);return historicalKind(f)==='dated'?(y<=1945?300:200):historicalKind(f)==='candidate'?100:0;}
const rejectName=/\b(?:flag|coat of arms|logo|icon|symbol|locator map|map pin|wikimedia|wikidata|commons-logo|question mark|ambox|portal|edit-clear|stub|seal of)\b|国旗|ロゴ|アイコン|曖昧さ回避/i;
function queueFile(s,name){if(!name)return;let title=String(name);title='File:'+title.replace(/^(?:File|Image|ファイル|画像):/i,'');if(!(/\.(?:jpe?g|png|webp)$/i.test(title)||/\.svg$/i.test(title)&&mapLike(title))||rejectName.test(title.replace(/_/g,' ')))return;const k=normalized(title);if(s.seen.has(k))return;s.seen.add(k);s.queue.push(title);}

function safeMediaUrl(value,hosts){return secure(String(value||'').trim().replace(/^http:/i,'https:').replace(/^\/\//,'https://'),hosts);}
function matchesCCLicense(label,url){
 const m=String(label||'').match(/^CC (BY(?:-SA)?) (\d\.\d)(?: ([A-Z]{2,}))?$/i);
 const u=safeMediaUrl(url,['creativecommons.org','www.creativecommons.org']);if(!m||!u)return false;
 const p=new URL(u).pathname.toLowerCase().replace(/\/+$/,'');const prefix='/licenses/'+m[1].toLowerCase()+'/'+m[2];
 return p===prefix||p.startsWith(prefix+'/');
}

const photoRejects=Object.create(null);
function photoReject(reason,raw){photoRejects[reason]=(photoRejects[reason]||0)+1;if(window.__CASTLE_PACK_BUILD__===true&&photoRejects[reason]<=2)console.log('Image metadata rejected:',reason,String(raw?.title||'').slice(0,140));return null;}
function extractPhoto(raw){if(!raw||raw.invalid||raw.ns!==6)return photoReject('not-file',raw);const i=raw.imageinfo?.[0],m=i?.extmetadata;if(!i)return photoReject('no-imageinfo',raw);if(!m)return photoReject('no-license-metadata',raw);if(!(['image/jpeg','image/png','image/webp'].includes(i.mime)||i.mime==='image/svg+xml'&&mapLike(raw.title)&&i.thumburl&&i.thumbmime==='image/png'))return photoReject('unsupported-mime',raw);if(Math.min(i.width||0,i.height||0)<300)return photoReject('too-small',raw);const get=k=>clean(m[k]?.value);const license=get('LicenseShortName'),rights=get('LicenseUrl'),restrictions=get('Restrictions');if(/^(true|yes|1)$/i.test(get('NonFree'))||restrictions&&!/^(none|false|no|0)$/i.test(restrictions))return photoReject('restrictions',raw);const cc=/^CC BY(?:-SA)? \d\.\d(?: [A-Z]{2,})?$/i.test(license),pd=/^(?:CC0|CC0 1\.0|Public domain|PDM(?: 1\.0)?)$/i.test(license);if(!cc&&!pd)return photoReject('unknown-license',raw);const author=get('Attribution')||get('Artist');const credit=get('Credit');const licenseUrl=safeMediaUrl(rights,['creativecommons.org','www.creativecommons.org']);if(cc&&(!licenseUrl||!author))return photoReject('missing-attribution',raw);if(cc&&!matchesCCLicense(license,licenseUrl))return photoReject('license-url-mismatch',raw);const src=safeMediaUrl(i.thumburl,['upload.wikimedia.org'])||((i.size||Infinity)<=2000000?safeMediaUrl(i.url,['upload.wikimedia.org']):null);const page=safeMediaUrl(i.descriptionurl,['commons.wikimedia.org']);if(!src||!page||!new URL(src).pathname.startsWith('/wikipedia/commons/'))return photoReject('source-url',raw);const title=String(raw.title||'').replace(/^File:/i,'');const original=i.mime!=='image/svg+xml'&&Number.isFinite(i.size)&&i.size<=2000000?secure(i.url,['upload.wikimedia.org']):null;return {title,mediaKind:mapLike(title)?'map':'photo',src,original:original&&new URL(original).pathname.startsWith('/wikipedia/commons/')?original:null,page,author,credit,license,licenseUrl,caption:get('ImageDescription').slice(0,280),date:get('DateTimeOriginal').slice(0,100),primary:false};}
async function supplementSources(s,signal){if(s.supplemented)return;const p=s.p;if(!/^Q[1-9]\d*$/.test(p.qid)){s.supplemented=true;return;}
const j=await api(WD,{action:'wbgetentities',ids:p.qid,props:'sitelinks|claims',sitefilter:'jawiki|enwiki|commonswiki'},signal);const ent=Object.values(j.entities||{})[0]||{},sites=ent.sitelinks||{},other=p.lang==='ja'?'en':'ja';const title=sites[other+'wiki']?.title;
if(title){const r=await api(WP[other],{action:'query',titles:title,redirects:1,prop:'pageprops|pageimages',ppprop:'wikibase_item|disambiguation',piprop:'name',pilicense:'free'},signal);const raw=r.query?.pages?.[0];if(raw&&!raw.missing&&raw.ns===0&&raw.pageprops?.wikibase_item===p.qid&&!Object.prototype.hasOwnProperty.call(raw.pageprops,'disambiguation'))s.sources.push({type:'article',lang:other,pageid:raw.pageid,title:raw.title,primary:raw.pageimage});}
const rawCategory=sites.commonswiki?.title;const categoryClaim=(ent.claims?.P373||[]).filter(x=>x.rank!=='deprecated').map(x=>x.mainsnak?.datavalue?.value).find(x=>typeof x==='string');const category=typeof rawCategory==='string'&&rawCategory.startsWith('Category:')?rawCategory:categoryClaim?'Category:'+categoryClaim:null;if(category&&!category.includes('|')&&category.length<250)s.sources.push({type:'category',title:category});s.supplemented=true;}
async function readFileList(s,signal){if(s.sourceEnded){if(s.sourceIndex===0&&!s.supplemented)await supplementSources(s,signal);s.sourceIndex++;s.sourceEnded=false;s.started=false;s.cont=null;}const src=s.sources[s.sourceIndex];if(!src){s.done=true;return;}
let j;if(src.type==='article'){j=await api(WP[src.lang],{action:'query',prop:'images',pageids:src.pageid,imlimit:50,...(s.cont||{})},signal);if(!s.started)queueFile(s,src.primary);for(const x of j.query?.pages?.[0]?.images||[])queueFile(s,x.title);}else{j=await api(COMMONS,{action:'query',list:'categorymembers',cmtitle:src.title,cmnamespace:6,cmtype:'file',cmlimit:50,...(s.cont||{})},signal);for(const x of j.query?.categorymembers||[])queueFile(s,x.title);}s.started=true;s.cont=j.continue||null;s.sourceEnded=!s.cont;if(s.sourceEnded&&s.supplemented&&s.sourceIndex>=s.sources.length-1)s.done=true;}
async function morePhotos(s,signal,count=12){let rounds=0,added=0;while(added<count&&rounds<7&&s.shown.size<72){if(!s.queue.length){if(s.done)break;await readFileList(s,signal);if(!s.queue.length){rounds++;continue;}}
const batch=s.queue.splice(0,Math.min(12,72-s.shown.size,Math.max(4,count-added)));let files;try{files=await inventoryMetadata(batch.map(title=>({title,context:''})),signal,500);}catch(e){s.queue.unshift(...batch);throw e;}
for(const f of files){if(s.shown.has(f.page))continue;s.shown.set(f.page,f);added++;}rounds++;}return [...s.shown.values()];}
// Keep the exact licensed file identity when retrying at standard Wikimedia sizes.
function photoURLs(f){
 if(f.source)return []; // Alternative-provider originals are opened through their attribution links.
 const widths=[20,40,60,120,250,330,500,960,1280,1920,3840],out=[];
 const push=raw=>{const u=secure(raw,['upload.wikimedia.org']);if(!u)return;const parsed=new URL(u);if(!parsed.pathname.startsWith('/wikipedia/commons/'))return;const m=parsed.pathname.match(/^(\/wikipedia\/commons\/thumb\/.+\/)(\d+)px-(.+)$/);if(m){const w=Number(m[2]),standard=widths.find(x=>x>=w)||3840;const make=n=>{const v=new URL(u);v.pathname=m[1]+n+'px-'+m[3];return v.href;};out.push(u);out.push(make(standard));for(const n of [500,330,250])if(n<standard)out.push(make(n));}else out.push(u);};
 push(f.remoteSrc||f.src);push(f.original);return [...new Set(out)];
}
function photoRateLimited(e){return /429|503|maxlag|ratelimited/i.test(String(e?.message||e));}
function resumePhotoUpdate(marker,version,now){
 if(!marker||typeof version!=='string'||!/^\d+\.\d+\.\d+$/.test(version))return false;
 try{const x=JSON.parse(marker);return x?.version===version&&Number.isFinite(x.until)&&x.until>=now&&x.until<=now+120000;}catch{return false;}
}
function openSavedImage(f){
 const d=el('dialog',null,'wiki-image-dialog'),top=el('div',null,'wiki-image-dialog-head'),image=el('img'),close=btn('閉じる',()=>d.close());d.setAttribute('aria-label',f.title);top.append(el('strong',f.title),close);image.src=f.src;image.alt=f.title;
 d.append(top,image,el('p',[f.author,f.license].filter(Boolean).join(' ／ '),'guide-note'));addLink(d,'原典を見る（通信時） ↗',f.page);document.body.append(d);d.addEventListener('close',()=>d.remove(),{once:true});if(typeof d.showModal==='function')d.showModal();else d.setAttribute('open','');
}
function showPhoto(root,f,callbacks={}){const card=el('figure',null,'wiki-photo');const image=el('img');image.alt=f.title;const hero=root.classList?.contains('ed-photo-area'),early=hero||root.children.length<2;image.loading=early?'eager':'lazy';image.fetchPriority=hero?'high':early?'auto':'low';image.decoding='async';image.referrerPolicy='origin';const a=link('画像の原典を表示',f.page);a.textContent='';a.className='wiki-photo-image';a.setAttribute('aria-label',f.title+'：原典を開く');a.append(image);const cap=el('figcaption');cap.append(el('strong',f.title));const type=historicalKind(f);if(mapLike(f))cap.append(el('small','案内図・古地図'));else if(type==='dated')cap.append(el('small','昔の資料・原典の年代 '+originalYear(f)+'年'));else if(type==='candidate')cap.append(el('small','歴史資料候補・制作年代の照合が必要'));else if(originalYear(f))cap.append(el('small',originalYear(f)+'年'));else cap.append(el('small','制作・撮影年代未確認'));const credit=el('details',null,'wiki-credit');credit.append(el('summary','出典・利用条件'));if(f.date)credit.append(el('p','原典の制作・撮影日表記：'+f.date));if(f.caption&&f.caption!==f.title)credit.append(el('p',f.caption,'wiki-caption'));if(f.historicContext)credit.append(el('p','収集元カテゴリ：'+f.historicContext));credit.append(el('p',f.license));if(f.author)credit.append(el('p','著作者：'+f.author));if(f.credit&&f.credit!==f.author)credit.append(el('p','提供・出典：'+f.credit));const links=el('div',null,'wiki-links');addLink(links,'原典・拡大画像 ↗',f.page);if(f.licenseUrl)addLink(links,'ライセンス ↗',f.licenseUrl,['creativecommons.org','www.creativecommons.org']);credit.append(links);cap.append(credit);const saved=/^data:image\//.test(f.src),sources=[...new Set([...(saved?[f.src]:[]),...photoURLs(f)])];let attempt=0,loaded=false;image.onload=()=>{loaded=true;callbacks.load?.(attempt===0&&saved);};image.onerror=()=>{loaded=false;if(visiblePhotoAllowed(navigator,document.hidden)&&attempt+1<sources.length){image.src=sources[++attempt];return;}a.replaceChildren(el('span',navigator.onLine===false?'画像を表示できません。通信回復後に再取得できます。':'画像の読み込みに失敗しました。原典を開く ↗','wiki-image-error'));a.setAttribute('aria-label',f.title+'：原典を開く');callbacks.error?.();};card.append(a,cap);root.append(card);if(sources.length)image.src=sources[0];else image.onerror();if(saved){a.setAttribute('aria-label',f.title+'：端末内で拡大');a.addEventListener('click',e=>{if(!loaded||e.ctrlKey||e.metaKey)return;e.preventDefault();openSavedImage({...f,src:image.src});});}return card;}
function articleHeader(root,p,manual){const h=el('div',null,'wiki-source');h.append(el('strong','Wikipedia：'+p.title),el('small',`${p.lang==='ja'?'日本語':'英語'}記事${manual?' ／ 選択済み':' ／ 城名・位置または識別子で照合'}${p.km!==null?' ／ 代表地点との差 約'+p.km.toFixed(1)+'km':''}`));const links=el('div',null,'wiki-links');addLink(links,'記事を開く ↗',articleUrl(p));if(p.revid)addLink(links,'参照した版 ↗',articleUrl(p,true));h.append(links);root.append(h);}
async function historyView(root,c,p,signal,manual,mode='history'){articleHeader(root,p,manual);if(p.lead&&mode==='history'){const d=el('details',null,'wiki-extract');d.open=true;d.append(el('summary','記事の冒頭（Wikipediaからの抜粋）'),el('p',p.lead,'wiki-lead'));const attribution=el('div',null,'wiki-links');addLink(attribution,'Wikipediaの参照版 ↗',articleUrl(p,true));const histUrl=new URL(articleUrl(p));histUrl.searchParams.set('action','history');addLink(attribution,'執筆者・編集履歴 ↗',histUrl.href);addLink(attribution,'CC BY-SA 4.0 ↗',LICENSE);d.append(attribution);root.append(d);}note(root,'Wikipediaは参考資料です。既存の公式・学術資料とは分けて表示し、史実の確定や交通評価には自動採用しません。');const state=articleState(c,p);const status=el('p','記事の目次を取得中…','guide-note');root.append(status);try{if(!state.sections){const j=await api(WP[p.lang],{action:'parse',...(p.revid?{oldid:p.revid}:{pageid:p.pageid}),prop:'sections'},signal);state.sections=j.parse?.sections||[];}if(signal.aborted||!root.isConnected)return;status.remove();const relevant=mode==='traffic'?/(?:交通|アクセス|行き方|見学|利用案内|開館|transport|access|visit|opening)/i:mode==='museum'?/(?:博物館|資料館|展示|施設|観光|文化財|museum|exhibit|visitor|visit|collection)/i:null;const sections=state.sections.filter(x=>!relevant||relevant.test(clean(x.line)));if(sections.length){const list=el('details',null,'wiki-toc');list.open=true;list.append(el('summary',mode==='history'?'詳しい歴史・記事の目次':'関連する記事の節（参考）'));for(const x of sections.slice(0,60)){const u=new URL(articleUrl(p,true));u.hash=String(x.anchor||'');const line=clean(x.line);const item=el('details',null,'wiki-section');item.style.setProperty('--wiki-depth',String(Math.max(0,Math.min(3,(+x.toclevel||1)-1))));item.append(el('summary',line));const content=el('div',null,'wiki-section-body');addLink(content,'記事の該当箇所 ↗',u.href);item.append(content);let loaded=false,loading=false;item.addEventListener('toggle',async()=>{if(!item.open||loaded||loading||signal.aborted||!/^\d+$/.test(String(x.index)))return;loading=true;const st=el('p','本文を取得中…','guide-note');content.append(st);try{const j=await api(WP[p.lang],{action:'parse',...(p.revid?{oldid:p.revid}:{pageid:p.pageid}),section:x.index,prop:'text',disableeditsection:1},signal);if(signal.aborted||!content.isConnected)return;const t=document.createElement('template');t.innerHTML=String(j.parse?.text||'');t.content.querySelectorAll('script,style,link,meta,iframe,object,embed,figure,table,.reference,.reflist,.navbox,.mw-editsection,.hatnote,.metadata,.infobox,.mw-references-wrap,.noprint').forEach(n=>n.remove());let remaining=5000;for(const n of t.content.querySelectorAll('p,li,dd')){if(remaining<=0)break;if(n.closest('li,dd')!==n&&n.closest('li,dd'))continue;const text=n.textContent.trim();if(!text)continue;const part=text.slice(0,remaining);remaining-=part.length;content.append(el('p',part,'wiki-lead'));}if(remaining===5000)note(content,'読み取れる本文がありません。記事リンクから確認できます。');else if(remaining<=0)note(content,'表示文字数の上限に達しました。続きは記事の該当箇所をご覧ください。');const attr=el('div',null,'wiki-links');addLink(attr,'Wikipedia 執筆者・出典 ↗',articleUrl(p,true));addLink(attr,'CC BY-SA 4.0 ↗',LICENSE);content.append(attr);st.remove();loaded=true;}catch(e){if(!signal.aborted)st.textContent='本文を取得できませんでした。閉じて開き直すと再試行できます。';}finally{loading=false;}});list.append(item);}root.append(list);}else if(relevant)note(root,'記事の目次に該当する節は見つかりません。施設・交通の公式情報は別途ご確認ください。');}catch(e){if(!signal.aborted)status.textContent='目次を取得できません。上の記事リンクから確認してください。';}}
async function galleryView(root,c,p,signal,manual,saved=null){
 if(p)articleHeader(root,p,manual);else note(root,'端末に保存した写真・資料画像（通信不要）');note(root,'制作・撮影年代は原典のメタデータで分類し、アップロード日から推定しません。同じ場所・構図とは限りません。');
 const s=saved?{shown:new Map(saved.map(f=>[f.page,{...f,remoteSrc:f.src,src:f.data}])),done:true,queue:[]}:articleState(c,p),grid=el('div',null,'wiki-gallery'),status=el('p','','guide-note'),compare=el('details',null,'wiki-then-now'),pick=el('div',null,'wiki-compare-grid'),oldSelect=el('select'),newSelect=el('select'),filter=el('select');
 const option=(label,value)=>{const o=el('option',label);o.value=value;return o},labeled=(title,control)=>{const l=el('label',title);l.append(control);return l};
 for(const [v,t] of [['all','すべて'],['history','昔の写真・資料'],['new','現在・近年'],['maps','案内図・古地図'],['unknown','年代未確認']])filter.append(option(t,v));
 const classify=f=>mapLike(f)?'maps':historicalKind(f)?'history':originalYear(f)>=2000?'new':'unknown';
 compare.append(el('summary','昔と今を比較する'),el('p','画像を選んで並べ、内容・年代を原典で確認。','guide-note'),labeled('昔の画像',oldSelect),labeled('今の画像',newSelect),pick);
 function drawCompare(){pick.replaceChildren();for(const [label,value] of [['昔',oldSelect.value],['今',newSelect.value]]){const cell=el('div');cell.append(el('strong',label));const f=[...s.shown.values()].find(x=>x.page===value);if(f)showPhoto(cell,f);else note(cell,'画像を選択してください。');pick.append(cell)}}
 function choices(control,kind){const before=control.value;control.replaceChildren(option('選択してください',''));for(const f of s.shown.values())if(kind==='old'?historicalKind(f)==='dated':classify(f)===kind)control.append(option((f.date||'')+' '+f.title,f.page));control.value=before;if(control.selectedIndex<0)control.selectedIndex=0}
 oldSelect.onchange=drawCompare;newSelect.onchange=drawCompare;const load=btn('さらに画像を読み込む',()=>next());root.append(labeled('画像の種類',filter),grid,status,load,compare);if(!saved){const save=btn('取得済み画像を端末に保存',async()=>{if(save.disabled||signal.aborted)return;if(photoBusy){status.textContent='別の写真取得が実行中です。';return;}if(!photoAllowed(true,photoMode(),navigator,document.hidden)){status.textContent='通信状態を確認してください。Wi-Fi推奨です。';return;}save.disabled=true;photoBusy=true;let done=0,ok=0,failed=0;try{const store=await caches.open(archiveName),rows=[...s.shown.values()];for(const f of rows){if(signal.aborted||!photoAllowed(true,photoMode(),navigator,document.hidden))break;try{await storePhotoRecord(c,f,'照合済み関連資料画像',store,signal);ok++;}catch(e){if(signal.aborted)break;failed++;if(/quota/i.test(String(e?.name)))break;}status.textContent='端末保存：'+ok+' / '+rows.length+'枚（失敗 '+failed+'）';done++;}if(!signal.aborted)status.textContent='端末保存済み '+ok+' / '+rows.length+'枚。失敗 '+failed+'枚。オフラインで再表示できます。';}catch{status.textContent='端末への保存に失敗しました。';}finally{photoBusy=false;save.disabled=false;}});root.append(save);}
 function paint(){if(signal.aborted||!root.isConnected)return;grid.replaceChildren();const items=[...s.shown.values()];if(filter.value==='history')items.sort((a,b)=>historicalRank(b)-historicalRank(a));for(const f of items)if(filter.value==='all'||classify(f)===filter.value)showPhoto(grid,f);if(compare.open){choices(oldSelect,'old');choices(newSelect,'new');drawCompare();}status.textContent=grid.children.length+'枚表示 ／ '+s.shown.size+'枚取得';load.hidden=s.shown.size>=72||s.done&&!s.queue.length;if(!grid.children.length)note(grid,'該当年代の画像は未取得、または年代不明。原典を確認してください。')}
 filter.onchange=paint;compare.addEventListener('toggle',()=>{if(compare.open){choices(oldSelect,'old');choices(newSelect,'new');drawCompare();}});async function next(){if(load.disabled||signal.aborted||!root.isConnected)return;load.disabled=true;status.textContent='画像と権利情報を取得中…';try{await morePhotos(s,signal);paint()}catch(e){if(!signal.aborted){status.textContent='画像取得に失敗。再試行できます。';load.hidden=false}}finally{load.disabled=false}}
 if(s.shown.size||s.done)paint();else await next();
 if(!saved&&!manual&&p&&strongMatch(p,c)&&!signal.aborted&&visiblePhotoAllowed(navigator,document.hidden)){try{const store=await caches.open(archiveName),known=await readGallery(c,store),rep=await readSavedPhoto(c,store),seen=new Set([rep?.f?.page,...known.map(f=>f.page)].filter(Boolean)),normal=known.filter(f=>!mapLike(f)&&!historicalKind(f)).length+(rep?1:0),dated=known.filter(f=>historicalKind(f)==='dated').length;const selected=[];for(const f of s.shown.values()){if(seen.has(f.page)||mapLike(f))continue;const old=historicalKind(f);if(old?selected.filter(x=>historicalKind(x)).length>=Math.max(0,2-dated):selected.filter(x=>!historicalKind(x)).length>=Math.max(0,6-normal))continue;selected.push(f);seen.add(f.page);}if(selected.length){status.textContent='不足画像 '+selected.length+'枚を端末に保存中…';const result=await Promise.allSettled(selected.map(f=>storePhotoRecord(c,f,'照合済み関連資料画像',store,signal)));if(!signal.aborted&&root.isConnected){const n=result.filter(x=>x.status==='fulfilled').length;status.textContent='画像 '+n+'枚を保存。'+(n<selected.length?'一部は再取得できます。':'オフラインでも利用できます。');}}}catch{if(!signal.aborted&&root.isConnected)status.textContent='画像の表示は維持しました。端末保存に失敗しました。';}}
}

function stop(panel){for(const slot of panel.querySelectorAll?.('.ed-photo-cache-slot')||[])stopPreview(slot);const c=active.get(panel);if(c)c.abort();active.delete(panel);}
function mount(panel,c,mode,{auto=true}={}){stop(panel);if(mode==='photos'){const saved=el('div',null,'ed-photo-cache-slot');panel.append(saved);preview(saved,c,{auto});}const section=el('section',null,'wiki-live');section.append(el('h3',mode==='photos'?'城の写真・関連画像':mode==='traffic'?'Wikipediaの交通参考情報':mode==='museum'?'Wikipediaの施設参考情報':'Wikipediaで歴史を深掘り'));const body=el('div',null,'wiki-body');const localGallery=el('div',null,'wiki-saved-gallery');if(mode==='photos')section.append(localGallery);section.append(body);panel.append(section);const control=new AbortController();active.set(panel,control);const signal=control.signal;foregroundMedia.add(signal);const dlg=panel.closest('dialog');if(dlg)dlg.addEventListener('close',()=>{if(active.get(panel)===control)stop(panel);},{once:true,signal});
let started=false,loading=false;function reset(){body.replaceChildren();note(body,'開いている城のWikipedia・Wikimedia Commons資料を取得します。代表画像は情報更新・アップデート時に取得・保存します。歴史・交通などの記事本文は手動取得です。');const links=el('div',null,'wiki-links');addLink(links,'日本語版で検索 ↗',searchUrl(c));if(c.group===3)addLink(links,'英語版で検索 ↗',searchUrl(c,'en'));body.append(links);const b=btn(navigator.onLine===false?'通信回復後に読み込む':'オンラインで読み込む',()=>start());body.append(b);if(navigator.onLine===false)note(body,'オフライン中は新しい画像・記事を取得できません。保存済み写真と年代比較は通信なしで利用できます。');}
async function display(p,manual){if(signal.aborted||!section.isConnected)return;body.replaceChildren();const change=btn('別の記事を選ぶ／検索する',()=>{selection.delete(keyOf(c));reset();if(!signal.aborted)start(true);});body.append(change);try{if(mode==='photos')await galleryView(body,c,p,signal,manual);else await historyView(body,c,p,signal,manual,mode);}catch(e){if(!signal.aborted)note(body,'通信に失敗しました。別の記事を選ぶか、再度開いてください。');}}
async function start(forceChoice=false){if(signal.aborted||!section.isConnected||loading)return;started=true;loading=true;try{if(navigator.onLine===false){reset();return;}body.replaceChildren();note(body,'Wikipediaの記事を照合中…');try{const r=await resolve(c,signal);if(signal.aborted||!section.isConnected)return;if(r.chosen&&!forceChoice){await display(r.chosen,r.manual);return;}body.replaceChildren();note(body,r.candidates.length?'同名の城・位置のずれを避けるため、該当する記事を選択してください。':'記事を自動特定できませんでした。別の表記で検索できます。');for(const p of r.candidates){const item=el('article',null,'wiki-candidate');item.append(el('strong',p.title+'（'+p.lang+'）'));if(p.km!==null)note(item,'代表地点との差：約'+p.km.toFixed(1)+'km');if(p.lead)item.append(el('p',p.lead.slice(0,250)));addLink(item,'記事を確認 ↗',articleUrl(p));item.append(btn('この城の記事を使用',()=>{selection.set(keyOf(c),{lang:p.lang,pageid:p.pageid});display(p,true);}));body.append(item);}const label=el('label','Wikipediaの記事名を入力');const input=el('input');input.type='search';input.maxLength=180;input.placeholder=c.name;label.append(input);const lang=el('select');for(const [v,t] of [['ja','日本語'],['en','英語']]){const o=el('option',t);o.value=v;lang.append(o);}body.append(label,lang,btn('記事名で再検索',async()=>{const name=input.value.trim();if(!name)return;try{const a=await queryPages(lang.value,[name],c,signal);if(signal.aborted||!section.isConnected)return;const result=el('div',null,'wiki-candidate');if(!a.length){note(result,'該当記事がありません。');}else{const p=a[0];result.append(el('strong',p.title));if(p.lead)result.append(el('p',p.lead.slice(0,250)));if(p.km!==null)note(result,'代表地点との差：約'+p.km.toFixed(1)+'km');addLink(result,'記事を確認 ↗',articleUrl(p));result.append(btn('この記事を使用',()=>{selection.set(keyOf(c),{lang:p.lang,pageid:p.pageid});display(p,true);}));}body.append(result);}catch(e){if(!signal.aborted)note(body,'検索に失敗しました。再度お試しください。');}}));}catch(e){if(signal.aborted)return;reset();note(body,'通信またはAPIの制限により取得できませんでした。再試行できます。');}}finally{loading=false;}}
reset();if(mode==='photos'){(async()=>{const [rows,r]=await Promise.all([readGallery(c),readSavedPhoto(c)]);if(signal.aborted||!section.isConnected)return;const all=new Map(rows.map(f=>[f.page,f]));if(r?.f)all.set(r.f.page,r.f);if(all.size){if(!started)body.replaceChildren();await galleryView(localGallery,c,null,signal,false,[...all.values()]);if(!started&&!signal.aborted&&navigator.onLine!==false)body.append(btn('オンラインでさらに画像を探す',()=>start()));}const normal=[...all.values()].filter(f=>!mapLike(f)&&!historicalKind(f)).length,old=[...all.values()].filter(f=>historicalKind(f)==='dated').length;if(!started&&auto&&(normal<6||old<2)&&previewAutomatic()&&visiblePhotoAllowed(navigator,document.hidden))await start();})().catch(()=>{});}}

/* CASTLE_EDITORIAL_PHOTOS_BEGIN: a bounded, opt-in, rights-checked primary image. */
const previewActive=new WeakMap(),previewCache=new Map();
const previewPref='castle-guide-photo-auto-v1';
function photoAutoAllowed(pref,online,saveData){return pref!=='off'&&online!==false&&!saveData;}
function claimPhotoNames(entity){
 return [...new Set((entity?.claims?.P18||[]).filter(x=>x.rank!=='deprecated').sort((a,b)=>Number(b.rank==='preferred')-Number(a.rank==='preferred')).map(x=>x.mainsnak?.datavalue?.value).filter(x=>typeof x==='string'&&/\.(?:jpe?g|png|webp)$/i.test(x)))].slice(0,4);
}
function validPhotoEntity(c,entity,normalize,distance,qid){
 if(!entity||entity.id!==qid(c)||entity.missing)return false;
 const same=normalize(c.name),names=[...Object.values(entity.labels||{}),...Object.values(entity.aliases||{}).flat()].map(x=>normalize(x.value));
 if(!same||!names.some(x=>x===same||x.startsWith(same+'(')))return false;
 return (entity.claims?.P625||[]).filter(x=>x.rank!=='deprecated').some(x=>{const p=x.mainsnak?.datavalue?.value;if(!p||!Number.isFinite(p.latitude)||!Number.isFinite(p.longitude)||p.globe&&!p.globe.endsWith('/Q2'))return false;const km=distance(c,{lat:p.latitude,lon:p.longitude});return km!==null&&km<=3;});
}
function previewAutomatic(){try{return localStorage.getItem(previewPref)!=='off'}catch{return true}}
function setPreviewAutomatic(on){try{localStorage.setItem(previewPref,on?'on':'off')}catch{}}
function stopPreview(panel){const active=previewActive.get(panel);if(active)active.abort();previewActive.delete(panel);}

 // Verified source pages provide a fast path independent of Action API lookup.
 const CURATED_PHOTOS=[[29,"松本城","長野県","Matsumoto_Castle.jpg","0/09","百楽兎","3.0","2007-04-15",true],[43,"犬山城","愛知県","Inuyama_Castle.jpg","a/ad","百楽兎","3.0","2007-08-17",true],[59,"姫路城","兵庫県","Himeji_Castle.jpg","0/09","Rdsmith4","2.5","2004-08-04",true],[23,"小田原城","神奈川県","Odawara_castle_tenshu.jpg","4/45","monado（Arthena による明度調整）","2.5","2007-03-11",false],[44,"名古屋城","愛知県","Japanese_Nagoya_Castle.jpg","1/10","PRiMENON","3.0","2013-08-07",false],[50,"彦根城","滋賀県","Hikone_Castle_château.jpg","0/08","Hyppolyte de Saint-Rambert","4.0","2020-02-12",false]];
 function curatedPhoto(c){const x=CURATED_PHOTOS.find(r=>String(r[0])===String(c.id)&&r[1]===c.name&&r[2]===c.area);if(!x)return null;const [,name,,file,hash,author,version,date,small]=x,encoded=encodeURIComponent(file),base='https://upload.wikimedia.org/wikipedia/commons/',original=base+hash+'/'+encoded;const src=small?original:base+'thumb/'+hash+'/'+encoded+'/330px-'+encoded;return {f:{title:file.replace(/_/g,' '),mediaKind:'photo',src,original:small||name==='小田原城'?original:null,page:'https://commons.wikimedia.org/wiki/File:'+encoded,author,credit:'Wikimedia Commons',license:'CC BY-SA '+version,licenseUrl:'https://creativecommons.org/licenses/by-sa/'+version+'/',caption:name+'の写真（原典掲載の撮影日）',date,primary:true},p:null,kind:'原典・利用条件を確認済みの代表画像'};}
 function visiblePhotoAllowed(n,hidden,manual=false){return n.onLine!==false&&!hidden&&(manual||!(n.connection||n.mozConnection||n.webkitConnection)?.saveData);}
async function representativePhoto(c,signal,bulk=false,seed=null,skipCurated=false){
 if(!skipCurated){const known=curatedPhoto(c);if(known)return known;}
 const key=keyOf(c)+':'+(qid(c)||c.name);
 if(previewCache.has(key))return previewCache.get(key);
 function remember(f,p,kind){const value={f,p,kind};previewCache.set(key,value);if(previewCache.size>40)previewCache.delete(previewCache.keys().next().value);return value;}
 async function file(name){const title=mediaFileTitle(name);if(!title||mapLike(title))return null;return (await inventoryMetadata([{title,context:''}],signal,500))[0]||null;}
 let ent=null,error=null;const q=qid(c);
 if(q){try{ent=seed&&'entity'in seed?seed.entity:(await api(WD,{action:'wbgetentities',ids:q,props:'labels|aliases|claims',languages:'ja|en'},signal)).entities?.[q];if(validPhotoEntity(c,ent,normalized,distance,qid)){for(const name of claimPhotoNames(ent)){const f=await file(name);if(f)return remember(f,null,'Wikidataで名称・座標を照合した代表画像');}}}catch(e){if(signal.aborted)throw e;error=e;}}
 let r=null;try{r=seed?.p?{chosen:seed.p}:await resolve(c,signal,bulk);}catch(e){if(signal.aborted)throw e;error=e;}
 const p=r?.chosen;if(!p||!strongMatch(p,c)){if(error)throw error;return null;}
 try{const f=await file(p.primary);if(f)return remember(f,p,'照合済み記事の代表画像');}catch(e){if(signal.aborted)throw e;error=e;}
 if(p.qid&&p.qid===q&&ent){for(const name of claimPhotoNames(ent)){try{const f=await file(name);if(f)return remember(f,p,'照合済み記事に対応する代表画像');}catch(e){if(signal.aborted)throw e;error=e;}}}
 try{const quick=await articleMedia(p,signal,500,rows=>rows.filter(x=>!mapLike(x.title)).slice(0,8));const s=articleState(c,p),photos=quick.length?quick:await morePhotos(s,signal,1);if(photos.length)return remember(photos[0],p,'照合済み記事・関連資料の画像（城本体とは限りません）');}catch(e){if(signal.aborted)throw e;error=e;}
 if(error)throw error;return null;
}

/* Shared approved information refresh and durable, independent photo cache. */
const archiveBase=new URL('./',location.href),archiveName='shiro-archive:'+archiveBase.href+':guide-photos-v2',approvalName='shiro-archive:'+archiveBase.href+':update-policy-v1',approvalKey=new URL('__castle_info_update__',archiveBase).href,archiveState=new URL('__castle_photo_cursor__',archiveBase).href;
const MAX_IMAGE=900000,MAX_MAP_IMAGE=2400000,BATCH=48,RETRY=86400000,REFRESH=90*86400000;
const photoIdentity=c=>String(c.id)+':'+c.name+':'+(qid(c)||'')+':'+String(c.area||'');
const imageKey=c=>new URL('__castle_saved_photo__/'+encodeURIComponent(photoIdentity(c)),archiveBase).href;
let photoBusy=false,lastPhotoStart=0,priority=null,autoPhotoController=null,autoPhotoRetryAt=0;
function photoAllowed(manual,mode,n,hidden){
 const c=n.connection||n.mozConnection||n.webkitConnection;
 if(n.onLine===false||c?.saveData===true||c?.type==='cellular'||hidden)return false;
 return manual===true||mode==='wifi'&&(c?.type==='wifi'||c?.type==='ethernet');
}
function photoMode(){return document.getElementById('info-sync-mode')?.value||'auto'}
function photoStatus(s){const n=document.getElementById('photo-sync-status');if(n)n.textContent=s;}
function imageDataSignature(value){
 if(typeof value!=='string')return false;const m=value.match(/^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]{16,24})/);if(!m)return false;
 try{const bytes=atob(m[2].slice(0,16));if(m[1]==='jpeg')return bytes.charCodeAt(0)===255&&bytes.charCodeAt(1)===216&&bytes.charCodeAt(2)===255;
 if(m[1]==='png')return bytes.charCodeAt(0)===137&&bytes.slice(1,4)==='PNG'&&bytes.charCodeAt(4)===13&&bytes.charCodeAt(5)===10&&bytes.charCodeAt(6)===26&&bytes.charCodeAt(7)===10;
 return bytes.slice(0,4)==='RIFF'&&bytes.slice(8,12)==='WEBP';}catch{return false;}
}
function validSavedPhoto(c,x){
 const f=x?.f;if(x?.id!==photoIdentity(c)||!Number.isFinite(x.at)||x.at>Date.now()+60000||!f||typeof f.title!=='string'||!f.title||typeof f.license!=='string'||typeof f.data!=='string'||f.data.length>Math.ceil((mapLike(f)||historicalKind(f)?MAX_MAP_IMAGE:MAX_IMAGE)/3)*4+100||!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(f.data))return false;
 if(!imageDataSignature(f.data))return false;
 if(f.source){if(!externalPhotoSource(f))return false;}else if(!secure(f.src,['upload.wikimedia.org'])||!new URL(f.src).pathname.startsWith('/wikipedia/commons/')||!secure(f.page,['commons.wikimedia.org']))return false;
 const cc=/^CC BY(?:-SA)? \d\.\d(?: [A-Z]{2,})?$/i.test(f.license),pd=/^(?:CC0|CC0 1\.0|Public domain|PDM(?: 1\.0)?)$/i.test(f.license);
 if(!cc&&!pd)return false;
 if(cc&&(!f.author||!matchesCCLicense(f.license,f.licenseUrl)))return false;
 if(f.source&&pd){const u=secure(f.licenseUrl,['creativecommons.org','www.creativecommons.org']);if(!u||new URL(u).pathname.replace(/\/+$/,'')!==(f.license==='CC0 1.0'?'/publicdomain/zero/1.0':'/publicdomain/mark/1.0'))return false;}
 return true;
}
async function readSavedPhoto(c,store){try{const cache=store||await caches.open(archiveName),r=await cache.match(imageKey(c));if(!r)return null;const x=await r.json();return validSavedPhoto(c,x)?x:null}catch{return null}}
function photoPool(){const map=new Map();for(const c of [...(window.CASTLES||[]),...(window.CASTLE_PREMIUM_DATA||[]),...(window.CASTLE_DIRECTORY_DATA||[]),...(window.CASTLE_MUSEUM_LAYER?.catalogue?.()||[])])if(c?.id!=null&&c?.name)map.set(photoIdentity(c),c);return [...map.values()];}
async function photoCount(pool){try{const s=await caches.open(archiveName),keys=new Set((await s.keys()).map(r=>r.url));return pool.filter(c=>keys.has(imageKey(c))).length}catch{return 0}}
async function readState(store){try{const x=await (await store.match(archiveState)).json();if(Number.isInteger(x.cursor)&&x.cursor>=0&&x.attempts&&typeof x.attempts==='object'){if(x.repairRevision!==4){x.attempts={};x.quickChecks={};x.mapChecks={};x.oldChecks={};x.cursor=0;x.repairRevision=4;}return x}}catch{}return {cursor:0,attempts:{},repairRevision:4};}
async function saveState(store,state){try{await store.put(archiveState,new Response(JSON.stringify(state),{headers:{'Content-Type':'application/json'}}))}catch{}}
const imageTransfers=new Map();
async function thumbnailTransfer(f,signal){
 const key=f.src,old=imageTransfers.get(key);if(old&&old.signal===signal)return old.promise;
 const promise=mediaRun(s=>thumbnailRaw(f,s),signal,'image',mapLike(f)||historicalKind(f)?MAX_MAP_IMAGE:MAX_IMAGE);
 imageTransfers.set(key,{signal,promise});if(imageTransfers.size>16)imageTransfers.delete(imageTransfers.keys().next().value);
 try{return await promise;}catch(e){if(imageTransfers.get(key)?.promise===promise)imageTransfers.delete(key);throw e;}
}
async function thumbnailData(f,signal){
 let last=Error('No valid image URL');for(const src of photoURLs(f)){if(signal.aborted)throw Error('Cancelled');try{return await thumbnailTransfer({...f,src},signal);}catch(e){last=e;if(signal.aborted||photoRateLimited(e))throw e;}}
 throw last;
}
async function checkDecodedPhoto(data,signal){
 if(typeof Image!=='function')return;
 await new Promise((resolve,reject)=>{const im=new Image();let done=false;const finish=err=>{if(done)return;done=true;clearTimeout(timer);signal.removeEventListener('abort',abort);im.onload=im.onerror=null;err?reject(err):resolve();};const abort=()=>finish(Error('Cancelled'));const timer=setTimeout(()=>finish(Error('Image decode timeout')),10000);
 im.onload=()=>finish(im.naturalWidth>0&&im.naturalHeight>0?null:Error('Image decode failed'));im.onerror=()=>finish(Error('Image decode failed'));if(signal.aborted)abort();else{signal.addEventListener('abort',abort,{once:true});im.src=data;}});
}
async function thumbnailRaw(f,signal){
 const maxImage=mapLike(f)||historicalKind(f)?MAX_MAP_IMAGE:MAX_IMAGE;
 const u=secure(f.src,['upload.wikimedia.org']);if(!u||!new URL(u).pathname.startsWith('/wikipedia/commons/'))throw Error('Image URL');
 const ctrl=new AbortController(),abort=()=>ctrl.abort(),timer=setTimeout(abort,12000);if(signal.aborted)abort();else signal.addEventListener('abort',abort,{once:true});
 let reader;try{const r=await fetch(u,{signal:ctrl.signal,credentials:'omit',referrerPolicy:'origin',redirect:'follow',cache:'default'}),mime=(r.headers.get('content-type')||'').split(';')[0].trim().toLowerCase();
 if(!r.ok){if([429,503].includes(r.status))mediaPause(r);throw Error('HTTP '+r.status);}const finalURL=secure(r.url||u,['upload.wikimedia.org']);if(!finalURL||!new URL(finalURL).pathname.startsWith('/wikipedia/commons/'))throw Error('Unexpected image redirect');if(!['image/jpeg','image/png','image/webp'].includes(mime)||Number(r.headers.get('content-length'))>maxImage)throw Error('Image type or size');
 const parts=[];let n=0;reader=r.body?.getReader();if(reader){for(;;){const {done,value}=await prepWait(reader.read(),ctrl.signal,14000);if(done)break;n+=value.byteLength;if(n>maxImage)throw Error('Image too large');parts.push(value)}}else{const b=new Uint8Array(await r.arrayBuffer());n=b.length;if(n>maxImage)throw Error('Image too large');parts.push(b)}
 if(n<16)throw Error('Empty image');const b=new Uint8Array(n);let offset=0;for(const p of parts){b.set(p,offset);offset+=p.length;}
 const jpeg=b[0]===255&&b[1]===216&&b[2]===255,png=b[0]===137&&b[1]===80&&b[2]===78&&b[3]===71,webp=String.fromCharCode(...b.slice(0,4))==='RIFF'&&String.fromCharCode(...b.slice(8,12))==='WEBP';
 if(mime==='image/jpeg'&&!jpeg||mime==='image/png'&&!png||mime==='image/webp'&&!webp)throw Error('Image signature');
 mediaStats.bytes+=n;if(typeof b.toBase64==='function')return 'data:'+mime+';base64,'+b.toBase64();if(typeof FileReader==='function'){const blob=new Blob([b],{type:mime});return await prepWait(new Promise((resolve,reject)=>{const f=new FileReader();f.onload=()=>resolve(f.result);f.onerror=()=>reject(f.error||Error('Image encoding'));f.onabort=()=>reject(Error('Cancelled'));f.readAsDataURL(blob);}),ctrl.signal,10000);}let raw='';for(let i=0;i<b.length;i+=8192)raw+=String.fromCharCode(...b.subarray(i,i+8192));return 'data:'+mime+';base64,'+btoa(raw);
 }finally{if(reader){try{Promise.resolve(reader.cancel()).catch(()=>{})}catch{}try{reader.releaseLock()}catch{}}clearTimeout(timer);signal.removeEventListener('abort',abort);}
}
function selectPhotoPack(main,extra,scope,area,identity){
 const eligible=c=>c?.id!=null&&!!c.name&&(scope==='all'||Number.isFinite(c.lat)&&Number.isFinite(c.lon));
 const pool=scope==='jp'?main.filter(c=>c.group!==3):scope==='eu'?main.filter(c=>c.group===3):scope==='area'?[...main,...extra].filter(c=>c.group!==3&&c.area===area):scope==='all'?[...main,...extra]:main;
 return [...new Map(pool.filter(eligible).map(c=>[identity(c),c])).values()];
}
// Exact-name/coordinate checks remain mandatory even when requests are batched.
function mediaFileTitle(name){if(typeof name!=='string'||!name)return '';const title='File:'+name.replace(/^(?:File|Image|ファイル|画像):/i,'');return title.length<=240&&!title.includes('|')&&(/\.(?:jpe?g|png|webp)$/i.test(title)||/\.svg$/i.test(title)&&mapLike(title))&&!rejectName.test(title.replace(/_/g,' '))?title:'';}
const fileKey=t=>normalized(String(t||'').replace(/_/g,' ').replace(/^(?:File|Image|ファイル|画像):/i,''));
function packedQueries(values,max=40,cap=6200){const out=[];let group=[],size=0;for(const value of values){const bytes=encodeURIComponent(value).length+3;if(group.length&&(group.length>=max||size+bytes>cap)){out.push(group);group=[];size=0;}group.push(value);size+=bytes;}if(group.length)out.push(group);return out;}

/* Lightweight first pass. Avoid article image inventories, revision lookups and
 * historical article parsing until real representative images have been saved.
 * Each small metadata group immediately hands its verified image to the writer. */

/* Immutable, pre-verified media shards. The public catalogue and binary hashes
 * are independent from app updates. No Wikimedia lookups are needed to import. */
const PHOTO_PACK_ROOT='https://raw.githubusercontent.com/NotBluetooth/castle-map-300/castle-photo-packs-v1/';
const PHOTO_PACK_LIMIT=8000000;
function parsePhotoPackIndex(j){
 if(!j||j.schema!==1||!Array.isArray(j.packs)||j.packs.length>5000)throw Error('写真パックの配信情報が不正です');
 const seen=new Set(),packs=[];
 for(const p of j.packs){
  if(!p||typeof p.sha256!=='string'||!/^[a-f0-9]{64}$/.test(p.sha256)||p.path!=='packs/'+p.sha256+'.json'||!Number.isSafeInteger(p.bytes)||p.bytes<2||p.bytes>PHOTO_PACK_LIMIT||!Array.isArray(p.ids)||!p.ids.length||p.ids.length>150||p.ids.some(id=>typeof id!=='string'||!id||id.length>1000)||seen.has(p.path))throw Error('写真パックの一覧が不正です');
  seen.add(p.path);packs.push(p);
 }
 return {packs};
}
async function photoPackFetch(path,signal,max){
 const r=await fetch(new URL(path,PHOTO_PACK_ROOT),{credentials:'omit',cache:path==='index.json'?'no-store':'force-cache',signal,redirect:'error'});
 if(!r.ok)throw Error('写真パック HTTP '+r.status);const declared=Number(r.headers.get('content-length'));
 if(declared>max)throw Error('写真パックが大きすぎます');
 const reader=r.body?.getReader();if(!reader){const b=new Uint8Array(await r.arrayBuffer());if(b.length>max)throw Error('写真パックが大きすぎます');return b;}
 let n=0,parts=[];try{for(;;){const v=await prepWait(reader.read(),signal,20000);if(v.done)break;n+=v.value.byteLength;if(n>max)throw Error('写真パックが大きすぎます');parts.push(v.value);}}finally{try{Promise.resolve(reader.cancel()).catch(()=>{});}catch{}}
 const out=new Uint8Array(n);let i=0;for(const x of parts){out.set(x,i);i+=x.length;}return out;
}
async function retryPackFetch(path,signal,max){for(let attempt=0;;attempt++){try{return await photoPackFetch(path,signal,max);}catch(e){if(signal.aborted||attempt>=2||!/network|load failed|failed to fetch|HTTP (408|500|502|503|504)\b|TypeError/i.test(String(e?.name)+' '+String(e?.message)))throw e;await prepWait(new Promise(r=>setTimeout(r,1000*2**attempt)),signal);}}}
let photoPackIndexCache=null;
async function loadPhotoPackIndex(signal){
 if(photoPackIndexCache&&Date.now()-photoPackIndexCache.at<600000)return photoPackIndexCache.value;
 const value=parsePhotoPackIndex(JSON.parse(new TextDecoder().decode(await boundedPrep(signal,12000,s=>photoPackFetch('index.json',s,6000000)))));
 photoPackIndexCache={at:Date.now(),value};return value;
}
async function importPhotoPacks(targets,store,keySet,signal,report,wanted,mapsOn,oldOn){
 const sites=new Map(targets.map(c=>[photoIdentity(c),c]));
 const index=await loadPhotoPackIndex(signal);
 const eligible=index.packs.filter(p=>p.ids.some(id=>sites.has(id)));
 let finished=0,saved=0,errors=0,received=0;const failures=[],coverage=new Set(),normal=new Map(),maps=new Set(),old=new Set();
 for(const p of eligible)for(const id of p.ids)if(sites.has(id))coverage.add(id);
 const jobs=eligible.filter(p=>p.ids.some(id=>{const c=sites.get(id);return c&&(!keySet.has(imageKey(c))||wanted>1||mapsOn||oldOn);}));
 report({finished,total:jobs.length,saved,errors,received,coverage:coverage.size});
 let cursor=0;
 const worker=async()=>{while(!signal.aborted&&cursor<jobs.length){
  const p=jobs[cursor++];try{await boundedPrep(signal,60000,async s=>{
   const data=await retryPackFetch(p.path,s,p.bytes);if(data.byteLength!==p.bytes)throw Error('写真パックの長さが一致しません');
   const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),x=>x.toString(16).padStart(2,'0')).join('');
   if(hash!==p.sha256)throw Error('写真パックの検証に失敗しました');
   const rows=JSON.parse(new TextDecoder().decode(data));if(!Array.isArray(rows)||rows.length>150)throw Error('写真パックの内容が不正です');
   for(const row of rows){if(s.aborted)throw Error('中止');const c=sites.get(row?.id);if(!c||!p.ids.includes(row.id))continue;
    const rep=row.representative===true,f=row.f,x={id:row.id,at:Date.now(),kind:String(row.kind||'事前収集済み資料画像').slice(0,250),f};
    if(!validSavedPhoto(c,x)){errors++;failures.push('無効な画像レコードを除外：'+c.name);continue;}
    const map=mapLike(f),historic=!!historicalKind(f);
    if(!rep&&(map&&!mapsOn||historic&&!oldOn||!map&&!historic&&wanted<=1))continue;
    const key=rep?imageKey(c):galleryKey(c,f);
    if(!rep&&!map&&!historic){const pages=normal.get(row.id)||new Set();if(!pages.has(f.page)&&pages.size>=Math.max(0,wanted-1))continue;pages.add(f.page);normal.set(row.id,pages);}
    if(keySet.has(key)){try{const old=await prepWait(store.match(key),s,15000),record=old&&await prepWait(old.json(),s,15000);if(validSavedPhoto(c,record))continue;}catch{}}
    try{await checkDecodedPhoto(f.data,s);}catch(e){if(s.aborted)throw e;errors++;failures.push('破損画像を除外：'+c.name);continue;}if(s.aborted)throw Error('中止');
    await prepWait(store.put(key,new Response(JSON.stringify(x),{headers:{'Content-Type':'application/json'}})),s,20000);if(s.aborted)throw Error('中止');keySet.add(key);saved++;
    document.dispatchEvent(new CustomEvent('castle-guide-photo-saved',{detail:{id:row.id,representative:rep}}));
   }
   received+=data.byteLength;
  });}catch(e){if(signal.aborted)return;if(/quota/i.test(String(e?.name)+' '+String(e?.message)))throw e;errors++;failures.push(String(e?.message||e).slice(0,100));}finished++;report({finished,total:jobs.length,saved,errors,received,coverage:coverage.size});
 }};
 const outcomes=await Promise.allSettled(Array.from({length:Math.min(4,jobs.length)},worker));const failure=outcomes.find(x=>x.status==='rejected');if(failure)throw failure.reason;
 return {coverage:coverage.size,saved,errors,failures,received,representative:[...sites.values()].filter(c=>keySet.has(imageKey(c))).length};
}

async function quickRepresentativeBatch(rows,signal,onImage,onStage=()=>{}){
 const pending=rows,savedIds=new Set(),warnings=[];onStage('代表写真：名称を照合中');
 const push=async(c,f,kind)=>{if(signal.aborted||savedIds.has(photoIdentity(c))||!f)return;try{if(await onImage(c,f,kind))savedIds.add(photoIdentity(c));}catch(e){if(signal.aborted||photoRateLimited(e)||/quota/i.test(String(e?.name)+' '+String(e?.message)))throw e;warnings.push(c.name+': '+String(e?.message||e).slice(0,100));}};
 for(const c of rows){const v=curatedPhoto(c);if(v)await push(c,v.f,v.kind);}
 const deliver=async candidates=>{
  const groups=packedQueries([...new Set(candidates.map(x=>x.title))],40);
  for(const titles of groups){if(signal.aborted)return;onStage('代表写真：出典・利用条件の確認 '+titles.length+'件');const results=await Promise.allSettled(titles.map(async title=>[fileKey(title),await queuedImageInfo(title,signal,500)]));const rejected=results.find(x=>x.status==='rejected'&&photoRateLimited(x.reason));if(rejected)throw rejected.reason;for(const x of results)if(x.status==='rejected')warnings.push(String(x.reason?.message||x.reason).slice(0,100));const byName=new Map(results.filter(x=>x.status==='fulfilled'&&x.value[1]).map(x=>x.value));onStage('代表写真：確認済み画像を保存 '+byName.size+'枚');
   const batch=candidates.filter(x=>titles.includes(x.title)&&!savedIds.has(photoIdentity(x.c)));const unique=new Map();for(const x of batch)if(byName.has(fileKey(x.title))){const id=photoIdentity(x.c),list=unique.get(id)||[];list.push(x);unique.set(id,list);}
   const writes=await Promise.allSettled([...unique.values()].map(async list=>{for(const x of list){if(savedIds.has(photoIdentity(x.c))||signal.aborted)break;await push(x.c,byName.get(fileKey(x.title)),x.kind);}}));const failure=writes.find(x=>x.status==='rejected');if(failure)throw failure.reason;
  }
 };
 for(const lang of ['ja','en']){
  if(signal.aborted)break;
  const sites=pending.filter(c=>!savedIds.has(photoIdentity(c))&&(lang==='ja'||c.group===3));
  const titles=[...new Set(sites.flatMap(c=>lang==='ja'?[c.name,...(TITLE_HINTS[c.id]||[]).filter(x=>/[^\x00-\x7f]/.test(x))]:[String(c.place||'').split(',')[0].trim(),...(TITLE_HINTS[c.id]||[])]).filter(t=>t&&!t.includes('|')))];
  for(const batch of packedQueries(titles,24)){
   if(signal.aborted)break;
   const raw=new Map();let cont=null;onStage('代表写真：'+(lang==='ja'?'日本語':'英語')+'の記事を照合 '+batch.length+'件');
   for(let k=0;k<3;k++){const j=await api(WP[lang],{action:'query',prop:'info|pageprops|coordinates|pageimages',redirects:1,ppprop:'wikibase_item|disambiguation',colimit:'max',coprimary:'primary',pilimit:'max',piprop:'name',pilicense:'free',titles:batch.join('|'),...(cont||{})},signal);
    for(const page of j.query?.pages||[]){const key=page.pageid||page.title;raw.set(key,{...(raw.get(key)||{}),...page});}cont=j.continue||null;if(!cont)break;}
   const candidates=[];
   for(const c of sites){if(savedIds.has(photoIdentity(c)))continue;const matches=[...raw.values()].map(r=>articleFrom(r,lang,c)).filter(p=>p&&strongMatch(p,c));const ids=new Set(matches.map(p=>p.qid||p.lang+':'+p.pageid));if(ids.size!==1)continue;const p=matches.find(p=>p.primary),title=mediaFileTitle(p?.primary);if(title&&!mapLike(title))candidates.push({c,title,kind:'名称・座標を照合した記事の代表画像'});}
   await deliver(candidates);
  }
 }
 const unresolved=pending.filter(c=>!savedIds.has(photoIdentity(c))&&qid(c)),ids=[...new Set(unresolved.map(qid))];
 for(const batch of packedQueries(ids,50)){
  if(signal.aborted)break;
  onStage('代表写真：識別子・位置を照合 '+batch.length+'件');const j=await api(WD,{action:'wbgetentities',ids:batch.join('|'),props:'labels|aliases|claims',languages:'ja|en'},signal),candidates=[];
  for(const c of unresolved){if(!batch.includes(qid(c))||savedIds.has(photoIdentity(c)))continue;const entity=j.entities?.[qid(c)];if(!validPhotoEntity(c,entity,normalized,distance,qid))continue;for(const name of claimPhotoNames(entity)){const title=mediaFileTitle(name);if(title&&!mapLike(title))candidates.push({c,title,kind:'Wikidataで名称・座標を照合した代表画像'});}}
  await deliver(candidates);
 }
 return {saved:savedIds.size,warnings};
}

async function prefetchPhotoBatch(rows,signal,needRepresentative=()=>true){
 const result=new Map(rows.map(c=>[photoIdentity(c),{entity:null,p:null,f:null,kind:'照合済み記事・関連資料の画像'}]));
 if(!rows.length)return result;
 const ids=[...new Set(rows.map(qid).filter(Boolean))],entities={};
 for(const batch of packedQueries(ids,50)){const j=await api(WD,{action:'wbgetentities',ids:batch.join('|'),props:'labels|aliases|claims|sitelinks',languages:'ja|en',sitefilter:'jawiki|enwiki|commonswiki'},signal);Object.assign(entities,j.entities||{});}
 for(const c of rows)result.get(photoIdentity(c)).entity=entities[qid(c)]||null;
 for(const lang of ['ja','en']){
  const pending=rows.filter(c=>!result.get(photoIdentity(c)).p&&(lang==='ja'||c.group===3||entities[qid(c)]?.sitelinks?.enwiki?.title));
  const titles=[...new Set(pending.map(c=>entities[qid(c)]?.sitelinks?.[lang+'wiki']?.title||(lang==='ja'?c.name:String(c.place||'').split(',')[0].trim())).filter(x=>x&&!x.includes('|')))];
  for(const batch of packedQueries(titles,40)){
   const params={action:'query',prop:'info|pageprops|coordinates|pageimages|revisions|images',redirects:1,ppprop:'wikibase_item|disambiguation',colimit:1,piprop:'name',pilicense:'free',rvprop:'ids|timestamp',imlimit:500,titles:batch.join('|')},rawPages=new Map();let cont=null;
   for(let round=0;round<4;round++){const j=await api(WP[lang],{...params,...(cont||{})},signal);for(const raw of j.query?.pages||[]){const key=raw.pageid||raw.title,prior=rawPages.get(key);rawPages.set(key,prior?{...prior,...raw,images:[...(prior.images||[]),...(raw.images||[])]}:raw);}cont=j.continue||null;if(!cont)break;}
   for(const c of pending){const seed=result.get(photoIdentity(c));if(seed.p)continue;for(const raw of rawPages.values()){const p=articleFrom(raw,lang,c);if(!p||!strongMatch(p,c))continue;
    // Incomplete inventory falls back to the original per-page lookup rather than treating it as complete.
    if(!cont)p.articleNames=[...new Set([p.primary,...(raw.images||[]).map(x=>x.title)].map(mediaFileTitle).filter(Boolean))];
    const e=entities[p.qid];if(e&&!e.missing)p.commonsEntity=e;
    seed.p=p;break;
   }}
  }
 }
 const requests=[],perSite=new Map();
 for(const c of rows){
  if(!needRepresentative(c))continue;const seed=result.get(photoIdentity(c)),ent=seed.entity,fromEntity=validPhotoEntity(c,ent,normalized,distance,qid)?claimPhotoNames(ent).map(mediaFileTitle).filter(Boolean):[];
  const direct=curatedPhoto(c);if(direct){seed.f=direct.f;seed.kind=direct.kind;continue;}const names=[...new Set([...fromEntity,mediaFileTitle(seed.p?.primary)].filter(t=>t&&!mapLike(t)))];perSite.set(photoIdentity(c),{names,fromEntity});requests.push(...names);
 }
 // One grouped imageinfo query for multiple representative files, including fallback P18 values.
 const files=await inventoryMetadata([...new Set(requests)].map(title=>({title,context:''})),signal,500),byName=new Map(files.map(f=>[fileKey(f.title),f]));
 for(const [id,x] of perSite){const seed=result.get(id);for(const name of x.names){const f=byName.get(fileKey(name));if(!f)continue;seed.f=f;seed.kind=x.fromEntity.includes(name)?'Wikidataで名称・座標を照合した代表画像':'名称・座標を照合した記事の代表画像';break;}}
 return result;
}
async function articleMedia(p,signal,width,select){
 if(!p||!Array.isArray(p.articleNames))return [];
 const rows=p.articleNames.map(title=>({title,context:''}));return inventoryMetadata(select(rows),signal,width);
}
const galleryIndex=keys=>{const map=new Map(),base=new URL('__castle_saved_gallery__/',archiveBase).href;for(const req of keys){if(!req.url.startsWith(base))continue;const rest=req.url.slice(base.length),slash=rest.indexOf('/');if(slash<0)continue;const prefix=base+rest.slice(0,slash+1),list=map.get(prefix)||[];list.push(req);map.set(prefix,list);}return map;};
async function saveExtraPhotos(c,representative,known,store,signal,wanted,seed){
 const unique=new Set([representative?.f?.page,...known.filter(f=>!mapLike(f)&&!historicalKind(f)).map(f=>f.page)].filter(Boolean));
 if(unique.size>=wanted)return {added:0,count:unique.size};
 const resolved=seed&&'resolvedArticle'in seed?{chosen:seed.resolvedArticle}:seed?.p?{chosen:seed.p}:await resolve(c,signal,true),p=resolved.chosen;
 if(!p||!strongMatch(p,c))return {added:0,count:unique.size};
 const normal=f=>!mapLike(f)&&!historicalKind(f);let candidates=(await articleMedia(p,signal,500,rows=>rows.filter(x=>!mapLike(x.title)&&!historicalHint(x.title)).slice(0,12))).filter(normal);if(new Set([...unique,...candidates.map(f=>f.page)]).size<wanted)candidates=[...new Map([...candidates,...(await morePhotos(articleState(c,p),signal,12)).filter(normal)].map(f=>[f.page,f])).values()];
 // Prefer a documented older image, then a documented newer image, without guessing dates.
 const year=f=>Number(String(f.date||'').match(/^(\d{4})(?:$|[-/年])/)?.[1])||0;
 const ordered=[...candidates.filter(f=>year(f)>1000&&year(f)<1946),...candidates.filter(f=>year(f)>=2000&&year(f)<=new Date().getFullYear()),...candidates];
 const selected=[];for(const f of ordered){if(unique.has(f.page)||unique.size>=wanted)continue;selected.push(f);unique.add(f.page);if(unique.size>=wanted)break;}
 // Queue independent image transfers concurrently, but limit actual network operations globally.
 const saved=await Promise.allSettled(selected.map(f=>storePhotoRecord(c,f,'照合済み記事・関連資料の画像（城本体とは限りません）',store,signal)));
 const fail=saved.find(x=>x.status==='rejected');if(fail)throw fail.reason;
 return {added:saved.filter(x=>x.value===true).length,count:unique.size};
}
// Share the article/category inventory between historical and map discovery.
const mediaInventories=new Map();
async function siteMediaInventory(p,signal){
 const key=p.lang+':'+p.pageid+':'+p.revid,previous=mediaInventories.get(key);
 if(previous?.signal===signal)return previous.promise;
 const promise=(async()=>{
  const names=new Map(),add=(title,context='')=>{if(typeof title!=='string')return;title='File:'+title.replace(/^(?:File|Image|ファイル|画像):/i,'');if(title.length>240||!(/\.(?:jpe?g|png|webp)$/i.test(title)||/\.svg$/i.test(title)&&mapLike(title))||rejectName.test(title.replace(/_/g,' ')))return;const k=normalized(title.replace(/_/g,' ')),old=names.get(k);if(!old||context&&!old.context)names.set(k,{title,context});};
  if(Array.isArray(p.articleNames)){for(const title of p.articleNames)add(title);}else{const a=await api(WP[p.lang],{action:'query',prop:'images',pageids:p.pageid,imlimit:50},signal);for(const x of a.query?.pages?.[0]?.images||[])add(x.title);}
  if(/^Q[1-9]\d*$/.test(p.qid)){
   const e=p.commonsEntity||(await api(WD,{action:'wbgetentities',ids:p.qid,props:'sitelinks|claims',sitefilter:'commonswiki'},signal)).entities?.[p.qid],site=e?.sitelinks?.commonswiki?.title,claim=(e?.claims?.P373||[]).find(x=>x.rank!=='deprecated')?.mainsnak?.datavalue?.value,category=typeof site==='string'&&site.startsWith('Category:')?site:typeof claim==='string'?'Category:'+claim:'';
   if(category&&!category.includes('|')&&category.length<250){
    const sub=new Set();let cont={};
    for(let i=0;i<2;i++){const r=await api(COMMONS,{action:'query',list:'categorymembers',cmtitle:category,cmnamespace:'6|14',cmtype:'file|subcat',cmlimit:75,...cont},signal);for(const x of r.query?.categorymembers||[]){if(x.ns===6)add(x.title);else if(x.ns===14&&historicalCategory(x.title)&&x.title.length<240&&!x.title.includes('|'))sub.add(x.title);}if(!r.continue)break;cont=r.continue;}
    for(const t of [...sub].slice(0,2)){const r=await api(COMMONS,{action:'query',list:'categorymembers',cmtitle:t,cmnamespace:6,cmtype:'file',cmlimit:35},signal);for(const x of r.query?.categorymembers||[])add(x.title,t);}
   }
  }
  return [...names.values()];
 })();
 mediaInventories.set(key,{signal,promise});if(mediaInventories.size>32)mediaInventories.delete(mediaInventories.keys().next().value);
 try{return await promise;}catch(e){if(mediaInventories.get(key)?.promise===promise)mediaInventories.delete(key);throw e;}
}
// Coalesce metadata requests from all site workers. Preserve provenance per site.
const metadataJobs=new WeakMap();
function metadataSession(signal){let s=metadataJobs.get(signal);if(!s){s={widths:new Map()};metadataJobs.set(signal,s);}return s;}
async function flushImageInfo(s,signal,width){
 s.timer=null;const pending=[...s.pending.values()];s.pending.clear();
 const groups=packedQueries(pending.map(x=>x.title),40);
 const byKey=new Map(pending.map(x=>[fileKey(x.title),x]));
 for(const titles of groups){
  const jobs=titles.map(t=>byKey.get(fileKey(t)));
  try{
   const params={action:'query',prop:'imageinfo',titles:titles.join('|'),redirects:1,iiprop:'url|size|mime|thumbmime|extmetadata',iiurlwidth:width,iilimit:1,iiextmetadatafilter:'Artist|Credit|Attribution|AttributionRequired|LicenseShortName|LicenseUrl|ImageDescription|DateTimeOriginal|NonFree|Restrictions',iiextmetadatalanguage:'en'};
   const files=new Map(),redirects=new Map();let cont=null;
   for(let round=0;round<8;round++){const j=await api(COMMONS,{...params,...(cont||{})},signal);for(const x of [...(j.query?.normalized||[]),...(j.query?.redirects||[])])redirects.set(fileKey(x.from),fileKey(x.to));for(const raw of j.query?.pages||[]){const f=extractPhoto(raw),key=fileKey(raw.title);if(f)files.set(key,f);else if((raw.imageinfo?.length||raw.missing||raw.invalid)&&!files.has(key))files.set(key,null);}cont=j.continue||null;if(!cont)break;}
   for(const task of jobs){let key=task.key;const seen=new Set();for(let i=0;i<8&&redirects.has(key)&&!seen.has(key);i++){seen.add(key);const target=redirects.get(key);if(target===key)break;key=target;}const f=files.get(key)||null;
    if(cont&&!files.has(key)){s.cache.delete(task.key);task.reject(Error('Incomplete image metadata'));}else{task.done=true;task.resolve(f);}
   }
  }catch(e){for(const task of jobs){s.cache.delete(task.key);task.reject(e);}}
 }
 if(s.cache.size>1800)for(const [k,v] of s.cache){if(v.done)s.cache.delete(k);if(s.cache.size<=1200)break;}
}
function queuedImageInfo(title,signal,width){
 const session=metadataSession(signal);let s=session.widths.get(width);if(!s){s={pending:new Map(),cache:new Map(),timer:null};session.widths.set(width,s);}
 const key=fileKey(title),old=s.cache.get(key);if(old){mediaStats.merged++;return old.promise;}
 const task={key,title,done:false};task.promise=new Promise((resolve,reject)=>{task.resolve=resolve;task.reject=reject;});s.cache.set(key,task);s.pending.set(key,task);
 if(s.timer===null)s.timer=setTimeout(()=>{flushImageInfo(s,signal,width);},12);
 return task.promise;
}
async function inventoryMetadata(rows,signal,width){
 if(signal.aborted)throw Error('Cancelled');width=width<=500?500:960;
 const items=[...new Map(rows.map(x=>({title:mediaFileTitle(x.title),context:x.context||''})).filter(x=>x.title).map(x=>[fileKey(x.title),x])).values()];
 const settled=await Promise.allSettled(items.map(async x=>{const f=await queuedImageInfo(x.title,signal,width);return f&&x.context?{...f,historicContext:x.context}:f;}));const failed=settled.find(x=>x.status==='rejected');const files=settled.filter(x=>x.status==='fulfilled'&&x.value).map(x=>x.value);if(failed&&!files.length)throw failed.reason;return [...new Map(files.map(f=>[f.page,f])).values()];
}
async function saveHistoricPhotos(c,known,store,signal,seed){
 const existing=new Map(known.filter(f=>historicalKind(f)).map(f=>[f.page,f]));
 // Search for dated sources even when undated candidates already fill the suggested quota.
 if([...existing.values()].filter(f=>historicalKind(f)==='dated').length>=2)return {added:0,pages:[...existing.keys()],dated:[...existing.values()].filter(f=>historicalKind(f)==='dated').map(f=>f.page)};
 const p=seed?.resolvedArticle||seed?.p;if(!p||!strongMatch(p,c))return {added:0,pages:[...existing.keys()],dated:[...existing.values()].filter(f=>historicalKind(f)==='dated').map(f=>f.page)};
 const rank=x=>historicalHint(x.title)?3:x.context?2:/(?:^|[^\d])(?:1[5-9]\d{2})(?:[^\d]|$)/.test(x.title)?1:0;
 const candidates=new Map(),add=files=>{for(const f of files)if(historicalKind(f)&&!existing.has(f.page))candidates.set(f.page,f);},enough=()=>[...candidates.values(),...existing.values()].filter(f=>historicalKind(f)==='dated').length>=2;
 add(await articleMedia(p,signal,960,rows=>rows.filter(x=>!mapLike(x.title)&&rank(x)>0).sort((a,b)=>rank(b)-rank(a)).slice(0,12)));
 if(!enough()){const names=(await siteMediaInventory(p,signal)).filter(x=>!mapLike(x.title)).sort((a,b)=>rank(b)-rank(a)).slice(0,36);for(let i=0;i<names.length&&!signal.aborted&&!enough();i+=12)add(await inventoryMetadata(names.slice(i,i+12),signal,960));}
 const ordered=[...candidates.values()].sort((a,b)=>historicalRank(b)-historicalRank(a)),selected=[];
 const currentDated=[...existing.values()].filter(f=>historicalKind(f)==='dated').length;
 // Max two new files, with verified dates preferred. Do not delete user-visible earlier saves.
 for(const f of ordered){if(selected.length>=2)break;if(historicalKind(f)==='dated'&&currentDated+selected.filter(x=>historicalKind(x)==='dated').length<2||historicalKind(f)==='candidate'&&existing.size+selected.length<2)selected.push(f);}
 const result=await Promise.allSettled(selected.map(f=>storePhotoRecord(c,f,'歴史資料（原典の年代と利用条件を表示）',store,signal)));
 let added=0;for(let i=0;i<selected.length;i++)if(result[i].status==='fulfilled'){existing.set(selected[i].page,selected[i]);if(result[i].value)added++;}
 const failure=result.find(x=>x.status==='rejected');if(failure)throw failure.reason;
 return {added,pages:[...existing.keys()],dated:[...existing.values()].filter(f=>historicalKind(f)==='dated').map(f=>f.page)};
}
async function saveGuideMaps(c,known,store,signal,seed){
 const existing=new Set(known.filter(mapLike).map(f=>f.page));if(existing.size>=2)return {added:0,pages:[...existing]};
 const p=seed?.resolvedArticle||seed?.p;if(!p||!strongMatch(p,c))return {added:0,pages:[...existing]};
 let added=0;const save=async files=>{
  const selected=files.filter(f=>mapLike(f)&&!existing.has(f.page)).slice(0,2-existing.size);
  const results=await Promise.allSettled(selected.map(f=>storePhotoRecord(c,f,'案内図・古地図候補（原典・年代を確認）',store,signal)));
  for(let j=0;j<selected.length;j++)if(results[j].status==='fulfilled'){existing.add(selected[j].page);if(results[j].value)added++;}
  const failure=results.find(x=>x.status==='rejected');if(failure)throw failure.reason;
 };
 await save(await articleMedia(p,signal,960,rows=>rows.filter(x=>mapLike(x.title)).slice(0,12)));
 if(existing.size<2){const names=(await siteMediaInventory(p,signal)).filter(x=>mapLike(x.title)).slice(0,12);for(let i=0;i<names.length&&existing.size<2&&!signal.aborted;i+=6)await save(await inventoryMetadata(names.slice(i,i+6),signal,960));}
 return {added,pages:[...existing]};
}
async function mountMaps(root,c){
 const ctrl=visibleController(root),signal=ctrl.signal,token=el('p','保存済みの案内図・古地図を確認中…','guide-note'),grid=el('div',null,'wiki-gallery');root.append(token,grid);
 let busy=false;const alive=()=>root.isConnected&&!signal.aborted,retry=btn('案内図を再取得',()=>run(true));retry.hidden=true;root.append(retry);
 const paint=rows=>{if(!alive())return;grid.replaceChildren();for(const f of rows)showPhoto(grid,{...f,remoteSrc:f.src,src:f.data});};
 async function run(force=false){if(busy||!alive())return;busy=true;retry.hidden=true;try{let known=await readGallery(c),saved=known.filter(mapLike);paint(saved);if(!alive())return;if(saved.length>=2){token.textContent='保存済み案内図・古地図 '+saved.length+'枚。現在の通行可否は原典で確認してください。';return;}if(!visiblePhotoAllowed(navigator,document.hidden,force)){token.textContent=saved.length?'保存済みの図を表示中。':'未保存です。通信回復時に自動取得します。';return;}
 token.textContent='不足している案内図・古地図を照合中…';const r=await resolve(c,signal,false,true);if(!r.chosen||!strongMatch(r.chosen,c)){token.textContent='一致する案内図の資料を特定できませんでした。';retry.hidden=false;return;}const store=await caches.open(archiveName);await saveGuideMaps(c,known,store,signal,{resolvedArticle:r.chosen});saved=(await readGallery(c,store)).filter(mapLike);paint(saved);if(alive()){token.textContent=saved.length?'関連資料 '+saved.length+'枚。現在の公開範囲とは異なる場合があります。':'利用条件を確認できる図は見つかりませんでした。';retry.hidden=!saved.length?false:saved.length>=2;}}catch{if(alive()){token.textContent='図の取得に失敗しました。保存済み画像は維持します。';retry.hidden=false;}}finally{busy=false;}}
 window.addEventListener('online',()=>run(),{signal});await run();
}

// Demand-driven, separately attributed reference information. Never overwrite official facts.
const referenceCacheName='shiro-archive:'+archiveBase.href+':visible-reference-v1',referenceAttempts=new Map();
const referenceKey=c=>new URL('__castle_visible_reference__/'+encodeURIComponent(photoIdentity(c)),archiveBase).href;
function referenceModeSections(sections,modes){
 const tests={traffic:/交通|アクセス|行き方|見学|利用案内|開館|transport|access|visit|opening/i,museum:/博物館|資料館|展示|収蔵|施設|文化財|museum|exhibit|collection|visitor/i,history:/歴史|沿革|築城|戦|城主|時代|history|origin|construction|siege/i,sights:/構造|遺構|建築|縄張|特徴|見どころ|architecture|structure|design|remains/i};
 const selected=[];for(const mode of modes){if(mode==='overview'||mode==='history'){if(sections[0]&&!selected.includes(sections[0]))selected.push(sections[0]);}const test=tests[mode];if(test)for(const s of sections.filter(x=>test.test(x.title)).slice(0,4))if(!selected.includes(s))selected.push(s);}return selected.slice(0,8);
}
function extractReference(html,lead){
 const t=document.createElement('template');t.innerHTML=String(html||'');t.content.querySelectorAll('script,style,link,meta,iframe,object,embed,figure,table,form,.reference,.reflist,.navbox,.mw-editsection,.hatnote,.metadata,.infobox,.mw-references-wrap,.noprint').forEach(n=>n.remove());
 const result=[];let part={title:'概要',text:''},remaining=32000;const flush=()=>{if(part.text.trim())result.push({title:part.title,text:part.text.trim()});};
 for(const n of t.content.querySelectorAll('h2,h3,h4,p,li,dd')){if(remaining<=0||result.length>=40)break;if(/^H[234]$/.test(n.tagName)){flush();part={title:n.textContent.trim().slice(0,180)||'関連情報',text:''};continue;}if(n.closest('li,dd')&&n.closest('li,dd')!==n||n.querySelector('ul,ol'))continue;const text=n.textContent.trim().replace(/\s+/g,' ').slice(0,Math.max(0,Math.min(2500,remaining,4500-part.text.length-2)));if(!text)continue;part.text+=(part.text?'\n\n':'')+text;remaining-=text.length+2;}
 if(result.length<40)flush();if(!result.length&&lead)result.push({title:'概要',text:String(lead).slice(0,1200)});return result;
}
function validReference(c,x){return !!x&&x.id===photoIdentity(c)&&Number.isFinite(x.at)&&x.at<=Date.now()+60000&&x.p&&['ja','en'].includes(x.p.lang)&&Number.isSafeInteger(x.p.pageid)&&x.p.pageid>0&&Number.isSafeInteger(x.p.revid)&&x.p.revid>0&&typeof x.p.title==='string'&&typeof x.p.lead==='string'&&strongMatch(x.p,c)&&Array.isArray(x.sections)&&x.sections.length>0&&x.sections.length<=40&&x.sections.every(s=>typeof s.title==='string'&&s.title.length<=180&&typeof s.text==='string'&&s.text.length<=4500)&&x.sections.reduce((n,s)=>n+s.text.length,0)<=34000;}
function visibleController(root){
 const ctrl=new AbortController(),signal=ctrl.signal,dlg=root.closest('dialog');foregroundMedia.add(signal);
 if(dlg)dlg.addEventListener('close',()=>{if(!dlg.open)ctrl.abort();},{once:true,signal});
 if(typeof MutationObserver==='function'){const observer=new MutationObserver(()=>{if(!root.isConnected)ctrl.abort();});observer.observe(document.documentElement,{childList:true,subtree:true});signal.addEventListener('abort',()=>observer.disconnect(),{once:true});}
 return ctrl;
}
async function readReference(c){try{const cache=await caches.open(referenceCacheName),r=await cache.match(referenceKey(c)),x=r&&await r.json();return validReference(c,x)?x:null;}catch{return null;}}
async function storeReference(c,x){try{const cache=await caches.open(referenceCacheName);await cache.put(referenceKey(c),new Response(JSON.stringify(x),{headers:{'Content-Type':'application/json'}}));const keys=await cache.keys();for(const req of keys.slice(0,Math.max(0,keys.length-200)))await cache.delete(req);return true;}catch{return false;}}
function mountAutoReference(root,c,modes=['overview']){
 if(!modes.length||!root.isConnected)return;
 const ctrl=visibleController(root),signal=ctrl.signal,body=el('div',null,'wiki-auto-reference-body'),status=el('p','不足している情報の保存状況を確認中…','guide-note');status.setAttribute('role','status');root.append(el('h4','不足情報の自動補完'),status,body);
 let busy=false,shown=false,loaded=false,cached=null;const alive=()=>!signal.aborted&&root.isConnected;
 const retry=btn('再取得する',()=>load(true));retry.hidden=true;root.append(retry);
 function paint(x,stored){if(!alive())return;const sections=referenceModeSections(x.sections,modes);body.replaceChildren();articleHeader(body,x.p,false);note(body,'名称・位置／識別子を照合したWikipedia参考資料です。公式の料金・開館時間・交通・歴史の確定情報とは別枠です。');for(const [i,s] of sections.entries()){const item=el('details',null,'wiki-section');item.open=i===0;item.append(el('summary',s.title));for(const p of s.text.split('\n\n'))item.append(el('p',p,'wiki-lead'));body.append(item);}if(!sections.length)note(body,'該当項目を補える記事の節は見つかりません。');const links=el('div',null,'wiki-links');addLink(links,'参照版 ↗',articleUrl(x.p,true));const hist=new URL(articleUrl(x.p));hist.searchParams.set('action','history');addLink(links,'執筆者・編集履歴 ↗',hist.href);addLink(links,'CC BY-SA 4.0 ↗',LICENSE);body.append(links);status.textContent=(stored?'保存済み参考資料（圏外でも閲覧可）':'オンライン参考資料（端末保存未確認）')+' ／ '+new Date(x.at).toLocaleDateString('ja-JP');shown=true;loaded=true;retry.hidden=true;}
 async function load(force=false){if(busy||!alive())return;busy=true;retry.disabled=true;try{if(!cached)cached=await readReference(c);if(!alive())return;if(cached&&!shown)paint(cached,true);if(cached&&!force&&Date.now()-cached.at<30*86400000)return;
  if(!visiblePhotoAllowed(navigator,document.hidden,force)){if(!shown){status.textContent='オフライン・節約設定：通信可能時に自動照合します。';retry.hidden=false;}return;}
  const id=photoIdentity(c),last=referenceAttempts.get(id)||0;if(!force&&Date.now()-last<600000){if(!shown){status.textContent='照合済みの参考資料はまだありません。';retry.hidden=false;}return;}if(!force&&loaded&&!cached)return;
  status.textContent='表示中の地点の不足情報を照合中…';const r=await resolve(c,signal,false,true),p=r.chosen;if(!alive())return;
  if(!p||!strongMatch(p,c)||!Number.isSafeInteger(p.revid)){referenceAttempts.set(id,Date.now());if(referenceAttempts.size>300)referenceAttempts.delete(referenceAttempts.keys().next().value);status.textContent='一致する資料を特定できませんでした。未確認の情報は採用しません。';retry.hidden=false;return;}
  const j=await api(WP[p.lang],{action:'parse',oldid:p.revid,prop:'text|revid',disableeditsection:1,disablelimitreport:1},signal),a=j.parse;
  if(!a||a.pageid!==p.pageid||a.revid!==p.revid)throw Error('Reference identity mismatch');if(!alive())return;
  const x={id,at:Date.now(),p:{lang:p.lang,pageid:p.pageid,revid:p.revid,title:p.title,qid:p.qid,km:p.km,lead:p.lead},sections:extractReference(a.text,p.lead)};
  if(!validReference(c,x))throw Error('Reference validation failed');const stored=await storeReference(c,x);if(alive()){cached=stored?x:null;paint(x,stored);}
 }catch(e){if(alive()){status.textContent=shown?'追加取得に失敗しました。保存済み資料を維持します。':'参考資料の取得に失敗しました。通信回復後に再試行できます。';retry.hidden=false;}}finally{busy=false;retry.disabled=false;}}
 window.addEventListener('online',()=>load(),{signal});document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!loaded)load();},{signal});const refreshTimer=setInterval(()=>{if(!loaded&&!busy&&visiblePhotoAllowed(navigator,document.hidden)&&Date.now()>=mediaPauseUntil)load();},600000);signal.addEventListener('abort',()=>clearInterval(refreshTimer),{once:true});load();
}

function galleryPrefix(c){return new URL('__castle_saved_gallery__/'+encodeURIComponent(photoIdentity(c))+'/',archiveBase).href;}
function galleryKey(c,f){return galleryPrefix(c)+encodeURIComponent(f.page);}
async function readGallery(c,store,indexed=null){
 try{const s=store||await caches.open(archiveName),prefix=galleryPrefix(c),out=new Map();
  const list=(indexed||await s.keys()).filter(r=>r.url.startsWith(prefix));for(let i=0;i<list.length;i+=4)await Promise.all(list.slice(i,i+4).map(async req=>{try{const r=await s.match(req),x=await r.json();if(validSavedPhoto(c,x)&&req.url===galleryKey(c,x.f))out.set(x.f.page,x.f);}catch{}}));
  return [...out.values()];
 }catch{return [];}
}
async function storePhotoRecord(c,f,kind,store,signal,representative=false,replace=false){
 const key=representative?imageKey(c):galleryKey(c,f);
 const old=await prepWait(store.match(key),signal,20000);if(!replace&&old){try{const x=await old.json();if(validSavedPhoto(c,x))return false;}catch{}}
 if(signal.aborted)throw Error('Cancelled');
 const data=await thumbnailData(f,signal);await checkDecodedPhoto(data,signal);
 if(signal.aborted)throw Error('Cancelled');
 const x={id:photoIdentity(c),at:Date.now(),kind,f:{...f,data}};
 if(!validSavedPhoto(c,x))throw Error('Invalid photo');
 await prepWait(store.put(key,new Response(JSON.stringify(x),{headers:{'Content-Type':'application/json'}})),signal,20000);
 if(signal.aborted)throw Error('中止');document.dispatchEvent(new CustomEvent('castle-guide-photo-saved',{detail:{id:x.id,representative}}));
 return true;
}
// Visible photos share the bounded network queue with bulk downloads.
// The detail screen must never block on bulk archive downloads.
let visiblePackRetryAt=0,photoStatusTimer=null;
function queuePhotoStatus(){if(photoStatusTimer!==null)return;photoStatusTimer=setTimeout(()=>{photoStatusTimer=null;initPhotoStatus().catch(()=>{});},1800);}
async function readVisiblePack(c,store,signal){
 if(Date.now()<visiblePackRetryAt&&!photoPackIndexCache)return null;
 let index;
 try{index=await boundedPrep(signal,1500,s=>loadPhotoPackIndex(s));}
 catch(e){if(signal.aborted)throw e;visiblePackRetryAt=Date.now()+30000;return null;}
 if(!index.packs.some(p=>p.ids.includes(photoIdentity(c))))return null;
 try{await boundedPrep(signal,4000,s=>importPhotoPacks([c],store,new Set(),s,()=>{},1,false,false));}
 catch(e){if(signal.aborted)throw e;}
 return readSavedPhoto(c,store);
}
// A gallery fallback only needs one validated non-map image, not every large record.
async function readFirstGallery(c,signal){
 try{const store=await caches.open(archiveName),prefix=galleryPrefix(c),keys=(await store.keys()).filter(r=>r.url.startsWith(prefix));let fallback=null;
  for(let i=0;i<keys.length&&!signal.aborted;i+=2){
   const rows=await Promise.all(keys.slice(i,i+2).map(async req=>{try{const r=await store.match(req),x=r&&await r.json();return validSavedPhoto(c,x)&&req.url===galleryKey(c,x.f)&&!mapLike(x.f)?x.f:null;}catch{return null;}}));
   for(const f of rows){if(!f)continue;if(!historicalKind(f))return f;if(!fallback)fallback=f;}
  }
  return signal.aborted?null:fallback;
 }catch{return null;}
}
async function saveOneRepresentative(c,signal,force=false,onCandidate=()=>{}){
 if(!visiblePhotoAllowed(navigator,document.hidden,true))throw Error('Network unavailable');
 let store=null;try{store=await caches.open(archiveName);}catch{}
 if(!force&&store){const x=await readSavedPhoto(c,store);if(x)return {status:'saved',record:x};if(!curatedPhoto(c)){const packed=await readVisiblePack(c,store,signal);if(packed)return {status:'saved',record:packed};}}
 if(force)previewCache.delete(keyOf(c)+':'+(qid(c)||c.name));
 let v=await representativePhoto(c,signal,false,null,false);const tried=new Set();
 for(let i=0;i<4&&v?.f;i++){
  if(signal.aborted)throw Error('Cancelled');const kind=v.kind||'照合済み資料画像',f=v.f;if(tried.has(f.page))break;tried.add(f.page);
  onCandidate({kind,f});
  if(force)for(const src of photoURLs(f))imageTransfers.delete(src);
  if(!store){onCandidate({kind,f});return {status:'online',record:{kind,f}};}
  try{await storePhotoRecord(c,f,kind,store,signal,true,force);const x=await readSavedPhoto(c,store);if(x){queuePhotoStatus();return {status:'saved',record:x};}throw Error('Photo save failed');}
  catch(e){if(signal.aborted||photoRateLimited(e))throw e;if(i<3){previewCache.delete(keyOf(c)+':'+(qid(c)||c.name));let alternative=null;try{const p=v.p||(await resolve(c,signal,false,true)).chosen;if(p&&strongMatch(p,c)){const list=await articleMedia(p,signal,500,rows=>rows.filter(x=>!mapLike(x.title)).slice(0,18));const candidate=list.find(x=>!tried.has(x.page)&&!mapLike(x));if(candidate)alternative={f:candidate,p,kind:'照合済み記事の別画像（城本体とは限りません）'};}if(!alternative&&curatedPhoto(c)){const x=await representativePhoto(c,signal,false,null,true);if(x?.f&&!tried.has(x.f.page))alternative=x;}}catch(err){if(signal.aborted||photoRateLimited(err))throw err;}if(alternative){v=alternative;continue;}}onCandidate({kind,f});return {status:'online',record:{kind,f}};}
 }
 return {status:'missing'};
}
function prepWait(promise,signal,timeout=0){
 return new Promise((resolve,reject)=>{
  let settled=false,timer=null;
  const finish=(fn,v)=>{if(settled)return;settled=true;if(timer!==null)clearTimeout(timer);signal?.removeEventListener('abort',abort);fn(v);};
  const abort=()=>finish(reject,Error('中止'));
  Promise.resolve(promise).then(v=>finish(resolve,v),e=>finish(reject,e));
  if(signal?.aborted){abort();return;}
  signal?.addEventListener('abort',abort,{once:true});
  if(timeout>0)timer=setTimeout(()=>finish(reject,Error('応答がタイムアウトしました')),timeout);
 });
}

async function boundedPrep(parent,ms,run,priority=false){
 const local=new AbortController(),cancel=()=>local.abort();
 if(parent?.aborted)cancel();else parent?.addEventListener('abort',cancel,{once:true});
 if(priority)foregroundMedia.add(local.signal);
 try{return await prepWait(Promise.resolve().then(()=>{if(local.signal.aborted)throw Error('中止');return run(local.signal);}),local.signal,ms);}
 finally{foregroundMedia.delete(local.signal);local.abort();parent?.removeEventListener('abort',cancel);}
}
function idlePrep(run,signal,onProgress=()=>{},idle=180000){
 return new Promise((resolve,reject)=>{
  let timer=null,done=false;const local=new AbortController();
  const finish=(fn,value)=>{if(done)return;done=true;clearTimeout(timer);signal?.removeEventListener('abort',cancel);local.abort();fn(value);};
  const cancel=()=>finish(reject,Error('中止'));
  const reset=()=>{clearTimeout(timer);timer=setTimeout(()=>finish(reject,Error('通信・保存の応答が途絶えました。取得済み分は再利用できます')),idle);};
  if(signal?.aborted){cancel();return;}signal?.addEventListener('abort',cancel,{once:true});reset();
  Promise.resolve().then(()=>{if(done)throw Error('中止');return run(local.signal,(message,...rest)=>{if(done)return;reset();onProgress(message,...rest);});}).then(v=>finish(resolve,v),e=>finish(reject,e));
 });
}
async function runTravelInfoSteps(steps,signal,report){
 return Promise.all(steps.map(async step=>{
  if(signal?.aborted)return {id:step.id,ok:false,status:'中止'};
  report(step.id,'取得中…',false);
  let result;const local=new AbortController(),cancel=()=>local.abort();signal?.addEventListener('abort',cancel,{once:true});if(signal?.aborted)cancel();try{const reportStep=message=>{if(!local.signal.aborted)report(step.id,message,false);};if(step.id==='history'||step.id==='map-batch'||step.id==='bgm')result=await idlePrep(step.run,local.signal,reportStep,step.id==='map-batch'?360000:180000);else{const limit=step.id==='update'||step.id==='offline-info'?125000:35000;result=await prepWait(Promise.resolve().then(()=>step.run(local.signal,reportStep)),local.signal,limit);}}catch(e){result={ok:false,status:signal?.aborted?'中止':'取得に失敗：'+String(e?.message||e).slice(0,100)+'。保存済み情報を維持。'};}finally{local.abort();signal?.removeEventListener('abort',cancel);}
  const row={id:step.id,ok:result?.ok===true,status:result?.status||'結果を確認できませんでした。',reload:result?.reload===true};
  if(result?.date)row.date=result.date;if(typeof result?.version==='string')row.version=result.version;report(row.id,row.status,true);return row;
 }));
}
// Only automatic and visible-detail lookups stop when hidden. An explicitly approved batch continues while the page is alive.
// A limited retry honors the provider's Retry-After and never retries storage failures.
async function retryBulkPhoto(run,signal,onWait=()=>{},pauseUntil=()=>mediaPauseUntil,wait=(ms,s)=>prepWait(new Promise(r=>setTimeout(r,ms)),s)){
 for(let attempt=0;;attempt++){if(signal?.aborted)throw Error('中止');try{return await run();}catch(e){const message=String(e?.name)+' '+String(e?.message),limited=photoRateLimited(e);if(signal?.aborted||attempt>=3||/quota/i.test(message)||(!limited&&!/network|load failed|failed to fetch|HTTP (408|500|502|504)\b/i.test(message)))throw e;const delay=limited?Math.max(15000,pauseUntil()-Date.now()):1000*2**attempt;if(delay>120000)throw Error('提供元の再取得制限が長いため停止。時間を空けて再試行してください。');onWait((limited?'提供元の通信制限':'一時的な通信エラー')+'：'+Math.ceil(delay/1000)+'秒待機して再試行（'+(attempt+1)+'/3）');await wait(delay,signal);}}
}
function explicitPrepAllowed(n){return photoAllowed(true,'manual',n,false);}
function travelPrepNetwork(n){const c=n.connection||n.mozConnection||n.webkitConnection;if(n.onLine===false)return {allow:false,text:'オフライン：保存済み情報は利用できます'};if(c?.saveData||c?.type==='cellular')return {allow:false,text:'モバイル通信・節約設定：新規取得を停止'};if(c?.type==='wifi'||c?.type==='ethernet')return {allow:true,text:'Wi-Fi・有線接続：保存できます'};return {allow:true,text:'接続中：Wi-Fiか確認してから保存してください'};}
function travelPrepProgress(target,infoTotal,infoDone,firstChecked,scanned,done){
 const safe=(v,max)=>Math.max(0,Math.min(max,Number.isFinite(v)?v:0));
 target=Math.max(0,Number.isFinite(target)?Math.floor(target):0);infoTotal=Math.max(0,Number.isFinite(infoTotal)?infoTotal:0);
 const total=Math.max(1,3*target+infoTotal);
 const completed=safe(infoDone,infoTotal)+safe(firstChecked,target)+safe(scanned,target)+safe(done,target);
 const value=Math.min(total,completed);
 return {total,value,percent:Math.floor(value/total*10000)/100};
}
async function syncHistoryBatches(sync,keys,signal,report=()=>{}){
 if(typeof sync!=='function')return {ok:false,status:'歴史資料：保存機能を利用できません'};
 let previous=Infinity,total=0,last=null;for(let round=0;round<Math.max(1,Math.ceil(keys.size/200)+2)&&!signal.aborted;round++){
  last=await sync({keys,signal,limit:200,onProgress:message=>report('歴史資料 '+(round+1)+'回目／今回まで '+total+'件保存・更新：'+message)});
  total+=Number(last?.downloaded)||0;if(last?.ok===true)return {ok:true,status:'歴史資料：全対象の保存を確認（今回 '+total+'件新規・更新）'};
  const left=last?.remaining;if(!Number.isFinite(left)||left<=0||left>=previous||last.failed>0||/上限|quota|429|503|maxlag/i.test(last.status||''))break;previous=left;report('歴史資料：残り '+left+'件を続けて取得');
 }return {ok:false,status:'歴史資料：'+(last?.status||'中止・未取得あり')+'。保存済みは維持。'};
}
function resumePhotoOrder(targets,identity,has,attempts){return [...targets].sort((a,b)=>Number(has(b))-Number(has(a))||(Number(attempts[identity(a)])||0)-(Number(attempts[identity(b)])||0));}
function travelPrepCounts(target,done,saved,existing,missing,failed){return {target,done,saved,existing,missing,failed,complete:done===target&&missing===0&&failed===0&&saved+existing===target};}
function validPrepReceipt(x){return !!x&&Number.isFinite(x.at)&&x.at>0&&x.at<=Date.now()+60000&&typeof x.message==='string'&&x.message.length<=300&&['research','sources','photos'].every(k=>typeof x[k]==='string'&&x[k].length<=700)&&['history','update','bgm'].every(k=>x[k]===undefined||typeof x[k]==='string'&&x[k].length<=700);}
let travelInfoSteps=()=>[],travelPrepStatus=async()=>null,refreshTravelPrep=()=>{},startUnifiedUpdate=()=>{pendingUnified=true;},pendingUnified=false;
// Bulk requests never sleep on a throttled provider. Abort only the affected photo batch.
function bulkPhotoPauseReason(now=Date.now()){return '写真提供元の通信制限：未取得分を保留。保存済みは維持（再試行可能まで約'+Math.max(1,Math.ceil((mediaPauseUntil-now)/60000))+'分）';}
function deferBulkProvider(now=Date.now()){
 mediaPauseUntil=Math.max(mediaPauseUntil,now+300000);
 try{localStorage.setItem(MEDIA_COOLDOWN_KEY,String(mediaPauseUntil));}catch{}
 pumpMedia();return bulkPhotoPauseReason(now);
}
async function runBulkPhotoRequest(run,signal,limit){
 if(signal?.aborted)throw Error('中止');
 mediaPauseUntil=Math.max(mediaPauseUntil,readMediaCooldown());
 if(Date.now()<mediaPauseUntil)throw Error('429: '+bulkPhotoPauseReason());
 const local=new AbortController(),cancel=()=>local.abort();let paused=false;
 const throttle=()=>{paused=true;local.abort();};
 signal?.addEventListener('abort',cancel,{once:true});bulkPhotoPauseListeners.add(throttle);
 try{const result=await boundedPrep(local.signal,limit,run);if(paused)throw Error('429: provider paused');return result;}
 catch(e){if(signal?.aborted)throw e;if(paused||photoRateLimited(e)||Date.now()<mediaPauseUntil)throw Error('429: '+deferBulkProvider());throw e;}
 finally{bulkPhotoPauseListeners.delete(throttle);signal?.removeEventListener('abort',cancel);local.abort();}
}
// Explicit bulk downloads: prefer verified packs, then collect missing representatives.
function bulkPhotoDue(st,id,age,now=Date.now()){const at=st[id];return !Number.isFinite(at)||at>now||now-at>=age;}
function bulkPhotoOrder(rows,identity,attempts){return [...rows].sort((a,b)=>(Number(attempts[identity(a)])||0)-(Number(attempts[identity(b)])||0));}
async function collectUnpublishedPhotos(targets,{signal,store,keys,check,onProgress,wanted,mapsOn,oldOn,deadline}){
 const E=window.CASTLE_OFFLINE_DOWNLOAD,checkpoint=new URL('__castle_bulk_photo_checkpoint_v1__',archiveBase).href;
 let previous=null;try{previous=await E.json(store,checkpoint,signal);}catch(e){E.stop(signal);}
 const dict=k=>Object.assign(Object.create(null),previous?.[k]&&typeof previous[k]==='object'&&!Array.isArray(previous[k])?previous[k]:{});
 const mode=[wanted,mapsOn,oldOn].join(':'),state={attempt:dict('attempt'),quick:dict('quick'),alternate:dict('alternate'),gallery:previous?.mode===mode?dict('gallery'):Object.create(null),mode},reps=new Set();
 let reason='',errors=0,checked=0,newCount=0,networkFailures=0;
 const progress=message=>onProgress(message+' ／ 写真 '+reps.size+'/'+targets.length+'地点',{representatives:reps.size,target:targets.length});
 const time=()=>{E.stop(signal);if(reason)return false;mediaPauseUntil=Math.max(mediaPauseUntil,readMediaCooldown());if(Date.now()<mediaPauseUntil){reason=bulkPhotoPauseReason();return false;}if(!explicitPrepAllowed(navigator)){reason='通信条件が変わったため一時停止';return false;}if(Date.now()>=deadline){reason='今回の保存時間の上限。残りから再開できます';return false;}return true;};
 const checkpointSave=()=>E.write(store,checkpoint,state,signal);
 const handle=e=>{E.stop(signal);const msg=String(e?.name||'')+' '+String(e?.message||e);errors++;if(/quota|保存上限|空き容量/i.test(msg))reason='写真の保存容量が不足しています';else if(photoRateLimited(e)||/再取得制限|429|503|maxlag/i.test(msg))reason=Date.now()<mediaPauseUntil?bulkPhotoPauseReason():deferBulkProvider();else if(/network|load failed|failed to fetch|タイムアウト|timeout/i.test(msg)){if(++networkFailures>=3)reason='写真提供元から応答がないため一時停止';}else networkFailures=0;};
 for(let i=0;i<targets.length;i+=24){E.stop(signal);await Promise.all(targets.slice(i,i+24).map(async c=>{if(await check(imageKey(c),c,signal))reps.add(photoIdentity(c));}));if(i%240===0)onProgress('保存済み写真を確認中 '+Math.min(i+24,targets.length)+'/'+targets.length+'地点');}
 progress('保存済み写真を確認しました');
 const save=async(c,f,kind,s)=>{E.stop(s);const id=photoIdentity(c),key=imageKey(c);if(reps.has(id))return true;await storePhotoRecord(c,f,kind,store,s,true);if(!await E.wait(readSavedPhoto(c,store),s,15000))return false;E.stop(s);keys.add(key);reps.add(id);newCount++;progress('不足写真を保存中：'+c.name);return true;};
 const quick=bulkPhotoOrder(targets.filter(c=>!reps.has(photoIdentity(c))&&bulkPhotoDue(state.quick,photoIdentity(c),RETRY)),photoIdentity,state.attempt);
 for(let i=0;i<quick.length&&time();i+=16){
  const batch=quick.slice(i,i+16).filter(c=>!reps.has(photoIdentity(c)));if(!batch.length)continue;
  for(const c of batch)state.attempt[photoIdentity(c)]=Date.now();
  await checkpointSave();
  try{const out=await runBulkPhotoRequest(s=>quickRepresentativeBatch(batch,s,(c,f,kind)=>save(c,f,kind,s),m=>progress(m)),signal,75000);
   for(const c of batch){const id=photoIdentity(c);if(reps.has(id)||!out.warnings.length)state.quick[id]=Date.now();}
   checked+=batch.length;networkFailures=0;errors+=out.warnings.length;
  }catch(e){handle(e);}
  await checkpointSave();progress('代表写真の照合 '+checked+'地点');
 }
 const missing=bulkPhotoOrder(targets.filter(c=>!reps.has(photoIdentity(c))&&bulkPhotoDue(state.alternate,photoIdentity(c),RETRY)),photoIdentity,state.attempt);
 for(const c of missing){if(!time())break;const id=photoIdentity(c);state.attempt[id]=Date.now();
  try{progress('代表写真を個別確認：'+c.name);const found=await runBulkPhotoRequest(async s=>{const v=await representativePhoto(c,s,true);if(v?.f)return save(c,v.f,v.kind,s);return false;},signal,55000);state.alternate[id]=Date.now();if(found)state.quick[id]=Date.now();networkFailures=0;}
  catch(e){handle(e);}await checkpointSave();
 }
 // Galleries are searched only after the representative pass, with independently persisted progress.
 if((wanted>1||mapsOn||oldOn)&&time()){
  const gallery=galleryIndex(await E.wait(store.keys(),signal,20000));
  for(const c of bulkPhotoOrder(targets.filter(c=>reps.has(photoIdentity(c))&&bulkPhotoDue(state.gallery,photoIdentity(c),RETRY)),photoIdentity,state.gallery)){
   if(!time())break;const id=photoIdentity(c);let complete=false;
   try{const rep=await check(imageKey(c),c,signal);if(!rep)continue;
    const known=await E.wait(readGallery(c,store,gallery.get(galleryPrefix(c))||[]),signal,25000),normal=new Set([rep.f.page,...known.filter(f=>!mapLike(f)&&!historicalKind(f)).map(f=>f.page)]),needExtra=wanted>normal.size,needMap=mapsOn&&known.filter(mapLike).length<2,needOld=oldOn&&known.filter(f=>historicalKind(f)==='dated').length<2;
    if(!needExtra&&!needMap&&!needOld)continue;
    progress('追加写真・資料を確認：'+c.name);
    await runBulkPhotoRequest(async s=>{const seed={resolvedArticle:(await resolve(c,s,true)).chosen};if(!seed.resolvedArticle)return;
     if(needExtra)await saveExtraPhotos(c,rep,known,store,s,wanted,seed);
     if(needMap)await saveGuideMaps(c,known,store,s,seed);
     if(needOld)await saveHistoricPhotos(c,known,store,s,seed);
    },signal,75000);complete=true;networkFailures=0;
   }catch(e){handle(e);}
   if(complete)state.gallery[id]=Date.now();
   await checkpointSave();
  }
 }
 progress(reason||'取得した写真を確認中');
 return {reason,errors,newCount};
}
// Prefer immutable licensed shards; collect missing photos if enabled.
async function savePublishedPhotos(targets,{signal,onProgress,wanted=6,mapsOn=true,oldOn=true,individualOn=false}){
 const deadline=Date.now()+24*60*1000;
 const E=window.CASTLE_OFFLINE_DOWNLOAD,sites=new Map(targets.map(c=>[photoIdentity(c),c])),store=await E.wait(caches.open(archiveName),signal,15000);
 const keys=new Set((await E.wait(store.keys(),signal,15000)).map(r=>r.url)),validRecords=new Map(),normal=new Map();
 const receiptKey=p=>new URL('__castle_pack_receipt__/'+p.sha256,archiveBase).href;
 const signature=p=>JSON.stringify([wanted,mapsOn,oldOn,p.ids.filter(id=>sites.has(id)).sort()]);
 function memo(key,x){const {data,...f}=x.f;const meta={f};validRecords.set(key,meta);return meta;}
 async function check(key,c,signal){if(validRecords.has(key))return validRecords.get(key);if(!keys.has(key))return null;
  try{const x=await E.json(store,key,signal);if(validSavedPhoto(c,x)&&(key===imageKey(c)||key===galleryKey(c,x.f)))return memo(key,x);}catch(e){E.stop(signal);}return null;
 }
 const addNormal=(id,f)=>{if(!mapLike(f)&&!historicalKind(f)){const n=normal.get(id)||new Set();n.add(f.page);normal.set(id,n);}};
 let catalogue=null,transfer=null,issue='';
 try{
  catalogue=await E.index('photo',signal);const covered=new Set(catalogue.packs.flatMap(p=>p.representativeIds||p.ids).filter(id=>sites.has(id)));
  transfer=await E.runShards(catalogue.packs,{kind:'photo',signal,selected:id=>sites.has(id),parallel:3,report:(message,p)=>onProgress('配信写真 '+p.finished+'/'+p.totalShards+'分割・'+(p.verified/1e6).toFixed(1)+'/'+(p.total/1e6).toFixed(1)+'MB 検証済み（公開代表 '+covered.size+'/'+targets.length+'地点）',p),
   reuse:async(p,s)=>{const rec=await E.json(store,receiptKey(p),s);if(!rec||rec.signature!==signature(p)||!Array.isArray(rec.rows)||rec.rows.length>150)return false;
    for(const x of rec.rows){const c=sites.get(x.id);if(!c||typeof x.key!=='string'||!(x.key===imageKey(c)||x.key.startsWith(galleryPrefix(c))))return false;const row=await check(x.key,c,s);if(!row)return false;if(x.key!==imageKey(c))addNormal(x.id,row.f);}
    return true;
   },
   commit:async(p,rows,s,pulse)=>{const saved=[];for(const row of rows){E.stop(s);const c=sites.get(row?.id);if(!c)continue;if(!p.ids.includes(row.id))throw Error('画像の地点ID不一致');
    const f=row.f,x={id:row.id,at:Date.now(),kind:String(row.kind||'事前収集済み資料画像').slice(0,250),f};
    if(!validSavedPhoto(c,x))throw Error('画像・出典の検証に失敗：'+c.name);
    const rep=row.representative===true,isMap=mapLike(f),historic=!!historicalKind(f);if(!rep&&(isMap&&!mapsOn||historic&&!oldOn||!isMap&&!historic&&wanted<=1))continue;
    const key=rep?imageKey(c):galleryKey(c,f);
    if(!rep&&!isMap&&!historic){const seen=normal.get(row.id)||new Set();if(!seen.has(f.page)&&seen.size>=Math.max(0,wanted-1))continue;seen.add(f.page);normal.set(row.id,seen);}
    if(!await check(key,c,s)){await checkDecodedPhoto(f.data,s);await E.write(store,key,x,s);keys.add(key);memo(key,x);}
    saved.push({id:row.id,key});pulse();
   }await E.write(store,receiptKey(p),{signature:signature(p),rows:saved},s);
   }
  });
 }catch(e){E.stop(signal);issue=String(e?.message||e).slice(0,160);}
 let collection=null;
 if(individualOn&&!signal.aborted&&!transfer?.errors?.some(x=>/quota|保存上限|空き容量/i.test(x.message))){
  try{collection=await collectUnpublishedPhotos(targets,{signal,store,keys,check,onProgress,wanted,mapsOn,oldOn,deadline});}catch(e){E.stop(signal);const msg=String(e?.name||'')+' '+String(e?.message||e);collection={reason:/quota/i.test(msg)?'写真の保存容量が不足しています':'不足写真の取得を一時停止：'+msg.slice(0,120),errors:1,newCount:0};}
 }
 // Audit actual records, not catalogue counts or mere cache keys.
 const allKeys=await E.wait(store.keys(),signal,20000),gallery=galleryIndex(allKeys);for(const r of allKeys)keys.add(r.url);
 let representatives=0,extraShort=0,mapsShort=0,oldShort=0,scanned=0;
 for(let i=0;i<targets.length;i+=16){E.stop(signal);await Promise.all(targets.slice(i,i+16).map(async c=>{
  const rep=await check(imageKey(c),c,signal);if(rep)representatives++;
  if(wanted>1||mapsOn||oldOn){const records=await Promise.all((gallery.get(galleryPrefix(c))||[]).map(r=>check(r.url,c,signal))),f=records.filter(Boolean).map(r=>r.f),regular=new Set([rep?.f?.page,...f.filter(x=>!mapLike(x)&&!historicalKind(x)).map(x=>x.page)].filter(Boolean));if(wanted>1&&regular.size<wanted)extraShort++;if(mapsOn&&f.filter(mapLike).length<2)mapsShort++;if(oldOn&&f.filter(x=>historicalKind(x)==='dated').length<2)oldShort++;}
 }));
 scanned=Math.min(i+16,targets.length);if(i%128===0||scanned===targets.length){onProgress('端末内画像を確認 '+scanned+'/'+targets.length+'地点'+(collection?.reason?' ／ '+collection.reason:''),scanned===targets.length?{representatives,target:targets.length}:undefined);await new Promise(r=>setTimeout(r,0));}}
 const ok=representatives===targets.length&&!extraShort&&!mapsShort&&!oldShort;
 const shortStatus='写真 '+representatives+'/'+targets.length+'地点'+(ok?' 保存済み':collection?.reason?'・'+collection.reason:!individualOn?'・未配信分は未保存':transfer?.errors?.some(x=>/quota|保存上限|空き容量/i.test(x.message))?'・保存容量が不足':'・未取得または照合できない資料あり');
 return {ok,status:'代表写真 '+representatives+'/'+targets.length+'地点'+(wanted>1?'・通常写真不足 '+extraShort+'地点':'')+(mapsOn?'・案内図不足 '+mapsShort+'地点':'')+(oldOn?'・年代確認済み古写真不足 '+oldShort+'地点':'')+(transfer?'／配信分割 '+transfer.finished+'/'+transfer.totalShards+'・再利用 '+(transfer.reused/1e6).toFixed(1)+'MB':'')+(issue?'／'+issue:'')+(transfer?.errors.length?'／分割エラー '+transfer.errors.length+'件：'+transfer.errors[0].message:'')+(collection?'／今回の追加取得 '+collection.newCount+'地点'+(collection.reason?'／'+collection.reason:''):'')+(ok?'':'。未取得・不足分は未保存。'),shortStatus,representatives,target:targets.length};
}

function initOfflinePhotoPanel(){
 const $=id=>document.getElementById(id),root=$('offline-photo-panel');if(!root||root.dataset.ready)return;root.dataset.ready='1';
 const scope=$('offline-photo-scope'),area=$('offline-photo-area'),go=$('offline-photo-go'),collectButton=$('offline-collect-go'),stop=$('offline-photo-stop'),status=$('offline-photo-summary'),result=$('offline-photo-result'),bar=$('offline-photo-progress'),phaseBar=$('prep-phase-progress'),progressPanel=$('prep-progress-panel'),progressLabel=$('prep-progress-label'),phaseLabel=$('prep-phase-label');let job=null,resumeApproved=false,resumeMapFlags=null,starting=false,startCancelled=false,ownsPhoto=false;const bulkState=$('bulk-state'),bulkFailures=$('bulk-failures'),failureList=$('bulk-failure-list');const state=(kind,label)=>{root.dataset.saveState=kind;bulkState.hidden=false;$('bulk-state-label').textContent=label;go.textContent=kind==='running'?'保存中…':kind==='preparing'?'準備中…':kind==='partial'?'残りを保存・再試行':'まとめて保存';};const failures=rows=>{failureList.replaceChildren();for(const row of rows){const li=el('li',String(row));failureList.append(li);}bulkFailures.hidden=!rows.length;};
 const main=window.CASTLES||[],extra=[...(window.CASTLE_PREMIUM_DATA||[]),...(window.CASTLE_DIRECTORY_DATA||[])];
 for(const name of [...new Set([...main,...extra].filter(c=>c.group!==3&&c.area).map(c=>c.area))].sort((a,b)=>a.localeCompare(b,'ja'))){const o=el('option',name);o.value=name;area.append(o);}
 const mapBatch=$('batch-map-include'),localBatch=$('batch-map-local'),bgmInclude=$('batch-bgm-include');
 const mapNote=()=>{$('batch-map-note').textContent=scope.value==='eu'?'現在の地域の概観標高。日本全国地図は対象外。':'日本全国地図：約574 MB（保存済みは再利用）・現在の地域の概観標高';localBatch.disabled=!mapBatch.checked||!!job||starting;};
 const related=$('travel-prep-related'),depth=$('offline-photo-depth'),mapInclude=$('travel-prep-maps-include'),oldInclude=$('travel-prep-old-include');
 const selectedCastles=()=>selectPhotoPack(main,extra,scope.value,area.value,photoIdentity);
 const pool=()=>{const castles=selectedCastles();if(!related.checked)return castles;const ids=new Set(castles.map(c=>String(c.id))),facilities=(window.CASTLE_MUSEUM_LAYER?.catalogue?.()||[]) .filter(c=>c?.id!=null&&c.name&&(scope.value==='all'||window.CASTLE_MUSEUM_LAYER.valid(c))&&(scope.value==='all'||scope.value==='area'&&c.area===area.value&&c.region!=='eu'||(scope.value==='main'||scope.value==='jp'||scope.value==='eu')&&c.castleIds?.some(id=>ids.has(String(id)))));return [...new Map([...castles,...facilities].map(c=>[photoIdentity(c),c])).values()];};
 const historySelection=()=>{const castles=selectedCastles(),ids=new Set(castles.map(c=>String(c.id))),rows=window.CASTLE_HISTORY_LIBRARY?.collect?.()||[];return new Set(rows.filter(r=>r.kind==='castle'?ids.has(r.id)||scope.value==='all'||scope.value==='area'&&r.area===area.value:related.checked&&(scope.value==='all'||scope.value==='area'&&r.area===area.value||(scope.value==='main'||scope.value==='jp'||scope.value==='eu')&&poolIds.has(r.id))).map(r=>r.key));};
 let poolIds=new Set();
 const include=$('offline-photo-include'),historyInclude=$('travel-prep-history-include'),individual=$('prep-individual-search'),prefKey='castle-travel-prep-pref-v3:'+archiveBase.href,receiptKey='castle-travel-prep-receipt-v1:'+archiveBase.href;
 let missingRows=[],shown=60,refreshGeneration=0;
 scope.value='all';related.checked=true;include.checked=true;historyInclude.checked=true;individual.checked=true;depth.value='6';mapInclude.checked=true;oldInclude.checked=true;
 try{const p=JSON.parse(localStorage.getItem(prefKey)||'null');if(p&&['main','jp','eu','area','all'].includes(p.scope)){scope.value=p.scope;if([...area.options].some(x=>x.value===p.area))area.value=p.area;if(typeof p.include==='boolean')include.checked=p.include;if(typeof p.history==='boolean')historyInclude.checked=p.history;if(typeof p.related==='boolean')related.checked=p.related;if(['1','3','6'].includes(p.depth))depth.value=p.depth;if(typeof p.maps==='boolean')mapInclude.checked=p.maps;if(typeof p.old==='boolean')oldInclude.checked=p.old;if(typeof p.individual==='boolean'&&p.photoRevision===6)individual.checked=p.individual;if(typeof p.mapBatch==='boolean')mapBatch.checked=p.mapBatch;if(typeof p.localBatch==='boolean')localBatch.checked=p.localBatch;if(typeof p.bgm==='boolean')bgmInclude.checked=p.bgm;}}catch{}
 function savePrefs(){try{localStorage.setItem(prefKey,JSON.stringify({scope:scope.value,area:area.value,include:include.checked,history:historyInclude.checked,related:related.checked,depth:depth.value,maps:mapInclude.checked,old:oldInclude.checked,individual:individual.checked,mapBatch:mapBatch.checked,localBatch:localBatch.checked,bgm:bgmInclude.checked,photoRevision:6}));}catch{}}
 const pretty=x=>x&&Number.isFinite(new Date(x).getTime())?new Date(x).toLocaleString('ja-JP'):'未取得';
 function readReceipt(){try{const x=JSON.parse(localStorage.getItem(receiptKey)||'null');return validPrepReceipt(x)?x:null;}catch{return null;}}
 function receipt(){const x={at:Date.now(),message:result.textContent,research:$('travel-prep-research').textContent,sources:$('travel-prep-sources').textContent,photos:$('travel-prep-photos').textContent,history:$('travel-prep-history').textContent,bgm:$('travel-prep-bgm').textContent,update:$('travel-prep-update').textContent};if(validPrepReceipt(x)){try{localStorage.setItem(receiptKey,JSON.stringify(x))}catch{}$('travel-prep-last').textContent='前回の一括保存：'+pretty(x.at)+' ／ '+x.message;}}
 function drawMissing(){const q=normalized($('travel-prep-missing-search').value),list=$('travel-prep-missing-list');list.replaceChildren();const rows=missingRows.filter(c=>!q||normalized(c.name+' '+c.area).includes(q));$('travel-prep-missing-count').textContent=missingRows.length+'地点の代表画像が未保存（保存記録に基づく）。'+(q?' 検索結果 '+rows.length+'城。':'');for(const c of rows.slice(0,shown)){const line=el('div',null,'prep-missing-row');line.append(el('strong',c.name),el('small',c.area||''));list.append(line);}if(!rows.length)list.append(el('p',q?'一致する城はありません。':'選択範囲の未保存記録はありません。','detail-note'));$('travel-prep-missing-more').hidden=rows.length<=shown;}
 $('travel-prep-missing-search').oninput=()=>{shown=60;drawMissing();};$('travel-prep-missing-more').onclick=()=>{shown+=60;drawMissing();};
 function updateNetwork(){const n=travelPrepNetwork(navigator),running=!!job||starting;$('travel-prep-network').textContent=n.text;go.disabled=running||!n.allow;collectButton.disabled=running||!n.allow;for(const id of ['update-check','update-apply','startup-update-go']){const b=$(id);if(b){b.disabled=false;b.removeAttribute('disabled');b.removeAttribute('aria-disabled');b.title=running?'現在の一括保存を中断して更新（取得済みは維持）':'アプリを更新';}}const tip=$('update-interrupt-note');if(tip)tip.hidden=!running;root.setAttribute('aria-busy',String(running));}
 async function refreshReadiness(){updateNetwork();try{const x=await travelPrepStatus();if(x){$('travel-prep-app').textContent='アプリ本体：'+(x.app||'未確認');$('travel-prep-freshness').textContent='配信情報：'+pretty(x.research?.publishedAt)+' ／ 最終一括情報確認：'+pretty(x.research?.lastOK)+' ／ 公式出典収集：'+pretty(x.sources?.checkedAt);if(x.sources?.totals){const n=x.sources.totals;$('travel-prep-freshness').textContent+='（取得失敗 '+(n.unavailable||0)+'件、変更 '+(n.changed||0)+'件）';}}}catch{$('travel-prep-app').textContent='アプリ保存状況を確認できません。';}
 try{const e=await navigator.storage?.estimate?.();if(e&&Number.isFinite(e.quota)&&Number.isFinite(e.usage)){const mb=n=>(n/1048576).toFixed(1)+' MB';$('travel-prep-capacity').textContent='ブラウザの使用量：'+mb(e.usage)+' ／ 推定残り '+mb(Math.max(0,e.quota-e.usage))+'（端末全体の空き容量とは異なります）';}else $('travel-prep-capacity').textContent='この端末では保存容量の推定値を取得できません。';}catch{$('travel-prep-capacity').textContent='保存容量を確認できません。';}}
 const previous=readReceipt();if(previous&&!job&&!starting){$('prep-live-status').textContent='前回：'+pretty(previous.at);$('travel-prep-last').textContent='前回の一括保存：'+pretty(previous.at)+' ／ '+previous.message;for(const k of ['research','sources','photos','history','update','bgm'])if(previous[k])$('travel-prep-'+k).textContent='前回：'+previous[k];}
 async function refresh(){if(job||starting)return;const token=++refreshGeneration,selected=pool();$('offline-photo-area-label').hidden=scope.value!=='area';$('travel-prep-photo-controls').hidden=!include.checked&&!historyInclude.checked;$('offline-photo-target').textContent=selected.length+'地点を対象に更新'+(include.checked?'（写真・資料を保存）':'');updateNetwork();if(!include.checked)return;status.textContent='写真の保存記録を確認中…';try{const s=await prepWait(caches.open(archiveName),null,15000),keys=new Set((await prepWait(s.keys(),null,15000)).map(r=>r.url));if(token!==refreshGeneration||job||starting)return;missingRows=selected.filter(c=>!keys.has(imageKey(c)));const n=selected.length-missingRows.length;const gallery=[...keys].filter(k=>k.startsWith(new URL('__castle_saved_gallery__/',archiveBase).href)).length;status.textContent='写真保存済み '+n+' / '+selected.length+'地点';$('prep-stored-detail').textContent='追加写真・案内図・歴史資料画像：端末全体で '+gallery+'枚';shown=60;drawMissing();}catch{if(token===refreshGeneration){status.textContent='写真の保存状況を確認できません。';missingRows=[];$('travel-prep-missing-count').textContent='保存状態は未確認です。';$('travel-prep-missing-list').replaceChildren();$('travel-prep-missing-more').hidden=true;}}}
 function busy(on){collectButton.disabled=on;bgmInclude.disabled=on;mapBatch.disabled=on;localBatch.disabled=on||!mapBatch.checked;scope.disabled=on;area.disabled=on;include.disabled=on;historyInclude.disabled=on;related.disabled=on;depth.disabled=on;mapInclude.disabled=on;oldInclude.disabled=on;individual.disabled=on;stop.hidden=!on;updateNetwork();}
 collectButton.onclick=async()=>{
  if(job||starting)return;$('bulk-plan-rows').replaceChildren();starting=true;startCancelled=false;++refreshGeneration;let owned=null;ownsPhoto=false;state('preparing','保存の準備中');failures([]);$('batch-map-status').hidden=true;$('batch-map-progress-wrap').hidden=true;$('batch-map-progress').value=0;stop.hidden=false;updateNetwork();result.textContent='';progressPanel.hidden=false;bar.hidden=false;bar.removeAttribute('value');phaseBar.removeAttribute('value');progressLabel.textContent='全体の進捗：準備中';phaseLabel.textContent='保存領域・通信状態を確認中';$('prep-live-status').textContent='更新・保存を開始しています…';$('bulk-current-stage').textContent='保存の準備中';$('batch-bgm-status').textContent=bgmInclude.checked?'音源を確認中':'今回は省略';try{await new Promise(r=>setTimeout(r,0));if(autoPhotoController){autoPhotoController.abort();for(let i=0;i<150&&photoBusy;i++)await new Promise(r=>setTimeout(r,100));}if(job)return;if(startCancelled){state('partial','中止しました');result.textContent='保存の開始を中止しました。';return;}const photoAvailable=!photoBusy;
  if(!explicitPrepAllowed(navigator)){state('partial','通信条件を確認');result.textContent='通信状態・データ節約設定を確認してください。Wi-Fi推奨です。';$('prep-live-status').textContent='通信条件により停止';return;}
  const selected=pool(),targets=include.checked?selected:[],wanted=Number(depth.value)||1,mapsOn=include.checked&&mapInclude.checked,oldOn=include.checked&&oldInclude.checked,individualOn=individual.checked;poolIds=new Set(selected.map(c=>String(c.id)));const historyKeys=historyInclude.checked?historySelection():new Set();
  // The labeled action is approval; a second native confirm can be suppressed in a PWA.
  const mapFlags={include:false,national:false,local:false};resumeApproved=false;resumeMapFlags=null;
  savePrefs();const ctrl=new AbortController();job=owned=ctrl;ownsPhoto=photoAvailable;if(ownsPhoto)photoBusy=true;state('running','まとめて保存中');busy(true);bar.hidden=false;bar.max=3+3*targets.length+(historyInclude.checked?1:0);bar.value=0;
  let packNotice='',done=0,saved=0,existing=0,missing=0,failed=0,errors=0,info=[],reload=false,reloadVersion='',galleryIncomplete=false,scanned=0,firstChecked=0,firstBatchReady=0,phase='prepare',phaseDone=0,phaseTotal=0,phaseName='準備',haltReason='',appStage='アプリ確認中',photoStage=targets.length?'保存済み写真を確認中':'写真は省略';
  $('travel-prep-research').textContent='取得中';$('travel-prep-sources').textContent='取得中';$('travel-prep-update').textContent='確認中';$('travel-prep-history').textContent=historyInclude.checked?'取得中':'今回は省略';$('travel-prep-bgm').textContent=bgmInclude.checked?'音源を確認中':'今回は省略';$('travel-prep-photos').textContent=targets.length?'取得中':'今回は省略';$('offline-photo-include').disabled=true;
  const cancel=()=>ctrl.abort('通信切断・通信条件変更');
  window.addEventListener('offline',cancel,{once:true,signal:ctrl.signal});
  const conn=navigator.connection||navigator.mozConnection||navigator.webkitConnection;conn?.addEventListener?.('change',()=>{if(!explicitPrepAllowed(navigator))cancel();},{signal:ctrl.signal});
  try{
   const steps=[],historyOn=historyInclude.checked,bgmOn=false,infoTotal=steps.length+(historyOn?1:0)+(mapFlags.include?1:0)+(bgmOn?1:0),stepProgress=new Map();
   let photoPulse=()=>{};const setPhase=(kind,name,n=0,max=0)=>{phase=kind;phaseName=name;phaseDone=n;phaseTotal=max;photoPulse();};
   const progress=()=>{const q=travelPrepProgress(targets.length,infoTotal,[...stepProgress.values()].reduce((a,b)=>a+b,0),firstChecked+firstBatchReady,scanned,done);if(targets.length){bar.max=targets.length;bar.value=storedIds.size;progressLabel.textContent='写真保存済み：'+(Math.floor(storedIds.size/targets.length*10000)/100).toFixed(2)+'%（'+storedIds.size+'/'+targets.length+'地点）';}else{bar.max=q.total;bar.value=q.value;progressLabel.textContent='情報の処理進捗：'+q.percent.toFixed(2)+'%';}if(phaseTotal>0){phaseBar.max=phaseTotal;phaseBar.value=Math.min(phaseTotal,phaseDone);phaseLabel.textContent=phaseName+'：'+phaseDone+' / '+phaseTotal;}else{phaseBar.removeAttribute('value');phaseLabel.textContent=phaseName+'…';}};
   const report=(id,message,finished)=>{const row=$('travel-prep-'+id);if(row)row.textContent=message;if(id==='map-batch'){const s=$('batch-map-status');s.hidden=false;s.textContent=message;}if(id==='update')appStage=message;if(id==='bgm')$('batch-bgm-status').textContent=message;if(finished)stepProgress.set(id,1);else if(id==='history'){const m=String(message).match(/歴史資料\s+(\d+)\/(\d+)件/);if(m&&Number(m[2])>0)stepProgress.set(id,Math.min(1,Number(m[1])/Number(m[2])));}progress();};
   result.textContent='';$('prep-live-status').textContent='代表写真を優先して取得中…';const startedAt=Date.now(),startStats=window.CASTLE_MEDIA_NETWORK.stats();let savedLive=0,lastPaint=0,storedReady=false;const targetIds=new Set(targets.map(photoIdentity)),storedIds=new Set(),freshIds=new Set();const live=()=>{const now=Date.now();if(now-lastPaint<250)return;lastPaint=now;progress();const stats=window.CASTLE_MEDIA_NETWORK.stats(),seconds=Math.max(1,(now-startedAt)/1000);$('bulk-current-stage').textContent=photoStage;$('prep-live-status').textContent=appStage+' ／ '+photoStage+' ／ 先行確認 '+Math.min(targets.length,firstChecked+firstBatchReady)+'/'+targets.length+'・詳細確認 '+scanned+'/'+targets.length+'・詳細処理 '+done+'/'+targets.length+' ／ 新規画像 '+savedLive+'枚 ／ '+((stats.bytes-startStats.bytes)/1048576).toFixed(1)+' MB'+(seconds>=10?' ／ '+Math.round(savedLive*60/seconds)+'枚/分':'');$('prep-transfer-detail').textContent='API '+(stats.api-startStats.api)+'回（応答 '+(stats.apiFinished-startStats.apiFinished)+'回） ／ 画像通信 '+(stats.image-startStats.image)+'回（終了 '+(stats.imageFinished-startStats.imageFinished)+'回） ／ 通信中 '+(stats.apiRunning+stats.imageRunning)+'件・待ち '+stats.queued+'件 ／ 最終応答 '+Math.max(0,Math.floor((now-Math.max(startedAt,stats.lastFinished))/1000))+'秒前'+(stats.failures>startStats.failures?' ／ 直近の通信エラー：'+stats.lastError:'')+' ／ 重複照合省略 '+(stats.merged-startStats.merged)+'件';if(storedReady)status.textContent='写真保存済み '+storedIds.size.toLocaleString('ja-JP')+' / '+targets.length.toLocaleString('ja-JP')+'地点（新規 '+freshIds.size+'地点）';if(haltReason)$('prep-live-status').textContent+=' ／ '+haltReason;};document.addEventListener('castle-guide-photo-saved',e=>{const id=e.detail?.id;if(!targetIds.has(id))return;photoPulse();savedLive++;if(e.detail?.representative){if(!storedIds.has(id))freshIds.add(id);storedIds.add(id);}lastPaint=0;live();},{signal:ctrl.signal});const ticker=setInterval(live,1000);ctrl.signal.addEventListener('abort',()=>clearInterval(ticker),{once:true});
   // App installation, information and media run independently; no waiting on a service worker.
   const tasks=[...steps];if(bgmOn)tasks.push({id:'bgm',run:(signal,onProgress)=>window.CASTLE_BGM?.saveBatch?.({signal,onProgress})||Promise.resolve({ok:false,status:'BGM：保存機能を利用できません'})});
   if(mapFlags.include)tasks.push({id:'map-batch',run:async(signal,onProgress)=>{const rows=[];const jobs=[...(mapFlags.national?[['全国地図',window.CASTLE_NATIONAL_MAP_SAVE]]:[]),['標高',window.CASTLE_TERRAIN?.saveBatch],...(mapFlags.local?[['周辺地図',window.CASTLE_OFFLINE_DETAIL?.saveBatch]]:[])];for(const [label,fn]of jobs){if(signal.aborted)return {ok:false,status:'地図保存：中止（保存済みは維持）'};onProgress('地図保存：'+label+'を確認中');try{const mapProgress=$('batch-map-progress'),mapWrap=$('batch-map-progress-wrap'),national=label==='全国地図';if(national)mapWrap.hidden=false;const r=typeof fn==='function'?await fn({signal,overview:true,onProgress:(message,p)=>{if(national&&p&&Number.isFinite(p.loaded)&&Number.isFinite(p.total)&&p.total>0){mapProgress.max=p.total;mapProgress.value=p.phase==='complete'?p.total:Math.min(p.total-1,Math.max(0,p.loaded));mapProgress.setAttribute('aria-label',p.phase==='verify'?'全国地図の整合性検証':'全国地図の保存量');}onProgress(message);}}):null;if(national&&r?.ok===true)mapProgress.value=mapProgress.max;rows.push({ok:r?.ok===true,status:r?.status||label+'：未取得'});}catch(e){rows.push({ok:false,status:label+'：'+String(e?.message||e).slice(0,140)});}}return {ok:rows.every(r=>r.ok),status:rows.map(r=>r.status).join(' ／ ')};}});
   let releaseHistory;const historyGate=new Promise(resolve=>{releaseHistory=resolve;});if(historyOn)tasks.push({id:'history',run:async(signal,onProgress)=>{onProgress('歴史資料：代表写真の先行取得後に開始');await prepWait(Promise.race([historyGate,new Promise(resolve=>setTimeout(resolve,20000))]),signal);return syncHistoryBatches(window.CASTLE_HISTORY_LIBRARY?.syncPack,historyKeys,signal,onProgress);}});
   // Start every independent provider immediately. Applying a release must not interrupt data downloads.
   const infoTask=runTravelInfoSteps(tasks,ctrl.signal,report);
   const photoTask=idlePrep(async(photoSignal,pulse)=>{const ctrl={signal:photoSignal};photoPulse=()=>pulse('photo');
    if(!targets.length){setPhase('info','最新情報・歴史資料を取得中');return;}if(!photoAvailable)throw Error('別の写真取得が終了していません。地図・情報は続行し、写真は次回再試行できます。');
    setPhase('prepare','保存領域の確認');
    const store=await prepWait(caches.open(archiveName),ctrl.signal,15000),state=await prepWait(readState(store),ctrl.signal,15000),keys=await prepWait(store.keys(),ctrl.signal,15000),keySet=new Set(keys.map(r=>r.url)),gIndex=galleryIndex(keys),now=Date.now();let halt=false,extraSaved=0,extraShort=0,deferred=0,mapSaved=0,mapMissing=0,mapCovered=0,oldSaved=0,oldDated=0,oldCandidate=0,oldMissing=0,checkpoint=Promise.resolve(),lastCheckpoint=Date.now();const saveCheckpoint=()=>{photoPulse();lastCheckpoint=Date.now();checkpoint=checkpoint.then(()=>prepWait(saveState(store,state),ctrl.signal,15000)).catch(()=>{});return checkpoint;};state.oldChecks=state.oldChecks&&typeof state.oldChecks==='object'?state.oldChecks:{};state.mapChecks=state.mapChecks&&typeof state.mapChecks==='object'?state.mapChecks:{};
    for(const c of targets)if(keySet.has(imageKey(c)))storedIds.add(photoIdentity(c));storedReady=true;lastPaint=0;live();
    const reportPhotos=()=>{$('travel-prep-photos').textContent=done+' / '+targets.length+'地点：代表 新規 '+saved+'・既存 '+existing+'・未照合 '+missing+'・失敗 '+failed+'／追加画像 '+extraSaved+'枚・不足 '+extraShort+'地点'+(deferred?'／再照合待ち '+deferred:'')+(mapsOn?'／案内図 新規 '+mapSaved+'枚・保存あり '+mapCovered+'地点・未確認 '+mapMissing:'')+(oldOn?'／昔の資料 新規 '+oldSaved+'枚・年代あり '+oldDated+'地点・候補 '+oldCandidate+'地点・未確認 '+oldMissing:'');live();};
    // Fast path: pre-built, content-addressed media bundles. Search on the device only by explicit choice.
    photoStage='配信済み写真パックを確認';setPhase('packs','事前収集パックを確認');lastPaint=0;live();
    let packResult=null;
    try{packResult=await importPhotoPacks(targets,store,keySet,ctrl.signal,x=>{
      setPhase('packs','写真パックの保存（'+x.saved+'枚・'+(x.received/1048576).toFixed(1)+'MB）',x.finished,x.total);
      if(!individualOn){firstChecked=x.coverage;scanned=Math.floor(x.coverage*(x.total?x.finished/x.total:1));}
      photoStage='配信済み写真パック：'+x.coverage+'/'+targets.length+'地点収録（未収録分は別途取得）'+(x.errors?' ／ 失敗 '+x.errors+'パック':'');lastPaint=0;live();
    },wanted,mapsOn,oldOn);packNotice='配信パック：'+packResult.coverage+'/'+targets.length+'地点収録、今回 '+packResult.saved+'枚保存'+(packResult.errors?'、失敗 '+packResult.errors+'パック':'');}
    catch(e){if(ctrl.signal.aborted)throw e;packNotice='写真パックを取得できません：'+String(e?.message||e).slice(0,120);}
    // Imported items are ordinary validated offline records; refresh the gallery index.
    const importedKeys=await prepWait(store.keys(),ctrl.signal,15000);for(const req of importedKeys)keySet.add(req.url);for(const [key,rows] of galleryIndex(importedKeys))gIndex.set(key,rows);
    for(const c of targets)if(keySet.has(imageKey(c)))storedIds.add(photoIdentity(c));
    if(!individualOn){
     const total=storedIds.size;firstChecked=packResult?.coverage||0;firstBatchReady=0;scanned=firstChecked;done=total;saved=freshIds.size;existing=Math.max(0,total-saved);missing=Math.max(0,targets.length-total);failed=packResult?.errors||0;
     galleryIncomplete=wanted>1||mapsOn||oldOn;photoStage='配信パックの処理終了';setPhase('packs','写真パックの確認完了',1,1);lastPaint=0;live();
     $('travel-prep-photos').textContent=packNotice+'。端末の代表写真 '+total+'/'+targets.length+'地点。未保存 '+missing+'地点。'+(galleryIncomplete?'追加写真・古写真・案内図は配信された分のみ保存。':'')+' 未収録分は保存していません。残りを取得するには細かい保存設定で未収録写真の取得をオンにしてください。';
     return;
    }
    photoStage=packNotice+' ／ 未収録分を個別検索';lastPaint=0;live();
    // Save vetted representatives immediately, then scan and download one small group at a time.
    photoStage='確認済みの代表写真を先行保存';lastPaint=0;live();
    const curated=targets.filter(c=>!keySet.has(imageKey(c))&&curatedPhoto(c));if(curated.length)setPhase('curated','確認済み写真の先行保存',0,curated.length);
    for(let i=0;i<curated.length&&!ctrl.signal.aborted;i+=2){const rows=curated.slice(i,i+2);await Promise.allSettled(rows.map(async c=>{const v=curatedPhoto(c);if(await boundedPrep(ctrl.signal,30000,signal=>storePhotoRecord(c,v.f,v.kind,store,signal,true))){keySet.add(imageKey(c));delete state.attempts[photoIdentity(c)];}}));phaseDone=Math.min(curated.length,i+rows.length);photoPulse();lastPaint=0;live();}
    // First collect one verified representative for each selected site. Expensive galleries
    // are a separate pass so they cannot prevent hundreds of easy photos from saving.
    let firstFailures=0,lastFirstError='',firstTimedOut=0,noResponseBatches=0;state.quickChecks=Object.fromEntries(Object.entries(state.quickChecks||{}).filter(([,at])=>Number.isFinite(at)&&at<=now&&now-at<3600000));state.quickAttempts=Object.fromEntries(Object.entries(state.quickAttempts||{}).filter(([,at])=>Number.isFinite(at)&&at<=now&&now-at<7*86400000));const quickOrder=resumePhotoOrder(targets,photoIdentity,c=>keySet.has(imageKey(c)),state.quickAttempts);
    foregroundMedia.add(ctrl.signal);
    try{
     for(let start=0;start<targets.length&&!ctrl.signal.aborted&&!halt;start+=24){
      const rows=quickOrder.slice(start,start+24),ready=c=>keySet.has(imageKey(c))||Number.isFinite(state.quickChecks[photoIdentity(c)]),todo=rows.filter(c=>!ready(c)),batchIds=new Set(rows.filter(ready).map(photoIdentity));firstBatchReady=batchIds.size;setPhase('first','代表写真：今回の照合・保存',firstBatchReady,rows.length);
      photoStage='代表写真を優先取得 '+firstChecked+'/'+targets.length;lastPaint=0;live();
      if(todo.length){
       for(const c of todo)state.quickAttempts[photoIdentity(c)]=Date.now();await saveCheckpoint();
       try{
        const out=await retryBulkPhoto(()=>boundedPrep(ctrl.signal,120000,signal=>quickRepresentativeBatch(todo.filter(c=>!keySet.has(imageKey(c))),signal,async(c,f,kind)=>{
         const written=await storePhotoRecord(c,f,kind,store,signal,true);if(signal.aborted)return false;
         if(!written&&!await readSavedPhoto(c,store))return false;if(signal.aborted)return false;
         keySet.add(imageKey(c));storedIds.add(photoIdentity(c));batchIds.add(photoIdentity(c));firstBatchReady=batchIds.size;phaseDone=firstBatchReady;delete state.attempts[photoIdentity(c)];lastPaint=0;live();return true;
        },message=>{if(!signal.aborted){photoStage=message;lastPaint=0;live();}}),true),ctrl.signal,message=>{photoStage=message;lastPaint=0;live();});
        noResponseBatches=0;if(out.warnings.length){lastFirstError=out.warnings[out.warnings.length-1];firstFailures+=out.warnings.length;}else{firstFailures=0;lastFirstError='';}for(const c of todo)if(keySet.has(imageKey(c))||!out.warnings.length)state.quickChecks[photoIdentity(c)]=Date.now();
       }catch(e){if(ctrl.signal.aborted)break;lastFirstError=String(e?.message||e).slice(0,120);firstFailures++;if(/タイムアウト|timeout|network|load failed|failed to fetch/i.test(lastFirstError)){firstTimedOut+=todo.filter(c=>!batchIds.has(photoIdentity(c))).length;if(++noResponseBatches>=3){halt=true;haltReason='写真提供元から連続して応答がないため、写真だけを一時停止しました。地図・資料の保存は続行します。';}}if(photoRateLimited(e)||/quota|再取得制限/.test(String(e?.name)+' '+lastFirstError)){halt=true;haltReason='代表写真の取得を停止：'+lastFirstError;}}
      }
      if(ctrl.signal.aborted||halt){await saveCheckpoint();break;}firstChecked+=rows.length;firstBatchReady=0;phaseDone=rows.length;photoStage='代表写真の優先照合 '+firstChecked+'/'+targets.length+(lastFirstError?' ／ 直近の失敗：'+lastFirstError:'')+(firstTimedOut?' ／ 時間切れ・詳細で再試行 '+firstTimedOut+'地点':'');lastPaint=0;live();
      if(firstChecked>=120){foregroundMedia.delete(ctrl.signal);releaseHistory();}
      await saveCheckpoint();
     }
    }finally{foregroundMedia.delete(ctrl.signal);releaseHistory();}
    await saveCheckpoint();
    // Deep collection remains enabled at the original chosen quality.
    state.deepAttempts=Object.fromEntries(Object.entries(state.deepAttempts||{}).filter(([,at])=>Number.isFinite(at)&&at<=now&&now-at<7*86400000));const deepOrder=resumePhotoOrder(targets,photoIdentity,()=>false,state.deepAttempts);
    for(let groupStart=0;groupStart<targets.length&&!halt&&!ctrl.signal.aborted;groupStart+=24){
    const group=deepOrder.slice(groupStart,groupStart+24),pending=[];photoStage='保存済み写真を確認中';setPhase('scan','詳細確認：今回の地点',0,group.length);
    for(let offset=0;offset<group.length&&!ctrl.signal.aborted;offset+=8){
     const checks=await prepWait(Promise.all(group.slice(offset,offset+8).map(async c=>{
      const id=photoIdentity(c),rep=keySet.has(imageKey(c))?await readSavedPhoto(c,store):null;
      if(!rep&&keySet.has(imageKey(c))){keySet.delete(imageKey(c));storedIds.delete(id);delete state.attempts[id];}
      const indexed=gIndex.get(galleryPrefix(c))||[],known=indexed.length?await readGallery(c,store,indexed):[],valid=new Set(known.map(f=>f.page));
      const mapCheck=state.mapChecks[id],oldCheck=state.oldChecks[id];
      if(Array.isArray(mapCheck?.pages)&&mapCheck.pages.some(p=>!valid.has(p)))delete state.mapChecks[id];
      if(Array.isArray(oldCheck?.pages)&&oldCheck.pages.some(p=>!valid.has(p)))delete state.oldChecks[id];
      const maps=known.filter(mapLike),olds=known.filter(f=>historicalKind(f)),dated=olds.filter(f=>historicalKind(f)==='dated');
      const normal=new Set([rep?.f?.page,...known.filter(f=>!mapLike(f)&&!historicalKind(f)).map(f=>f.page)].filter(Boolean));
      const photoReady=!!rep&&normal.size>=wanted,mapReady=!mapsOn||maps.length>=2||!!(state.mapChecks[id]?.at&&now-state.mapChecks[id].at<RETRY),oldReady=!oldOn||dated.length>=2||!!(state.oldChecks[id]?.at&&now-state.oldChecks[id].at<RETRY);
      const photoDeferred=Number.isFinite(state.attempts[id])&&now-state.attempts[id]<RETRY;
      return {c,has:!!rep,photoReady,mapReady,oldReady,photoDeferred,maps:maps.length,olds:olds.length,dated:dated.length};
     })),ctrl.signal,30000);
     for(const x of checks){if(x.mapReady&&x.oldReady&&(x.photoReady||x.photoDeferred)){if(x.has){if(freshIds.has(photoIdentity(x.c)))saved++;else existing++;if(!x.photoReady)extraShort++;}else missing++;if(!x.photoReady)deferred++;if(mapsOn){if(x.maps)mapCovered++;else mapMissing++;}if(oldOn){if(x.dated)oldDated++;else if(x.olds)oldCandidate++;else oldMissing++;}done++;}else pending.push(x.c);}
     scanned+=checks.length;phaseDone+=checks.length;progress();live();if(offset%64===0)await new Promise(r=>setTimeout(r,0));
    }
    photoStage='追加写真・案内図・古写真を取得中';progress();reportPhotos();
    for(let offset=0;offset<pending.length&&!halt&&!ctrl.signal.aborted;offset+=40){
     const batch=pending.slice(offset,offset+40);let seeds=new Map();setPhase('deep','追加写真・古写真・案内図：今回の地点',0,batch.length);lastPaint=0;live();
     try{seeds=await retryBulkPhoto(()=>boundedPrep(ctrl.signal,65000,signal=>prefetchPhotoBatch(batch,signal,c=>!keySet.has(imageKey(c))&&!(Number.isFinite(state.attempts[photoIdentity(c)])&&now-state.attempts[photoIdentity(c)]<RETRY))),ctrl.signal,message=>{photoStage=message;lastPaint=0;live();});}catch(e){if(ctrl.signal.aborted)break;if(/429|503|maxlag|ratelimited|再取得制限/i.test(String(e?.message))){halt=true;haltReason='提供元の通信制限：'+String(e?.message||e).slice(0,90);break;}}
     let cursor=0;
     const work=async()=>{while(!halt&&!ctrl.signal.aborted&&cursor<batch.length&&explicitPrepAllowed(navigator)){
      const c=batch[cursor++],id=photoIdentity(c);state.deepAttempts[id]=Date.now();let rep=null,counted=false;photoStage='取得中：'+c.name+'（応答待ちは最大180秒）';
      try{await boundedPrep(ctrl.signal,180000,async signal=>{       rep=await readSavedPhoto(c,store);if(signal.aborted)return;if(rep){if(freshIds.has(id))saved++;else existing++;counted=true;}
       else if(Number.isFinite(state.attempts[id])&&now-state.attempts[id]<RETRY){missing++;deferred++;}
       else{const seed=seeds.get(id);const v=seed?.f?seed:await representativePhoto(c,signal,true,seed);if(signal.aborted)return;if(v?.f){if(v.p&&seed)seed.p=v.p;await storePhotoRecord(c,v.f,v.kind||'照合済み資料画像',store,signal,true);rep={f:v.f};saved++;counted=true;}else{missing++;state.attempts[id]=Date.now();}}
       const known=mapsOn||oldOn||wanted>1?await readGallery(c,store,gIndex.get(galleryPrefix(c))||[]):[];const seed=seeds.get(id)||{},needMaps=mapsOn&&known.filter(mapLike).length<2&&!(state.mapChecks[id]?.at&&now-state.mapChecks[id].at<RETRY),needOld=oldOn&&known.filter(f=>historicalKind(f)==='dated').length<2&&!(state.oldChecks[id]?.at&&now-state.oldChecks[id].at<RETRY),needExtra=rep&&wanted>1&&new Set([rep.f.page,...known.filter(f=>!mapLike(f)&&!historicalKind(f)).map(f=>f.page)]).size<wanted;if(needMaps||needOld||needExtra)seed.resolvedArticle=seed.p||(await resolve(c,signal,true)).chosen;else seed.resolvedArticle=null;
       // Independent image categories can share inventory and metadata in the same batch.
       const jobs=[];
       if(mapsOn){const have=known.filter(mapLike).map(f=>f.page);
        if(!needMaps){if(have.length)mapCovered++;else mapMissing++;}
        else jobs.push((async()=>{try{const x=await saveGuideMaps(c,known,store,signal,seed);mapSaved+=x.added;state.mapChecks[id]={at:Date.now(),pages:x.pages};if(x.pages.length)mapCovered++;else mapMissing++;}catch(e){mapMissing++;if(/quota|429|503|maxlag|ratelimited/i.test(String(e?.name)+' '+String(e?.message)))throw e;}})());
       }
       if(oldOn){const knownOld=known.filter(f=>historicalKind(f)),dated=knownOld.filter(f=>historicalKind(f)==='dated');
        if(!needOld){if(dated.length)oldDated++;else if(knownOld.length)oldCandidate++;else oldMissing++;}
        else jobs.push((async()=>{try{const x=await saveHistoricPhotos(c,known,store,signal,seed);oldSaved+=x.added;state.oldChecks[id]={at:Date.now(),pages:x.pages,dated:x.dated};if(x.dated.length)oldDated++;else if(x.pages.length)oldCandidate++;else oldMissing++;}catch(e){oldMissing++;if(/quota|429|503|maxlag|ratelimited/i.test(String(e?.name)+' '+String(e?.message)))throw e;}})());
       }
       if(rep&&wanted>1)jobs.push((async()=>{const x=await saveExtraPhotos(c,rep,known,store,signal,wanted,seed);extraSaved+=x.added;if(x.count<wanted){extraShort++;state.attempts[id]=Date.now();}else delete state.attempts[id];})());else if(rep)delete state.attempts[id];
       const settled=await Promise.allSettled(jobs),failure=settled.find(x=>x.status==='rejected');if(failure)throw failure.reason;
       errors=0;
       });
      }catch(e){if(ctrl.signal.aborted)return;if(counted)extraShort++;else failed++;errors++;if(/quota|429|503|maxlag|ratelimited/i.test(String(e?.name)+' '+String(e?.message)) ){halt=true;haltReason='取得を停止：'+String(e?.message||e).slice(0,100);}}
      done++;phaseDone++;progress();reportPhotos();if(done%5===0||Date.now()-lastCheckpoint>3000)saveCheckpoint();
     }};
     await Promise.all(Array.from({length:6},work));await saveCheckpoint();
    }
    }
    await saveCheckpoint();galleryIncomplete=extraShort>0||mapMissing>0||oldMissing>0||oldCandidate>0;reportPhotos();if(done<targets.length)$('travel-prep-photos').textContent+='（未処理 '+(targets.length-done)+'地点、次回続きから）';if(haltReason)$('travel-prep-photos').textContent+=' ／ '+haltReason;
   },ctrl.signal,()=>{},360000);
   const settled=await Promise.allSettled([infoTask,photoTask.finally(()=>{photoPulse=()=>{};releaseHistory();}).then(x=>{setPhase('info','残りの情報取得');progress();return x;})]);info=settled[0].status==='fulfilled'?settled[0].value:[];if(settled[1].status==='rejected')$('travel-prep-photos').textContent=(ctrl.signal.aborted?'中止：':'写真の保存に失敗：'+String(settled[1].reason?.message||settled[1].reason).slice(0,100)+'。')+'保存済みは維持。';
   const updated=info.find(x=>x.id==='update'&&x.ok&&x.reload);reload=!!updated;reloadVersion=updated?.version||'';
   const infoOK=info.length===tasks.length&&steps.length===0&&info.every(x=>x.ok);
   const photoOK=settled[1].status==='fulfilled'&&storedIds.size===targets.length&&travelPrepCounts(targets.length,done,saved,existing,missing,failed).complete&&!galleryIncomplete;
   result.textContent=ctrl.signal.aborted?'中断：'+(typeof ctrl.signal.reason==='string'?ctrl.signal.reason:'停止しました')+'。取得済み情報は端末に保持しています。':infoOK&&photoOK?'選択した更新・保存を確認しました。':(haltReason?haltReason+'。':'')+'一部未取得・未照合の項目があります。'+(packNotice?' '+packNotice:'')+' 各項目の結果を確認してください。';
   const problems=info.filter(x=>!x.ok).map(x=>x.status);if(targets.length&&storedIds.size<targets.length)problems.unshift('代表写真：'+storedIds.size.toLocaleString('ja-JP')+' / '+targets.length.toLocaleString('ja-JP')+'地点。残り '+(targets.length-storedIds.size).toLocaleString('ja-JP')+'地点'+(haltReason?' ／ '+haltReason:''));if(settled[0].status==='rejected'||info.length!==tasks.length)problems.push('情報：処理結果を確認できません');if(!photoOK)problems.push($('travel-prep-photos').textContent||'写真・史料：未取得あり');failures(problems);state(infoOK&&photoOK&&!ctrl.signal.aborted?'success':'partial',ctrl.signal.aborted?'中止しました':infoOK&&photoOK?'保存完了':'一部未取得・再試行できます');
   progress();phaseBar.max=1;phaseBar.value=infoOK&&photoOK?1:0;phaseLabel.textContent=ctrl.signal.aborted?'中断・保存済みデータは保持':infoOK&&photoOK?'すべての取得・保存を確認':'処理終了・未取得項目あり';
   if(reload&&!ctrl.signal.aborted){result.textContent+=' 新版は保存済みです。保存後に新版を開けます。';$('update-apply').hidden=false;$('update-apply').textContent='保存済みの新版を開く';}$('prep-live-status').textContent=ctrl.signal.aborted?'中断・保存済みデータを保持':infoOK&&photoOK?'更新・保存完了':'取得結果は詳細で確認できます';$('bulk-current-stage').textContent=ctrl.signal.aborted?'中断':infoOK&&photoOK?'保存完了':haltReason||'未取得あり：詳細を確認';

  }catch(e){state('partial','保存を続行できません');result.textContent='更新・保存を続行できません：'+String(e?.message||e).slice(0,140)+'。保存済みデータは維持します。';$('prep-live-status').textContent='処理を停止しました。再試行できます。';$('bulk-current-stage').textContent='保存を続行できません：'+String(e?.message||e).slice(0,140);phaseBar.max=1;phaseBar.value=0;phaseLabel.textContent='処理停止';}
  finally{try{receipt();}finally{ctrl.abort();job=null;if(ownsPhoto)photoBusy=false;ownsPhoto=false;busy(false);}}
 }catch(e){state('partial','保存を開始できません');result.textContent='開始できません：'+String(e?.message||e).slice(0,140)+'。再試行できます。';$('prep-live-status').textContent='開始エラー';$('bulk-current-stage').textContent='開始できません：'+String(e?.message||e).slice(0,140);}finally{if(owned&&job===owned){owned.abort();job=null;if(ownsPhoto)photoBusy=false;ownsPhoto=false;busy(false);}starting=false;if(!job){stop.hidden=true;if(!owned){bar.hidden=true;progressPanel.hidden=true;}updateNetwork();Promise.allSettled([refresh(),refreshReadiness(),initPhotoStatus()]);}}
 };
  // Normal save: independent download-only plan. Supplemental web discovery has its own explicit button.
 go.onclick=async()=>{
  if(job||starting)return;const E=window.CASTLE_OFFLINE_DOWNLOAD;if(!E){state('partial','保存機能の更新が必要');result.textContent='アプリ本体を更新してください。';return;}
  if(!explicitPrepAllowed(navigator)){state('partial','通信条件を確認');result.textContent='Wi-Fi・データ節約設定を確認してください。';return;}
  const c=new AbortController();job=c;starting=false;++refreshGeneration;autoPhotoController?.abort();const hadPhotoBusy=photoBusy;if(!hadPhotoBusy)photoBusy=true;
  state('running','まとめて保存中');busy(true);failures([]);result.textContent='';progressPanel.hidden=false;bar.hidden=false;$('batch-map-status').hidden=true;$('batch-map-progress-wrap').hidden=true;$('batch-map-progress').value=0;
  const cancel=()=>c.abort('通信条件変更');window.addEventListener('offline',cancel,{once:true,signal:c.signal});const conn=navigator.connection||navigator.mozConnection||navigator.webkitConnection;conn?.addEventListener?.('change',()=>{if(!explicitPrepAllowed(navigator))cancel()},{signal:c.signal});
  const labels={update:'アプリ本体',research:'収録情報',sources:'公式出典','offline-info':'事前収集情報',photos:'写真・案内図',history:'歴史資料',bgm:'BGM','map-national':'全国地図','map-terrain':'地形・標高','map-local':'周辺地図'};
  const planRows=$('bulk-plan-rows');planRows.replaceChildren();const cells=new Map();
  try{
   const selected=pool(),targets=include.checked?selected:[];poolIds=new Set(selected.map(x=>String(x.id)));const historyKeys=historyInclude.checked?historySelection():new Set(),wanted=Number(depth.value)||1,mapsOn=mapInclude.checked,oldOn=oldInclude.checked;
   const mapFlags=resumeApproved?(resumeMapFlags||{include:mapBatch.checked,national:mapBatch.checked&&scope.value!=='eu',local:mapBatch.checked&&localBatch.checked}):{include:mapBatch.checked,national:mapBatch.checked&&scope.value!=='eu',local:mapBatch.checked&&localBatch.checked};resumeApproved=false;resumeMapFlags=null;
   savePrefs();const tasks=travelInfoSteps().map(t=>({...t,label:labels[t.id]||t.id,idle:t.id==='update'?180000:60000,max:t.id==='update'?240000:180000}));
   if(targets.length)tasks.push({id:'photos',label:labels.photos,idle:180000,max:1800000,run:(signal,onProgress)=>savePublishedPhotos(targets,{signal,onProgress,wanted,mapsOn,oldOn,individualOn:individual.checked})});
   if(historyInclude.checked)tasks.push({id:'history',label:labels.history,idle:180000,max:1800000,run:(signal,onProgress)=>window.CASTLE_HISTORY_LIBRARY?.savePublished?.({keys:historyKeys,signal,onProgress})||Promise.resolve({ok:false,status:'歴史資料の保存機能が未起動'})});
   if(bgmInclude.checked)tasks.push({id:'bgm',label:labels.bgm,idle:180000,max:600000,run:(signal,onProgress)=>window.CASTLE_BGM?.saveBatch?.({signal,onProgress})||Promise.resolve({ok:false,status:'BGMの保存機能が未起動'})});
   const mapTask=(id,fn,national=false)=>({id,label:labels[id],idle:360000,max:5400000,run:async(signal,onProgress)=>{if(typeof fn!=='function')return {ok:false,status:'地図の保存機能が未起動'};if(national)$('batch-map-progress-wrap').hidden=false;return await fn({signal,overview:true,onProgress:(message,p)=>{if(national&&p&&p.total>0){const b=$('batch-map-progress');b.max=p.total;b.value=Math.min(p.total-1,Math.max(0,p.loaded||0));}onProgress(message,p);}});}});
   if(mapFlags.include){if(mapFlags.national)tasks.push(mapTask('map-national',window.CASTLE_NATIONAL_MAP_SAVE,true));tasks.push(mapTask('map-terrain',window.CASTLE_TERRAIN?.saveBatch));if(mapFlags.local)tasks.push(mapTask('map-local',window.CASTLE_OFFLINE_DETAIL?.saveBatch));}
   for(const id of ['update','research','sources','offline-info','photos','history','bgm']){const n=$('travel-prep-'+id);if(n)n.textContent=tasks.some(t=>t.id===id)?'準備中':'今回は省略';}
   $('batch-bgm-status').textContent=bgmInclude.checked?'確認中':'今回は省略';
   for(const task of tasks){const row=el('div',null,'bulk-plan-row'),name=el('strong',task.label),line=el('p','準備中','detail-note'),gauge=el('progress');gauge.hidden=true;gauge.setAttribute('aria-label',task.label+'の配信データ検証量');row.append(name,line,gauge);planRows.append(row);cells.set(task.id,{row,line,gauge});}
   const out=await E.runPlan(tasks,{signal:c.signal,onState:rows=>{
    let ended=0,verified=0;for(const x of rows){const isEnd=!['waiting','running'].includes(x.state);if(isEnd)ended++;if(x.ok===true)verified++;const ui=cells.get(x.id);if(ui){ui.row.dataset.state=x.state;const message=(x.state==='complete'?'✓ ':x.state==='partial'||x.state==='failed'?'未完了：':'')+x.status;if(ui.line.textContent!==message)ui.line.textContent=message;const p=x.detail;if(p?.total>0&&(Number.isFinite(p.verified)||Number.isFinite(p.loaded))){ui.gauge.hidden=false;ui.gauge.max=p.total;ui.gauge.value=x.ok===true?p.total:Math.min(x.id==='map-national'?p.total-1:p.total,Math.max(0,p.verified??p.loaded??0));}}
     const n=$('travel-prep-'+x.id);if(n)n.textContent=x.status;if(x.id==='photos'){const p=x.detail,rep=x.representatives??p?.representatives,target=x.target??p?.target;if(Number.isFinite(rep)&&Number.isFinite(target))status.textContent='写真保存済み '+rep+' / '+target+'地点';}if(x.id==='bgm')$('batch-bgm-status').textContent=x.status;if(x.id==='map-national'){$('batch-map-status').hidden=false;$('batch-map-status').textContent=x.status;if(x.ok===true)$('batch-map-progress').value=$('batch-map-progress').max;}}
    bar.max=Math.max(1,rows.length);bar.value=verified;progressLabel.textContent='保存確認 '+verified+' / '+rows.length+'項目';phaseBar.max=Math.max(1,rows.length);phaseBar.value=ended;phaseLabel.textContent='処理終了 '+ended+' / '+rows.length+'項目（未取得も含む）';
    const photo=rows.find(x=>x.id==='photos');$('bulk-current-stage').textContent=photo?.state==='running'?photo.status:photo?.shortStatus&&!photo.ok?photo.shortStatus+(ended<rows.length?' ／ 他の項目を保存中':''):ended===rows.length?'取得結果を確認中':'保存中（残り'+(rows.length-ended)+'項目）';$('prep-live-status').textContent=$('bulk-current-stage').textContent;
   }});
   const updated=out.rows.find(x=>x.id==='update'&&x.ok&&x.reload);if(updated&&!c.signal.aborted){$('update-apply').hidden=false;$('update-apply').textContent='保存済みの新版を開く';}
   const bad=out.rows.filter(x=>!x.ok);failures(bad.map(x=>x.label+'：'+x.status));state(out.ok?'success':'partial',c.signal.aborted?'中止しました':out.ok?'保存完了':'保存済み '+out.completed+'/'+out.total+'項目・未取得あり');
   result.textContent=c.signal.aborted?'中断しました。確認済みのデータは維持します。':out.ok?'選択したデータの保存・検証完了。':'未保存：'+bad.map(x=>x.label).join('、')+'。保存済みは次回も利用できます。';
   $('bulk-current-stage').textContent=out.ok?'保存完了':c.signal.aborted?'中断':out.rows.find(x=>x.id==='photos'&&!x.ok)?.shortStatus||bad.map(x=>x.label+'：'+x.status).join(' ／ ').slice(0,300)||'未保存項目があります';$('prep-live-status').textContent=result.textContent;
  }catch(e){state('partial','保存処理を終了');result.textContent='保存を続行できません：'+String(e?.message||e).slice(0,180)+'。保存済みは維持。';failures([result.textContent]);}
  finally{try{receipt();}finally{c.abort();job=null;if(!hadPhotoBusy)photoBusy=false;busy(false);Promise.allSettled([refresh(),refreshReadiness(),initPhotoStatus()]);}}
 };

 // Both entry points use the same independent, resumable download plan.
 collectButton.onclick=()=>{if(job||starting)return;individual.checked=true;savePrefs();go.click();};
 window.addEventListener('castle-prepare-app-update',()=>{if(starting)startCancelled=true;if(job){state('partial','アプリ更新のため中断');job.abort('アプリ更新を選択');}if(autoPhotoController)autoPhotoController.abort();});
 stop.onclick=()=>{if(job)job.abort('利用者が中止');else if(starting)startCancelled=true;};scope.onchange=area.onchange=include.onchange=historyInclude.onchange=related.onchange=depth.onchange=mapInclude.onchange=oldInclude.onchange=individual.onchange=mapBatch.onchange=localBatch.onchange=bgmInclude.onchange=()=>{mapNote();savePrefs();refresh();};mapNote();depth.dispatchEvent(new Event('change',{bubbles:true}));$('offline-photo-check').onclick=()=>{refresh();refreshReadiness();};refreshTravelPrep=()=>{refresh();refreshReadiness();};for(const ev of ['online','offline'])window.addEventListener(ev,updateNetwork);(navigator.connection||navigator.mozConnection||navigator.webkitConnection)?.addEventListener?.('change',updateNetwork);
 // Switching tabs or closing the dialog must not cancel a user-approved download.
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){updateNetwork();if(!job&&root.closest('dialog')?.open)refreshTravelPrep();}});
 startUnifiedUpdate=()=>{if(job||starting||resumeApproved)return;include.checked=true;mapInclude.checked=true;oldInclude.checked=true;historyInclude.checked=true;savePrefs();$('unified-sync-open')?.click();refresh();if(!go.disabled)go.click();else $('prep-live-status').textContent='通信条件を確認してから更新・保存してください。';};if(pendingUnified){pendingUnified=false;queueMicrotask(()=>startUnifiedUpdate());}
 updateNetwork();try{const marker=sessionStorage.getItem('castle-unified-sync-return');if(marker){sessionStorage.removeItem('castle-unified-sync-return');$('unified-sync-open')?.click();if(marker!=='1'){if(resumePhotoUpdate(marker,document.querySelector('meta[name="castle-version"]')?.content,Date.now())&&explicitPrepAllowed(navigator)){resumeApproved=true;try{const f=JSON.parse(marker).mapFlags;if(f&&typeof f.include==='boolean'&&typeof f.national==='boolean'&&typeof f.local==='boolean')resumeMapFlags=f;}catch{}queueMicrotask(()=>{if(!job)go.click();});}}}}catch{}
}
// Automatic representative-photo collection is independent of the manual bulk download.
function opportunisticPhotoAllowed(n,hidden){if(document.getElementById('offline-photo-stop')?.hidden===false)return false;const conn=n.connection||n.mozConnection||n.webkitConnection;return previewAutomatic()&&visiblePhotoAllowed(n,hidden)&&window.CASTLE_INFO_SYNC?.policy(photoMode(),n.onLine,conn)==='allow';}
function startOpportunisticPhotos(){
 if(window.__CASTLE_PACK_BUILD__===true)return;
 const run=()=>{if(opportunisticPhotoAllowed(navigator,document.hidden)&&Date.now()>=Math.max(autoPhotoRetryAt,mediaPauseUntil))syncPhotos({opportunistic:true}).catch(()=>{});};
 setTimeout(run,15000);setInterval(run,180000);window.addEventListener('online',run);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)run();});
 (navigator.connection||navigator.mozConnection||navigator.webkitConnection)?.addEventListener?.('change',run);
}
async function syncPhotos({manual=false,mode=photoMode(),opportunistic=false}={}){
 if(document.getElementById('offline-photo-stop')?.hidden===false)return {started:false};
 const allowed=()=>opportunistic?opportunisticPhotoAllowed(navigator,document.hidden):photoAllowed(manual,photoMode(),navigator,document.hidden);
 if(opportunistic&&Date.now()<Math.max(autoPhotoRetryAt,mediaPauseUntil))return {started:false};
 const limit=opportunistic?(onlineKnown()?6:2):BATCH;
 if(photoBusy||Date.now()-lastPhotoStart<45000)return {started:false};
 if(!(opportunistic?allowed():photoAllowed(manual,mode,navigator,document.hidden))||!('caches'in window)){photoStatus('画像は次の通信許可時に取得します。');return {started:false};}
 photoBusy=true;lastPhotoStart=Date.now();const ctrl=new AbortController(),signal=ctrl.signal,stop=()=>{if(!allowed())ctrl.abort()},timer=setTimeout(()=>ctrl.abort(),150000),conn=navigator.connection||navigator.mozConnection||navigator.webkitConnection;
 autoPhotoController=ctrl;window.addEventListener('offline',stop,{signal});document.addEventListener('visibilitychange',stop,{signal});conn?.addEventListener?.('change',stop,{signal});document.getElementById('info-sync-mode')?.addEventListener('change',stop,{signal});
 const pool=photoPool();let saved=0,attempted=0,store,state;
 try{
  store=await caches.open(archiveName);state=await readState(store);const now=Date.now(),batch=[],seen=new Set();if(opportunistic&&Number(state.autoRetryAt)>now){autoPhotoRetryAt=state.autoRetryAt;return {started:false};}const cursorKey=opportunistic?'autoCursor':'cursor',start=Number.isInteger(state[cursorKey])&&state[cursorKey]>=0?state[cursorKey]:0;
  async function consider(c){if(!c||seen.has(photoIdentity(c))||batch.length>=limit)return;seen.add(photoIdentity(c));const old=await readSavedPhoto(c,store);if(old&&(opportunistic||now-old.at<REFRESH))return;if(!old&&Number.isFinite(state.attempts[photoIdentity(c)])&&now-state.attempts[photoIdentity(c)]<RETRY)return;batch.push(c)}
  if(priority)await consider(priority);
  let scanned=0;while(scanned<Math.min(pool.length,opportunistic?256:pool.length)&&batch.length<limit&&!signal.aborted){await consider(pool[(start+scanned)%pool.length]);scanned++;}
  const next=pool.length?(start+scanned)%pool.length:0;
  if(!batch.length){state[cursorKey]=next;await saveState(store,state);photoStatus('保存済み代表画像：'+await photoCount(pool)+' / '+pool.length+'城');return {started:true,saved:0};}
  photoStatus('情報更新と一緒に画像を取得中：0 / '+batch.length+'件');
  // Prefer preverified packs; continue with strict source matching when no pack exists.
   if(opportunistic){try{const keys=new Set((await store.keys()).map(r=>r.url));await boundedPrep(signal,30000,s=>importPhotoPacks(batch,store,keys,s,()=>{},1,false,false));}catch(e){if(signal.aborted)throw e;if(/quota/i.test(String(e?.name)+' '+String(e?.message)))throw e;}}
   const pending=[];for(const c of batch){if(signal.aborted)break;const old=opportunistic&&await readSavedPhoto(c,store);if(old){saved++;attempted++;delete state.attempts[photoIdentity(c)];}else pending.push(c);}
   const seeds=pending.length&&!signal.aborted?await prefetchPhotoBatch(pending,signal):new Map();let cursor=0;const worker=async()=>{while(!signal.aborted&&cursor<pending.length){
   const c=pending[cursor++],id=photoIdentity(c);let completed=false,missing=false;
   try{const seed=seeds.get(id),value=seed?.f?seed:await representativePhoto(c,signal,true,seed);if(signal.aborted)return;
    if(value?.f){if(await storePhotoRecord(c,value.f,value.kind||'照合済み資料画像',store,signal,true,true))saved++;}
    completed=true;missing=!value?.f;
   }catch(e){if(!signal.aborted){attempted++;if(photoRateLimited(e)){autoPhotoRetryAt=state.autoRetryAt=Math.max(mediaPauseUntil,Date.now()+300000);ctrl.abort();}}}
   if(completed){attempted++;if(missing)state.attempts[id]=Date.now();else delete state.attempts[id];photoStatus('画像：'+saved+'枚保存（'+attempted+' / '+batch.length+'件確認）');}
  }};
  await Promise.all(opportunistic?[worker()]:[worker(),worker()]);if(!signal.aborted)state[cursorKey]=next;
  await saveState(store,state);photoStatus('画像：今回'+saved+'枚保存／累計'+await photoCount(pool)+' / '+pool.length+'城。'+(signal.aborted?'中断：次回の情報更新で続行。':'次回の情報更新で続行。'));
  return {started:true,saved,attempted};
 }catch(e){if(photoRateLimited(e)&&state)autoPhotoRetryAt=state.autoRetryAt=Math.max(mediaPauseUntil,Date.now()+300000);if(store&&state)await saveState(store,state);photoStatus('画像の取得に失敗しました。保存済み画像は維持します。');return {started:true,saved,attempted};}
 finally{clearTimeout(timer);ctrl.abort();autoPhotoController=null;photoBusy=false;}
}
async function consumeApprovedUpdate(version){
 try{const cache=await caches.open(approvalName),r=await cache.match(approvalKey);if(!r)return false;const x=await r.json();const valid=Number.isFinite(x.until)&&x.until>=Date.now()&&x.until<=Date.now()+900000;if(x.version===version||!valid)await cache.delete(approvalKey);return x.version===version&&valid}catch{return false}
}
async function initPhotoStatus(){const pool=photoPool(),n=await photoCount(pool);if(!photoBusy)photoStatus('保存済み代表画像：'+n+' / '+pool.length+'城。情報更新・アップデート時に取得します。');}
function preview(panel,c,{auto=true}={}){
 stopPreview(panel);const ctrl=new AbortController(),signal=ctrl.signal;previewActive.set(panel,ctrl);foregroundMedia.add(signal);priority=c;
 // Study and guide panels can be replaced without closing their parent dialog.
 if(typeof MutationObserver==='function'){const observer=new MutationObserver(()=>{if(!panel.isConnected)ctrl.abort();});observer.observe(document.documentElement,{childList:true,subtree:true});signal.addEventListener('abort',()=>observer.disconnect(),{once:true});}
 const block=el('section',null,'ed-photo-preview'),area=el('div',null,'ed-photo-area'),status=el('small','','ed-note');status.setAttribute('role','status');status.setAttribute('aria-live','polite');block.append(area,status);panel.append(block);
 const dlg=panel.closest('dialog');if(dlg)dlg.addEventListener('close',()=>{if(previewActive.get(panel)===ctrl)stopPreview(panel)},{once:true,signal});
 const blank=el('div',null,'ed-photo-placeholder');blank.append(el('strong','城郭の写真・資料画像'),el('small','保存済みの画像を確認しています…'));area.append(blank);
 let busy=false,shown=false,force=false,needsRepresentative=true,paintId=0,autoRepair=false,galleryPending=false;
 const alive=()=>!signal.aborted&&panel.isConnected;
 const save=btn('写真を読み込む',()=>load(force));block.append(save);
 function paint(x){if(!alive()||!x?.f)return false;shown=true;const id=++paintId;area.replaceChildren();status.textContent=x.kind+'。画像を表示中…';save.hidden=true;
  showPhoto(area,x.f.data?{...x.f,remoteSrc:x.f.src,src:x.f.data}:x.f,{load:local=>{if(!alive()||id!==paintId)return;force=!local;status.textContent=x.kind+(local?'。端末保存済み・オフライン対応。':'。オンライン表示（端末保存は未確認）。');save.hidden=local;save.textContent=local?'写真を読み込む':'端末に保存する';},error:()=>{if(!alive()||id!==paintId)return;force=true;save.hidden=false;save.textContent='画像を再取得する';status.textContent='画像を表示できません。再取得できます。';if(x.f.data&&!autoRepair&&auto&&previewAutomatic()&&visiblePhotoAllowed(navigator,document.hidden)){autoRepair=true;setTimeout(()=>{if(alive()&&!busy&&force)load(true);},150);}}});return true;}
 async function render(){const x=await readSavedPhoto(c);if(!alive())return false;if(x){needsRepresentative=false;return paint(x);}needsRepresentative=true;if(!shown&&!galleryPending){galleryPending=true;const fallback=async()=>{try{const f=await readFirstGallery(c,signal);if(f&&alive()&&!shown)paint({kind:'保存済み関連資料（城本体とは限りません）',f});}finally{galleryPending=false;}};if(navigator.onLine===false)await fallback();else fallback().catch(()=>{});}return false;}
 async function load(repair=false){if(busy||!alive())return;busy=true;save.disabled=true;save.hidden=false;status.textContent='画像の出典・位置を照合中…';try{const x=await boundedPrep(signal,90000,s=>saveOneRepresentative(c,s,repair,candidate=>{if(alive()&&!s.aborted)paint(candidate);}),true);if(!alive())return;if(x.status==='missing'){force=true;status.textContent='照合できる写真がありません。関連資料を確認してください。';save.textContent='もう一度探す';}else if(x.record){force=x.status!=='saved';needsRepresentative=x.status!=='saved';if(x.status==='saved'||!shown)paint(x.record);}}catch(e){if(alive()){status.textContent=/429|503|maxlag|ratelimited/i.test(String(e?.message))?'画像提供元の通信制限中です。しばらくして再試行してください。':'写真を取得できません：'+String(e?.message||e).slice(0,120)+'。再試行できます。';save.textContent='再試行';}}finally{busy=false;if(alive()){save.disabled=false;if(!shown||force)save.hidden=false;}}}
 document.addEventListener('castle-guide-photo-saved',e=>{if(e.detail?.id===photoIdentity(c)&&!busy&&(e.detail.representative||!shown))render().catch(()=>{});},{signal});
 const resume=()=>{if((!shown||force||needsRepresentative)&&auto&&previewAutomatic()&&visiblePhotoAllowed(navigator,document.hidden)&&Date.now()>=mediaPauseUntil)load(force);};window.addEventListener('online',resume,{signal});document.addEventListener('visibilitychange',()=>{if(!document.hidden)resume();},{signal});const retryTimer=setInterval(resume,180000);signal.addEventListener('abort',()=>clearInterval(retryTimer),{once:true});
 (async()=>{if(await render()||!alive())return;if(!shown){status.textContent=navigator.onLine===false?'オフライン・画像はまだ保存されていません。':'画像は未保存です。';blank.querySelector('small').textContent='通信可能なときに照合して読み込めます。';}if(auto&&previewAutomatic()&&visiblePhotoAllowed(navigator,document.hidden))await load();})().catch(()=>{if(alive()){status.textContent='保存画像の確認に失敗しました。再試行できます。';save.hidden=false;if(auto&&previewAutomatic()&&visiblePhotoAllowed(navigator,document.hidden))load(true);}});
}
/* CASTLE_EDITORIAL_PHOTOS_END */

// Only display already licensed and locally cached representative photos for an exactly named site.
async function studyPhoto(root,names){
 if(!Array.isArray(names)||!names.length||!root.isConnected)return;
 const all=[...(window.CASTLES||[]),...(window.CASTLE_PREMIUM_DATA||[]),...(window.CASTLE_DIRECTORY_DATA||[]),...(window.CASTLE_MUSEUM_LAYER?.catalogue?.()||[])];
 const pool=[];for(const name of names){const matches=[...new Map(all.filter(c=>c?.id!=null&&normalized(c.name)===normalized(name)).map(c=>[photoIdentity(c),c])).values()];if(matches.length===1)pool.push(matches[0]);}
 let store;try{store=await caches.open(archiveName)}catch{}
 for(const c of pool.slice(0,6)){if(!root.isConnected)return;const x=await readSavedPhoto(c,store);if(!root.isConnected)return;if(!x?.f)continue;root.replaceChildren(el('p','関連する史跡：'+c.name+'（保存済み画像・当時の姿とは限りません）','guide-note'));showPhoto(root,{...x.f,remoteSrc:x.f.src,src:x.f.data});return;}if(pool.length&&root.isConnected){root.replaceChildren(el('p','関連する史跡：'+pool[0].name+'（当時の姿とは限りません）','guide-note'));preview(root,pool[0]);}
}

async function lecturePhoto(root,names,record=null,ordinal=0,{signal,auto=false}={}){
 if(!root?.isConnected)return false;const all=[...(window.CASTLES||[]),...(window.CASTLE_PREMIUM_DATA||[]),...(window.CASTLE_DIRECTORY_DATA||[]),...(window.CASTLE_MUSEUM_LAYER?.catalogue?.()||[])],pool=[];
 if(record?.id!=null&&record.name){const exact=all.find(c=>String(c.id)===String(record.id)&&normalized(c.name)===normalized(record.name)&&(!record.area||normalized(c.area)===normalized(record.area)));if(exact)pool.push(exact)}
 for(const name of names||[]){const matches=[...new Map(all.filter(c=>c?.id!=null&&normalized(c.name)===normalized(name)).map(c=>[photoIdentity(c),c])).values()];if(matches.length===1&&!pool.some(x=>photoIdentity(x)===photoIdentity(matches[0])))pool.push(matches[0])}
 if(!pool.length||signal?.aborted)return false;let store;try{store=await caches.open(archiveName)}catch{}
 const live=()=>root.isConnected&&!signal?.aborted;
 for(let j=0;j<pool.length;j++){if(!live())return false;const c=pool[(Math.max(0,ordinal|0)+j)%pool.length];let found=await readSavedPhoto(c,store);
  if(!found&&auto&&signal&&previewAutomatic()&&visiblePhotoAllowed(navigator,document.hidden)){try{const v=await boundedPrep(signal,30000,s=>saveOneRepresentative(c,s,false),true);if(v.record)found=v.record}catch{}}
   if(!live())return false;
  if(!live())return false;const gallery=await readGallery(c,store),choices=[...new Map([found?.f,...gallery].filter(x=>x&&!mapLike(x)&&(/^data:image\//.test(x.data||"")||visiblePhotoAllowed(navigator,document.hidden)&&photoURLs(x).length)).map(x=>[x.page,x])).values()];if(!choices.length)continue;const f=choices[Math.max(0,ordinal|0)%choices.length];if(!live())return false;
  const figure=el('figure',null,'hl-lecture-photo'),img=el('img');img.alt=f.title||c.name;img.decoding='async';const cap=el('figcaption');cap.append(el('strong',c.name+'｜'+(f.title||'保存画像')),el('small',mapLike(f)?'案内図・古地図':historicalKind(f)==='dated'?'昔の資料・原典 '+originalYear(f)+'年':'制作・撮影年代未確認／当時の姿とは限りません。'));
  const credit=el('details');credit.append(el('summary','画像の出典・利用条件'));if(f.author)credit.append(el('p','著作者：'+f.author));if(f.credit&&f.credit!==f.author)credit.append(el('p','提供：'+f.credit));if(f.date)credit.append(el('p','制作・撮影日：'+f.date));if(f.caption&&f.caption!==f.title)credit.append(el('p',f.caption));if(f.license)credit.append(el('p',f.license));addLink(credit,'画像の原典',f.page);if(f.licenseUrl)addLink(credit,'利用条件',f.licenseUrl,['creativecommons.org','www.creativecommons.org']);cap.append(credit);figure.append(img,cap);root.replaceChildren(figure);
  const ok=await new Promise(resolve=>{let t=setTimeout(()=>resolve(false),4500);img.onload=()=>{clearTimeout(t);resolve(true)};img.onerror=()=>{clearTimeout(t);resolve(false)};img.src=f.data||photoURLs(f)[0];if(img.complete&&img.naturalWidth>0){clearTimeout(t);resolve(true)}});if(ok&&live())return true;
 }return false;
}

window.CASTLE_WIKI_LIVE={lecturePhoto,mount,mountMaps,mountAutoReference,stop,preview,studyPhoto,startUnifiedUpdate:()=>startUnifiedUpdate(),stopPreview,syncPhotos,consumeApprovedUpdate,initPhotoStatus,photoAllowed,refreshTravelPrep:()=>refreshTravelPrep(),setTravelPrepStatus:fn=>{if(typeof fn==='function')travelPrepStatus=fn;},setTravelInfoSteps:fn=>{const previous=travelInfoSteps;if(typeof fn==='function')travelInfoSteps=fn;return previous;}};
if(window.__CASTLE_PACK_BUILD__===true)window.CASTLE_PHOTO_PACK_BUILDER={selectPhotoPack,photoIdentity,quickRepresentativeBatch,representativePhoto,photoRejects:()=>({...photoRejects}),thumbnailData,validSavedPhoto,photoRateLimited,curatedPhoto,prefetchPhotoBatch,saveExtraPhotos,saveHistoricPhotos,saveGuideMaps,storePhotoRecord,imageKey,galleryKey,mapLike,historicalKind,readGallery,readSavedPhoto};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initOfflinePhotoPanel,{once:true});else initOfflinePhotoPanel();
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',startOpportunisticPhotos,{once:true});else startOpportunisticPhotos();
})();
