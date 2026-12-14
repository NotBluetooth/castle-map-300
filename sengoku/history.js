/* Independent geometry partition; boundaries and connections are gameplay approximations. */
const SengokuHistory=(function historyFactory(){
"use strict";
const key=(a,b)=>[a,b].sort().join("|"),dist=(a,b)=>(a[0]-b[0])**2+(a[1]-b[1])**2;
const ringArea=r=>r.reduce((s,a,i)=>{const b=r[(i+1)%r.length];return s+a[0]*b[1]-a[1]*b[0]},0)/2;
const area=rs=>rs.reduce((n,r)=>n+Math.abs(ringArea(r)),0);
function rings(d){return [...d.matchAll(/M([^MZ]+)Z/g)].map(m=>{const a=m[1].match(/-?\d+(?:\.\d+)?/g).map(Number),r=[];for(let i=0;i<a.length;i+=2)r.push([a[i],a[i+1]]);return r}).filter(r=>r.length>=3)}
function bounds(rs){let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;for(const r of rs)for(const [x,y] of r){x0=Math.min(x,x0);y0=Math.min(y,y0);x1=Math.max(x,x1);y1=Math.max(y,y1)}return [x0,y0,x1,y1]}
function pointIn(p,rs){let inside=false;for(const r of rs)for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])inside=!inside}return inside}
function snap(rs,rows){const b=bounds(rs),used=[];const candidates=[];let generated=false;
for(const row of rows){const target=[row.x,row.y];if(pointIn(target,rs)&&!used.some(q=>dist(q,target)<.16)){used.push(target);continue}
if(!generated){generated=true;const step=Math.max(.5,Math.max(b[2]-b[0],b[3]-b[1])/100);for(let x=b[0]+step/2;x<b[2];x+=step)for(let y=b[1]+step/2;y<b[3];y+=step)if(pointIn([x,y],rs))candidates.push([x,y]);for(const r of rs){const c=[r.reduce((n,p)=>n+p[0],0)/r.length,r.reduce((n,p)=>n+p[1],0)/r.length];if(pointIn(c,rs))candidates.push(c)}}
let best=null,d=Infinity;for(const p of candidates){if(used.some(q=>dist(p,q)<.16))continue;const z=dist(p,target);if(z<d){best=p;d=z}}
if(!best)throw Error("拠点を配置できない "+row.tag);used.push(best)}
return used}
function clip(r,a,b){const vx=b[0]-a[0],vy=b[1]-a[1],mid=(b[0]**2+b[1]**2-a[0]**2-a[1]**2)/2,f=p=>p[0]*vx+p[1]*vy-mid,out=[];for(let i=0;i<r.length;i++){const p=r[i],q=r[(i+1)%r.length],fp=f(p),fq=f(q),pi=fp<=1e-8,qi=fq<=1e-8;if(pi)out.push(p);if(pi!==qi){const t=fp/(fp-fq);out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])}}return out}
const pathData=rs=>rs.map(r=>"M"+r.map(([x,y])=>[+x.toFixed(4),+y.toFixed(4)].join(",")).join("L")+"Z").join("");
function shared(a,b){const dx=b.pt[0]-a.pt[0],dy=b.pt[1]-a.pt[1],mid=(b.pt[0]**2+b.pt[1]**2-a.pt[0]**2-a.pt[1]**2)/2;let len=0;for(const r of a.sub)for(let i=0;i<r.length;i++){const p=r[i],q=r[(i+1)%r.length];if(Math.abs(p[0]*dx+p[1]*dy-mid)<1e-5&&Math.abs(q[0]*dx+q[1]*dy-mid)<1e-5)len+=Math.sqrt(dist(p,q))}return len>.01}
function expand(oldMap,geo,data){
if(data.schema!==1||data.year!==1560||Object.keys(data.roster).length!==68)throw Error("歴史データ形式不正");
const regions={},edges={},paths={},byOld={},names={},timelines={},evidence={},factions={},areaChecks={};
for(const [id,p] of Object.entries(geo.paths)){
if(!oldMap.regions[id]){paths[id]=p;continue}
const rows=data.roster[id];if(!rows?.length)throw Error("勢力未登録 "+id);
const rs=rings(p.d),total=area(rs);if(!total)throw Error("境界面積不正 "+id);
const positions=snap(rs,rows),children=[];let sum=0;
for(let i=0;i<rows.length;i++){
const e=rows[i],pt=positions[i],child=rows.length===1?id:id+"__"+e.tag;
const sub=rows.length===1?rs:rs.map(r=>{let out=r;for(let j=0;j<rows.length&&out.length>=3;j++)if(j!==i)out=clip(out,pt,positions[j]);return out}).filter(r=>r.length>=3&&Math.abs(ringArea(r))>1e-7);
const a=area(sub);if(a<.0001)throw Error("空区画 "+child);sum+=a;
if(names[e.tag]&&names[e.tag]!==e.name||regions[child])throw Error("勢力タグ重複 "+e.tag);
names[e.tag]=e.name;const name=rows.length===1?p.ja:p.ja+"・"+e.place;
regions[child]={id:child,name,old:id,tag:e.tag,place:e.place,seed:pt,weight:a/total,neighbors:[]};
paths[child]={ja:name,d:rows.length===1?p.d:pathData(sub)};
timelines[child]=[[1560,e.tag]];
const refs=[...new Set([...(data.regionalSources[id]||[]),...data.commonSources])];
evidence[child]={status:data.regionalSources[id]?"地域資料あり・個別照合要":"全国参考資料・個別照合要",sources:refs,note:data.notes[e.tag]||"実在勢力・拠点の暫定配置。所属・年代・領域の追加確認が必要。",old:p.ja,place:e.place};
(factions[e.tag]??={tag:e.tag,name:e.name,regions:[],note:data.notes[e.tag]||"",allegiance:data.allegiances[e.tag]||null}).regions.push(child);
children.push({id:child,pt,sub})
}
const error=Math.abs(sum-total)/total;areaChecks[id]=error;if(error>1e-5)throw Error("面積不整合 "+id+" "+error);byOld[id]=children
}
function edge(a,b,type){if(a===b||edges[key(a,b)])return;edges[key(a,b)]=type;regions[a].neighbors.push(b);regions[b].neighbors.push(a)}
for(const cells of Object.values(byOld)){
for(let i=0;i<cells.length;i++)for(let j=i+1;j<cells.length;j++)if(shared(cells[i],cells[j])||shared(cells[j],cells[i]))edge(cells[i].id,cells[j].id,"land");
const reached=new Set([cells[0].id]);while(reached.size<cells.length){let best=null;for(const a of cells)if(reached.has(a.id))for(const b of cells)if(!reached.has(b.id)){const d=edges[key(a.id,b.id)]?0:dist(a.pt,b.pt);if(!best||d<best.d)best={a,b,d}}edge(best.a.id,best.b.id,"sea");reached.add(best.b.id)}
}
for(const [k,type] of Object.entries(oldMap.edges)){const [a,b]=k.split("|"),pairs=[];for(const x of byOld[a])for(const y of byOld[b])pairs.push({a:x.id,b:y.id,d:dist(x.pt,y.pt)});pairs.sort((p,q)=>p.d-q.d);for(const p of pairs.slice(0,3))if(p===pairs[0]||p.d<=pairs[0].d*1.45)edge(p.a,p.b,type)}
const all=Object.keys(regions),seen=new Set(),q=[all[0]];while(q.length){const id=q.pop();if(seen.has(id))continue;seen.add(id);q.push(...regions[id].neighbors)}
if(seen.size!==all.length)throw Error("ゲーム接続不全");
for(const f of Object.values(factions)){f.person=data.people?.[f.tag]||null;f.capital=f.regions.find(id=>regions[id].old===data.capitals[f.tag])||f.regions[0];if(f.allegiance&&!factions[f.allegiance])throw Error("主従タグ不正 "+f.tag)}
return {regions,edges,geo:{width:geo.width,height:geo.height,paths},model:{names,timelines,factions,source:data.commonSources[0]},evidence,areaChecks,metadata:data}
}
return {expand}
})();
if(typeof module!=="undefined"&&module.exports)module.exports=SengokuHistory;else globalThis.SengokuHistory=SengokuHistory;
