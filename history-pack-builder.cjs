'use strict';
// Rebuild only from the existing licensed exact-title/locality dump matches.
function buildHistoryPacks(input,hash){
 if(!input||!input.complete||!input.matches||typeof input.matches!=='object'||!Number.isFinite(Date.parse(input.checkedAt)))throw Error('Invalid source dump catalogue');
 const entries=[],seen=new Set();
 for(const [key,r] of Object.entries(input.matches).sort(([a],[b])=>a<b?-1:a>b?1:0)){
  const x=r?.observation;if(!/^(castle|facility|historic|battle|museum):[^\s]{1,240}$/.test(key)||seen.has(key)||typeof r.name!=='string'||!r.name||typeof r.area!=='string'||!r.area||!x||x.kind!=='wiki_ccby_sa'||x.referenceOnly!==true||x.policy!=='https://creativecommons.org/licenses/by-sa/4.0/'||!Number.isSafeInteger(x.revision)||x.revision<=0||x.url!=='https://ja.wikipedia.org/w/index.php?oldid='+x.revision||typeof x.articleUrl!=='string'||!x.articleUrl.startsWith('https://ja.wikipedia.org/wiki/'))continue;
  let title;try{title=decodeURIComponent(x.articleUrl.slice('https://ja.wikipedia.org/wiki/'.length)).replace(/_/g,' ')}catch{continue}
  if(!title||title.length>250)continue;
  const sections=[],used=new Set();
  for(const [label,values] of [['歴史の参考抜粋',x.historyEvidence],['年号・出来事の参考抜粋',x.dateEvidence],['遺構・現地観察の参考抜粋',x.observationEvidence]]){
   const lines=[];for(const v of Array.isArray(values)?values:[]){if(typeof v!=='string')continue;const text=v.trim();if(!text||text.length>2500||used.has(text))continue;used.add(text);lines.push(text);if(lines.length>=12)break;}
   if(lines.length)sections.push({title:label,text:lines.join('\n\n')});
  }
  if(!sections.length)continue;
  entries.push({key,name:r.name,area:r.area,lang:'ja',title,revid:x.revision,qid:'',savedAt:input.checkedAt,sections,truncated:true,kind:'dump-excerpt',license:'CC BY-SA 4.0',credit:x.credit,source:x.url,articleUrl:x.articleUrl});seen.add(key);
 }
 const packs=[],files={};let rows=[];
 const flush=()=>{if(!rows.length)return;const raw=JSON.stringify(rows),h=hash(raw);if(h.bytes>2000000)throw Error('History shard size');const path='packs/'+h.sha256+'.json';files[path]=raw;packs.push({path,...h,ids:rows.map(r=>r.key)});rows=[];};
 for(const e of entries){rows.push(e);if(rows.length===75)flush();}flush();
 const index={schema:1,kind:'history-excerpts',updatedAt:input.checkedAt,source:input.source,target:input.scope,covered:entries.length,packs};files['index.json']=JSON.stringify(index,null,2)+'\n';return {index,files};
}
if(require.main===module){const fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto');const input=JSON.parse(fs.readFileSync(process.argv[2],'utf8')),out=path.resolve(process.argv[3]);const result=buildHistoryPacks(input,s=>({bytes:Buffer.byteLength(s),sha256:createHash('sha256').update(s).digest('hex')}));for(const [name,raw] of Object.entries(result.files)){const dest=path.join(out,name);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest+'.tmp',raw);fs.renameSync(dest+'.tmp',dest);}console.log(JSON.stringify({covered:result.index.covered,target:result.index.target,shards:result.index.packs.length}));}
module.exports={buildHistoryPacks};
