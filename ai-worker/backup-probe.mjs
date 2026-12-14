import {chromium} from 'playwright-core';
const browser=await chromium.launch({headless:true,executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
try{
 const page=await browser.newPage();await page.route('https://notbluetooth.github.io/castle-map-300/diagnostic-test',r=>r.fulfill({status:200,contentType:'text/html',body:'<!doctype html><title>Endpoint diagnostic</title>'}));
 await page.goto('https://notbluetooth.github.io/castle-map-300/diagnostic-test');
 for(const model of ['gemma-4-26b-a4b','nemotron3-nano-30b','Mistral-Small-3.2-24B-Instruct-2506']){
  try{const r=await page.evaluate(async model=>{const r=await fetch('https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/chat/completions',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',body:JSON.stringify({model,messages:[{role:'user',content:'Reply with OK only.'}],max_tokens:256,temperature:0}),signal:AbortSignal.timeout(25000)});const text=await r.text();let data={};try{data=JSON.parse(text)}catch{}return {status:r.status,model:data.model,answer:data.choices?.[0]?.message?.content,error:r.ok?'':text.slice(0,250)};},model);console.log('BACKUP_PROBE',model,JSON.stringify(r));}catch(e){console.log('BACKUP_PROBE',model,String(e))}
 }
}finally{await browser.close()}
