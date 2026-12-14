import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {extname,resolve} from 'node:path';
import {chromium} from 'playwright-core';
const origin='https://notbluetooth.github.io',base=origin+'/castle-map-300/';
const manifest=JSON.parse(await readFile('version.json','utf8'));
try{
 const live=await fetch(base+'version.json?diagnostic='+Date.now(),{cache:'no-store',signal:AbortSignal.timeout(15000)});
 console.log('Public manifest',live.status,live.ok?(await live.json()).version:'unavailable','candidate',manifest.version);
}catch(e){console.log('Public manifest unavailable',e.message);}
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png'};
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
try{
 const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'}),page=await context.newPage(),network=[],errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.log('Page error',e.message);});
 page.on('response',r=>{const host=new URL(r.url()).hostname;if(host==='mcp.exa.ai'||host.endsWith('.ovh.net')){network.push([host,r.status()]);console.log('Provider response',host,r.status());}});
 page.on('requestfailed',r=>{const host=new URL(r.url()).hostname;if(host==='mcp.exa.ai'||host.endsWith('.ovh.net'))console.log('Provider request failed',host,r.failure()?.errorText);});
 // Serve the candidate assets at the genuine application origin, without intercepting either AI or search service.
 await page.route(base+'**',async route=>{try{const u=new URL(route.request().url()),file=decodeURIComponent(u.pathname.slice('/castle-map-300/'.length))||'index.html';if(file.includes('..'))throw Error('path');const body=await readFile(resolve(file));return route.fulfill({status:200,body,contentType:mime[extname(file)]||'application/octet-stream'});}catch{return route.fulfill({status:404,body:'Not found'});}});
 await page.addInitScript(()=>{localStorage.setItem('castle.experience.v1','intermediate');});
 page.on('dialog',d=>d.accept());
 await page.goto(base,{waitUntil:'domcontentloaded',timeout:45000});
 const experience=page.locator('#experience-dialog[open] button[data-experience="intermediate"]');if(await experience.count())await experience.click();
 await page.locator('#primary-ai').click({timeout:30000});
 await page.locator('#ai-trip-input').fill('小田原城の現在の開館時間と休館日を公式サイトで確認して、出典をつけて簡潔に教えて。');
 await page.locator('#ai-trip-send').click();
 await page.locator('#ai-trip-progress').waitFor({state:'visible'});
 await page.locator('#ai-trip-progress').waitFor({state:'hidden',timeout:200000});
 const result=await page.locator('#ai-trip-messages').innerText(),failure=await page.locator('#ai-trip-research').innerText();
 console.log('Answer UI:',result.slice(-1800));console.log('Failure UI:',failure.slice(0,500));
 assert.ok(network.some(([h,s])=>h==='mcp.exa.ai'&&s===200),'Real Exa response absent');
 assert.ok(network.some(([h,s])=>h.endsWith('.ovh.net')&&s===200),'Real model response absent');
 assert.ok(await page.locator('.ai-assistant').count(),'No real answer rendered in browser');
 assert.ok(await page.locator('.ai-assistant .ai-sources a').count(),'No fresh source links rendered');
 assert.ok(await page.locator('#ai-trip-send').isEnabled(),'Send stayed locked');
 assert.equal(errors.filter(e=>/CASTLE_AI|ai-trip|Cannot read properties of null/.test(e)).length,0);
 console.log('Real-browser live AI + Exa at public origin PASS',manifest.version);
 // Verify the backup with a single small, anonymous request; no credentials or user data.
 const backup=await page.evaluate(async()=>{
  const response=await fetch('https://gpt-oss-20b.endpoints.kepler.ai.cloud.ovh.net/api/openai_compat/v1/chat/completions',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',body:JSON.stringify({model:'gpt-oss-20b',messages:[{role:'user',content:'Reply with the word OK.'}],max_tokens:128}),signal:AbortSignal.timeout(60000)});
  const raw=await response.text();let model='';try{model=JSON.parse(raw).model}catch{}return {status:response.status,model};
 });
 console.log('Backup endpoint live CORS test',backup);assert.equal(backup.status,200);assert.equal(backup.model,'gpt-oss-20b');
}finally{await browser.close();}
