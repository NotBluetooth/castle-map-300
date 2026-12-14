'use strict';
(()=>{
const $=id=>document.getElementById(id),KEY='castle.startup-update.auto.v2';let version='',dismissed='',busy=false,lastCheck=-Infinity,latest='',lastOK=0,enabled=true,ready=false,retry=30000,activeController=null;
const valid=v=>typeof v==='string'&&/^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(v);
function newer(a,b){if(!valid(a)||!valid(b))return false;const x=a.split('.').map(Number),y=b.split('.').map(Number);for(let i=0;i<3;i++)if(x[i]!==y[i])return x[i]>y[i];return false;}
let bootReport=false;
window.addEventListener('error',event=>{if(bootReport||window.CASTLE_BOOT_READY)return;const source=event.filename||event.target?.src;if(typeof source!=='string')return;let path;try{const u=new URL(source,location.href);if(u.origin!==location.origin)return;path=u.pathname;}catch{return}if(!/\/(?:app|data)\.js$/.test(path))return;const v=document.querySelector('meta[name=castle-version]')?.content,worker=navigator.serviceWorker?.controller;if(!valid(v)||!worker)return;bootReport=true;const ch=new MessageChannel(),timer=setTimeout(()=>ch.port1.close(),60000);ch.port1.onmessage=e=>{clearTimeout(timer);ch.port1.close();if(e.data?.ok&&e.data.version!==v&&!window.CASTLE_BOOT_READY)location.replace(new URL('./',location.href).href);};try{worker.postMessage({type:'CASTLE_BOOT_FAILED',version:v},[ch.port2]);}catch{clearTimeout(timer);ch.port1.close()}},true);
// The release manifest is small. Information packs retain their separate Wi-Fi preference.
function autoAllowed(nav=navigator,on=enabled){return on!==false&&nav.onLine!==false}
function status(t){const x=$('startup-update-status');if(x)x.textContent=t+(lastOK?' ／ 最終成功：'+new Date(lastOK).toLocaleString('ja-JP'):'')}
function display(){const root=$('startup-update');if(!root)return;const show=newer(latest,version)&&dismissed!==latest;root.hidden=!show;if(show){$('startup-update-title').textContent='更新できます';$('startup-update-message').textContent='Ver.'+version+' → Ver.'+latest+''}}
async function check(force=false,manual=false){
 if(busy)return false;
 if(!isSecureContext||location.protocol==='file:'){status('公開HTTPS版で確認できます。');return false}
 if(navigator.onLine===false){status('オフライン：通信回復時に再確認');return false}
 if(!manual&&(!autoAllowed()||document.hidden)){if(!enabled)status('自動確認はオフ');return false}
 if(!force&&Date.now()-lastCheck<retry)return false;
 lastCheck=Date.now();busy=true;status('新版を確認中…');
 const ctrl=new AbortController();activeController=ctrl;const timer=setTimeout(()=>ctrl.abort(),8000);
 try{
  const u=new URL('version.json',location.href);u.searchParams.set('check',String(Date.now()));
  const r=await fetch(u,{cache:'no-store',credentials:'same-origin',redirect:'error',signal:ctrl.signal});
  if(!r.ok)throw Error('manifest');const j=await r.json();
  if(!valid(j.version)||!Array.isArray(j.files)||!j.files.includes('./index.html')||!j.assets||!j.assets['index.html']?.sha256)throw Error('invalid manifest');
  latest=j.version;lastOK=Date.now();retry=60000;
  if(manual)dismissed='';
  display();
  status(newer(latest,version)?'新版 Ver.'+latest+' があります':latest===version?'最新バージョンです（Ver.'+version+'）':'公開版の反映状況を確認してください');
  return true;
 }catch(e){retry=30000;status('確認できません。現在の版を使えます。');return false}
 finally{busy=false;clearTimeout(timer);if(activeController===ctrl)activeController=null}
}
function init(v){if(ready)return;ready=true;version=v;try{enabled=localStorage.getItem(KEY)!=='off'}catch{}
 const toggle=$('startup-update-auto');if(toggle){toggle.checked=enabled;toggle.onchange=()=>{enabled=toggle.checked;try{localStorage.setItem(KEY,enabled?'on':'off')}catch{}if(enabled)check(true);else status('自動確認はオフ')}}
 const local=$('version-display');if(local)local.textContent='Ver.'+version;
 const go=$('startup-update-go');if(go)go.onclick=e=>{
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  if(navigator.onLine===false){e.preventDefault();status('オフライン：更新できません。');$('startup-update-message').textContent='通信できる場所で更新してください。';return;}
  // The actual href remains usable even if this script failed to initialize.
  window.dispatchEvent(new CustomEvent('castle-prepare-app-update'));
 };
 const later=$('startup-update-later');if(later)later.onclick=()=>{dismissed=latest;display();status('Ver.'+latest+' はあとで更新できます。')};
 const manual=$('startup-update-recheck');if(manual)manual.onclick=()=>check(true,true);
 window.addEventListener('online',()=>check(true));window.addEventListener('pageshow',()=>check());window.addEventListener('focus',()=>check());document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()});
 window.addEventListener('offline',()=>{activeController?.abort();status('オフライン：通信回復時に再確認')});
 // No polling while backgrounded; resume/focus and online events cover returning users.
 check(true);window.setInterval(()=>check(),180000);
 if(!enabled)status('自動確認はオフ');
}
window.CASTLE_STARTUP_UPDATE={init,check,newer,autoAllowed};
})();
