/* Original Sengoku game prototype; historical source data remain separate. */
const HISTORY=typeof module!=="undefined"&&module.exports?require("./history.js"):globalThis.SengokuHistory;
const SengokuEngine=(function engineFactory(graph,sea){
  "use strict";
  const VERSION=4, YEARS=[1560], SPECIAL=new Set(["hokkaido","ryukyu"]);
  const pair=(a,b)=>[a,b].sort().join("|");
  const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
  const difficultySettings={practice:{name:"入門",initial:1.6,income:1.4,combat:1.12},standard:{name:"標準",initial:1,income:1,combat:1},expert:{name:"難関",initial:.85,income:.9,combat:.95}};
  const armyTypes={
    ashigaru:{name:"足軽主体",equipment:2,attack:1,defense:1},
    mounted:{name:"騎馬主体",equipment:3,attack:1.16,defense:.9},
    teppo:{name:"鉄砲主体",equipment:4,attack:1.22,defense:1.08}
  };
  const decisions={
    imagawa_succession:{house:"imagawa",name:"今川家の継承",text:"織田家との戦いで敗れた。家中の動揺にどう対応するか。史実の桶狭間後を参考にした仮想分岐。",options:[["succession","氏真を後継者に"],["maintain","現当主を維持する"]]},
    matsudaira_autonomy:{house:"matsudaira",name:"松平家の自立",text:"今川家との主従を見直す機会。史実の段階的な自立を参考にした選択。",options:[["independent","独立する"],["loyal","今川家との関係を維持"]]},
    chosokabe_succession:{house:"chosokabe",name:"長宗我部家の家督",text:"国親から元親への1560年の継承を参考にした分岐。",options:[["succession","元親へ家督を譲る"],["maintain","現当主を維持"]]},
    uesugi_title:{house:"uesugi",name:"上杉の名跡",text:"関東管領職と上杉の名跡の継承を参考にした選択。",options:[["accept","上杉政虎を名乗る"],["maintain","長尾の名を維持"]]},
    otomo_name:{house:"otomo",name:"宗麟の号",text:"1562年の大友義鎮の出家を参考にした選択。",options:[["accept","宗麟と号する"],["maintain","義鎮の名を維持"]]},
    shimazu_mediation:{house:"shimazu",name:"幕府の調停",text:"足利義輝による日向の領土争いの調停を参考にした選択。",options:[["accept","和睦を受け入れる"],["maintain","交戦を継続する"]]}
  };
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
    reserve:{name:"軍役の整備",cost:45,days:45,need:["training"],desc:"動員可能兵力の回復 +2"},
    firearms:{name:"鉄砲の調達",cost:55,days:40,need:["arsenal"],desc:"鉄砲主体の軍勢が編成可能"},
    horsemanship:{name:"騎馬軍役の整備",cost:45,days:35,need:["training"],desc:"騎馬主体の軍勢が編成可能"},
    logistics:{name:"兵糧の備蓄",cost:45,days:40,need:["roads"],desc:"補給時の兵糧消費を15%削減"},
    local_governance:{name:"領国法の整備",cost:45,days:45,need:["survey"],desc:"占領地の安定回復を促進"},
    diplomacy2:{name:"使者と取次の整備",cost:50,days:45,need:["diplomacy"],desc:"臣従交渉の成功条件を緩和"}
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
  function create(map,year,player,seed=7321,difficulty="standard"){if(!difficultySettings[difficulty])throw Error("難易度不正");
    if(!choices(map,year).some(x=>x.id===player))throw Error("選択できない勢力");
    const state={version:VERSION,year,player,day:0,seed:seed>>>0,nextArmy:1,regions:{},factions:{},armies:{},relations:{},events:[],finished:false,outcome:null,decisionState:{},warRecords:{},battles:[],difficulty};
    for(const a of audit(map,year)){
      const owner=a.owner;
      if(!state.factions[owner])state.factions[owner]={id:owner,name:a.label,proxy:false,capital:map.model.factions[owner].capital,allegiance:map.model.factions[owner].allegiance,historyNote:map.model.factions[owner].note,ruler:map.model.factions[owner].person?.ruler||null,commander:map.model.factions[owner].person?.commander||null,gold:90,food:100,authority:20,equipment:20,manpower:12,production:"balanced",focus:[],project:null};
      state.regions[a.id]={owner,legalOwner:owner,initial:a.owner,fort:1,economy:1,workshop:1,stability:100,build:null};
    }
    for(const f of Object.values(state.factions)){
      const lands=territories(state,f.id);f.gold+=lands.length*20;f.food+=lands.length*25;f.equipment+=lands.length*4;f.manpower+=lands.length*3;
      if(f.id===player)for(const key of ["gold","food","equipment","manpower"])f[key]=Math.floor(f[key]*difficultySettings[difficulty].initial);addArmy(state,f.id,f.capital,Math.min(8,2+lands.length),100,"ashigaru",f.commander);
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
  function setRelation(s,a,b,status,until=0){const k=pair(a,b);if(status==="war"&&s.relations[k]?.status!=="war")s.warRecords[k]={start:s.day,score:0};s.relations[k]={status,until}}
  function warScore(s,a,b){const k=pair(a,b),rec=s.warRecords[k];let score=(rec?.score||0)*(k.split("|")[0]===a?1:-1);for(const r of Object.values(s.regions)){if(r.owner===a&&r.legalOwner===b)score+=8;if(r.owner===b&&r.legalOwner===a)score-=8}return clamp(score,-100,100)}
  function battleRecord(s,a,b,region,win,loss){const k=pair(a,b),rec=s.warRecords[k];if(rec)rec.score=clamp(rec.score+(k.split("|")[0]===a?1:-1)*(win?5:-3),-100,100);s.battles.push({day:s.day,attacker:a,defender:b,region,win,loss});if(s.battles.length>80)s.battles.shift()}
  function decisionReady(map,s,id){if(s.decisionState[id])return false;const f=s.factions[decisions[id].house];if(!f||!active(s,f.id))return false;
    switch(id){case "imagawa_succession":return s.battles.some(b=>b.attacker==="imagawa"&&b.defender==="oda"&&!b.win||b.attacker==="oda"&&b.defender==="imagawa"&&b.win);
    case "matsudaira_autonomy":return f.allegiance==="imagawa"&&(s.decisionState.imagawa_succession?.choice==="succession"||s.day>=180);
    case "chosokabe_succession":return s.day>=180;
    case "uesugi_title":return s.day>=365;
    case "otomo_name":return s.day>=730;
    case "shimazu_mediation":return s.day>=60&&relation(s,"shimazu","ito")==="war";
    default:return false}
  }
  function applyDecision(s,id,choice){const d=decisions[id],f=s.factions[d.house];if(!s.decisionState[id]||s.decisionState[id].choice||!d.options.some(x=>x[0]===choice))throw Error("選択できないイベント");
    if(id==="imagawa_succession"&&choice==="succession"){f.ruler="今川氏真";f.commander="今川氏真";f.authority=Math.max(0,f.authority-8)}
    if(id==="matsudaira_autonomy"&&choice==="independent"&&f.allegiance==="imagawa"){f.allegiance=null;setRelation(s,"matsudaira","imagawa","truce",s.day+30);f.authority=Math.min(100,f.authority+10)}
    if(id==="chosokabe_succession"&&choice==="succession"){f.ruler="長宗我部元親";f.commander="長宗我部元親";f.authority=Math.min(100,f.authority+5)}
    if(id==="uesugi_title"&&choice==="accept"){f.ruler="上杉政虎";f.commander="上杉政虎";f.authority=Math.min(100,f.authority+12)}
    if(id==="otomo_name"&&choice==="accept"){f.ruler="大友宗麟";f.commander="大友宗麟";f.authority=Math.min(100,f.authority+5)}
    if(id==="shimazu_mediation"&&choice==="accept"&&relation(s,"shimazu","ito")==="war"){setRelation(s,"shimazu","ito","truce",s.day+90);for(const r of Object.values(s.regions))if((r.owner==="shimazu"&&r.legalOwner==="ito")||(r.owner==="ito"&&r.legalOwner==="shimazu"))r.legalOwner=r.owner}
    if(f.commander)for(const a of Object.values(s.armies))if(a.owner===f.id&&a.commander)a.commander=f.commander;
    s.decisionState[id].choice=choice;if(f.id===s.player)log(s,d.name+"："+d.options.find(x=>x[0]===choice)[1])
  }
  function addArmy(s,owner,region,size,morale,type="ashigaru",commander=null){const id="a"+s.nextArmy++;s.armies[id]={id,owner,region,size,morale,type,experience:0,commander,order:null,plan:null};return s.armies[id]}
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
  function setMove(map,s,a,target){const f=s.factions[a.owner],sea=map.edges[pair(a.region,target)]==="sea";a.order={target,phase:"march",days:(sea?8:5)-(f.focus.includes("roads")?2:0)}}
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
      case "recruit":{getOwned(s,owner,cmd.region);const n=cmd.size??2;if(!Number.isInteger(n)||n<1||n>5)throw Error("募兵数不正");const type=cmd.armyType||"ashigaru",spec=armyTypes[type];if(!spec||type==="teppo"&&!f.focus.includes("firearms")||type==="mounted"&&!f.focus.includes("horsemanship"))throw Error("兵種の研究が必要");if(f.manpower<n||f.equipment<n*spec.equipment)throw Error("動員兵力・装備不足");if(Object.values(s.armies).filter(a=>a.owner===owner).length>=Math.min(60,4+territories(s,owner).length*2))throw Error("軍勢編成上限");pay(n*(f.focus.includes("arsenal")?10:15),n*5);f.manpower-=n;f.equipment-=n*spec.equipment;addArmy(s,owner,cmd.region,n,75,type);break}
      case "build":{const r=getOwned(s,owner,cmd.region);if(!["fort","economy","workshop"].includes(cmd.kind)||r.build||r[cmd.kind]>=5)throw Error("建設不可");pay(cmd.kind==="fort"?45:cmd.kind==="workshop"?40:35);r.build={kind:cmd.kind,days:25};break}
      case "focus":{const p=policies[cmd.id];if(!p||f.project||!eligible(f,cmd.id))throw Error("方針の条件を満たしていません");pay(p.cost);f.project={id:cmd.id,days:p.days};break}
      case "war":{const t=faction(s,cmd.target);if(t.id===owner||relation(s,owner,t.id)!=="peace")throw Error("宣戦不可");if(f.authority<10)throw Error("権威不足");f.authority-=10;declare(s,owner,t.id);log(s,f.name+" と "+t.name+" が開戦");break}
      case "ally":{const t=faction(s,cmd.target);if(t.id===owner||t.proxy||relation(s,owner,t.id)!=="peace")throw Error("同盟不可");if(f.authority<5)throw Error("権威不足");f.authority-=5;const strength=territories(s,owner).length,other=territories(s,t.id).length;const threshold=f.focus.includes("diplomacy")?.4:.65;
        if(strength>=other*threshold||rng(s)<.15){setRelation(s,owner,t.id,"alliance");log(s,f.name+" と "+t.name+" が同盟")}else log(s,t.name+" が同盟を拒否");break}
      case "peace":{const t=faction(s,cmd.target);if(relation(s,owner,t.id)!=="war")throw Error("交戦中ではありません");const terms=cmd.terms||"status",score=warScore(s,owner,t.id),military=x=>Object.values(s.armies).filter(a=>a.owner===x).reduce((n,a)=>n+a.size,0);
        if(!["status","white","tribute","subject"].includes(terms))throw Error("講和条件不正");
        if(terms==="subject"&&(t.allegiance||subjects(s,t.id).has(owner)||subjects(s,owner).has(t.id)))throw Error("臣従条件を満たしません");
        const accepted=terms==="white"?(score>=-25||f.food<25||t.food<25):terms==="tribute"?score>=15:terms==="subject"?score>=35&&military(owner)>=military(t.id):score>=0||military(owner)>=military(t.id)*.65||t.food<20;
        if(!accepted){log(s,t.name+" が講和を拒否");break}
        setRelation(s,owner,t.id,"truce",s.day+90);
        for(const [id,r] of Object.entries(s.regions)){if(!((r.owner===owner&&r.legalOwner===t.id)||(r.owner===t.id&&r.legalOwner===owner)))continue;
          if(terms==="white"){const prior=r.owner;r.owner=r.legalOwner;r.build=null;r.stability=70;for(const a of Object.values(s.armies))if(a.region===id&&a.owner===prior){const dest=map.regions[id].neighbors.find(n=>s.regions[n].owner===prior)||territories(s,prior)[0];if(dest){a.region=dest;a.order=null;a.plan=null}else delete s.armies[a.id]}}else r.legalOwner=r.owner}
        for(const f2 of [f,t])if(s.regions[f2.capital]?.owner!==f2.id){const lands=territories(s,f2.id);if(lands.length)f2.capital=lands[0]}
        if(terms==="tribute"){const tribute=Math.min(t.gold,60);t.gold-=tribute;f.gold=Math.min(100000,f.gold+tribute)}
        if(terms==="subject"){t.allegiance=owner;setRelation(s,owner,t.id,"alliance")}
        log(s,f.name+" と "+t.name+" が講和："+({status:"現支配を承認",white:"占領地返還",tribute:"賠償",subject:"臣従"}[terms]));break}
      case "breakAlliance":{const t=faction(s,cmd.target);if(relation(s,owner,t.id)!=="alliance")throw Error("同盟なし");setRelation(s,owner,t.id,"truce",s.day+30);if(f.allegiance===t.id)f.allegiance=null;if(t.allegiance===owner)t.allegiance=null;break}
      case "move":{const a=s.armies[cmd.army],r=s.regions[cmd.target];if(!a||a.owner!==owner||a.order||!r)throw Error("待機中の自軍を選択してください");const path=route(map,s,owner,a.region,cmd.target);if(!path?.length)throw Error("自領経由または交戦中の領域への経路がありません");a.plan=path.length>1?{kind:"route",target:cmd.target}:null;setMove(map,s,a,path[0]);break}
      case "front":{const t=faction(s,cmd.target);if(relation(s,owner,t.id)!=="war")throw Error("交戦中の勢力を選択してください");const armies=Object.values(s.armies).filter(a=>a.owner===owner&&(!cmd.army||a.id===cmd.army));if(!armies.length)throw Error("軍勢なし");for(const a of armies){a.plan={kind:"front",target:t.id};if(!a.order)frontStep(map,s,a)}break}
      case "stopFront":{for(const a of Object.values(s.armies))if(a.owner===owner&&(!cmd.army||a.id===cmd.army)){a.plan=null;a.order=null}break}
      case "commander":{const a=s.armies[cmd.army];if(!a||a.owner!==owner||a.order||!f.commander)throw Error("指揮者配置不可");if(Object.values(s.armies).some(x=>x.owner===owner&&x.commander&&x.order))throw Error("指揮者は作戦中");for(const x of Object.values(s.armies))if(x.owner===owner)x.commander=null;a.commander=f.commander;break}
      case "decision":{if(decisions[cmd.id]?.house!==owner)throw Error("他勢力のイベント");applyDecision(s,cmd.id,cmd.choice);break}
      case "production":{if(!["balanced","weapons","food"].includes(cmd.mode))throw Error("生産設定不正");f.production=cmd.mode;break}
      case "reinforce":{const a=s.armies[cmd.army];if(!a||a.owner!==owner||a.order||a.size>10||!supply(map,s,owner).has(a.region))throw Error("補給圏内の待機軍勢を選択してください");const needed=2*armyTypes[a.type].equipment;if(f.manpower<2||f.equipment<needed)throw Error("補充資源不足");pay(20,8);f.manpower-=2;f.equipment-=needed;a.size=Math.min(12,a.size+2);break}
      case "support":{const t=faction(s,cmd.target),enemy=faction(s,cmd.enemy);if(relation(s,owner,t.id)!=="alliance"||relation(s,owner,enemy.id)!=="war"||relation(s,t.id,enemy.id)!=="peace")throw Error("参戦要請不可");if(f.authority<5)throw Error("権威不足");f.authority-=5;if(t.allegiance===owner||territories(s,t.id).length>=territories(s,enemy.id).length*.5||rng(s)<.35){declare(s,t.id,enemy.id);log(s,t.name+" が参戦")}else log(s,t.name+" は参戦を見送った");break}
      case "independence":{if(!f.allegiance)throw Error("従属していません");if(f.authority<15)throw Error("権威不足");const old=f.allegiance;f.authority-=15;f.allegiance=null;setRelation(s,owner,old,"truce",s.day+30);log(s,f.name+" が独立");break}
      case "submit":{const t=faction(s,cmd.target);if(t.id===owner||relation(s,owner,t.id)!=="peace"&&relation(s,owner,t.id)!=="alliance")throw Error("臣従交渉不可");if(t.allegiance||subjects(s,t.id).has(owner)||subjects(s,owner).has(t.id))throw Error("既存の主従関係");if(f.authority<15)throw Error("権威不足");f.authority-=15;const a=territories(s,owner).length,b=territories(s,t.id).length;if(a>=b*(f.focus.includes("diplomacy2")?2:3)&&rng(s)<.85){t.allegiance=owner;setRelation(s,owner,t.id,"alliance");log(s,t.name+" が臣従")}else log(s,t.name+" は臣従を拒否");break}
      case "cancel":{const a=s.armies[cmd.army];if(!a||a.owner!==owner||(!a.order&&!a.plan))throw Error("取消不可");a.order=null;a.plan=null;break}
      default:throw Error("未知の命令");
    }
  }
  function resolve(map,s,a){
    const t=a.order.target,old=a.region,phase=a.order.phase;a.order=null;
    if(!s.armies[a.id])return;
    const r=s.regions[t];if(r.owner===a.owner){a.region=t;if(a.plan?.kind==="route"&&a.plan.target===t)a.plan=null;return}
    if(relation(s,a.owner,r.owner)!=="war")return;
    if(phase==="march"){a.order={target:t,phase:"siege",days:3+r.fort*2};if(a.owner===s.player)log(s,map.regions[t].name+" の攻城を開始");return}
    const f=s.factions[a.owner],defender=s.factions[r.owner],def=Object.values(s.armies).filter(x=>x.owner===r.owner&&x.region===t);
    const before=a.size,attack=(a.owner===s.player?difficultySettings[s.difficulty||"standard"].combat:1)*a.size*armyTypes[a.type].attack*(1+a.experience/250)*(a.commander?1.1:1)*(.4+a.morale/100)*(f.focus.includes("training")?1.15:1)*(f.focus.some(x=>["takeda_force","uesugi_force","shimazu_force"].includes(x))?1.1:1)*(supply(map,s,a.owner).has(old)?1:.65)*(0.85+rng(s)*.3);
    const defense=(r.owner===s.player?difficultySettings[s.difficulty||"standard"].combat:1)*(1+def.reduce((n,x)=>n+x.size*armyTypes[x.type].defense*(1+x.experience/250)*(x.commander?1.1:1)*(.4+x.morale/100),0))*(1+r.fort*.18)*(defender.focus.includes("training")?1.15:1)*(defender.focus.includes("hojo_castles")?1.15:1);
    const win=attack>defense;
    a.size=Math.max(0,a.size-Math.max(1,Math.floor(defense/(win?4:2.8))));a.morale=clamp(a.morale-(win?12:30),0,100);a.experience=Math.min(100,a.experience+(win?12:6));battleRecord(s,a.owner,r.owner,t,win&&a.size>0,before-a.size);
    for(const d of def){d.size=Math.max(0,d.size-Math.max(1,Math.floor(attack/(win?3.5:6)/Math.max(1,def.length))));d.morale=clamp(d.morale-(win?35:12),0,100);d.experience=Math.min(100,d.experience+(win?4:10));if(!d.size)delete s.armies[d.id]}
    if(!a.size)delete s.armies[a.id];
    if(win&&a.size){
      const prior=r.owner;r.owner=a.owner;r.build=null;r.stability=30;a.region=t;if(a.plan?.kind==="route"&&a.plan.target===t)a.plan=null;
      for(const d of def){if(!s.armies[d.id])continue;const retreat=map.regions[t].neighbors.find(n=>s.regions[n].owner===prior);if(retreat){d.region=retreat;d.order=null;d.plan=null}else delete s.armies[d.id]}
      const left=territories(s,prior);if(!left.length){for(const occupied of Object.values(s.regions))if(occupied.legalOwner===prior)occupied.legalOwner=occupied.owner;for(const v of Object.values(s.factions))if(v.allegiance===prior)v.allegiance=null;for(const d of Object.values(s.armies))if(d.owner===prior)delete s.armies[d.id];log(s,defender.name+" がゲーム上で滅亡")}else if(defender.capital===t)defender.capital=left[0];
      if(a.owner===s.player||prior===s.player)log(s,f.name+" が "+map.regions[t].name+" を占領");
    }else if(a.owner===s.player||r.owner===s.player)log(s,map.regions[t].name+"：攻撃側の進出失敗");
  }
  function ai(map,s,f){
    const lands=territories(s,f.id);if(!lands.length)return;
    const owned=Object.values(s.armies).filter(a=>a.owner===f.id);
    const tryOrder=c=>{try{order(map,s,f.id,c);return true}catch{return false}};
    const demand=owned.reduce((n,a)=>n+Math.ceil(a.size*.7)*2,0),short=f.food<Math.max(35,demand*2),warNearby=lands.some(r=>map.regions[r].neighbors.some(n=>relation(s,f.id,s.regions[n].owner)==="war"));
    if(short)f.production="food";else if(f.equipment<12)f.production="weapons";else f.production="balanced";
    const reserve=Math.max(25,demand*2);
    if(!owned.length||!short&&owned.length<Math.min(6,1+Math.ceil(lands.length/2))&&f.gold>=50&&f.food>=reserve+15)tryOrder({type:"recruit",region:f.capital,size:3});
    if(!f.project&&f.gold>=70){const priorities=short?["survey","markets","roads","logistics","infrastructure"]:warNearby?["training","horsemanship","arsenal","firearms","roads"]:["survey","markets","diplomacy","roads"];const p=[...priorities,...Object.keys(policies).filter(id=>policies[id].house===f.id),...Object.keys(policies)].find(id=>eligible(f,id));if(p)tryOrder({type:"focus",id:p})}
    if(f.gold>=75){const kind=short||f.gold<100?"economy":f.equipment<15?"workshop":warNearby?"fort":"economy";const candidates=lands.filter(id=>!s.regions[id].build&&s.regions[id][kind]<4).sort((a,b)=>s.regions[a][kind]-s.regions[b][kind]);if(candidates.length)tryOrder({type:"build",region:candidates[0],kind})}
    if(f.proxy||s.day<20)return;
    if(!short&&f.food>=35&&f.equipment>=4&&f.manpower>=2){const weak=owned.filter(a=>!a.order&&a.size<=10&&a.morale>=50).sort((a,b)=>b.size-a.size)[0];if(weak)tryOrder({type:"reinforce",army:weak.id})}
    const neighbors=[...new Set(lands.flatMap(r=>map.regions[r].neighbors.map(n=>s.regions[n].owner)))].filter(o=>o!==f.id);
    const power=o=>Object.values(s.armies).filter(a=>a.owner===o).reduce((n,a)=>n+a.size*(.5+a.morale/200),0);const coalitionPower=o=>{let group=subjects(s,o),master=s.factions[o]?.allegiance;if(master&&active(s,master))for(const id of subjects(s,master))group.add(id);return [...group].reduce((n,id)=>n+power(id),0)};
    if(!neighbors.some(o=>relation(s,f.id,o)==="war")&&f.authority>=10&&f.food>=50&&rng(s)<.28){const target=neighbors.filter(o=>relation(s,f.id,o)==="peace"&&coalitionPower(f.id)>coalitionPower(o)*1.45).sort((a,b)=>power(a)-power(b))[0];if(target)tryOrder({type:"war",target})}
    if(short&&f.food<Math.max(18,demand)){const enemy=neighbors.find(o=>relation(s,f.id,o)==="war");if(enemy)tryOrder({type:"peace",target:enemy,terms:"white"})}
    for(const a of owned){if(a.order||a.size<2||a.morale<35)continue;const ns=map.regions[a.region].neighbors;const attack=ns.filter(n=>relation(s,f.id,s.regions[n].owner)==="war").sort((x,y)=>s.regions[x].fort-s.regions[y].fort)[0];if(attack&&f.food>15){tryOrder({type:"move",army:a.id,target:attack});continue}
      const war=neighbors.find(o=>relation(s,f.id,o)==="war");if(war){a.plan={kind:"front",target:war};frontStep(map,s,a)}
    }
  }
  function tick(map,s,options={}){
    if(s.finished)return;
    s.day++;
    for(const r of Object.values(s.regions)){if(r.build&&--r.build.days<=0){r[r.build.kind]++;r.build=null}if(s.day%5===0)r.stability=Math.min(100,r.stability+(s.factions[r.owner].focus.includes("local_governance")?6:3))}
    for(const id of Object.keys(decisions)){if(decisionReady(map,s,id)){s.decisionState[id]={day:s.day,choice:null};const d=decisions[id];if(d.house===s.player)log(s,"選択イベント："+d.name)}const pending=s.decisionState[id];if(pending&&!pending.choice&&(decisions[id].house!==s.player||options.autoPlayer))applyDecision(s,id,decisions[id].options[0][0])}
    for(const f of Object.values(s.factions)){
      const lands=territories(s,f.id);if(!lands.length)continue;
      if(f.project&&--f.project.days<=0){f.focus.push(f.project.id);if(f.id===s.player)log(s,policies[f.project.id].name+" 完了");f.project=null}
      if(s.day%10===0){const output=(f.id===s.player?difficultySettings[s.difficulty||"standard"].income:1)*lands.reduce((n,r)=>n+s.regions[r].economy*(.65+.35*map.regions[r].weight)*(.4+.6*s.regions[r].stability/100),0);const boost=1+(f.focus.includes("survey")?.2:0)+(f.focus.includes("markets")?.25:0);const trade=f.focus.some(x=>["oda_trade","mori_trade"].includes(x))?1.15:1;const foodBoost=(f.focus.includes("infrastructure")?1.2:1)*(f.focus.includes("mori_trade")?1.15:1)*(f.production==="food"?1.45:f.production==="weapons"?.8:1);const workshop=lands.reduce((n,r)=>n+s.regions[r].workshop,0);f.gold=Math.min(100000,f.gold+Math.floor(output*8*boost*trade));f.food=Math.min(100000,f.food+Math.floor(output*12*foodBoost));f.equipment=Math.min(100000,f.equipment+Math.max(1,Math.floor(workshop*(f.production==="weapons"?4:f.production==="food"?1:2)+(f.focus.includes("oda_trade")?1:0))));f.manpower=Math.min(100000,f.manpower+Math.max(1,Math.floor(output)+(f.focus.includes("reserve")?2:0)));f.authority=Math.min(100,f.authority+2);if(f.allegiance&&active(s,f.allegiance)){const t=s.factions[f.allegiance],tax=Math.min(f.gold,Math.floor(output*1.5));f.gold-=tax;t.gold=Math.min(100000,t.gold+tax)}}
    }
    for(const [k,v] of Object.entries(s.relations))if(v.status==="truce"&&v.until<=s.day)delete s.relations[k];
    const supplyCache=new Map();
    for(const a of Object.values(s.armies)){
      if(!s.armies[a.id])continue;
      const f=s.factions[a.owner];
      if(s.day%5===0){if(!supplyCache.has(a.owner))supplyCache.set(a.owner,supply(map,s,a.owner));const connected=supplyCache.get(a.owner).has(a.region);const cost=Math.ceil(a.size*(connected?.7:1.2)*(f.focus.includes("logistics")?.85:1)*(a.order?.phase==="siege"?1.25:1));if(f.food>=cost&&connected){f.food-=cost;a.morale=Math.min(100,a.morale+4)}else{f.food=Math.max(0,f.food-cost);a.morale=Math.max(0,a.morale-10);if(a.morale===0)a.size--;if(a.size<=0){delete s.armies[a.id];continue}}}
      if(a.order?.phase==="siege"){const target=s.regions[a.order.target].owner;if(target===a.owner){a.region=a.order.target;a.order=null;if(a.plan?.kind==="route"&&a.plan.target===a.region)a.plan=null}else if(relation(s,a.owner,target)!=="war"||a.morale<20){a.order=null;a.plan=null}}if(a.order&&--a.order.days<=0)resolve(map,s,a);if(s.armies[a.id]&&a.plan&&!a.order&&s.day%3===0)frontStep(map,s,a)
    }
    if(s.day%7===0)for(const f of Object.values(s.factions))if(f.id!==s.player||options.autoPlayer)ai(map,s,f);
    const remaining=territories(s,s.player).length;
    const domain=subjects(s,s.player);const unified=Object.values(s.regions).every(r=>domain.has(r.owner));if(!options.observe&&(remaining===0||unified)){s.finished=true;s.outcome=remaining?"victory":"defeat";log(s,remaining?"直轄・臣従勢力によって天下を統一しました":"支配地域を喪失しました")}
  }
  function validate(map,s){
    if(!s||!s.factions||!s.regions||!s.armies||!s.relations||!difficultySettings[s.difficulty||"standard"]||!s.warRecords||!s.decisionState||!Array.isArray(s.battles)||s.battles.length>80||s.version!==VERSION||!YEARS.includes(s.year)||!Number.isInteger(s.day)||s.day<0||!Number.isInteger(s.seed)||s.seed<0||s.seed>4294967295||!Number.isInteger(s.nextArmy)||s.nextArmy<1||Object.keys(s.factions).length!==Object.keys(map.model.factions).length||typeof s.finished!=="boolean"||!([null,"victory","defeat"].includes(s.outcome))||s.finished!==(s.outcome!==null)||!s.factions?.[s.player]||s.factions[s.player].proxy||Object.keys(s.regions||{}).length!==Object.keys(map.regions).length||!Array.isArray(s.events)||s.events.length>100)return false;
    const number=(x,min,max)=>Number.isFinite(x)&&x>=min&&x<=max;
    for(const [id,r] of Object.entries(s.regions)){if(!map.regions[id]||!s.factions[r.owner]||!s.factions[r.legalOwner]||!number(r.fort,1,5)||!number(r.economy,1,5)||!number(r.workshop,1,5)||!number(r.stability,0,100)||r.build&&(!["fort","economy","workshop"].includes(r.build.kind)||!number(r.build.days,1,25)))return false}
    for(const [id,f] of Object.entries(s.factions)){if(!map.model.factions[id]||f.id!==id||typeof f.name!=="string"||!(f.ruler===null||typeof f.ruler==="string")||!(f.commander===null||typeof f.commander==="string")||!map.regions[f.capital]||(territories(s,id).length>0&&s.regions[f.capital].owner!==id)||!number(f.gold,0,100000)||!number(f.food,0,100000)||!number(f.authority,0,100)||!number(f.equipment,0,100000)||!number(f.manpower,0,100000)||!["balanced","weapons","food"].includes(f.production)||f.allegiance&&(!s.factions[f.allegiance]||f.allegiance===id)||!Array.isArray(f.focus)||f.focus.some(p=>!policies[p])||f.project&&(!policies[f.project.id]||!number(f.project.days,1,100)))return false}
    for(const [id,a] of Object.entries(s.armies||{})){if(a.id!==id||!/^a[1-9][0-9]*$/.test(id)||Number(id.slice(1))>=s.nextArmy||!s.factions[a.owner]||s.regions[a.region]?.owner!==a.owner||!number(a.size,1,12)||!armyTypes[a.type]||!number(a.experience,0,100)||!(a.commander===null||typeof a.commander==="string")||!number(a.morale,0,100)||a.plan&&(!["route","front"].includes(a.plan.kind)||a.plan.kind==="route"&&!map.regions[a.plan.target]||a.plan.kind==="front"&&!s.factions[a.plan.target])||a.order&&(!map.regions[a.region].neighbors.includes(a.order.target)||!["march","siege"].includes(a.order.phase)||!number(a.order.days,1,13)))return false}
    for(const f of Object.values(s.factions)){const seen=new Set([f.id]);let a=f.allegiance;while(a){if(seen.has(a)||!s.factions[a])return false;seen.add(a);a=s.factions[a].allegiance}}for(const v of Object.values(s.relations||{}))if(!["war","alliance","truce"].includes(v.status)||!Number.isInteger(v.until))return false;
    for(const [id,v] of Object.entries(s.decisionState))if(!decisions[id]||!Number.isInteger(v.day)||v.day<0||v.day>s.day||v.choice!==null&&!decisions[id].options.some(o=>o[0]===v.choice))return false;
    for(const [k,v] of Object.entries(s.warRecords)){const [a,b]=k.split("|");if(!s.factions[a]||!s.factions[b]||a===b||!number(v.score,-100,100)||!Number.isInteger(v.start)||v.start<0||v.start>s.day)return false}
    const named=new Set();for(const a of Object.values(s.armies))if(a.commander){if(named.has(a.owner)||a.commander!==s.factions[a.owner].commander)return false;named.add(a.owner)}
    for(const b of s.battles)if(!b||!Number.isInteger(b.day)||b.day<0||b.day>s.day||!s.factions[b.attacker]||!s.factions[b.defender]||!map.regions[b.region]||typeof b.win!=="boolean"||!number(b.loss,0,12))return false;
    return true;
  }
  function migrate(map,state){
    if(!state||typeof state!=="object")throw Error("保存データが不正です");
    if(state.version===VERSION){if(!validate(map,state))throw Error("保存データの整合性検査に失敗");return state}
    if(state.version!==3||!state.factions||!state.regions||!state.armies||!state.relations||Object.keys(state.regions).length!==Object.keys(map.regions).length)throw Error("このセーブの版には未対応です");
    const s=JSON.parse(JSON.stringify(state));s.version=VERSION;s.difficulty="standard";s.decisionState={};s.warRecords={};s.battles=[];
    for(const [id,f] of Object.entries(s.factions)){f.ruler=map.model.factions[id]?.person?.ruler||null;f.commander=map.model.factions[id]?.person?.commander||null}
    for(const r of Object.values(s.regions))r.stability=r.owner===r.legalOwner?100:50;
    for(const a of Object.values(s.armies)){a.type="ashigaru";a.experience=0;a.commander=null;if(a.order)a.order.phase="march"}
    for(const f of Object.values(s.factions)){const a=Object.values(s.armies).find(x=>x.owner===f.id);if(a)a.commander=f.commander}
    for(const [id,v] of Object.entries(s.relations))if(v.status==="war")s.warRecords[id]={start:s.day,score:0};
    if(!validate(map,s))throw Error("旧版の保存データが不正です");return s;
  }
  return {difficultySettings,migrate,armyTypes,decisions,warScore,VERSION,YEARS,policies,eligible,route,subjects,buildMap,audit,choices,create,order,tick,territories,relation,supply,validate}
})("mutsu:dewa,shimotsuke,hitachi\ndewa:echigo,kozuke\nechigo:etchu,shinano,kozuke\netchu:noto,kaga,hida,shinano\nnoto:kaga\nkaga:echizen,hida\nechizen:wakasa,omi,mino,hida\nwakasa:omi,tamba,tango\nshinano:hida,mino,mikawa,totomi,kai,musashi,kozuke\nkozuke:shimotsuke,musashi\nshimotsuke:hitachi,shimosa,musashi\nhitachi:shimosa\nmusashi:shimosa,sagami,kai\nshimosa:kazusa\nkazusa:awa-boso\nsagami:izu,suruga,kai\nkai:suruga\nizu:suruga\nsuruga:totomi\ntotomi:mikawa\nmikawa:owari,mino\nowari:mino\nmino:hida,omi,ise\nomi:yamashiro,iga,ise,tamba\nise:iga,shima,kii,yamato\niga:yamato,yamashiro\nshima:kii\nyamato:yamashiro,kawachi,kii\nyamashiro:settsu,kawachi,tamba\nkawachi:settsu,izumi,kii\nizumi:kii\nsettsu:tamba,harima\ntamba:tango,tajima,harima\ntango:tajima\ntajima:inaba,harima\nharima:inaba,mimasaka,bizen\ninaba:hoki,mimasaka\nhoki:izumo,mimasaka,bitchu\nizumo:iwami,bingo\niwami:bingo,aki,suo\nmimasaka:bizen,bitchu\nbizen:bitchu\nbitchu:bingo\nbingo:aki\naki:suo\nsuo:nagato\nawa-shikoku:sanuki,iyo,tosa\nsanuki:iyo\niyo:tosa\nchikuzen:buzen,chikugo,hizen\nchikugo:hizen,higo,bungo\nbuzen:bungo\nbungo:higo,hyuga\nhigo:hyuga,satsuma,osumi\nhyuga:osumi,satsuma\nsatsuma:osumi","echigo:sado\nizumo:oki\nnagato:buzen\nsuo:bungo\nchikuzen:iki\niki:tsushima\nhizen:iki\nhizen:higo\nsanuki:bizen\niyo:aki\nawa-shikoku:kii,awaji\nawaji:settsu,harima\nowari:ise\nawa-boso:sagami");
if(typeof module!=="undefined"&&module.exports)module.exports=SengokuEngine;else globalThis.SengokuEngine=SengokuEngine;
