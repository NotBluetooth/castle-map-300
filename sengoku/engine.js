/* Original Sengoku game prototype; historical source data remain separate. */
const HISTORY=typeof module!=="undefined"&&module.exports?require("./history.js"):globalThis.SengokuHistory;
const SengokuEngine=(function engineFactory(graph,sea){
  "use strict";
  const VERSION=3, YEARS=[1560], SPECIAL=new Set(["hokkaido","ryukyu"]);
  const pair=(a,b)=>[a,b].sort().join("|");
  const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
  const policies={
    survey:{name:"検地の推進",cost:35,days:35,need:[],desc:"領地収入 +20%"},
    markets:{name:"商業の振興",cost:45,days:50,need:["survey"],desc:"領地収入 +25%"},
    training:{name:"軍制の整備",cost:40,days:40,need:[],desc:"軍勢の戦闘力 +15%"},
    arsenal:{name:"軍需生産の整備",cost:55,days:55,need:["training"],desc:"募兵費用を削減"},
    roads:{name:"街道の整備",cost:40,days:45,need:["survey"],desc:"移動・補給改善"},
    diplomacy:{name:"外交機構の整備",cost:35,days:35,need:[],desc:"同盟の成立条件を緩和"},
    oda_trade:{name:"商業都市との連携",cost:55,days:45,need:["markets"],house:"oda",desc:"装備生産 +1、収入 +15%"},
    takeda_force:{name:"家臣団の軍制整備",cost:55,days:45,need:["training"],house:"takeda",desc:"戦闘力 +10%"},
    hojo_castles:{name:"支城網の強化",cost:55,days:45,need:["roads"],house:"hojo",desc:"守備力 +15%"},
    mori_trade:{name:"瀬戸内の交易",cost:55,days:45,need:["markets"],house:"mori",desc:"収入 +15%、兵糧生産 +15%"},
    uesugi_force:{name:"越後の軍役整備",cost:55,days:45,need:["training"],house:"uesugi",desc:"戦闘力 +10%"},
    shimazu_force:{name:"一族の軍制整備",cost:55,days:45,need:["training"],house:"shimazu",desc:"戦闘力 +10%"},
    infrastructure:{name:"領国の基盤整備",cost:65,days:60,need:["roads","markets"],desc:"兵糧生産 +20%"},
    reserve:{name:"予備役制度",cost:45,days:45,need:["training"],desc:"動員可能兵力の回復 +2"}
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
    const state={version:VERSION,year,player,day:0,seed:seed>>>0,nextArmy:1,regions:{},factions:{},armies:{},relations:{},events:[],finished:false,outcome:null};
    for(const a of audit(map,year)){
      const owner=a.owner;
      if(!state.factions[owner])state.factions[owner]={id:owner,name:a.label,proxy:false,capital:map.model.factions[owner].capital,allegiance:map.model.factions[owner].allegiance,historyNote:map.model.factions[owner].note,gold:90,food:100,authority:20,equipment:20,manpower:12,production:"balanced",focus:[],project:null};
      state.regions[a.id]={owner,legalOwner:owner,initial:a.owner,fort:1,economy:1,workshop:1,build:null};
    }
    for(const f of Object.values(state.factions)){
      const lands=territories(state,f.id);f.gold+=lands.length*20;f.food+=lands.length*25;f.equipment+=lands.length*4;f.manpower+=lands.length*3;
      addArmy(state,f.id,f.capital,Math.min(8,2+lands.length),100);
    }
    for(const f of Object.values(state.factions))if(f.allegiance)setRelation(state,f.id,f.allegiance,"alliance");
    for(const [a,b] of [["takeda","hojo"],["takeda","imagawa"],["imagawa","hojo"]])setRelation(state,a,b,"alliance");
    setRelation(state,"uragami_masamune","uragami_munekage","war");setRelation(state,"yuri_oi","yuri_takizawa","war");
    log(state,"開始："+state.factions[player].name+"。1560年頃の勢力別領域はゲーム用近似。");
    return state;
  }
  function log(s,message){s.events.push({day:s.day,message});if(s.events.length>100)s.events.splice(0,s.events.length-100)}
  function rng(s){s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;return s.seed/4294967296}
  function territories(s,id){return Object.keys(s.regions).filter(r=>s.regions[r].owner===id)}
  function relation(s,a,b){return a===b?"self":s.relations[pair(a,b)]?.status||"peace"}
  function setRelation(s,a,b,status,until=0){s.relations[pair(a,b)]={status,until}}
  function addArmy(s,owner,region,size,morale){const id="a"+s.nextArmy++;s.armies[id]={id,owner,region,size,morale,order:null,plan:null};return s.armies[id]}
  function faction(s,id){const f=s.factions[id];if(!f||!territories(s,id).length)throw Error("勢力が存在しません");return f}
  function getOwned(s,id,r){if(s.regions[r]?.owner!==id)throw Error("自領のみ操作できます");return s.regions[r]}
  function supply(map,s,owner){
    const f=s.factions[owner];if(!f||s.regions[f.capital]?.owner!==owner)return new Set();
    const seen=new Set(),q=[f.capital];while(q.length){const r=q.pop();if(seen.has(r))continue;seen.add(r);for(const n of map.regions[r].neighbors){if(s.regions[n].owner===owner&&!seen.has(n))q.push(n)}}
    return seen;
  }
  const eligible=(f,id)=>!!policies[id]&&(!policies[id].house||policies[id].house===f.id)&&!f.focus.includes(id)&&policies[id].need.every(p=>f.focus.includes(p));
  const active=(s,id)=>!!s.factions[id]&&territories(s,id).length>0;
  function subjects(s,id){const out=new Set([id]);let change=true;while(change){change=false;for(const f of Object.values(s.factions))if(f.allegiance&&out.has(f.allegiance)&&!out.has(f.id)&&active(s,f.id)){out.add(f.id);change=true}}return out}
  function route(map,s,owner,start,target){
    if(!map.regions[start]||!map.regions[target]||s.regions[start].owner!==owner)return null;
    const prev=new Map([[start,null]]),q=[start];
    for(let i=0;i<q.length;i++){const r=q[i];if(r===target){const path=[];let x=r;while(prev.get(x)!==null){path.push(x);x=prev.get(x)}return path.reverse()}
      for(const n of map.regions[r].neighbors){if(prev.has(n))continue;const other=s.regions[n].owner;if(other!==owner&&(n!==target||relation(s,owner,other)!=="war"))continue;prev.set(n,r);q.push(n)}
    }return null;
  }
  function setMove(map,s,a,target){const f=s.factions[a.owner],sea=map.edges[pair(a.region,target)]==="sea";a.order={target,days:(sea?8:5)-(f.focus.includes("roads")?2:0)}}
  function frontStep(map,s,a){
    if(a.order||a.morale<35||a.size<2||s.factions[a.owner].food<12)return;
    if(a.plan?.kind==="route"){if(a.region===a.plan.target){a.plan=null;return}const path=route(map,s,a.owner,a.region,a.plan.target);if(!path?.length){a.plan=null;return}setMove(map,s,a,path[0]);return}
    if(a.plan?.kind!=="front")return;
    const target=a.plan.target;if(!active(s,target)||relation(s,a.owner,target)!=="war"){a.plan=null;return}
    const own=territories(s,a.owner),targets=own.filter(r=>map.regions[r].neighbors.some(n=>s.regions[n].owner===target));
    const direct=map.regions[a.region].neighbors.filter(n=>s.regions[n].owner===target);
    if(direct.length){const score=n=>s.regions[n].fort+Object.values(s.armies).filter(x=>x.owner===target&&x.region===n).reduce((v,x)=>v+x.size,0);direct.sort((x,y)=>score(x)-score(y));setMove(map,s,a,direct[0]);return}
    const options=targets.map(t=>route(map,s,a.owner,a.region,t)).filter(p=>p?.length).sort((x,y)=>x.length-y.length);
    if(options.length)setMove(map,s,a,options[0][0]);
  }
  function declare(s,a,b){setRelation(s,a,b,"war");const defense=subjects(s,b);let t=s.factions[b]?.allegiance;const seen=new Set([b]);while(t&&active(s,t)&&!seen.has(t)){seen.add(t);for(const x of subjects(s,t))defense.add(x);t=s.factions[t].allegiance}for(const x of subjects(s,a))for(const y of defense)if(x!==y&&relation(s,x,y)!=="alliance"&&relation(s,x,y)!=="truce")setRelation(s,x,y,"war")}
  function order(map,s,owner,cmd){
    if(s.finished)throw Error("ゲーム終了済み");
    const f=faction(s,owner);const pay=(gold,food=0)=>{if(f.gold<gold||f.food<food)throw Error("資金・兵糧不足");f.gold-=gold;f.food-=food};
    switch(cmd.type){
      case "recruit":{getOwned(s,owner,cmd.region);const n=cmd.size??2;if(!Number.isInteger(n)||n<1||n>5)throw Error("募兵数不正");if(f.manpower<n||f.equipment<n*2)throw Error("動員兵力・装備不足");if(Object.values(s.armies).filter(a=>a.owner===owner).length>=Math.min(60,4+territories(s,owner).length*2))throw Error("軍勢編成上限");pay(n*(f.focus.includes("arsenal")?10:15),n*5);f.manpower-=n;f.equipment-=n*2;addArmy(s,owner,cmd.region,n,75);break}
      case "build":{const r=getOwned(s,owner,cmd.region);if(!["fort","economy","workshop"].includes(cmd.kind)||r.build||r[cmd.kind]>=5)throw Error("建設不可");pay(cmd.kind==="fort"?45:cmd.kind==="workshop"?40:35);r.build={kind:cmd.kind,days:25};break}
      case "focus":{const p=policies[cmd.id];if(!p||f.project||!eligible(f,cmd.id))throw Error("方針の条件を満たしていません");pay(p.cost);f.project={id:cmd.id,days:p.days};break}
      case "war":{const t=faction(s,cmd.target);if(t.id===owner||relation(s,owner,t.id)!=="peace")throw Error("宣戦不可");if(f.authority<10)throw Error("権威不足");f.authority-=10;declare(s,owner,t.id);log(s,f.name+" と "+t.name+" が開戦");break}
      case "ally":{const t=faction(s,cmd.target);if(t.id===owner||t.proxy||relation(s,owner,t.id)!=="peace")throw Error("同盟不可");if(f.authority<5)throw Error("権威不足");f.authority-=5;const strength=territories(s,owner).length,other=territories(s,t.id).length;const threshold=f.focus.includes("diplomacy")?.4:.65;
        if(strength>=other*threshold||rng(s)<.15){setRelation(s,owner,t.id,"alliance");log(s,f.name+" と "+t.name+" が同盟")}else log(s,t.name+" が同盟を拒否");break}
      case "peace":{const t=faction(s,cmd.target);if(relation(s,owner,t.id)!=="war")throw Error("交戦中ではありません");const military=x=>Object.values(s.armies).filter(a=>a.owner===x).reduce((n,a)=>n+a.size,0);
        if(military(owner)>=military(t.id)*.65||t.food<20||rng(s)<.25){setRelation(s,owner,t.id,"truce",s.day+90);for(const r of Object.values(s.regions))if((r.owner===owner&&r.legalOwner===t.id)||(r.owner===t.id&&r.legalOwner===owner))r.legalOwner=r.owner;log(s,f.name+" と "+t.name+" が90日間の停戦（現支配地域を保持）")}else log(s,t.name+" が講和を拒否");break}
      case "breakAlliance":{const t=faction(s,cmd.target);if(relation(s,owner,t.id)!=="alliance")throw Error("同盟なし");setRelation(s,owner,t.id,"truce",s.day+30);if(f.allegiance===t.id)f.allegiance=null;if(t.allegiance===owner)t.allegiance=null;break}
      case "move":{const a=s.armies[cmd.army],r=s.regions[cmd.target];if(!a||a.owner!==owner||a.order||!r)throw Error("待機中の自軍を選択してください");const path=route(map,s,owner,a.region,cmd.target);if(!path?.length)throw Error("自領経由または交戦中の領域への経路がありません");a.plan=path.length>1?{kind:"route",target:cmd.target}:null;setMove(map,s,a,path[0]);break}
      case "front":{const t=faction(s,cmd.target);if(relation(s,owner,t.id)!=="war")throw Error("交戦中の勢力を選択してください");const armies=Object.values(s.armies).filter(a=>a.owner===owner&&(!cmd.army||a.id===cmd.army));if(!armies.length)throw Error("軍勢なし");for(const a of armies){a.plan={kind:"front",target:t.id};if(!a.order)frontStep(map,s,a)}break}
      case "stopFront":{for(const a of Object.values(s.armies))if(a.owner===owner&&(!cmd.army||a.id===cmd.army)){a.plan=null;a.order=null}break}
      case "production":{if(!["balanced","weapons","food"].includes(cmd.mode))throw Error("生産設定不正");f.production=cmd.mode;break}
      case "reinforce":{const a=s.armies[cmd.army];if(!a||a.owner!==owner||a.order||a.size>10||!supply(map,s,owner).has(a.region))throw Error("補給圏内の待機軍勢を選択してください");if(f.manpower<2||f.equipment<4)throw Error("補充資源不足");pay(20,8);f.manpower-=2;f.equipment-=4;a.size=Math.min(12,a.size+2);break}
      case "support":{const t=faction(s,cmd.target),enemy=faction(s,cmd.enemy);if(relation(s,owner,t.id)!=="alliance"||relation(s,owner,enemy.id)!=="war"||relation(s,t.id,enemy.id)!=="peace")throw Error("参戦要請不可");if(f.authority<5)throw Error("権威不足");f.authority-=5;if(t.allegiance===owner||territories(s,t.id).length>=territories(s,enemy.id).length*.5||rng(s)<.35){declare(s,t.id,enemy.id);log(s,t.name+" が参戦")}else log(s,t.name+" は参戦を見送った");break}
      case "independence":{if(!f.allegiance)throw Error("従属していません");if(f.authority<15)throw Error("権威不足");const old=f.allegiance;f.authority-=15;f.allegiance=null;setRelation(s,owner,old,"truce",s.day+30);log(s,f.name+" が独立");break}
      case "submit":{const t=faction(s,cmd.target);if(t.id===owner||relation(s,owner,t.id)!=="peace"&&relation(s,owner,t.id)!=="alliance")throw Error("臣従交渉不可");if(t.allegiance||subjects(s,t.id).has(owner)||subjects(s,owner).has(t.id))throw Error("既存の主従関係");if(f.authority<15)throw Error("権威不足");f.authority-=15;const a=territories(s,owner).length,b=territories(s,t.id).length;if(a>=b*3&&rng(s)<.85){t.allegiance=owner;setRelation(s,owner,t.id,"alliance");log(s,t.name+" が臣従")}else log(s,t.name+" は臣従を拒否");break}
      case "cancel":{const a=s.armies[cmd.army];if(!a||a.owner!==owner||(!a.order&&!a.plan))throw Error("取消不可");a.order=null;a.plan=null;break}
      default:throw Error("未知の命令");
    }
  }
  function resolve(map,s,a){
    const t=a.order.target,old=a.region;a.order=null;
    if(!s.armies[a.id])return;
    const r=s.regions[t];if(r.owner===a.owner){a.region=t;return}
    if(relation(s,a.owner,r.owner)!=="war")return;
    const f=s.factions[a.owner],defender=s.factions[r.owner],def=Object.values(s.armies).filter(x=>x.owner===r.owner&&x.region===t);
    const attack=a.size*(.4+a.morale/100)*(f.focus.includes("training")?1.15:1)*(f.focus.some(x=>["takeda_force","uesugi_force","shimazu_force"].includes(x))?1.1:1)*(supply(map,s,a.owner).has(old)?1:.65)*(0.85+rng(s)*.3);
    const defense=(1+def.reduce((n,x)=>n+x.size*(.4+x.morale/100),0))*(1+r.fort*.18)*(defender.focus.includes("training")?1.15:1)*(defender.focus.includes("hojo_castles")?1.15:1);
    const win=attack>defense;
    a.size=Math.max(0,a.size-Math.max(1,Math.floor(defense/(win?4:2.8))));a.morale=clamp(a.morale-(win?12:30),0,100);
    for(const d of def){d.size=Math.max(0,d.size-Math.max(1,Math.floor(attack/(win?3.5:6)/Math.max(1,def.length))));d.morale=clamp(d.morale-(win?35:12),0,100);if(!d.size)delete s.armies[d.id]}
    if(!a.size)delete s.armies[a.id];
    if(win&&a.size){
      const prior=r.owner;r.owner=a.owner;r.build=null;a.region=t;if(a.plan?.kind==="route"&&a.plan.target===t)a.plan=null;
      for(const d of def){if(!s.armies[d.id])continue;const retreat=map.regions[t].neighbors.find(n=>s.regions[n].owner===prior);if(retreat){d.region=retreat;d.order=null;d.plan=null}else delete s.armies[d.id]}
      const left=territories(s,prior);if(!left.length){for(const occupied of Object.values(s.regions))if(occupied.legalOwner===prior)occupied.legalOwner=occupied.owner;for(const v of Object.values(s.factions))if(v.allegiance===prior)v.allegiance=null;for(const d of Object.values(s.armies))if(d.owner===prior)delete s.armies[d.id];log(s,defender.name+" がゲーム上で滅亡")}else if(defender.capital===t)defender.capital=left[0];
      if(a.owner===s.player||prior===s.player)log(s,f.name+" が "+map.regions[t].name+" を占領");
    }else if(a.owner===s.player||r.owner===s.player)log(s,map.regions[t].name+"：攻撃側の進出失敗");
  }
  function ai(map,s,f){
    const lands=territories(s,f.id);if(!lands.length)return;
    const owned=Object.values(s.armies).filter(a=>a.owner===f.id);
    const tryOrder=c=>{try{order(map,s,f.id,c);return true}catch{return false}};
    if(owned.length<Math.min(5,1+Math.ceil(lands.length/2))&&f.gold>=45&&f.food>=30)tryOrder({type:"recruit",region:f.capital,size:3});
    if(!f.project&&f.gold>=60){const p=Object.keys(policies).filter(id=>eligible(f,id)).sort((a,b)=>Number(!!policies[b].house)-Number(!!policies[a].house))[0];if(p)tryOrder({type:"focus",id:p})}
    if(f.gold>=100){const kind=f.equipment<12?"workshop":f.food<30?"economy":"fort";const r=lands.find(id=>!s.regions[id].build&&s.regions[id][kind]<3);if(r)tryOrder({type:"build",region:r,kind})}if(f.equipment<10)f.production="weapons";else if(f.food<30)f.production="food";else f.production="balanced";
    if(f.proxy||s.day<20)return;
    const neighbors=[...new Set(lands.flatMap(r=>map.regions[r].neighbors.map(n=>s.regions[n].owner)))].filter(o=>o!==f.id);
    const power=o=>Object.values(s.armies).filter(a=>a.owner===o).reduce((n,a)=>n+a.size,0);
    if(!neighbors.some(o=>relation(s,f.id,o)==="war")&&f.authority>=10&&f.food>=50&&rng(s)<.28){const target=neighbors.filter(o=>relation(s,f.id,o)==="peace"&&power(f.id)>power(o)*1.35).sort((a,b)=>power(a)-power(b))[0];if(target)tryOrder({type:"war",target})}
    if(f.food<18){const enemy=neighbors.find(o=>relation(s,f.id,o)==="war");if(enemy)tryOrder({type:"peace",target:enemy})}
    for(const a of owned){if(a.order||a.size<2||a.morale<35)continue;const ns=map.regions[a.region].neighbors;const attack=ns.filter(n=>relation(s,f.id,s.regions[n].owner)==="war").sort((x,y)=>s.regions[x].fort-s.regions[y].fort)[0];if(attack&&f.food>15){tryOrder({type:"move",army:a.id,target:attack});continue}
      const war=neighbors.find(o=>relation(s,f.id,o)==="war");if(war){a.plan={kind:"front",target:war};frontStep(map,s,a)}
    }
  }
  function tick(map,s){
    if(s.finished)return;
    s.day++;
    for(const r of Object.values(s.regions))if(r.build&&--r.build.days<=0){r[r.build.kind]++;r.build=null}
    for(const f of Object.values(s.factions)){
      const lands=territories(s,f.id);if(!lands.length)continue;
      if(f.project&&--f.project.days<=0){f.focus.push(f.project.id);if(f.id===s.player)log(s,policies[f.project.id].name+" 完了");f.project=null}
      if(s.day%10===0){const output=lands.reduce((n,r)=>n+s.regions[r].economy*(.65+.35*map.regions[r].weight),0);const boost=1+(f.focus.includes("survey")?.2:0)+(f.focus.includes("markets")?.25:0);const trade=f.focus.some(x=>["oda_trade","mori_trade"].includes(x))?1.15:1;const foodBoost=(f.focus.includes("infrastructure")?1.2:1)*(f.focus.includes("mori_trade")?1.15:1)*(f.production==="food"?1.45:f.production==="weapons"?.8:1);const workshop=lands.reduce((n,r)=>n+s.regions[r].workshop,0);f.gold=Math.min(100000,f.gold+Math.floor(output*8*boost*trade));f.food=Math.min(100000,f.food+Math.floor(output*12*foodBoost));f.equipment=Math.min(100000,f.equipment+Math.max(1,Math.floor(workshop*(f.production==="weapons"?4:f.production==="food"?1:2)+(f.focus.includes("oda_trade")?1:0))));f.manpower=Math.min(100000,f.manpower+Math.max(1,Math.floor(output)+(f.focus.includes("reserve")?2:0)));f.authority=Math.min(100,f.authority+2);if(f.allegiance&&active(s,f.allegiance)){const t=s.factions[f.allegiance],tax=Math.min(f.gold,Math.floor(output*1.5));f.gold-=tax;t.gold=Math.min(100000,t.gold+tax)}}
    }
    for(const [k,v] of Object.entries(s.relations))if(v.status==="truce"&&v.until<=s.day)delete s.relations[k];
    const supplyCache=new Map();
    for(const a of Object.values(s.armies)){
      if(!s.armies[a.id])continue;
      const f=s.factions[a.owner];
      if(s.day%5===0){if(!supplyCache.has(a.owner))supplyCache.set(a.owner,supply(map,s,a.owner));const connected=supplyCache.get(a.owner).has(a.region);const cost=Math.ceil(a.size*(connected?.7:1.2));if(f.food>=cost&&connected){f.food-=cost;a.morale=Math.min(100,a.morale+4)}else{f.food=Math.max(0,f.food-cost);a.morale=Math.max(0,a.morale-10);if(a.morale===0)a.size--;if(a.size<=0){delete s.armies[a.id];continue}}}
      if(a.order&&--a.order.days<=0)resolve(map,s,a);if(s.armies[a.id]&&a.plan&&!a.order&&s.day%3===0)frontStep(map,s,a)
    }
    if(s.day%7===0)for(const f of Object.values(s.factions))if(f.id!==s.player)ai(map,s,f);
    const remaining=territories(s,s.player).length;
    const domain=subjects(s,s.player);const unified=Object.values(s.regions).every(r=>domain.has(r.owner));if(remaining===0||unified){s.finished=true;s.outcome=remaining?"victory":"defeat";log(s,remaining?"直轄・臣従勢力によって天下を統一しました":"支配地域を喪失しました")}
  }
  function validate(map,s){
    if(!s||!s.factions||!s.regions||!s.armies||!s.relations||s.version!==VERSION||!YEARS.includes(s.year)||!Number.isInteger(s.day)||s.day<0||!Number.isInteger(s.seed)||s.seed<0||s.seed>4294967295||!Number.isInteger(s.nextArmy)||s.nextArmy<1||typeof s.finished!=="boolean"||!([null,"victory","defeat"].includes(s.outcome))||s.finished!==(s.outcome!==null)||!s.factions?.[s.player]||s.factions[s.player].proxy||Object.keys(s.regions||{}).length!==Object.keys(map.regions).length||!Array.isArray(s.events)||s.events.length>100)return false;
    const number=(x,min,max)=>Number.isFinite(x)&&x>=min&&x<=max;
    for(const [id,r] of Object.entries(s.regions)){if(!map.regions[id]||!s.factions[r.owner]||!s.factions[r.legalOwner]||!number(r.fort,1,5)||!number(r.economy,1,5)||!number(r.workshop,1,5)||r.build&&(!["fort","economy","workshop"].includes(r.build.kind)||!number(r.build.days,1,25)))return false}
    for(const [id,f] of Object.entries(s.factions)){if(f.id!==id||typeof f.name!=="string"||!map.regions[f.capital]||!number(f.gold,0,100000)||!number(f.food,0,100000)||!number(f.authority,0,100)||!number(f.equipment,0,100000)||!number(f.manpower,0,100000)||!["balanced","weapons","food"].includes(f.production)||f.allegiance&&(!s.factions[f.allegiance]||f.allegiance===id)||!Array.isArray(f.focus)||f.focus.some(p=>!policies[p])||f.project&&(!policies[f.project.id]||!number(f.project.days,1,100)))return false}
    for(const [id,a] of Object.entries(s.armies||{})){if(a.id!==id||!s.factions[a.owner]||s.regions[a.region]?.owner!==a.owner||!number(a.size,1,1000)||!number(a.morale,0,100)||a.plan&&(!["route","front"].includes(a.plan.kind)||a.plan.kind==="route"&&!map.regions[a.plan.target]||a.plan.kind==="front"&&!s.factions[a.plan.target])||a.order&&(!map.regions[a.region].neighbors.includes(a.order.target)||!number(a.order.days,1,8)))return false}
    for(const f of Object.values(s.factions)){const seen=new Set([f.id]);let a=f.allegiance;while(a){if(seen.has(a)||!s.factions[a])return false;seen.add(a);a=s.factions[a].allegiance}}for(const v of Object.values(s.relations||{}))if(!["war","alliance","truce"].includes(v.status)||!Number.isInteger(v.until))return false;
    return true;
  }
  return {VERSION,YEARS,policies,eligible,route,subjects,buildMap,audit,choices,create,order,tick,territories,relation,supply,validate}
})("mutsu:dewa,shimotsuke,hitachi\ndewa:echigo,kozuke\nechigo:etchu,shinano,kozuke\netchu:noto,kaga,hida,shinano\nnoto:kaga\nkaga:echizen,hida\nechizen:wakasa,omi,mino,hida\nwakasa:omi,tamba,tango\nshinano:hida,mino,mikawa,totomi,kai,musashi,kozuke\nkozuke:shimotsuke,musashi\nshimotsuke:hitachi,shimosa,musashi\nhitachi:shimosa\nmusashi:shimosa,sagami,kai\nshimosa:kazusa\nkazusa:awa-boso\nsagami:izu,suruga,kai\nkai:suruga\nizu:suruga\nsuruga:totomi\ntotomi:mikawa\nmikawa:owari,mino\nowari:mino\nmino:hida,omi,ise\nomi:yamashiro,iga,ise,tamba\nise:iga,shima,kii,yamato\niga:yamato,yamashiro\nshima:kii\nyamato:yamashiro,kawachi,kii\nyamashiro:settsu,kawachi,tamba\nkawachi:settsu,izumi,kii\nizumi:kii\nsettsu:tamba,harima\ntamba:tango,tajima,harima\ntango:tajima\ntajima:inaba,harima\nharima:inaba,mimasaka,bizen\ninaba:hoki,mimasaka\nhoki:izumo,mimasaka,bitchu\nizumo:iwami,bingo\niwami:bingo,aki,suo\nmimasaka:bizen,bitchu\nbizen:bitchu\nbitchu:bingo\nbingo:aki\naki:suo\nsuo:nagato\nawa-shikoku:sanuki,iyo,tosa\nsanuki:iyo\niyo:tosa\nchikuzen:buzen,chikugo,hizen\nchikugo:hizen,higo,bungo\nbuzen:bungo\nbungo:higo,hyuga\nhigo:hyuga,satsuma,osumi\nhyuga:osumi,satsuma\nsatsuma:osumi","echigo:sado\nizumo:oki\nnagato:buzen\nsuo:bungo\nchikuzen:iki\niki:tsushima\nhizen:iki\nhizen:higo\nsanuki:bizen\niyo:aki\nawa-shikoku:kii,awaji\nawaji:settsu,harima\nowari:ise\nawa-boso:sagami");
if(typeof module!=="undefined"&&module.exports)module.exports=SengokuEngine;else globalThis.SengokuEngine=SengokuEngine;
