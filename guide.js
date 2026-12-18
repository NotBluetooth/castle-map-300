'use strict';
(()=>{
const $=id=>document.getElementById(id), A=window.CASTLE_GUIDE_ADDITIONS||{}, D=window.CASTLE_ACCURACY_DATA||{}, labels=['未判定','良好','普通','悪い','かなり悪い'];
const walkSegments=window.CASTLE_WALK_SEGMENTS||{};
const stationSource='https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N02-2024.html';
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
function link(parent,label,url){try{const u=new URL(url);if(u.protocol!=='https:')return;const a=el('a',label);a.href=u.href;a.target='_blank';a.rel='noopener noreferrer';parent.append(a);}catch{}}
function button(text,fn){const b=el('button',text);b.type='button';b.onclick=fn;return b;}
function note(parent,text){parent.append(el('p',text,'guide-note'));}
function field(parent,label,value,c){const row=el('div',null,'guide-field'),dd=el('dd',null,value?'':'guide-missing');if(c&&window.CASTLE_PEOPLE)window.CASTLE_PEOPLE.chips(dd,c);else dd.textContent=value||'未確認';row.append(el('dt',label),dd);parent.append(row);}
function sourceList(parent,items){const seen=new Set(),r=el('div',null,'guide-sources');for(const [name,u] of items){if(!u||seen.has(u))continue;seen.add(u);link(r,name,u);}if(r.children.length){const d=el('details',null,'guide-source-fold');d.append(el('summary','出典・公式案内（'+r.children.length+'件）'),r);parent.append(d);}}
function officialSearch(c,suffix){const u=new URL('https://www.google.com/search');u.searchParams.set('q',`${c.group===3?c.place||c.name:c.name} ${c.area} ${suffix}`);return u.href;}
function data(c){return window.CASTLE_RESEARCH?.[c.id]||{};}
function grade(w){return w<=10?1:w<=20?2:w<=40?3:4;}
function access(c){const d=data(c),a=A[c.id]||{};const now=new Date(),month=now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0');if(!a.ratingBlocked&&Number.isInteger(a.level)&&a.level>=1&&a.level<=4&&a.ratingMonth===month&&(new Set(a.ratingSources||[]).size>=4||(new Set(a.ratingSources||[]).size>=2&&['weekday-out','weekday-return','weekend-out','weekend-return'].every(x=>a.ratingCoverage?.includes(x)))))return {kind:'verified',grade:a.level,label:'アクセス'+labels[a.level],detail:a.ratingReason,route:a.route||d.route,source:a.accessSource||d.accessSource};const segment=walkSegments[c.id];const today=month+'-'+String(now.getDate()).padStart(2,'0');const seasonalExpired=typeof a.walkValidUntil==='string'&&today>a.walkValidUntil;const w=seasonalExpired?null:Number.isFinite(a.walk)?a.walk:typeof d.walk==='number'&&Number.isFinite(d.walk)?d.walk:segment?.minutes??null;const u=a.walkSource||a.accessSource||d.accessSource;if(w!==null&&w>=0&&u)return {kind:'walk',grade:grade(w),label:(a.routeScope==='trailhead_only'?'登山口までの区間：':'徒歩負担：')+labels[grade(w)]+'（暫定）',detail:(a.walkSegment?a.walkSegment+'：':segment&&!Number.isFinite(a.walk)&&!Number.isFinite(d.walk)?segment.segment+'：':'公式案内の一経路：')+'徒歩約'+w+'分。登城・運行間隔・乗換・帰路・代替経路は別に確認。',route:a.route||d.route,source:u};if(a.walkDistance?.text&&a.walkDistance?.source)return {kind:'distance',grade:0,label:'総合評価：未判定',detail:a.walkDistance.segment+'：'+a.walkDistance.text+'（出典の距離表記。徒歩時間に換算しない）',route:a.route||d.route,source:a.accessSource||a.walkDistance.source};const st=d.stationCandidate;if(st&&Number.isFinite(st.km)&&!st.notSuggested&&st.km<=10)return {kind:'distance',grade:0,label:'総合評価：未判定',detail:'駅候補 '+st.name+' ／ 直線約'+st.km.toFixed(1)+'km。実際の徒歩経路・運行状況・登城口とは異なる。',route:a.route||d.route,source:a.accessSource||d.accessSource};return {kind:'pending',grade:0,label:'総合評価：未判定',detail:'判断に必要な往復時刻表・歩行条件が未照合。',route:a.route||d.route,source:a.accessSource||d.accessSource};}
// Visitor recommendation is distinct from confirmed physical difficulty.
const BEGINNER_RESEARCH=[
{"names":["江戸城","江戸城跡","皇居東御苑"],"area":"東京都","key":"recommended","reason":"旧江戸城の本丸・二の丸等が公開庭園として整備されている。","source":"https://www.kunaicho.go.jp/visit/higashigyoen/index.html","sources":[],"checked":"2026-12-09","details":{"access":"大手町駅から大手門まで徒歩約5分。","walk":"整備された園路。天守台・坂道もあり、見学範囲を自由に選べる。","learning":"天守台・石垣・門・番所と大手休憩所の歴史解説。","public":"入園無料、事前予約不要。季節別の公開時間・休園日あり。"},"tip":"大手門から本丸・二の丸へ。天守がなくても城の規模を体感できる。"},
{"names":["仙台城","仙台城跡","青葉城"],"area":"宮城県","key":"recommended","reason":"本丸まで観光バスがあり、騎馬像・石垣・復元展示で歴史を理解しやすい。","source":"https://www.city.sendai.jp/shisekichosa/sendaijoaccess.html","sources":["https://www.city.sendai.jp/bunkazai-kanri/kennbunnkann.html","https://www.city.sendai.jp/shisekichosa/sendaijoqa.html"],"checked":"2026-12-09","details":{"access":"仙台駅からるーぷる仙台約23分、仙台城跡下車。","walk":"地下鉄国際センター駅からは上り約20分。バスなら本丸近くまで移動できる。","learning":"石垣、政宗公騎馬像、見聞館の本丸大広間模型と石垣モデル。","public":"見聞館9:00〜17:00、無料。"},"tip":"初回は観光バスで本丸へ、見聞館と石垣を巡る。"},
{"names":["佐賀城","佐賀城跡","佐賀県立佐賀城本丸歴史館"],"area":"佐賀県","key":"recommended","reason":"復元御殿の歴史館で幕末の佐賀藩を学べる、市街地の平城。","source":"https://saga-museum.jp/sagajou/information/","sources":["https://saga-museum.jp/sagajou/access/"],"checked":"2026-12-09","details":{"access":"佐賀駅から徒歩約25分、または佐賀城跡・博物館前へ市営バス。","walk":"平城。御殿内は畳敷きで靴を脱いで見学する。","learning":"鯱の門・復元本丸御殿・歴史館。","public":"9:30〜18:00、入館無料（募金協力）。"},"tip":"バスを利用して本丸歴史館と鯱の門を巡る。"},
{"names":["山中城","山中城跡","山中城跡公園"],"area":"静岡県","key":"conditional","reason":"山城だが、障子堀・畝堀が見えるよう史跡公園として整備されている。登山装備が必要な山城と区別する。","source":"https://www.city.mishima.shizuoka.jp/site/kanko/32829.html","sources":["https://www.city.mishima.shizuoka.jp/page/1542.html"],"checked":"2026-12-09","details":{"access":"三島駅からバス、山中城跡停留所から徒歩約8分（収録済み案内）。","walk":"起伏のある土の城。2027年3月末まで一部通行止め予定。","learning":"復元整備された障子堀・畝堀。土の城の構造が見分けやすい。","public":"史跡公園。工事規制区域には立ち入らない。"},"tip":"晴れた日に整備された見学路だけを巡る。"},
{"names":["弘前城","弘前城跡","弘前公園"],"area":"青森県","key":"recommended","reason":"天守・堀・門が見どころの整備された公園。初回の城巡りにも向く。","source":"https://www.hirosakipark.or.jp/hirosakipark/","sources":["https://www.hirosakipark.or.jp/johokan/index.html"],"checked":"","evidence":"収録済み個別資料を再評価","details":{"access":"弘前駅からバス、市役所前公園入口等から徒歩約10分。","walk":"公園内を散策。冬季の積雪、石垣工事等の規制は確認。","learning":"現存城郭建築・堀と弘前城情報館。","public":"有料区域の開園・公開時期は公式案内。"},"tip":"情報館と公開中の門・天守周辺を巡る。"},
{"names":["盛岡城","盛岡城跡","盛岡城跡公園"],"area":"岩手県","key":"recommended","reason":"市街地の公園で石垣が分かりやすく、隣接の歴史文化館と組み合わせやすい。","source":"https://www.city.morioka.iwate.jp/kurashi/midori/koen/1010491","sources":["https://www.city.morioka.iwate.jp/shisetsu/kosodate/dakko/1007318.html"],"checked":"","evidence":"収録済み個別資料を再評価","details":{"access":"盛岡駅から歴史文化館へ徒歩約20分、盛岡城跡公園バス停から同館へ約4分。","walk":"丘陵の公園で階段・坂がある。","learning":"石垣・曲輪と隣接するもりおか歴史文化館。","public":"城跡公園の案内あり。"},"tip":"石垣と歴史文化館を巡る。"},
{"names":["足利氏館","足利氏宅跡"],"area":"栃木県","key":"recommended","reason":"市街地に土塁・堀が残り、鑁阿寺境内から館の構造を理解しやすい。","source":"https://www.city.ashikaga.tochigi.jp/industory/000061/000334/p002763.html","sources":[],"checked":"","evidence":"収録済み個別資料を再評価","details":{"access":"JR足利駅から徒歩約7分、東武足利市駅から約10分。","walk":"平地の方形館跡。","learning":"土塁、水堀、歴史建築。近くに足利学校がある。","public":"境内の見学と本堂等の特別拝観条件は別。"},"tip":"まず堀と土塁、境内を散策する。"},
{"names":["佐倉城","佐倉城跡","佐倉城址公園"],"area":"千葉県","key":"recommended","reason":"土塁や空堀の残る公園。国立歴史民俗博物館と一緒に楽しめるため初心者にも向く。","source":"https://www.city.sakura.lg.jp/soshiki/koenryokuchika/3/13/4609.html","sources":["https://www.rekihaku.ac.jp/information/basicinfo/"],"checked":"","evidence":"収録済み個別資料を再評価","details":{"access":"京成佐倉駅から公園へ徒歩約20分、博物館方面のバス停から約5分。","walk":"公園内に起伏がある。","learning":"空堀・土塁・角馬出し。隣接する国立歴史民俗博物館。","public":"城址公園と博物館の公開時間は別。"},"tip":"城址公園の整備された道を歩き、博物館で歴史を学ぶ。"},
{"names":["武田氏館","武田氏館跡","躑躅ヶ崎館"],"area":"山梨県","key":"recommended","reason":"堀・土塁を残す平城の館跡で、隣接の信玄ミュージアムで武田氏を学べる。","source":"https://kofu-tourism.com/spot/index.php?p=11","sources":["https://shingenmuseum.com/"],"checked":"","evidence":"収録済み個別資料を再評価","details":{"access":"甲府駅からバス約10分で武田神社下車。徒歩の場合約30分。","walk":"市街地の館跡。","learning":"武田氏館の遺構、信玄ミュージアムの展示。","public":"館跡と資料館・神社の公開条件は別。"},"tip":"バスを利用し、館跡とミュージアムを組み合わせる。"},
{"names":["松代城","松代城跡"],"area":"長野県","key":"recommended","reason":"門・堀・石垣の整備された平城。周囲の城下町と一緒に学びやすい。","source":"https://www.matsushiro-kankou.com/spot/spot-599/","sources":[],"checked":"","evidence":"収録済み個別資料を再評価","details":{"access":"長野駅からバス約30分、松代駅停留所から徒歩約5分。","walk":"平城の整備された見学範囲。","learning":"復元された門・堀・石垣と真田家ゆかりの周辺施設。","public":"公開範囲・時間は公式案内を参照。"},"tip":"本丸周辺と城下町を散策。"},
{"names":["一乗谷城","一乗谷朝倉氏遺跡"],"area":"福井県","key":"conditional","reason":"谷の復原町並・館跡・博物館は初心者向け。山頂の一乗谷城山とは分けて判定する。","source":"https://www.fuku-e.com/spot/detail_1002.html","sources":["https://asakura-museum.pref.fukui.lg.jp/about/guidance"],"checked":"","evidence":"収録済み個別資料を再評価","details":{"access":"一乗谷駅から遺跡へ徒歩約15分。博物館は駅から約3分。","walk":"谷の遺跡見学と山上の城への登山は別。","learning":"朝倉氏の城下町、館跡、原寸再現や発掘遺構を展示する博物館。","public":"博物館と復原町並等の公開条件は別。"},"tip":"初回は谷の遺跡・博物館のみ。山頂の城は登山経験を積んでから。"},
{"names":["明石城","明石城跡"],"area":"兵庫県","key":"recommended","reason":"駅前の城跡公園。石垣と現存櫓が分かりやすく普通の観光で楽しめる。","source":"https://www.akashijo.jp/guide/index.html","sources":[],"checked":"","evidence":"収録済み個別資料を再評価","details":{"access":"JR・山陽明石駅から北へ徒歩約5分。","walk":"公園内の坂や石段がある。","learning":"現存櫓・石垣・堀。","public":"公園散策自由、櫓内部は公開日限定。"},"tip":"公園から櫓・石垣を見学。"},
{"names":["徳島城","徳島城跡"],"area":"徳島県","key":"recommended","reason":"城跡公園・博物館・庭園があり、藩の歴史を理解しやすい。山上本丸に登らなくても学べる。","source":"https://www.city.tokushima.tokushima.jp/johaku/riyoannai.html","sources":[],"checked":"","evidence":"収録済み個別資料を再評価","details":{"access":"徳島駅から城博物館まで徒歩約10分。鷲の門前バス停から約5分。","walk":"山麓の博物館・庭園と城山本丸への登りは別。","learning":"徳島城博物館、旧表御殿庭園、鷲の門、石垣。","public":"博物館9:30〜17:00（入場16:30まで）。"},"tip":"博物館・庭園を中心に、体力に合わせ城山へ。"},
{"names":["湯築城","湯築城跡"],"area":"愛媛県","key":"recommended","reason":"道後公園の歴史公園。土塁・堀・展示施設で中世城郭を理解しやすい。","source":"https://dogokouen.jp/access/","sources":["https://dogokouen.jp/"],"checked":"","evidence":"収録済み個別資料を再評価","details":{"access":"松山駅から市内電車で約20分、道後公園停留場下車すぐ。","walk":"整備された公園の見学。高台などの起伏は別。","learning":"湯築城資料館、遺構、公開公園。","public":"資料館9:00〜17:00（収録済み案内）。"},"tip":"資料館を見てから堀・土塁を巡る。"},
{"names":["熊本城","熊本城跡"],"area":"熊本県","key":"recommended","reason":"大規模な観光城郭と歴史体験展示があり、初めてでも理解しやすい。ただし復旧工事中のため指定経路のみ。","source":"https://kumamoto-guide.jp/spots/detail/122/1000","sources":["https://sakuranobaba-johsaien.jp/waku-index/"],"checked":"","evidence":"収録済み個別資料を再評価","details":{"access":"桜町バスターミナルから二の丸広場へ徒歩約15分。熊本駅から周遊バスの案内あり。","walk":"整備・公開された観覧経路を利用。工事中の立入制限に従う。","learning":"天守・石垣と熊本城ミュージアムわくわく座の体験・映像展示。","public":"公開範囲は復旧工事の状況で変更あり。"},"tip":"公式観覧ルートとわくわく座を中心に見学。"},
{"names":["郡上八幡城"],"area":"岐阜県","key":"conditional","reason":"山城だが天守が観光施設として公開されている。整備された登城路があり、険しい山城とは区別する。","source":"https://www.hachiman-castle.com/access/","sources":["https://hachiman-castle.com/guide"],"checked":"","evidence":"収録済み個別資料を再評価","details":{"access":"城下町プラザから天守へ徒歩約20分。","walk":"つづら折りの上り坂。歩行や階段の負担あり。","learning":"木造再建天守、歴史展示、城下町。","public":"季節別の観覧案内あり。"},"tip":"城下町と天守の見学を分けて、坂を無理なく上る。"},
{"names":["諏訪原城","諏訪原城跡"],"area":"静岡県","key":"conditional","reason":"土の城だがビジターセンターで構造を学び、遺構を見学できる。城跡の起伏・堀に注意。","source":"https://shimada-ta.jp/tourist/suwaharajyouato/","sources":["https://www.city.shimada.shizuoka.jp/institution/list/suwaharavisitor/"],"checked":"","evidence":"収録済み個別資料を再評価","details":{"access":"金谷駅から徒歩約25分、最寄りバス停から約5分の案内あり。","walk":"土の城郭の堀や曲輪を歩く。","learning":"ビジターセンターの模型・復元図と城郭遺構。","public":"ビジターセンター10:00〜16:00（収録済み案内）。"},"tip":"最初に模型で堀の見方を学び、整備されたルートで巡る。"},
{"names":["小牧山城","小牧山城跡"],"area":"愛知県","key":"conditional","reason":"市街地の低い山に情報館と山上の歴史館があり、城の知識を得ながら巡れる。","source":"https://komakiyama.com/access/","sources":["https://www.city.komaki.aichi.jp/admin/soshiki/kyoiku/komakiyama01/1/1/1/1/riyou/53054.html"],"checked":"","evidence":"収録済み個別資料を再評価","details":{"access":"小牧駅から案内施設まで徒歩約20分。小牧山前バスの案内あり。","walk":"山麓から山頂までの上りは別途必要。","learning":"れきしるこまきの模型・映像と山上の歴史館。","public":"情報館・歴史館の公開時間を確認。"},"tip":"麓の情報館を先に見学し、山上は無理のない範囲で。"},
{"names":["三原城","三原城跡"],"area":"広島県","key":"recommended","reason":"駅から直接見られる天主台跡。大きな石垣が明瞭で、気軽に歴史を楽しめる。","source":"https://www.city.mihara.hiroshima.jp/kankou/mihara.html","sources":["https://www.city.mihara.hiroshima.jp/soshiki/50/185775.html"],"checked":"","evidence":"収録済み個別資料を再評価","details":{"access":"JR三原駅から徒歩0分の案内。","walk":"駅直結の見学範囲。","learning":"天主台跡と石垣。近くの市歴史民俗資料館。","public":"駅構内からの見学案内あり。"},"tip":"天主台と資料館を組み合わせる。"},
{"names":["唐津城"],"area":"佐賀県","key":"recommended","reason":"天守と展示がある市街地の観光城郭。階段の代わりに昇降設備を使える経路がある。","source":"https://www.city.karatsu.lg.jp/page/4578.html","sources":["https://www.karatsu-kankou.jp/history_and_culture/detail/181"],"checked":"","evidence":"収録済み個別資料を再評価","details":{"access":"唐津駅から徒歩約20分。","walk":"石段222段。昇降設備の利用条件は公式案内を確認。","learning":"天守内の郷土博物館、石垣と景観。","public":"天守9:00〜17:00（収録済み案内）。"},"tip":"昇降設備が利用できる日は活用して天守へ。"},
{"names":["川越城","川越城跡","川越城本丸御殿"],"area":"埼玉県","key":"recommended","reason":"城巡りが初めての人に向く、市街地の公開史跡。現存する御殿を見学でき、城郭の知識や登山装備は不要。","source":"https://www.city.kawagoe.saitama.jp/museum/honmaru/1011573.html","sources":["https://www.city.kawagoe.saitama.jp/museum/1013701/1013703.html"],"checked":"2026-12-09","details":{"access":"川越駅・本川越駅からバス。博物館前から徒歩約1分（収録済み交通案内）。","walk":"平城。御殿の見学が中心で、山を登る必要はない。","learning":"本丸御殿の現存玄関と復元家老詰所。隣接する市立博物館で川越の歴史を学べる。","public":"本丸御殿9:00〜17:00（入館16:30まで）。通常の休館日は別途確認。"},"tip":"まず本丸御殿、続いて市立博物館。城郭跡全体を探し回らなくても十分楽しめる。"},
{"names":["水戸城","水戸城跡","水戸城大手門"],"area":"茨城県","key":"recommended","reason":"平山城という分類でも、市街地に復元大手門と展示施設が整備されており、初めての城巡りに適している。","source":"https://www.city.mito.lg.jp/site/kankouinfo/28328.html","sources":["https://mitokoumon.com/facility/historic/ninomarutenjikan/"],"checked":"2026-12-09","details":{"access":"水戸駅北口から大手門まで徒歩約10分。","walk":"市街地の台地。大手門・二の丸・弘道館周辺を中心に見学できる。","learning":"大手門、二の丸展示館、弘道館で城と藩の歴史を学べる。","public":"大手門外観は無料・24時間公開。二の丸展示館は9:00〜16:30。"},"tip":"大手門・二の丸展示館・弘道館を組み合わせる。"},
{"names":["小田原城","小田原城跡"],"area":"神奈川県","key":"recommended","reason":"駅から近い観光城郭。天守と関連展示があり、予備知識なしでも北条氏や城の構造を学べる。","source":"https://www.odawaracastle.com/info/","sources":["https://www.odawaracastle.com/access/"],"checked":"2026-12-09","details":{"access":"小田原駅から徒歩約10分。","walk":"平山城だが、観光整備された城址公園。天守内部等には階段がある。","learning":"天守閣と常盤木門SAMURAI館の展示。","public":"通常9:00〜17:00（入館16:30まで）。天守・SAMURAI館共通券。"},"tip":"大手門側から城内を巡り、天守と展示を見る。"},
{"names":["岡崎城","岡崎城跡","岡崎城公園"],"area":"愛知県","key":"recommended","reason":"公園として整備され、天守と家康館で歴史を理解しやすい。平山城でも本格的な登山は不要。","source":"https://okazaki-kanko.jp/okazaki-park/access","sources":["https://okazaki-kanko.jp/okazaki-park/guide/3/","https://okazaki-kanko.jp/okazaki-park/feature/okazakijo/riyouannai"],"checked":"2026-12-09","details":{"access":"東岡崎駅・中岡崎駅から徒歩約15分。康生町バス停から徒歩約5分。","walk":"市街地の城址公園。天守や園内の階段・坂はある。","learning":"岡崎城天守と三河武士のやかた家康館の常設展示。","public":"天守・家康館9:00〜17:00（入館16:30まで）。"},"tip":"天守と家康館をセットで回る。"},
{"names":["姫路城","姫路城跡"],"area":"兵庫県","key":"recommended","reason":"日本の城を初めて見学する人にも適した、建物や石垣が明瞭な観光城郭。天守の階段と混雑には注意する。","source":"https://www.city.himeji.lg.jp/faq/faq_detail.php?frmId=241","sources":["https://www.city.himeji.lg.jp/castle/0000007734.html"],"checked":"2026-12-09","details":{"access":"姫路駅から徒歩約15分またはバス（収録済み公式交通案内）。","walk":"城内の坂・石段、天守内部の階段がある。城全体の通常見学は約1時間半〜2時間。","learning":"現存天守群、門・櫓・石垣など、実物を見て城の構造を理解できる。","public":"公開される城内を通常の観覧経路で見学。混雑期は待ち時間あり。"},"tip":"主要ルートから始め、天守内部は体力に合わせて見学。"},
{"names":["名古屋城","名古屋城跡"],"area":"愛知県","key":"recommended","reason":"駅から近く、復元本丸御殿など明瞭な見どころがある。天守内部には入れないが、城の初回見学には適している。","source":"https://www.nagoyajo.city.nagoya.jp/info/faq/","sources":["https://www.nagoyajo.city.nagoya.jp/info/","https://faq.city.nagoya.jp/faq/detail.aspx?id=753"],"checked":"2026-12-09","details":{"access":"名古屋城駅から徒歩約5分（収録済み交通案内）。","walk":"観光整備された平城。石畳や園内の歩行はある。","learning":"本丸御殿、西の丸御蔵城宝館、堀・石垣。","public":"天守内部は休館中。御殿や城宝館等の公開案内を確認。"},"tip":"本丸御殿と城宝館を優先。天守は外観から見学。"},
{"names":["犬山城","犬山城跡"],"area":"愛知県","key":"recommended","reason":"現存天守と城下町を楽しめる観光城郭。平山城という種別だけでは初心者向けから外さない。","source":"https://inuyama-castle.jp/guidance/","sources":["https://inuyama-castle.jp/access/","https://inuyama-castle.jp/news/detail/256/?date=2026"],"checked":"2026-12-09","details":{"access":"犬山駅から城下町を経由して徒歩約20分。","walk":"券売所までは大手道がおすすめ。天守内部は狭く急な階段がある。","learning":"現存天守と城下町。実際の建物から城の構造が分かる。","public":"天守内部は通常公開。2027年1月4日〜2月28日予定の4階一部制限に注意。"},"tip":"歩きやすい靴で大手道へ。天守階段は無理せず、外観だけでも楽しめる。"},
{"names":["松山城"],"area":"愛媛県","key":"recommended","reason":"山上にあるが、ロープウェイ・リフトを使えば一般の観光客でも行きやすい。天守と本丸広場の見学を推奨。","source":"https://www.matsuyamajo.jp/guide/access.html","sources":["https://www.matsuyamajo.jp/info/post-58.html","https://www.matsuyamajo.jp/guide/"],"checked":"2026-12-09","details":{"access":"ロープウェイ前バス停から駅舎へ。山頂駅から天守まで徒歩約10分。","walk":"ロープウェイで登山区間を短縮できる。山上の坂・階段は残る。","learning":"現存天守・門・石垣と城内展示。","public":"ロープウェイ・リフトは2026年12月9日時点の公式案内では平常運行。リフトは雨天運休。"},"tip":"ロープウェイ往復で本丸を見学。徒歩登城は初回の必須条件にしない。"},
{"names":["丸亀城","丸亀城跡"],"area":"香川県","key":"conditional","reason":"歴史初心者にも見どころが多いが、天守へは急な見返り坂を上る。山下曲輪の門や資料館だけなら訪問しやすい。","source":"https://www.city.marugame.lg.jp/site/castle/2897.html","sources":["https://www.city.marugame.lg.jp/site/castle/7454.html","https://www.city.marugame.lg.jp/site/castle/2916.html"],"checked":"2026-12-09","details":{"access":"丸亀駅から大手門まで徒歩約15分、天守まではさらに約20分（収録済み公式案内）。","walk":"大手門・資料館は山下曲輪。天守へは急坂。","learning":"現存天守、石垣、大手門、丸亀市立資料館。","public":"天守・大手一の門内部9:00〜16:30（天守入城16:00まで）。"},"tip":"最初は大手門と資料館。坂を上れる場合だけ天守へ。"},
{"names":["金山城","金山城跡"],"area":"群馬県","key":"not_recommended","reason":"歴史初心者の初めての城巡りでは後回しを推奨。徒歩・公共交通中心だと長いアプローチに加えて山道を歩く必要がある。","source":"https://www.city.ota.gunma.jp/page/4140.html","sources":["https://www.city.ota.gunma.jp/page/4167.html"],"checked":"2026-12-09","details":{"access":"太田駅からガイダンス施設まで徒歩約50分、実城までさらに約30分。","walk":"山道・上り坂。ガイダンス施設から西山コース約30分。山上駐車場からは舗装路約15分だが車利用が前提。","learning":"石垣・日ノ池・虎口などの遺構。ガイダンス施設で解説を学べる。","public":"史跡の案内あり。雨・凍結時の登城は特に慎重に。"},"tip":"初回はガイダンス施設など平地側にとどめ、山上は登山経験を積んでから。"},
{"names":["備中松山城"],"area":"岡山県","key":"not_recommended","reason":"現存天守は魅力的だが、公共交通と徒歩だけでは山道の負担が大きい。城巡りを始めたばかりの人の最初の一城には勧めない。","source":"https://www.city.takahashi.lg.jp/site/bichu-matsuyama/access.html","sources":["https://www.city.takahashi.lg.jp/soshiki/9/matsuyamajou-noriaitaxi124215.html"],"checked":"2026-12-09","details":{"access":"高梁バスセンターから循環バスで登山口へ約10分、山道を約50分。備中高梁駅から全徒歩なら約90分。","walk":"山城の登城道。予約制乗合タクシー利用でもふいご峠から徒歩約20〜30分。","learning":"現存天守と山城の遺構。","public":"公式の登城整理バス・交通案内を参照。"},"tip":"普通の観光で訪れやすい平城から始める。訪れるなら登城バスや予約制乗合タクシー・山歩きの準備を。"},
{"names":["勝連城","勝連城跡"],"area":"沖縄県","key":"conditional","reason":"整備された観光史跡と歴史文化施設があるので、山城でも城巡り初心者が理解しやすい。ただし石段と天候に注意。","source":"https://www.katsuren-jo.jp/faq/","sources":["https://www.okinawastory.jp/spot/1403/"],"checked":"2026-12-09","details":{"access":"西原バス停から城跡まで徒歩約10分（収録済み交通案内）。","walk":"三の曲輪より上には勾配のある石段。雨天は滑りやすい。城跡見学約40〜50分。","learning":"石垣とあまわりパーク歴史文化施設の常設展示・映像。","public":"公開施設の案内あり。城跡と展示室を合わせて見学可能。"},"tip":"まず麓の歴史文化施設で城の構造を知り、晴天時に曲輪を歩く。"},
{"names":["岐阜城","岐阜城跡"],"area":"岐阜県","key":"not_recommended","reason":"通常はロープウェーで初心者も訪問できる山城だが、現在は天守が改修休館中で、ロープウェーも点検整備運休中。今は山頂を初回の目的地にしない。","source":"https://www.city.gifu.lg.jp/shitsumon/kanko/1010077/1010080.html","sources":["https://www.gifucvb.or.jp/sightseeing/gifu-castle.php"],"checked":"2026-12-09","details":{"access":"通常は岐阜公園からロープウェー約4分、山頂駅から徒歩約8分。現期間は運休。","walk":"山頂駅からも坂道と階段がある。運休中は徒歩登山が必要。","learning":"山上の城と史料展示室は通常見学対象だが、天守は改修休館中。","public":"天守休館は2027年10月末予定。ロープウェー運休は2026年12月1日〜28日・2027年1月7日〜2月16日予定。"},"tip":"今回は岐阜公園・山麓の歴史施設を優先。運行と公開再開後に改めて山上へ。","validFrom":"2026-12-01","validUntil":"2026-12-28"},
{"names":["岐阜城","岐阜城跡"],"area":"岐阜県","key":"not_recommended","reason":"天守改修休館とロープウェー点検運休が重なるため、初めての城巡りでは山頂を後回しにする。","source":"https://www.city.gifu.lg.jp/shitsumon/kanko/1010077/1010080.html","sources":["https://www.gifucvb.or.jp/sightseeing/gifu-castle.php"],"checked":"2026-12-09","details":{"access":"通常はロープウェー利用だが2027年1月7日〜2月16日予定で運休。","walk":"徒歩登山が必要になる期間。","learning":"天守の展示は休館中。","public":"天守は2027年10月末まで休館予定。"},"tip":"岐阜公園・山麓の歴史施設を優先。","validFrom":"2027-01-07","validUntil":"2027-02-16"},
{"names":["岐阜城","岐阜城跡"],"area":"岐阜県","key":"conditional","reason":"通常はロープウェーで観光できる山城。天守の改修休館中は見学できる範囲が限られる。","source":"https://www.city.gifu.lg.jp/shitsumon/kanko/1010077/1010080.html","sources":["https://www.gifucvb.or.jp/sightseeing/gifu-castle.php"],"checked":"2026-12-09","details":{"access":"通常、岐阜公園からロープウェー4分、山頂駅から徒歩8分。点検運休期間を除く。","walk":"山頂駅から坂・階段。","learning":"山上の城跡・外観。天守内部の展示は休館中。","public":"2027年10月末まで天守休館予定。"},"tip":"ロープウェー運行日に山麓と許可された山上の見学範囲を巡る。","validUntil":"2027-10-31"},
{"names":["高松城","高松城跡","玉藻公園"],"area":"香川県","key":"recommended","reason":"駅に隣接した整備済みの水城。堀・櫓など見どころが分かりやすい。","source":"https://www.city.takamatsu.kagawa.jp/kurashi/kurashi/shisetsu/park/tamamo/bunzai201806.html","sources":[],"checked":"","details":{"access":"JR高松駅から徒歩約5分、高松築港駅から約2分。","walk":"市街地の平城・水城。山歩き不要。","learning":"堀、櫓、門などの城郭遺構。","public":"玉藻公園として公開。"},"tip":"庭園と櫓・堀を散策する。","evidence":"収録済み個別資料を再評価"},
{"names":["彦根城","彦根城跡"],"area":"滋賀県","key":"recommended","reason":"市街地の観光城郭。現存天守と城郭建築を理解しやすく、初心者にも向く。","source":"https://www.hikoneshi.com/access/","sources":[],"checked":"","details":{"access":"彦根駅から徒歩約15分。","walk":"天守への石段・天守内部の階段がある。","learning":"現存天守や門、石垣。","public":"通常の公開観覧ルートで見学。"},"tip":"本丸までの石段は休みながら。","evidence":"収録済み個別資料を再評価"},
{"names":["七尾城","七尾城跡"],"area":"石川県","key":"not_recommended","reason":"山麓から山上まで長く、初回の城巡りでは負担が大きい。","source":"https://www.hot-ishikawa.jp/spot/detail_5992.html","sources":[],"checked":"","details":{"access":"城史資料館前から徒歩約40分。","walk":"山麓からの散策コースは往復約150分。","learning":"山城遺構と石垣。","public":"収録資料には一部通行規制の案内あり。"},"tip":"まず城史資料館で縄張りを学ぶ。","evidence":"収録済み個別資料を再評価"},
{"names":["高取城","高取城跡"],"area":"奈良県","key":"not_recommended","reason":"駅から約2時間、壺阪寺からでも約1時間の登城を要する本格的な山城。","source":"https://yamatoji.nara-kankou.or.jp/03history/07castle/03east_area/takatorijoato/access/","sources":[],"checked":"","details":{"access":"壺阪山駅から徒歩約120分。","walk":"山歩きと長い往復時間が必要。","learning":"石垣・曲輪などの山城遺構。","public":"登城路・日没・交通を確認。"},"tip":"初めての城巡りでは後回し。登山に慣れた人と計画する。","evidence":"収録済み個別資料を再評価"},
{"names":["観音寺城","観音寺城跡"],"area":"滋賀県","key":"not_recommended","reason":"公共交通利用では長い山道を歩く必要があり、初回に選ぶべき城ではない。","source":"https://www.biwako-visitors.jp/spot/detail/886/","sources":[],"checked":"","details":{"access":"安土駅から徒歩約90分。","walk":"石段・山道。日没に注意。","learning":"山腹の石垣・曲輪・礎石。","public":"寺院の拝観条件と城跡の入山条件は別。"},"tip":"山上は経験を積んでから。安土城考古博物館などで学ぶ。","evidence":"収録済み個別資料を再評価"},
{"names":["月山富田城","月山富田城跡"],"area":"島根県","key":"not_recommended","reason":"麓から本丸まで片道約1時間を要する山城。遺構は魅力的だが初めての城巡りには負担が大きい。","source":"https://yasugi-kankou.com/course/rekishi_cource/","sources":[],"checked":"","details":{"access":"月山入口バス停から城跡入口まで約1分。","walk":"麓から本丸まで上り約60分。","learning":"山中御殿・尾根上の曲輪。","public":"公開散策コースを利用。"},"tip":"麓側の見学・資料館から始める。","evidence":"収録済み個別資料を再評価"},
{"names":["岩村城","岩村城跡"],"area":"岐阜県","key":"caution","reason":"城下町・資料館は初心者にも楽しめるが、本丸までには山道の上りが必要。","source":"https://www.city.ena.lg.jp/syougaigakushu_sports/rekishi_bunka/bunkashisetsu/7234.html","sources":[],"checked":"","details":{"access":"岩村駅から資料館まで約20分、資料館から本丸まで約20分。","walk":"山麓から上り坂。雨・積雪時は注意。","learning":"山上の石垣、山麓の藩主邸跡・資料館。","public":"見学経路を確認して歩く。"},"tip":"最初は城下町と資料館、山上は山歩きに慣れてから。","evidence":"収録済み個別資料を再評価"},
{"names":["五稜郭","五稜郭跡"],"area":"北海道","key":"recommended","reason":"函館バスの五稜郭公園入口から徒歩約10分。園内の遺構と箱館奉行所の展示を合わせて見学しやすい。園路や積雪、交通の運行状況は事前確認。","source":"https://www.city.hakodate.hokkaido.jp/docs/2014012100700/","sources":["https://www.city.hakodate.hokkaido.jp/docs/2014021000039/"],"details":{"public":"公園・史跡の見学案内あり","access":"五稜郭公園入口から徒歩約10分","learning":"箱館奉行所の歴史・復元展示","walk":"公園内の歩行・積雪条件は個別確認"},"checked":"2026-12-09"},
{"names":["箱館奉行所"],"area":"北海道","key":"recommended","reason":"函館バスの警察署前から約8分。復元建築、歴史展示、映像を一緒に見学できます。開館時間は季節によって異なります。","source":"https://hakodate-bugyosho.jp/access/","sources":["https://www.city.hakodate.hokkaido.jp/hakosuku-map/info/2025022700156/"],"details":{"public":"開館時間・休館日を公式掲載","access":"警察署前バス停から徒歩約8分","learning":"再現・歴史発見・映像・建築復元の展示","walk":"公式のバス停からの徒歩区間あり"},"checked":"2026-12-09"},
{"names":["五稜郭タワー"],"area":"北海道","key":"recommended","reason":"五稜郭公園入口バス停から約5分。展望施設と史跡見学を組み合わせやすい。季節運行のシャトル便は運行日を確認。","source":"https://www.goryokaku-tower.co.jp/access/","details":{"access":"五稜郭公園入口から徒歩約5分","walk":"公式徒歩案内あり"},"checked":"2026-12-09"},
{"names":["旧弘道館","弘道館"],"area":"茨城県","key":"recommended","reason":"水戸駅から徒歩または約3分のバス経路。徒歩には坂と階段があり、正門ではなく通用門から入る。","source":"https://kodokan-ibaraki.jp/access/","details":{"public":"料金所・入口の案内あり","access":"水戸駅北口から弘道館停留所へ約3分","walk":"徒歩経路に坂と階段あり"},"checked":"2026-12-09"},
{"names":["常磐公園","常磐公園（偕楽園）","偕楽園・好文亭"],"area":"茨城県","key":"recommended","reason":"水戸駅から偕楽園行きバス約15分。季節別の開園時間と好文亭の見学案内あり。好文亭内部の階段は別途確認。","source":"https://www.city.mito.lg.jp/page/6075.html","details":{"public":"開園時間・好文亭の開亭時間を掲載","access":"水戸駅からバス約15分","learning":"水戸藩の歴史的庭園・好文亭"},"checked":"2026-12-09"},
{"names":["旧江戸城田安門 田安門","旧江戸城田安門 櫓門"],"area":"東京都","key":"recommended","reason":"九段下駅から田安門を経て北の丸公園に入れます。現存する江戸城の門を見学でき、環境省は段差に配慮した経路も案内しています。","source":"https://www.env.go.jp/garden/kokyogaien/2_guide/kitanomarukoen_access.html","sources":["https://www.env.go.jp/garden/kokyogaien/1_intro/his_09.html"],"details":{"public":"北の丸公園の入口","access":"九段下駅から田安門口への案内","learning":"環境省の門の歴史解説","walk":"バリアフリー経路案内あり"},"checked":"2026-12-09"},
{"names":["旧江戸城清水門 清水門","旧江戸城清水門 櫓門"],"area":"東京都","key":"conditional","reason":"北の丸公園に残る江戸城東側の門。地下鉄でアクセスしやすい一方、清水門そのものの段差や足元の条件は訪問前に確認。","source":"https://www.env.go.jp/garden/kokyogaien/1_intro/his_09.html","sources":["https://www.env.go.jp/garden/kokyogaien/2_guide/kitanomarukoen_access.html"],"details":{"public":"北の丸地区の歴史遺構","access":"九段下・竹橋方面の公園アクセス案内","learning":"環境省による歴史解説"},"checked":"2026-12-09"},
{"names":["旧江戸城外桜田門 外桜田門","旧江戸城外桜田門 櫓門"],"area":"東京都","key":"recommended","reason":"地下鉄桜田門駅から旧江戸城外桜田門への案内経路が公開されています。皇居外苑の門を外観から見学する初回コースに適します。","source":"https://www.env.go.jp/garden/kokyogaien/2_guide/kokyogaien_access.html","sources":["https://www.env.go.jp/garden/kokyogaien/1_intro/history.html"],"details":{"public":"皇居外苑の屋外見学経路","access":"桜田門駅から外桜田門への経路","learning":"環境省の歴史案内","walk":"バリアフリー経路案内あり"},"checked":"2026-12-09"},
{"names":["旧堀田邸（さくら庭園）","旧堀田邸"],"area":"千葉県","key":"recommended","reason":"JR・京成佐倉駅から徒歩約20分、旧堀田邸入口停留所から約3分。文化財建築と庭園を見学できます。","source":"https://www.city.sakura.lg.jp/tourism/2/13040.html","sources":["https://www.city.sakura.lg.jp/soshiki/bunkaka/QA/18865.html"],"details":{"public":"文化財施設の来館案内","access":"旧堀田邸入口から徒歩3分","learning":"藩主邸宅・庭園","walk":"徒歩経路の目安あり"},"checked":"2026-12-09"},
{"names":["佐倉順天堂記念館","旧佐倉順天堂"],"area":"千葉県","key":"recommended","reason":"京成佐倉駅から徒歩約20分、順天堂病院バス停からすぐ。医療史に関係する公開施設。旧堀田邸からの徒歩ルート案内もあります。","source":"https://www.city.sakura.lg.jp/soshiki/bunkaka/QA/18865.html","sources":["https://www.city.sakura.lg.jp/soshiki/bunkaka/bunkazai/sisetsu/hotta/17999.html"],"details":{"public":"市の文化財施設利用案内","access":"京成佐倉駅からバスで順天堂病院下車","learning":"医学史の記念館","walk":"旧堀田邸から約10分の案内あり"},"checked":"2026-12-09"},
{"names":["高山陣屋","高山陣屋跡"],"area":"岐阜県","key":"recommended","reason":"高山駅・高山濃飛バスセンターから徒歩約10分。公開時間と約30分の見学目安があり、高校生以下は無料。","source":"https://jinya.gifu.jp/guide/access/","sources":["https://jinya.gifu.jp/guide/info/","https://jinya.gifu.jp/"],"details":{"public":"季節別開館時間・休館日・料金の案内","access":"高山駅から徒歩10分","learning":"公開されている歴史的陣屋","walk":"見学時間の目安30分"},"checked":"2026-12-09"},
{"names":["高山陣屋（御蔵）"],"area":"岐阜県","key":"conditional","reason":"高山陣屋は高山駅から徒歩約10分。御蔵の個別公開範囲は陣屋の最新案内で確認。陣屋全体の公開条件を御蔵内部にも適用しない。","source":"https://jinya.gifu.jp/guide/access/","sources":["https://jinya.gifu.jp/guide/info/"],"details":{"access":"陣屋の入口まで駅から徒歩10分","learning":"陣屋に属する文化財"},"checked":"2026-12-09"},
{"names":["屋島","屋島（山上）"],"area":"香川県","key":"conditional","reason":"JR屋島駅・ことでん屋島駅から山上へのシャトルバスあり。山上・古戦場周辺の散策範囲は広いので、帰りの便と歩行範囲を事前に確認。","source":"https://www.kotoden.co.jp/publichtm/bus/rosen/yashima/index.html","sources":["https://www.my-kagawa.jp/point/298"],"details":{"public":"山上の観光案内あり","access":"JR屋島駅・ことでん屋島駅から山上シャトルバス","learning":"源平合戦ゆかりの史跡案内"},"checked":"2026-12-09"},
{"names":["白老仙台藩陣屋跡"],"area":"北海道","key":"caution","reason":"自治体が発掘調査に伴う規制と史跡内公衆トイレ閉鎖のお知らせを掲載。公開されている範囲を確認し、規制区域へ入らない。","source":"https://www.town.shiraoi.hokkaido.jp/edu/29","sources":["https://online.bunka.go.jp/heritages/detail/209380"],"details":{"public":"発掘規制・トイレ閉鎖のお知らせあり","learning":"文化庁の史跡解説と関連資料館"},"checked":"2026-12-09"},
{"names":["松前藩戸切地陣屋跡"],"area":"北海道","key":"conditional","reason":"北斗市が史跡公園として散策できると案内。清川口駅から車約10分の案内があるが、公共交通での最終区間・帰路は別途確認。","source":"https://www.city.hokuto.hokkaido.jp/institution/shisetsu/hekirichijinya/","details":{"public":"史跡公園として整備","access":"清川口駅から車10分の案内","learning":"星形城郭の遺構と市の解説"},"checked":"2026-12-09"},
{"names":["長篠城","長篠城跡"],"area":"愛知県","key":"conditional","reason":"JR長篠城駅から徒歩約8分。史跡周辺の見学コースと保存館があるが、駅停車はおおむね1時間に1本の案内なので帰路を事前確認。","source":"https://www.city.shinshiro.lg.jp/mokuteki/shisetu/shiryokan/nagashinojyoshi/goannai.html","sources":["https://www.city.shinshiro.lg.jp/mokuteki/shisetu/shiryokan/nagashinojyoshi/yokoso.html"],"details":{"public":"市の史跡見学コース案内","access":"長篠城駅から徒歩8分、停車間隔に注意","learning":"保存館・周辺史跡の見学","walk":"駅からの徒歩案内あり"},"checked":"2026-12-09"},
{"names":["長篠城址史跡保存館"],"area":"愛知県","key":"conditional","reason":"長篠城駅から徒歩8分。戦いの経過や戦跡模型の展示があり、学びやすい。電車がおおむね1時間に1本なので時刻確認が必要。","source":"https://www.city.shinshiro.lg.jp/mokuteki/shisetu/shiryokan/nagashinojyoshi/yokoso.html","details":{"public":"9時から17時・定休日案内","access":"長篠城駅から徒歩8分、停車間隔に注意","learning":"戦いの歴史・模型展示","walk":"公式徒歩案内あり"},"checked":"2026-12-09"},
{"names":["新城設楽原歴史資料館","設楽原歴史資料館","新城市設楽原歴史資料館"],"area":"愛知県","key":"conditional","reason":"三河東郷駅から徒歩約15分の案内。飯田線の往復時刻と展示の公開条件は訪問前に確認。","source":"https://www.city.shinshiro.lg.jp/mokuteki/shisetu/shiryokan/shitaragahara/access.html","details":{"access":"三河東郷駅から徒歩15分","walk":"公式徒歩案内あり"},"checked":"2026-12-09"},
{"name":"関ヶ原古戦場","area":"岐阜県","key":"recommended","reason":"関ケ原駅から記念館を経由し、主要な史跡を巡る約3kmの初心者向け徒歩コースが公開されています。山間部を含む長距離コースは別です。","source":"https://www.sekigahara1600.com/feature/kessen.html"},
{"name":"川中島古戦場","area":"長野県","key":"recommended","reason":"長野駅からバス約20分で古戦場停留所下車すぐ。史跡公園と長野市立博物館、予約制ボランティアガイドを組み合わせられます。","source":"https://www.city.nagano.nagano.jp/n150800/contents/p002956.html"},
{"name":"川中島古戦場史跡公園","area":"長野県","key":"recommended","reason":"長野駅から直通バスで約20分。公園内の史跡と隣接博物館、予約制ガイドで学べます。","source":"https://www.city.nagano.nagano.jp/n150800/contents/p002956.html"},
{"name":"桶狭間古戦場伝説地","area":"愛知県","key":"recommended","reason":"名鉄中京競馬場前駅から徒歩約5分、無料見学。石碑やガイド案内があります。合戦の正確な場所には諸説あることに留意。","source":"https://aichinow.pref.aichi.jp/educations/detail/311/"},
{"name":"三内丸山遺跡","area":"青森県","key":"recommended","reason":"青森駅・新青森駅から公共交通の案内があり、遺跡と常設展示をまとめて見学できます。","source":"https://sannaimaruyama.pref.aomori.jp/information/access/"},
{"name":"登呂遺跡","area":"静岡県","key":"recommended","reason":"静岡駅からバス約10分。遺跡公園は公開され、博物館の展示や復元住居を通じて学べます。住居内部や体験は開館日に確認。","source":"https://www.shizuoka-toromuseum.jp/guide/admission/"},
{"name":"吉野ヶ里遺跡","area":"佐賀県","key":"recommended","reason":"遺跡エリアに近い東口へ路線バス停から徒歩約5分。園内は広いため見学範囲を絞ると巡りやすいです。","source":"https://www.yoshinogari.jp/information/access/"},
{"name":"平城宮跡","area":"奈良県","key":"recommended","reason":"奈良駅方面から路線バスで朱雀門ひろばへアクセス可能。復原建物や展示を巡る約1〜2時間の散策コースが案内されています。","source":"https://www.heijo-park.jp/information/otoku/"},
{"name":"大宰府跡","area":"福岡県","key":"recommended","reason":"政庁跡は無料・終日公開。都府楼前駅から徒歩15分で、近くの展示館と組み合わせて学べます。","source":"https://www.city.dazaifu.lg.jp/site/bunkazai/33684.html"},
{"name":"大宰府跡[政庁跡]","area":"福岡県","key":"recommended","reason":"都府楼前駅から徒歩15分、バス停もあります。整備された礎石の遺構と隣接展示館で歴史を学べます。","source":"https://www.city.dazaifu.lg.jp/site/bunkazai/33684.html"},
{"name":"大宰府展示館","area":"福岡県","key":"recommended","reason":"政庁跡の発掘遺構や模型の展示があり、バス停から徒歩1分。定休日を確認して訪問。","source":"https://www.city.dazaifu.lg.jp/site/bunkazai/1897.html"},
{"name":"出島和蘭商館跡","area":"長崎県","key":"conditional","reason":"路面電車の出島電停からすぐ。復元施設を見学できますが、一部施設・周辺橋の工事や入室制限が案内されているため見学範囲を確認してください。","source":"https://nagasakidejima.jp/"},
{"name":"大森貝塚","area":"東京都","key":"caution","reason":"大森貝塚遺跡庭園は2026年11月5日から2027年3月末予定まで改修閉園中。代替として品川歴史館を検討。","source":"https://www.city.shinagawa.tokyo.jp/historyhp/shisetsuannai/1009746.html","validUntil":"2027-03-31"},
 {name:'大田区立勝海舟記念館',area:'東京都',key:'recommended',reason:'洗足池駅から徒歩6分。開館・歴史展示の案内があり、初めての歴史施設見学に適しています。',source:'https://www.city.ota.tokyo.jp/shisetsu/hakubutsukan/katsu_kinenkan/kinenkan/access.html'},
 {name:'高知県立坂本龍馬記念館',area:'高知県',key:'recommended',reason:'高知駅から直通バス、龍馬記念館前から徒歩約2分。桂浜からの徒歩経路は急坂と階段があるため、記念館前の停留所を推奨。',source:'https://www.ryoma-kinenkan.jp/visit/access.html'},
 {name:'ジョン万次郎資料館',area:'高知県',key:'conditional',reason:'生涯や航海を学べる展示と開館案内があります。中村駅から路線バスで乗換が必要なため、往復時刻を確認して訪問。',source:'https://www.johnmung.info/'},
 {name:'高松市歴史資料館',area:'香川県',key:'caution',validUntil:'2027-11-30',reason:'2025年5月7日から2027年秋頃まで改修休館予定。仮事務所は展示なし。再開前は見学目的の訪問を勧めません。',source:'https://www.city.takamatsu.kagawa.jp/kurashi/kosodate/bunka/rekishi/20250112140040195.html'},
 {name:'史跡足利学校',area:'栃木県',key:'conditional',validUntil:'2027-03-25',reason:'JR足利駅から徒歩10分。2027年3月25日まで屋根修理予定で一部参観範囲に制限あり。見学可能範囲を確認してください。',source:'https://www.city.ashikaga.tochigi.jp/education/000031/'},
 {name:'岐阜関ケ原古戦場記念館',area:'岐阜県',key:'recommended',reason:'映像・展示・展望室で戦いを学べます。1階映像は予約優先、2階と5階は予約なしでも見学可能。',source:'https://sekigahara.pref.gifu.lg.jp/'}
];
// First-time visitor = ordinary tourist with little castle/history knowledge, not a person who cannot walk.
const BEGINNER_LABELS={recommended:'初心者におすすめ',conditional:'初心者でも行ける・注意点あり',caution:'経験者向け',not_recommended:'初心者には非推奨',unknown:'判断材料不足'};
const BEGINNER_STANDARD='城・歴史巡りの経験が少ない一般の観光客を想定。普通の街歩きや階段は可能、登山装備・専門知識・自家用車は前提にしない。交通の時刻表未照合だけでは格下げしない。';
const beginnerResult=(key,reason,source,checked,evidence,review=null)=>({key,label:BEGINNER_LABELS[key],reason,source,checked:checked||'',evidence,review});
function beginnerResearch(c,now=day()){return BEGINNER_RESEARCH.find(x=>x.area===c.area&&(!x.validFrom||now>=x.validFrom)&&(!x.validUntil||now<=x.validUntil)&&(x.names?x.names.includes(c.name):c.name===x.name||c.name.startsWith(x.name+'（')));}
function researchResult(x){return beginnerResult(x.key,x.reason,x.source,x.evidence?(x.checked||''):(x.checked||'2026-12-09'),x.evidence||'公式案内を個別照合',x);}
const presentVisit=x=>typeof x==='string'&&x.trim().length>0&&!/^(?:未確認|未調査|未収録|不明|要確認|調査中)/.test(x.trim());
const publicHours=x=>presentVisit(x)&&/\d{1,2}[:：時]|終日|24時間|常時公開|自由見学|見学自由|散策自由|自由散策|随時見学|常時見学|入園自由|終日開放|公開時間|開館時間/.test(x)&&!/非公開|未確認|不明/.test(x);
const teaching=x=>presentVisit(x)&&/展示|解説|紹介|学ぶ|再現|復元|模型|パネル|公開|見学|資料|建築|遺構|天守|御殿|ガイド|博物館|歴史|甲冑|刀剣|武具|藩主|城絵図|出土品|土塁|石垣|空堀|曲輪|天主台/.test(x);
const fullClosure=x=>/一般公開されていません|一般公開(?:なし|休止|中止)|通常の個人公開は休止|敷地全体.{0,12}(?:立入禁止|閉鎖|非公開)|全面(?:閉鎖|休館|立入禁止)|現在改修休館中|見学不可|上陸不可|一般見学不可|立入禁止のため見学/.test(x);
const veryRough=x=>/獣道|藪漕ぎ|登山装備|道がない|柵がない|滑落|転落|断崖|急峻|崩落|登山経験が必要|上陸制限|船でのみ|険しい山道/.test(x);
const hillWalk=x=>/山道|登山道|急坂|急斜面|険しい|未整備|滑りやすい|急な坂|石段が多/.test(x);
const visitByTransit=x=>/駅|停留所|バス停|路線バス|市電|地下鉄|鉄道|tram|station|bus stop|public transport/i.test(x||'');
const liftRoute=x=>/ロープウェ[ーイ]|ケーブルカー|リフト|funicular|cable car/i.test(x||'');
const fullRouteScopes=new Set(['recorded_route','entry_only']);
const BEGINNER_TIPS={recommended:'主要な公開見どころを普通の観光として巡る。開館日を確認するのは通常の旅行準備。',conditional:'注意点のある区間だけ無理をせず、見学範囲を絞る。',caution:'最初の一か所には選ばず、見学しやすい城や資料館を先に巡る。',not_recommended:'初回の城・史跡巡りでは後回しにする。現地の条件に応じた装備・同行者・交通計画を用意できるときに検討する。',unknown:'資料が不足しているため、行きやすい・難しいのどちらとも断定しない。'};
function beginnerAudit(c,facility=Array.isArray(c.castleIds)&&Array.isArray(c.people),withStation=true){
 const b=facility?facilityBeginner(c):beginner(c),a=facility?{}:A[c.id]||{},d=facility?{}:data(c),r=facility?null:access(c),review=b.review?.details||{},fields={};
 const put=(k,value,source)=>{const text=presentVisit(value)?value:'';const own=b.review?.fieldSources;const resolved=own&&Object.hasOwn(own,k)?own[k]:source;const inferred=k==='walk'&&/^(?:山城|平山城)の種別を収録/.test(text);fields[k]={value:text,source:!inferred&&text&&resolved?resolved:''};};
 put('public',review.public||(facility&&c.verification!=='directory'?(c.closureOngoing?'長期休館の案内':c.hours):a.visitStatus||a.hours||d.hours),review.public?b.source:facility?c.official:a.visitStatusSource||a.official||d.official);
 put('access',review.access||(facility?c.access:r?.route),review.access?b.source:facility?c.accessSource:r?.source);
 put('learning',review.learning||(facility&&c.verification!=='directory'?c.exhibits:a.highlights),review.learning?b.source:facility?c.official:a.historySource||d.official);
 put('walk',review.walk||(facility?c.terrain:a.terrain||d.terrain),review.walk?b.source:facility?c.terrainSource:a.terrainSource);
 const missing=Object.keys(fields).filter(k=>!fields[k].value||!fields[k].source);const located=Number.isFinite(c.lat)&&Number.isFinite(c.lon)&&(!facility||!!c.positionSource);if(!located)missing.push('position');
 const candidate=withStation&&located?railNearest(c,1,50)[0]:null;
 const station=candidate?{name:railName(candidate.item),km:Number(candidate.km.toFixed(2)),routes:candidate.routes,source:stationSource}:null;
 const sources=[...new Set([b.source,...(b.review?.sources||[]),c.official,c.source,c.positionSource,...(c.sources||[]),...Object.values(fields).map(x=>x.source)].filter(u=>typeof u==='string'&&u.startsWith('https://')))];
 return {key:b.key,label:b.label,reason:b.reason,evidence:b.evidence,checked:b.checked,fields,missing,station,sources,located,tip:b.review?.tip||BEGINNER_TIPS[b.key]};
}
function beginnerMatches(c,key){return !key||key==='all'||beginner(c).key===key;}
function facilityBeginner(m){
 const source=m.official||(m.sources||[])[0],out=(key,reason,evidence='収録資料に基づく評価',details={},tip='')=>beginnerResult(key,reason,source,m.checked,evidence,{details,tip});
 const status=[m.status,m.relation,m.hours,m.closed].filter(Boolean).join(' '),now=day(),review=beginnerResearch(m,now);
 const active=(m.temporary||[]).some(t=>t.kind==='closure'&&t.start<=now&&now<=t.end);
 const hours=String(m.hours||''),exhibits=String(m.exhibits||''),roughText=[m.status,m.access,m.terrain,m.relation].filter(Boolean).join(' ');
 const confirmed=!!m.official&&!!m.checked&&m.verification!=='directory'&&!m.imported,open=confirmed&&publicHours(hours),learning=confirmed&&teaching(exhibits),reserve=/完全予約制|事前予約(?:が必要|必須)|要予約|予約制|団体のみ|ガイド同行/.test([hours,m.status,m.relation].filter(Boolean).join(' '));
 const located=Number.isFinite(m.lat)&&Number.isFinite(m.lon)&&!!m.positionSource,address=!!m.address&&m.address!==m.area&&m.address.length>String(m.area||'').length+2;
 const details={public:open?hours:'',learning:learning?exhibits:'',access:presentVisit(m.access)?m.access:'',walk:presentVisit(m.terrain)?m.terrain:''};
 if(m.closureOngoing||active||fullClosure(status))return out('not_recommended','現在、休館・一般公開の停止などが案内されています。通常の見学ができるようになってから訪れる。','収録資料に基づく評価',{...details,public:'休館・公開制限の収録情報あり'},'再開情報を公式案内で確認。');
 if(review){const result=researchResult(review);if(result.key==='caution'&&(fullClosure(review.reason)||/改修閉園中|長期休館中|展示なし。再開前/.test(review.reason)))return {...result,key:'not_recommended',label:BEGINNER_LABELS.not_recommended};return result;}
 if(veryRough(roughText))return out('not_recommended','移動や現地の経路に危険・大きな負担を示す収録情報があります。初回の見学先には勧めません。','収録資料に基づく評価',details);
 if(hillWalk(roughText))return out('caution','山道・急坂などの歩行条件があります。普通の観光より歩行負担のある場所です。','収録資料に基づく評価',details);
 if(reserve)return out('conditional','予約や同行などの条件があります。通常の個人観光と異なるため、条件を満たしてから訪れる。','収録資料に基づく評価',details,'公式案内で予約方法・個人利用の可否を確認。');
 if(!confirmed)return out('unknown','公的台帳等で存在は確認できますが、見学できる範囲、解説、現地の環境を判断できる個別案内が不足しています。','個別調査不足',details);
 const historic=m.facilityType==='historic',visitorFacility=/博物館|資料館|史料館|記念館|展示館|展示室|ガイダンス|歴史館|ビジターセンター|museum|visitor cent/i.test(m.name||'')||/館内|展示室|常設展示|入館|入場|観覧|公開施設|公開建物/.test(hours+' '+exhibits+' '+(m.relation||''));
 if(open&&learning&&(located||address)&&(visitorFacility||!historic))return out('recommended','公開されている展示・解説施設で、歴史の予備知識なしでも学びやすい。通常の休館日確認は必要ですが、それだけで初心者向けから除外しません。','収録資料に基づく評価',details);
 if(open&&learning&&(located||address))return out('conditional','公開される見どころ・解説があります。史跡内の歩行条件が詳しく確認できないため、主要な見学範囲から巡るのがおすすめ。','収録資料に基づく評価',details);
 if(open&&learning)return out('conditional','公開・解説内容は確認できます。所在地・現地への行き方を公式案内で確かめてから訪問。','収録資料に基づく評価',details);
 if(open||learning)return out('unknown','公開時間または学べる内容の一方は収録されていますが、初心者にとって楽しみやすいかを判断するには情報が足りません。','個別調査不足',details);
 return out('unknown','公開・解説・見学条件の個別資料が不足しています。実際の難易度は判断できません。','個別調査不足',details);
}
const beginnerCache=new WeakMap();
function beginner(c){
 if(!c||typeof c!=='object')return beginnerResult('unknown','対象の資料がありません。','','','個別調査不足');
 const today=day(),cached=beginnerCache.get(c);if(cached?.day===today)return cached.result;
 const result=Array.isArray(c.castleIds)&&Array.isArray(c.people)?facilityBeginner(c):castleBeginner(c);
 beginnerCache.set(c,{day:today,result});return result;
}
function castleBeginner(c){
 const d=data(c),a=A[c.id]||{},r=access(c),type=String(a.kind||c.kind||''),terrain=[a.terrain,d.terrain].filter(Boolean).join(' ／ '),status=[a.visitStatus,d.notice].filter(Boolean).join(' ／ '),review=beginnerResearch(c);
 const source=a.visitStatusSource||r.source||a.terrainSource||d.official||c.source||(c.sources||[])[0];
 const route=r.route||a.route||d.route||'',scope=a.routeScope||'',limited=!!scope&&!fullRouteScopes.has(scope),mountain=/山城|山岳|山頂/.test(type.replace(/平山城/g,'')),rough=hillWalk(terrain),severe=veryRough(terrain+' '+status),routeEvidence=!!r.source&&presentVisit(route),walkMinutes=(a.walkValidUntil&&day()>a.walkValidUntil)?null:Number.isFinite(a.walk)?a.walk:Number.isFinite(d.walk)?d.walk:walkSegments[c.id]?.minutes??null,short=routeEvidence&&!limited&&(Number.isFinite(walkMinutes)?walkMinutes<=20:r.kind==='walk'&&r.grade<=2),longWalk=routeEvidence&&(Number.isFinite(walkMinutes)?walkMinutes>20:r.kind==='walk'&&r.grade>=3);
 const hours=String(a.hours||d.hours||''),open=!!(a.official||d.official||d.fieldSources?.hours)&&publicHours(hours)||routeEvidence&&/公園散策自由|城跡は見学自由|遺跡.*見学自由|天主台跡を見学できる/.test(route),highlight=String(a.highlights||''),learn=!!(a.historySource||d.historySource||c.historySource)&&teaching(highlight);
 // Related collections do not prove that a castle is open. Only explicitly on-site public facilities count here.
 const onsite=!c.directory?facilities(c).find(m=>m.official&&m.checked&&publicHours(m.hours)&&teaching(m.exhibits||m.description)&&!m.closureOngoing&&!(m.temporary||[]).some(t=>t.kind==='closure'&&t.start<=day()&&day()<=t.end)&&!fullClosure([m.status,m.relation,m.hours].filter(Boolean).join(' '))&&(/城内(?:・付属|の|に|博物館|展示)|城跡内|天守内|本丸御殿内|史跡付属|城址公園の付属|公園内|現存建築・復元部分の公開施設|城内・西之丸/.test(m.relation||'')||m.name?.startsWith(c.name)&&/天守|本丸御殿|角櫓|門|展示館|博物館/.test(m.name)&&!/所蔵先|城から離れ|関連地域/.test(m.relation||''))):null;
 const details={public:open?(hours||'公開案内：'+route):onsite?'公開案内：'+onsite.name+' '+onsite.hours:presentVisit(a.visitStatus)?a.visitStatus:'',access:routeEvidence?route:'',learning:onsite?onsite.name+'：'+(onsite.exhibits||onsite.description):learn?highlight:'',walk:presentVisit(terrain)?terrain:(mountain?'山城の種別を収録。実際の登城路は個別案内を確認。':/平山城/.test(type)?'平山城の種別を収録。丘陵の坂・階段の負担は場所による。':'')};
 const sources=[r.source,a.visitStatusSource,a.historySource,d.historySource,a.terrainSource,d.fieldSources?.terrain,d.fieldSources?.hours,d.official,onsite?.official].filter(Boolean);
 const fieldSources={public:open?(d.fieldSources?.hours||a.official||d.official||r.source):onsite?.official||a.visitStatusSource,access:r.source,learning:onsite?.official||a.historySource||d.historySource||c.historySource,walk:a.terrainSource||d.fieldSources?.terrain};
 const out=(key,reason,evidence='収録資料に基づく評価',tip='')=>beginnerResult(key,reason,source,a.checked||d.checked,evidence,{details,tip,sources,fieldSources});
 if(fullClosure(status)&&!/天守|一部|区間|別館|櫓|御殿|資料館|展示室|登城路/.test(status))return out('not_recommended','一般公開の停止・立入不可が案内されています。再開前の初回訪問には勧めません。');
 if(review)return researchResult(review);
 if(!Number.isFinite(c.lat)||!Number.isFinite(c.lon))return out('unknown','城固有の位置が未確認です。見学の難易度を判定できません。','個別調査不足');
 if(severe)return out('not_recommended','登城・見学経路に危険や大きな負担を示す資料があります。初心者の初回訪問では後回しにしてください。');
 if(mountain){
  if(liftRoute(route)&&routeEvidence&&!limited&&(short||open||onsite)&&!/運休中|運転休止中/.test(status))return out('conditional','山上にありますが、観光用のロープウェー等を使う経路があります。運行日と山上の坂・階段に注意。','収録資料に基づく評価','登山道ではなく観光用交通を利用する。');
  if(longWalk||rough||/登山が必要|山頂まで.*登山|山頂まで.*徒歩約600m.*徒歩約5km|センターまで長距離/.test(terrain)||['trailhead_only','car_trailhead','taxi_only','car_only'].includes(scope))return out('not_recommended','山城で、山道・長い登城路または車に依存する経路が確認されています。普通の観光から城巡りを始める人には勧めません。');
  if(short&&(open||onsite)&&!limited)return out('conditional','公開施設と交通案内がある山城です。山上の歩行負担は別に確認し、主要な見学範囲から巡る。','収録資料に基づく評価','整備された見学経路だけを利用。');
  return out('caution','山城という地形種別に対し、初心者向けの整備された登城路が確認できません。最初の城としては後回しを推奨します。実際の難度は個別経路により異なります。','地形種別に基づく暫定評価');
 }
 if(/本丸へは登山が必要|登山道|山道を歩く|山上.*登山|山頂.*登山/.test(terrain)&&longWalk)return out('not_recommended','平山城などの種別でも、実際には長い登山区間があります。初回の城巡りでは山上を後回しにする。');
 if(rough)return out('conditional','城に向かう経路や城内に急坂・歩きにくい区間があります。見学できる範囲を選び、無理に全域を回らないこと。');
 if(limited&&['taxi_only','car_only','car_trailhead','booking_only','trailhead_only','museum_only','museum_origin'].includes(scope))return out('caution','収録済みの経路が車・予約・登山口・資料館などに限定されます。城そのものまでの普通の観光経路を確認してから訪問。');
 if((open||onsite)&&short)return out('recommended','公開されている見どころや展示があり、交通案内の徒歩区間も比較的短い。時刻表の全便照合がなくても、初心者の普通の観光先として適しています。');
 if((open||onsite)&&longWalk)return out('conditional','公開の見どころがあり学びやすいですが、歩く距離や乗換の負担があります。城巡りの経験そのものは必要ありません。');
 if(open||onsite){if(routeEvidence&&visitByTransit(route))return out('recommended','公開される城郭・展示施設と公共交通の案内があります。普通の観光として学びやすい場所です。');return out('conditional','公開の見どころ・展示があります。行き方を確認できれば歴史初心者にも楽しめます。','収録資料に基づく評価','公開施設を中心に見学。');}
 if(learn&&short)return out('conditional','比較的短い徒歩案内と、見るべき遺構の収録情報があります。現地の案内・公開範囲を確認し、見どころを絞る。');
 if(longWalk&&learn)return out('caution','歩行負担があり、遺構の見方が中心になる城です。先に見どころの分かりやすい城で経験を積む。');
 if(short)return out('unknown','アクセスの徒歩区間は比較的短いですが、一般公開や初めてでも分かりやすい見どころの資料が不足しています。交通だけでは初心者向けと判定しません。','個別調査不足');
 return out('unknown','現地の見どころ、公開、歩行条件の個別資料が不足しています。城の規模や知名度、資料不足だけで非推奨にはしません。','個別調査不足');
}
function beginnerCard(root,c,facility=Array.isArray(c.castleIds)&&Array.isArray(c.people)){
 const b=beginnerAudit(c,facility),box=el('section',null,'beginner-rating');box.dataset.rating=b.key;box.append(el('small','初心者向け・訪問の目安'),el('strong',b.label),el('p',b.reason),el('small',b.evidence));if(b.checked)box.append(el('small','収録資料の確認日：'+b.checked));
 const tip=el('div',null,'beginner-tip');tip.append(el('strong','初めて行く人への提案'),el('p',b.tip));box.append(tip);
 const overview=el('dl',null,'beginner-overview');for(const [k,label] of [['learning','歴史の分かりやすさ・見どころ'],['walk','現地の歩きやすさ'],['access','行き方・移動負担'],['public','公開・見学条件']]){field(overview,label,b.fields[k].value?(b.fields[k].value+(b.fields[k].source?'':'（根拠の個別照合不足）')):'個別資料不足');}box.append(overview);
 const fold=el('details',null,'beginner-evidence');fold.append(el('summary','判定根拠・出典（'+(5-b.missing.length)+'/5項目）'));
 const dl=el('dl',null,'guide-facts');for(const [k,label] of [['public','公開・見学条件'],['access','交通'],['learning','解説・見学内容'],['walk','歩行条件']]){const row=b.fields[k];field(dl,label,row.value||'個別資料不足');if(row.source)link(fold,label+'の出典 ↗',row.source);}
 field(dl,'位置情報',b.located?'収録参考地点あり（入口と異なる場合あり）':'施設固有座標なし');fold.append(dl);
 if(b.station){fold.append(el('p','最寄りの収録鉄道駅候補：'+b.station.name+'／直線約'+b.station.km+'km。道路経路・時刻表・入口を示すものではありません。','guide-note'));link(fold,'国土交通省・鉄道データ（2024年度）↗',b.station.source);}
 if(b.missing.length)fold.append(el('p','未確認項目を確認済みとは扱いません。判断材料不足と実際の高難度は別の評価です。','guide-note'));fold.append(el('p',BEGINNER_STANDARD,'guide-note'));
 box.append(fold);sourceList(box,b.sources.map((u,i)=>['判定関連資料 '+(i+1),u]));root.append(box);window.CASTLE_OFFLINE_RESEARCH?.mountEvaluation?.(box,c,facility);return box;
}
const facilityAliases={'一乗谷朝倉氏遺跡博物館':'福井県立一乗谷朝倉氏遺跡博物館','駿府城 東御門・巽櫓':'東御門・巽櫓','掛川城御殿':'掛川城二の丸御殿','城とまちミュージアム':'城とまちミュージアム（犬山市文化史料館）','れきしるこまき':'れきしるこまき（小牧山城史跡情報館）','史跡 勝瑞城館跡 展示室':'勝瑞城館跡現場事務所 展示室','長浜城歴史博物館':'長浜市長浜城歴史博物館'};
function facilityKey(m){return String(facilityAliases[m.name]||m.name||'').normalize('NFKC').replace(/[\s\u3000・（）()]/g,'').replace(/^(?:史跡|国指定史跡|市立)/,'').toLowerCase();}
function facilities(c){const d=data(c),list=[],index=new Map();const add=m=>{if(!m?.name)return;const key=facilityKey(m),old=index.get(key);if(old){for(const k of ['address','exhibits','hours','closed','fee','official','checked'])if(!old[k]&&m[k])old[k]=m[k];old.sources=[...new Set([...(old.sources||[]),...(m.sources||[])])];return;}index.set(key,m);list.push(m);};
 for(const m of window.CASTLE_MUSEUMS||[])if(m.castleIds?.includes(String(c.id)))add({...m,sources:[...(m.sources||[])]});
 // Existing catalogue takes precedence, then the individually researched sources.
 for(const m of A[c.id]?.museums||[])add({...m,sources:[...(m.sources||[])]});
 for(const m of d.museums||[]){let found=list.find(x=>x.official&&x.official===m.official&&facilityKey(x)===facilityKey(m));if(!found&&String(c.id)==='175'&&/勝瑞城館跡.*展示室/.test(m.name))found=list.find(x=>/勝瑞城館跡.*展示室/.test(x.name));if(found){if(m.checked&&(!found.checked||m.checked>found.checked)){for(const f of ['address','hours','closed','fee','checked'])if(m[f]!=null&&m[f]!=='')found[f]=m[f];if(m.description)found.exhibits=m.description;if(m.temporary)found.temporary=[...new Map([...(found.temporary||[]),...m.temporary].map(t=>[JSON.stringify([t.kind,t.start,t.end,t.text]),t])).values()];found.status='個別確認日付きの配信済み資料館情報';}else{for(const f of ['address','hours','closed','fee'])if(!found[f]&&m[f])found[f]=m[f];}found.sources=[...new Set([...(found.sources||[]),m.official,m.source].filter(Boolean))];continue;}add({...m,exhibits:m.description,checked:m.checked||d.checked,sources:[m.official,m.source].filter(Boolean)});}
 for(const m of window.CASTLE_EXTRAS?.[c.id]?.facilities||[])add({name:m.name,address:m.detail,exhibits:m.description,official:m.url,sources:[m.url],status:'旧収録資料・開館条件未確認'});
 const x=D.supplement?.museums?.[c.id];if(x){const limited=x.start||x.end;const isCurrent=(!x.start||day()>=x.start)&&(!x.end||day()<=x.end);add({name:x.name,address:x.address,exhibits:!limited||isCurrent?x.note:undefined,hours:!limited||isCurrent?x.hours:undefined,closed:!limited||isCurrent?x.closed:undefined,fee:!limited||isCurrent?x.fee:undefined,official:x.url,sources:[x.url],checked:x.checked,status:'既存の公式資料'});}for(const m of A[c.id]?.facilityUpdates||[]){if(!m.name||!m.official||!m.checked)continue;const k=facilityKey(m),old=index.get(k);if(old){for(const f of ['relation','exhibits','address','hours','closed','fee','official','status','checked','closureOngoing'])if(m[f]!=null&&m[f]!=='')old[f]=m[f];old.sources=[...new Set([...(old.sources||[]),...(m.sources||[]),m.official])];if(m.temporary)old.temporary=[...new Map([...(old.temporary||[]),...m.temporary].map(t=>[JSON.stringify([t.kind,t.start,t.end,t.text]),t])).values()];}else add({...m,sources:[...(m.sources||[])]});}return list;}
function day(){const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
function period(m,k){let v=m[k];for(const t of m.temporary||[])if(t.start&&t.end&&t.start<=day()&&day()<=t.end&&t.values?.[k])v=t.values[k];return v;}
function history(c){const d=data(c),a=A[c.id]||{},h=D.heritage?.[c.id],u=D.supplement?.europe?.[c.id],items=[],seen=new Set();function push(body,source,title,confirmed){if(!body||seen.has(body.trim()))return;seen.add(body.trim());items.push({body,source,title,confirmed:!!confirmed});}push(a.history,a.historySource,'個別資料に基づく解説',a.historySource);push(d.history,d.historySource,'既存の個別調査',d.historySource);push(h?.history,h?.url,'国指定文化財等データベース',h?.url);push(u?.history,u?.url,'UNESCO・世界遺産資料',u?.url);push(c.history,c.historySource,'従来の城別概要',c.historyStatus==='official_reference'&&c.historySource);return {items,heritage:h,extra:u,addition:a,owners:a.owners||c.owners,catalog:d.catalog};}
function maps(c,mode){const u=new URL('https://maps.apple.com/directions');u.searchParams.set('destination',c.query||c.name+' '+c.area);u.searchParams.set('mode',mode);return u.href;}
function routeLinks(parent,c){const r=el('div',null,'guide-actions');link(r,'公共交通で行く ↗',maps(c,'transit'));link(r,'徒歩経路 ↗',maps(c,'walking'));parent.append(r);}

 // Offline discovery: straight-line reference distances and identical indexed owner names are separate evidence.
 let openRelatedCastle=null;
 function setOpenCastle(fn){openRelatedCastle=typeof fn==='function'?fn:null;}
 function distanceKm(a,b){if(![a.lat,a.lon,b.lat,b.lon].every(Number.isFinite))return Infinity;const rad=Math.PI/180,x=(b.lat-a.lat)*rad,y=(b.lon-a.lon)*rad,h=Math.sin(x/2)**2+Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*Math.sin(y/2)**2;return 6371*2*Math.asin(Math.sqrt(Math.max(0,Math.min(1,h))));}
 function discover(c){
  const sameRegion=x=>(x.group===3)===(c.group===3),id=String(c.id),pool=[...(window.CASTLES||[]),...(window.CASTLE_PREMIUM_DATA||[])].filter(x=>String(x.id)!==id&&sameRegion(x));
  const names=new Set(window.CASTLE_PEOPLE?.names?.(c)||[]);
  const byDistance=(a,b)=>a.km-b.km||a.item.name.localeCompare(b.item.name,'ja');
  const near=pool.map(item=>({item,km:distanceKm(c,item)})).filter(x=>x.km<=50).sort(byDistance).slice(0,8);
  const related=names.size?pool.map(item=>({item,km:distanceKm(c,item),names:(window.CASTLE_PEOPLE?.names?.(item)||[]).filter(n=>names.has(n))})).filter(x=>x.names.length).sort((a,b)=>b.names.length-a.names.length||byDistance(a,b)).slice(0,12):[];
  const layer=window.CASTLE_MUSEUM_LAYER,region=c.group===3?'eu':'jp';
  const museums=layer?(layer.catalogue()||[]).filter(m=>m.region===region&&layer.valid(m)).map(item=>({item,km:distanceKm(c,item)})).filter(x=>x.km<=25).sort(byDistance).slice(0,10):[];
  return {near,related,museums};
 }
 function discoveryPanel(root,c){
  const fold=el('details',null,'guide-source-fold'),body=el('div');fold.append(el('summary','周辺の城・資料館・同じ城主や一族を探す'),body);let ready=false;
  fold.addEventListener('toggle',()=>{if(!fold.open||ready)return;ready=true;const result=discover(c);
   body.append(el('p','収録済み地点から検索。距離は参考座標間の直線距離であり、徒歩・公共交通の距離ではありません。','guide-intro'));
   const section=(title,rows,format,action,empty)=>{const box=el('section',null,'guide-highlight');box.append(el('h3',title));if(!rows.length)box.append(el('p',empty,'guide-intro'));for(const x of rows){const b=button(format(x),()=>action(x.item));b.className='guide-text-button';box.append(b);}body.append(box);};
   const label=x=>x.item.name+'（'+x.item.area+'・直線約'+x.km.toFixed(1)+'km）';
   const open=x=>{const dlg=root.closest('dialog');if(openRelatedCastle&&dlg)openRelatedCastle(String(x.id),dlg);};
   section('近くの城（50km以内）',result.near,label,open,'範囲内の収録地点なし。');
   section('城主・一族の共通する城',result.related,x=>x.item.name+' ｜ '+x.names.join('・'),open,'共通の索引名なし。');
   body.append(el('p','共通名は索引上の一致です。同時期の領有や直接の歴史的関係を保証しません。','guide-intro'));
   section('近くの資料館（25km以内）',result.museums,x=>label(x)+(window.CASTLE_MUSEUM_LAYER?.activeClosure?.(x.item,day())?'・休館情報あり':''),x=>window.CASTLE_MUSEUM_LAYER?.detail(x),'座標を確認した施設の収録なし。城別の資料館タブも確認してください。');
  });root.append(fold);
 }


 // Story text is independent from directory metadata. Never invent missing events.
 const storyEntries=new Map([["2","星形の城で、江戸時代が終わる。","外国船が来るようになった幕末、幕府は箱館（今の函館）を守るため、西洋式の要塞を造りました。政権が明治政府へ移ると、榎本武揚ら旧幕府側の人々が五稜郭を拠点にしました。1869年の降伏で、戊辰戦争は終わります。","星形の外周を見て、従来の日本の城との違いを探してみよう。","https://www.city.hakodate.hokkaido.jp/docs/2014011700789/"],["15","お寺の周りに、なぜお城のような堀がある？","ここは鎌倉時代の有力武士、足利氏の館の跡です。足利義兼が屋敷に仏堂を設けたと伝わり、やがて一族の寺になりました。武士の生活の場が寺へと変わり、館を囲む堀と土塁がその歴史を伝えています。","堀の形と土塁を見て、昔の武士の屋敷を想像してみよう。","https://www.city.ashikaga.tochigi.jp/industory/000061/000334/p002763.html"],["17","山頂まで登ると、石で造った戦国の城が現れる。","金山城は1469年に岩松氏によって築かれたと考えられます。横瀬・由良氏、北条氏へと支配が移り、1590年に役目を終えました。山の尾根を利用した防御施設と、発掘で確認された石垣や石敷きは、関東の山城がどれほど工夫されていたかを教えてくれます。","日の池・月の池や石敷き、復元整備と出土遺構の違いに注目。","https://www.city.ota.gunma.jp/page/4378.html"],["51","信長は、なぜ山の上に新しい城を造ったのか。","1576年、織田信長は近江に安土城を築き始めました。戦国の城が、戦うための拠点だけでなく、政権の中心を示す場所へ変わっていく時期の重要な城です。建物は失われていますが、発掘調査がその構造を明らかにしてきました。","大手道の石段や天主跡を見て、石垣の規模を感じてみよう。","https://azuchi-museum.or.jp/information/around/"],["65","山の城から、水辺の城下町へ。","この城は尼子氏の本拠地でした。1566年に尼子氏が滅びると毛利・吉川氏が支配し、関ヶ原の戦い後には堀尾氏が入ります。1611年に松江城へ政治の中心が移ったことで、長く使われてきた山城はその役目を終えました。","曲輪（城内の区画）の連なりと山の高さを、松江城の立地と比べてみよう。","https://www.kankou-shimane.com/destination/20377"],["79","海の水が流れる、お城の堀。","関ヶ原の戦いの後、藤堂高虎は1602年から今治城を築き始めました。海に面した城には海水を引き込む堀や船の出入りに関わる施設があり、海を利用した城づくりが見られます。その後は久松松平氏が治め、明治に建物が取り除かれても石垣と堀が残りました。","堀と海の位置関係に注目。現在の天守は1980年の模擬天守です。","https://www.city.imabari.ehime.jp/museum/imabarijo/about/"],["96","一つの家が、約280年にわたって治めた城下町。","1588年、伊東祐兵が飫肥を領有しました。伊東氏の支配は江戸時代を経て明治初期まで続きます。城だけでなく、城下の武家屋敷にも長い藩政の歴史が残されています。","石垣や城下町を歩き、資料館の武具と当時の暮らしを結び付けてみよう。","https://www.kankou-nichinan.jp/tourisms/300/"],["113","天守がなくても、町の中に城は残っている。","室町時代後期に築かれたと伝わる土浦城は、江戸時代には藩の政治を行う拠点になりました。現在の亀城公園には門や堀が残り、二の丸跡の博物館では土浦藩を治めた土屋氏の歴史を知ることができます。","櫓門（上に見張りの部屋を設けた門）と堀から、城の範囲を読み取ってみよう。","https://www.tsuchiura-kankou.jp/rekishi/rekishi_page/"],["118","水攻めを受けた城は、なぜ開城した？","忍城は成田氏の城でした。1590年、豊臣秀吉が北条氏を攻めた際、石田三成らが周囲の水を利用して城を攻略しようとしました。忍城は抵抗を続けますが、本拠の小田原城が降伏したことを受けて開城します。","低地に築かれた城と周辺の水の関係を見てみよう。","https://www.city.gyoda.lg.jp/soshiki/shougaigakusyubu/bunkazaihogo/gyomu/rekishi_bunkazai/1/2261.html"],["195","高い石垣の先に、城の中心があった。","1603年、高橋元種は延岡に城を築きました。丘陵の上に本丸などの区画が造られ、下から上へ進むほど城の中心に近づく構造でした。現在も大きな石垣が残り、藩主の住まいがあった場所には博物館があります。","石垣と段差を見て、昔の城の区画をたどってみよう。","https://www.city.nobeoka.miyazaki.jp/site/miryoku/1288.html"],["bunka-401-1260","一つの合戦が、次の時代の政治を変えた。","豊臣秀吉の死後、豊臣政権の有力者たちは対立を深めました。1600年に徳川家康側と石田三成らの側が関ヶ原で戦い、家康側が勝利します。その後、家康は1603年に将軍となり江戸幕府を開きました。","田園と周囲の山を見ながら、古戦場が広い地域に点在することを知ろう。","https://www.pref.gifu.lg.jp/page/366371.html"],["bunka-401-1432","有力大名・今川義元が敗れた戦い。","1560年、駿河・遠江・三河に勢力を持つ今川氏と尾張の織田氏が衝突しました。織田信長が率いる側が勝ち、義元は戦死します。今川氏の勢力が弱まり、東海地方の政治が大きく変わるきっかけとなりました。","ここは国指定の伝説地。合戦の位置や経緯には諸説があることも覚えておこう。","https://welcome-toyoake.jp/spot/okehazama/post_25.html"],["bunka-401-1439","戦いには勝った。でも政治の勝者は別だった。","信長の死後、後継をめぐって羽柴秀吉と織田信雄・徳川家康の関係が悪化しました。1584年、長久手では家康側が勝利します。しかし戦い全体では秀吉と信雄が和解し、秀吉が政治の主導権を固めていきました。","戦場での勝敗と、戦争全体の結果が違うところが重要。","https://www.city.nagakute.lg.jp/soshiki/kurashibunkabu/bunkazaisupo-tuka/4/nagakutenorekisibunnka/3915.html"],["municipal-JMH-232386-0001","信長の後の時代をめぐる、秀吉と家康の対決。","1584年、羽柴秀吉と織田信雄・徳川家康の勢力が衝突しました。長久手の戦闘では家康側が勝ちましたが、後に秀吉と信雄は和解します。史跡が複数残るのは、一つの戦いが広い地域に及んだからです。","どの遺跡がどの出来事を伝えているか、案内板で確認してみよう。","https://www.city.nagakute.lg.jp/kanko_bunka_sports/5/6/9039.html"],["battle-wiki-%E5%B7%9D%E4%B8%AD%E5%B3%B6%E5%8F%A4%E6%88%A6%E5%A0%B4","なぜ信玄と謙信は同じ地域で何度も戦った？","1553年から1564年まで、武田信玄と上杉謙信は北信濃の支配をめぐって何度も対立しました。特に1561年の戦いが知られています。両者の一騎打ちは有名ですが、後世の伝承と当時の記録は分けて考える必要があります。","二つの川と平野の地形を見て、この地域が両勢力にとって重要だった理由を考えよう。","https://www.city.nagano.nagano.jp/museum/josetsu/jyousetsu2f.html"],["battle-wiki-%E5%B7%9D%E4%B8%AD%E5%B3%B6%E5%8F%A4%E6%88%A6%E5%A0%B4%E5%8F%B2%E8%B7%A1%E5%85%AC%E5%9C%92","武田信玄と上杉謙信の対立を、地形から見る。","16世紀、武田氏と上杉氏は長野盆地周辺をめぐって繰り返し争いました。1561年の戦いに関係する場所として八幡原は知られています。一騎打ちなどの有名な話は、史料と伝承を区別して学びましょう。","隣接する博物館で当時の文書と後世の軍記の違いを確認しよう。","https://www.city.nagano.nagano.jp/n150800/contents/p002956.html"],["dir-JMH-132012-0061","高尾駅の近くにも、戦国の戦いの跡がある。","1569年、武田信玄は北条氏を攻めるため武蔵方面へ進出しました。八王子の廿里付近では武田方の小山田信茂と北条方が戦ったと伝わっています。その後、滝山城は武田勢の攻撃を受けても守り抜きました。","今の町並みの中に残る文化財の解説から、城とのつながりを探ろう。","https://www.city.hachioji.tokyo.jp/kankobunka/003/003/001/003/p005294.html"],["dir-JMH-144011-0003","小田原を落とせなかった信玄と、帰路の戦い。","1569年、武田信玄は北条氏の本拠・小田原城を攻めましたが、攻略には至りませんでした。帰国する武田勢と北条勢が三増付近で衝突し、武田勢は帰国しました。戦闘の詳しい人数や経過には後世の軍記による記述も含まれます。","戦いを記念する碑と、周囲の山地の広がりを見比べてみよう。","https://www.town.aikawa.kanagawa.jp/sports_bunka/bunka/bunkazaihogo/bunkazai/6763.html"],["dir-JMH-192121-0039","山道をめぐって起きた、甲斐と相模の争い。","1530年、相模の北条氏綱の勢力が甲斐へ進出し、甲斐の小山田氏がこれを迎え撃ちました。上野原の矢坪坂は、甲斐と関東を結ぶ地形が戦国の政治に関わっていたことを伝えています。","山と谷が道を狭めている様子に注目しよう。","https://www.city.uenohara.yamanashi.jp/site/kyoiku/1586.html"],["dir-JMH-234427-0010","桶狭間の前にも、信長は今川勢と戦っていた。","1554年、尾張の水野氏を支援する織田信長は、今川方の村木砦を攻めました。織田・水野側が勝ち、この地域での協力関係が強まります。戦いの経過は『信長公記』にも記されています。","砦跡と地域の解説を見て、有名な桶狭間以前の勢力関係を知ろう。","https://higashiura-kanko.com/history/murakitoride/"],["municipal-JMH-232025-0215","一つの地名に、いくつもの戦いの記憶。","小豆坂は、16世紀に今川氏と織田氏が争った場所として知られています。1564年には徳川家康側と三河一向一揆の勢力との戦いにも関係しました。江戸時代以降、これらの合戦が地域の地名や伝承として受け継がれてきました。","地名と史跡の由来を見比べてみよう。","https://www.city.okazaki.lg.jp/bunka/torikumi_bunka/1004568/1004592/1004726/1004757.html"],["municipal-JMH-112011-0008","有名な夜戦の話、どこまで史料で分かる？","戦国時代の河越では、北条氏と上杉氏が城をめぐって争いました。河越夜戦の詳しい話は後世の記録にもとづく部分があり、人数などは確かではありません。東明寺付近は古くから戦いと結び付けられてきました。","碑や案内板を見て、確かな記録と語り継がれた話の違いを考えよう。","https://www.city.kawagoe.saitama.jp/1014520/c0000/1014698/c2002.html"],["m83-kodokan","武士も学校で学んでいた。","1841年、水戸藩は弘道館という藩校を開きました。藩校とは、藩が武士などの教育を行う学校です。学問と武芸を重んじた幕末の教育を知る場所で、後に徳川慶喜の謹慎にも関係しました。","正門や正庁、至善堂の役割を見て、昔の学校と今の学校を比べよう。","https://kodokan-ibaraki.jp/"],["m81-manjiro-house","海辺の小さな家から、世界へ。","土佐清水で少年時代を過ごしたジョン万次郎は、海を渡って外国で暮らし、やがて日本に戻りました。この場所の建物は2010年に写真をもとに復元され、当時の漁村の暮らしを紹介しています。","復元された住まいから、旅立つ前の生活を想像してみよう。","https://www.shimizu-kankou.com/spot/manjiroseika/"],["m82-sakura-juntendo","外国の医学を学び、日本の医療を変えていく。","江戸時代の佐倉では、オランダ語の医学書を通じて西洋医学を学ぶ塾が開かれました。佐倉順天堂は藩の医学と教育の歴史を伝える場所です。今のように翻訳された教材が多くなかった時代の学びが見えてきます。","医学書と医療器具の展示から、当時の医療と現代の違いを探ろう。","https://www.city.sakura.lg.jp/soshiki/bunkaka/bunkazai/sisetsu/juntendou/5797.html"],["m83-garyu","昔の殿様の場所でも、建物の年代は別かもしれない。","この場所は大洲藩主の遊賞地だったと伝えられます。しかし現存する建物は明治時代に河内寅次郎が造ったものです。土地にまつわる歴史と、今目にする建築の年代が異なる好例です。","建築の細部や庭園を見て、明治時代の美意識を感じてみよう。","https://www.city.ozu.ehime.jp/site/kanko/24677.html"],["g65-03","戦いの時代にも、学問を学ぶ場所があった。","足利学校は歴史的な教育施設です。足利の学問史を知る上で重要な場所で、今の建物には復元された部分があります。寺や城と並んで、学問の歴史も地域を形作ってきました。","復元建築や解説を見て、どんな場所で昔の人が学んでいたかを知ろう。","https://www.city.ashikaga.tochigi.jp/education/000031/"],["m83-bunbu","勉強と武芸、両方を学ぶ学校。","松代藩文武学校は、藩の人材を育てる教育の場でした。武士には戦いの技術だけでなく、知識や教養も求められていました。今も学問や武芸のための空間を見学できます。","教室と稽古場の違いを見比べてみよう。","https://www.sanadahoumotsukan.com/facility_detail.php?n=3"],["m84-dejima","日本と外国を結んだ、小さな窓口。","江戸時代の日本には外国との交流を制限する仕組みがありましたが、海外との関係がなくなったわけではありません。長崎の出島はオランダとの貿易や知識の交流に関わる重要な場所でした。現在は復元建物や資料でその歴史を学べます。","展示を見ながら、外国から入った物や知識を探そう。","https://www.at-nagasaki.jp/spot/63"],["m-hist-egawa","外国船が来た時代、海をどう守るか。","幕末、外国との関係が変わるなか、江川英龍らは行政と海の防備に関わりました。江川邸は代官の仕事と暮らしを伝える住宅で、韮山の歴史を知る手がかりになります。","役所としての機能と住まいとしての構造を比べよう。","https://www.egawatei.com/information/"],["16","山の尾根が、そのまま城の仕掛けになる。","榛名山のふもとに築かれた箕輪城は長野氏の城を経て、井伊直政の時代に大きく整備されました。山の尾根を分ける深い堀などが残り、建物がなくても地形から城の守り方を知ることができます。","大堀切と土橋。堀切は尾根を横切って掘った溝です。","https://www.city.takasaki.gunma.jp/page/6448.html"],["21","江戸の城が、日本の政治の中心になるまで。","1457年に太田道灌が江戸城を築いたとされます。1590年、徳川家康が江戸に入りました。幕府を開いた後も、次の将軍たちの時代まで城の拡張は続き、江戸は全国政治の中心となりました。","堀・石垣・門を見ながら、城の広さを想像してみよう。","https://www.env.go.jp/garden/kokyogaien/1_intro/his_01.html"],["41","将軍を退いた家康は、どこから政治を動かした？","徳川家康は将軍職を譲った後、駿府城を拠点として政治に関わりました。火災や地震で失われた建物もありますが、1989年には巽櫓、1996年には東御門が復元されました。","L字形の巽櫓と門の防御構造。復元建物と当時の遺構を見分けよう。","https://www.sumpu-castlepark.com/gomon/about/"],["77","海の水をお堀に引き込んだ城。","1588年、生駒親正が高松城の築城を始めました。讃岐の海辺に置かれたこの城は、その後も高松藩の拠点となりました。海水を利用した堀には、山城とは異なる地形を生かした工夫があります。","海水の堀、月見櫓、天守台を見比べてみよう。","https://www.city.takamatsu.kagawa.jp/smph/kurashi/kosodate/bunka/bunkazai/shiteibunkazai/kenzo/siro.html"],["dir-JMH-142140-0008","上杉氏同士が争った、戦国の入り口。","1486年に太田道灌が殺害された後、扇谷上杉氏と山内上杉氏の間で争いが起きました。実蒔原はその争いに関わる場所です。伊勢原市の解説によれば、扇谷側の上杉定正が勝利したことは自身の書状にも伝わります。兵力などは後世の軍記と区別する必要があります。","同じ上杉という名でも、別の一族が対立したことを市の解説で確かめよう。","https://www.city.isehara.kanagawa.jp/bunkazai/docs/2013060300254/"],["dir-JMH-162108-0027","戦国時代、寺も地域の政治に関わっていた。","南砺市の資料によると、八乙女山には瑞泉寺の出城があったと伝わります。増山城の神保氏と瑞泉寺は対立し、上杉謙信もこの地域に関わったとされています。ここは寺院が地域の勢力としても存在した時代の記憶を伝える史跡です。","現地の解説や資料で、寺と城の関係を確認しよう。山道の状況にも注意。","https://culture-archives.city.nanto.toyama.jp/culture/bunkazai/bunkazai0181/"],["bunka-401-108","縄文時代の大きな村が、野球場の建設予定地から見つかった。","1992年に本格的な発掘が始まった三内丸山遺跡では、約5900〜4200年前を中心とする住居や墓、巨大な柱穴、生活道具などが多数見つかりました。重要性から1994年に保存が決まります。出土品は人々が長い期間暮らしていたことを教えてくれます。","竪穴建物と巨大な柱の跡。復元建物は当時の姿を考える手がかりで、建物の用途には諸説があります。","https://sannaimaruyama.pref.aomori.jp/about/iseki/"],["bunka-401-1353","約2000年前にも、水田と家が並ぶ村があった。","1943年、工場建設中に登呂遺跡が発見されました。戦後の調査で水田、住居、倉庫、木製の道具などが一緒に見つかります。弥生時代の稲作や暮らしを知る重要な発見となりました。洪水の被害も確認されており、自然との関係も考えられます。","復元された水田・住居と博物館の出土資料を見比べてみよう。","https://www.shizuoka-toromuseum.jp/toro-site/about-torosite/"]].map(([id,hook,text,look,source])=>[id,{hook,text,look,source}]));
 const storyTerms=[['曲輪','くるわ。城を堀や土塁などで区切った場所。'],['土塁','どるい。土を盛り上げて作った防御用の壁。'],['堀切','ほりきり。尾根を掘り切って敵の移動を防ぐ溝。'],['天守','てんしゅ。城を象徴する高い建物。'],['廃城','はいじょう。城が政治・軍事の拠点として使われなくなること。'],['転封','てんぽう。大名が別の領地へ移されること。'],['藩','はん。江戸時代、大名が治めた領地やその政治組織。'],['藩校','はんこう。藩が設けた教育施設。'],['代官','だいかん。領地の行政や年貢徴収を担当した役人。'],['国人','こくじん。中世の地域に根付いた武士の勢力。'],['合戦','かっせん。武士の勢力などが戦った出来事。'],['古墳','こふん。古代に造られた大きな墓。'],['貝塚','かいづか。昔の食生活や暮らしを知る手がかりとなる貝殻などの堆積。'],['発掘','はっくつ。地面に残る遺構や物を調査すること。'],['遺構','いこう。昔の建物や施設の痕跡。'],['復元','ふくげん。史料や発掘成果などをもとに以前の姿を再現すること。'],['模擬天守','もぎてんしゅ。かつての天守の姿を確定して復元したものではない天守風建物。']];
 const readable=s=>String(s??'').replace(/<[^>]+>/g,'').trim();
 const sentences=s=>readable(s).match(/[^。！？!?]+[。！？!?]?/g)?.map(x=>x.trim()).filter(Boolean)||[];
 const sourced=u=>typeof u==='string'&&/^https:\/\/[^ ]+$/.test(u);
 function storyContext(c,isFacility){
  const type=String(c.siteCategory||c.kind||''),name=String(c.name||'');
  if(type==='battle')return ['ここは何をめぐる戦いの跡なのか。','古戦場とは、過去の戦いに関わる場所です。戦いの時代、相手、争いの背景が分かると、今の地形と結び付けて理解できます。','案内板で戦いの年と関係した勢力を確認しよう。'];
  if(type==='archaeology'||/古墳|貝塚|遺跡/.test(name))return ['地面に残るものから、昔の暮らしを読み解く。','考古遺跡では、建物の跡や出土品などを手がかりに過去の生活を調べます。現在目に見えるものが当時の建造物とは限りません。','出土品や発掘成果の紹介があるか探そう。'];
  if(type==='person'||/生誕|墓|旧居/.test(name))return ['ここにゆかりのある人は、どんな時代を生きたのだろう。','人物ゆかりの場所では、生涯のどの時期と結び付いているかを調べると歴史が身近になります。後世に建てられた記念碑もあります。','人物と場所の関係、建立年代を案内で確認しよう。'];
  if(type==='town')return ['昔の町には、どんな人が暮らしていた？','街道や歴史地区は、人々の往来や仕事、暮らしの変化を知る手がかりです。','町並みや道の形、建物が造られた時代に注目。'];
  if(type==='building'||isFacility)return ['この建物や展示から、昔の暮らしを知る。','歴史的な建物や資料は、造られた時代の技術、生活、社会の役割を知る手がかりになります。','建築年代、元の用途、現存と復元の違いを調べよう。'];
  return ['この場所は、昔どんな役割を果たしたのだろう。','城郭は領地を守り、政治や暮らしを支える拠点にもなりました。個々の城の役割は時代や立地により異なります。','堀や土塁、城の範囲、現地の公開条件を確認しよう。'];
 }
 function storyModel(c,isFacility=false){
  const authored=storyEntries.get(String(c.id))||storyEntries.get(String(c.legacyHistoricId||''));
  if(authored)return {...authored,level:'個別あらすじ',paragraphs:sentences(authored.text),sources:[[ 'あらすじの出典',authored.source]]};
  const context=storyContext(c,isFacility),h=isFacility?null:history(c),a=h?.addition||{},item=h?.items?.find(x=>x.confirmed&&sourced(x.source))||h?.items?.[0];
  const exhibition=readable(c.exhibits),metadata=!!(c.directory||c.imported||c.verification==='directory');
  const informative=exhibition.length>=28&&!metadata&&!/^(?:文化財・歴史スポット|公開資料|未確認)/.test(exhibition);
  const raw=readable(item?.body||(!isFacility?c.history:informative?exhibition:''));
  if(raw){
   const source=item?.source||(isFacility?c.official:c.historySource),parts=sentences(raw);const chronology=(a.timeline||[]).filter(x=>Array.isArray(x)&&typeof x[0]==='string'&&typeof x[1]==='string'&&x[0].trim()&&x[1].trim()).slice(0,8);
   const glossary=storyTerms.filter(([word])=>raw.includes(word)).slice(0,4);
   const good=sourced(source)&&Boolean(isFacility||item?.confirmed);
   return {level:good?'収録済み資料のやさしい概要':'参考概要・出典要確認',hook:context[0],text:raw,paragraphs:parts.length?parts:[raw],look:a.highlights||context[2],glossary,chronology,sources:[['概要の出典',source],['年表の出典',a.timelineSource||a.historySource],['見学情報の出典',a.highlightsSource||a.historySource]].filter(x=>sourced(x[1])),unconfirmed:!good};
  }
  return {level:'個別あらすじ未調査',hook:context[0],text:context[1],paragraphs:[context[1]],look:context[2],metadata:true,sources:[['掲載元・調査先',c.official||c.source||c.sources?.[0]]]};
 }
 function stopStorySpeech(){} // Old custom narration retired; the historical text remains.
 function storyCard(root,c,isFacility=false){
  const s=storyModel(c,isFacility),card=el('section',null,'story-card');card.dataset.level=s.metadata?'missing':s.unconfirmed?'reference':'sourced';
  card.append(el('div','歴史を知らなくても楽しめる','story-kicker'),el('h3','この場所のあらすじ','story-title'),el('small',s.level,'story-status'),el('h4',s.hook,'story-hook'));
  const text=el('div',null,'story-text');
  if(s.metadata)note(text,'この地点の個別の出来事・人物・年代はまだ確認できていません。以下は史跡の種類に応じた見方です。');
  else if(s.unconfirmed)note(text,'出典との個別照合が不十分な参考概要です。伝承・諸説は確定した事実として扱いません。');
  for(const p of s.paragraphs)text.append(el('p',p));card.append(text);if(s.chronology?.length){const fold=el('details',null,'story-words');fold.append(el('summary','出来事の順番を知る'));const list=el('ol',null,'story-chronology');for(const [date,body] of s.chronology){const li=el('li');li.append(el('strong',date+'：'),document.createTextNode(body));list.append(li)}fold.append(list);card.append(fold)}
  if(s.metadata){const facts=[c.era&&('収録年代：'+c.era),c.designation||c.exhibits].filter(Boolean);if(facts.length)card.append(el('p',facts.join(' ／ '),'story-metadata'))}
  const tip=el('div',null,'story-tip');tip.append(el('strong','現地ではここに注目'),el('p',s.look));card.append(tip);
  const terms=s.glossary||storyTerms.filter(([word])=>s.text.includes(word)).slice(0,4);if(terms.length){const fold=el('details',null,'story-words');fold.append(el('summary','歴史用語をやさしく説明'));const dl=el('dl');for(const [word,meaning] of terms)dl.append(el('dt',word),el('dd',meaning));fold.append(dl);card.append(fold)}
  sourceList(card,s.sources);if(s.metadata||s.unconfirmed)link(card,'公式資料を調べる ↗',officialSearch(c,'歴史 由来 文化財 公式'));
  root.append(card);return card;
 }


function visitGuideModel(c,facility=false){
 if(!window.CASTLE_VISIT_GUIDE)return null;
 const audit=beginnerAudit(c,facility,true),review=facility?facilityBeginner(c):beginner(c),h=facility?null:history(c),legacy=window.CASTLE_VISIT_LEGACY||{};
 return window.CASTLE_VISIT_GUIDE.build({site:c,facility,addition:facility?{}:A[c.id]||{},research:facility?{}:data(c),audit,review:review.review||{reason:review.reason,source:review.source,checked:review.checked},route:facility?null:access(c),history:h?.items||[],story:storyModel(c,facility),legacy:facility?{}:{fields:legacy.fields?.[c.id],history:legacy.history?.[c.id]},today:day()});
}

 // Opening a detail dialog is independent of optional data and presentation.
 function detailTask(errors,label,fn){
  try{fn();return true;}catch(e){errors.push(label);console.error('[城アプリ] 詳細表示: '+label,e);return false;}
 }
 function detailFeedback(d,errors,retry,root){
  d.querySelector('.detail-recovery-status')?.remove();
  if(!errors.length)return;
  const box=el('section',null,'detail-recovery-status');box.setAttribute('role','status');
  box.append(el('p','一部の情報を表示できませんでした。'),button('もう一度表示',retry));
  const host=root||d.querySelector('.guide-panel');
  if(host)host.prepend(box);else{const head=d.querySelector('.dialog-title');if(head)head.insertAdjacentElement('afterend',box);else d.prepend(box);}
 }

function visitFold(parent,label,fill){
 const fold=el('details',null,'visit-fold'),body=el('div',null,'visit-fold-body');
 fold.append(el('summary',label),body);parent.append(fold);let done=false;
 const render=()=>{if(!fold.open||done)return;body.replaceChildren();try{fill(body);done=true;}catch(e){console.error('[城アプリ] 詳細の展開: '+label,e);body.replaceChildren(el('p','表示できませんでした。','guide-note'),button('再表示',render));}};
 fold.addEventListener('toggle',render);return fold;
}
function visitRouteCard(parent,route,compact=true){
 const item=el('article',null,'visit-route'),top=el('div',null,'visit-route-head');
 const range=(n,m)=>'約'+n+(m!=null&&m!==n?'〜'+m:'')+'分';
 top.append(el('strong',route.name));
 if(Number.isFinite(route.total))top.append(el('b',range(route.total,route.totalMax),'visit-route-total'));
 item.append(top);
 const includesVehicle=route.steps?.some(s=>!['walk','hike','bike'].includes(s.mode)),scope=route.scope&&route.scope!=='掲載された経路・区間'?route.scope:'';
 if(includesVehicle&&Number.isFinite(route.total))item.append(el('small',[scope,'待ち時間別'].filter(Boolean).join('・'),'guide-note'));
 else if(scope&&(!route.steps?.length||/まで|別|起点|区間/.test(scope)&&!scope.includes(route.steps[route.steps.length-1]?.to+'まで')))item.append(el('small',scope,'guide-note'));
 if(route.steps?.length===1&&compact&&Number.isFinite(route.total)){
  const s=route.steps[0],line=el('p',s.from+' → '+s.to,'visit-single-route');
  item.append(line);
  if(s.detail&&/予約|指定便|季節|運休|限定|工事|注意|急|通行|期間|山道|上り|別/.test(s.detail))item.append(el('small',s.detail,'guide-note'));
 }else if(route.steps?.length){
  const list=el('ol',null,'visit-route-steps');
  for(const s of route.steps){
   const li=el('li'),dest=el('div',null,'visit-route-dest');dest.append(el('strong',s.from+' → '+s.to));
   if(s.detail&&(!compact||/予約|指定便|季節|運休|限定|工事|注意|急|通行|期間|山道|上り|別/.test(s.detail)))dest.append(el('small',s.detail,'guide-note'));
   li.append(el('span',s.label,'visit-route-mode'),dest,el('b',Number.isFinite(s.minutes)?range(s.minutes,s.minutesMax):'時間不明','visit-route-minutes'));list.append(li);
  }item.append(list);
  if(!Number.isFinite(route.total)&&route.steps.some(s=>!Number.isFinite(s.minutes)))item.append(el('small','合計時間は算出できません。','guide-note'));
 }else{
  const p=el('p',null,'visit-guide-value visit-route-text');
  for(const t of window.CASTLE_VISIT_GUIDE.routeTextParts(route.text))p.append(el('span',t.text,t.mode?'visit-inline-mode':''));
  item.append(p);
 }
 if(route.note&&(!compact||!/^(?:市電と徒歩の合計。待ち時間・乗換移動は含まない。)$/.test(route.note)))item.append(el('p',route.note,'guide-note'));
 parent.append(item);
}

function quickExcerpt(value,max=145){
 const text=String(value||'').replace(/\s+/g,' ').trim();
 if(text.length<=max)return text;
 const part=text.slice(0,max),end=Math.max(part.lastIndexOf('。'),part.lastIndexOf('！'),part.lastIndexOf('？'));
 return end>=30?part.slice(0,end+1):part.slice(0,max-1)+'…';
}
function quickVisitSummary(card,c,facility,view){
 const story=storyModel(c,facility),review=facility?facilityBeginner(c):beginner(c);
 const facts=el('div',null,'quick-facts');
 const item=(label,value,noteText='')=>{if(!value)return;const section=el('section',null,'quick-fact');section.append(el('h4',label),el('p',value));if(noteText)section.append(el('small',noteText,'guide-note'));facts.append(section);};
 const abstract=story.metadata?'':quickExcerpt(story.text);
 item('どんな場所？',abstract||quickExcerpt(facility?c.exhibits:view.remains)||'個別の概要は未収録です。',abstract&&story.unconfirmed?'参考概要・出典未照合':(!abstract&&story.metadata?'個別の歴史は未確認':''));
 item('見学の目安',[review.label,view.terrainLabel,view.compactTime&&('見学 '+view.compactTime)].filter(Boolean).join(' ／ '),quickExcerpt(review.reason,100));
 const route=view.preferred;
 if(route){
  const steps=route.steps||[],modes=[...new Set(steps.map(s=>s.label).filter(Boolean))],duration=Number.isFinite(route.total)?'約'+route.total+(Number.isFinite(route.totalMax)&&route.totalMax!==route.total?'〜'+route.totalMax:'')+'分':'所要時間未確認';
  const endpoints=steps.length?[steps[0].from,steps[steps.length-1].to].filter(Boolean).join(' → '):quickExcerpt(route.text||route.name,100);
  const scope=route.scope&&route.scope!=='掲載された経路・区間'?route.scope:'';
  item('主な行き方',[endpoints,[modes.join('＋'),duration].filter(Boolean).join('・')].filter(Boolean).join(' ／ '),[scope,steps.some(s=>!['walk','hike','bike'].includes(s.mode))&&Number.isFinite(route.total)?'待ち時間別':''].filter(Boolean).join('・'));
 }else if(view.station)item('主な行き方',quickExcerpt(view.station.value,105),quickExcerpt(view.station.note,110));
 else item('主な行き方','確認済みの交通案内なし');
 card.append(facts);
}

function sharedVisit(root,c,facility=false,expanded=false){
 const model=visitGuideModel(c,facility);if(!model)return;
 const b=model.bear,a=facility?{}:A[c.id]||{},d=facility?c:data(c),view=window.CASTLE_VISIT_GUIDE.compactVisit(model);
 const card=el('section',null,'shared-visit-card');card.append(el('h3','訪問・安全情報（全レベル共通）'));
 // Bear information is shown once by detailSafety.
 if(view.urgent||a.visitStatus){const box=el('section',null,'visit-critical');box.append(el('strong','通行規制・公開制限'),el('p',[...new Set([view.urgent?.value,a.visitStatus].filter(Boolean))].join('\n')));for(const u of [...new Set([...(view.urgent?.sources||[]),a.visitStatusSource].filter(Boolean))])link(box,'公式案内 ↗',u);card.append(box);}
 else if(view.uncertainPublic)card.append(el('p','公開範囲未確認。許可された場所のみ見学。','visit-public-caution'));
 const facts=el('dl',null,'level-facts');
 const row=(host,label,value)=>{const div=el('div');div.append(el('dt',label),el('dd',value?String(value):'個別情報なし'));host.append(div);};
 const fieldBy=k=>model.fields.find(f=>f.key===k);
 const review=facility?facilityBeginner(c):beginner(c);
 row(facts,'訪問しやすさ',review.label);row(facts,'開館・公開時間',model.service?.hours||period(d,'hours')||a.hours||c.hours);row(facts,'定休日',model.service?.closed||period(d,'closed')||a.closed||c.closed);row(facts,'料金',model.service?.fee||period(d,'fee')||a.fee||c.fee);
 for(const k of ['access','duration','place','restricted','equipment','stamp']){const x=fieldBy(k);if(x)row(facts,x.label,x.value);}
 card.append(facts);priorityService(card,model);visitPractical(card,model);
 const official=facility?c.official:d.official||a.accessSource||c.source;if(official)link(card,'公式見学案内 ↗',official);
 if(Number.isFinite(c.lat)&&Number.isFinite(c.lon))link(card,'地図で経路を見る ↗',maps(c,'transit'));
 const extra=el('details',null,'shared-visit-more');extra.open=expanded;extra.append(el('summary','訪問情報・根拠資料の詳細'));const rest=el('dl',null,'level-facts');
 row(rest,'所在地',a.address||d.address||c.address||c.area);row(rest,'初めての見学方法',review.tip||review.reason);
 for(const k of ['station','remains','school']){const x=fieldBy(k);if(x)row(rest,x.label,x.value);}
 if(!facility){const h=history(c),list=facilities(c);row(rest,'城主・勢力',h.owners||h.catalog?.founder);row(rest,'築城・改修',h.catalog?.years);row(rest,'関連資料館',list.length?list.slice(0,5).map(x=>x.name).join('・')+(list.length>5?' ほか':''):'収録なし');}else row(rest,'展示・見どころ',c.exhibits);
 extra.append(rest);const cited=model.fields.flatMap(x=>x.sources.map(u=>[x.label,u]));sourceList(extra,cited);card.append(extra);root.append(card);window.CASTLE_OFFLINE_RESEARCH?.mount(card,c,facility);
}
function levelLinks(root,items,select){const box=el('div',null,'level-links guide-purpose-grid');for(const [key,title,sub] of items){const b=button('',()=>select(key));b.append(el('strong',title),el('small',sub));box.append(b);}root.append(box);}
function intermediate(root,c,select){
 root.append(el('h3','中級者向け｜城の構造・現地の見方','guide-section-heading'),el('p','基本の訪問情報に加え、遺構・縄張り・見学経路・資料館を調べる。','guide-intro'));
 levelLinks(root,[['sights','遺構・構造','曲輪・堀・石垣'],['mapguide','縄張り・案内図','地形と城郭構成'],['traffic','登城・交通','複数の見学経路'],['museum','関連資料館','展示・収蔵先'],['photos','写真・昔と今','年代の比較']],select);
 visitFold(root,'現地の遺構と構造',body=>{sightPanel(body,c);editorialDiagram(body,c);});
 visitFold(root,'周辺の城郭・関連史跡',body=>{editorialRelated(body,c);discoveryPanel(body,c);});
}
function advanced(root,c,select){
 root.append(el('h3','人物・関連史跡','guide-section-heading'));
 const h=history(c),facts=el('dl',null,'guide-facts');field(facts,'主な城主・関係勢力',h.owners||h.catalog?.founder,c);root.append(facts);
 const actions=el('div',null,'guide-actions');actions.append(button('時代別勢力地図',()=>openAtlas(c,'power')),button('歴史タイムマシン',()=>openAtlas(c)),button('別の城と比較',()=>openAtlas(c,'compare')));if(window.CASTLE_HISTORY_LIBRARY?.openSite)actions.append(button('保存済み歴史史料',()=>window.CASTLE_HISTORY_LIBRARY.openSite(c.id)));root.append(actions);
 editorialContext(root,c);editorialRelated(root,c);discoveryPanel(root,c);
}
// Priority visit records remain separate from the common nine-field audit.
function visitPractical(parent,model,{terrain=false}={}){
 if(!model?.priority)return;
 const section=el('section',null,'visit-practical');
 const rows=[...model.practical];
 if(terrain){for(const k of ['place','duration']){const f=model.fields.find(x=>x.key===k&&x.status!=='missing');if(f)rows.unshift({...f,label:k==='place'?'登城・地形':'見学・登城時間'});}}
 const dl=el('dl',null,'guide-facts');
 for(const f of rows){field(dl,f.label,f.value);if(f.note){const last=dl.lastElementChild;if(last)last.append(el('small',f.note,'guide-note'));}
  const last=dl.lastElementChild;if(last){for(const [i,u] of f.sources.entries())link(last,(f.status==='reference'?'参考資料':'出典')+(f.sources.length>1?' '+(i+1):'')+' ↗',u);}
 }
 if(rows.length){section.append(dl);parent.append(section);}
}
function priorityService(parent,model){
 if(!model?.service)return;
 const div=el('div',null,'guide-note');
 for(const [i,u] of model.service.sources.entries())link(div,'利用案内'+(i?' '+(i+1):'')+' ↗',u);
 parent.append(div);
}

function visitGuideCard(root,c,facility=false,mode='overview'){
 const model=visitGuideModel(c,facility);if(!model)return;
 const view=window.CASTLE_VISIT_GUIDE.compactVisit(model),card=el('section',null,'visit-guide-card visit-compact');
 card.append(el('h3',mode==='quick'?'まず知りたいこと':mode==='traffic'?'行き方':'訪問ガイド'));
 // Safety and public access are not optional details.
 if(view.urgent){
  const warning=el('section',null,'visit-critical');
  warning.append(el('strong','見学時の注意'),el('p',view.urgent.value));
  if(view.urgent.note&&!/^(?:収録されている|個別の|収録案内)/.test(view.urgent.note))warning.append(el('small',view.urgent.note));
  for(const u of view.urgent.sources.slice(0,1))link(warning,'公式案内 ↗',u);
  card.append(warning);
 }else if(view.uncertainPublic){card.append(el('p','公開範囲の情報なし。許可された場所だけ見学。','visit-public-caution'));}
 else if(view.restricted?.status==='reference'){const s=el('p',view.restricted.value,'visit-public-caution');card.append(s);}
 const extraNotice=!facility&&A[c.id]?.visitStatus;
 if(extraNotice&&!(view.restricted?.value||'').includes(extraNotice)){
  const warning=el('section',null,'visit-critical');warning.append(el('strong','見学時の注意'),el('p',extraNotice));link(warning,'公式案内 ↗',A[c.id]?.visitStatusSource);card.append(warning);
 }
 if(mode==='quick'){quickVisitSummary(card,c,facility,view);root.append(card);return card;}
 if(mode!=='traffic'){
  const summary=el('div',null,'visit-glance');
  for(const [label,value] of [['現地の様子',view.terrainLabel],['見学時間',view.compactTime]]){
   if(value){const cell=el('div',null,'visit-glance-cell');cell.append(el('small',label),el('strong',value));summary.append(cell);}
  }
  if(summary.children.length)card.append(summary);
  if(view.remains){const r=el('div',null,'visit-short-line');r.append(el('small','見られるもの'),el('p',view.remains));card.append(r);}
 }
 if(view.preferred){
  const section=el('section',null,'visit-transit');
  if(mode!=='traffic')section.append(el('h4','行き方'));
  visitRouteCard(section,view.preferred);
  if(view.alternate.length)visitFold(section,'ほかの行き方（'+view.alternate.length+'）',body=>view.alternate.forEach(r=>visitRouteCard(body,r,false)));
  card.append(section);
 }else{
  const section=el('section',null,'visit-transit');
  if(mode!=='traffic')section.append(el('h4','行き方'));
  if(view.station){section.append(el('p',view.station.value,'visit-guide-value'));if(view.station.note)section.append(el('small',view.station.note,'guide-note'));}
  else section.append(el('p','交通案内の情報なし。','guide-note'));
  card.append(section);
 }
 if(mode==='traffic'||mode==='visit')visitPractical(card,model,{terrain:mode==='traffic'});
 // A real map link, not a request to research or a claimed verified itinerary.
 const mapRow=el('div',null,'visit-map-actions');
 link(mapRow,'地図で経路を見る ↗',maps(c,'transit'));
 card.append(mapRow);
 if(mode!=='traffic'&&view.stamp){
  const stamp=el('div',null,'visit-short-line visit-stamp-line');stamp.append(el('small','スタンプ'),el('p',view.stamp+(view.stampOther?' ほか':'')));
  card.append(stamp);
 }
 if(mode!=='traffic'&&view.details.length){
  visitFold(card,'服装・スタンプ・見学の詳細',body=>{
   const dl=el('dl',null,'visit-guide-list');
   for(const f of view.details.filter(f=>f.key!=='school')){
    const row=el('div',null,'visit-guide-row'),dd=el('dd');
    dd.append(el('p',f.value,'visit-guide-value'));
    if(f.note&&!/^(?:個別の|個別史料|収録済み|収録案内|地形の出典|一般的な時代名)/.test(f.note))dd.append(el('p',f.note,'guide-note'));
    if(f.status==='guidance')dd.append(el('small','準備の目安','guide-note'));
    row.append(el('dt',f.label),dd);dl.append(row);
   }body.append(dl);
   const school=view.details.find(f=>f.key==='school');
   if(school){const study=el('div',null,'visit-short-line');study.append(el('strong','教科書との関連'),el('p',school.value));if(school.note)study.append(el('small',school.note,'guide-note'));body.append(study);}
  });
 }
 // Source links, dates, and the full copy are secondary, not repeated under every row.
 const cited=model.fields.filter(f=>f.sources.length&&f.status!=='missing');
 const routes=model.transit||[];
 if(cited.length||routes.length)visitFold(card,'出典・詳しい案内',body=>{
  for(const f of cited){const s=el('div',null,'visit-source-group');s.append(el('strong',f.label));if(f.checked)s.append(el('small',f.checked,'guide-note'));for(const [i,u] of f.sources.entries())link(s,'資料 '+(i+1)+' ↗',u);body.append(s);}
  for(const r of routes){const s=el('div',null,'visit-source-group');s.append(el('strong',r.name));visitRouteCard(s,r,false);for(const [i,u] of [...new Set([r.source,...(r.sources||[])])].entries())link(s,'交通案内 '+(i+1)+' ↗',u);body.append(s);}
  const msg=el('small','','guide-note'),lines=[model.name+'（'+model.area+'）｜訪問ガイド',...model.fields.filter(f=>f.status!=='missing').map(f=>f.label+'\n'+f.value+(f.note?'\n'+f.note:'')+(f.sources.length?'\n'+f.sources.join('\n'):''))];
  body.append(button('まとめをコピー',async()=>{try{await navigator.clipboard.writeText(lines.join('\n\n'));msg.textContent='コピーしました。';}catch{const t=el('textarea');t.value=lines.join('\n\n');t.readOnly=true;body.append(t);t.focus();t.select();msg.textContent='選択した文章をコピーできます。';}}),msg);
 });
 root.append(card);return card;
}


/* CASTLE_EDITORIAL_BEGIN: independent book dissolved into per-site pages. */
const editorialEdition={"notes":["海と崖の上に置かれたチャシ。城郭という言葉を本州の天守のイメージだけで考えないことから始めよう。","星形の輪郭は近世の日本の城と何が違うのか。箱館開港から明治維新までの変化をたどる。","松前藩の北方交易と幕末の海防。時代の異なる福山館と再築された城を分けて読む。","津軽氏の居城から近代の公園へ。天守だけでなく堀・門・郭の配置にも注目。","中世の武家館の暮らしを、復元された本丸の建物と周囲の堀から考える。","南部氏が築いた城下町。石垣の高さや川との位置関係から城の構成を読む。","古代の役所と軍事拠点。多賀城碑と政庁跡を合わせ、奈良・平安時代の東北を理解する。","伊達政宗が選んだ丘陵。市街を見渡す位置と平地の城下との高低差が手掛かり。","佐竹氏の国替えと秋田藩の成立。土塁や堀が主体の城に目を向ける。","最上氏から歴代山形藩主へ。広い平地に設けられた堀と門を見比べよう。","山の城と麓の藩政の場。幕末の二本松と戊辰戦争につながる歴史を読む。","戦国末期から会津藩、戊辰戦争へ。再建天守と石垣、城下の史跡を区別して巡る。","東北への交通の結節点。三重櫓と石垣の修復にも着目したい。","徳川御三家の城。弘道館と藩政・教育を合わせて見ると城の役割が広がる。","方形の武家館と寺院。鎌倉武士の足利氏を、堀と土塁の形から学ぶ。","長野氏の拠点から井伊氏の城へ。大堀切が郭をどう区切るかを観察する。","山頂の石敷きと池が残る関東の山城。尾根の曲輪と発掘・整備の成果を読む。","荒川と深沢川に挟まれた台地。北条氏の北関東支配と自然地形の利用を考える。","江戸に近い城下と藩政。本丸御殿から武士の行政・生活を想像する。","下総の藩政拠点。土塁の城と、近代の軍用地への変化をたどる。","将軍の居城から皇居へ。広大な堀、門、本丸跡に江戸の都市構造が残る。","北条氏の拠点であり1590年の攻撃の舞台。山麓の居館と山頂の防御を分けて見る。","北条氏の領国経営を知る入口。戦国期の広大な城と近世城郭を混同しない。","武田氏の政治拠点。館を囲む堀と土塁、背後の要害山城との関係を考える。","武田氏滅亡後の甲斐。石垣のある近世城郭と躑躅ヶ崎の館を比べたい。","千曲川沿いの拠点。海津城と松代藩の時代をつなぎ、真田氏の近世を読む。","二度の上田合戦と城の再整備。伝承だけでなく現存・移築された建物を区別する。","低地に向かって下る城郭の地形。千曲川の谷と城下町の位置を見よう。","現存天守の内部と堀の外側。天守群が組み合わさる構造と築城期の違いを読む。","伊那谷の交通と領国支配。武田氏の時代と高遠藩の時代の両方を扱う。","新発田藩の城郭。水堀・表門・櫓を見ながら藩政の拠点としての姿を考える。","越後上杉氏の広大な山城。山頂のみでなく斜面の曲輪にも意味がある。","前田利長の隠居城と高岡の町。建物が失われても水堀が規模を伝える。","能登畠山氏の山城。いくつもの曲輪に分かれた山上の空間を追う。","加賀藩の中心。多様な石垣と復元建物から城の長い改修史を読む。","越前の現存天守。建築年代についての調査と伝承を区別して考える。","朝倉氏の城下町跡。山城と谷の武家屋敷、町家を一つの都市として読む。","東美濃の山上の石垣。中世の支配と近世の改修が重なる場所。","斎藤氏の稲葉山城から信長の岐阜へ。山頂と麓の政治空間を結び付ける。","箱根の尾根に刻まれた障子堀。石垣のない城にも高度な防御設計がある。","今川氏の駿府から家康の大御所時代へ。発掘された天守台にも注目。","近世東海道の城。木造復元天守と現存御殿を見比べる。","木曽川と城下を見下ろす現存天守。川を利用した交通と防御を考える。","徳川の天下普請と尾張の拠点。天守、御殿、櫓の現存・再建の違いを押さえる。","家康の誕生地として知られる城。松平氏の時代と近世岡崎藩をつなぐ。","長篠合戦は城の攻防と切り離せない。城跡と設楽原の位置関係を地図で確認する。","伊賀の支配拠点。高い石垣と天守の建設年代を別々に見る。","蒲生氏郷の城と商業都市。石垣と武家地、町のつながりを読む。","浅井氏の山城と近江の交通。曲輪の位置から城の広がりを把握する。","井伊氏の城と城下町。現存天守、門、庭園から江戸初期の城を学ぶ。","信長が琵琶湖東岸に築いた城。天主が失われても石垣・道・礎石が語る。","六角氏の山城。山上の広範な曲輪と石垣を通して中世近江を読む。","将軍の京都の拠点。二の丸御殿と庭園から政治儀礼の空間を考える。","豊臣期と徳川期の大坂城は別の姿。現在見える石垣の年代を確認する。","楠木正成の時代の山城。南北朝の動乱と山の地形の関係を読む。","但馬の山上に残る石垣。景観だけでなく山麓との高低差と城の構造を見る。","山陰道につながる丹波の盆地。天下普請と近世の城下町を学ぶ。","瀬戸内の海上・陸上交通を意識して、櫓と城の位置を観察する。","現存天守群と複雑な門の通路。白い外観だけではなく防御の重層性を読む。","赤穂藩の城。海辺の城下、城郭の線形、藩政の歴史に注目。","大規模な山上の石垣。戦国期の前身と近世城郭の発展を考える。","紀州徳川家の居城。虎伏山と平地の堀・郭を合わせて読む。","山上と麓の石垣が残る城。戦国末期の攻防と鳥取藩の整備を分ける。","宍道湖と水路の城下。現存天守と堀から松江藩の都市を読み解く。","尼子氏の本拠。毛利氏との争い、山と谷の地形を重ねて考える。","山上の石垣と谷間の城下町。山陰と山陽をつなぐ位置に着目。","森忠政による近世城郭。段を重ねる石垣と復元された櫓を読む。","現存天守のある山城。雲海だけでなく登城路と山上の縄張りを観察する。","古代山城の一つ。築城年代や目的に残る不確かさを押さえて学ぶ。","宇喜多氏から池田氏の城へ。旭川と城の形、後楽園との関係をたどる。","西国の要所に築かれた城。鉄道駅の位置と近世城郭の広さを見比べる。","毛利元就の山城。多数の曲輪と城下の史跡から領国形成を読む。","毛利氏から福島氏・浅野氏へ。デルタの地形と水堀、近現代史にも注目。","錦川と山頂の城。吉川氏の城下と再建天守の位置を区別する。","毛利氏の近世の拠点。指月山と堀、城下の町並みをつなげて歩く。","吉野川河口の藩政拠点。城山と庭園から阿波の近世を読む。","海水を引き込む堀。瀬戸内海の交通と高松藩の城を考える。","高い石垣を段ごとに観察し、現存天守との規模の対比を見る。","海に面する近世城郭。水堀と海上交通、藤堂高虎の築城を学ぶ。","河野氏の中世城館。土塁と堀から石垣・天守に頼らない城を知る。","勝山の上の天守群。平地の城下から山頂に至る城の構成を読む。","肱川沿いの城。現存櫓と木造復元天守から保存・復元の違いを考える。","宇和島伊達氏の城。小高い山と現存天守に注目。","山内氏の城。現存する天守と本丸御殿を一体で見られる意義を学ぶ。","黒田氏の大規模な城郭。隣接する鴻臚館跡から古代と近世を比較する。","大宰府を守る古代山城。石塁・土塁と広域の防衛体系を読む。","朝鮮出兵のために築かれた拠点。周囲の陣跡と国際関係の歴史を合わせて考える。","弥生時代の環濠集落。中世の城とは異なる社会と防御を学ぶ。","鍋島氏の藩政の拠点。復元本丸御殿と堀に着目。","海峡を見渡す城。平戸藩と海外交易の歴史を混同せず年代で整理する。","島原藩の城郭。島原・天草一揆の舞台である原城とは別の場所として理解する。","加藤氏から細川氏の居城。武者返しの石垣と地震後の保存・復旧を読む。","相良氏の長い支配。球磨川沿いの城と近世の改修に注目。","大分川河口の平城。府内の城下、堀と櫓をたどる。","台地の端に残る大規模な石垣。自然地形と人工の防御を見比べる。","伊東氏の城と城下町。飫肥杉を含む地域の文化にも目を向ける。","島津氏の近世の政治拠点。天守のない御楼門と周囲の歴史施設を読む。","北山のグスク。琉球の政治史と曲線的な石垣を本州の城と比較する。","中城のグスク。曲輪を連ねる石垣と琉球の按司の時代を学ぶ。","琉球王国の政治・儀礼の中心。復元事業と世界遺産としての遺構を区別する。","津軽海峡沿いの中世の館。海上交通と和人・アイヌの歴史を一方的に描かず考える。","山上の館から港と海を望む。中世道南の交易と拠点の配置を読む。","北畠氏の中世城館。堀や郭と発掘資料から津軽の中世を知る。","南部氏の内紛と1591年の九戸政実の乱。天下統一が北奥へ及ぶ過程を読む。","仙台藩の南の要所。片倉氏の城と近世城下、木造復元天守を観察する。","男鹿半島の丘陵に広がる中世城郭。海上交通と地形の関係を見る。","古代の出羽の拠点。復元された外郭東門と発掘資料から古代の行政を学ぶ。","庄内の近世城郭。鶴岡公園と藩校などから酒井氏の時代を読む。","上杉氏が移った米沢。城址と上杉神社、藩政史の資料を合わせて見る。","田村氏から近世の三春藩へ。丘陵の城と城下の町を結ぶ。","蘆名氏の大規模な山城。会津盆地を見下ろす地形と複数の曲輪に注目。","中世から近世に使われた山城。石垣と山頂の地形を読む。","霞ヶ浦水系の水辺の城。櫓門や堀と城下町の関係を考える。","佐野氏の山城。山頂の石垣と防御施設を見て関東の戦国を読む。","真田氏と北条氏の境界の拠点。1590年の小田原攻めへ至る関係を考える。","利根川と片品川に近い台地。真田氏の城と城下町の位置関係を読む。","岩山と険しい地形が印象的な真田氏の拠点。訪問時は山道の条件を優先。","関東平野の水辺に築かれた城。1590年の攻防とその後の藩政を区別する。","土造りの技巧を観察する。誰がいつ築いたかの議論も大切にする。","畠山重忠ゆかりの館と後世の城郭。時代の違う遺構を混同しない。","千葉氏の中世の本拠。台地と谷を使った郭の配置を読む。","本多忠勝ゆかりの近世城郭。房総の城下町と復元建物の関係を見る。","多摩丘陵の北条氏の山城。堀と土橋を通して土の城の設計を知る。","幕末の海防施設。砲台の輪郭から開国と江戸湾防備を学ぶ。","横浜の丘陵に残る空堀。近郊の自然と中世の防御を一緒に観察できる。","秀吉の小田原攻めの拠点。一夜城の伝承と実際の石垣・築城工程を区別する。","勝頼が移した武田氏最後の本拠。未完成の城と1582年の滅亡を考える。","躑躅ヶ崎館の背後の山城。館と山上の防御拠点を地図で比べる。","幕末の星形の城郭。五稜郭と共通する特徴、異なる規模を読む。","諏訪湖のほとりの城。湖岸の変化と近世諏訪藩の歴史を見る。","日本海側の交通を意識し、山城の石垣と城下町をつなぐ。","堀と土塁の大きな近世城郭。高田の城下と築城の背景を読む。","上杉氏の家督争いに関わる山城。御館の乱を人物関係から理解する。","神通川に近い平城。戦国の城と富山藩の城郭、現在の模擬天守を分ける。","越中の中世山城。曲輪と堀切に着目して地形の使い方を考える。","加賀一向一揆の拠点。武家だけでなく宗教勢力が城を築いた時代を学ぶ。","福井藩の大規模な平城。県庁のある本丸と石垣に近世の姿を読む。","盆地を見下ろす山城と近世の城下。再建天守と城の歴史を分けて見る。","若狭の山城。若狭武田氏や織田勢力との関係を地形から考える。","越前と近江の境目の山城。峠道と曲輪・堀切の関係が見どころ。","奥美濃の盆地を見下ろす城。城下の水路や町並みと合わせて理解する。","自然の巨岩と石垣の組み合わせ。木曽川沿いの険しい地形に着目。","東美濃の山城。森氏と織田政権の関係、石垣の残存を読む。","関ヶ原合戦に近い拠点。現在の再建天守と1600年の城を区別する。","北条早雲の出発点の一つとされる城。伝承と出典のある事実を分ける。","丸馬出しや堀。武田氏の築城と徳川氏の改修を比較する。","遠江の攻防の要所。武田・徳川の争いを、二つの本曲輪や尾根から読む。","家康が過ごした遠江の城。戦国末期と近世浜松藩、現在の石垣を区別する。","信長の拠点から小牧・長久手の戦いへ。山上の石垣と発掘成果を見る。","三河の土の城。堀切や土塁から曲輪の分け方を読み解く。","豊川沿いの拠点。戦国・近世の三河支配と石垣の変化を学ぶ。","藤堂氏の藩政の中心。近世城下と現在の公園の範囲を比較する。","伊勢の北畠氏の政治拠点。館跡と庭園から公家・武家の文化を読む。","伊勢の低い丘陵の城。南北朝の歴史から近世城郭までをたどる。","熊野の山間の城。石垣と周囲の交通、紀伊の支配の関係を見る。","近江の境目を守る山城。尾根の曲輪と石垣に着目。","豊臣秀次の城と八幡の町。短い城の歴史と城下の発展を結ぶ。","明智光秀ゆかりの城。転用石材の石垣と近世城郭を観察する。","三好氏の畿内支配の拠点。尾根の構造から大規模な中世山城を読む。","三好長慶の本拠の一つ。大阪平野を見渡す地形と石垣に着目。","海に近い泉州の城。岸和田藩の町と復興天守を別々に見る。","山上の有子山城と麓の出石城。二つの城の時代差と地形を比較する。","丹波の赤井氏の山城。明智光秀の丹波攻略と山上の遺構を考える。","淡路島の海上交通の要所。山上の石垣と麓の城下を読む。","大和の盆地に築かれた近世城郭。石垣と城下町の形成に注目。","宇陀の山城と麓の町。石垣の残る城と伝統的町並みをつなぐ。","熊野川の河口に近い城。海と川の交通、石垣を読む。","因幡の山間部の城。山上の石垣と街道の位置関係を観察する。","中海を望む城郭。山上の石垣から港町と藩政の歴史を読む。","石見の近世城郭。丘陵と海への交通、城跡の石垣を考える。","秀吉の水攻めの舞台。低湿地の地形と毛利氏・織田勢力の関係を読む。","瀬戸内海の港の城。小早川氏の拠点と、駅に近接する天主台を観察する。","小早川氏の沼田川沿いの山城。川の対岸の城との位置関係を考える。","大内氏の館と背後の高嶺城。中世の山口の都市と防御を一緒に読む。","阿波細川氏・三好氏の拠点。館と城の遺構、発掘資料から畿内との関係を学ぶ。","阿波の山城。石垣のある山上の城郭と斜面の地形を読む。","讃岐の東の海辺の山城。石垣と引田の港町を関連付ける。","瀬戸内の海賊衆・村上海賊の拠点。島と潮流が持つ意味を学ぶ。","山間部の中世城郭。河川が曲がる地形と曲輪を読み解く。","長宗我部氏の本拠。土佐の領国形成と四国への勢力拡大を学ぶ。","関門海峡の九州側の要地。城下町と近世小倉藩の役割を考える。","大宰府への入口を守る巨大な土塁。古代の防衛施設として大野城と比較。","筑後川に近い城郭。久留米藩の歴史と石垣、城下を読む。","古代の山城。大宰府周辺を守る施設の一つとして地形を学ぶ。","唐津湾に面する城。港、河口、近世の城と復興天守の関係を見る。","対馬に築かれた古代山城。海峡の向こうとの関係を古代東アジア史から考える。","幕末に完成した五島の海防の城。開国期の島の歴史を読む。","島原・天草一揆の歴史と世界遺産の構成資産。信仰・政治・社会の背景を考える。","古代の肥後の城。復元建物と発掘資料を区別して古代の地方支配を学ぶ。","球磨川河口の近世城郭。熊本藩の支城としての位置を読む。","黒田氏の九州での拠点。河口の城と石垣から交通・支配を考える。","山上の石垣を持つ豊後の城。時代による城郭の変化と地形に注目。","大友氏の丹生島城から近世臼杵へ。海に囲まれた旧地形を意識する。","豊後南部の山城。山上の石垣と城下の位置を考える。","日向の近世城郭。千人殺しの石垣という呼称と実際の遺構を区別する。","伊東氏と島津氏の城。山城と麓の館、発掘成果に目を向ける。","薩摩・大隅の中世城郭。台地と深い谷の地形を生かした防御を読む。","薩摩の中世城郭と麓の武家屋敷。シラス台地の地形も理解する。","琉球のグスク。石垣の積み方と曲線の形から本州の城との差を知る。","海を望むグスク。阿麻和利の時代と琉球王国の形成を考える。"],"chapters":[["はじめに","城を歩くと日本史が見えてくる","城とは天守のある建物ではない。政治を行う場所、人や物が集まる場所、敵の進入を防ぐ場所を組み合わせた空間である。古代の防衛施設や役所、中世の武家館、戦国の山城、江戸時代の城下町は同じ地図にあっても時代も役割も違う。まず地形を見て、次に誰がいつ使ったのかを考え、最後に現在残るものを確かめよう。","この本の使い方","各城のページは、読みどころ、歴史、遺構、訪問情報の順に構成した。歴史本文の資料と、見学のための編集上の着眼点は分けている。出典のない従来概要は参考扱いであり、特定の年代や逸話を確定事実として読まない。公式スタンプ帳そのものではなく、実物への押印・認定は日本城郭協会の案内に従う。"],["日本史の流れ","古代から中世へ――城の前史","弥生時代の環濠集落は、堀や柵によって生活の場を区画した。律令国家の時代には大宰府の周辺や東北などに防備・行政の拠点が置かれた。中世になると武士の館や山上の防御拠点が発達する。環濠集落、古代山城、武家館を単純に一つの発展段階にまとめることはできないが、社会の組織と土地の使い方が遺構に表れる。","教科書との接続","弥生時代と律令国家、武士の成立、鎌倉幕府。吉野ヶ里・大野城・多賀城・足利氏館を見比べると時代ごとの違いが分かる。"],["日本史の流れ","戦国時代の入口――応仁の乱と地域の権力","1467年に始まった応仁の乱では京都が戦場となり、幕府の支配力は次第に揺らいだ。ただし、戦国時代の始まりを全国一律の一年に定めることは難しい。守護、守護代、国人などの関係は地域によって異なり、家臣や寺社、商人の力も無視できない。領主は城や街道、河川の要所を押さえ、軍事と領国経営の拠点を整えた。","現地で考える","山城の配置は、敵を防ぐだけでなく領内交通の監視や、麓の集落との関係を示す。領国の境界や勢力圏を現在の県境に重ねないようにしよう。"],["日本史の流れ","織田信長――戦国大名から統一政権へ","信長は尾張を基盤に勢力を伸ばし、1560年の桶狭間の戦いを経て美濃へ進出した。1567年に稲葉山城を攻略して岐阜を拠点とし、1568年に足利義昭を奉じて上洛した。1573年には義昭を京都から追放し、1576年から安土城の築城を進める。1582年、本能寺の変で死去した。","城で読む","小牧山城・岐阜城・安土城を続けて読むと政治の舞台の移動が分かる。安土城の天主の姿は史料や研究で復元案が異なるため、模型を唯一の正解と扱わない。"],["日本史の流れ","武田・上杉・北条――東国の戦国","甲斐の武田氏、越後の上杉氏、相模の北条氏は外交、同盟、対立を繰り返した。川中島の戦いはその一部であり、各家は周辺の国衆や家臣の動向に対応した。武田氏は1582年に滅亡し、北条氏は1590年の小田原攻めで降伏した。山城、館、広域の城のネットワークを通じて、教科書の合戦名の背後にある政治を考えられる。","読む順番","武田氏館→新府城→春日山城→鉢形城→小田原城。物理的な移動順ではなく、歴史を理解するための読書順。"],["日本史の流れ","豊臣秀吉――統一と大規模築城","1582年以後、秀吉は織田政権の後継をめぐる争いに勝ち、各地の大名を従えた。1585年に関白となり、1590年に北条氏を降伏させる。その後は朝鮮出兵が行われ、国内外の人々に大きな影響を与えた。大坂城や名護屋城は、権力の集中と大規模な人員・資材の動員を考える場となる。","見学の注意","豊臣期の大坂城と徳川期の大坂城を区別する。朝鮮出兵については日本国内の動員だけでなく、朝鮮半島の被害と国際関係も合わせて学ぶ。"],["日本史の流れ","徳川家康――関ヶ原から江戸幕府へ","家康は三河の松平氏に生まれ、戦国大名として領国を拡大した。1590年には関東へ移り、1600年の関ヶ原の戦いで勝利した後、1603年に征夷大将軍となった。1614・1615年の大坂の陣で豊臣氏は滅亡する。家康の生涯は戦国の軍事拠点から全国統治のための城への変化を知る手掛かりになる。","読む順番","岡崎城・浜松城・駿府城・江戸城・大坂城。江戸幕府の成立年と、豊臣氏が滅亡した年を区別して覚えよう。"],["日本史の流れ","江戸時代――城は藩政の中心となる","幕府は大名を統制し、城をめぐる法令も定めた。1615年の一国一城令では原則として大名の居城以外の城の整理が進んだが、例外や地域差がある。近世城郭は軍事施設であると同時に役所、家臣の居住、物資の集積、都市の核となった。天守がなくても藩政は機能する。","現地で考える","御殿、武家屋敷、藩校、寺町、街道、水路を城と合わせて見る。城跡の地割は現在の道路や官公庁にも残ることがある。"],["日本史の流れ","幕末・明治――近代の要塞と廃城","19世紀には外国船への備えや開港に伴う防衛施設の建設が進んだ。五稜郭、品川台場、龍岡城、福江城などは戦国の城と目的や設計が異なる。明治維新後は城の建物の撤去や転用が進み、軍用地、公園、学校などへ姿を変えた。一部の建築は保存・移築された。","現地で考える","廃城の年、建物が取り壊された年、史跡指定の年は別の出来事である。城の後史も歴史の一部として読む。"],["城郭入門","縄張り――城の平面を読む","縄張りとは城の平面的な構成である。曲輪は堀や土塁、石垣などによって区切られた空間であり、全てが同じ役割を持つわけではない。虎口は出入口で、枡形や馬出しなど、通路の方向や視線を制御する設計が見られる。縄張り図を持って現地を歩くと、単なる草地や窪地が意味を持ち始める。","観察の順番","入口から中心の曲輪まで、曲がり角、段差、隣接する郭を記録する。土の城では落ち葉の下に空堀が隠れるため、道を外れず安全な位置から見る。"],["城郭入門","石垣と土の城――見た目だけで年代を決めない","石垣には自然石を多く用いる野面積み、加工石の隙間を詰める打込接ぎ、整形した石を合わせる切込接ぎなどがある。実際の城では時期の異なる石垣や修復が混在する。石を使わない城でも堀切・竪堀・土塁・横堀など、地形を利用した複雑な構造を備える。石垣の美しさは城の価値を決める唯一の尺度ではない。","観察の順番","石の大きさ、加工、目地、角の積み方を離れた安全な位置から見る。石垣には登らず、転落・崩落のおそれがある場所に入らない。"],["城郭入門","天守・櫓・御殿――本物と復元を区別する","天守は城の象徴的な建物だが、すべての城にあったわけではない。現存天守は近世以前の天守建築が残るもの、復元天守は失われた建物を資料に基づき再建したもの、復興天守や模擬天守は異なる条件で建てられたものとして区別される。分類は個別の建物の来歴を確認する必要がある。櫓、門、御殿、塀にも価値がある。","現存12天守","弘前・松本・丸岡・犬山・彦根・姫路・松江・備中松山・丸亀・松山・宇和島・高知。工事や公開制限があり得るため公開案内を確認する。"],["城郭入門","資料・伝承・発掘――史実を確かめる","古文書や日記、同時代の絵図、考古学的な発掘資料は、城の実像を知る重要な手掛かりである。後世の軍記や地域伝承は文化史の資料にはなるが、そこで語られる逸話がそのまま同時代の事実とは限らない。研究は新しい発見によって更新される。史料の成立時期、出典、対象とする年代、研究者の解釈を確認したい。","読書のルール","推定、伝承、諸説あり、といった表現を消さない。復元図は根拠と年代を確認する。自治体の発掘報告や国指定文化財等データベースを参照する。"],["旅の技術","山城を安全に楽しむ","街中の城址公園と未舗装の山城は同じ感覚では歩けない。山城では登城口までの移動とは別に登り下り、休憩、帰路を見込む。滑りにくい靴、飲料、雨具、地図、充電済みの端末を用意する。荒天、積雪、凍結、落石、倒木、獣の出没があるときは無理に入らない。立入禁止、私有地、工事区間の表示を守る。","時間の考え方","公式案内の徒歩時間は、指定された出発地点から指定された到着地点までの目安。山頂までの全行程とは限らない。下山、バス待ち、暗くなる時刻を別に計画する。"],["旅の技術","鉄道・バスで城を巡る","駅からの直線距離と、歩道のある実際の経路は異なる。駅名だけで判断せず、登城口、バス停、公開時間、乗継、帰りの最終便を確認する。公共交通で回る場合は、一日の訪問数よりも見学時間と帰路の余裕を優先する。駅から近い城でも展示施設の閉館日がある。","出発前の確認","城ごとのページに既存の公式案内とアクセス評価を表示する。時刻表や運賃は変わるため、当日の公式交通情報を確認する。"],["旅の技術","城下町・博物館・食文化を読む","城下町は軍事と政治だけでなく商業、職人、寺社、流通の歴史を伝える。城と資料館を組み合わせると、現地では見えない発掘品、絵図、武具、生活用具の意味を理解しやすい。郷土料理や老舗を訪ねる際は、創業年や料理の成立年代が戦国時代と直接結び付くかどうかを資料で確かめたい。","スタンプと記録","公式スタンプは設置施設の開館日・時間・変更情報を確認して押印する。アプリのしおりや読書済み記録は公式認定や登城記録とは別物である。"],["旅の技術","古戦場・史跡を訪ねる","古戦場には現在の住宅、農地、道路が含まれることが多い。当時の地形と現代の土地利用は違うため、案内板・資料館・地図を組み合わせて理解する。城跡と戦いの場所は必ずしも同じではない。合戦の逸話を読む場合は史料の成立年代にも注意する。","マナー","私有地や田畑に入らず、慰霊施設では節度ある行動を取る。石碑の位置が合戦の正確な地点を示すとは限らない。"]],"regions":[["北海道・東北",["北海道","青森県","岩手県","宮城県","秋田県","山形県","福島県"],"古代の東北経営、北方交易、中世武士の館、伊達・南部・津軽・最上・蘆名などの領国、近世の城下と幕末の戦い。地域によって城が担った役割が大きく異なる。港や盆地、河川を意識して読もう。",[2,3,7,8,12,104,109]],["関東",["茨城県","栃木県","群馬県","埼玉県","千葉県","東京都","神奈川県"],"鎌倉の武士から戦国の北条氏、上杉氏、国衆、江戸幕府へ。台地の土塁・堀を持つ中世城館と巨大な近世都市江戸を対比する。都市化で見えにくい遺構にも注目。",[15,17,21,23,118,119,126]],["甲信越",["山梨県","長野県","新潟県"],"甲斐・信濃・越後には山地と盆地が連なり、武田、上杉、真田などが城のネットワークを築いた。街道、河川、峠と城を組み合わせて見ると地理が歴史を説明する。",[24,27,29,32,127,128,133]],["北陸",["富山県","石川県","福井県"],"北陸の戦国社会には朝倉氏、畠山氏、一向一揆など多様な勢力がいた。のちの前田氏や松平氏の近世城郭と、谷や尾根を用いた中世城郭の違いを読む。",[34,35,37,135,136,139,140]],["東海",["岐阜県","静岡県","愛知県","三重県"],"織田、徳川、豊臣の時代をつなぐ地域。東海道、美濃の河川、三河の山地、伊勢湾沿岸などが、拠点の選択を左右した。山城と天守を持つ城を続けて訪ねると変化が見える。",[39,41,43,44,45,46,149,148]],["近畿",["滋賀県","京都府","大阪府","兵庫県","奈良県","和歌山県"],"京都を中心とする政治、畿内の戦国大名、信長と秀吉の築城、徳川政権の都市。中世から近世への移行を湖・山・街道・城下町を通じて理解できる。",[49,50,51,53,54,59,160,163]],["中国・四国",["鳥取県","島根県","岡山県","広島県","山口県","徳島県","香川県","愛媛県","高知県"],"毛利、尼子、宇喜多、長宗我部、三好、河野などの勢力と、瀬戸内海の交通が重要な地域。山陰の山城、瀬戸内の海城、四国の近世城郭を見比べたい。",[65,68,72,75,77,79,84,175,178,180]],["九州・沖縄",["福岡県","佐賀県","長崎県","熊本県","大分県","宮崎県","鹿児島県","沖縄県"],"古代の対外防衛から戦国の大友・島津・龍造寺・相良、豊臣政権、江戸時代の諸藩へ。琉球王国のグスクは独自の歴史的文脈で読む。日本列島と東アジアの関係を考える章でもある。",[85,86,87,88,92,97,98,100,186,188]]],"routes":[["東京・江戸を知る",[21,124,125],"江戸幕府の城、幕末の海防、戦国の土の城を比較する。江戸城の公開範囲と品川台場の一般公開範囲は異なる。","近郊の複数日に分けてもよい。"],["北条氏と小田原",[23,126,40,22],"戦国の領国と1590年の小田原攻めを学ぶ。小田原と石垣山は同じ地域だが山中城・八王子城は別行程として扱う。","山城の歩行条件・バスの帰路を確認。"],["武田氏の甲斐",[24,128,127,25],"武田氏の館と要害、新府城、武田氏滅亡後の甲府城を比べる。","山城は天候と歩行時間を別に見積もる。"],["真田氏と上信越",[27,115,116,117,26],"真田氏の戦国期の拠点と松代藩の時代を比較する。","地域が離れるため複数日に分割。"],["信長をたどる尾張・美濃・近江",[149,39,43,51],"小牧山、岐阜、木曽川の城、安土を読み、政治拠点の移動と城の構造を学ぶ。","安土城の登城時間を確保する。"],["家康の三河・遠江・駿河",[45,148,41],"岡崎・浜松・駿府を通して家康の生涯と近世への転換を読む。","展示施設の開館日を確認し複数日の計画を立てる。"],["湖東の城と中世から近世",[49,51,52,50],"小谷・安土・観音寺・彦根で山城と近世城郭の違いを見る。","小谷・観音寺城は山城。城下散策とは別計画にする。"],["天下人の近畿",[53,54,59],"二条城、大坂城、姫路城から政権・城下町・建築を学ぶ。","入場待ち、観覧時間を余裕を持って確保。"],["山陰・山陽の戦国",[65,64,72,73,171],"尼子・毛利・豊臣政権と近世城郭をつなぐ。","広域の読書・旅行テーマ。複数の旅に分ける。"],["瀬戸内の海城",[77,79,178,177,78],"水堀、海上交通、島の拠点、港の城、山上の石垣を比べる。","能島の見学は公式の公開条件・船便を確認。"],["土佐の城と長宗我部・山内",[180,84],"戦国の長宗我部氏と近世の山内氏の時代を比較する。","岡豊城は山の遺構、高知城は階段と現存建築に注意。"],["古代大宰府の防衛",[182,86,184],"巨大な土塁と山城の関係を地図で理解する。","山道は登城ルート・天候に合わせて行程を分ける。"],["琉球王国のグスク",[98,99,199,200,100],"北山や按司の時代と琉球王国の形成を、石垣の形と地形から理解する。","公共交通の本数・公開時間・工事を確認。"]]};
const editorialById=new Map((window.CASTLES||[]).filter(c=>c.group===1||c.group===2).map(c=>[String(c.id),c]));
const editorialChaptersByCastle=[
 [1,[7,15,55,69,86,88,182,184,186,189]],
 [2,[16,17,18,22,24,32,34,37,38,39,40,46,49,52,63,65,72,80,103,104,106,110,111,112,114,115,116,117,118,119,120,121,123,125,127,128,133,135,136,139,140,142,143,145,146,147,150,153,155,156,159,160,162,163,168,171,173,174,175,176,177,178,179,180,197,198]],
 [3,[37,39,43,46,49,51,143,149,151,156,160]],
 [4,[16,17,18,22,23,24,25,26,27,30,32,40,114,115,116,117,118,119,123,125,126,127,128,133,145,146,147]],
 [5,[22,23,51,54,87,104,118,126,144,157,163,171]],
 [6,[21,23,25,27,39,41,43,44,45,46,48,50,53,54,56,57,59,67,71,73,75,77,79,84,85,89,92,94,97,126,144,148,149,152,157,172,191]],
 [8,[2,3,11,12,13,21,124,129,187,188]]
];
const editorialTypes={
 '山城':{label:'山の尾根を利用する城',key:'hill',tip:'高低差や曲輪、尾根を切る堀の役割を意識して見る。'},
 '平山城':{label:'丘と平地を組み合わせる城',key:'slope',tip:'高台の中心部と麓の城郭・城下の関係を読む。'},
 '平城':{label:'平地の城',key:'flat',tip:'堀や土塁、石垣、門と町の位置関係を読む。'},
 '海城':{label:'海辺の城',key:'sea',tip:'海や水路、港と防御・交通の関係を読む。'},
 '古代城柵':{label:'古代の行政・防衛拠点',key:'flat',tip:'役所・門・囲いなどの配置から、古代の行政を考える。'},
 '古代山城':{label:'古代の山城',key:'hill',tip:'地形と防御施設の広がりを考える。中世の山城とは年代や役割が異なる。'},
 '環壕集落':{label:'堀で区画された集落',key:'flat',tip:'生活空間と周囲の堀の関係を読む。'},
 '台場':{label:'砲台・海防施設',key:'sea',tip:'水辺と防備のための施設の位置関係を見る。'},
 '城館':{label:'武家の館・城館',key:'flat',tip:'居住・政治の空間と堀や土塁の区画を読む。'},
 '城郭群':{label:'複数の拠点・遺構',key:'group',tip:'各遺構の位置と時代を個別に確認する。'},
 '古代防塁':{label:'古代の防塁',key:'wall',tip:'長い土塁や地形と通路の関係を考える。'}
};
function editorialModel(c){
 const i=Number(c?.id),own=editorialById.get(String(c?.id)),listed=!!own&&own.name===c.name&&Number.isInteger(i)&&i>=1&&i<=200;
 const a=A[c?.id]||{},kind=a.kind||c?.kind||'',type=editorialTypes[kind]||null;
 const region=listed?editorialEdition.regions.find(r=>r[1].some(x=>String(c.area||'').split('・').includes(x))):null;
 const specific=listed?editorialChaptersByCastle.filter(x=>x[1].includes(i)).map(x=>x[0]):[];
 if(listed&&!specific.length)specific.push(i===1||[7,69,86,88,107,182,184,186,189].includes(i)?1:7);
 const chapterIds=listed?[...new Set([...specific,9,...(type?.key==='hill'||type?.key==='slope'?[10,13]:[11,14]),12,15,16,0])]:[];
 const routes=listed?editorialEdition.routes.filter(r=>r[1].includes(i)):[];
 return {listed,lead:listed?editorialEdition.notes[i-1]:'',kind,type,region,chapterIds,routes};
}
function editorialDiagram(root,c){
 const m=editorialModel(c);if(!m.type)return;
 const f=el('figure',null,'ed-diagram');f.append(el('figcaption',m.type.label+'：構造の模式図'));
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 360 154');svg.setAttribute('role','img');svg.setAttribute('aria-label',m.type.label+'の一般的な構造。個別城郭の復元図ではない。');
 const make=(tag,attrs,text)=>{const n=document.createElementNS(svg.namespaceURI,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));if(text)n.textContent=text;svg.append(n);return n};
 const path=(d,cl)=>make('path',{d,class:cl});const label=(x,y,t)=>make('text',{x,y,class:'ed-svg-label'},t);
 if(m.type.key==='hill'||m.type.key==='slope'){
  path('M0 140L43 118L74 118L112 82L148 82L165 55L197 55L209 75L221 66L234 91L267 91L302 122L360 140Z','ed-land');
  path('M165 55H197M112 82H148M234 91H267','ed-edge');path('M209 75L221 66','ed-cut');label(151,41,'曲輪');label(212,52,'堀切');label(65,105,'斜面・登城路');
 }else if(m.type.key==='sea'){
  path('M0 84H360V154H0Z','ed-water');path('M30 84L86 65L119 65L143 31H215L250 66H295L330 84Z','ed-land');path('M119 65L143 31H215L250 66','ed-edge');label(150,21,'城郭・防備');label(18,117,'水辺');label(251,57,'陸地');
 }else if(m.type.key==='group'){
  for(const x of [24,136,248])make('rect',{x,y:55,width:88,height:55,rx:10,class:'ed-land'});
  path('M112 82H136M224 82H248','ed-edge');label(20,40,'遺構 A');label(132,40,'遺構 B');label(244,40,'遺構 C');label(101,136,'位置・時代を個別に確認');
 }else if(m.type.key==='wall'){
  path('M0 140H360V154H0Z','ed-land');path('M20 140L105 140L139 74H221L255 140H340Z','ed-land');path('M139 74H221','ed-edge');label(145,59,'土塁');label(15,130,'外側');label(272,130,'内側');
 }else{
  make('rect',{x:18,y:22,width:324,height:114,rx:8,class:'ed-water'});make('rect',{x:41,y:40,width:278,height:78,rx:4,class:'ed-land'});make('rect',{x:128,y:55,width:104,height:48,rx:3,class:'ed-court'});path('M180 118V136','ed-edge');label(145,83,'中心部');label(56,62,'区画');label(24,16,'堀・囲い');label(193,132,'出入口');
 }
 f.append(svg,el('p',m.type.tip,'ed-diagram-tip'),el('small','一般的な説明図。実際の地形・縄張り・遺構の残存状況を再現した図ではありません。','ed-note'));root.append(f);
}
function editorialPhoto(root,c,select){
 const host=el('div',null,'ed-photo-host');root.append(host);
 const embedded=window.CASTLE_DAILY_DATA?.photos?.[c.id];
 if(embedded&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(embedded.src||'')&&embedded.license&&embedded.source){
  const f=el('figure',null,'ed-embedded');const im=el('img');im.src=embedded.src;im.alt=c.name+'の収録画像';im.loading='lazy';im.decoding='async';f.append(im);const cap=el('figcaption', [embedded.title,embedded.author,embedded.license,'縮小版'].filter(Boolean).join(' / '));link(cap,'原典',embedded.source);if(embedded.licenseUrl)link(cap,'利用条件',embedded.licenseUrl);f.append(cap);host.append(f);
 }else{
  if(window.CASTLE_WIKI_LIVE?.preview)window.CASTLE_WIKI_LIVE.preview(host,c);else host.append(el('p','写真は「写真・昔と今」から確認できます。','ed-note'));
 }
 if(select){const b=button('写真・昔と今を見る',()=>select('photos'));b.className='ed-photo-link';host.append(b);}
 return host;
}
function editorialLead(root,c,select,withPhoto=true){
 const m=editorialModel(c),a=A[c.id]||{},h=history(c),r=access(c),b=beginner(c),card=el('section',null,'ed-lead');
 const title=el('div',null,'ed-lead-title');title.append(el('div',[c.group===1?'日本100名城 No.'+c.id:c.group===2?'続日本100名城 No.'+c.id:c.group===3?'ヨーロッパの城':'城郭・史跡',c.area].filter(Boolean).join(' ｜ '),'ed-eyebrow'),el('h3',c.name,'ed-name'));card.append(title);
 const wrap=el('div',null,'ed-lead-grid');if(withPhoto)editorialPhoto(wrap,c,select);
 const copy=el('div',null,'ed-lead-copy');copy.append(el('div','この城を読む視点','ed-label'));
 if(m.lead)copy.append(el('p',m.lead,'ed-lead-text'),el('small','独自編集の見学・読書の着眼点。史実は下の出典付き資料で確認。','ed-note'));
 else if(a.highlights)copy.append(el('p',a.highlights,'ed-lead-text'));
 else {const info=h.items.find(x=>x.confirmed&&x.body)||h.items.find(x=>x.body);if(info){copy.append(el('p',info.body,'ed-lead-text'));if(!info.confirmed)copy.append(el('small','参考概要・個別資料未照合','ed-note'));if(info.source)sourceList(copy,[['概要の出典',info.source]]);}else copy.append(el('p','個別の歴史資料は未収録です。下の位置・公開案内と調査先をご覧ください。','ed-note'));}
 const metrics=el('div',null,'ed-metrics');for(const [label,val] of [['形態',m.kind],['築城・改修',h.catalog?.years],['初心者向け',b.label],['交通',r.label]])if(val){const x=el('div');x.append(el('small',label),el('strong',String(val)));metrics.append(x)}if(metrics.children.length)copy.append(metrics);
 wrap.append(copy);card.append(wrap);if(select){const actions=el('div',null,'ed-jumps');for(const [key,t] of [['hist','歴史・年表'],['sights','遺構・見どころ'],['traffic','行き方・公開情報']])actions.append(button(t,()=>select(key)));card.append(actions);}root.append(card);
}
function editorialContext(root,c){
 const m=editorialModel(c);if(!m.listed)return;const box=el('details',null,'ed-context');box.append(el('summary','教科書から一歩深く：時代背景と城郭の読み方'));
 if(m.region){const d=el('div',null,'ed-context-region');d.append(el('h4',m.region[0]+'の歴史'),el('p',m.region[2]));box.append(d)}
 for(const i of m.chapterIds){const a=editorialEdition.chapters[i];if(!a)continue;const d=el('details',null,'ed-chapter');d.append(el('summary',a[1]),el('p',a[2]),el('strong',a[3]),el('p',a[4]));box.append(d)}
 box.append(el('p','通史・城郭一般の独自編集解説です。個々の城の歴史とは区別し、出典付きの個別資料を合わせて読んでください。','ed-note'));sourceList(box,[['文化庁・国指定文化財等データベース','https://kunishitei.bunka.go.jp/'],['国立国会図書館デジタルコレクション','https://dl.ndl.go.jp/'],['日本城郭協会','https://jokaku.jp/']]);root.append(box);
}
function editorialRelated(root,c){
 const m=editorialModel(c);if(!m.listed||!m.region&&!m.routes.length)return;const box=el('section',null,'ed-related');box.append(el('h3','この城から歴史をたどる','guide-section-heading'));
 const makeLinks=(ids)=>{const row=el('div',null,'ed-related-links');for(const id of ids){if(String(id)===String(c.id))continue;const next=editorialById.get(String(id));if(!next)continue;row.append(button(next.name,()=>{const dlg=root.closest('dialog');if(dlg&&openRelatedCastle)openRelatedCastle(String(next.id),dlg)}));}return row};
 for(const route of m.routes){const item=el('article',null,'ed-route');item.append(el('h4',route[0]),el('p',route[2]),makeLinks(route[1]),el('small',route[3],'ed-note'));box.append(item)}
 if(m.region){const d=el('details',null,'ed-chapter');d.append(el('summary',m.region[0]+'の関連城郭'),el('p',m.region[2]),makeLinks(m.region[3]));const same=(window.CASTLES||[]).filter(x=>x.id!==c.id&&(x.group===1||x.group===2)&&x.area===c.area).map(x=>x.id);if(same.length)d.append(el('h4','同じ都道府県'),makeLinks(same));box.append(d)}
 box.append(el('small','関連先は読書・旅の候補で、同日訪問や交通の接続を保証しません。','ed-note'));root.append(box);
}
/* CASTLE_EDITORIAL_END */

const bearViews=new WeakMap();
function paintBearMini(card,c){
 const b=window.CASTLE_VISIT_GUIDE?.bearStatus?.(c);if(!b)return;
 card.replaceChildren();card.dataset.bearStatus=b.status;
 card.append(el('strong','クマ：'+b.label));
 if(b.latest)card.append(el('small',b.latest+'・約5km圏'));
 if(b.sources?.[0])link(card,b.sourceName||'出典 ↗',b.sources[0]);
 card.title=[b.text,b.sourceLatest&&('資料の最終報告 '+b.sourceLatest),b.checked&&('取得 '+b.checked),b.guidance].filter(Boolean).join('／');
}
window.addEventListener?.('castle-bear-data',()=>{for(const card of document.querySelectorAll('.bear-mini')){const c=bearViews.get(card);if(c)paintBearMini(card,c);}});
function detailSafety(root,c,facility=false,full=false){
 const model=visitGuideModel(c,facility);if(!model)return;
 const a=facility?{}:A[c.id]||{},view=window.CASTLE_VISIT_GUIDE.compactVisit(model);
 const urgent=[...new Set([view.urgent?.value,a.visitStatus].filter(Boolean))];
 if(!full&&urgent.length&&!facility){const warn=el('section',null,'visit-critical detail-compact-alert');warn.append(el('strong','見学・通行上の注意'),el('p',urgent.join(' ／ ')));for(const u of [...new Set([...(view.urgent?.sources||[]),a.visitStatusSource].filter(Boolean))])link(warn,'公式情報 ↗',u);root.append(warn);}
 const card=el('div',null,'bear-mini');bearViews.set(card,c);paintBearMini(card,c);root.append(card);window.CASTLE_VISIT_LIVE?.mount(root,c,facility);
}

function detailIntro(root,c,facility=false){
 const story=storyModel(c,facility),section=el('section',null,'detail-priority-card detail-intro');
 section.append(el('h3',facility?'どんな場所？':'どんな城？'));
 const raw=String((story.metadata?'':story.text)||(facility?c.exhibits:c.history)||'').trim(),text=quickExcerpt(raw,140);
 section.append(el('p',text||'概要は準備中です。'));
 if(raw.length>140)visitFold(section,'もっと読む',body=>body.append(el('p',raw)));
 if(story.unconfirmed||story.metadata)note(section,'参考情報（出典要確認）');
 root.append(section);
}
function detailTravel(root,c,facility=false,select=null){
 const section=el('section',null,'detail-priority-card detail-travel');
 const card=visitGuideCard(section,c,facility,'traffic');
 if(!card)section.append(el('h3','行き方'));
 const d=facility?c:data(c),a=facility?{}:A[c.id]||{},model=visitGuideModel(c,facility),facts=el('dl',null,'guide-facts detail-visit-facts');
 const review=facility?facilityBeginner(c):beginner(c);field(facts,'所在地',a.address||d.address||c.address||c.area);field(facts,'見学しやすさ',review.label);
 for(const [key,label] of [['hours','公開時間'],['closed','定休日'],['fee','料金']])field(facts,label,model?.service?.[key]||period(d,key)||a[key]||'公式案内で要確認');
 section.append(facts);priorityService(section,model);card?.querySelector('.visit-map-actions')?.remove();routeLinks(section,c);
 const updates=el('details',null,'visit-fold detail-live-visit'),body=el('div',null,'visit-fold-body');updates.append(el('summary','営業時間・料金・休館日の最新情報'),body);section.append(updates);
 window.CASTLE_VISIT_LIVE?.mount(body,c,facility,{visitOnly:true});
 if(select){const b=button('詳しい行き方',()=>select('traffic'));b.className='detail-secondary-action';section.append(b);}
 root.append(section);
}
function detailBear(root,c,facility=false){
 const section=el('section',null,'detail-priority-card detail-bear');
 section.append(el('h3','熊の出没情報'));root.append(section);
 if(window.CASTLE_VISIT_LIVE?.mount)window.CASTLE_VISIT_LIVE.mount(section,c,facility,{bearOnly:true});
 else{const card=el('div',null,'bear-mini');bearViews.set(card,c);paintBearMini(card,c);section.append(card);window.CASTLE_VISIT_GUIDE?.syncBearReports?.({visible:true});}
}
function detailPhoto(root,c){
 const section=el('section',null,'detail-priority-card detail-photo-card');section.append(el('h3','写真・資料'));const photo=el('div',null,'guide-overview-photo ed-photo-host detail-hero-photo');section.append(photo);root.append(section);
 if(window.CASTLE_WIKI_LIVE?.preview)window.CASTLE_WIKI_LIVE.preview(photo,c,{auto:true});else note(photo,'写真を表示できませんでした。');
}
function overview(root,c,select){
 const d=data(c),a=A[c.id]||{},h=history(c);
 detailIntro(root,c);detailTravel(root,c,false,select);detailBear(root,c);detailPhoto(root,c);
 window.CASTLE_HISTORY_LIBRARY?.mountRelated?.(root,c,'castle');
 const other=el('section',null,'detail-priority-card detail-other');other.append(el('h3','見どころ・基本情報'));root.append(other);
 const model=visitGuideModel(c,false);
 if(model){const view=window.CASTLE_VISIT_GUIDE.compactVisit(model),review=beginner(c);const facts=el('dl',null,'guide-facts');field(facts,'見学しやすさ',review.label);field(facts,'現地の様子',view.terrainLabel);field(facts,'見学時間',view.compactTime);field(facts,'見られるもの',view.remains);other.append(facts);if(review.reason)note(other,review.reason);}
 root=other;
 const actions=el('div',null,'guide-purpose-grid detail-shortcuts');for(const [key,title,sub] of [['mapguide','城郭図・地図','縄張り・位置'],['sights','遺構・見どころ','現地で見るもの'],['museum','資料館','関連施設・展示'],['hist','歴史を読む','人物・歴史年表'],['photos','写真・昔と今','画像・古写真・史料'],['record','訪問記録','御城印・スタンプ']]){const b=button('',()=>select(key));b.append(el('strong',title),el('small',sub));actions.append(b);}root.append(actions);
 root.append(el('h4','城の基本情報','detail-subheading'));const info=el('dl',null,'guide-facts');
 field(info,'所在地',a.address||d.address||c.address||h.heritage?.address||c.area);
 field(info,'城の種類',a.kind||c.kind);field(info,'築城・改修年代',h.catalog?.years);field(info,'主な城主・勢力',h.owners||h.catalog?.founder,c);root.append(info);
 if(a.ownersEvidence){note(root,a.ownersEvidence);sourceList(root,[['城主・関係勢力の出典',a.ownersSource]]);}
 sourceList(root,[['公式交通案内',a.accessSource||d.accessSource],['城の公式案内',d.official],['史跡資料',h.heritage?.url],['既存の城別資料',c.source],['参考位置・資料索引',c.positionSource||(/^Q\d+$/.test(String(c.id))?'https://www.wikidata.org/wiki/'+c.id+'?uselang=ja':null)]]);
}
function traffic(root,c,select){
 root.append(el('h3','見学時間・料金','guide-section-heading'));const dd=data(c),aa=A[c.id]||{},model=visitGuideModel(c,false),opening=el('dl',null,'guide-facts');
 field(opening,'公開時間',model?.service?.hours||period(dd,'hours')||aa.hours);field(opening,'定休日',model?.service?.closed||period(dd,'closed')||aa.closed);field(opening,'料金',model?.service?.fee||period(dd,'fee')||aa.fee);root.append(opening);priorityService(root,model);
 visitGuideCard(root,c,false,'visit');detailSafety(root,c,false,true);
 visitFold(root,'交通・アクセス評価の詳細',root=>{const d=data(c),a=A[c.id]||{},r=access(c);const main=el('div',null,'guide-rating guide-rating-'+r.grade);main.append(el('strong',r.label),el('p',r.detail));root.append(main);beginnerCard(root,c);routeLinks(root,c);if(a.visitStatus){note(root,'見学・交通上の注意（確認日 '+(a.checked||'未確認')+'）：'+a.visitStatus);sourceList(root,[['注意情報の出典',a.visitStatusSource]]);}if(r.kind==='walk')note(root,'総合難易度は未判定です。暫定評価は最短ルート・運行本数・実際の安全性を保証しません。');const facts=el('dl',null,'guide-facts');field(facts,'主な行き方',r.route||'公式の公共交通案内は未収録');if(a.routeScope)field(facts,'確認できた経路の範囲',({recorded_route:'記録済みの公共交通・徒歩経路',trailhead_only:'登山口付近まで。登城区間は別',taxi_only:'タクシー案内のみ',car_only:'自動車案内のみ',entry_only:'進入口のみ',museum_origin:'資料館からの経路のみ',museum_only:'資料館まで。城跡への経路は未照合',booking_only:'予約制・催行条件あり',car_trailhead:'駐車場起点の登山経路のみ'})[a.routeScope]||a.routeScope);if(a.walkDistance)field(facts,'出典に掲載された距離',a.walkDistance.segment+'：'+a.walkDistance.text);if(a.walkQualitative)field(facts,'徒歩案内の原表記',a.walkQualitative);field(facts,'登城・地形',a.terrain||d.terrain||((c.kind==='山城'||c.kind==='平山城')?'城の種別上、坂・階段の可能性があります。実際の経路は要確認。':'個別の歩行条件は未確認'));if(d.stationCandidate){const s=d.stationCandidate;field(facts,'駅との地理的な距離',s.name+'（直線約'+Number(s.km).toFixed(1)+'km）'+(s.notSuggested||s.km>10?'／推奨経路ではない':'／旧座標に基づく参考値'));}else if(!r.source){link(root,'公式の交通案内を探す ↗',officialSearch(c,c.group===3?'official public transport directions':'公共交通 アクセス 公式'));}root.append(facts);railCastlePanel(root,c);const fold=el('details',null,'guide-source-fold');fold.append(el('summary','評価の基準'),el('p','徒歩のみの暫定指標：10分以内＝良好、20分以内＝普通、40分以内＝悪い、40分超＝かなり悪い。総合評価は往復時刻表・運行間隔・乗換・季節制限まで確認できた場合に限る。直線距離だけでは評価しない。'));root.append(fold);if(r.kind==='verified')note(root,'総合評価の根拠となる時刻表の確認月：'+a.ratingMonth+'。ダイヤ改正・運休・臨時便は出発前に再確認してください。');else if(a.ratingMonth)note(root,'過去に照合した時刻表：'+a.ratingMonth+'。現在月の確認がないため評価を保留しています。');if(r.kind!=='verified'){const f=el('details',null,'guide-source-fold');f.append(el('summary','最新の往復時刻表を確認する'),el('p','以下は確認先です。平日・土休日の往路と帰路、運行間隔・季節制限の照合前は総合評価を確定しません。'));for(const u of a.timetableCandidates||[])link(f,'交通事業者の確認先（照合未完了） ↗',u);link(f,'公式時刻表を検索 ↗',officialSearch(c,c.group===3?'official public transport timetable':'公共交通 時刻表 平日 土休日 公式'));root.append(f);}sourceList(root,[['公式交通案内',r.source],['追加交通案内',a.accessSource],['距離の出典',a.walkDistance?.source],['徒歩案内の出典',a.walkQualitativeSource],...(a.extraSources||[]).filter(u=>u!==a.historySource).map((u,i)=>['関連案内 '+(i+1),u]),['地形・見学上の注意',a.terrainSource||a.historySource||d.official],['国土数値情報・駅参考データ（2024年）',d.stationCandidate?stationSource:null],...([...(d.ratingSources||[]),...(a.ratingSources||[])].map((u,i)=>['交通事業者の時刻表 '+(i+1),u]))]);});}
function museum(root,c){
 const list=facilities(c),a=A[c.id]||{},now=day();
 root.append(el('h3','関連資料館・展示施設','guide-section-heading'),el('p',list.length+'件の収録施設。城内展示・地域史館・所蔵先は区別して掲載。','guide-intro'));
 if(a.museumAbsence&&!list.length)note(root,'自治体が展示なしと回答した記録：'+a.museumAbsence.asOf+'／対象：'+a.museumAbsence.scope+'。現況は要再確認。');
 if(a.museumStatus){const box=el('section',null,'guide-highlight');box.append(el('h4','展示・所蔵調査'),el('p',a.museumStatus));sourceList(box,[['公開条件の出典',a.museumStatusSource]]);root.append(box);}
 if(!list.length){if(!a.museumStatus)note(root,'関連施設は未収録です。施設が存在しないという意味ではありません。');link(root,'公式施設を探す ↗',officialSearch(c,c.group===3?'museum visitor centre':'資料館 博物館 公式'));return;}
 for(const m of list){
  const card=el('article',null,'guide-museum'),head=el('div',null,'guide-museum-head');
  const active=(m.temporary||[]).filter(t=>t.start&&t.end&&t.start<=now&&now<=t.end),closure=!!m.closureOngoing||active.some(t=>t.kind==='closure');
  if(closure)head.append(el('span','休館案内あり','guide-closure-label'));
  head.append(el('h4',m.name));if(m.relation)head.append(el('p',m.relation,'guide-note'));card.append(head);beginnerCard(card,{...m,area:m.area||c.area,region:m.region||(c.group===3?'eu':'jp')},true);
  if(m.closureOngoing||active.length){const notice=el('div',null,'guide-alert guide-alert-compact');if(m.closureOngoing)notice.append(el('p','長期休館の案内あり。再開日は公式案内で確認。'));for(const t of active){notice.append(el('p',t.text+'（'+t.start+'〜'+t.end+'）'));if(t.source)link(notice,'公式のお知らせ ↗',t.source);}card.append(notice);}
  const exhibit=m.exhibits||m.description;if(exhibit){const intro=el('p',exhibit,'guide-museum-exhibits');card.append(intro);}
  const facts=el('dl',null,'guide-facts guide-facility-facts');field(facts,'開館時間',period(m,'hours'));field(facts,'休館日',period(m,'closed'));field(facts,'料金',period(m,'fee'));card.append(facts);
  const actions=el('div',null,'guide-actions');link(actions,'公式案内 ↗',m.official);const q=new URL('https://maps.apple.com/search');q.searchParams.set('query',m.name+' '+(m.address||c.area));link(actions,'Appleマップ ↗',q.href);card.append(actions);
  const more=el('details',null,'guide-source-fold guide-facility-more');more.append(el('summary','所在地・確認状況・出典'));const info=el('dl',null,'guide-facts');field(info,'住所',m.address);if(m.checked)field(info,'情報確認日',m.checked);if(m.status)field(info,'公開・展示状況',m.status);more.append(info);
  for(const t of m.temporary||[]){if(t.start&&t.end&&now<t.start){note(more,'予定：'+t.text+'（'+t.start+'〜'+t.end+'）');if(t.source)link(more,'予定の出典 ↗',t.source);}else if(t.kind==='closure'&&t.precision&&t.precision!=='day'&&t.end&&now>t.end){note(more,'以前の休館予定期間は終了。再開状況は公式確認。');if(t.source)link(more,'休館の出典 ↗',t.source);}else if(t.kind!=='closure'&&t.start&&t.end&&now>t.end){note(more,'終了済み：'+t.text+'（'+t.end+'まで）');}}
  const links=el('div',null,'guide-sources');for(const [i,u] of [...new Set([m.official,...(m.sources||[])].filter(Boolean))].entries())link(links,'資料 '+(i+1)+' ↗',u);more.append(links);card.append(more);root.append(card);
 }
 const b=button('関連施設を一覧・地図で見る',()=>window.CASTLE_MUSEUM_LAYER?.open(c));b.className='guide-wide-button';root.append(b);
 note(root,'地図ピンは位置確認済みの施設のみ。その他はAppleマップで施設名・住所を検索できます。');
}
function hist(root,c){storyCard(root,c);if(window.CASTLE_HISTORY_LIBRARY?.openSite)root.append(button('保存済み歴史資料を読む',()=>window.CASTLE_HISTORY_LIBRARY.openSite(c.id)));editorialContext(root,c);const h=history(c),a=h.addition;const f=el('dl',null,'guide-facts');field(f,'主な城主・関係勢力',h.owners||h.catalog?.founder,c);field(f,'築城・改修年代',h.catalog?.years);if(a.timeline?.length)field(f,'年表の最初の収録年代',a.timeline[0][0]);field(f,'史跡・文化財',h.heritage?[h.heritage.name,h.heritage.type,h.heritage.date?'指定 '+h.heritage.date:''].filter(Boolean).join(' ／ '):h.catalog?.status);root.append(f);if(a.ownersEvidence){note(root,a.ownersEvidence);sourceList(root,[['城主・関係勢力の出典',a.ownersSource]]);}if(a.timeline?.length){root.append(el('h3','歴史年表'));const tl=el('ol',null,'guide-timeline');for(const [date,body] of a.timeline){const li=el('li');li.append(el('strong',date),el('p',body));tl.append(li);}root.append(tl);if(a.timelineBasis)note(root,a.timelineBasis);sourceList(root,[['年表の出典',a.timelineSource||a.historySource]]);}if(!a.timeline?.length&&h.heritage?.date){root.append(el('h3','文化財指定の記録'));const f=el('dl',null,'guide-facts');field(f,'指定日',h.heritage.date);if(h.heritage.special)field(f,'特別指定日',h.heritage.special);root.append(f);sourceList(root,[['文化財指定の出典',h.heritage.url]]);}root.append(el('h3','歴史解説'));if(!h.items.length)note(root,'個別の歴史解説は未収録です。事実を推測で補わず、資料を確認してください。');const sorted=[...h.items].sort((x,y)=>Number(y.confirmed)-Number(x.confirmed));for(let i=0;i<sorted.length;i++){const x=sorted[i];const card=i===0?el('article',null,'guide-history'):el('details',null,'guide-history');card.append(el(i===0?'h4':'summary',x.title+(x.confirmed?'':'（参考・一次資料未照合）')),el('p',x.body));sourceList(card,[['この解説の出典',x.source],...(x.source===a.historySource?(a.extraSources||[]).map((u,i)=>['関連史料 '+(i+1),u]):[])]);root.append(card);}if(a.highlights){const card=el('div',null,'guide-highlight');card.append(el('h3','遺構を見る視点'),el('p',a.highlights));root.append(card);}const links=el('div',null,'guide-sources');root.append(el('h3','さらに調べる'));for(const m of window.CASTLE_EXTRAS?.[c.id]?.materials||[])link(links,m.name+' ↗',m.url);if(c.group!==3){link(links,'城名で発掘報告書を探す ↗',officialSearch(c,'site:sitereports.nabunken.go.jp 発掘調査報告書'));link(links,'城名で文化財を探す ↗',officialSearch(c,'site:bunka.nii.ac.jp OR site:kunishitei.bunka.go.jp'));link(links,'全国遺跡報告総覧（発掘報告書検索） ↗','https://sitereports.nabunken.go.jp/ja');link(links,'文化遺産オンライン ↗','https://bunka.nii.ac.jp/');link(links,'国立公文書館デジタルアーカイブ ↗','https://www.digital.archives.go.jp/');}else {link(links,'城名で公式歴史資料を探す ↗',officialSearch(c,'castle official history'));link(links,'Europeana（欧州歴史資料） ↗','https://www.europeana.eu/');}const wiki=new URL('https://ja.wikipedia.org/w/index.php');wiki.searchParams.set('search',c.name);link(links,'Wikipediaで城名を検索（参考） ↗',wiki.href);root.append(links);}

const HISTORY_SITES=[[23,"https://www.odawaracastle.com/history/index.html",[[1501,1589,"後北条氏"]],["総構の痕跡","近世城郭と戦国期の防御施設の違い"]],[24,"https://www.city.kofu.lg.jp/k096/p005551.html",[[1520,1580,"武田氏"]],["館中心部","西曲輪・味噌曲輪","武田氏滅亡後に築かれた高石垣"]],[29,"https://www.matsumoto-castle.jp/about/history",[[1591,1612,"石川氏"],[1614,1616,"小笠原氏"],[1618,1632,"戸田氏"],[1634,1637,"松平氏"],[1639,1641,"堀田氏"],[1643,1724,"水野氏"],[1727,1870,"戸田氏"]],["現存天守","月見櫓・辰巳附櫓"]],[39,"https://www.city.gifu.lg.jp/kankoubunka/kankou/1013051/1005097/1034742/1034737.html",[[1540,1566,"斎藤氏"],[1568,1581,"織田氏"]],["金華山の地形","山麓・山上の遺構と後世の建物の区別"]],[44,"https://www.nagoyajo.city.nagoya.jp/learn/history/chronology/",[[1617,1868,"尾張徳川氏"]],["天守台・石垣","復元本丸御殿","現存隅櫓"]],[51,"https://www.pref.shiga.lg.jp/sa00/29045.html",[[1580,1581,"織田氏"],[1583,1584,"織田氏"]],["大手道","天主跡","石垣と発掘調査の成果"]],[59,"https://www.city.himeji.lg.jp/castle/0000007750.html",[[1586,1599,"木下氏"],[1601,1616,"池田氏"],[1618,1638,"本多氏"],[1640,1648,"松平氏"],[1650,1666,"榊原氏"],[1668,1681,"松平氏"],[1683,1703,"本多氏"],[1705,1740,"榊原氏"],[1742,1748,"松平氏"],[1750,1868,"酒井氏"]],["連立式天守群","西の丸","門と通路の防御構造"]],[77,"https://www.city.takamatsu.kagawa.jp/smph/kurashi/kurashi/shisetsu/park/tamamo/nenpyo.html",[[1589,1639,"生駒氏"],[1643,1867,"高松松平氏"]],["月見櫓・艮櫓","海水を引いた堀","天守台"]],[79,"https://www.city.imabari.ehime.jp/museum/imabarijo/about/",[[1603,1634,"藤堂氏"],[1636,1868,"久松松平氏"]],["海水の堀","石垣","模擬天守と再建鉄御門"]],[9,"https://www.city.akita.lg.jp/kanko/kanrenshisetsu/1002685/1009873/1009870/1002300.html",[[1605,1868,"佐竹氏"]],[]],[74,"https://kankou.iwakuni-city.net/iwakunijyo.html",[[1609,1614,"吉川氏"]],[]],[96,"https://www.kankou-nichinan.jp/tourisms/300/",[[1589,1870,"伊東氏"]],[]]];
const historySiteIndex=new Map(HISTORY_SITES.map(row=>[String(row[0]),row]));
function sightPanel(root,c){
 const a=A[c.id]||{},seed=historySiteIndex.get(String(c.id)),section=el('section',null,'guide-sights');
 section.append(el('h3','現地の見どころ','guide-section-heading'));
 const vals=seed?.[3]?.length?seed[3]:a.highlights?[a.highlights]:[];
 if(vals.length){const ul=el('ul',null,'sight-list');for(const x of vals)ul.append(el('li',x));section.append(ul);const src=seed?.[3]?.length?seed[1]:a.highlightsSource||a.historySource;if(src)sourceList(section,[['見どころ・関連資料の出典',src]]);else note(section,'個別出典未収録。');}
 else note(section,'個別の見どころは未調査です。推測で遺構や公開状況を補っていません。');
 if(a.terrain)note(section,'地形・歩行上の注意：'+a.terrain);if(a.visitStatus)note(section,'公開・交通の注意：'+a.visitStatus);
 note(section,'現存・復元・模擬建造物を区別し、立入り可否は公式案内を確認してください。');
 link(section,'公式の見学案内を探す ↗',officialSearch(c,'公式 見どころ 史跡'));root.append(section);
}
function sights(root,c,select){editorialLead(root,c,select,true);sightPanel(root,c);editorialDiagram(root,c);beginnerCard(root,c);const actions=el('div',null,'guide-actions');actions.append(button('昔と今の画像',()=>select('photos')),button('交通・公開情報',()=>select('traffic')));root.append(actions);editorialRelated(root,c);discoveryPanel(root,c);}
function mapGuide(root,c,facility=false){
 root.append(el('h3','案内図・地図','guide-section-heading'));
 const official=facility?c.official:(data(c).official||c.official||A[c.id]?.accessSource);
 const links=el('div',null,'guide-actions');if(official)link(links,'公式の見学案内 ↗',official);
 link(links,'公式の案内図を探す ↗',officialSearch(c,c.group===3?'official visitor map site plan':'公式 案内図 城内マップ 縄張り図'));
 root.append(links);
 const saved=el('section',null,'guide-map-materials');saved.append(el('h4','保存済みの案内図・縄張り図・古地図'));root.append(saved);window.CASTLE_WIKI_LIVE?.mountMaps?.(saved,c);
 const nearby=el('section',null,'guide-map-materials');nearby.append(el('h4','周辺の詳細地図'));root.append(nearby);
 if(!window.CASTLE_OFFLINE_DETAIL?.preview?.(nearby,c)){note(nearby,'この地点を含む詳細地図は未保存です。地図設定で周辺を保存すると、道路・鉄道・建物などをオフラインで表示できます。');}
 routeLinks(root,c);
}
function directorySights(root,c){detailIntro(root,c);detailTravel(root,c);detailBear(root,c);detailPhoto(root,c);window.CASTLE_HISTORY_LIBRARY?.mountRelated?.(root,c,'castle');const other=el('section',null,'detail-priority-card detail-other');other.append(el('h3','その他の情報'));root.append(other);root=other;eagerMissingReference(root,c,'overview','追加資料・情報の確認');visitFold(root,'行き方・公開範囲・見学の詳細',body=>visitGuideCard(body,c));visitFold(root,'案内図・地図',body=>mapGuide(body,c));visitFold(root,'写真・歴史・見どころ',body=>{editorialLead(body,c,null);storyCard(body,c);sightPanel(body,c);editorialDiagram(body,c);});const box=el('details',null,'guide-source-fold'),target=el('div');box.append(el('summary','昔と今の画像・関連資料（保存済み・オンライン）'),target);box.addEventListener('toggle',()=>{if(box.open){target.replaceChildren();window.CASTLE_WIKI_LIVE?.mount(target,c,'photos')}else{window.CASTLE_WIKI_LIVE?.stop(target);target.replaceChildren()}});root.append(box);}
const renderers={overview,intermediate,advanced,traffic,museum,hist,sights,mapguide:(root,c)=>mapGuide(root,c)};
const guideStates=new WeakMap();
const guideTabs=[['overview','概要'],['traffic','見学'],['hist','歴史'],['record','記録']];
const guideTabNotes={overview:'基本情報・写真',traffic:'交通・見学・地図・資料館',hist:'沿革・人物・史料',record:'訪問記録'};
const guideGroups={overview:[['overview','概要']],traffic:[['traffic','交通・見学'],['mapguide','城郭図・地図'],['sights','遺構・見どころ'],['museum','資料館']],hist:[['hist','歴史・年表'],['advanced','人物・時代背景'],['photos','写真・史料']],record:[['record','記録']]};
const guideLanding=key=>key;
// Reading preference changes only the initial expansion of supplementary explanations.
function guideReadingHelp(root){
 const outer=el('details',null,'guide-source-fold guide-reading-help');
 outer.append(el('summary','用語・史料の読み方'));
 const level=window.CASTLE_EXPERIENCE?.level?.()||'beginner';
 const entries=[
 ['beginner','基本用語','曲輪（くるわ）は城内の区画、堀は敵の侵入を妨げるための溝、土塁は土を盛った防御施設、縄張りは城の区画・防御施設の配置です。'],
 ['intermediate','歴史・見学の補足','築城・改修・廃城の時期と城主の交代を分けて読むと、遺構の役割や時代ごとの城の変化を理解しやすくなります。現存する遺構と復元された施設は区別してください。'],
 ['advanced','史料・研究の補足','発掘調査報告書、同時代史料、自治体・博物館の解説を区別し、記載年代や出典、解釈の違いを照合してください。未確認の事項は確定した史実と区別します。']
 ];
 for(const [id,title,body] of entries){const d=el('details',null,'guide-reading-note');d.open=id===level;d.append(el('summary',title),el('p',body));outer.append(d);}
 root.append(outer);
}
const guideGroup=key=>Object.keys(guideGroups).find(group=>guideGroups[group].some(([k])=>k===key));
function stopGuideWiki(state){for(const host of state.panel?.querySelectorAll?.('.ed-photo-host')||[])window.CASTLE_WIKI_LIVE?.stopPreview?.(host);if(state.wikiRoot)window.CASTLE_WIKI_LIVE?.stop?.(state.wikiRoot);state.wikiRoot=null;}

function knownText(v){return typeof v==='string'&&v.trim().length>0&&!/^(?:未確認|未収録|未調査|不明|要確認|なし|調査中)(?:$|[。・（\s])/.test(v.trim());}
function missingReferenceModes(c,key){
 const d=data(c),a=A[c.id]||{},h=history(c),r=access(c),list=facilities(c),story=storyModel(c);
 const historyMissing=!!(story.metadata||story.unconfirmed||!h.items.some(x=>x.confirmed&&knownText(x.body))||!a.timeline?.length);
 const trafficMissing=!knownText(r.route)||!r.source||!knownText(a.hours||d.hours)||!knownText(a.closed||d.closed)||!knownText(a.fee||d.fee)||!knownText(a.address||d.address||c.address);
 const museumMissing=(!list.length&&!a.museumAbsence)||list.some(m=>!knownText(m.exhibits||m.description)||!knownText(m.hours)||!knownText(m.closed)||!knownText(m.fee));
 const sightsMissing=!knownText(a.highlights)&&(!h.items.some(x=>x.confirmed&&knownText(x.body))||story.metadata);
 if(key==='overview')return [...(historyMissing?['overview','history']:[]),...(trafficMissing?['traffic']:[]),...(museumMissing?['museum']:[])];
 if(key==='hist')return historyMissing?['history']:[];
 if(key==='traffic')return trafficMissing?['traffic']:[];
 if(key==='museum')return museumMissing?['museum']:[];
 if(key==='sights')return sightsMissing?['sights']:[];
 return [];
}
function eagerMissingReference(panel,c,key,label='追加資料・未確認情報'){const fold=el('details',null,'visit-fold'),body=el('div',null,'visit-fold-body');fold.append(el('summary',label),body);panel.append(fold);autoMissingReference(body,c,key);}
function autoMissingReference(panel,c,key){const modes=missingReferenceModes(c,key);if(!modes.length)return;
 const root=el('section',null,'guide-auto-reference');panel.append(root);window.CASTLE_WIKI_LIVE?.mountAutoReference?.(root,c,modes);
 if((modes.includes('traffic')||modes.includes('museum'))&&window.CASTLE_SOURCE_REFRESH?.mountVisible){const sources=el('section',null,'source-visible-auto');panel.append(sources);window.CASTLE_SOURCE_REFRESH.mountVisible(sources,c,key==='overview'?'overview':key);}
}

function optionalWiki(state,c,key){
 const panel=state.panel,mode=key==='hist'?'history':key;
 if(key==='photos'){state.wikiRoot=panel;window.CASTLE_WIKI_LIVE?.mount?.(panel,c,'photos');return;}
 const fold=el('details',null,'guide-source-fold guide-online-fold'),target=el('div');
 fold.append(el('summary',key==='hist'?'Wikipediaの追加解説（オンライン）':key==='traffic'?'Wikipediaの交通参考情報（オンライン）':'Wikipediaの施設参考情報（オンライン）'),target);
 fold.addEventListener('toggle',()=>{if(!fold.isConnected)return;if(fold.open){if(state.wikiRoot===target)return;stopGuideWiki(state);state.wikiRoot=target;window.CASTLE_WIKI_LIVE?.mount?.(target,c,mode);}else if(state.wikiRoot===target){stopGuideWiki(state);target.replaceChildren();}});
 panel.append(fold);
}
function legacySectionKey(n){
 if(['research-panel','prep-panel'].includes(n.id)||n.querySelector?.('#route'))return 'traffic';
 if(['accuracy-panel','premium-accuracy'].includes(n.id))return 'mapguide';
 if(['daily-wiki-text','history-more-panel','materials-panel'].includes(n.id)||n.querySelector?.('#detail-owners,#detail-history'))return 'hist';
 if(n.id==='daily-detail-photo')return 'photos';
 if(n.id==='nearby-panel')return 'sights';
 if(n.id==='facility-panel'||n.querySelector?.('#castle-museums-open,#extra-museums-open'))return 'museum';
 return 'overview';
}
function mount(c,extra=false,keepTab=false){
 const dlg=$(extra?'premium-castle-detail':'detail');if(!dlg)return;
 let state=guideStates.get(dlg);
 if(!state){
  const header=dlg.querySelector('.dialog-title');if(!header)return;
  const datePanel=!extra?$('visit-date-panel'):null,original=Array.from(dlg.children).filter(x=>x!==header),nav=el('nav',null,'guide-nav guide-nav-simple'),subnav=el('nav',null,'guide-subnav'),scroll=el('div',null,'guide-scroll'),panel=el('section',null,'guide-panel'),record=el('section',null,'guide-record-slot'),calendar=el('section',null,'guide-calendar-slot');
  const uid=dlg.id+'-guide';nav.setAttribute('role','tablist');nav.setAttribute('aria-label','城の詳細メニュー');panel.id=uid+'-panel';panel.setAttribute('role','tabpanel');
  const groups=new Map(),labels={overview:'所在地・出典',traffic:'公式案内・交通',mapguide:'城の範囲・位置',hist:'歴史資料',photos:'追加画像',sights:'周辺の城',museum:'関連施設の補足'};
  function getLegacy(key){if(!groups.has(key)){const node=el('details',null,'guide-legacy');node.append(el('summary',labels[key]||'補足資料'));groups.set(key,node);}return groups.get(key);}
  const recordIds=new Set(['daily-mark-panel','record-panel','visit-history-panel','field-panel','photo-panel']);
  for(const n of original){if(!extra&&recordIds.has(n.id))record.append(n);else if(extra&&n.querySelector?.('#premium-castle-visit'))record.append(n);else getLegacy(legacySectionKey(n)).append(n);}
  const form=record.querySelector('#record-panel');if(form)record.prepend(form);
  if(datePanel)calendar.append(datePanel);
  subnav.setAttribute('aria-label','選択中の目的の詳細');subnav.hidden=true;const common=el('section',null,'guide-common-visit detail-alerts');scroll.append(common,panel,calendar,record,...groups.values());dlg.append(nav,subnav,scroll);dlg.classList.add('guide-ready','detail-fullscreen');
  header.querySelector(extra?'#premium-detail-close':'#detail-close')?.setAttribute('aria-label','詳細を閉じる');
  state={dlg,nav,subnav,scroll,common,panel,groups,record,calendar,uid,active:'overview',castleId:null,wikiRoot:null,select:null,positions:new Map()};guideStates.set(dlg,state);
  dlg.addEventListener('close',()=>{stopGuideWiki(state);stopStorySpeech();});
 }
 const {nav,subnav,scroll,common,panel,groups,record,calendar,uid}=state;
 const preserve=!!keepTab&&state.castleId===String(c.id),prior=preserve?state.active:'overview',priorScroll=preserve?scroll.scrollTop:0;
 if(!preserve)state.positions.clear();
 state.castleId=String(c.id);
 if(!preserve)window.CASTLE_VISIT_LIVE?.checkBear?.(c);
 const select=(key,options={})=>{
  if(key==='intermediate')key='traffic';
  const group=guideGroup(key);if(!group)return;
  if(!Object.hasOwn(options,'restore'))state.positions.set(state.active,scroll.scrollTop);
  const restore=Object.hasOwn(options,'restore')?options.restore:state.positions.get(key)||0;
  stopStorySpeech();stopGuideWiki(state);state.active=key;nav.dataset.active=group;
  for(const [id,fold] of groups){fold.open=false;fold.hidden=id!==key;}
  record.hidden=key!=='record';calendar.hidden=key!=='traffic'||extra||!!$('research-panel')?.hidden||!calendar.children.length;
  panel.setAttribute('aria-labelledby',uid+'-tab-'+group);
  for(const b of nav.querySelectorAll('button')){const current=b.dataset.tab===group;b.setAttribute('aria-selected',String(current));b.setAttribute('aria-pressed',String(current));b.tabIndex=current?0:-1;}
  subnav.replaceChildren();subnav.hidden=guideGroups[group].length<2;
  if(!subnav.hidden)for(const [id,label] of guideGroups[group]){const b=button(label,()=>{select(id);subnav.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});});b.setAttribute('aria-pressed',String(id===key));b.setAttribute('aria-controls',panel.id);subnav.append(b);}
  common.replaceChildren();common.hidden=key==='overview'||key==='traffic'||key==='record';if(!common.hidden)detailSafety(common,c,false,true);
  panel.replaceChildren();
  if(key==='record'){panel.append(el('h3',extra?'訪問記録':'城巡りの記録','guide-section-heading'));if(extra&&!record.children.length)note(panel,'画面上部の「訪問済みにする」から記録・解除できます。');}
  else if(key==='photos'){panel.append(el('h3','写真・史料','guide-section-heading'));optionalWiki(state,c,key);}
  else {
   const errors=[];
   const rendered=detailTask(errors,'詳細タブ',()=>renderers[key](panel,c,select));
   if(!rendered){panel.replaceChildren();panel.append(el('h3',c.name,'guide-section-heading'));detailTask(errors,'地図へのリンク',()=>routeLinks(panel,c));}
   if(key==='overview'||key==='hist')detailTask(errors,'読み方の補足',()=>guideReadingHelp(panel));
   if(['overview','hist','traffic','museum','sights'].includes(key)&&missingReferenceModes(c,key).length)detailTask(errors,'不足情報の補完',()=>eagerMissingReference(panel,c,key));
   if(['hist','traffic','museum'].includes(key))detailTask(errors,'追加資料',()=>optionalWiki(state,c,key));
   if(key==='hist')detailTask(errors,'関連動画',()=>window.CASTLE_HISTORY_LIBRARY?.mountRelated?.(panel,c,'castle'));
   if(key==='traffic')detailTask(errors,'安全・保存資料',()=>visitFold(panel,'安全情報・関連資料',target=>{sharedVisit(target,c,false,false);}));
   if(window.CASTLE_SOURCE_REFRESH?.render)visitFold(panel,'出典・情報の確認状況',target=>window.CASTLE_SOURCE_REFRESH.render(target,c,key));
   if(errors.length){const notice=el('section',null,'guide-tab-recovery');notice.setAttribute('role','status');notice.append(el('p','一部の情報を表示できませんでした。'),button('もう一度表示',()=>select(key)));panel.prepend(notice);}
  }
  scroll.scrollTop=restore;
  if(!restore)window.CASTLE_VISUAL?.motion(panel,'panel');
 };
 state.select=select;nav.replaceChildren();
 for(const [key,label] of guideTabs){const b=button('',()=>select(guideLanding(key)));b.append(el('strong',label));b.setAttribute('aria-label',label+'・'+guideTabNotes[key]);b.dataset.tab=key;b.id=uid+'-tab-'+key;b.setAttribute('role','tab');b.setAttribute('aria-controls',panel.id);b.addEventListener('keydown',e=>{const i=guideTabs.findIndex(t=>t[0]===key);let index;if(e.key==='ArrowRight'||e.key==='ArrowDown')index=(i+1)%guideTabs.length;else if(e.key==='ArrowLeft'||e.key==='ArrowUp')index=(i+guideTabs.length-1)%guideTabs.length;else if(e.key==='Home')index=0;else if(e.key==='End')index=guideTabs.length-1;else return;e.preventDefault();select(guideLanding(guideTabs[index][0]));nav.querySelectorAll('button')[index].focus({preventScroll:true});});nav.append(b);}
 select(prior,{restore:priorScroll});
}
function selectTab(key,extra=false){const dlg=$(extra?'premium-castle-detail':'detail');guideStates.get(dlg)?.select?.(key);}

// Merge only checked field additions into legacy display. Keep confirmed access ratings,
// timing rules and existing storage intact; guide uses its own dated field notes.
function mergeResearch(id,old){const a=A[id];if(!a)return old||{};const d={...(old||{})};if(!d.level){for(const k of ['route','walk','accessSource'])if(a[k]!=null)d[k]=a[k];}for(const k of ['address','history','historySource','terrain'])if(a[k]&&(!d[k]||k==='address'||k==='history'&&a.historySource||k==='historySource'&&a.history))d[k]=a[k];if(String(id)==='175'&&d.museums)d.museums=d.museums.map(m=>/勝瑞城館跡.*展示室/.test(m.name)?{...m,address:'徳島県板野郡藍住町勝瑞字東勝地267-1',official:'https://aizumi-shouzui.sakura.ne.jp/iseki/access.html'}:m);return d;}
function audit(c){const a=A[c.id]||{},d=data(c),h=history(c),m=facilities(c),r=access(c),s=walkSegments[c.id],date=day();const https=u=>{try{return new URL(u).protocol==='https:'}catch{return false}};const present=v=>typeof v==='string'&&v.trim()&&!/^(?:未確認|不明|要確認|未調査|未収録|調査中|なし)$/.test(v.trim())&&!/^(?:施設|城|公式|詳細|最新|個別|現在|通常|開館|営業|時期|季節|料金|日程|展示|予約|公開|見学|利用|所在地|住所|入館|来場|休館|現地|要|事前|各種|常設|城内|博物館|資料館|特別|企画|開催|運営|当日|運行|公開日|営業時間|所蔵|定休日|会場|サイト|案内)[^0-9０-９]{0,25}(?:参照|要確認|未確認|未照合|未公表|問い合わせ|お問い合わせ|確認)$/.test(v.trim());const distanceEvidence=Boolean(a.walkDistance?.text&&a.walkDistance?.segment&&https(a.walkDistance?.source));const qualitativeWalk=Boolean(a.walkQualitative&&https(a.walkQualitativeSource));const officialWalk=!(a.walkValidUntil&&date>a.walkValidUntil)&&[a.walk,d.walk,s?.minutes].some(v=>Number.isFinite(v)&&v>=0)&&https(a.walkSource||a.accessSource||d.accessSource);const route=Boolean(r.route&&https(r.source||a.accessSource||d.accessSource));const scope=a.routeScope|| (route?'recorded_route':'unknown');const displayUnconfirmed=m.length>0&&m.every(x=>/(?:過去の特別展|過去の企画展|展示は未確認|展示先は未確認|展示は保証しない|オンライン資料|所蔵先。|独立した資料館ではない|現在の展示は別|常設展示は未確認)/.test([x.relation,x.status,x.exhibits].filter(Boolean).join(' ')));const fields=m.map(x=>({name:x.name,missing:['exhibits','address','hours','closed','fee'].filter(k=>!present(k==='exhibits'?x.exhibits||x.description:period(x,k))),source: x.official||x.sources?.[0]||'',status:x.status||'',relation:x.relation||''}));return {history:h.items.length>0,historySourced:h.items.some(x=>x.confirmed&&https(x.source)),museum:m.length>0,museumDisplayUnconfirmed:displayUnconfirmed,museumAbsence:a.museumAbsence||null,museumStatus:a.museumStatus||'',museumFields:fields,route,scope,walk:officialWalk,walkDistance:distanceEvidence,walkQualitative:qualitativeWalk,visitStatus:a.visitStatus||'',rating:r.kind==='verified',ratingMonth:a.ratingMonth||'',ratingSources:a.ratingSources||[],missing:[...(h.items.some(x=>x.confirmed&&https(x.source))?[]:['history']),...(m.length?(displayUnconfirmed?['museum-current-status']:[]):a.museumAbsence?['museum-current-status']:['museum']),...(fields.some(x=>x.missing.length||!https(x.source))?['museum-details']:[]),...(route?[]:['route']),...(officialWalk?[]:['walking']),...(['trailhead_only','taxi_only','car_only','entry_only','museum_origin','museum_only','booking_only','car_trailhead'].includes(scope)?['route-scope']:[]),...(r.kind==='verified'?[]:['rating'])]};}
function matchesAccess(c,value){const r=access(c);if(value==='walk')return r.kind==='walk';if(value.startsWith('walk-'))return r.kind==='walk'&&r.grade===Number(value.slice(5));if(value==='distance')return r.kind==='distance';if(value==='missing')return r.kind==='pending';return String(r.kind==='verified'?r.grade:0)===value;}

 // Offline full-text index. Build only on first search, keep name results ahead of body matches.
 const searchRecords=new Map();
 function resetSearch(){searchRecords.clear();}
 function searchNorm(x){return String(x??'').normalize('NFKC').toLowerCase().replace(/[\u30a1-\u30f6]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x60));}
 function searchRecord(c){
  const id=String(c.id);if(searchRecords.has(id))return searchRecords.get(id);
  const h=history(c),a=h.addition||{},d=data(c),m=facilities(c);
  const sections=[];
  const add=(label,v)=>{const value=(Array.isArray(v)?v.flat(Infinity):[v]).filter(x=>typeof x==='string'||typeof x==='number').join(' ').trim();if(value)sections.push({label,value,norm:searchNorm(value)});};
  add('名称',[c.name,...(c.aliases||[]),c.area,c.place,c.query,c.kind,a.kind,c.group===3?'':String(c.num??''),h.heritage?.name,h.heritage?.type,h.extra?.name]);
  add('城主・関係勢力',[h.owners,c.owners,window.CASTLE_PEOPLE?.names?.(c)||[],h.catalog?.founder]);
  add('歴史',h.items.map(x=>x.body));add('年表',[a.timeline||[],h.catalog?.years,h.heritage?.date,h.heritage?.special]);
  add('見学・遺構',[a.highlights,a.terrain,d.terrain,c.address,a.address,d.address]);add('交通',[a.route,d.route]);
  for(const x of m)add('資料館 '+x.name,[x.name,x.exhibits||x.description,x.address,x.people||[],x.aliases||[]]);
  const record={name:searchNorm(c.name),sections,all:sections.map(x=>x.norm).join(' ')};searchRecords.set(id,record);return record;
 }
 function fullTextSearch(c,q){
  const query=searchNorm(q).trim(),words=query.split(/\s+/).filter(Boolean);if(!words.length)return null;
  const r=searchRecord(c);if(!words.every(x=>r.all.includes(x)))return null;
  const hit=r.sections.find(x=>words.every(w=>x.norm.includes(w)))||r.sections.find(x=>words.some(w=>x.norm.includes(w)));
  let rank=r.name===query?0:r.name.startsWith(query)?1:r.name.includes(query)?2:hit?.label==='名称'?3:hit?.label==='城主・関係勢力'?4:5;
  const i=hit?hit.norm.indexOf(words.find(w=>hit.norm.includes(w))||''):0;
  const start=Math.max(0,i-22),snippet=hit&&rank>=3?hit.label+'：'+(start?'…':'')+hit.value.slice(start,start+75)+(hit.value.length>start+75?'…':''):'';
  return {rank,snippet};
 }


 // History atlas: the source's date label remains authoritative. The map depicts
 // present-day reference coordinates of places associated with documented events,
 // never reconstructed territorial control or a castle's existence on a chosen day.
 const atlasCategories=['築城・建築','戦乱・軍事','城主・政治','廃城・破却','保存・文化財','その他'];
 const atlasState={mode:'time',region:'jp',area:'',year:1600,span:'25',category:'all',query:'',focus:null,limit:60,left:'',right:''};
 const atlasCoast=new Map();let atlasCache=null;
 const atlasCastles=()=>[...(window.CASTLES||[]),...(window.CASTLE_PREMIUM_DATA||[]).map(c=>({...c,group:4}))];
 const atlasRegion=c=>c.group===3?'eu':'jp';
 const atlasClean=s=>String(s??'').normalize('NFKC').toLowerCase();
 const validYear=n=>Number.isInteger(n)&&n>=1&&n<=9999;
 function dateRange(label){
  const s=String(label||'').normalize('NFKC').trim().replace(/[～〜–—]/g,'~').replace(/\s+/g,'');
  let bc=s.match(/^紀元前(\d{1,2})(?:~(\d{1,2}))?世紀(?:前半|後半|初頭|末|中頃|頃)?$/);
  if(bc){const a=+bc[1],b=+(bc[2]||bc[1]);if(a>=1&&b>=1)return {start:-Math.max(a,b)*100,end:-((Math.min(a,b)-1)*100+1),precision:'紀元前・世紀の広い範囲'};}
  bc=s.match(/^紀元前(\d{1,4})(?:~(\d{1,4}))?年(?:頃)?$/);
  if(bc){const a=+bc[1],b=+(bc[2]||bc[1]);if(a>=1&&b>=1)return {start:-Math.max(a,b),end:-Math.min(a,b),precision:s.includes('頃')?'紀元前・概算':'紀元前'};}
  let m=s.match(/^(\d{1,4})-(\d{2})-(\d{2})$/);
  if(m&&validYear(+m[1]))return {start:+m[1],end:+m[1],precision:'年月日'};
  m=s.match(/^(\d{1,4})年?(?:~)(\d{1,4})年(?:度)?(?:頃)?$/);
  if(m){let a=+m[1],b=+m[2];if(m[2].length<m[1].length){const n=10**m[2].length;b=Math.floor(a/n)*n+b;if(b<a)b+=n;}if(validYear(a)&&validYear(b)&&b>=a)return {start:a,end:b,precision:s.includes('頃')?'概算の範囲':s.includes('年度')?'年度の範囲':'年の範囲'};}
  m=s.match(/^(\d{1,2})世紀(?:前半|後半|初頭|末|中頃|半ば|頃)?~(\d{1,2})世紀(?:前半|後半|初頭|末|中頃|半ば|頃)?$/)||s.match(/^(\d{1,2})~(\d{1,2})世紀(?:頃)?$/);
  if(m&&+m[1]>=1&&+m[2]>=+m[1])return {start:(+m[1]-1)*100+1,end:+m[2]*100,precision:'世紀の広い範囲'};
  m=s.match(/^(\d{1,2})世紀(?:前半|後半|初頭|末|中頃|半ば|頃)?$/);
  if(m&&+m[1]>=1)return {start:(+m[1]-1)*100+1,end:+m[1]*100,precision:'世紀の広い範囲'};
  m=s.match(/^(\d{1,4})年代$/);
  if(m&&validYear(+m[1]))return {start:+m[1],end:+m[1]+9,precision:'年代の範囲'};
  m=s.match(/^(\d{1,4})年(?:\d{1,2}月(?:\d{1,2}日)?)?(?:頃|以降|以後|以前|年度|度)?$/);
  if(m&&validYear(+m[1]))return {start:+m[1],end:+m[1],precision:/以降|以後|以前/.test(s)?'起点・終点（範囲未確定）':s.includes('頃')?'概算の年':s.includes('年度')?'年度':s.includes('月')?'月日を含む原表記':'年'};
  return {start:null,end:null,precision:'西暦未換算'};
 }
 function eventCategory(body,forced){
  if(forced)return forced;
  if(/(?:国史跡|史跡|文化財|世界遺産|国宝|重要文化財).{0,12}(?:指定|登録)|(?:指定|登録).{0,10}(?:史跡|文化財)|発掘|保存|復元|修復|再建|移築|公園|博物館|整備事業|公開/.test(body))return '保存・文化財';
  if(/廃城|破却|取り壊|解体|焼失|撤去/.test(body))return '廃城・破却';
  if(/合戦|戦い|攻撃|攻め|攻略|落城|包囲|降伏|開城|戦争|敗北|戦闘|出兵/.test(body))return '戦乱・軍事';
  if(/築城|築造|造営|建設|工事|建築|完成|改修|修築|建て/.test(body))return '築城・建築';
  if(/入城|入封|領有|支配|移転|城主|改易|本拠|藩主|政庁|補任|統治/.test(body))return '城主・政治';
  return 'その他';
 }
 function collectAtlasEvents(castles=atlasCastles()){
  const out=[],seen=new Set();
  for(const c of castles){
   const h=history(c),a=h.addition||{},heritage=h.heritage;
   function add(date,body,source,forced){
    if(typeof date!=='string'||!date.trim()||typeof body!=='string'||!body.trim())return;
    const key=[String(c.id),date,body].join('|');if(seen.has(key))return;seen.add(key);
    const range=dateRange(date),safe=typeof source==='string'&&/^https:\/\/[^ ]+/i.test(source)?source:'';
    out.push({id:key,c,date,body,source:safe,category:eventCategory(body,forced),...range});
   }
   for(const row of a.timeline||[])if(Array.isArray(row))add(row[0],row[1],a.timelineSource||a.historySource);
   if(heritage?.date&&heritage?.type)add(heritage.date,heritage.name+'：'+heritage.type+'の指定年月日（指定資料）',heritage.url,'保存・文化財');
   if(heritage?.special&&heritage.special!==heritage.date)add(heritage.special,heritage.name+'：特別指定年月日（指定資料）',heritage.url,'保存・文化財');
  }
  return out.sort((a,b)=>(a.start??10000)-(b.start??10000)||(a.end??10000)-(b.end??10000)||a.c.name.localeCompare(b.c.name,'ja')||a.body.localeCompare(b.body,'ja'));
 }
 function atlasEvents(){return atlasCache||(atlasCache=collectAtlasEvents());}
 function atlasFilter(events,filters={}){
  const words=atlasClean(filters.query).trim().split(/\s+/).filter(Boolean),span=filters.span??'all',center=Number(filters.year??1600),width=Number(span),category=filters.category||'all';
  return events.filter(e=>{
   if(filters.region&&atlasRegion(e.c)!==filters.region||filters.area&&e.c.area!==filters.area||category!=='all'&&e.category!==category)return false;
   if(span==='undated'){if(e.start!==null)return false;}
   else if(span!=='all'){if(e.start===null||!Number.isFinite(width)||e.start>center+width||e.end<center-width)return false;}
   const text=atlasClean([e.c.name,e.c.area,...(e.c.aliases||[]),e.date,e.body,e.category,history(e.c).owners].join(' '));return words.every(w=>text.includes(w));
  });
 }
 function compareCastle(c){
  if(!c)return null;const h=history(c),a=h.addition||{},r=access(c),m=facilities(c),ev=atlasEvents().filter(e=>String(e.c.id)===String(c.id));
  const known=h.items.filter(x=>x.confirmed&&x.source),first=known[0]||h.items[0];
  return {c,kind:a.kind||c.kind||'未収録',owners:h.owners||h.catalog?.founder||'未収録',summary:first?.body||'歴史解説は未収録',source:first?.source||'',sourced:known.length>0,highlights:a.highlights||'個別の見学ポイントは未収録',heritage:h.heritage?.type||'指定種別は未収録',heritageSource:h.heritage?.url||'',access:r.label||'未判定',accessSource:r.source||'',museums:m,events:ev,position:c.positionSource||c.source||'',positionNote:c.positionNote||'地図上の参考地点。現地の入口・城域を示すとは限らない。'};
 }
 function atlasSvg(tag,attrs={}){
  const n=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));return n;
 }
 function atlasProject(region){
  const [west,south,east,north]=region==='eu'?[-11,35,51,61]:[122,24,146.4,46],width=560,height=300,pad=12;
  const cos=Math.cos((south+north)/2*Math.PI/180),scale=Math.min((width-2*pad)/((east-west)*cos),(height-2*pad)/(north-south));
  const x0=(width-(east-west)*cos*scale)/2,y0=(height-(north-south)*scale)/2;
  return (lon,lat)=>[x0+(lon-west)*cos*scale,y0+(north-lat)*scale];
 }
 function atlasLand(region,project){
  if(atlasCoast.has(region))return atlasCoast.get(region);
  let path='';
  try{for(const poly of window.COAST?.[region]||[])for(const ring of poly){if(ring.length<3)continue;const stride=Math.max(1,Math.floor(ring.length/350));let part='';for(let i=0;i<ring.length;i+=stride){const p=project(...ring[i]);if(!p.every(Number.isFinite))continue;part+=(part?'L':'M')+p.map(x=>x.toFixed(1)).join(',');}if(part)path+=part+'Z';}}catch{}
  atlasCoast.set(region,path);return path;
 }
 function renderAtlasMap(events){
  const svg=$('history-atlas-map');svg.replaceChildren();const project=atlasProject(atlasState.region),land=atlasLand(atlasState.region,project);
  svg.append(atlasSvg('rect',{width:560,height:300,class:'ha-water'}));
  if(land)svg.append(atlasSvg('path',{d:land,class:'ha-land','fill-rule':'evenodd','pointer-events':'none'}));
  const points=new Map();
  for(const e of events){const c=e.c;if(!Number.isFinite(c.lat)||!Number.isFinite(c.lon))continue;const [x,y]=project(c.lon,c.lat);if(x<0||x>560||y<0||y>300)continue;const k=Math.round(x/11)+':'+Math.round(y/11),p=points.get(k)||{x,y,ids:new Set(),names:new Set(),count:0};p.ids.add(String(c.id));p.names.add(c.name);p.count++;points.set(k,p);}
  for(const p of points.values()){
   const focused=atlasState.focus&&[...p.ids].some(x=>atlasState.focus.has(x)),g=atlasSvg('g',{transform:'translate('+p.x.toFixed(1)+' '+p.y.toFixed(1)+')',role:'button',tabindex:0,'aria-label':[...p.names].join('、')+' '+p.count+'件',class:'ha-pin'+(focused?' focused':'')});
   const multi=p.ids.size>1,r=multi?Math.min(13,6+Math.log2(p.ids.size)*2):5;
   g.append(atlasSvg('circle',{r}));if(multi){const t=atlasSvg('text',{y:3.5,'text-anchor':'middle'});t.textContent=p.ids.size;g.append(t);}const title=atlasSvg('title');title.textContent=[...p.names].join('、')+'（'+p.count+'件）';g.append(title);
   const activate=()=>{atlasState.focus=atlasState.focus&&atlasState.focus.size===p.ids.size&&[...p.ids].every(id=>atlasState.focus.has(id))?null:p.ids;atlasState.limit=60;renderAtlas();$('history-atlas-results').focus({preventScroll:true});};
   g.addEventListener('click',activate);g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();activate();}});svg.append(g);
  }
 }
 function atlasOpenCastle(c){const d=$('history-atlas-dialog');if(openRelatedCastle&&d)openRelatedCastle(String(c.id),d);}
 function atlasSource(parent,label,source){if(source)link(parent,label,source);else parent.append(el('span','出典リンク未収録','ha-muted'));}
 function atlasEventCard(e){
  const card=el('article',null,'ha-event'),meta=el('div',null,'ha-event-meta');
  meta.append(el('span',e.date,'ha-date'),el('span',e.precision,'ha-muted'),el('span',e.category,'ha-tag'));card.append(meta,el('strong',e.c.name+' · '+e.c.area),el('p',e.body));
  const actions=el('div',null,'ha-actions');actions.append(button('城の詳細',()=>atlasOpenCastle(e.c)),button('比較する',()=>{if(!atlasState.left||atlasState.left===String(e.c.id))atlasState.left=String(e.c.id);else atlasState.right=String(e.c.id);setAtlasMode('compare');}));atlasSource(actions,'出典 ↗',e.source);card.append(actions);return card;
 }
 function renderAtlas(){
  if(atlasState.mode!=='time')return;
  const events=atlasFilter(atlasEvents(),atlasState),shown=atlasState.focus?events.filter(e=>atlasState.focus.has(String(e.c.id))):events,range=atlasState.span==='all'?'全収録年代':atlasState.span==='undated'?'西暦未換算の出来事':(atlasState.year<0?'紀元前'+Math.abs(atlasState.year):atlasState.year)+'年'+(Number(atlasState.span)?' ± '+atlasState.span+'年':'');
  $('history-atlas-year-label').textContent=range;$('history-atlas-year').disabled=['all','undated'].includes(atlasState.span);
  $('history-atlas-count').textContent=events.length+'件・'+new Set(events.map(e=>String(e.c.id))).size+'城郭'+(atlasState.focus?'／地図で選択中 '+shown.length+'件':'');
  $('history-atlas-clear-focus').hidden=!atlasState.focus;
  renderAtlasMap(events);
  const list=$('history-atlas-results');list.replaceChildren();
  if(!shown.length)list.append(el('p','条件に一致する収録年表はありません。出来事が存在しなかったことを意味しません。','ha-muted'));
  for(const e of shown.slice(0,atlasState.limit))list.append(atlasEventCard(e));
  if(shown.length>atlasState.limit)list.append(button('さらに表示（残り'+(shown.length-atlasState.limit)+'件）',()=>{const old=atlasState.limit;atlasState.limit+=60;renderAtlas();const first=list.children[old];if(first)first.scrollIntoView({block:'nearest'});}));
 }
 function atlasAreas(){const s=$('history-atlas-area');s.replaceChildren();const opt=el('option','全地域');opt.value='';s.append(opt);for(const area of [...new Set(atlasCastles().filter(c=>atlasRegion(c)===atlasState.region).map(c=>c.area))]){const o=el('option',area);o.value=area;s.append(o);}if(![...s.options].some(o=>o.value===atlasState.area))atlasState.area='';s.value=atlasState.area;}
 function atlasCompareOptions(side){
  const sel=$('history-compare-'+side),q=atlasClean($('history-compare-'+side+'-query').value).trim(),keep=atlasState[side],cs=atlasCastles(),words=q.split(/\s+/).filter(Boolean);
  const items=cs.filter(c=>String(c.id)===keep||words.every(w=>atlasClean([c.name,c.area,...(c.aliases||[]),history(c).owners].join(' ')).includes(w))).sort((a,b)=>a.name.localeCompare(b.name,'ja'));
  sel.replaceChildren();const empty=el('option','城を選択（'+items.length+'件）');empty.value='';sel.append(empty);for(const c of items){const o=el('option',c.name+' · '+c.area);o.value=String(c.id);sel.append(o);}sel.value=keep;
 }
 function renderCompare(){
  const root=$('history-compare-results'),cs=atlasCastles(),a=compareCastle(cs.find(c=>String(c.id)===atlasState.left)),b=compareCastle(cs.find(c=>String(c.id)===atlasState.right));root.replaceChildren();
  if(!a&&!b){root.append(el('p','左右の城を選ぶと、同じ項目を並べて比較できます。','ha-muted'));return;}
  if(a&&b&&String(a.c.id)===String(b.c.id))root.append(el('p','同じ城が選択されています。別の城を選択してください。','ha-muted'));
  const grid=el('div',null,'ha-compare-grid');
  for(const x of [a,b]){const col=el('section',null,'ha-compare-card');if(!x){col.append(el('p','城を選択してください。','ha-muted'));grid.append(col);continue;}
   col.append(el('h3',x.c.name),el('p',x.c.area+' · '+x.kind,'ha-muted'),button('城の詳細を開く',()=>atlasOpenCastle(x.c)));
   const info=el('dl',null,'ha-compare-facts');for(const [k,v] of [['城主・勢力',x.owners],['文化財指定',x.heritage],['交通評価',x.access],['収録関連施設',x.museums.length+'件'],['収録年表',x.events.length+'件']]){info.append(el('dt',k),el('dd',v));}col.append(info);
   col.append(el('h4','歴史解説'),el('p',x.summary),el('p',x.sourced?'個別出典付き':'参考解説（個別出典未収録）','ha-muted'));atlasSource(col,'歴史解説の出典 ↗',x.source);
   col.append(el('h4','見学・遺構'),el('p',x.highlights),el('h4','年表'),el('p',x.events.length?'':'個別年表は未収録。','ha-muted'));
   for(const e of x.events){const p=el('p',null,'ha-compare-event');p.append(el('strong',e.date+' '),document.createTextNode(e.body));if(e.source)link(p,' 出典 ↗',e.source);col.append(p);}
   col.append(el('h4','関連資料館'));if(!x.museums.length)col.append(el('p','未収録。施設が存在しないという意味ではありません。','ha-muted'));for(const m of x.museums){const p=el('p',m.name);if(m.official)link(p,' 公式・参照先 ↗',m.official);col.append(p);}
   const sources=el('div',null,'ha-source-links');if(x.heritageSource)link(sources,'文化財資料 ↗',x.heritageSource);if(x.accessSource)link(sources,'交通案内 ↗',x.accessSource);if(x.position)link(sources,'位置・参照資料 ↗',x.position);col.append(sources,el('p',x.positionNote,'ha-muted'));grid.append(col);
  }root.append(grid);
 }

 const powerState={year:1600,timer:0,prev:new Map(),pins:new Map(),selected:''};
 const powerNames=[...new Set(HISTORY_SITES.flatMap(r=>r[2].map(p=>p[2])))].sort();
 const powerColor=n=>n?'hsl('+((powerNames.indexOf(n)*137.508)%360).toFixed(1)+' 58% 42%)':'#aaa';
 function powerRows(year){const byId=new Map((window.CASTLES||[]).map(c=>[String(c.id),c]));return HISTORY_SITES.map(([id,source,periods])=>({id:String(id),c:byId.get(String(id)),source,period:periods.find(p=>year>=p[0]&&year<=p[1])})).filter(r=>r.c)}
 function powerStop(){clearInterval(powerState.timer);powerState.timer=0;const b=$('power-play');if(b){b.textContent='再生';b.setAttribute('aria-pressed','false')}}
 function powerRender(){
  window.CASTLE_POWER_REGIONS?.update(powerState.year);
  const year=powerState.year,rows=powerRows(year),svg=$('power-map'),p=atlasProject('jp'),list=$('power-list'),legend=$('power-legend');
  $('power-year').value=year;$('power-number').value=year;$('power-year-label').textContent=year+'年';
  if(!svg.firstChild){svg.append(atlasSvg('rect',{width:560,height:300,class:'ha-water'}));const land=atlasLand('jp',p);if(land)svg.append(atlasSvg('path',{d:land,class:'ha-land','fill-rule':'evenodd','pointer-events':'none'}));}
  const next=new Map(),counts=new Map(),changes=[];
  for(const row of rows){
   const {c,id,period}=row,name=period?.[2]||'',old=powerState.prev.get(id);next.set(id,name);if(name)counts.set(name,(counts.get(name)||0)+1);if(old!==undefined&&old!==name)changes.push(c.name+'：'+(old||'未収録')+' → '+(name||'未収録'));
   let node=powerState.pins.get(id);if(!node){const [x,y]=p(c.lon,c.lat);node=atlasSvg('g',{transform:'translate('+x.toFixed(2)+' '+y.toFixed(2)+')',tabindex:0,role:'button',class:'power-site'});node.append(atlasSvg('circle',{r:11,fill:'transparent'}),atlasSvg('circle',{r:5,class:'power-dot'}),atlasSvg('title'));const activate=()=>{powerState.selected=id;powerRender();$('power-selection').scrollIntoView({block:'nearest'})};node.addEventListener('click',activate);node.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();activate()}});svg.append(node);powerState.pins.set(id,node)}
   node.setAttribute('aria-label',c.name+' '+(name||'所属未収録'));node.querySelector('title').textContent=c.name+'：'+(name||'未収録');const dot=node.querySelector('.power-dot');dot.setAttribute('fill',powerColor(name));dot.setAttribute('opacity',name?'1':'.38');node.classList.toggle('power-selected',powerState.selected===id);
   if(old!==undefined&&old!==name&&window.CASTLE_VISUAL?.enabled?.())try{dot.animate([{opacity:.25},{opacity:1},{opacity:name?1:.38}],{duration:360})}catch{}
  }
  powerState.prev=next;legend.replaceChildren();for(const [name,n] of counts){const item=el('span',null,'power-legend-item'),i=el('i');i.style.background=powerColor(name);item.append(i,document.createTextNode(name+' '+n+'城'));legend.append(item)}
  $('power-count').textContent=rows.filter(r=>r.period).length+' / '+rows.length+'城の所属を収録';$('power-changes').textContent=changes.length?changes.join(' ／ '):'前の表示から確認できる所属の変化なし。';
  const detail=$('power-selection');detail.replaceChildren();const row=rows.find(r=>r.id===powerState.selected);if(row){detail.append(el('h3',row.c.name),el('p',row.period?row.period[2]+'（'+row.period[0]+'〜'+row.period[1]+'年の収録期間）':'この年の所属は未収録。'));atlasSource(detail,'出典 ↗',row.source);detail.append(button('城の詳細',()=>atlasOpenCastle(row.c)))}
  list.replaceChildren();for(const r of rows.filter(r=>r.period)){const item=el('div',null,'power-row');item.append(button(r.c.name+' — '+r.period[2],()=>{powerState.selected=r.id;powerRender();detail.scrollIntoView({block:'nearest'})}));atlasSource(item,'出典 ↗',r.source);list.append(item)}
 }
 function powerSet(n){if(!Number.isFinite(n))return;powerState.year=Math.min(1871,Math.max(1467,Math.round(n)));powerRender()}
 function powerInit(){const root=$('history-atlas-power-panel');if(root.dataset.ready)return;root.dataset.ready='1';
  $('power-year').oninput=e=>{powerStop();powerSet(Number(e.target.value))};$('power-number').onchange=e=>{powerStop();powerSet(Number(e.target.value))};
  $('power-prev').onclick=()=>{powerStop();powerSet(powerState.year-1)};$('power-next').onclick=()=>{powerStop();powerSet(powerState.year+1)};
  $('power-play').onclick=()=>{if(powerState.timer){powerStop();return}if(powerState.year>=1871)powerSet(1467);$('power-play').textContent='一時停止';$('power-play').setAttribute('aria-pressed','true');powerState.timer=setInterval(()=>{if(!$('history-atlas-dialog').open||atlasState.mode!=='power'||document.hidden||powerState.year>=1871){powerStop();return}powerSet(powerState.year+1)},Number($('power-speed').value))};
  $('power-speed').onchange=()=>{const play=!!powerState.timer;powerStop();if(play)$('power-play').click()};for(const b of root.querySelectorAll('[data-power-year]'))b.onclick=()=>{powerStop();powerSet(Number(b.dataset.powerYear))};
  $('history-atlas-dialog').addEventListener('close',powerStop);document.addEventListener('visibilitychange',()=>{if(document.hidden)powerStop()});
 }
 function setAtlasMode(mode){
  powerStop();atlasState.mode=mode==='compare'?'compare':mode==='power'?'power':'time';for(const k of ['time','compare','power']){$('history-atlas-'+k+'-panel').hidden=atlasState.mode!==k;$('history-atlas-'+k+'-tab').setAttribute('aria-pressed',String(atlasState.mode===k))}
  if(atlasState.mode==='time')renderAtlas();else if(atlasState.mode==='compare'){atlasCompareOptions('left');atlasCompareOptions('right');renderCompare()}else{powerInit();powerRender()}window.CASTLE_VISUAL?.motion($('history-atlas-'+atlasState.mode+'-panel'),'panel');
 }
 function openAtlas(c=null,mode='time'){
  const dlg=$('history-atlas-dialog');if(!dlg)return;
  if(c&&mode==='time'){atlasState.region=atlasRegion(c);atlasState.area='';atlasState.span='all';atlasState.category='all';atlasState.query=c.name;atlasState.focus=null;atlasState.limit=60;}
  if(c&&mode==='power')powerState.selected=String(c.id);
  if(c&&mode==='compare'){atlasState.left=String(c.id);if(atlasState.right===atlasState.left)atlasState.right='';}
  $('history-atlas-region').value=atlasState.region;atlasAreas();$('history-atlas-year').value=atlasState.year;$('history-atlas-span').value=atlasState.span;$('history-atlas-category').value=atlasState.category;$('history-atlas-query').value=atlasState.query;
  if(!dlg.open)dlg.showModal();setAtlasMode(mode);$('history-atlas-scroll').scrollTop=0;
 }
 function initAtlas(){
  const dlg=$('history-atlas-dialog');if(!dlg||dlg.dataset.ready)return;dlg.dataset.ready='true';
  const launch=$('history-atlas-open');if(launch)launch.onclick=()=>openAtlas();
  $('history-atlas-close').onclick=()=>dlg.close();$('history-atlas-time-tab').onclick=()=>setAtlasMode('time');$('history-atlas-compare-tab').onclick=()=>setAtlasMode('compare');$('history-atlas-power-tab').onclick=()=>setAtlasMode('power');
  const reset=()=>{atlasState.focus=null;atlasState.limit=60;renderAtlas();};
  for(const [id,key] of [['history-atlas-region','region'],['history-atlas-area','area'],['history-atlas-span','span'],['history-atlas-category','category'],['history-atlas-query','query'],['history-atlas-year','year']]){
   $(id).addEventListener(key==='year'||key==='query'?'input':'change',e=>{atlasState[key]=key==='year'?(Number(e.target.value)||1):e.target.value;if(key==='year'&&Number(e.target.value)===0)e.target.value=1;if(key==='region'){atlasState.area='';atlasAreas();}reset();});
  }
  $('history-atlas-clear-focus').onclick=reset;
  $('history-atlas-reset').onclick=()=>{Object.assign(atlasState,{area:'',year:1600,span:'25',category:'all',query:'',focus:null,limit:60});openAtlas();};
  for(const side of ['left','right']){$('history-compare-'+side+'-query').oninput=()=>atlasCompareOptions(side);$('history-compare-'+side).onchange=e=>{atlasState[side]=e.target.value;renderCompare();};}
  $('history-compare-swap').onclick=()=>{[atlasState.left,atlasState.right]=[atlasState.right,atlasState.left];for(const side of ['left','right']){$('history-compare-'+side+'-query').value='';atlasCompareOptions(side);}renderCompare();};
 }


 // Castle-specific transport context, adapted from Offline Tools map-national396 / map-quality394.
 // The same immutable station record is used for geographic searches, map and details.
 // Straight-line distance is never a walking route, a timetable or an access rating.
 const railCell=.25,railSource=window.CASTLE_RAIL_DATA;
 let railCache=null,railHooks={},railOn=null,railChosen=null;try{const r=localStorage.getItem("castle.rail.mode");if(r==="on")railOn=true;else if(r==="off")railOn=false;}catch{}
 const railName=s=>s.name.endsWith('駅')?s.name:s.name+'駅';
 const railKey=s=>String(s??'').normalize('NFKC').toLowerCase().replace(/[\u30a1-\u30f6]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x60)).replace(/[\s・･‐‑−–—-]/g,'');
 const railPoint=p=>p&&Number.isFinite(p.lat)&&Number.isFinite(p.lon)&&p.lat>=20&&p.lat<=46&&p.lon>=122&&p.lon<=154;
 function railIndex(){
  if(railCache)return railCache;
  const grid=new Map(),rows=[],names=new Map();const records=railSource?.rows||[],routes=railSource?.routes||[];
  for(let i=0;i<records.length;i++){const [name,lon,lat,r]=records[i],rt=routes[r];if(!rt||typeof name!=='string'||!railPoint({lat,lon}))continue;
   const p={id:i,name,lon,lat,operator:rt[0],line:rt[1],type:rt[2],key:railKey(name)};
   const k=Math.floor(lon/railCell)+','+Math.floor(lat/railCell);
   if(!grid.has(k))grid.set(k,[]);grid.get(k).push(p);rows.push(p);
   if(!names.has(p.key))names.set(p.key,[]);names.get(p.key).push(p);
  }return railCache={grid,rows,names};
 }

 // Cartographic priority based on N02 connecting routes, not passenger counts.
 const RAIL_LABEL_SCALE={major:1800,regional:5500,local:14000,minor:30000};
 const railPriorityCache=new Map();
 const railMajorKeys=new Set(['東京','新宿','渋谷','池袋','上野','品川','横浜','川崎','大宮','千葉','札幌','仙台','盛岡','秋田','山形','福島','水戸','宇都宮','前橋','新潟','金沢','富山','長野','松本','甲府','静岡','浜松','名古屋','岐阜','津','京都','大阪','新大阪','天王寺','神戸','三ノ宮','姫路','奈良','和歌山','岡山','広島','福山','山口','下関','鳥取','松江','米子','高松','松山','徳島','高知','博多','小倉','長崎','佐賀','熊本','大分','宮崎','鹿児島中央','那覇空港'].map(railKey));
 function railTier(p){
  if(railPriorityCache.has(p.id))return railPriorityCache.get(p.id);
  const nearby=(railIndex().names.get(p.key)||[]).filter(s=>distanceKm(p,s)<=.7),unique=new Map();
  for(const s of nearby)unique.set(s.operator+'｜'+s.line,s);
  const main=[...unique.values()].filter(s=>s.type===11||s.type===12),shinkansen=main.some(s=>/新幹線/.test(s.line)),operators=new Set(main.map(s=>s.operator)).size;
  const major=main.length>=4||shinkansen&&main.length>=3||main.length>=2&&operators>=2&&railMajorKeys.has(p.key);
  const regional=shinkansen||main.length>=2||railMajorKeys.has(p.key)&&main.length>=1;
  const tier=major?'major':regional?'regional':main.length?'local':'minor',rank=major?0:regional?1:tier==='local'?2:3;
  const info={tier,rank,routes:main.length,operators,shinkansen,minScale:RAIL_LABEL_SCALE[tier]};
  railPriorityCache.set(p.id,info);return info
 }
 function railMapEnabled(){return railOn===null?!window.CASTLE_ONLINE?.isActive():railOn}
 function matchingRailStation(name,lon,lat){
  const key=railKey(String(name||'').replace(/駅$/,''));if(!key||!railPoint({lon,lat}))return null;
  return (railIndex().names.get(key)||[]).map(p=>({p,km:distanceKm(p,{lon,lat})})).filter(x=>x.km<=.7).sort((a,b)=>a.km-b.km)[0]?.p||null
 }

 function railWithin(west,south,east,north){
  if(![west,south,east,north].every(Number.isFinite)||east<west||north<south)return [];
  west=Math.max(122,west);east=Math.min(154,east);south=Math.max(20,south);north=Math.min(46,north);
  if(east<west||north<south)return [];
  const {grid,rows}=railIndex(),x0=Math.floor(west/railCell),x1=Math.floor(east/railCell),y0=Math.floor(south/railCell),y1=Math.floor(north/railCell);
  const out=[];const inside=p=>p.lon>=west&&p.lon<=east&&p.lat>=south&&p.lat<=north;
  if((x1-x0+1)*(y1-y0+1)>1500)return rows.filter(inside);
  for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++)for(const p of grid.get(x+','+y)||[])if(inside(p))out.push(p);
  return out;
 }
 // Merge only close, identically named records; keep separate names and distant same-name stations.
 function railGroup(items,limit=8){
  const groups=[];
  for(const entry of items){const p=entry.item,hit=groups.find(g=>g.item.key===p.key&&distanceKm(g.item,p)<=.3);
   if(hit){const k=p.operator+'｜'+p.line;if(!hit.routes.includes(k))hit.routes.push(k);continue;}
   if(groups.length>=limit)continue;groups.push({...entry,routes:[p.operator+'｜'+p.line]});
  }return groups;
 }
 function railNearest(c,limit=5,radius=50){
  if(c.group===3||c.region==='eu'||!railPoint(c)||!Number.isFinite(radius)||radius<=0)return [];
  radius=Math.min(100,radius);const dy=radius/110,dx=dy/Math.max(.5,Math.cos(c.lat*Math.PI/180));
  const rows=railWithin(c.lon-dx,c.lat-dy,c.lon+dx,c.lat+dy).map(item=>({item,km:distanceKm(c,item)})).filter(x=>x.km<=radius).sort((a,b)=>a.km-b.km||a.item.id-b.item.id);
  return railGroup(rows,Math.max(1,Math.min(20,limit)));
 }
 function railSearch(q,limit=30){
  const query=String(q||'').normalize('NFKC').trim();if(!query)return [];
  const words=query.split(/\s+/).filter(Boolean).map(railKey).filter(Boolean);if(!words.length)return [];
  const items=[];for(const p of railIndex().rows){const n=p.key,full=railKey(railName(p)),body=railKey(p.operator+' '+p.line),rank=words.reduce((sum,w)=>{if(sum===Infinity)return sum;return sum+(w===n||w===full?0:n.startsWith(w)||full.startsWith(w)?1:n.includes(w)||full.includes(w)?2:body.includes(w)?4:Infinity);},0);if(Number.isFinite(rank))items.push({item:p,rank});}
  items.sort((a,b)=>a.rank-b.rank||a.item.name.localeCompare(b.item.name,'ja')||a.item.lat-b.item.lat||a.item.lon-b.item.lon);return railGroup(items,Math.max(1,Math.min(100,limit)));
 }
 function railRelated(station,radius=30){if(!railPoint(station))return [];return [...(window.CASTLES||[]).filter(c=>c.group!==3),...(window.CASTLE_PREMIUM_DATA||[])].filter(railPoint).map(item=>({item,km:distanceKm(station,item)})).filter(x=>x.km<=radius).sort((a,b)=>a.km-b.km||a.item.name.localeCompare(b.item.name,'ja'));}
 function railAttribution(parent){
  const p=el('p','出典：国土交通省 国土数値情報「鉄道データ」（2024年度・2024年12月31日時点）を加工。路線別の位置記録で、現在の営業・駅入口・停車種別・ダイヤを保証しません。','rail-note');
  parent.append(p);const links=el('div',null,'rail-links');link(links,'国土数値情報',railSource?.source);link(links,'加工元',railSource?.processed);link(links,'CC BY 4.0',railSource?.license);parent.append(links);
 }
 function railCastlePanel(root,c){
  if(c.group===3||!railPoint(c)||!railSource?.rows?.length)return;
  const section=el('details',null,'guide-source-fold rail-castle-panel');section.append(el('summary','全国鉄道データから周辺駅を調べる'));let loaded=false;
  section.addEventListener('toggle',()=>{if(!section.open||loaded)return;loaded=true;
   const candidates=railNearest(c,5,50);section.append(el('p','城の収録座標から直線距離が近い駅候補。実際に利用しやすい駅・登城口・徒歩時間とは異なります。公式交通案内を優先してください。','rail-note'));
   if(!candidates.length)section.append(el('p','収録した駅データでは半径50km以内に候補なし。'));
   for(const s of candidates){const row=el('div',null,'rail-candidate');row.append(el('strong',railName(s.item)+'　直線約 '+s.km.toFixed(2)+'km'),el('small',s.routes.join(' ／ ')),button('この駅から周辺の城を探す',()=>openRail(s)));section.append(row);}
   railAttribution(section);
  });root.append(section);
 }
 function renderRailStation(s){
  railChosen=s;const root=$('rail-station-result');root.replaceChildren();if(!s)return;window.CASTLE_VISUAL?.motion(root,'panel');
  root.append(el('h3',railName(s.item)),el('p',s.routes.join(' ／ '),'rail-note'));
  const focus=button('地図で駅と城を見る',()=>{if(railHooks.focus?.(s.item)!==false){$('rail-dialog').close();}});root.append(focus);
  const rows=railRelated(s.item);root.append(el('h4','直線30km以内の収録城郭　'+rows.length+'件'));
  if(!rows.length)root.append(el('p','範囲内に収録城郭はありません。','rail-note'));
  for(const x of rows){const b=button('',()=>{if(openRelatedCastle)openRelatedCastle(String(x.item.id),$('rail-dialog'));});b.className='rail-castle-result';b.append(el('strong',x.item.name),el('span',x.item.area+' ／ 直線約 '+x.km.toFixed(2)+'km ／ '+beginner(x.item).label));root.append(b);}
 }
 function renderRailSearch(){
  const root=$('rail-station-list');root.replaceChildren();const q=$('rail-station-query').value.trim();if(!q){root.append(el('p','駅名・路線名・鉄道事業者から検索。例：太田、両毛線、信州中野','rail-note'));return;}
  const list=railSearch(q,35);if(!list.length)root.append(el('p','該当する収録駅はありません。','rail-note'));
  for(const s of list){const b=button('',()=>{renderRailStation(s);$('rail-station-result').scrollIntoView({block:'start'});});b.className='rail-castle-result';b.append(el('strong',railName(s.item)),el('span',s.routes.join(' ／ ')));root.append(b);}
  if(list.length===35)root.append(el('p','候補が多いため、駅名を絞ってください。','rail-note'));
 }
 function openRail(s=null){
  const dlg=$('rail-dialog');if(!dlg)return;const input=$('rail-station-query');input.value=s?railName(s.item):'';renderRailSearch();renderRailStation(s);
  if(!dlg.open)dlg.showModal();$('rail-scroll').scrollTop=0;if(s)$('rail-station-result').scrollIntoView({block:'start'});
 }
 function railSet(on){railOn=on===null?null:!!on;try{localStorage.setItem('castle.rail.mode',railOn===null?'auto':railOn?'on':'off');}catch{}railHooks.redraw?.();}
 function initRail(h={}){
  railHooks=h;const d=$('rail-dialog');if(!d||d.dataset.ready)return;d.dataset.ready='1';$('rail-explorer-open').onclick=()=>openRail();$('rail-layer-toggle').onclick=()=>railSet(railOn===null?true:railOn?false:null);$('rail-station-query').oninput=()=>{renderRailStation(null);renderRailSearch();};$('rail-close').onclick=()=>d.close();railAttribution($('rail-attribution'));
 }

 let railDrawKey='';
 function drawRail({region,center,scale,width,height,padding={x:0,y:0},xy,make,inv}){
  const layer=$('rail-stations-layer'),credit=$('rail-map-credit');if(!layer)return;
  const show=railMapEnabled(),visible=show&&region==='jp'&&Number.isFinite(scale)&&scale>=RAIL_LABEL_SCALE.major,toggle=$('rail-layer-toggle');
  if(toggle){const label=railOn===null?'駅表示：自動':railOn?'駅表示：オン':'駅表示：オフ';if(toggle.textContent!==label)toggle.textContent=label;toggle.setAttribute('aria-pressed',String(visible))}
  if(credit)credit.hidden=!visible;
  const renderKey=[region,center[0],center[1],scale,width,height,padding.x,padding.y,visible].join('|');if(railDrawKey===renderKey)return;railDrawKey=renderKey;layer.replaceChildren();
  if(!visible||!railSource?.rows)return;
  const w=(width/2+padding.x)/scale,h=(height/2+padding.y)/scale,a=inv(center[0]-w,center[1]-h),b=inv(center[0]+w,center[1]+h);
  const candidates=railWithin(a[0],a[1],b[0],b[1]).map(s=>({s,info:railTier(s)})).filter(x=>scale>=x.info.minScale);
  const onScreen=s=>{const [x,y]=xy(s.lon,s.lat);return x>=0&&x<=width&&y>=0&&y<=height;};
  candidates.sort((a,b)=>Number(onScreen(b.s))-Number(onScreen(a.s))||a.info.rank-b.info.rank||Number(b.info.shinkansen)-Number(a.info.shinkansen)||b.info.routes-a.info.routes||b.info.operators-a.info.operators||a.s.id-b.s.id);
  const dots=new Set(),occupied=[],frag=document.createDocumentFragment(),seen=new Map();let count=0,coreCount=0;const coreLimit=Math.min(100,Math.max(12,Math.floor(width*height/3300))),limit=Math.min(140,Math.ceil(coreLimit*1.4));
  const spacing=scale>=RAIL_LABEL_SCALE.minor?18:scale>=RAIL_LABEL_SCALE.local?32:scale>=RAIL_LABEL_SCALE.regional?52:82;
  for(const {s,info} of candidates){
   const near=seen.get(s.key)||[];if(near.some(p=>distanceKm(s,p)<=.7))continue;
   const [x,y]=xy(s.lon,s.lat);if(x< -padding.x||y< -padding.y||x>width+padding.x||y>height+padding.y)continue;
   const inside=onScreen(s);if(inside&&coreCount>=coreLimit)continue;
   const key=Math.floor(x/spacing)+','+Math.floor(y/spacing);if(dots.has(key))continue;
   const name=railName(s),size=info.rank===0?12:11,labelWidth=Array.from(name).length*size+12,r=info.rank===0?3.5:info.rank===1?2.75:2.25;
   const box=[x-r-2,y-20,x+labelWidth+10,y+r+4];
   if(occupied.some(b=>box[0]<b[2]+5&&box[2]>b[0]-5&&box[1]<b[3]+4&&box[3]>b[1]-4))continue;
   dots.add(key);occupied.push(box);near.push(s);seen.set(s.key,near);
   frag.append(make('rect',{x:(x-r).toFixed(2),y:(y-r).toFixed(2),width:r*2,height:r*2,rx:1,class:'rail-map-station','data-tier':info.tier}));
   const t=make('text',{x:(x+r+4).toFixed(2),y:(y-5).toFixed(2),class:'rail-map-label','data-tier':info.tier});t.textContent=name;frag.append(t);
   if(inside)coreCount++;if(++count>=limit)break;
  }layer.append(frag)
 }
 const railApi={index:railIndex,within:railWithin,nearest:railNearest,search:railSearch,related:railRelated,init:initRail,draw:drawRail,setLayer:railSet,open:openRail,castlePanel:railCastlePanel,stationTier:railTier,mapEnabled:railMapEnabled,matchingStation:matchingRailStation,labelScales:RAIL_LABEL_SCALE};
 window.CASTLE_RAIL=railApi;

window.CASTLE_GUIDE={detailIntro,detailTravel,detailBear,detailPhoto,detailSafety,editorialModel,editorialStats:()=>({castles:editorialById.size,notes:editorialEdition.notes.length,chapters:editorialEdition.chapters.length,regions:editorialEdition.regions.length,routes:editorialEdition.routes.length}),visitGuideModel,visitGuideCard,sharedVisit,visitFold,mapGuide,detailTask,detailFeedback,storyCard,storyModel,stopStorySpeech,sightPanel,directorySights,powerRows,access,beginner,facilityBeginner,beginnerCard,beginnerAudit,beginnerMatches,facilities,history,mount,selectTab,mergeResearch,matchesAccess,audit,facilityKey,discover,setOpenCastle,distanceKm,fullTextSearch,resetSearch,dateRange,collectAtlasEvents,atlasFilter,compareCastle,initAtlas,openAtlas};
})();
