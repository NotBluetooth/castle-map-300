/* Original Sengoku game prototype; historical source data remain separate. */
const HISTORY=typeof module!=="undefined"&&module.exports?require("./history.js"):globalThis.SengokuHistory;
const SengokuEngine=(function engineFactory(graph,sea){
  "use strict";
  const VERSION=2, YEARS=[1560], SPECIAL=new Set(["hokkaido","ryukyu"]);
  const pair=(a,b)=>[a,b].sort().join("|");
  const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
  const policies={
    survey:{name:"検地の推進",cost:35,days:35,need:[],desc:"領地収入 +20%"},
    markets:{name:"商業の振興",cost:45,days:50,need:["survey"],desc:"領地収入 +25%"},
    training:{name:"軍制の整備",cost:40,days:40,need:[],desc:"軍勢の戦闘力 +15%"},
    arsenal:{name:"軍需生産の整備",cost:55,days:55,need:["training"],desc:"募兵費用を削減"},
    roads:{name:"街道の整備",cost:40,days:45,need:["survey"],desc:"移動・補給改善"},
    diplomacy:{name:"外交機構の整備",cost:35,days:35,need:[],desc:"同盟の成立条件を緩和"}
  };
  function buildMap(geo,model,history){
    if(geo.width!==1100||geo.height!==909||Object.keys(geo.paths).length!==70||model.from!==1467||model.to!==1615)throw Error("地図資料の形式が異なります");
    const regions={},edges={}; 
    for(const [id,p] of Object.entries(geo.paths)){
      if(SPECIAL.has(id))continue;
      if(typeof p.ja!=="string"||typeof p.d!=="string"||!/^[MLZmlz0-9,.\-\s]+$/.test(p.d))throw Error("境界データ不正");
      if(!model.timelines[id]?.length||model.timelines[id].some(([y,o],i,a)=>!Number.isInteger(y)||!model.names[o]||(i&&y<=a[i-1][0])))throw Error("年表不正 "+id);
      regions[id]={id,name:p.ja,neighbors:[]};
    }
    function parse(str,type){for(const row of str.split("\n")){const [a,bs]=row.split(":");for(const b of bs.split(",")){
      if(!regions[a]||!regions[b]||a===b)throw Error("接続不正 "+a+" "+b);
      const k=pair(a,b);if(!edges[k]){edges[k]=type;regions[a].neighbors.push(b);regions[b].neighbors.push(a);}
    }}}
    parse(graph,"land");parse(sea,"sea");
    if(Object.values(regions).some(r=>!r.neighbors.length))throw Error("孤立区画");
    const seen=new Set(),stack=[Object.keys(regions)[0]];while(stack.length){const r=stack.pop();if(seen.has(r))continue;seen.add(r);stack.push(...regions[r].neighbors)}
    if(seen.size!==68)throw Error("接続不全");
    return HISTORY.expand({regions,edges,model},geo,history);
  }
  function ownersAt(map,year){if(!YEARS.includes(year))throw Error("未対応年代");return Object.fromEntries(Object.keys(map.regions).map(id=>[id,map.model.timelines[id].filter(r=>r[0]<=year).at(-1)?.[1]||"x"]))}
  function audit(map,year){const own=ownersAt(map,year);return Object.entries(own).map(([id,owner])=>({id,name:map.regions[id].name,owner,label:map.model.names[owner],...map.evidence[id]}))}
  function choices(map,y){const counts={};for(const x of audit(map,y))if(x.status!=="未確定")counts[x.owner]=(counts[x.owner]||0)+1;return Object.entries(counts).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).map(([id,count])=>({id,count,name:map.model.names[id]}))}
  function create(map,year,player,seed=7321){
    if(!choices(map,year).some(x=>x.id===player))throw Error("選択できない勢力");
    const state={version:VERSION,year,player,day:0,seed:seed>>>0,nextArmy:1,regions:{},factions:{},armies:{},relations:{},events:[],finished:false};
    for(const a of audit(map,year)){
      const owner=a.owner;
      if(!state.factions[owner])state.factions[owner]={id:owner,name:a.label,proxy:false,capital:map.model.factions[owner].capital,allegiance:map.model.factions[owner].allegiance,historyNote:map.model.factions[owner].note,gold:90,food:100,authority:20,focus:[],project:null};
      state.regions[a.id]={owner,legalOwner:owner,initial:a.owner,fort:1,economy:1,build:null};
    }
    for(const f of Object.values(state.factions)){
      const lands=territories(state,f.id);f.gold+=lands.length*20;f.food+=lands.length*25;
      addArmy(state,f.id,f.capital,Math.min(8,2+lands.length),100);
    }
    for(const f of Object.values(state.factions))if(f.allegiance)setRelation(state,f.id,f.allegiance,"alliance");
    for(const [a,b] of [["takeda","hojo"],["takeda","imagawa"],["imagawa","hojo"]])setRelation(state,a,b,"alliance");
    setRelation(state,"uragami_masamune","uragami_munekage","war");
    log(state,"開始："+state.factions[player].name+"。1560年頃の勢力別領域はゲーム用近似。");
    return state;
  }
  function log(s,message){s.events.push({day:s.day,message});if(s.events.length>100)s.events.splice(0,s.events.length-100)}
  function rng(s){s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;return s.seed/4294967296}
  function territories(s,id){return Object.keys(s.regions).filter(r=>s.regions[r].owner===id)}
  function relation(s,a,b){return a===b?"self":s.relations[pair(a,b)]?.status||"peace"}
  function setRelation(s,a,b,status,until=0){s.relations[pair(a,b)]={status,until}}
  function addArmy(s,owner,region,size,morale){const id="a"+s.nextArmy++;s.armies[id]={id,owner,region,size,morale,order:null};return s.armies[id]}
  function faction(s,id){const f=s.factions[id];if(!f||!territories(s,id).length)throw Error("勢力が存在しません");return f}
  function getOwned(s,id,r){if(s.regions[r]?.owner!==id)throw Error("自領のみ操作できます");return s.regions[r]}
  function supply(map,s,owner){
    const f=s.factions[owner];if(!f||s.regions[f.capital]?.owner!==owner)return new Set();
    const seen=new Set(),q=[f.capital];while(q.length){const r=q.pop();if(seen.has(r))continue;seen.add(r);for(const n of map.regions[r].neighbors){if(s.regions[n].owner===owner&&!seen.has(n))q.push(n)}}
    return seen;
  }
  function order(map,s,owner,cmd){
    const f=faction(s,owner);const pay=(gold,food=0)=>{if(f.gold<gold||f.food<food)throw Error("資金・兵糧不足");f.gold-=gold;f.food-=food};
    switch(cmd.type){
      case "recruit":{getOwned(s,owner,cmd.region);const n=cmd.size??2;if(!Number.isInteger(n)||n<1||n>5)throw Error("募兵数不正");pay(n*(f.focus.includes("arsenal")?10:15),n*5);addArmy(s,owner,cmd.region,n,75);break}
      case "build":{const r=getOwned(s,owner,cmd.region);if(!["fort","economy"].includes(cmd.kind)||r.build||r[cmd.kind]>=5)throw Error("建設不可");pay(cmd.kind==="fort"?45:35);r.build={kind:cmd.kind,days:25};break}
      case "focus":{const p=policies[cmd.id];if(!p||f.project||f.focus.includes(cmd.id)||!p.need.every(n=>f.focus.includes(n)))throw Error("方針の条件を満たしていません");pay(p.cost);f.project={id:cmd.id,days:p.days};break}
      case "war":{const t=faction(s,cmd.target);if(t.id===owner||relation(s,owner,t.id)!=="peace")throw Error("宣戦不可");if(f.authority<10)throw Error("権威不足");f.authority-=10;setRelation(s,owner,t.id,"war");log(s,f.name+" と "+t.name+" が開戦");break}
      case "ally":{const t=faction(s,cmd.target);if(t.id===owner||t.proxy||relation(s,owner,t.id)!=="peace")throw Error("同盟不可");if(f.authority<5)throw Error("権威不足");f.authority-=5;const strength=territories(s,owner).length,other=territories(s,t.id).length;const threshold=f.focus.includes("diplomacy")?.8:.55;
        if(strength>=other*threshold||rng(s)<.15){setRelation(s,owner,t.id,"alliance");log(s,f.name+" と "+t.name+" が同盟")}else log(s,t.name+" が同盟を拒否");break}
      case "peace":{const t=faction(s,cmd.target);if(relation(s,owner,t.id)!=="war")throw Error("交戦中ではありません");const military=x=>Object.values(s.armies).filter(a=>a.owner===x).reduce((n,a)=>n+a.size,0);
        if(military(owner)>=military(t.id)*.65||t.food<20||rng(s)<.25){setRelation(s,owner,t.id,"truce",s.day+90);for(const r of Object.values(s.regions))if((r.owner===owner&&r.legalOwner===t.id)||(r.owner===t.id&&r.legalOwner===owner))r.legalOwner=r.owner;log(s,f.name+" と "+t.name+" が90日間の停戦（現支配地域を保持）")}else log(s,t.name+" が講和を拒否");break}
      case "breakAlliance":{const t=faction(s,cmd.target);if(relation(s,owner,t.id)!=="alliance")throw Error("同盟なし");setRelation(s,owner,t.id,"truce",s.day+30);if(f.allegiance===t.id)f.allegiance=null;if(t.allegiance===owner)t.allegiance=null;break}
      case "move":{const a=s.armies[cmd.army],r=s.regions[cmd.target];if(!a||a.owner!==owner||a.order||!r||!map.regions[a.region].neighbors.includes(cmd.target))throw Error("移動不可（隣接・待機中の軍勢のみ）");if(r.owner!==owner&&relation(s,owner,r.owner)!=="war")throw Error("自領または交戦中の領域へ移動できます");const sea=map.edges[pair(a.region,cmd.target)]==="sea";a.order={target:cmd.target,days:(sea?8:5)-(f.focus.includes("roads")?2:0)};break}
      case "cancel":{const a=s.armies[cmd.army];if(!a||a.owner!==owner||!a.order)throw Error("取消不可");a.order=null;break}
      default:throw Error("未知の命令");
    }
  }
  function resolve(map,s,a){
    const t=a.order.target,old=a.region;a.order=null;
    if(!s.armies[a.id])return;
    const r=s.regions[t];if(r.owner===a.owner){a.region=t;return}
    if(relation(s,a.owner,r.owner)!=="war")return;
    const f=s.factions[a.owner],defender=s.factions[r.owner],def=Object.values(s.armies).filter(x=>x.owner===r.owner&&x.region===t);
    const attack=a.size*(.4+a.morale/100)*(f.focus.includes("training")?1.15:1)*(supply(map,s,a.owner).has(old)?1:.65)*(0.85+rng(s)*.3);
    const defense=(1+def.reduce((n,x)=>n+x.size*(.4+x.morale/100),0))*(1+r.fort*.18)*(defender.focus.includes("training")?1.15:1);
    const win=attack>defense;
    a.size=Math.max(0,a.size-Math.max(1,Math.floor(defense/(win?4:2.8))));a.morale=clamp(a.morale-(win?12:30),0,100);
    for(const d of def){d.size=Math.max(0,d.size-Math.max(1,Math.floor(attack/(win?3.5:6)/Math.max(1,def.length))));d.morale=clamp(d.morale-(win?35:12),0,100);if(!d.size)delete s.armies[d.id]}
    if(!a.size)delete s.armies[a.id];
    if(win&&a.size){
      const prior=r.owner;r.owner=a.owner;r.build=null;a.region=t;
      for(const d of def){if(!s.armies[d.id])continue;const retreat=map.regions[t].neighbors.find(n=>s.regions[n].owner===prior);if(retreat){d.region=retreat;d.order=null}else delete s.armies[d.id]}
      const left=territories(s,prior);if(!left.length){for(const occupied of Object.values(s.regions))if(occupied.legalOwner===prior)occupied.legalOwner=occupied.owner;for(const v of Object.values(s.factions))if(v.allegiance===prior)v.allegiance=null;for(const d of Object.values(s.armies))if(d.owner===prior)delete s.armies[d.id];log(s,defender.name+" がゲーム上で滅亡")}else if(defender.capital===t)defender.capital=left[0];
      if(a.owner===s.player||prior===s.player)log(s,f.name+" が "+map.regions[t].name+" を占領");
    }else if(a.owner===s.player||r.owner===s.player)log(s,map.regions[t].name+"：攻撃側の進出失敗");
  }
  function ai(map,s,f){
    const lands=territories(s,f.id);if(!lands.length)return;
    const owned=Object.values(s.armies).filter(a=>a.owner===f.id);
    const tryOrder=c=>{try{order(map,s,f.id,c);return true}catch{return false}};
    if(owned.length<Math.min(5,1+Math.ceil(lands.length/2))&&f.gold>=45&&f.food>=30)tryOrder({type:"recruit",region:f.capital,size:3});
    if(!f.project&&f.gold>=60){const p=Object.keys(policies).find(id=>!f.focus.includes(id)&&policies[id].need.every(n=>f.focus.includes(n)));if(p)tryOrder({type:"focus",id:p})}
    if(f.gold>=130){const r=lands.find(id=>!s.regions[id].build&&s.regions[id].economy<3);if(r)tryOrder({type:"build",region:r,kind:"economy"})}
    if(f.proxy||s.day<20)return;
    const neighbors=[...new Set(lands.flatMap(r=>map.regions[r].neighbors.map(n=>s.regions[n].owner)))].filter(o=>o!==f.id);
    const power=o=>Object.values(s.armies).filter(a=>a.owner===o).reduce((n,a)=>n+a.size,0);
    if(!neighbors.some(o=>relation(s,f.id,o)==="war")&&f.authority>=10&&f.food>=50&&rng(s)<.28){const target=neighbors.filter(o=>relation(s,f.id,o)==="peace"&&power(f.id)>power(o)*1.35).sort((a,b)=>power(a)-power(b))[0];if(target)tryOrder({type:"war",target})}
    if(f.food<18){const enemy=neighbors.find(o=>relation(s,f.id,o)==="war");if(enemy)tryOrder({type:"peace",target:enemy})}
    for(const a of owned){if(a.order||a.size<2||a.morale<35)continue;const ns=map.regions[a.region].neighbors;const attack=ns.filter(n=>relation(s,f.id,s.regions[n].owner)==="war").sort((x,y)=>s.regions[x].fort-s.regions[y].fort)[0];if(attack&&f.food>15){tryOrder({type:"move",army:a.id,target:attack});continue}
      const border=ns.find(n=>s.regions[n].owner===f.id&&map.regions[n].neighbors.some(t=>relation(s,f.id,s.regions[t].owner)==="war"));if(border)tryOrder({type:"move",army:a.id,target:border});
    }
  }
  function tick(map,s){
    if(s.finished)return;
    s.day++;
    for(const r of Object.values(s.regions))if(r.build&&--r.build.days<=0){r[r.build.kind]++;r.build=null}
    for(const f of Object.values(s.factions)){
      const lands=territories(s,f.id);if(!lands.length)continue;
      if(f.project&&--f.project.days<=0){f.focus.push(f.project.id);if(f.id===s.player)log(s,policies[f.project.id].name+" 完了");f.project=null}
      if(s.day%10===0){const output=lands.reduce((n,r)=>n+s.regions[r].economy*(.65+.35*map.regions[r].weight),0);const boost=1+(f.focus.includes("survey")?.2:0)+(f.focus.includes("markets")?.25:0);f.gold=Math.min(100000,f.gold+Math.floor(output*8*boost));f.food=Math.min(100000,f.food+Math.floor(output*12));f.authority=Math.min(100,f.authority+2)}
    }
    for(const [k,v] of Object.entries(s.relations))if(v.status==="truce"&&v.until<=s.day)delete s.relations[k];
    const supplyCache=new Map();
    for(const a of Object.values(s.armies)){
      if(!s.armies[a.id])continue;
      const f=s.factions[a.owner];
      if(s.day%5===0){if(!supplyCache.has(a.owner))supplyCache.set(a.owner,supply(map,s,a.owner));const connected=supplyCache.get(a.owner).has(a.region);const cost=Math.ceil(a.size*(connected?.7:1.2));if(f.food>=cost&&connected){f.food-=cost;a.morale=Math.min(100,a.morale+4)}else{f.food=Math.max(0,f.food-cost);a.morale=Math.max(0,a.morale-10);if(a.morale===0)a.size--;if(a.size<=0){delete s.armies[a.id];continue}}}
      if(a.order&&--a.order.days<=0)resolve(map,s,a)
    }
    if(s.day%7===0)for(const f of Object.values(s.factions))if(f.id!==s.player)ai(map,s,f);
    const remaining=territories(s,s.player).length;
    if(remaining===0||remaining===Object.keys(map.regions).length){s.finished=true;log(s,remaining?"全区画を統一しました":"支配地域を喪失しました")}
  }
  function validate(map,s){
    if(!s||s.version!==VERSION||!YEARS.includes(s.year)||!Number.isInteger(s.day)||s.day<0||!Number.isInteger(s.seed)||s.seed<0||s.seed>4294967295||!Number.isInteger(s.nextArmy)||s.nextArmy<1||typeof s.finished!=="boolean"||!s.factions?.[s.player]||s.factions[s.player].proxy||Object.keys(s.regions||{}).length!==Object.keys(map.regions).length||!Array.isArray(s.events)||s.events.length>100)return false;
    const number=(x,min,max)=>Number.isFinite(x)&&x>=min&&x<=max;
    for(const [id,r] of Object.entries(s.regions)){if(!map.regions[id]||!s.factions[r.owner]||!s.factions[r.legalOwner]||!number(r.fort,1,5)||!number(r.economy,1,5)||r.build&&(!["fort","economy"].includes(r.build.kind)||!number(r.build.days,1,25)))return false}
    for(const [id,f] of Object.entries(s.factions)){if(f.id!==id||typeof f.name!=="string"||!map.regions[f.capital]||!number(f.gold,0,100000)||!number(f.food,0,100000)||!number(f.authority,0,100)||!Array.isArray(f.focus)||f.focus.some(p=>!policies[p])||f.project&&(!policies[f.project.id]||!number(f.project.days,1,100)))return false}
    for(const [id,a] of Object.entries(s.armies||{})){if(a.id!==id||!s.factions[a.owner]||s.regions[a.region]?.owner!==a.owner||!number(a.size,1,1000)||!number(a.morale,0,100)||a.order&&(!map.regions[a.region].neighbors.includes(a.order.target)||!number(a.order.days,1,8)))return false}
    for(const v of Object.values(s.relations||{}))if(!["war","alliance","truce"].includes(v.status)||!Number.isInteger(v.until))return false;
    return true;
  }
  return {VERSION,YEARS,policies,buildMap,audit,choices,create,order,tick,territories,relation,supply,validate}
})("mutsu:dewa,shimotsuke,hitachi\ndewa:echigo,kozuke\nechigo:etchu,shinano,kozuke\netchu:noto,kaga,hida,shinano\nnoto:kaga\nkaga:echizen,hida\nechizen:wakasa,omi,mino,hida\nwakasa:omi,tamba,tango\nshinano:hida,mino,mikawa,totomi,kai,musashi,kozuke\nkozuke:shimotsuke,musashi\nshimotsuke:hitachi,shimosa,musashi\nhitachi:shimosa\nmusashi:shimosa,sagami,kai\nshimosa:kazusa\nkazusa:awa-boso\nsagami:izu,suruga,kai\nkai:suruga\nizu:suruga\nsuruga:totomi\ntotomi:mikawa\nmikawa:owari,mino\nowari:mino\nmino:hida,omi,ise\nomi:yamashiro,iga,ise,tamba\nise:iga,shima,kii,yamato\niga:yamato,yamashiro\nshima:kii\nyamato:yamashiro,kawachi,kii\nyamashiro:settsu,kawachi,tamba\nkawachi:settsu,izumi,kii\nizumi:kii\nsettsu:tamba,harima\ntamba:tango,tajima,harima\ntango:tajima\ntajima:inaba,harima\nharima:inaba,mimasaka,bizen\ninaba:hoki,mimasaka\nhoki:izumo,mimasaka,bitchu\nizumo:iwami,bingo\niwami:bingo,aki,suo\nmimasaka:bizen,bitchu\nbizen:bitchu\nbitchu:bingo\nbingo:aki\naki:suo\nsuo:nagato\nawa-shikoku:sanuki,iyo,tosa\nsanuki:iyo\niyo:tosa\nchikuzen:buzen,chikugo,hizen\nchikugo:hizen,higo,bungo\nbuzen:bungo\nbungo:higo,hyuga\nhigo:hyuga,satsuma,osumi\nhyuga:osumi,satsuma\nsatsuma:osumi","echigo:sado\nizumo:oki\nnagato:buzen\nsuo:bungo\nchikuzen:iki\niki:tsushima\nhizen:iki\nhizen:higo\nsanuki:bizen\niyo:aki\nawa-shikoku:kii,awaji\nawaji:settsu,harima\nowari:ise\nawa-boso:sagami");
if(typeof module!=="undefined"&&module.exports)module.exports=SengokuEngine;else globalThis.SengokuEngine=SengokuEngine;
