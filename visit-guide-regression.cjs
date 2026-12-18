'use strict';
const assert=require('node:assert/strict'),{build}=require('./visit-guide.js');
const src='https://example.org/official',base={site:{id:1,name:'試験城',area:'試験県',group:1},today:'2026-12-09'};
const get=(m,k)=>m.fields.find(x=>x.key===k);
let m=build(base);assert.equal(m.fields.length,9);assert.equal(get(m,'restricted').status,'missing');assert.equal(get(m,'duration').status,'missing');assert.equal(get(m,'stamp').status,'missing');
m=build({...base,audit:{station:{name:'A駅',km:2,source:src},fields:{access:{value:'A駅からバス、B停留所から徒歩8分。',source:src}}},addition:{routeScope:'trailhead_only'}});
assert.equal(get(m,'station').status,'reference');assert.match(get(m,'station').note,/全区間の所要時間は別途確認/);assert.match(get(m,'access').note,/登山口/);assert.equal(get(m,'duration').status,'missing');
m=build({...base,audit:{station:{name:'A駅',km:2,source:src}}});assert.match(get(m,'station').value,/直線/);assert.doesNotMatch(get(m,'station').value,/分/);
m=build({...base,addition:{visitStatus:'工事中の北側は立入禁止',visitStatusSource:src},audit:{fields:{walk:{value:'急な山道',source:src}}},legacy:{fields:[['stamp','受付','開館中',src]],history:{remains:'石垣が現存',source:src}},history:[{body:'戊辰戦争の拠点となった。',source:src,confirmed:true}]});
assert.equal(get(m,'restricted').status,'sourced');assert.equal(get(m,'equipment').status,'guidance');assert.equal(get(m,'stamp').status,'sourced');assert.equal(get(m,'remains').status,'sourced');assert.match(get(m,'school').value,/戊辰戦争/);
m=build({...base,site:{...base.site,visitGuide:{duration:{value:'30分',source:src,status:'sourced',checked:'2026-12-01',validUntil:'2026-12-02'}}}});assert.equal(get(m,'duration').status,'missing');
m=build({...base,site:{...base.site,visitGuide:{duration:{value:'約30分',source:src,status:'sourced',checked:'2026-12-09'}}}});assert.equal(get(m,'duration').status,'sourced');
m=build({...base,facility:true,site:{id:'x',name:'試験遺跡',verification:'directory',status:'文化財',exhibits:'戊辰戦争',official:src},story:{metadata:true,text:'戊辰戦争',sources:[['source',src]]}});assert.equal(get(m,'school').status,'missing');
assert.equal(Object.values(m.coverage).reduce((a,b)=>a+b,0),9);console.log('PASS: 9 fields, explicit sources, station scope, safety, stamp, curriculum, expired facts, directory records');

m=build({...base,research:{route:'JR函館駅から市電、タワーまで徒歩約10分。',accessSource:src,terrain:'石段あり。公式目安は拝観45〜90分。',temporary:[{kind:'restriction',start:'2026-10-01',end:'2027-02-28',text:'工事のため北側が規制。',source:src}]},audit:{fields:{access:{value:'公園入口から徒歩約5分。',source:src},public:{value:'9時〜17時、通常の休館日は別途確認。',source:src}}}});
assert.match(get(m,'station').value,/函館駅/);assert.match(get(m,'duration').value,/45〜90分/);assert.equal(get(m,'restricted').status,'sourced');
m=build({...base,audit:{fields:{public:{value:'9時〜17時、通常の休館日は別途確認。',source:src}}}});assert.notEqual(get(m,'restricted').status,'sourced');
console.log('PASS: station route fallback, recorded visit duration, date-bounded restrictions and no fake restrictions');

m=build({site:{id:17,name:'金山城',area:'群馬県',group:1},today:'2026-12-09'});assert.equal(m.transit[0].total,80);assert.equal(m.transit[0].steps[1].label,'登山・山道');assert.match(get(m,'duration').value,/60〜90分/);
m=build({site:{id:2,name:'五稜郭',area:'北海道',group:1},today:'2026-12-09'});assert.equal(m.transit[0].total,34);assert.equal(m.transit[1].total,27);assert.match(get(m,'stamp').value,/いたくら柳野/);
m=build({site:{id:19,name:'川越城',area:'埼玉県',group:1},today:'2026-12-09'});assert.equal(m.transit[0].total,null);assert.equal(m.transit[0].steps[0].minutes,null);assert.match(get(m,'duration').value,/55分/);
m=build({site:{id:78,name:'丸亀城',area:'香川県',group:1},today:'2026-12-09'});assert.equal(m.transit[0].total,null);
m=build({site:{id:17,name:'別の金山城',area:'試験県',group:1},today:'2026-12-09'});assert.equal(m.transit.length,0);
console.log('PASS: official route segments, separate hike time, route totals, missing bus time, exact site match');

m=build({site:{id:54,name:'大阪城',area:'大阪府',group:1},today:'2026-12-09'});assert.equal(m.transit[0].total,15);assert.equal(m.transit[0].totalMax,20);assert.match(get(m,'station').value,/15〜20分/);
m=build({site:{id:29,name:'松本城',area:'長野県',group:1},today:'2026-12-09'});assert.equal(m.transit[0].total,20);assert.equal(m.transit[1].total,null);assert.match(get(m,'duration').value,/45〜60分/);
m=build({site:{id:84,name:'高知城',area:'高知県',group:1},route:{route:'高知城前停留所から徒歩',source:src},today:'2026-12-09'});assert.equal(m.transit.length,1);assert.match(get(m,'duration').value,/60分/);
console.log('PASS: ranged walking time, partial bus routes and facts-only records');

const {routeTextParts}=require('./visit-guide.js');
const sample='高崎駅からバスで約30分、停留所から徒歩約15分。別の入口まで20分。';
const parts=routeTextParts(sample);assert.equal(parts.map(x=>x.text).join(''),sample);assert.equal(parts.filter(x=>x.mode).map(x=>x.text).join('/'),'バスで約30分/徒歩約15分');assert.equal(routeTextParts('駅から約20分。').filter(x=>x.mode).length,0);
console.log('PASS: legacy route highlighting preserves wording and never infers unnamed modes');

const {compactVisit}=require('./visit-guide.js');
let vm=compactVisit(build({site:{id:17,name:'金山城',area:'群馬県',group:1},today:'2026-12-09'}));
assert.equal(vm.preferred.total,80);assert.equal(vm.alternate.length,1);assert.equal(vm.terrainLabel,'山道・登山');assert.match(vm.compactTime,/60〜90分/);
vm=compactVisit(build({...base,addition:{visitStatus:'北側の工事区間は立入禁止',visitStatusSource:src}}));assert.match(vm.urgent.value,/立入禁止/);
vm=compactVisit(build(base));assert.equal(vm.uncertainPublic,true);assert.equal(vm.preferred,null);assert.equal(vm.compactTime,'');
vm=compactVisit(build({...base,site:{...base.site,kind:'山城'}}));assert.notEqual(vm.terrainLabel,'山道・登山');
vm=compactVisit(build({...base,site:{...base.site,visitGuide:{place:{value:'御殿の見学が中心。山を登る必要はない。',source:src,status:'sourced',checked:'2026-12-09'}}}}));assert.equal(vm.terrainLabel,'建物・展示の見学');
console.log('PASS: compact summary, primary public route, alternatives, restrictions, missing information and terrain distinction');

const {bearStatus}=require('./visit-guide.js');assert.equal(bearStatus({name:'八王子城',area:'東京都'}).status,'reported');assert.equal(bearStatus({name:'角館城',area:'秋田県'}).status,'closure_notice');assert.equal(bearStatus({name:'秋田城',area:'秋田県'}).status,'management_notice');assert.equal(bearStatus({name:'八王子城',area:'長野県'}).siteConfirmed,false);assert.equal(bearStatus({area:'沖縄県'}).status,'outside_regular_range');assert.equal(bearStatus({area:'北海道'}).status,'regional');assert.equal(bearStatus({area:'高知県'}).status,'regional');assert.equal(bearStatus({group:3}).status,'regional');assert.equal(bearStatus({}).status,'unknown');console.log('PASS: sourced bear notices and regional distribution are distinguished');

// A missing feed is not a local warning. Positive reports override distribution.
{
 const {setBearFeed,bearStatus}=require('./visit-guide.js'),edo={name:'江戸城',area:'東京都',lat:35.68832,lon:139.75439,address:'東京都千代田区千代田1'},chiba={name:'佐倉城',area:'千葉県',lat:35.72199,lon:140.21672};
 assert.equal(bearStatus(edo).status,'outside_regular_range');assert.equal(bearStatus(chiba).status,'outside_regular_range');assert.equal(bearStatus({name:'小机城',area:'神奈川県',address:'横浜市港北区'}).status,'regional');assert.equal(bearStatus({name:'山城',area:'東京都',address:'東京都青梅市'}).status,'habitat_region');assert.equal(bearStatus({name:'八王子城',area:'東京都'}).siteConfirmed,true);
 const now=new Date().toISOString().slice(0,10);assert(setBearFeed({schema:1,generated:now,areas:{'東京都':{name:'回帰検査専用',source:'https://www.kankyo.metro.tokyo.lg.jp/nature/animals_plants/bear/witness',checked:now,latest:now,points:[[35688,139754,now]]}}}));assert.equal(bearStatus(edo).status,'reported');assert.equal(bearStatus(chiba).status,'outside_regular_range');assert(setBearFeed({schema:1,generated:now,areas:{}}));
 console.log('PASS: regional distribution, exact location and recent positive observation precedence');
}

// Upcoming visit cards: no coordinate or time guessing, only exact IDs/names.
for(const [id,name,area] of [["43","犬山城","愛知県"],["49","小谷城","滋賀県"],["51","安土城","滋賀県"],["52","観音寺城","滋賀県"],["149","小牧山城","愛知県"],["Q1357421","清洲城","愛知県"],["Q1013195","長浜城","滋賀県"],["Q10928494","坂本城","滋賀県"],["history-20261218-komaki-iwasakiyama","岩崎山砦跡（小牧・長久手の戦い）","愛知県"],["history-20261218-komaki-kanishimizu","蟹清水砦跡（小牧・長久手の戦い）","愛知県"],["history-20261218-inuyama-hachiman","八幡林古戦場（羽黒の戦い）","愛知県"]]){const m=build({site:{id,name,area},facility:id.startsWith('history-'),today:'2026-12-18'});assert.equal(m.fields.length,9);assert(m.priority,name);assert(m.practical.length>=2,name);for(const row of m.practical)assert(row.sources.every(x=>x.startsWith('https://')));}
let odani=build({site:{id:49,name:'小谷城',area:'滋賀県'},today:'2026-12-18'});assert.equal(odani.transit[0].total,30);assert.equal(odani.transit[1].total,70);assert.match(get(odani,'restricted').value,/11\/23/);assert.match(odani.service.fee,/350円/);assert.match(odani.service.closed,/火曜/);assert.match(get(odani,'place').value,/比高約400m/);
let komaki=build({site:{id:149,name:'小牧山城',area:'愛知県'},today:'2026-12-18'});assert.equal(komaki.transit[0].total,35);assert.equal(komaki.transit[1].total,null);assert.match(komaki.service.fee,/18歳以下無料/);
let azuchi=build({site:{id:51,name:'安土城',area:'滋賀県'},today:'2026-12-18'});assert.equal(azuchi.transit[0].total,20);assert.match(azuchi.service.fee,/高校生以下200円/);assert.match(get(azuchi,'place').value,/110m/);
let kan=build({site:{id:52,name:'観音寺城',area:'滋賀県'},today:'2026-12-18'});assert.equal(kan.transit[3].total,null);assert.match(get(kan,'restricted').value,/冬季通行止め/);
let saka=build({site:{id:'Q10928494',name:'坂本城',area:'滋賀県'},today:'2026-12-18'});assert.match(get(saka,'restricted').value,/見学不可/);assert.equal(saka.transit[0].total,null);
assert.equal(build({site:{id:149,name:'小牧山城',area:'滋賀県'}}).priority,false);
console.log('PASS: Aichi and Shiga priority visits, mountain segments, source/identity checks and winter restrictions');
