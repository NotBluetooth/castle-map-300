'use strict';
const mod=require('./castle-bgm.js');
const passed=(()=>{
const {MEDAL_TIERS,MEDAL_CUES,highestMedalTier}=mod;
let count=0;const check=(v,label)=>{if(!v)throw Error(label);count++};
check(MEDAL_TIERS.length===5,'five tiers');
check(highestMedalTier([])===null,'empty');
check(highestMedalTier([{tier:'gold'},{tier:'bronze'},{tier:'legend'}])==='legend','highest only');
check(highestMedalTier([{tier:'invalid'}])===null,'invalid tier');
check(highestMedalTier([{tier:'silver'},{tier:'silver'}])==='silver','duplicate awards');
let last=0;for(const tier of MEDAL_TIERS){const c=MEDAL_CUES[tier];check(c.length>last&&c.length<=6,'tier duration '+tier);last=c.length;check(c.notes.every(([m,delay,duration,amp])=>Number.isFinite(m)&&m>=40&&m<=100&&delay>=0&&duration>.02&&delay+duration<=c.length+.04&&amp>0&&amp<=.24),'valid notes '+tier)}
return count;})();
console.log('PASS: '+passed+' medal audio assertions');
