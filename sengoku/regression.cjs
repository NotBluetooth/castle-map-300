const fs=require("node:fs"),path=require("node:path"),E=require("./engine.js");
const load=n=>JSON.parse(fs.readFileSync(path.join(__dirname,"..",n),"utf8"));
console.log("PASS:",(function regression(E,geo,model){
  let n=0;function check(x,msg){if(!x)throw Error(msg);n++}
  const m=E.buildMap(geo,model);check(Object.keys(m.regions).length===68,"68 regions");check(Object.keys(m.edges).length>90,"connected graph");
  for(const y of E.YEARS){const a=E.audit(m,y);check(a.length===68,"audit coverage");check(a.some(x=>x.status==="未確定"),"uncertainty preserved");const c=E.choices(m,y);check(c.length>10,"playable owners");const s=E.create(m,y,c[0].id);check(E.validate(m,s),"initial valid");for(let i=0;i<365&&!s.finished;i++)E.tick(m,s);check(E.validate(m,s),"simulation valid")}
  const s=E.create(m,1560,"oda",1),f=s.factions.oda,r=f.capital;
  E.order(m,s,"oda",{type:"recruit",region:r,size:2});check(Object.values(s.armies).filter(a=>a.owner==="oda").length===2,"recruit");
  E.order(m,s,"oda",{type:"build",region:r,kind:"economy"});E.order(m,s,"oda",{type:"focus",id:"survey"});
  for(let i=0;i<35;i++)E.tick(m,s);check(s.regions[r].economy===2,"build");check(f.focus.includes("survey"),"focus");check(E.supply(m,s,"oda").has(r),"supply");
  const a=Object.values(s.armies).find(a=>a.owner==="oda"),target=m.regions[r].neighbors.find(n=>s.regions[n].owner!=="oda"&&E.relation(s,"oda",s.regions[n].owner)==="peace");if(target){let refused=false;try{E.order(m,s,"oda",{type:"move",army:a.id,target})}catch{refused=true}check(refused,"no undeclared attack");E.order(m,s,"oda",{type:"war",target:s.regions[target].owner});E.order(m,s,"oda",{type:"move",army:a.id,target});check(a.order?.target===target,"order");for(let i=0;i<9;i++)E.tick(m,s);check(E.validate(m,s),"combat valid")}
  const restored=JSON.parse(JSON.stringify(s));check(E.validate(m,restored),"save round trip");restored.armies.bad={owner:"oda",region:"bad"};check(!E.validate(m,restored),"bad save rejected");return n;
})(E,load("power-province-geometry.json"),load("power-sengoku-model.json")),"checks");
