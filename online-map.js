'use strict';
/* Offline-only compatibility API; no tile requests or online map engine. */
(()=>{const $=id=>document.getElementById(id);function init(){const b=$('map-mode');if(b){b.removeAttribute('aria-pressed');b.onclick=()=>window.CASTLE_SAVE_CENTER?.open('save-center-maps')}const s=$('offline-first-map-state');if(s)s.textContent='端末内の地図を使用中';const t=$('online-map-status');if(t)t.textContent='オフライン地図専用。必要な地域を事前保存してください。';}window.CASTLE_ONLINE={init,draw(){},isActive:()=>false,networkAllowed:()=>false,getMode:()=> 'offline',offline(){}}})();
