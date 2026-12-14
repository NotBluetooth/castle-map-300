const fs=require("node:fs"),path=require("node:path"),E=require("./engine.js");const load=n=>JSON.parse(fs.readFileSync(path.join(__dirname,"..",n),"utf8"));console.log("PASS",(function regression(E,g,m,h){
let n=0;function check(v,msg){if(!v)throw Error(msg);n++}
const map=E.buildMap(g,m,h),N=Object.keys(map.regions).length,F=Object.keys(map.model.names).length;
check(N===199,"199 cells");check(F===166,"166 tags");check(Object.keys(map.areaChecks).length===68,"68 coverage");check(Object.values(map.areaChecks).every(x=>x<1e-5),"area conservation");
check(E.audit(map,1560).every(x=>x.owner!=="x"&&!x.owner.startsWith("local_")&&x.sources.length>0),"no placeholder");
for(const [a,b] of [["ando_hiyama","ando_minato"],["uragami_masamune","uragami_munekage"],["honma_kawarada","honma_hamochi"],["nanbu","hachinohe"]])check(map.model.names[a]&&map.model.names[b]&&a!==b,"split tags "+a);
check(Object.values(map.regions).every(x=>x.neighbors.length>0&&x.neighbors.every(y=>map.regions[y].neighbors.includes(x.id))),"symmetric graph");
check(E.choices(map,1560).length===F,"playable tags");
for(const p of ["oda","ando_minato","uragami_munekage","honma_hamochi","mori"]){
const s=E.create(map,1560,p,21);check(E.validate(map,s),"initial "+p);
check(E.relation(s,"uragami_masamune","uragami_munekage")==="war","split diplomacy");
check(s.factions.ukita.allegiance==="uragami_munekage","historical affiliation");
for(let i=0;i<180&&!s.finished;i++)E.tick(map,s);
check(E.validate(map,s),"180 days "+p)
}
const s=E.create(map,1560,"oda",1),f=s.factions.oda,r=f.capital;
E.order(map,s,"oda",{type:"recruit",region:r,size:2});check(Object.values(s.armies).filter(a=>a.owner==="oda").length===2,"recruit");
E.order(map,s,"oda",{type:"build",region:r,kind:"economy"});E.order(map,s,"oda",{type:"focus",id:"survey"});
for(let i=0;i<35;i++)E.tick(map,s);check(s.regions[r].economy===2,"build");check(f.focus.includes("survey"),"focus");check(E.supply(map,s,"oda").has(r),"supply");
const t=JSON.parse(JSON.stringify(s));check(E.validate(map,t),"save round trip");t.regions[r].legalOwner="fake";check(!E.validate(map,t),"bad owner rejected");
return {checks:n,regions:N,factions:F,edges:Object.keys(map.edges).length,maxAreaError:Math.max(...Object.values(map.areaChecks))}
})(E,load("power-province-geometry.json"),load("power-sengoku-model.json"),load("sengoku/history-1560.json")));
