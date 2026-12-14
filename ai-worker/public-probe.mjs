import {chromium} from 'playwright-core';
const base='https://notbluetooth.github.io/castle-map-300/';
const r=await fetch(base+'version.json?check='+Date.now(),{cache:'no-store',signal:AbortSignal.timeout(15000)});
console.log('LIVE_MANIFEST',r.status,(await r.json()).version);
const browser=await chromium.launch({headless:true,executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
try{
 const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'}),page=await context.newPage();
 page.on('pageerror',e=>console.log('LIVE_JS_ERROR',e.message));page.on('requestfailed',r=>console.log('LIVE_NETWORK_FAILURE',new URL(r.url()).hostname,r.failure()?.errorText));page.on('response',r=>{if(/ovh.net|mcp.exa.ai/.test(r.url()))console.log('LIVE_RESPONSE',new URL(r.url()).hostname,r.status());});
 await page.addInitScript(()=>localStorage.setItem('castle.experience.v1','intermediate'));
 page.on('dialog',d=>d.accept());
 await page.goto(base+'?check='+Date.now(),{waitUntil:'domcontentloaded',timeout:45000});
 const e=page.locator('#experience-dialog[open] button[data-experience="intermediate"]');if(await e.count())await e.click();
 console.log('LIVE_HTML_VERSION',await page.locator('meta[name="castle-version"]').getAttribute('content'));
 await page.locator('#primary-ai').click({timeout:30000});
 await page.locator('#ai-trip-input').fill('小田原城の現在の開館時間を公式情報で確認して。');
 await page.locator('#ai-trip-send').click();
 const p=page.locator('#ai-trip-progress');
 for(let i=0;i<20;i++){await page.waitForTimeout(5000);console.log('LIVE_STAGE',await page.locator('#ai-trip-progress-label').textContent(),await page.locator('#ai-trip-status').textContent());if(!await p.isVisible())break;}
 console.log('LIVE_ANSWER', (await page.locator('#ai-trip-messages').innerText()).slice(-1200));
 console.log('LIVE_ERROR',await page.locator('#ai-trip-research').count()?await page.locator('#ai-trip-research').innerText():'no research area');
 console.log('LIVE_SEND_ENABLED',await page.locator('#ai-trip-send').isEnabled());
 if(!await page.locator('.ai-assistant').count())process.exitCode=1;
}finally{await browser.close();}
