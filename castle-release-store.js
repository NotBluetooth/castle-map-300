/* Immutable release content store. New manifests use references; old caches remain readable. */
(function(root){'use strict';
 const HASH=/^[a-f0-9]{64}$/,HEADER='X-Castle-Asset-Hash',LIMIT=20000000,MIN=32768,MAX=131072,MASK=65535;
 const gear=new Uint32Array(256);let seed=0x9e3779b9;for(let i=0;i<256;i++){seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;gear[i]=seed>>>0;}
 function spans(bytes){const out=[];let start=0,h=0;for(let i=0;i<bytes.length;i++){h=((h<<1)+gear[bytes[i]])>>>0;const n=i-start+1;if(n>=MIN&&((h&MASK)===0||n>=MAX)){out.push([start,i+1]);start=i+1;h=0;}}if(start<bytes.length)out.push([start,bytes.length]);return out;}
 const hash=async b=>Array.from(new Uint8Array(await root.crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
 function validChunks(a){if(a.chunks===undefined)return true;if(!Array.isArray(a.chunks)||!a.chunks.length||a.chunks.length>640)return false;let sum=0;for(const [i,c] of a.chunks.entries()){if(!c||!Number.isSafeInteger(c.bytes)||c.bytes<1||c.bytes>MAX||i<a.chunks.length-1&&c.bytes<MIN||!HASH.test(c.sha256||''))return false;sum+=c.bytes;}return sum===a.bytes;}
 async function chunks(bytes){const out=[];for(const [s,e] of spans(bytes))out.push({bytes:e-s,sha256:await hash(bytes.subarray(s,e))});return out;}
 function safeMeta(a){return a&&Number.isSafeInteger(a.bytes)&&a.bytes>0&&a.bytes<=LIMIT&&HASH.test(a.sha256||'')&&validChunks(a);}
 function cleanHeaders(h){const result=new Headers(h||{});for(const k of [HEADER,'Content-Encoding','Content-Length','Content-Range','Transfer-Encoding','ETag','Last-Modified','Vary','Set-Cookie'])result.delete(k);return result;}
 function response(bytes,headers){return new Response(bytes,{status:200,headers:cleanHeaders(headers)});}
 async function verified(r,a){if(!safeMeta(a)||!r||!r.ok||r.status!==200||r.type==='opaque'||r.headers.has(HEADER))return null;const b=await r.clone().arrayBuffer();return b.byteLength===a.bytes&&await hash(b)===a.sha256?r:null;}
 function makeStore(base,storage=root.caches){
  const scope=new URL(base).href,prefix='shiro-archive:'+scope+':',name=prefix+'release-content-v1',contentKey=h=>new URL('__castle_release_content__/'+h,scope).href;
  const shared=()=>storage.open(name);
  async function byHash(a){if(!safeMeta(a))return null;const c=await shared();return verified(await c.match(contentKey(a.sha256)),a);}
  // All references are authenticated against the enclosing version manifest before resolution.
  async function read(cache,key,a){const r=await cache.match(key);if(!r)return null;const h=r.headers.get(HEADER);if(h===null)return verified(r,a);if(!safeMeta(a)||h!==a.sha256)return null;const source=await byHash(a);if(!source)return null;return response(await source.arrayBuffer(),r.headers);}
  async function write(cache,key,r,a,dedup=true){
   if(!await verified(r,a))throw Error('File integrity mismatch');
   if(!dedup){await cache.put(key,r.clone());return;}
   const c=await shared(),k=contentKey(a.sha256);
   // Concurrent identical writes are harmless: all candidates are verified and immutable.
   if(!await verified(await c.match(k),a)){await c.put(k,r.clone());if(!await verified(await c.match(k),a))throw Error('Shared cache verification failed');}
   const h=cleanHeaders(r.headers),path=new URL(key).pathname;if(path.endsWith('.js'))h.set('Content-Type','text/javascript; charset=utf-8');else if(path.endsWith('.css'))h.set('Content-Type','text/css; charset=utf-8');else if(path.endsWith('.html')||path.endsWith('/'))h.set('Content-Type','text/html; charset=utf-8');else if(path.endsWith('.json'))h.set('Content-Type','application/json; charset=utf-8');else if(path.endsWith('.png'))h.set('Content-Type','image/png');else if(path.endsWith('.webmanifest'))h.set('Content-Type','application/manifest+json');h.set(HEADER,a.sha256);await cache.put(key,new Response('',{status:200,headers:h}));
   const pointer=await cache.match(key);if(pointer?.headers.get(HEADER)!==a.sha256)throw Error('Release reference missing');
  }
  return {name,contentKey,byHash,read,write};
 }
 // Reuse old content-defined chunks only if hashes match. A server that ignores Range
 // may return the full file; accept it only after the full release hash is verified.
 async function delta(old,a,fetchRange,{signal,maxRequests=8}={}){
  if(!safeMeta(a)||!a.chunks||!old||!old.ok)return null;
  const before=new Uint8Array(await old.clone().arrayBuffer());if(before.length>LIMIT||!before.length)return null;
  const known=new Map();for(const [s,e] of spans(before)){const p=before.subarray(s,e);known.set(await hash(p),p);}
  let reused=0,missing=0;for(const c of a.chunks){if(known.get(c.sha256)?.length===c.bytes)reused+=c.bytes;else missing++;}
  if(reused<a.bytes*.25||missing>maxRequests)return null;
  const out=new Uint8Array(a.bytes);let offset=0,headers=old.headers,network=0;
  for(const c of a.chunks){if(signal?.aborted)throw Error('Cancelled');let bytes=known.get(c.sha256);
   if(bytes?.length!==c.bytes){
    const r=await fetchRange(offset,offset+c.bytes-1,a.bytes);if(!r)return null;
    if(r.status===200){const full=await verified(r,a);return full?{response:full,reused:0,network:a.bytes,rangeSupported:false}:null;}
    if(r.status!==206||r.headers.get('Content-Range')!=='bytes '+offset+'-'+(offset+c.bytes-1)+'/'+a.bytes)return null;
    bytes=new Uint8Array(await r.arrayBuffer());if(bytes.length!==c.bytes||await hash(bytes)!==c.sha256)return null;network+=bytes.length;headers=r.headers;
   }
   out.set(bytes,offset);offset+=c.bytes;
  }
  const result=response(out,headers);return await verified(result,a)?{response:result,reused,network,rangeSupported:true}:null;
 }
 const api={hash,spans,chunks,validChunks,verified,makeStore,delta,HEADER,cleanHeaders};
 if(typeof module==='object'&&module.exports)module.exports=api;else root.CASTLE_RELEASE_STORE=api;
})(globalThis);
