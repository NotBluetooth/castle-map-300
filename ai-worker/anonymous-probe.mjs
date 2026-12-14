import assert from 'node:assert/strict';
const origin='https://notbluetooth.github.io';
const ovh='https://gpt-oss-120b.endpoints.kepler.ai.cloud.ovh.net/api/openai_compat/v1/chat/completions';
const exa='https://mcp.exa.ai/mcp?tools=web_search_exa,web_fetch_exa,web_search_advanced_exa';
const timeout=ms=>AbortSignal.timeout(ms);
const allowed=r=>['*',origin].includes(r.headers.get('access-control-allow-origin'));
async function preflight(name,url,headers){
 const r=await fetch(url,{method:'OPTIONS',headers:{Origin:origin,'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':headers},signal:timeout(20000)});
 console.log(name,'preflight',r.status,JSON.stringify(Object.fromEntries(r.headers)));
 return r.ok&&allowed(r)&&(/POST|\*/i.test(r.headers.get('access-control-allow-methods')||''));
}
function decode(s){try{return JSON.parse(s)}catch{const messages=s.split(/\r?\n/).filter(x=>x.startsWith('data:')).map(x=>{try{return JSON.parse(x.slice(5))}catch{return null}}).filter(Boolean);return messages.findLast(x=>x.result||x.error)||messages.at(-1)}}
let session='',protocol='';
async function rpc(method,params,id){
 const headers={Origin:origin,Accept:'application/json, text/event-stream','Content-Type':'application/json'};
 if(session)headers['Mcp-Session-Id']=session;
 if(protocol)headers['MCP-Protocol-Version']=protocol;
 const r=await fetch(exa,{method:'POST',headers,body:JSON.stringify({jsonrpc:'2.0',...(id===undefined?{}:{id}),method,params}),signal:timeout(35000)});
 session=r.headers.get('mcp-session-id')||session;
 const raw=await r.text(); console.log('Exa',method,r.status,'cors',allowed(r),'expose',r.headers.get('access-control-expose-headers'),'session',!!session, 'result',raw.slice(0,method==='tools/list'?18000:3500));
 if(!r.ok||!allowed(r))throw Error('Exa '+method+' unavailable for browser');
 if(id===undefined)return;
 const j=decode(raw);if(!j||j.error||j.result?.isError)throw Error('Exa '+method+' failed');return j.result;
}
const results=await Promise.allSettled([
 (async()=>{const cors=await preflight('OVH',ovh,'content-type');const r=await fetch(ovh,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({model:'gpt-oss-120b',messages:[{role:'user',content:'Reply with exactly the word OK.'}],max_tokens:128,temperature:0}),signal:timeout(45000)});const body=await r.text();console.log('OVH completion',r.status,'cors',allowed(r),body.slice(0,1800));assert.ok(cors&&r.ok&&allowed(r));assert.ok(JSON.parse(body).choices?.[0]?.message?.content);})(),
 (async()=>{assert.ok(await preflight('Exa',exa,'content-type,mcp-session-id,mcp-protocol-version'));const init=await rpc('initialize',{protocolVersion:'2025-06-18',capabilities:{},clientInfo:{name:'castle-map-300',version:'0.1.0'}},1);protocol=init.protocolVersion;await rpc('notifications/initialized',{});const tools=await rpc('tools/list',{},2);assert.ok(tools.tools.some(x=>x.name==='web_search_exa'));assert.ok(tools.tools.some(x=>x.name==='web_fetch_exa'));await rpc('tools/call',{name:'web_search_exa',arguments:{query:'小田原城 公式 営業時間',numResults:3}},3);await rpc('tools/call',{name:'web_fetch_exa',arguments:{urls:['https://odawaracastle.com/'],maxCharacters:3000}},4);})()
]);
for(const [i,r] of results.entries())console.log(i===0?'OVH':'Exa',r.status,r.status==='rejected'?String(r.reason):'PASS');
if(results.some(x=>x.status==='rejected'))process.exitCode=1;
