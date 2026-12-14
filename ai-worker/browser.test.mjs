import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright-core';
const root=process.cwd(),manifest=JSON.parse(await readFile('version.json','utf8'));
for(const [p,m] of Object.entries(manifest.assets)){const b=await readFile(p);assert.equal(b.length,m.bytes,p+' bytes');assert.equal(createHash('sha256').update(b).digest('hex'),m.sha256,p+' SHA');}
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.webmanifest':'application/manifest+json'};
const server=createServer(async(req,res)=>{try{const p=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/+/,'')||'index.html';if(p.includes('..'))throw Error('path');const b=await readFile(resolve(root,p));res.writeHead(200,{'Content-Type':types[extname(p)]||'application/octet-stream','Cache-Control':'no-store'});res.end(b)}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
try{
 for(const viewport of [{width:320,height:640},{width:390,height:844},{width:1440,height:900}]){
  const context=await browser.newContext({viewport,serviceWorkers:'block'}),page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));let mode='normal';
  await page.addInitScript(()=>localStorage.setItem('castle.experience.v1','intermediate'));
  await page.route('**/*',async route=>{
   const req=route.request(),u=new URL(req.url());if(u.origin===base)return route.continue();
   const headers={'access-control-allow-origin':'*','access-control-allow-methods':'POST, OPTIONS','access-control-allow-headers':'*','access-control-expose-headers':'Mcp-Session-Id'};
   if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
   if(['gpt-oss-120b.endpoints.kepler.ai.cloud.ovh.net','gpt-oss-20b.endpoints.kepler.ai.cloud.ovh.net'].includes(u.hostname)){
    const b=req.postDataJSON();assert.ok(['gpt-oss-120b','gpt-oss-20b'].includes(b.model));
    const user=JSON.parse(b.messages[1].content),c=user.catalog.find(x=>x.name==='小田原城');if(mode==='no-context'){assert.equal(user.catalogueAvailable,false);return route.fulfill({status:200,headers,contentType:'application/json',body:JSON.stringify({model:b.model,choices:[{message:{content:JSON.stringify({answer:'訪問状況は未確認です [1]',plan:null})}}]})});}assert.ok(c,'local castle data');
    if(mode==='provider-error')return route.fulfill({status:429,headers,body:'rate limited'});
    if(mode==='slow'){await new Promise(r=>setTimeout(r,1800));return route.abort().catch(()=>{});}
    if(mode==='broken')return route.fulfill({status:200,headers,contentType:'application/json',body:JSON.stringify({model:b.model,choices:[{finish_reason:'length',message:{content:'{"answer":"小田原城の回答を復元しました [1]","plan":{"days":['}}]})});
    await new Promise(r=>setTimeout(r,300));
    return route.fulfill({status:200,headers,contentType:'application/json',body:JSON.stringify({model:b.model,choices:[{message:{content:JSON.stringify({answer:'小田原城の公式情報を確認したテスト回答 [1]',plan:{title:'小田原城日帰りテスト',summary:'見学候補',days:[{label:'1日目',date:'2026-12-17',items:[{time:'10:00',title:'小田原城',catalogId:c.id,sourceIds:[1],detail:'見学',mode:'walk'}]}]}})}}]})});
   }
   if(u.hostname==='mcp.exa.ai'){
    const b=req.postDataJSON();let result={};const id=b.id,official='https://odawaracastle.com/info/';
    if(b.method==='initialize')result={protocolVersion:'2025-06-18'};
    else if(b.method==='notifications/initialized')return route.fulfill({status:202,headers});
    else if(b.method==='tools/list')result={tools:[{name:'web_search_advanced_exa'}]};
    else if(b.params?.name==='web_search_advanced_exa'){assert.equal(b.params.arguments.maxAgeHours,0);result={content:[{type:'text',text:JSON.stringify({results:[{title:'小田原城 公式',url:official,text:'開館時間と入館料の公式案内。'.repeat(20),publishedDate:'2026-12-10'}]})}]};}
    return route.fulfill({status:200,headers,contentType:'application/json',body:JSON.stringify({jsonrpc:'2.0',id,result})});
   }
   return route.abort();
  });
  let consentPrompts=0;page.on('dialog',d=>{if(d.message().includes('調査用検索語をExa'))consentPrompts++;return d.accept();});
  await page.goto(base+'/index.html',{waitUntil:'domcontentloaded'});
  const experience=page.locator('#experience-dialog[open] button[data-experience="intermediate"]');
  if(await experience.count())await experience.click();
  await page.locator('#primary-ai').click({timeout:30000});
  assert.equal(await page.locator('#ai-trip-dialog').evaluate(x=>x.open),true);
  await page.locator('[data-ai-tab="conditions"]').click();await page.locator('#ai-trip-conditions').fill('公共交通と徒歩のみ');await page.locator('#ai-trip-save-conditions').click();
  if(viewport.width>1000)await page.evaluate(()=>sessionStorage.setItem('castle.ai.consent.anonymous.v1','yes'));
  await page.locator('[data-ai-tab="chat"]').click();await page.locator('#ai-trip-input').fill('小田原城へ日帰りで行きたい');await page.locator('#ai-trip-send').click();
  await page.locator('#ai-trip-progress').waitFor({state:'visible'});await page.locator('#ai-trip-progress-label').getByText('AIの回答を待っています').waitFor({timeout:10000});await page.getByText('小田原城の公式情報を確認したテスト回答 [1]').waitFor({timeout:20000});await page.locator('#ai-trip-progress').waitFor({state:'hidden'});
  assert.equal(consentPrompts,viewport.width>1000?0:1,'first consent or legacy migration');
  assert.equal(await page.locator('.ai-assistant .ai-sources').count(),1);assert.equal(await page.locator('.ai-assistant .ai-sources').evaluate(x=>x.open),false);assert.equal(await page.locator('.ai-assistant .ai-citation').getAttribute('href'),'https://odawaracastle.com/info/');
  assert.equal(await page.evaluate(()=>localStorage.getItem('castle.ai.consent.anonymous.v1')),'yes','durable consent');
  await page.locator('[data-ai-tab="plan"]').click();await page.getByText('小田原城日帰りテスト').waitFor();await page.locator('[data-ai-tab="map"]').click();await page.locator('#ai-trip-map svg').waitFor();
  const overflow=await page.locator('#ai-trip-dialog').evaluate(x=>x.scrollWidth>x.clientWidth+2);assert.equal(overflow,false);
  await page.locator('#primary-map').click();assert.equal(await page.locator('#ai-trip-dialog').evaluate(x=>x.open),false);
  await page.locator('#primary-ai').click();await page.locator('[data-ai-tab="conditions"]').click();assert.equal(await page.locator('#ai-trip-conditions').inputValue(),'公共交通と徒歩のみ');
  await page.evaluate(()=>sessionStorage.removeItem('castle.ai.consent.anonymous.v1'));
  await page.reload({waitUntil:'domcontentloaded'});
  await page.locator('#primary-ai').click();await page.locator('[data-ai-tab="chat"]').click();
  const prior=await page.locator('.ai-assistant').count();
  await page.locator('#ai-trip-input').fill('小田原城へのアクセスも確認して');await page.locator('#ai-trip-send').click();
  await page.waitForFunction(n=>document.querySelectorAll('.ai-assistant').length>n,prior,{timeout:20000});
  assert.equal(consentPrompts,viewport.width>1000?0:1,'no confirmation after reload without session storage');
  assert.equal(await page.locator('.ai-assistant .ai-sources').count(),2,'each answer retains its own sources');
  console.log('Persistent consent PASS',viewport);
  if(viewport.width===390){
   mode='broken';await page.locator('#ai-trip-input').fill('小田原城の予定を再確認');await page.locator('#ai-trip-send').click();
   await page.getByText('小田原城の回答を復元しました [1]').waitFor({timeout:20000});await page.locator('.ai-answer-note').waitFor();await page.locator('#ai-trip-progress').waitFor({state:'hidden'});
   await page.locator('[data-ai-tab="plan"]').click();await page.getByText('小田原城日帰りテスト').waitFor();await page.locator('[data-ai-tab="chat"]').click();
   mode='slow';await page.locator('#ai-trip-input').fill('小田原城の追加情報');await page.locator('#ai-trip-send').click();
   await page.locator('#ai-trip-progress-label').getByText('AIの回答を待っています').waitFor({timeout:10000});
   await page.getByText('今回取得した情報 1件').waitFor({timeout:10000});
   await page.locator('[data-ai-tab="plan"]').click();await page.locator('#ai-trip-stop').click();await page.locator('#ai-trip-progress').waitFor({state:'hidden'});
   await page.locator('[data-ai-tab="chat"]').click();assert.equal(await page.locator('#ai-trip-input').inputValue(),'小田原城の追加情報');assert.equal(await page.locator('#ai-trip-send').isEnabled(),true);
   await page.evaluate(()=>{const original=window.setTimeout;window.__aiTestOriginalTimeout=original;window.setTimeout=(fn,ms,...args)=>original(fn,ms===180000?700:ms,...args);});
   await page.locator('#ai-trip-send').click();
   await page.getByText('AIの応答が時間内に届きませんでした。もう一度送信できます。').waitFor({timeout:10000});
   await page.locator('#ai-trip-progress').waitFor({state:'hidden'});assert.equal(await page.locator('#ai-trip-send').isEnabled(),true);
   await page.evaluate(()=>{window.setTimeout=window.__aiTestOriginalTimeout;delete window.__aiTestOriginalTimeout;});
   console.log('AI recovery, persistent progress, cancellation and timeout PASS');
   mode='provider-error';await page.locator('#ai-trip-input').fill('小田原城の最新情報');await page.locator('#ai-trip-send').click();
   await page.locator('#ai-trip-research').getByText(/OVHcloud.*429/).waitFor({timeout:15000});
   await page.locator('.ai-research-message').getByText('Web調査結果（AI未応答）').waitFor();assert.ok(await page.locator('.ai-research-card a').count());
   await page.getByText('今回取得した情報 1件').waitFor();assert.equal(await page.locator('#ai-trip-send').isEnabled(),true);
   await page.reload({waitUntil:'domcontentloaded'});await page.locator('#primary-ai').click();assert.ok(await page.locator('.ai-research-message').count(),'research-only result survives reload');mode='normal';const beforeRetry=await page.locator('.ai-assistant').count();await page.locator('#ai-trip-input').fill('小田原城の最新情報');await page.locator('#ai-trip-send').click();
   await page.waitForFunction(n=>document.querySelectorAll('.ai-assistant').length>n,beforeRetry,{timeout:15000});await page.locator('#ai-trip-progress').waitFor({state:'hidden'});assert.equal(await page.locator('#ai-trip-research').isVisible(),false);
   mode='no-context';await page.evaluate(()=>{window.CASTLE_AI_CONTEXT=()=>{throw Error('synthetic catalogue failure');};});
   await page.locator('#ai-trip-input').fill('小田原城の訪問状況');await page.locator('#ai-trip-send').click();
   await page.getByText('訪問状況は未確認です [1]',{exact:true}).waitFor({timeout:15000});
   assert.equal(await page.locator('#ai-trip-send').isEnabled(),true);
   console.log('Provider 429, retry and catalogue failure recovery PASS');
  }
  assert.equal(errors.filter(x=>/CASTLE_AI|ai-trip|Cannot read properties of null|undefined is not an object/.test(x)).length,0,errors.join('\n'));
  console.log('Browser AI integration PASS',viewport,errors.length?'other page errors: '+errors.join('; '):'no JS errors');
  await context.close();
 }
}finally{await browser.close();server.close();}
