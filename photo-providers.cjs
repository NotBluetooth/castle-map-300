'use strict';
// Publisher-only adapters. Each provider has its own persisted cooldown and bounded request budget.
const UA='CastlePhotoPackBuilder/1.1 (https://github.com/NotBluetooth/castle-map-300; contact via repository issues)';
const NDL=['dl.ndl.go.jp','www.dl.ndl.go.jp'],EU=['gallica.bnf.fr','dams.llgc.org.uk','iiif.wellcomecollection.org'];
const API=['jpsearch.go.jp','collectionapi.metmuseum.org','api.openverse.org','www.flickr.com','api.europeana.eu'];
const IMAGE=[...NDL,...EU,'images.metmuseum.org','live.staticflickr.com'];
const str=v=>typeof v==='string'?v.trim().slice(0,1200):'';
const list=v=>Array.isArray(v)?v:typeof v==='string'?[v]:[];
const norm=v=>str(v).normalize('NFKC').toLowerCase().replace(/[\s・’'\-_.、。]/g,'');
const join=v=>list(v).map(str).filter(Boolean).join(' / ');
function safe(v,hosts){try{const u=new URL(v);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&hosts.includes(u.hostname)?u:null;}catch{return null;}}
function query(base,p){const u=new URL(base);for(const [k,v] of Object.entries(p))u.searchParams.set(k,String(v));return u.href;}
function rights(value){
 const u=safe(str(value).replace(/^http:/,'https:'),['creativecommons.org','www.creativecommons.org']);if(!u)return null;
 const p=u.pathname.toLowerCase().replace(/\/+$/,'');
 if(p==='/publicdomain/zero/1.0')return {license:'CC0 1.0',licenseUrl:'https://creativecommons.org/publicdomain/zero/1.0/'};
 if(p==='/publicdomain/mark/1.0')return {license:'PDM 1.0',licenseUrl:'https://creativecommons.org/publicdomain/mark/1.0/'};
 const m=p.match(/^\/licenses\/(by|by-sa)\/([1-4]\.0|2\.5)(?:\/deed(?:\.[a-z-]+)?)?$/);
 return m?{license:'CC '+m[1].toUpperCase()+' '+m[2],licenseUrl:'https://creativecommons.org/licenses/'+m[1]+'/'+m[2]+'/'}:null;
}
const pd=code=>code==='cc0'?rights('https://creativecommons.org/publicdomain/zero/1.0/'):code==='pdm'?rights('https://creativecommons.org/publicdomain/mark/1.0/'):null;
const names=c=>[c.name,c.group===3?String(c.place||'').split(',')[0]:null].map(str).filter(x=>norm(x).length>=2);
function titleMatch(c,title){const n=norm(title);return names(c).some(x=>{const k=norm(x);return n===k||k.length>=3&&n.includes(k);});}
function locationMatch(c,metadata,lat,lon){
 if(lat!=null&&lon!=null&&lat!==''&&lon!==''&&Number.isFinite(+lat)&&Number.isFinite(+lon)&&Number.isFinite(c.lat)&&Number.isFinite(c.lon)){
  const r=Math.PI/180,a=Math.sin((+lat-c.lat)*r/2)**2+Math.cos(c.lat*r)*Math.cos(+lat*r)*Math.sin((+lon-c.lon)*r/2)**2;
  return 6371*2*Math.asin(Math.min(1,Math.sqrt(a)))<=3;
 }
 const m=norm(metadata),parts=c.group===3?String(c.place||'').split(',').slice(1):[c.place,c.area];
 // Name plus independent locality evidence; do not assume a matching title proves location.
 return parts.map(norm).some(x=>x.length>=3&&m.includes(x));
}
function make(c,f,context,lat,lon){
 if(!f.title||!titleMatch(c,f.title)||!locationMatch(c,context,lat,lon)||!f.license||(/^CC BY/.test(f.license)&&!f.author))return null;
 return {...f,title:str(f.title),author:str(f.author),caption:str(f.caption),credit:str(f.credit),date:str(f.date),mediaKind:'photo',primary:false};
}
function ndlImage(v){const u=safe(v,NDL);if(!u||!/^\/api\/iiif\/\d+\/R\d+\/full\/[^/]+\/0\/(?:default|native)\.jpe?g$/i.test(u.pathname))return null;u.pathname=u.pathname.replace(/\/full\/[^/]+\/0\//,'/full/!640,640/0/');u.search='';return u.href;}
function euImage(v){const u=safe(v,EU);if(!u||!/^\/iiif\//.test(u.pathname)||!/\/full\/[^/]+\/0\/(?:default|native)\.jpe?g$/i.test(u.pathname))return null;u.pathname=u.pathname.replace(/\/full\/[^/]+\/0\//,'/full/!640,640/0/');u.search='';return u.href;}
function jpsCandidate(c,row,src){
 const m=row?.common||{},id=str(m.id||row.id),license=pd(m.contentsRightsType);
 if(m.apiType==='ng'||!license||!/^dignl-\d+$/.test(id)||!list(m.contentsType).some(x=>x==='image'||x==='iiif')||!list(m.contentsAccess).includes('internet')||!ndlImage(src))return null;
 const title=str(m.title),caption=str(m.description),where=[title,caption,join(row.rdfindex?.location),join(row.rdfindex?.spatial)].join(' ');
 if(!new URL(src).pathname.startsWith('/api/iiif/'+id.slice(6)+'/')||!/写真|絵図|地図|絵葉書|絵はがき|版画|錦絵|浮世絵|鳥瞰図|photograph|map|print|postcard|picture/i.test([title,caption,join(row.rdfindex?.type)].join(' ')))return null;
 return make(c,{source:'ndl',src:ndlImage(src),page:'https://jpsearch.go.jp/item/'+encodeURIComponent(id),title,author:'',credit:'国立国会図書館 / ジャパンサーチ',caption,date:'',historicContext:'歴史資料',...license},where);
}
async function japanSearch(c,get){
 const j=await get(query('https://jpsearch.go.jp/api/item/search/dignl-default',{keyword:c.name,size:8}));
 if(!Array.isArray(j.list))throw Error('Japan Search unexpected response');
 const out=[];
 for(const row of j.list.slice(0,8)){
  const m=row?.common||{};if(m.apiType==='ng'||!pd(m.contentsRightsType)||!list(m.contentsType).some(x=>x==='image'||x==='iiif')||!list(m.contentsAccess).includes('internet'))continue;
  let src=m.iiifUrl?null:list(m.contentsUrl).map(ndlImage).find(Boolean);
  if(!src){
   const u=safe(m.iiifUrl,NDL);
   if(!u||!/^\/api\/iiif\/\d+\/manifest\.json$/.test(u.pathname)||!titleMatch(c,m.title)||!locationMatch(c,[m.title,m.description,join(row.rdfindex?.location),join(row.rdfindex?.spatial)].join(' ')))continue;
   const manifest=await get(u.href),canvases=manifest.sequences?.[0]?.canvases||manifest.items||[];
   if(canvases.length!==1)continue; // Reject unrelated book covers and arbitrary pages.
   const canvas=canvases[0],resource=canvas.images?.[0]?.resource||canvas.items?.[0]?.items?.[0]?.body;
   if(!resource||Array.isArray(resource))continue;
   const declared=manifest.rights||manifest.license||resource.rights||resource.license;
   if(declared&&rights(declared)?.license!==pd(m.contentsRightsType)?.license)continue;
   src=ndlImage(resource['@id']||resource.id);
   if(!src){const svc=Array.isArray(resource.service)?resource.service[0]:resource.service,id=svc?.['@id']||svc?.id;if(id)src=ndlImage(id.replace(/\/$/,'')+'/full/!640,640/0/default.jpg');}
  }
  const f=jpsCandidate(c,row,src);if(f)out.push(f);if(out.length>=2)break;
 }
 return out;
}
function metCandidate(c,row){
 const src=safe(row.primaryImageSmall,['images.metmuseum.org']),page=safe(row.objectURL,['www.metmuseum.org','metmuseum.org']);
 if(row.isPublicDomain!==true||!src||!/^\/CRDImages\//.test(src.pathname)||!page||!/^\/art\/collection\/search\/\d+/.test(page.pathname))return null;
 const title=str(row.title),where=[title,row.city,row.state,row.county,row.region,row.country,row.geographyType,row.culture,join(row.tags?.map(t=>t.term))].join(' ');
 return make(c,{source:'met',src:src.href,page:page.href,title,author:str(row.artistDisplayName),credit:'The Metropolitan Museum of Art',caption:str(row.objectName),date:str(row.objectDate),historicContext:'歴史資料',...pd('cc0')},where);
}
async function metSearch(c,get){
 const j=await get(query('https://collectionapi.metmuseum.org/public/collection/v1.1/search',{q:names(c)[1]||c.name,title:true,hasImages:true,limit:4}));
 if(!Array.isArray(j.objectIDs)&&j.total!==0)throw Error('Met unexpected response');
 const out=[];for(const id of (j.objectIDs||[]).slice(0,4)){if(!Number.isSafeInteger(id))continue;const f=metCandidate(c,await get('https://collectionapi.metmuseum.org/public/collection/v1/objects/'+id));if(f)out.push(f);if(out.length>=2)break;}return out;
}
function europeanaCandidate(c,row){
 if(row.type!=='IMAGE'||row.previewNoDistribute===true||list(row.rights).length!==1)return null;
 const license=rights(list(row.rights)[0]),src=list(row.edmIsShownBy).map(euImage).find(Boolean),id=str(row.id);
 if(!license||!src||!/^\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(id))return null;
 const title=join(row.title),caption=join(row.dcDescription);
 return make(c,{source:'europeana',src,page:'https://www.europeana.eu/item'+id,title,author:join(row.dcCreator),credit:join(row.dataProvider)||join(row.provider),caption,date:join(row.year),historicContext:'歴史資料',...license},[title,caption,join(row.country),join(row.edmPlaceLabel)].join(' '),list(row.edmPlaceLatitude)[0],list(row.edmPlaceLongitude)[0]);
}
async function europeanaSearch(c,get,key){
 const j=await get(query('https://api.europeana.eu/record/v2/search.json',{wskey:key,query:'"'+(names(c)[1]||c.name).replace(/"/g,'')+'"',qf:'TYPE:IMAGE',rows:8,profile:'standard'}));
 if(!Array.isArray(j.items))throw Error('Europeana unexpected response');
 return j.items.map(r=>europeanaCandidate(c,r)).filter(Boolean).slice(0,2);
}
async function openverseSearch(c,get,token,key){
 const j=await get(query('https://api.openverse.org/v1/images/',{q:(names(c)[1]||c.name)+' '+(c.group===3?String(c.place||'').split(',').slice(1).join(' '):c.place||c.area||''),source:'flickr',license:'by,by-sa,cc0,pdm',page_size:6}),{headers:{Authorization:'Bearer '+token}});
 if(!Array.isArray(j.results))throw Error('Openverse unexpected response');
 const out=[];
 for(const row of j.results.slice(0,6)){
  if(row.provider!=='flickr'||row.source!=='flickr'||row.mature===true||row.category&&row.category!=='photograph')continue;
  const page=safe(row.foreign_landing_url,['www.flickr.com','flickr.com']),src=safe(row.url,['live.staticflickr.com']),id=page?.pathname.match(/^\/photos\/[^/]+\/(\d+)\/?$/)?.[1];
  if(!id||!src||!new RegExp('^/\\d+/'+id+'_[a-z0-9]+(?:_[a-z0-9]+)?\\.jpe?g$','i').test(src.pathname)||!rights(row.license_url))continue;
  const info=await get(query('https://www.flickr.com/services/rest/',{method:'flickr.photos.getInfo',api_key:key,photo_id:id,format:'json',nojsoncallback:1}));
  // If upstream does not permit access, never bypass its restriction.
  if(info.stat!=='ok'||String(info.photo?.id)!==id||Number(info.photo?.visibility?.ispublic)!==1)continue;
  const p=info.photo,lic=await get(query('https://www.flickr.com/services/rest/',{method:'flickr.photos.licenses.getInfo',api_key:key,format:'json',nojsoncallback:1})),license=rights(lic.licenses?.license?.find(x=>String(x.id)===String(p.license))?.url);
  if(!license||license.license!==rights(row.license_url)?.license)continue;
  if(p.media&&p.media!=='photo'||String(p.server)!==src.pathname.split('/')[1]||!p.secret||!/^[a-f0-9]+$/i.test(p.secret))continue;
  const thumbnail='https://live.staticflickr.com/'+p.server+'/'+id+'_'+p.secret+'_z.jpg';
  const title=str(p.title?._content),caption=str(p.description?._content);
  const f=make(c,{source:'flickr',src:thumbnail,page:page.href,title,author:str(p.owner?.realname||p.owner?.username),credit:'Flickr / Openverse',caption,date:Number(p.dates?.takenunknown)===0?str(p.dates?.taken).slice(0,10):'',...license},[title,caption,join(p.tags?.tag?.map(t=>t.raw||t._content))].join(' '),p.location?.latitude,p.location?.longitude);
  if(f)out.push(f);if(out.length>=2)break;
 }
 return out;
}
function requester(fetcher,state,{now=Date.now,sleep=ms=>new Promise(r=>setTimeout(r,ms)),max=40}={}){
 const count=new Map(),next=new Map(),blocked=h=>Number(state[h]?.until)>now();
 async function get(value,opts={},image=false){
  const u=safe(value,image?IMAGE:[...API,...NDL]);if(!u)throw Error('Unapproved source');
  const h=u.hostname;if(blocked(h))throw Error('Provider cooldown');if((count.get(h)||0)>=max)throw Error('Provider budget');
  const wait=Math.max(0,(next.get(h)||0)-now());if(wait)await sleep(wait);if(blocked(h))throw Error('Provider cooldown');
  next.set(h,now()+1000);count.set(h,(count.get(h)||0)+1);
  const r=await fetcher(u.href,{...opts,redirect:'error',signal:AbortSignal.timeout(15000),headers:{'User-Agent':UA,Accept:image?'image/jpeg,image/png,image/webp':'application/json',...opts.headers}});
  if([429,503,403].includes(r.status)){const raw=r.headers.get('retry-after'),sec=Number(raw),date=Date.parse(raw||'');state[h]={until:Math.max(now()+(r.status===403?21600000:1800000),raw&&Number.isFinite(sec)?now()+sec*1000:0,Number.isFinite(date)?date:0)};throw Error('Provider HTTP '+r.status);}
  if(!r.ok)throw Error('Provider HTTP '+r.status);
  const limit=image?900000:3000000;if(Number(r.headers.get('content-length'))>limit)throw Error('Provider response too large');
  const reader=r.body?.getReader(),chunks=[];let size=0;
  if(reader){try{for(;;){const x=await reader.read();if(x.done)break;size+=x.value.byteLength;if(size>limit)throw Error('Provider response too large');chunks.push(Buffer.from(x.value));}}finally{try{await reader.cancel();}catch{}try{reader.releaseLock();}catch{}}}
  else{const b=Buffer.from(await r.arrayBuffer());if(b.length>limit)throw Error('Provider response too large');chunks.push(b);}
  const b=Buffer.concat(chunks);if(!image)return JSON.parse(b.toString('utf8'));
  const mime=(r.headers.get('content-type')||'').split(';')[0].trim(),valid=mime==='image/jpeg'&&b[0]===255&&b[1]===216&&b[2]===255||mime==='image/png'&&b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))||mime==='image/webp'&&b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP';
  if(!valid||b.length<16)throw Error('Invalid image response');return 'data:'+mime+';base64,'+b.toString('base64');
 }
 return {get,blocked};
}
async function collectAlternativeProviders({targets,identity,covered,add,state,flush,fetcher,env={},log=()=>{}}){
 state.providerHostPauses=state.providerHostPauses||{};state.providerAttempts=state.providerAttempts||{};
 const net=requester(fetcher,state.providerHostPauses),plans=[
  {id:'japan-search-ndl',host:'jpsearch.go.jp',limit:12,filter:c=>c.group!==3,run:japanSearch},
  {id:'met',host:'collectionapi.metmuseum.org',limit:8,filter:c=>[1,2,3].includes(c.group),run:metSearch},
  ...(env.EUROPEANA_API_KEY?[{id:'europeana',host:'api.europeana.eu',limit:8,filter:c=>c.group===3,run:(c,r)=>europeanaSearch(c,r,env.EUROPEANA_API_KEY)}]:[]),
  ...(env.OPENVERSE_ACCESS_TOKEN&&env.FLICKR_API_KEY?[{id:'openverse-flickr',host:'api.openverse.org',limit:6,filter:c=>[1,2,3].includes(c.group),run:(c,r)=>openverseSearch(c,r,env.OPENVERSE_ACCESS_TOKEN,env.FLICKR_API_KEY)}]:[])
 ];
 const work=async p=>{
  const attempts=state.providerAttempts[p.id]||={};let queried=0,saved=0;
  const now=Date.now(),queue=targets.filter(c=>p.filter(c)&&(!attempts[identity(c)]||now-attempts[identity(c)]>=7*86400000)).sort((a,b)=>Number(covered.has(identity(a)))-Number(covered.has(identity(b)))||Number(a.group>3)-Number(b.group>3)||(attempts[identity(a)]||0)-(attempts[identity(b)]||0)).slice(0,p.limit);
  for(const c of queue){if(net.blocked(p.host))break;const id=identity(c);attempts[id]=Date.now();
   try{const rows=await p.run(c,(u,o)=>net.get(u,o));queried++;for(const f of rows){try{const data=await net.get(f.src,{},true);if(await add(c,{...f,data}))saved++;}catch(e){log(p.id+' image: '+String(e.message).replace(/https?:\/\/\S+/g,'[URL]').slice(0,90));if(/cooldown|HTTP (403|429|503)|budget/i.test(e.message))delete attempts[id];}}}
   catch(e){log(p.id+' query: '+String(e.message).replace(/https?:\/\/\S+/g,'[URL]').slice(0,90));if(/cooldown|HTTP (403|429|503)|budget/i.test(e.message)){delete attempts[id];break;}}
   finally{flush();}
  }return {id:p.id,queried,saved};
 };
 const results=await Promise.allSettled(plans.map(work));flush();return results.map((r,i)=>r.status==='fulfilled'?r.value:{id:plans[i].id,error:String(r.reason?.message||r.reason).slice(0,120)});
}
module.exports={rights,titleMatch,locationMatch,jpsCandidate,metCandidate,europeanaCandidate,requester,collectAlternativeProviders};
