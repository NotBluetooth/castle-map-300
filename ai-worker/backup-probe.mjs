import {chromium} from 'playwright-core';
const browser=await chromium.launch({headless:true,executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
try{
 const page=await browser.newPage();await page.route('https://notbluetooth.github.io/castle-map-300/diagnostic-test',r=>r.fulfill({status:200,contentType:'text/html',body:'<!doctype html><title>Endpoint diagnostic</title>'}));
 await page.goto('https://notbluetooth.github.io/castle-map-300/diagnostic-test');
 const catalog=await page.evaluate(async()=>{const r=await fetch('https://ai-gateway.kilo.ai/api/v1/models',{credentials:'omit',signal:AbortSignal.timeout(15000)});const j=await r.json();return {status:r.status,models:(j.data||[]).filter(x=>x.id.startsWith('nvidia/')&&x.id.endsWith(':free')).map(x=>({id:x.id,pricing:x.pricing,context_length:x.context_length,top_provider:x.top_provider}))};});
 console.log('KILO_CATALOG',JSON.stringify(catalog));
 const model='nvidia/nemotron-3-ultra-550b-a55b:free';
 if(!catalog.models.some(x=>x.id===model&&Number(x.pricing?.prompt)===0&&Number(x.pricing?.completion)===0))throw Error('Approved zero-price model unavailable');
 const result=await page.evaluate(async model=>{const r=await fetch('https://ai-gateway.kilo.ai/api/v1/chat/completions',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',body:JSON.stringify({model,messages:[{role:'system',content:'日本語で簡潔なJSONのみを返す。'},{role:'user',content:'公開情報についてのテストです。小田原城の都道府県は？ {"answer":"...","plan":null} の形式で回答。'}],max_tokens:1024,temperature:0.1}),signal:AbortSignal.timeout(55000)});const raw=await r.text();let j={};try{j=JSON.parse(raw)}catch{}return {status:r.status,model:j.model,content:j.choices?.[0]?.message?.content,error:r.ok?'':raw.slice(0,500)}},model);
 console.log('KILO_LIVE',JSON.stringify(result));
 if(result.status!==200||!result.content)process.exitCode=1;
}finally{await browser.close()}
