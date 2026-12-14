'use strict';
importScripts('castle-data-engine.js');
self.onmessage=async e=>{const x=e.data;if(!x||!Number.isSafeInteger(x.id))return;try{const value=await self.CASTLE_DATA_ENGINE.task(x.kind,x.payload);self.postMessage({id:x.id,ok:true,value},x.kind==='photo'?[value.bytes.buffer]:[]);}catch(err){self.postMessage({id:x.id,ok:false,error:String(err?.message||err).slice(0,160)});}};
