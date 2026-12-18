'use strict';
// Pure visitor-guide model. Derived guidance is never represented as a verified fact.
const VISIT_VERIFIED={
 "2": {
  "name": "五稜郭",
  "area": "北海道",
  "routes": [
   {
    "name": "市電＋徒歩",
    "source": "https://www.goryokaku-tower.co.jp/access/",
    "steps": [
     {
      "mode": "tram",
      "from": "函館駅前",
      "to": "五稜郭公園前",
      "minutes": 16,
      "detail": ""
     },
     {
      "mode": "walk",
      "from": "五稜郭公園前",
      "to": "五稜郭跡",
      "minutes": 18,
      "detail": ""
     }
    ],
    "scope": "五稜郭跡まで",
    "sources": [
     "https://www.city.hakodate.hokkaido.jp/docs/2014012100700/"
    ],
    "note": "市電と徒歩の合計。待ち時間・乗換移動は含まない。"
   },
   {
    "name": "路線バス＋徒歩",
    "source": "https://www.goryokaku-tower.co.jp/access/",
    "steps": [
     {
      "mode": "bus",
      "from": "函館駅前",
      "to": "五稜郭公園入口",
      "minutes": 17,
      "detail": ""
     },
     {
      "mode": "walk",
      "from": "五稜郭公園入口",
      "to": "五稜郭跡",
      "minutes": 10,
      "detail": ""
     }
    ],
    "scope": "五稜郭跡まで",
    "sources": [
     "https://www.city.hakodate.hokkaido.jp/docs/2014012100700/"
    ]
   },
   {
    "name": "タクシー",
    "source": "https://www.city.hakodate.hokkaido.jp/docs/2014012100700/",
    "steps": [
     {
      "mode": "taxi",
      "from": "JR函館駅",
      "to": "五稜郭",
      "minutes": 15,
      "detail": ""
     }
    ],
    "scope": "五稜郭まで"
   }
  ],
  "fields": {
   "remains": {
    "value": "堀・石垣などが残る。土蔵（兵糧庫）は築造当時の現存建物。箱館奉行所は2010年の復元。",
    "source": "https://www.city.hakodate.hokkaido.jp/docs/2014012100380/",
    "note": "",
    "status": "sourced",
    "checked": "2026-12-09"
   },
   "stamp": {
    "value": "箱館奉行所向かい・お休処いたくら柳野の入口前（屋外）",
    "source": "https://www.goryokaku-tower.co.jp/info/20260401-11978/",
    "note": "公園開門時間内。タワーでの設置は終了。",
    "status": "sourced",
    "checked": "2026-12-09"
   },
   "school": {
    "value": "幕末・開港・明治維新・戊辰戦争（箱館戦争）",
    "source": "https://www.city.hakodate.hokkaido.jp/docs/2014012100380/",
    "note": "幕府の役所から旧幕府軍の拠点へ。明治維新期の政権交代と結び付く。",
    "status": "reference",
    "checked": "2026-12-09"
   }
  }
 },
 "17": {
  "name": "金山城",
  "area": "群馬県",
  "routes": [
   {
    "name": "徒歩・登山",
    "source": "https://www.city.ota.gunma.jp/page/4140.html",
    "steps": [
     {
      "mode": "walk",
      "from": "太田駅北口",
      "to": "金山城跡ガイダンス施設",
      "minutes": 50,
      "detail": "2.8km。大光院以北は上り坂。"
     },
     {
      "mode": "hike",
      "from": "ガイダンス施設",
      "to": "実城（本丸）",
      "minutes": 30,
      "detail": "西山ハイキングコース"
     }
    ],
    "scope": "本丸まで"
   },
   {
    "name": "タクシー＋徒歩",
    "source": "https://www.city.ota.gunma.jp/page/4140.html",
    "steps": [
     {
      "mode": "taxi",
      "from": "太田駅北口",
      "to": "山上駐車場",
      "minutes": 12,
      "detail": ""
     },
     {
      "mode": "walk",
      "from": "山上駐車場",
      "to": "実城（本丸）",
      "minutes": 15,
      "detail": "舗装された管理用道路"
     }
    ],
    "scope": "本丸まで"
   }
  ],
  "fields": {
   "duration": {
    "value": "60〜90分（山上主要部）／詳しく見るなら120〜180分",
    "source": "https://www.city.ota.gunma.jp/page/4140.html",
    "note": "西城起点の探訪時間。駅からの移動時間とは別。",
    "status": "sourced",
    "checked": "2026-12-09"
   },
   "place": {
    "value": "山城・ハイキング。山麓からは登山道、山上駐車場からは舗装路。",
    "source": "https://www.city.ota.gunma.jp/page/4140.html",
    "note": "",
    "status": "sourced",
    "checked": "2026-12-09"
   },
   "equipment": {
    "value": "滑りにくい靴・長ズボン・飲料",
    "source": "https://www.city.ota.gunma.jp/page/4140.html",
    "note": "山道を歩く場合の準備の目安。",
    "status": "guidance",
    "checked": "2026-12-09"
   },
   "stamp": {
    "value": "南曲輪休憩所",
    "source": "https://www.city.ota.gunma.jp/page/4140.html",
    "note": "山麓のガイダンス施設ではない。",
    "status": "sourced",
    "checked": "2026-12-09"
   }
  }
 },
 "19": {
  "name": "川越城",
  "area": "埼玉県",
  "routes": [
   {
    "name": "東武バス＋徒歩",
    "source": "https://www.city.kawagoe.saitama.jp/museum/honmaru/1011573.html",
    "steps": [
     {
      "mode": "bus",
      "from": "川越駅または本川越駅",
      "to": "札の辻",
      "minutes": null,
      "detail": "蔵のまち経由"
     },
     {
      "mode": "walk",
      "from": "札の辻",
      "to": "本丸御殿",
      "minutes": 10,
      "detail": ""
     }
    ],
    "scope": "本丸御殿まで"
   },
   {
    "name": "巡回バス＋徒歩",
    "source": "https://www.city.kawagoe.saitama.jp/museum/honmaru/1011573.html",
    "steps": [
     {
      "mode": "bus",
      "from": "川越駅・本川越駅方面",
      "to": "博物館・美術館前",
      "minutes": null,
      "detail": "小江戸巡回バス"
     },
     {
      "mode": "walk",
      "from": "博物館・美術館前",
      "to": "本丸御殿",
      "minutes": 1,
      "detail": ""
     }
    ],
    "scope": "本丸御殿まで"
   },
   {
    "name": "名所めぐりバス＋徒歩",
    "source": "https://www.city.kawagoe.saitama.jp/museum/honmaru/1011573.html",
    "steps": [
     {
      "mode": "bus",
      "from": "川越駅方面",
      "to": "博物館前",
      "minutes": null,
      "detail": "小江戸名所めぐりバス等"
     },
     {
      "mode": "walk",
      "from": "博物館前",
      "to": "本丸御殿",
      "minutes": 1,
      "detail": ""
     }
    ],
    "scope": "本丸御殿まで"
   }
  ],
  "fields": {
   "remains": {
    "value": "1848年再建の本丸御殿の玄関・大広間が現存。家老詰所は移築復元。",
    "source": "https://koedo.or.jp/spot_007/",
    "note": "",
    "status": "sourced",
    "checked": "2026-12-09"
   },
   "duration": {
    "value": "約55分（本丸御殿）",
    "source": "https://koedo.or.jp/route/%E5%9F%8E%E4%B8%8B%E7%94%BA%E3%83%BB%E5%B7%9D%E8%B6%8A-%E6%AD%B4%E5%8F%B2%E3%82%81%E3%81%90%E3%82%8A%E3%82%B3%E3%83%BC%E3%82%B9/",
    "note": "観光協会のモデルコースにおける滞在時間。",
    "status": "reference",
    "checked": "2026-12-09"
   },
   "stamp": {
    "value": "開館日：本丸御殿／通常休館日：初雁公園休憩所",
    "source": "https://www.city.kawagoe.saitama.jp/museum/1013697/1014724.html",
    "note": "いずれも9〜17時。年末年始の設置先は年度ごとの案内を優先。",
    "status": "sourced",
    "checked": "2026-12-09"
   },
   "place": {
    "value": "市街地の平城跡・本丸御殿の建物見学",
    "source": "https://www.city.kawagoe.saitama.jp/museum/honmaru/1011573.html",
    "note": "",
    "status": "sourced",
    "checked": "2026-12-09"
   },
   "equipment": {
    "value": "普段着・歩きやすい靴",
    "source": "https://www.city.kawagoe.saitama.jp/museum/honmaru/1011573.html",
    "note": "一般的な市街地・建物見学の準備。",
    "status": "guidance",
    "checked": "2026-12-09"
   }
  }
 },
 "29": {
  "name": "松本城",
  "area": "長野県",
  "routes": [
   {
    "name": "徒歩",
    "source": "https://www.matsumoto-castle.jp/access",
    "steps": [
     {
      "mode": "walk",
      "from": "JR松本駅",
      "to": "松本城",
      "minutes": 20,
      "detail": ""
     }
    ],
    "scope": "松本城まで"
   },
   {
    "name": "周遊バス＋徒歩",
    "source": "https://www.matsumoto-castle.jp/access",
    "steps": [
     {
      "mode": "bus",
      "from": "松本駅お城口",
      "to": "松本城・市役所前",
      "minutes": 10,
      "detail": "タウンスニーカー北コース"
     },
     {
      "mode": "walk",
      "from": "松本城・市役所前",
      "to": "松本城",
      "minutes": null,
      "detail": ""
     }
    ],
    "scope": "停留所から先の徒歩は別"
   }
  ],
  "fields": {
   "duration": {
    "value": "天守内45〜60分（平均）",
    "source": "https://www.matsumoto-castle.jp/info",
    "note": "空いている日は30〜40分程度。繁忙期は入城待ちあり。",
    "status": "sourced",
    "checked": "2026-12-09",
    "sources": [
     "https://www.matsumoto-castle.jp/faq"
    ]
   },
   "remains": {
    "value": "国宝・現存木造天守（五重六階）",
    "source": "https://www.matsumoto-castle.jp/info",
    "note": "",
    "status": "sourced",
    "checked": "2026-12-09"
   },
   "restricted": {
    "value": "入場制限時の庭園は指定順路を利用。階段付近の撮影は禁止。",
    "source": "https://www.matsumoto-castle.jp/info",
    "note": "",
    "status": "sourced",
    "checked": "2026-12-09"
   },
   "place": {
    "value": "市街地の平城。天守内は約140段の急階段。",
    "source": "https://www.matsumoto-castle.jp/info",
    "note": "",
    "status": "sourced",
    "checked": "2026-12-09"
   },
   "equipment": {
    "value": "動きやすい服装・滑りにくい靴。急階段に注意。",
    "source": "https://www.matsumoto-castle.jp/info",
    "note": "歩行条件に基づく服装の目安。",
    "status": "guidance",
    "checked": "2026-12-09"
   }
  }
 },
 "43": {
  "name": "犬山城",
  "area": "愛知県",
  "routes": [
   {
    "name": "徒歩",
    "source": "https://inuyama-castle.jp/access/",
    "steps": [
     {
      "mode": "walk",
      "from": "犬山駅西口",
      "to": "犬山城",
      "minutes": 20,
      "detail": "本町通を経由"
     }
    ],
    "scope": "犬山城まで"
   }
  ],
  "fields": {
   "duration": {
    "value": "30〜40分",
    "source": "https://inuyama-castle.jp/faq/",
    "note": "繁忙期は天守への入場待ちが60分以上になる場合あり。",
    "status": "sourced",
    "checked": "2026-12-09"
   },
   "stamp": {
    "value": "入場門2階の管理事務所（有料区域内）",
    "source": "https://inuyama-castle.jp/faq/",
    "note": "",
    "status": "sourced",
    "checked": "2026-12-09"
   },
   "remains": {
    "value": "国宝の現存天守・石垣・空堀。天守以外の建物は現存していない。",
    "source": "https://inuyama-castle.jp/about/access/castle-town-map",
    "note": "",
    "status": "sourced",
    "checked": "2026-12-09"
   },
   "place": {
    "value": "城下町の街歩き＋高台の天守見学。天守内には狭く急な階段。",
    "source": "https://inuyama-castle.jp/guidance/",
    "note": "",
    "status": "sourced",
    "checked": "2026-12-09"
   },
   "equipment": {
    "value": "動きやすい服装。天守内は靴を脱ぐ。大型荷物はロッカーへ。",
    "source": "https://inuyama-castle.jp/guidance/",
    "note": "",
    "status": "sourced",
    "checked": "2026-12-09"
   },
   "restricted": {
    "value": "石垣に登らない。天守内は土足・大型荷物の持ち込み禁止。",
    "source": "https://inuyama-castle.jp/guidance/",
    "note": "2027年1月4日〜2月28日は天守4階の一部が工事で立入制限予定。",
    "status": "sourced",
    "checked": "2026-12-09",
    "sources": [
     "https://inuyama-castle.jp/news/detail/256/?date=2026"
    ]
   }
  }
 },
 "44": {
  "name": "名古屋城",
  "area": "愛知県",
  "routes": [
   {
    "name": "地下鉄駅から徒歩",
    "source": "https://www.nagoyajo.city.nagoya.jp/access/",
    "steps": [
     {
      "mode": "walk",
      "from": "名城線 名古屋城駅7番出口",
      "to": "名古屋城",
      "minutes": 5,
      "detail": ""
     }
    ],
    "scope": "城の入口まで"
   },
   {
    "name": "名鉄駅から徒歩",
    "source": "https://www.nagoyajo.city.nagoya.jp/access/",
    "steps": [
     {
      "mode": "walk",
      "from": "名鉄瀬戸線 東大手駅",
      "to": "名古屋城",
      "minutes": 15,
      "detail": ""
     }
    ],
    "scope": "城の入口まで"
   },
   {
    "name": "観光バス直行便",
    "source": "https://www.nagoyajo.city.nagoya.jp/topics/2026/04/20260417_4864.html",
    "steps": [
     {
      "mode": "bus",
      "from": "名古屋駅バスターミナル",
      "to": "名古屋城",
      "minutes": 15,
      "detail": "メーグル急行・指定便"
     }
    ],
    "scope": "名古屋城停留所まで"
   }
  ],
  "fields": {
   "duration": {
    "value": "60〜90分（本丸御殿を含む）",
    "source": "https://www.nagoyajo.city.nagoya.jp/info/",
    "note": "正門・東門から本丸御殿までは徒歩約10分。",
    "status": "sourced",
    "checked": "2026-12-09"
   },
   "restricted": {
    "value": "天守閣は閉館中。城内、本丸御殿などは見学可能。",
    "source": "https://www.nagoyajo.city.nagoya.jp/info/faq/",
    "note": "",
    "status": "sourced",
    "checked": "2026-12-09"
   },
   "place": {
    "value": "市街地の平城。城内散策・本丸御殿などの屋内見学。",
    "source": "https://www.nagoyajo.city.nagoya.jp/info/",
    "note": "",
    "status": "sourced",
    "checked": "2026-12-09"
   },
   "remains": {
    "value": "本丸御殿は復元建築。城内に重要文化財の建物や石垣が残る。",
    "source": "https://www.nagoyajo.city.nagoya.jp/info/faq/",
    "note": "本丸御殿の復元案内も参照。",
    "status": "sourced",
    "checked": "2026-12-09",
    "sources": [
     "https://www.nagoyajo.city.nagoya.jp/guide/honmarugoten/"
    ]
   }
  }
 },
 "51": {
  "name": "安土城",
  "area": "滋賀県",
  "routes": [
   {
    "name": "徒歩",
    "source": "https://www.azuchi-nobunaga.com/guide",
    "steps": [
     {
      "mode": "walk",
      "from": "JR安土駅",
      "to": "安土城址受付",
      "minutes": 20,
      "detail": ""
     }
    ],
    "scope": "受付まで"
   },
   {
    "name": "自転車",
    "source": "https://www.azuchi-nobunaga.com/guide",
    "steps": [
     {
      "mode": "bike",
      "from": "JR安土駅",
      "to": "安土城址受付",
      "minutes": 10,
      "detail": ""
     }
    ],
    "scope": "受付まで"
   },
   {
    "name": "タクシー",
    "source": "https://www.azuchi-nobunaga.com/guide",
    "steps": [
     {
      "mode": "taxi",
      "from": "JR安土駅",
      "to": "安土城址受付",
      "minutes": 7,
      "detail": ""
     }
    ],
    "scope": "受付まで"
   }
  ],
  "fields": {
   "duration": {
    "value": "45〜90分",
    "source": "https://www.azuchi-nobunaga.com/guide",
    "note": "受付から城址の拝観。駅からの移動時間は別。",
    "status": "sourced",
    "checked": "2026-12-09"
   },
   "place": {
    "value": "山城。城内は坂・石段が中心で足元が悪い場所がある。",
    "source": "https://www.azuchi-nobunaga.com/guide",
    "note": "",
    "status": "sourced",
    "checked": "2026-12-09"
   },
   "equipment": {
    "value": "滑りにくい靴・動きやすい服装。必要なら受付横の杖を利用。",
    "source": "https://www.azuchi-nobunaga.com/guide",
    "note": "足元への注意と杖の案内は公式。服装と靴は準備の目安。",
    "status": "guidance",
    "checked": "2026-12-09"
   }
  }
 },
 "54": {
  "name": "大阪城",
  "area": "大阪府",
  "routes": [
   {
    "name": "徒歩（谷町四丁目駅）",
    "source": "https://www.osakacastle.net/question/?lang=ja",
    "steps": [
     {
      "mode": "walk",
      "from": "Osaka Metro 谷町四丁目駅",
      "to": "大阪城天守閣",
      "minutes": 15,
      "detail": "大手門経由は比較的平坦。",
      "minutesMax": 20
     }
    ],
    "scope": "天守閣まで"
   },
   {
    "name": "徒歩（JR大阪城公園駅・森ノ宮駅）",
    "source": "https://www.osakacastle.net/question/?lang=ja",
    "steps": [
     {
      "mode": "walk",
      "from": "JR大阪城公園駅または森ノ宮駅",
      "to": "大阪城天守閣",
      "minutes": 15,
      "detail": "",
      "minutesMax": 20
     }
    ],
    "scope": "天守閣まで"
   }
  ],
  "fields": {
   "duration": {
    "value": "約60分（天守閣）",
    "source": "https://www.osaka-info.jp/spot/osaka-castle-main-keep/",
    "note": "観光案内の目安。公園全体の散策は別。",
    "status": "reference",
    "checked": "2026-12-09"
   },
   "stamp": {
    "value": "天守閣1階インフォメーションカウンター",
    "source": "https://www.osakacastle.net/guide/",
    "note": "開館時間内・有料区域。",
    "status": "sourced",
    "checked": "2026-12-09"
   },
   "remains": {
    "value": "現天守は1931年の再建。豊臣期・徳川期の城跡と区別。",
    "source": "https://osaka-info.jp/experience/ja/osaka/spot/200",
    "note": "",
    "status": "sourced",
    "checked": "2026-12-09"
   },
   "place": {
    "value": "広い城址公園を歩き、博物館になっている天守を見学。谷町四丁目側の大手門経由は比較的平坦。",
    "source": "https://www.osakacastle.net/question/?lang=ja",
    "note": "",
    "status": "sourced",
    "checked": "2026-12-09"
   },
   "restricted": {
    "value": "天守館内の撮影禁止区域では撮影不可。一般車・タクシーは原則公園内へ乗入不可。",
    "source": "https://www.osakacastle.net/guide/",
    "note": "",
    "status": "sourced",
    "checked": "2026-12-09",
    "sources": [
     "https://www.osakacastlepark.jp/articles/detail.html?id=3"
    ]
   }
  }
 },
 "59": {
  "name": "姫路城",
  "area": "兵庫県",
  "routes": [
   {
    "name": "徒歩",
    "source": "https://www.city.himeji.lg.jp/castle/0000007671.html",
    "steps": [
     {
      "mode": "walk",
      "from": "JR姫路駅または山陽姫路駅",
      "to": "姫路城",
      "minutes": 20,
      "detail": ""
     }
    ],
    "scope": "姫路城まで"
   },
   {
    "name": "神姫バス＋徒歩",
    "source": "https://www.city.himeji.lg.jp/castle/0000007671.html",
    "steps": [
     {
      "mode": "bus",
      "from": "姫路駅北口",
      "to": "大手門前",
      "minutes": null,
      "detail": ""
     },
     {
      "mode": "walk",
      "from": "大手門前",
      "to": "姫路城",
      "minutes": 5,
      "detail": ""
     }
    ],
    "scope": "姫路城まで"
   }
  ],
  "fields": {
   "duration": {
    "value": "90〜120分（城全体）",
    "source": "https://www.city.himeji.lg.jp/faq/faq_detail.php?frmId=241",
    "note": "繁忙期は120〜180分程度の待ち時間が発生する場合あり。",
    "status": "sourced",
    "checked": "2026-12-09"
   }
  }
 },
 "77": {
  "name": "高松城",
  "area": "香川県",
  "routes": [
   {
    "name": "徒歩（ことでん）",
    "source": "https://www.city.takamatsu.kagawa.jp/kurashi/kurashi/shisetsu/park/tamamo/bunzai201806.html",
    "steps": [
     {
      "mode": "walk",
      "from": "高松築港駅",
      "to": "玉藻公園",
      "minutes": 2,
      "detail": ""
     }
    ],
    "scope": "玉藻公園まで"
   },
   {
    "name": "徒歩（JR）",
    "source": "https://www.city.takamatsu.kagawa.jp/kurashi/kurashi/shisetsu/park/tamamo/bunzai201806.html",
    "steps": [
     {
      "mode": "walk",
      "from": "JR高松駅",
      "to": "玉藻公園",
      "minutes": 5,
      "detail": ""
     }
    ],
    "scope": "玉藻公園まで"
   }
  ],
  "fields": {
   "place": {
    "value": "駅近くの城址公園・水辺の城郭遺構を散策。",
    "source": "https://www.city.takamatsu.kagawa.jp/kurashi/kurashi/shisetsu/park/tamamo/bunzai201806.html",
    "note": "公園としての案内。",
    "status": "reference",
    "checked": "2026-12-09"
   }
  }
 },
 "78": {
  "name": "丸亀城",
  "area": "香川県",
  "routes": [
   {
    "name": "徒歩",
    "source": "https://www.city.marugame.lg.jp/site/castle/8645.html",
    "steps": [
     {
      "mode": "walk",
      "from": "JR丸亀駅南口",
      "to": "丸亀城",
      "minutes": 15,
      "detail": ""
     },
     {
      "mode": "walk",
      "from": "大手門",
      "to": "天守",
      "minutes": 20,
      "detail": "城内の上り区間"
     }
    ],
    "scope": "城まで15分・大手門から天守は別区間",
    "noTotal": true
   }
  ],
  "fields": {
   "stamp": {
    "value": "天守内・資料館",
    "source": "https://www.city.marugame.lg.jp/site/castle/8645.html",
    "note": "",
    "status": "sourced",
    "checked": "2026-12-09"
   },
   "place": {
    "value": "城内は大手門から天守まで徒歩約20分の上り。",
    "source": "https://www.city.marugame.lg.jp/site/castle/8645.html",
    "note": "",
    "status": "sourced",
    "checked": "2026-12-09"
   },
   "equipment": {
    "value": "滑りにくい歩きやすい靴・動きやすい服装",
    "source": "https://www.city.marugame.lg.jp/site/castle/8645.html",
    "note": "天守への徒歩移動に備えた準備の目安。",
    "status": "guidance",
    "checked": "2026-12-09"
   }
  }
 },
 "81": {
  "name": "松山城",
  "area": "愛媛県",
  "routes": [
   {
    "name": "路線バス＋ロープウェイ＋徒歩",
    "source": "https://www.matsuyamajo.jp/guide/access.html",
    "steps": [
     {
      "mode": "bus",
      "from": "路線番号52の停留所",
      "to": "ロープウェイ前",
      "minutes": null,
      "detail": ""
     },
     {
      "mode": "walk",
      "from": "ロープウェイ前",
      "to": "東雲口駅舎",
      "minutes": 0,
      "detail": ""
     },
     {
      "mode": "lift",
      "from": "東雲口駅舎",
      "to": "長者ヶ平",
      "minutes": null,
      "detail": ""
     },
     {
      "mode": "walk",
      "from": "長者ヶ平",
      "to": "天守",
      "minutes": 10,
      "detail": ""
     }
    ],
    "scope": "バス停から天守まで・乗車時間別"
   },
   {
    "name": "徒歩・登城道",
    "source": "https://www.matsuyamajo.jp/guide/access.html",
    "steps": [
     {
      "mode": "hike",
      "from": "県庁裏登城道または黒門口登城道",
      "to": "本丸広場",
      "minutes": 25,
      "detail": ""
     }
    ],
    "scope": "登城道起点から本丸広場まで"
   }
  ],
  "fields": {
   "duration": {
    "value": "約90分（ロープウェイ往復・天守見学）",
    "source": "https://www.matsuyamajo.jp/guide/qa.html",
    "note": "天守見学のみ約30分。",
    "status": "sourced",
    "checked": "2026-12-09",
    "sources": [
     "https://www.matsuyamajo.jp/guide/walking.html"
    ]
   },
   "remains": {
    "value": "江戸時代以前の現存天守（重要文化財）",
    "source": "https://www.matsuyamajo.jp/guide/qa.html",
    "note": "",
    "status": "sourced",
    "checked": "2026-12-09"
   },
   "place": {
    "value": "山城。ロープウェイ・リフト利用または登城道を歩く。天守内は急な階段。",
    "source": "https://www.matsuyamajo.jp/guide/access.html",
    "note": "",
    "status": "sourced",
    "checked": "2026-12-09",
    "sources": [
     "https://www.matsuyamajo.jp/guide/qa.html"
    ]
   },
   "equipment": {
    "value": "歩きやすい靴・動きやすい服装。天守内の急階段に注意。",
    "source": "https://www.matsuyamajo.jp/guide/qa.html",
    "note": "服装は歩行条件からの目安。",
    "status": "guidance",
    "checked": "2026-12-09"
   }
  }
 },
 "84": {
  "name": "高知城",
  "area": "高知県",
  "routes": [],
  "fields": {
   "duration": {
    "value": "約60分",
    "source": "https://kochipark.jp/kochijyo/faq/",
    "note": "平均の見学目安。",
    "status": "sourced",
    "checked": "2026-12-09"
   },
   "place": {
    "value": "追手門から本丸まで158段、天守内40段の階段。",
    "source": "https://kochipark.jp/kochijyo/faq/",
    "note": "",
    "status": "sourced",
    "checked": "2026-12-09"
   },
   "equipment": {
    "value": "動きやすい服装・滑りにくい靴。階段が多い。",
    "source": "https://kochipark.jp/kochijyo/faq/",
    "note": "服装は階段の状況からの目安。",
    "status": "guidance",
    "checked": "2026-12-09"
   },
   "restricted": {
    "value": "本丸は夜間の24時間開放の対象外。",
    "source": "https://kochipark.jp/kochijyo/faq/",
    "note": "天守は開館時間内に見学。",
    "status": "sourced",
    "checked": "2026-12-09"
   }
  }
 }
};

// 2026-12-18: upcoming Aichi/Shiga visits. Preserve the original nine-field audit.
const VISIT_PRIORITY={
 "71": {
 "name": "福山城",
 "area": "広島県",
 "routes": [
  {
   "name": "南側階段ルート",
   "source": "https://fukuyamajo.jp/access/",
   "scope": "福山城博物館まで",
   "steps": [
    {
     "mode": "walk",
     "from": "JR福山駅北口（福山城口）",
     "to": "福山城博物館",
     "minutes": 5,
     "detail": "駅の北口から横断歩道を渡り、石垣沿いに西進。急階段を上り、伏見櫓の脇から筋鉄御門を通過。"
    }
   ],
   "note": "公式の徒歩約5分は駅から博物館への目安。各経路別の時間は公表未確認。",
   "checked": "2026-12-18"
  },
  {
   "name": "東側階段ルート",
   "source": "https://fukuyamajo.jp/access/",
   "scope": "福山城博物館まで",
   "steps": [
    {
     "mode": "walk",
     "from": "JR福山駅北口（福山城口）",
     "to": "福山城博物館",
     "minutes": null,
     "detail": "比較的緩やかな階段。天守の北側を回って鉄板張りを見ることも可能。"
    }
   ],
   "note": "公式の徒歩約5分は駅から博物館への目安。各経路別の時間は公表未確認。",
   "checked": "2026-12-18"
  },
  {
   "name": "北側坂路ルート",
   "source": "https://fukuyamajo.jp/access/",
   "scope": "福山城博物館まで",
   "steps": [
    {
     "mode": "walk",
     "from": "JR福山駅北口（福山城口）",
     "to": "福山城博物館",
     "minutes": null,
     "detail": "階段なし。ただし急坂あり。天守前広場から天守西側・正面のスロープを利用可能。"
    }
   ],
   "note": "公式の徒歩約5分は駅から博物館への目安。各経路別の時間は公表未確認。",
   "checked": "2026-12-18"
  }
 ],
 "fields": {
  "remains": {
   "value": "伏見櫓・筋鉄御門は国重要文化財の現存建物。天守は1966年の再建で、北面鉄板張りは2022年の復元。",
   "source": "https://www.city.fukuyama.hiroshima.jp/site/miryoku2023/287233.html",
   "note": "",
   "status": "sourced",
   "checked": "2026-12-18",
   "sources": [
    "https://fukuyamajo.jp/miru/"
   ]
  },
  "place": {
   "value": "福山駅北口正面の平山城。城内の階段・急坂に注意。",
   "source": "https://fukuyamajo.jp/access/",
   "note": "",
   "status": "sourced",
   "checked": "2026-12-18"
  },
  "duration": {
   "value": "駅→博物館約5分。城内と展示を合わせて60〜90分を目安に余裕を持つ。",
   "source": "https://fukuyamajo.jp/access/",
   "note": "60〜90分は計画用の見積もりで公式所要時間ではない。",
   "status": "guidance",
   "checked": "2026-12-18"
  },
  "restricted": {
   "value": "博物館は最終入館16:30。冬の当日通行や工事による変更は現地案内を確認。",
   "source": "https://fukuyamajo.jp/guide/",
   "note": "積雪・凍結の当日状況は未確認。",
   "status": "sourced",
   "checked": "2026-12-18"
  },
  "stamp": {
   "value": "管理事務所外の券売機横（6:00〜22:00）と天守内ショップ（開館日9:00〜17:00、最終入館16:30、入館料必要）。",
   "source": "https://fukuyamajo.jp/information/3395/",
   "note": "",
   "status": "sourced",
   "checked": "2026-12-18"
  }
 },
 "service": {
  "hours": "9:00〜17:00（最終入館16:30）",
  "closed": "月曜（祝日は最も近い平日）、12/28〜12/31、展示替え等",
  "fee": "一般500円、高校生以下等無料、対象割引400円（特別展別）",
  "source": "https://fukuyamajo.jp/guide/"
 },
 "practical": [
  {
   "label": "御城印",
   "value": "天守内ミュージアムショップ（入館料必要）。金箔通常版300円の掲載あり。在庫・価格は現地確認。",
   "source": "https://collection.kojodan.jp/gojyoin/item/4884/",
   "note": "通常版の価格は御城印専門サイト掲載情報。",
   "status": "sourced",
   "checked": "2026-12-18",
   "sources": [
    "https://fukuyamajo.jp/guide/"
   ]
  },
  {
   "label": "階段を避けたい場合",
   "value": "北側坂路（急坂）を選択。天守西側・正面にスロープ、館内には優先エレベーターや階段昇降機あり。",
   "source": "https://fukuyamajo.jp/guide/barrier-free/",
   "note": "",
   "status": "sourced",
   "checked": "2026-12-18",
   "sources": [
    "https://fukuyamajo.jp/access/"
   ]
  },
  {
   "label": "おすすめ見学順",
   "value": "南側階段→伏見櫓→筋鉄御門→天守・博物館→北側鉄板張り。足への負担が気になる場合は東側の緩やかな階段も検討。",
   "source": "https://fukuyamajo.jp/miru/",
   "note": "見学順は提案。",
   "status": "guidance",
   "checked": "2026-12-18",
   "sources": [
    "https://fukuyamajo.jp/access/"
   ]
  }
 ]
},
 "43": {
  "name": "犬山城",
  "area": "愛知県",
  "service": {
   "hours": "9:00〜17:00（最終入城16:30、混雑時制限あり）",
   "closed": "12/29〜31",
   "fee": "一般1,000円・小中学生200円",
   "source": "https://inuyama-castle.jp/guidance/"
  },
  "practical": [
   {
    "label": "御城印",
    "value": "犬山城前観光案内所（犬山北古券12-17）のみ。犬山城・白帝城 各300円、9:00〜16:30。",
    "source": "https://inuyama.gr.jp/news/detail/34/",
    "note": "天守入口では買えない。",
    "status": "sourced",
    "checked": "2026-12-18"
   },
   {
    "label": "関連資料館",
    "value": "城とまちミュージアム：1840年の犬山祭と城下町を再現した模型、城下の歴史展示。",
    "source": "https://inuyama.gr.jp/experience/detail/3/",
    "note": "",
    "status": "sourced",
    "checked": "2026-12-18"
   },
   {
    "label": "歴史のつながり",
    "value": "1584年の合戦では秀吉方の拠点となった。小牧山側とあわせて訪ねると、信長時代から後継者争いへの変化が分かる。",
    "source": "https://inuyama.gr.jp/news/detail/34/",
    "note": "",
    "status": "sourced",
    "checked": "2026-12-18"
   },
   {
    "label": "近くの古戦場",
    "value": "犬山市羽黒の八幡林古戦場。森長可・酒井忠次らの戦いに関係し、野呂助左衛門の供養塔がある。",
    "source": "https://inuyama-tabi.com/point/detail/225/",
    "note": "史跡の公開範囲・所要時間は未確認。",
    "status": "reference",
    "checked": "2026-12-18"
   }
  ]
 },
 "49": {
  "name": "小谷城",
  "area": "滋賀県",
  "routes": [
   {
    "name": "河毛駅から徒歩",
    "source": "https://www.eonet.ne.jp/~odanijou-s/access.html",
    "scope": "資料館まで（ここから登城は別）",
    "steps": [
     {
      "mode": "walk",
      "from": "JR河毛駅",
      "to": "小谷城戦国歴史資料館",
      "minutes": 30,
      "detail": "約2.2km"
     }
    ],
    "note": "",
    "checked": "2026-12-18"
   },
   {
    "name": "麓から本丸へ登城",
    "source": "https://kitabiwako.jp/spot/spot_736",
    "scope": "本丸まで片道",
    "steps": [
     {
      "mode": "hike",
      "from": "戦国ガイドステーション（麓）",
      "to": "番所跡",
      "minutes": 40,
      "detail": ""
     },
     {
      "mode": "hike",
      "from": "番所跡",
      "to": "本丸",
      "minutes": 30,
      "detail": ""
     }
    ],
    "note": "積雪時の林道通行を避ける。駅から登城口の移動は別。",
    "checked": "2026-12-18"
   },
   {
    "name": "本丸以奥の山道",
    "source": "https://kitabiwako.jp/spot/spot_736",
    "scope": "本丸から資料館まで片道（健脚者向け）",
    "steps": [
     {
      "mode": "hike",
      "from": "本丸",
      "to": "山王丸",
      "minutes": 20,
      "detail": ""
     },
     {
      "mode": "hike",
      "from": "山王丸",
      "to": "大嶽跡",
      "minutes": 60,
      "detail": ""
     },
     {
      "mode": "hike",
      "from": "大嶽跡",
      "to": "清水谷経由・資料館",
      "minutes": 80,
      "detail": ""
     }
    ],
    "note": "本丸以北は険しい。冬は無理に進まず引き返す。",
    "checked": "2026-12-18"
   }
  ],
  "fields": {
   "remains": {
    "value": "浅井氏の山城の曲輪・石垣・地形が残る。番所跡・本丸・山王丸・清水谷の位置関係に注目。",
    "source": "https://kitabiwako.jp/spot/spot_736",
    "note": "",
    "status": "sourced",
    "checked": "2026-12-18"
   },
   "place": {
    "value": "山道・登山。小谷山は標高495m、平地との比高約400m（山頂までの差。本丸までの実登高差ではない）。",
    "source": "https://www.city.nagahama.lg.jp/cmsfiles/contents/0000000/285/20140523-151329.pdf",
    "note": "",
    "status": "sourced",
    "checked": "2026-12-18"
   },
   "duration": {
    "value": "麓→本丸は片道約70分。番所からは約30分。山王丸・大嶽への縦走は別。",
    "source": "https://kitabiwako.jp/spot/spot_736",
    "note": "往復や駅・資料館の移動、見学は別。",
    "status": "sourced",
    "checked": "2026-12-18"
   },
   "restricted": {
    "value": "2026年秋の登城シャトルバスは11/23で終了。冬季は雪・林道凍結があり、積雪時は林道の通行を控える。",
    "source": "https://kitabiwako.jp/spot/spot_736",
    "note": "当日の通行可否や積雪は未確認。",
    "status": "sourced",
    "checked": "2026-12-18",
    "sources": [
     "https://kitabiwako.jp/event/event_47072"
    ]
   },
   "equipment": {
    "value": "本丸以北は特に険しい。滑りにくい登山靴・防寒・飲料。積雪や凍結時は登城を見送る。",
    "source": "https://kitabiwako.jp/spot/spot_736",
    "note": "準備の目安。",
    "status": "guidance",
    "checked": "2026-12-18"
   }
  },
  "service": {
   "hours": "資料館 9:30〜17:00（16:30受付終了。館サイトは9:00表記）",
   "closed": "資料館 火曜（祝日なら翌日）、12/28〜1/4・臨時休館",
   "fee": "資料館 高校生以上350円・小中学生150円（2025/4改定。旧館サイトは300円）",
   "source": "https://kitabiwako.jp/spot/spot_718?slug=museum",
   "sources": [
    "https://www.eonet.ne.jp/~odanijou-s/info.html",
    "https://www.biwako-visitors.jp/spot/detail/19200/"
   ]
  },
  "practical": [
   {
    "label": "御城印",
    "value": "小谷城戦国歴史資料館。秀吉・秀長ゆかり6城の限定デザインは2027/5/31までの案内あり。",
    "source": "https://asago-kanko.com/topics/13916",
    "note": "在庫は当日確認。",
    "status": "sourced",
    "checked": "2026-12-18"
   },
   {
    "label": "展示",
    "value": "資料館：浅井三代とお市の方の肖像資料・城跡の絵図・出土遺物。山へ上がる前に城の構造を把握できる。",
    "source": "https://kitabiwako.jp/spot/spot_718?slug=museum",
    "note": "",
    "status": "sourced",
    "checked": "2026-12-18"
   }
  ]
 },
 "51": {
  "name": "安土城",
  "area": "滋賀県",
  "fields": {
   "remains": {
    "value": "大手道・伝家臣屋敷跡・黒金門付近の石垣・天主台礎石・信長廟。摠見寺の三重塔と仁王門は重要文化財。",
    "source": "https://www.biwako-visitors.jp/spot/detail/831/",
    "note": "",
    "status": "sourced",
    "checked": "2026-12-18",
    "sources": [
     "https://www.omi8.com/spot/detail_1217.html"
    ]
   },
   "place": {
    "value": "安土山の標高198m、平地との比高約110m。南正面の大手道から急な石段が続く。",
    "source": "https://www.pref.shiga.lg.jp/file/attachment/5252334.pdf",
    "note": "実際の累積標高差とは異なる。",
    "status": "sourced",
    "checked": "2026-12-18",
    "sources": [
     "https://www.biwako-visitors.jp/spot/detail/831/"
    ]
   },
   "restricted": {
    "value": "城内にトイレなし。受付横の休憩所で済ませる。荒天・積雪・凍結時は急石段を避け、立入規制を優先。",
    "source": "https://www.azuchi-nobunaga.com/guide",
    "note": "冬の当日通行可否は未確認。",
    "status": "sourced",
    "checked": "2026-12-18"
   },
   "stamp": {
    "value": "安土山受付・信長の館・安土城郭資料館・城なび館。施設により入場料が必要。",
    "source": "https://www.city.omihachiman.lg.jp/kanko/kanko/29087.html",
    "note": "",
    "status": "sourced",
    "checked": "2026-12-18"
   }
  },
  "service": {
   "hours": "8:30〜17:00（最終受付16:00、季節変動あり）",
   "closed": "年中無休（臨時の規制・季節変動は要確認）",
   "fee": "大人700円・高校生以下200円",
   "source": "https://www.azuchi-nobunaga.com/guide"
  },
  "practical": [
   {
    "label": "登城口と見どころ",
    "value": "安土城跡南側の受付→大手道→伝前田・羽柴邸跡→黒金門周辺→天主跡。",
    "source": "https://www.biwako-visitors.jp/spot/detail/831/",
    "note": "",
    "status": "sourced",
    "checked": "2026-12-18",
    "sources": [
     "https://www.azuchi-nobunaga.com/guide"
    ]
   },
   {
    "label": "御城印",
    "value": "JR安土駅南口の安土城郭資料館で取扱いあり。",
    "source": "https://www.omi8.com/stories/detail_90.html",
    "note": "種類・価格・販売日は公式確認。",
    "status": "sourced",
    "checked": "2026-12-18"
   },
   {
    "label": "関連展示",
    "value": "安土城郭資料館（復元模型）、信長の館（天主5・6階の原寸復元）、安土城考古博物館（発掘・歴史展示）。",
    "source": "https://www.omi8.com/spot/detail_1185.html",
    "note": "城跡とは別施設。",
    "status": "sourced",
    "checked": "2026-12-18",
    "sources": [
     "https://www.azuchi-nobunaga.com/"
    ]
   }
  ]
 },
 "52": {
  "name": "観音寺城",
  "area": "滋賀県",
  "routes": [
   {
    "name": "JR安土駅から登城",
    "source": "https://www.biwako-visitors.jp/spot/detail/886/",
    "scope": "観音寺城跡まで",
    "steps": [
     {
      "mode": "hike",
      "from": "JR安土駅",
      "to": "観音寺城跡",
      "minutes": 90,
      "detail": "所要時間は県観光案内。登山口・経路の指定なし。"
     }
    ],
    "note": "",
    "checked": "2026-12-18"
   },
   {
    "name": "桑實寺側の登城口",
    "source": "https://www.pref.shiga.lg.jp/file/attachment/2042776.pdf",
    "scope": "登山口まで（入山・登城区間は別）",
    "steps": [
     {
      "mode": "walk",
      "from": "JR安土駅",
      "to": "桑實寺側の登山口",
      "minutes": 30,
      "detail": "要入山料"
     }
    ],
    "note": "",
    "checked": "2026-12-18"
   },
   {
    "name": "石寺側の登城口",
    "source": "https://www.pref.shiga.lg.jp/file/attachment/2042776.pdf",
    "scope": "石寺登山口まで（登城区間は別）",
    "steps": [
     {
      "mode": "walk",
      "from": "JR安土駅",
      "to": "石寺登山口",
      "minutes": 60,
      "detail": ""
     }
    ],
    "note": "",
    "checked": "2026-12-18"
   },
   {
    "name": "能登川駅から路線バス＋徒歩",
    "source": "https://kannonshoji.or.jp/access/",
    "scope": "観音正寺まで（城跡本丸は別）",
    "steps": [
     {
      "mode": "bus",
      "from": "JR能登川駅",
      "to": "観音寺口",
      "minutes": null,
      "detail": "近江鉄道バス神崎線・八日市駅行"
     },
     {
      "mode": "hike",
      "from": "観音寺口",
      "to": "観音正寺",
      "minutes": 40,
      "detail": ""
     }
    ],
    "note": "安土駅・近江八幡駅から同寺への路線バスなし。",
    "checked": "2026-12-18"
   }
  ],
  "fields": {
   "remains": {
    "value": "伝本丸・伝平井丸・伝池田丸の石垣や虎口。多数の曲輪には寺院遺構と区別できていない部分もある。",
    "source": "https://www.pref.shiga.lg.jp/sd00/2592.html",
    "note": "",
    "status": "sourced",
    "checked": "2026-12-18"
   },
   "place": {
    "value": "繖山（標高432m）の山上に広がる山城。石寺・桑實寺から石段・山道を登る。",
    "source": "https://www.pref.shiga.lg.jp/sd00/2592.html",
    "note": "",
    "status": "sourced",
    "checked": "2026-12-18"
   },
   "restricted": {
    "value": "石寺林道は12月下旬〜3月初旬に冬季通行止め。五箇荘林道は年末年始閉鎖・積雪凍結時に通行止めの場合あり。",
    "source": "https://kannonshoji.or.jp/access/",
    "note": "林道の規制と徒歩登山道の通行条件は別。徒歩ルートの当日安全は未確認。",
    "status": "sourced",
    "checked": "2026-12-18"
   },
   "equipment": {
    "value": "滑りにくい登山靴・防寒・飲料。積雪・凍結時は無理に登らない。",
    "source": "https://kannonshoji.or.jp/access/",
    "note": "山道の一般的な準備。",
    "status": "guidance",
    "checked": "2026-12-18"
   },
   "stamp": {
    "value": "観音正寺・桑實寺・安土城郭資料館は入場料が必要。石寺楽座会館は月水金の午前、事前連絡推奨。",
    "source": "https://www.city.omihachiman.lg.jp/kanko/kanko/29087.html",
    "note": "",
    "status": "sourced",
    "checked": "2026-12-18"
   }
  },
  "service": {
   "hours": "観音正寺 8:00〜17:00（城跡・桑實寺は別）",
   "closed": "城跡・寺の臨時規制は個別確認",
   "fee": "観音正寺 高校生以上800円、小中学生500円（2026/5改定）",
   "source": "https://kannonshoji.or.jp/access/"
  },
  "practical": [
   {
    "label": "登城口",
    "value": "石寺側・桑實寺側の登山口を県の地図で確認。",
    "source": "https://www.pref.shiga.lg.jp/file/attachment/2042776.pdf",
    "note": "城跡と寺の料金・目的地は区別。",
    "status": "sourced",
    "checked": "2026-12-18",
    "sources": [
     "https://www.pref.shiga.lg.jp/sd00/2592.html"
    ]
   },
   {
    "label": "歴史の見方",
    "value": "六角氏が1530〜50年代に大規模な石垣を備え、信長の1568年上洛に伴う六角氏退去後に役割を失った。安土城より早い石垣利用に注目。",
    "source": "https://www.pref.shiga.lg.jp/sd00/2592.html",
    "note": "",
    "status": "sourced",
    "checked": "2026-12-18"
   },
   {
    "label": "御城印・城郭符",
    "value": "観音正寺に観音寺城跡の城郭符の取扱い記録あり。",
    "source": "https://collection.kojodan.jp/gojyoin/item/826/",
    "note": "販売元以外の情報。価格・在庫は当日確認。",
    "status": "reference",
    "checked": "2026-12-18"
   },
   {
    "label": "関連展示",
    "value": "安土城考古博物館の戦国・城郭関連資料。安土城郭資料館では安土城・観音寺城の百名城スタンプを扱う。",
    "source": "https://www.azuchi-nobunaga.com/",
    "note": "スタンプと御城印は別。",
    "status": "sourced",
    "checked": "2026-12-18",
    "sources": [
     "https://www.city.omihachiman.lg.jp/kanko/kanko/29087.html"
    ]
   }
  ]
 },
 "149": {
  "name": "小牧山城",
  "area": "愛知県",
  "routes": [
   {
    "name": "駅から徒歩＋登城",
    "source": "https://www.komakiyama.com/access/",
    "scope": "山頂の歴史館まで（待ち時間・見学別）",
    "steps": [
     {
      "mode": "walk",
      "from": "名鉄小牧駅",
      "to": "れきしるこまき（南麓）",
      "minutes": 20,
      "detail": "約1.9km"
     },
     {
      "mode": "hike",
      "from": "南麓",
      "to": "小牧山歴史館（山頂）",
      "minutes": 15,
      "detail": "大手道などの登山道"
     }
    ],
    "note": "麓での展示見学は別。",
    "checked": "2026-12-18",
    "sources": [
     "https://www.city.komaki.aichi.jp/admin/soshiki/kyoiku/komakiyama01/1/1/1/1/riyou/53054.html",
     "https://komakiyama.com/route/"
    ]
   },
   {
    "name": "路線バス＋登城",
    "source": "https://www.komakiyama.com/access/",
    "scope": "山頂の歴史館まで",
    "steps": [
     {
      "mode": "bus",
      "from": "小牧駅東口",
      "to": "小牧市役所前",
      "minutes": null,
      "detail": "名鉄バス岩倉駅行・市役所経由など"
     },
     {
      "mode": "walk",
      "from": "小牧市役所前",
      "to": "小牧山南麓",
      "minutes": null,
      "detail": ""
     },
     {
      "mode": "hike",
      "from": "南麓",
      "to": "山頂歴史館",
      "minutes": 15,
      "detail": ""
     }
    ],
    "note": "バスの運行時刻は当日確認。",
    "checked": "2026-12-18",
    "sources": [
     "https://www.city.komaki.aichi.jp/admin/soshiki/kyoiku/komakiyama01/1/1/1/1/riyou/53054.html"
    ]
   }
  ],
  "fields": {
   "remains": {
    "value": "信長期の石垣・大手道、家康期の土塁・堀が残る。山頂の歴史館は後世の建物。",
    "source": "https://www.komakiyama.com/",
    "note": "",
    "status": "sourced",
    "checked": "2026-12-18",
    "sources": [
     "https://komakiyama.com/route/"
    ]
   },
   "place": {
    "value": "標高85.9mの独立した丘。大手道などの登山道から山頂へ。",
    "source": "https://www.komakiyama.com/",
    "note": "",
    "status": "sourced",
    "checked": "2026-12-18"
   },
   "duration": {
    "value": "麓→山頂は片道約15分。往復・2館の展示時間は別。",
    "source": "https://www.city.komaki.aichi.jp/admin/soshiki/kyoiku/komakiyama01/1/1/1/1/riyou/53054.html",
    "note": "",
    "status": "sourced",
    "checked": "2026-12-18"
   },
   "restricted": {
    "value": "山内は車両乗り入れ不可。冬季は積雪・凍結時の坂道に注意し、工事規制や現地掲示を優先。",
    "source": "https://www.city.komaki.aichi.jp/admin/soshiki/kyoiku/komakiyama01/1/1/1/1/riyou/53054.html",
    "note": "冬の当日通行状況は未確認。",
    "status": "sourced",
    "checked": "2026-12-18",
    "sources": [
     "https://komakiyama.com/route/"
    ]
   },
   "equipment": {
    "value": "滑りにくい靴。雨や積雪で滑る場合は登らない。",
    "source": "https://www.city.komaki.aichi.jp/admin/soshiki/kyoiku/komakiyama01/1/1/1/1/riyou/53054.html",
    "note": "登山道の一般的な準備。",
    "status": "guidance",
    "checked": "2026-12-18"
   },
   "stamp": {
    "value": "山頂歴史館（16:30まで）・れきしるこまき（17:00まで）。",
    "source": "https://www.komakiyama.com/rekishikan/",
    "note": "",
    "status": "sourced",
    "checked": "2026-12-18",
    "sources": ["https://komakiyama.com/rekishiru/"]
   }
  },
  "service": {
   "hours": "山頂歴史館 9:00〜16:30（最終16:15）／山麓れきしるこまき 9:00〜17:00（最終16:30）",
   "closed": "第3木曜（祝日は翌平日）、12/29〜1/3",
   "fee": "2館共通 大人200円・18歳以下無料",
   "source": "https://www.komakiyama.com/rekishikan/",
   "sources": ["https://komakiyama.com/rekishiru/"]
  },
  "practical": [
   {
    "label": "御城印",
    "value": "織田版・徳川版 各300円。山頂の歴史館は16:30まで、山麓れきしるこまきは17:00まで。",
    "source": "https://www.komakiyama.com/rekishikan/",
    "note": "",
    "status": "sourced",
    "checked": "2026-12-18",
    "sources": ["https://komakiyama.com/rekishiru/"]
   },
   {
    "label": "見学順",
    "value": "南麓のれきしるこまきで石垣・合戦の模型や映像 → 大手道 → 山頂で信長期と家康期の遺構を比較。",
    "source": "https://www.city.komaki.aichi.jp/admin/soshiki/kyoiku/komakiyama01/1/1/1/1/riyou/53054.html",
    "note": "",
    "status": "sourced",
    "checked": "2026-12-18",
    "sources": [
     "https://komakiyama.com/route/"
    ]
   },
   {
    "label": "小牧側の古戦場",
    "value": "小牧山の他に岩崎山砦跡（秀吉方、五枚岩の熊野神社）と蟹清水砦跡（信雄・家康方、石柱のみ）。小牧市の合戦・城砦資料で場所を確認。長久手古戦場は別の市。",
    "source": "https://www.city.komaki.aichi.jp/admin/soshiki/kyoiku/bunkazai/1_1/2/bunkazai/9163.html",
    "note": "",
    "status": "sourced",
    "checked": "2026-12-18",
    "sources": [
     "https://www.city.komaki.aichi.jp/admin/soshiki/kyoiku/bunkazai/1_1/2/bunkazai/9164.html",
     "https://www.city.komaki.aichi.jp/admin/event_1/events/bunkazai/2/1/13691.html",
     "https://www.city.komaki.aichi.jp/admin/event_1/events/bunkazai/1/news/gaiyou/enkaku/13750.html"
    ]
   }
  ]
 },
 "Q1357421": {
  "name": "清洲城",
  "area": "愛知県",
  "routes": [
   {
    "name": "JRから徒歩",
    "source": "https://kiyosu-kanko.org/access/",
    "scope": "天主閣付近まで",
    "steps": [
     {
      "mode": "walk",
      "from": "JR清洲駅",
      "to": "清洲城",
      "minutes": 15,
      "detail": ""
     }
    ],
    "note": "",
    "checked": "2026-12-18"
   },
   {
    "name": "名鉄から徒歩",
    "source": "https://kiyosu-kanko.org/access/",
    "scope": "天主閣付近まで",
    "steps": [
     {
      "mode": "walk",
      "from": "名鉄新清洲駅",
      "to": "清洲城",
      "minutes": 15,
      "detail": ""
     }
    ],
    "note": "",
    "checked": "2026-12-18"
   }
  ],
  "fields": {
   "remains": {
    "value": "現在の天主閣は1989年建設。五条川対岸に古城跡公園・信長を祀る碑がある。",
    "source": "https://www.city.kiyosu.aichi.jp/shisetsu_annai/kanko_shisetsu_sonota/kiyosu_koen.html",
    "note": "当時の天主が残っているわけではない。",
    "status": "sourced",
    "checked": "2026-12-18",
    "sources": [
     "https://kiyosu-kanko.org/kiyosu-castle/"
    ]
   },
   "place": {
    "value": "五条川沿いの市街地。天主閣は4階まで階段のみ。",
    "source": "https://kiyosu-kanko.org/kiyosu-castle/",
    "note": "",
    "status": "sourced",
    "checked": "2026-12-18"
   },
   "restricted": {
    "value": "暴風・特別警報時は天主閣が臨時休館。",
    "source": "https://kiyosu-kanko.org/kiyosu-castle/",
    "note": "",
    "status": "sourced",
    "checked": "2026-12-18"
   }
  },
  "service": {
   "hours": "天主閣 9:00〜16:30（正月特別時間あり）",
   "closed": "月曜（祝休日の場合は翌平日）、12/29〜31",
   "fee": "一般400円・小中学生200円",
   "source": "https://kiyosu-kanko.org/kiyosu-castle/"
  },
  "practical": [
   {
    "label": "御城印",
    "value": "清洲ふるさとのやかた（土産売店、大手橋の対岸）",
    "source": "https://kiyosu-kanko.org/yakata/",
    "note": "在庫・販売時間は当日確認。",
    "status": "sourced",
    "checked": "2026-12-18"
   },
   {
    "label": "見学順",
    "value": "天主閣の信長・清須会議・城下町の展示 → 大手橋 → 清洲古城跡公園・清洲公園。現在の模擬天主と旧城地を分けて見る。",
    "source": "https://kiyosu-kanko.org/kiyosu-castle/",
    "note": "",
    "status": "sourced",
    "checked": "2026-12-18",
    "sources": [
     "https://www.city.kiyosu.aichi.jp/shisetsu_annai/kanko_shisetsu_sonota/kiyosu_koen.html"
    ]
   }
  ]
 },
 "Q1013195": {
  "name": "長浜城",
  "area": "滋賀県",
  "routes": [
   {
    "name": "JRから徒歩",
    "source": "https://nagahama-rekihaku.jp/info/access",
    "scope": "長浜城歴史博物館まで",
    "steps": [
     {
      "mode": "walk",
      "from": "JR長浜駅",
      "to": "長浜城歴史博物館",
      "minutes": 7,
      "detail": ""
     }
    ],
    "note": "",
    "checked": "2026-12-18"
   }
  ],
  "fields": {
   "remains": {
    "value": "博物館の天守風建物は再建された展示施設。周辺の天守跡・太閤井戸（伝承）・石垣を見学できる。",
    "source": "https://nagahama-rekihaku.jp/highlight/museum",
    "note": "",
    "status": "sourced",
    "checked": "2026-12-18"
   },
   "place": {
    "value": "琵琶湖畔の城跡と博物館。平地から館内・展望台へ。",
    "source": "https://nagahama-rekihaku.jp/highlight/museum",
    "note": "",
    "status": "sourced",
    "checked": "2026-12-18"
   },
   "restricted": {
    "value": "博物館は閉館後入館不可。暴風・大雪等の警報で臨時休館あり。",
    "source": "https://nagahama-rekihaku.jp/info/open",
    "note": "公園の開放と博物館の入館は別。",
    "status": "sourced",
    "checked": "2026-12-18"
   }
  },
  "service": {
   "hours": "博物館 9:00〜17:00（入館16:30まで）",
   "closed": "月曜（祝休日は翌平日）、12/27〜1/2、展示替えなど",
   "fee": "高校生以上500円・小中学生200円",
   "source": "https://nagahama-rekihaku.jp/info/open",
   "sources": [
    "https://nagahama-rekihaku.jp/sites/default/files/2025-08/NagahamaCastleHistoryMuseum_pamphlet_ja.pdf"
   ]
  },
  "practical": [
   {
    "label": "御城印",
    "value": "博物館1階ミュージアムショップ、公式版300円。",
    "source": "https://nagahama-rekihaku.jp/news/558",
    "note": "",
    "status": "sourced",
    "checked": "2026-12-18"
   },
   {
    "label": "展示",
    "value": "3階は長浜の戦国期と秀吉・長浜城の常設展示、2階は湖北の企画展。屋上から琵琶湖を望める。",
    "source": "https://nagahama-rekihaku.jp/highlight/museum",
    "note": "",
    "status": "sourced",
    "checked": "2026-12-18"
   }
  ]
 },
 "Q10928494": {
  "name": "坂本城",
  "area": "滋賀県",
  "routes": [
   {
    "name": "路線バス＋徒歩",
    "source": "https://www.rekihaku.otsu.shiga.jp/db/jiten/data/059.html",
    "scope": "坂本城跡碑まで",
    "steps": [
     {
      "mode": "bus",
      "from": "浜大津",
      "to": "下阪本",
      "minutes": null,
      "detail": "江若バス堅田駅方面（現在の便を確認）"
     },
     {
      "mode": "walk",
      "from": "下阪本",
      "to": "坂本城跡碑",
      "minutes": 3,
      "detail": ""
     }
    ],
    "note": "",
    "checked": "2026-12-18"
   }
  ],
  "fields": {
   "remains": {
    "value": "琵琶湖に面した水城。石垣・堀の発掘遺構が確認されたが、常時見られるものではない。",
    "source": "https://www.city.otsu.lg.jp/bz/a/03/16/60747.html",
    "note": "",
    "status": "sourced",
    "checked": "2026-12-18",
    "sources": [
     "https://www.rekihaku.otsu.shiga.jp/db/jiten/data/059.html"
    ]
   },
   "place": {
    "value": "琵琶湖岸の平地。城跡碑と周辺の公園を見学する史跡。",
    "source": "https://www.rekihaku.otsu.shiga.jp/db/jiten/data/059.html",
    "note": "",
    "status": "sourced",
    "checked": "2026-12-18"
   },
   "restricted": {
    "value": "発掘調査現場は大津市が見学不可と案内。周辺の私有地にも入らない。",
    "source": "https://www.city.otsu.lg.jp/sc/c/h/iseki/60994.html",
    "note": "",
    "status": "sourced",
    "checked": "2026-12-18"
   }
  },
  "practical": [
   {
    "label": "御城印",
    "value": "販売記録：びわこ楽園ホテル井筒、KKRびわこホテル、おみやげ甘味処うえだ等。",
    "source": "https://collection.kojodan.jp/gojyoin/item/161/",
    "note": "販売記録に基づく参考。最新の営業・在庫を確認。",
    "status": "reference",
    "checked": "2026-12-18"
   },
   {
    "label": "関連資料館",
    "value": "大津市歴史博物館に坂本城の歴史事典。過去のパネル展は終了しており、常設の坂本城特設展示は未確認。",
    "source": "https://www.rekihaku.otsu.shiga.jp/db/jiten/data/059.html",
    "note": "",
    "status": "sourced",
    "checked": "2026-12-18"
   },
   {
    "label": "歴史の見方",
    "value": "1571年、光秀が延暦寺焼き討ち後に琵琶湖の水運・京都への交通を押さえるため築城。1582年焼失後に丹羽長秀が再建。",
    "source": "https://www.city.otsu.lg.jp/bz/a/03/16/60747.html",
    "note": "",
    "status": "sourced",
    "checked": "2026-12-18"
   }
  ]
 },
 "history-20261218-komaki-iwasakiyama": {
  "name": "岩崎山砦跡（小牧・長久手の戦い）",
  "area": "愛知県",
  "routes": [
   {
    "name": "巡回バス＋徒歩",
    "source": "https://www.city.komaki.aichi.jp/material/files/group/2/202308kouhoukomaki.pdf",
    "scope": "岩崎山付近まで",
    "steps": [
     {
      "mode": "bus",
      "from": "こまくる",
      "to": "岩崎郷戸西",
      "minutes": null,
      "detail": "2023年市広報の案内"
     },
     {
      "mode": "walk",
      "from": "岩崎郷戸西",
      "to": "岩崎山",
      "minutes": 4,
      "detail": "熊野神社・五枚岩付近"
     }
    ],
    "note": "市の2023年広報に基づく。現在の停留所名、便、歩行経路を確認。",
    "checked": "2026-12-18",
    "sources": [
     "https://www.city.komaki.aichi.jp/material/files/group/2/202308kouhoukomaki.pdf"
    ]
   }
  ],
  "fields": {
   "place": {
    "value": "標高54.9mの丘。中腹の熊野神社には五枚岩がある。",
    "source": "https://www.city.komaki.aichi.jp/admin/soshiki/kyoiku/bunkazai/1_1/2/bunkazai/9163.html",
    "note": "",
    "status": "sourced",
    "checked": "2026-12-18",
    "sources": [
     "https://www.city.komaki.aichi.jp/admin/event_1/events/bunkazai/2/1/13691.html"
    ]
   },
   "remains": {
    "value": "秀吉方の砦があった場所。岩崎山と五枚岩を見学し、砦そのものの現存遺構と混同しない。",
    "source": "https://www.city.komaki.aichi.jp/admin/event_1/events/bunkazai/2/1/13691.html",
    "note": "",
    "status": "sourced",
    "checked": "2026-12-18"
   },
   "restricted": {
    "value": "神社・史跡の公開範囲と歩道の状況は現地確認。",
    "source": "https://www.city.komaki.aichi.jp/admin/event_1/events/bunkazai/2/1/13691.html",
    "note": "",
    "status": "reference",
    "checked": "2026-12-18"
   }
  },
  "practical": [
   {
    "label": "小牧側の古戦場",
    "value": "小牧山城から北方にある秀吉側の砦跡。信雄・家康側の小牧山城との位置関係に注目。",
    "source": "https://www.city.komaki.aichi.jp/admin/soshiki/kyoiku/bunkazai/1_1/2/bunkazai/9163.html",
    "note": "",
    "status": "sourced",
    "checked": "2026-12-18"
   },
   {
    "label": "関連施設",
    "value": "れきしるこまきは小牧・長久手の合戦を映像・模型で紹介。2館共通200円、18歳以下無料。",
    "source": "https://www.komakiyama.com/rekishikan/",
    "note": "開館日・時間は小牧山城の案内に掲載。",
    "status": "sourced",
    "checked": "2026-12-18"
   },
   {
    "label": "御城印",
    "value": "岩崎山砦固有の御城印販売先は未確認。小牧山城の御城印とは別。",
    "source": "https://www.city.komaki.aichi.jp/admin/event_1/events/bunkazai/2/1/13691.html",
    "note": "",
    "status": "reference",
    "checked": "2026-12-18"
   }
  ]
 },
 "history-20261218-komaki-kanishimizu": {
  "name": "蟹清水砦跡（小牧・長久手の戦い）",
  "area": "愛知県",
  "fields": {
   "remains": {
    "value": "砦の土塁・堀跡は宅地開発で失われ、現在は石柱のみ。",
    "source": "https://www.city.komaki.aichi.jp/admin/soshiki/kyoiku/bunkazai/1_1/2/bunkazai/9164.html",
    "note": "",
    "status": "sourced",
    "checked": "2026-12-18"
   },
   "place": {
    "value": "小牧御殿跡の北に位置する市街地の砦跡。",
    "source": "https://www.city.komaki.aichi.jp/admin/soshiki/kyoiku/bunkazai/1_1/2/bunkazai/9164.html",
    "note": "",
    "status": "sourced",
    "checked": "2026-12-18"
   },
   "restricted": {
    "value": "住宅・駐車場等に立ち入らず、公開された場所から石柱を見学。",
    "source": "https://www.city.komaki.aichi.jp/admin/soshiki/kyoiku/bunkazai/1_1/2/bunkazai/9164.html",
    "note": "見学可能な範囲は現地確認。",
    "status": "guidance",
    "checked": "2026-12-18"
   }
  },
  "practical": [
   {
    "label": "小牧側の古戦場",
    "value": "信雄・家康側が改修した砦の一つ。小牧山城との位置関係を小牧市の両軍布陣図で確認。",
    "source": "https://www.city.komaki.aichi.jp/admin/soshiki/kyoiku/bunkazai/1_1/2/bunkazai/9164.html",
    "note": "",
    "status": "sourced",
    "checked": "2026-12-18"
   },
   {
    "label": "関連施設",
    "value": "合戦全体はれきしるこまきで展示。",
    "source": "https://www.city.komaki.aichi.jp/admin/soshiki/kyoiku/komakiyama01/1/1/1/1/riyou/53054.html",
    "note": "",
    "status": "sourced",
    "checked": "2026-12-18"
   },
   {
    "label": "御城印",
    "value": "固有の御城印販売場所は未確認。",
    "source": "https://www.city.komaki.aichi.jp/admin/soshiki/kyoiku/bunkazai/1_1/2/bunkazai/9164.html",
    "note": "",
    "status": "reference",
    "checked": "2026-12-18"
   }
  ]
 },
 "history-20261218-inuyama-hachiman": {
  "name": "八幡林古戦場（羽黒の戦い）",
  "area": "愛知県",
  "fields": {
   "remains": {
    "value": "野呂助左衛門の供養塔が残る。合戦当時の建造物とは区別。",
    "source": "https://inuyama-tabi.com/point/detail/225/",
    "note": "",
    "status": "sourced",
    "checked": "2026-12-18"
   },
   "place": {
    "value": "犬山市羽黒の古戦場跡。",
    "source": "https://inuyama-tabi.com/point/detail/225/",
    "note": "",
    "status": "sourced",
    "checked": "2026-12-18"
   },
   "restricted": {
    "value": "供養塔周辺の公開範囲・入口は当日確認。",
    "source": "https://inuyama-tabi.com/point/detail/225/",
    "note": "",
    "status": "reference",
    "checked": "2026-12-18"
   }
  },
  "practical": [
   {
    "label": "歴史の見方",
    "value": "1584年、森長可と酒井忠次らが戦ったとされる場所。犬山城と小牧山城の双方に関係する。",
    "source": "https://inuyama-tabi.com/point/detail/225/",
    "note": "",
    "status": "sourced",
    "checked": "2026-12-18"
   },
   {
    "label": "御城印",
    "value": "固有の御城印販売場所は未確認。",
    "source": "https://inuyama-tabi.com/point/detail/225/",
    "note": "",
    "status": "reference",
    "checked": "2026-12-18"
   }
  ]
 }
};

// Highlight explicitly named modes and durations without inferring mode for bare times.
function routeTextParts(value){
 const s=String(value||''),rx=/(?:徒歩|歩いて|ハイキング|登山道|登城道|路線バス|観光バス|シャトルバス|コミュニティバス|バス|市電|路面電車|ロープウェ[ーイ]|ケーブルカー|リフト|タクシー|自転車|自動車|フェリー|船|鉄道|電車)(?:で|にて|利用|乗車|経由|に乗って|の所要時間は)?\s*(?:約|およそ)?\s*(?:\d+(?:[〜～\-–]\d+)?\s*(?:時間(?:\s*\d+分)?|分)(?:程度|弱|強)?)?/g;
 const parts=[];let index=0;
 for(const m of s.matchAll(rx)){if(m.index>index)parts.push({text:s.slice(index,m.index),mode:false});parts.push({text:m[0],mode:true});index=m.index+m[0].length;}
 if(index<s.length)parts.push({text:s.slice(index),mode:false});return parts;
}


// Presentation only: the complete nine-field data and its evidence stay available.
function compactVisit(model){
 const get=k=>model.fields.find(f=>f.key===k);
 const known=k=>{const f=get(k);return f&&f.status!=='missing'&&f.status!=='not_applicable'?f:null};
 const place=known('place'),duration=known('duration'),remains=known('remains'),stamp=known('stamp'),restricted=known('restricted');
 const all=model.transit||[];
 // Prefer a recorded public transport/walking option. Do not assert that it is fastest.
 const preferred=all.find(x=>x.steps?.length&&!x.steps.some(s=>['car','taxi','bike'].includes(s.mode)))||all[0]||null;
 const alternate=all.filter(x=>x!==preferred);
 const compactTime=duration?.value.split('／')[0].trim()||'';
 const terrainText=place?.value||'';
 const noClimb=/登山(?:は|が)?(?:不要|必要ない)|山(?:を)?登る必要はない|山道(?:は|が)?(?:ない|ありません)|登山道(?:は|が)?(?:ない|ありません)/.test(terrainText);
 let terrainLabel='';
 if(place&&place.sources?.length&&/山道|登山|ハイキング|登城道/.test(terrainText)&&!noClimb)terrainLabel=/ロープウェ[ーイ]|リフト/.test(terrainText)?'ロープウェイ・登城道':'山道・登山';
 else if(place&&place.sources?.length&&/坂|急階段|石段|階段|起伏/.test(terrainText))terrainLabel='坂・階段あり';
 else if(place&&place.sources?.length&&/建物見学|屋内見学|御殿の見学|館内見学|資料を扱う施設/.test(terrainText))terrainLabel='建物・展示の見学';
 else if(place&&place.sources?.length&&/市街地|平地|平坦|公園|街歩き/.test(terrainText))terrainLabel='街歩き・散策';
 else if(place&&/^(?:山城|平城|平山城|城跡|館跡|古戦場|史跡|古代城柵)$/.test(terrainText))terrainLabel=terrainText;
 const firstLine=f=>f?.value.split('\n')[0].trim()||'';
 const shortRemains=firstLine(remains),shortStamp=firstLine(stamp);
 const details=['equipment','stamp','school','place','duration','remains','restricted'].map(known).filter(Boolean);
 return {preferred,alternate,terrainLabel,compactTime,remains:shortRemains.length<=100?shortRemains:'',stamp:shortStamp.length<=80?shortStamp:'',stampOther:!!stamp&&stamp.value.includes('\n'),urgent:restricted?.status==='sourced'?restricted:null,uncertainPublic:!restricted,details,station:known('station'),restricted};
}


const BEAR_RANGE='https://www.env.go.jp/nature/nationalparks/about/bear/';
const BEAR_NOTICES='https://www.env.go.jp/nature/choju/effort/effort12/kuma-info-citizen.html';
const BEAR_EU='https://environment.ec.europa.eu/topics/nature-and-biodiversity/habitats-directive/large-carnivores/large-carnivore-populations-across-europe_en';
const BEAR_REPORTS=[
 {area:'東京都',names:['八王子城','八王子城跡'],status:'reported',label:'城内のクマ目撃報告あり',text:'2026年5月30日に御主殿の滝付近でクマとみられる動物の目撃報告。5月31日の鳴き声は獣種不明。市が注意喚起。',sources:['https://www.city.hachioji.tokyo.jp/kurashi/sangyo/004/jyugai/p037505.html','https://www.city.hachioji.tokyo.jp/kurashi/kyoiku/005/bunkazaikanrenshisetsu/p005201.html','https://www.city.hachioji.tokyo.jp/kurashi/sangyo/004/jyugai/p034133.html']},
 {area:'秋田県',names:['角館城','角館城跡','角館城址','古城山','古城山公園','角館城址 古城山（ふるしろやま）'],status:'closure_notice',label:'クマ出没による立入禁止案内あり',text:'仙北市は2026年5月15日から古城山公園全域を当面の間立入禁止と案内。観光協会にも同じ案内あり。解除を公式に確認できるまで入らないでください。',sources:['https://www.city.semboku.akita.jp/news_topics/whatsnew.php?id=4988','https://tazawako-kakunodate.com/spots/14757/']},
 {area:'秋田県',names:['秋田城','秋田城跡','秋田城跡歴史資料館'],status:'management_notice',label:'クマ目撃情報に伴う対応案内あり',text:'秋田市が資料館・史跡公園のクマ対応を掲載。個別の目撃日時・場所はこの案内からは確定できません。公開・ガイド・押印の最新情報を確認してください。',sources:['https://www.city.akita.lg.jp/kanko/kanrenshisetsu/1003616/index.html','https://www.city.akita.lg.jp/bosai-kinkyu/1048862/1048887.html']}
];
// Independent dated observation index, never a prediction of absence.
const BEAR_FEED='https://raw.githubusercontent.com/NotBluetooth/castle-map-300/castle-bear-data-v1/bear-data.json',BEAR_DAY=86400000;
let bearFeed=null,bearLoad=null,bearLastTry=0;
function bearDate(s){return typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(Date.parse(s)).toISOString().slice(0,10)===s;}
function bearSource(s){try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&(u.hostname.endsWith('.lg.jp')||u.hostname.endsWith('.go.jp')||u.hostname==='yamaguchi-opendata.jp');}catch{return false;}}
function validBearFeed(j,now=Date.now()){
 if(!j||j.schema!==1||!bearDate(j.generated)||Date.parse(j.generated)>now+BEAR_DAY||!j.areas||typeof j.areas!=='object'||Object.keys(j.areas).length>47)return false;
 let count=0;for(const [area,x] of Object.entries(j.areas)){if(!/^(?:北海道|東京都|大阪府|京都府|.{1,4}県)$/.test(area)||!x||!bearDate(x.checked)||Date.parse(x.checked)>now+BEAR_DAY||!bearDate(x.latest)||Date.parse(x.latest)>now+BEAR_DAY||typeof x.name!=='string'||x.name.length>160||!bearSource(x.source)||!Array.isArray(x.points)||x.points.length>25000)return false;for(const p of x.points){if(!Array.isArray(p)||p.length!==3||!Number.isInteger(p[0])||p[0]<24000||p[0]>46000||!Number.isInteger(p[1])||p[1]<122000||p[1]>150000||!bearDate(p[2])||p[2]>x.latest)return false;}count+=x.points.length;}return count<=65000;
}
function setBearFeed(j,now=Date.now()){if(!validBearFeed(j,now))return false;bearFeed=j;return true;}
function localBearReport(c,now=Date.now()){
 const areas=bearFeed?.areas||{},a=areas[c.area];if(!Number.isFinite(c.lat)||!Number.isFinite(c.lon)||c.group===3||c.region==='eu')return null;
 let latest='',nearest=Infinity,hitArea=null;const lonFactor=111.2*Math.cos(c.lat*Math.PI/180);
 for(const area of Object.values(areas))for(const [y,x,date] of area.points){const age=(now-Date.parse(date))/BEAR_DAY;if(age>366||age< -1||Math.abs(y/1000-c.lat)>0.06)continue;const km=Math.hypot((y/1000-c.lat)*111.2,(x/1000-c.lon)*lonFactor);if(km<=5.1){if(date>latest||(date===latest&&km<nearest)){latest=date;nearest=km;hitArea=area;}}}
 const source=hitArea||a;if(!source)return null;
 const base={checked:source.checked,sources:[source.source,BEAR_NOTICES],sourceName:source.name,sourceLatest:source.latest,siteConfirmed:false};
 if(latest){const recent=(now-Date.parse(latest))/BEAR_DAY<=90;return {...base,status:recent?'reported':'historical_report',label:recent?'周辺にクマ関連報告あり（90日以内）':'過去1年のクマ関連報告あり',text:'代表地点から約5km圏・最終報告 '+latest+'（約'+nearest.toFixed(1)+'km）',latest};}
 if(now-Date.parse(a.checked)<=45*BEAR_DAY&&now-Date.parse(a.latest)<=45*BEAR_DAY)return {...base,status:'no_record',label:'収録データに近隣報告なし',text:'約5km圏の公開収録分に該当なし。未収録の情報は判定できません。'};
 return {...base,status:'regional',label:'最新情報未確認',text:'収録情報の最新日 '+a.latest};
}
// Distribution and observation are separate. Missing coverage is not a sighting.
const BEAR_TOKYO='https://www.kankyo.metro.tokyo.lg.jp/nature/animals_plants/bear/tokyos';
const BEAR_TOKYO_WITNESS='https://www.kankyo.metro.tokyo.lg.jp/nature/animals_plants/bear/witness';
const BEAR_CHIBA='https://crd.ndl.go.jp/reference/detail?page=ref_view&id=1000383037';
const BEAR_KANAGAWA='https://www.pref.kanagawa.jp/docs/t4i/cnt/f3813/index.html';
function bearDistribution(c){
 const area=String(c.area||''),name=String(c.name||''),address=String(c.address||'');
 if(area==='千葉県')return {status:'outside_regular_range',label:'通常の生息域外',text:'市川市中央図書館の調査では県内のクマ生息記録なし。新しい個別報告があれば優先します。',sources:[BEAR_CHIBA]};
 if(area==='東京都'){
  const wards=/(?:千代田|中央|港|新宿|文京|台東|墨田|江東|品川|目黒|大田|世田谷|渋谷|中野|杉並|豊島|北|荒川|板橋|練馬|足立|葛飾|江戸川)区/;
  if(wards.test(address)||/^(?:江戸城(?:跡|址)?|皇居|品川台場|第三台場)$/.test(name)||(Number.isFinite(c.lat)&&Number.isFinite(c.lon)&&c.lat>=35.52&&c.lat<=35.84&&c.lon>=139.63&&c.lon<=139.94))return {status:'outside_regular_range',label:'主な生息域外（都心・東部）',text:'都の生息地は多摩地域の森林。地点別の出没警告ではありません。',sources:[BEAR_TOKYO,BEAR_TOKYO_WITNESS]};
  if(/奥多摩町|檜原村|青梅市|あきる野市|八王子市|日の出町/.test(address))return {status:'habitat_region',label:'生息地域を含む自治体',text:'都が森林での生息を確認。城内・近隣の目撃情報とは別です。',sources:[BEAR_TOKYO,BEAR_TOKYO_WITNESS],guidance:'山道では現地の出没・通行情報を確認してください。'};
  return {status:'regional',label:'地点別報告未確認',text:'東京都の山間部の生息情報をこの地点の警告として扱いません。',sources:[BEAR_TOKYO,BEAR_TOKYO_WITNESS]};
 }
 if(area==='神奈川県')return {status:'regional',label:'地点別報告未確認',text:'県の主な生息地は丹沢山地。県全域の出没警告ではありません。',sources:[BEAR_KANAGAWA]};
 if(/^(福岡県|佐賀県|長崎県|熊本県|大分県|宮崎県|鹿児島県|沖縄県)$/.test(area))return {status:'outside_regular_range',label:'通常の生息域外',text:'環境省の国内分布説明。新しい個別報告があれば優先します。',sources:[BEAR_RANGE]};
 return null;
}
function bearStatus(c={},terrain=''){
 const area=String(c.area||''),eu=c.group===3||c.region==='eu',name=String(c.name||'').trim();
 const base={siteConfirmed:false,checked:null,sources:[BEAR_NOTICES,BEAR_RANGE],guidance:''};
 const caution='山道では現地の出没情報・立入規制を確認してください。';
 const hit=!eu&&BEAR_REPORTS.find(x=>x.area===area&&x.names.includes(name)),local=!eu&&localBearReport(c);
 if(hit&&hit.status==='closure_notice')return {...base,...hit,label:'立入禁止案内あり（解除要確認）',siteConfirmed:true,guidance:caution,sources:[...hit.sources,BEAR_NOTICES]};
 if(local&&local.status==='reported')return {...base,...local,guidance:caution};
 if(hit)return {...base,...hit,label:hit.status==='reported'?'過去に出没報告あり':'クマ対応案内あり',siteConfirmed:true,guidance:caution,sources:[...hit.sources,BEAR_NOTICES]};
 if(eu)return {...base,status:'regional',label:'地点別報告未確認',text:'欧州の分布資料。',sources:[BEAR_EU]};
 if(local?.status==='historical_report'||local?.status==='no_record')return {...base,...local};
 const distribution=bearDistribution(c);if(distribution)return {...base,...distribution};
 if(local)return {...base,...local,label:'最新の地点別報告未確認',text:local.text+'。出没報告があるという意味ではありません。'};
 if(/^(北海道|東京都|大阪府|京都府|.{1,4}県)$/.test(area))return {...base,status:'regional',label:'地点別報告未確認',text:'地点別の収録情報なし。出没報告があるという意味ではありません。'};
 return {...base,status:'unknown',label:'地点別報告未確認',text:'個別情報不足。'};
}
async function syncBearReports({manual=false,visible=false,signal}={}){
 if(typeof window==='undefined')return {ok:false,status:'端末外'};
 if(bearLoad)return bearLoad;
 const c=navigator.connection||navigator.mozConnection||navigator.webkitConnection;
 if(navigator.onLine===false||c?.saveData||(!visible&&!manual&&(c?.type==='cellular'||['slow-2g','2g'].includes(c?.effectiveType)||document.hidden||window.CASTLE_INFO_SYNC?.policy(document.getElementById('info-sync-mode')?.value||'auto',navigator.onLine,c)!=='allow'))||(visible&&document.hidden))return {ok:false,status:'熊情報：保存済みを使用'};
 if(!manual&&Date.now()-bearLastTry<(visible?300000:3600000))return {ok:!!bearFeed,status:'熊情報：前回の取得結果を使用'};
 bearLastTry=Date.now();const ctrl=new AbortController(),abort=()=>ctrl.abort(),timer=setTimeout(abort,25000);if(signal?.aborted)abort();else signal?.addEventListener('abort',abort,{once:true});
 bearLoad=(async()=>{try{const r=await fetch(BEAR_FEED,{cache:'no-store',credentials:'omit',redirect:'error',signal:ctrl.signal});if(!r.ok||Number(r.headers.get('content-length'))>4000000)throw Error('HTTP '+r.status);const raw=await r.text();if(raw.length>4000000)throw Error('配信サイズ超過');const j=JSON.parse(raw);if(signal?.aborted||bearFeed&&j?.generated<bearFeed.generated||!setBearFeed(j))throw Error('無効または古い観測データ');
 try{const store=await caches.open('castle-bear-reports-v1');await store.put(BEAR_FEED,new Response(raw,{headers:{'Content-Type':'application/json'}}));}catch{}
 window.dispatchEvent(new Event('castle-bear-data'));return {ok:true,status:'熊情報：'+Object.keys(j.areas).length+'都道府県・'+Object.values(j.areas).reduce((n,x)=>n+x.points.length,0)+'観測区画を更新'};
 }catch(e){return {ok:false,status:'熊情報：取得できず、保存済みを維持'};}finally{clearTimeout(timer);signal?.removeEventListener('abort',abort);}})();
 try{return await bearLoad;}finally{bearLoad=null;}
}
async function startBearSync(){
 if(typeof window==='undefined')return;
 try{const r=await (await caches.open('castle-bear-reports-v1')).match(BEAR_FEED);if(r&&setBearFeed(await r.json()))window.dispatchEvent(new Event('castle-bear-data'));}catch{}
 const sync=()=>syncBearReports().catch(()=>{});window.addEventListener('online',sync);document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync();});document.getElementById('info-sync-mode')?.addEventListener('change',sync);(navigator.connection||navigator.mozConnection||navigator.webkitConnection)?.addEventListener?.('change',sync);setInterval(sync,3600000);sync();
}

function makeVisitGuide(input){
 const c=input.site||{},a=input.addition||{},d=input.research||{},b=input.audit||{},legacy=input.legacy||{},story=input.story||{},facility=!!input.facility,now=input.today||'';
 const fields=[],valid=v=>typeof v==='string'&&v.trim()&&!/^(未確認|未調査|未収録|不明|要確認|調査中)(?:$|[（(。・])/.test(v.trim()),src=v=>typeof v==='string'&&/^https:\/\/[^ \s]+$/.test(v),tidy=v=>String(v||'').trim(),unique=x=>[...new Set(x.filter(src))];
 const labels={remains:'現存状況',station:'最寄駅からの時間',access:'アクセス',duration:'現地見学の所要時間',restricted:'立入禁止・公開範囲',equipment:'装備・服装',place:'どんな場所？',stamp:'スタンプ設置場所',school:'教科書との関連'};
 const queries={remains:'現存 遺構 復元 公式',station:'最寄駅 徒歩 バス 所要時間 公式',access:'交通アクセス 登城口 公式',duration:'見学 所要時間 モデルコース 公式',restricted:'立入禁止 非公開 通行止め 公式',equipment:'服装 登山道 装備 注意 公式',place:'見学路 地形 園内案内 公式',stamp:'スタンプ 設置場所 公式',school:'歴史 関連 史料 公式'};
 function add(key,value,status,sources=[],note='',checked=''){
  const u=unique(sources);
  if(status==='sourced'&&!u.length)status='reference';
  fields.push({key,label:labels[key],value:tidy(value),status,sources:u,note:tidy(note),checked:tidy(checked),query:queries[key]});
 }
 const bf=k=>b.fields?.[k]||{},r=input.route||{},rawRoute=valid(bf('access').value)?bf('access').value:valid(r.route)?r.route:facility&&valid(c.access)?c.access:'',routeSource=bf('access').source||r.source||(facility?c.accessSource:a.accessSource||d.accessSource),terrain=valid(bf('walk').value)?bf('walk').value:valid(a.terrain)?a.terrain:valid(d.terrain)?d.terrain:facility&&valid(c.terrain)?c.terrain:'',terrainSource=bf('walk').source||a.terrainSource||d.terrainSource||(facility?c.terrainSource:'');
 const history=(input.history||[]).filter(x=>x.confirmed&&src(x.source)&&valid(x.body));
 const visibleText=history.flatMap(x=>String(x.body).split(/(?<=。)|\n/).map(t=>({text:t.trim(),source:x.source}))).filter(x=>/現存|復元|復興|模擬天守|遺構[^。]{0,22}残|石垣[^。]{0,15}残|土塁[^。]{0,15}残|天守[^。]{0,15}(?:焼失|現存しない)/.test(x.text)).slice(0,2);
 const statusText=[a.visitStatus,bf('public').value,facility?c.status:'',facility?c.relation:''].filter(valid);
 const terrainKnown=!!terrain&&src(terrainSource),terrainGeneral=terrain||'';
 const scope=({trailhead_only:'登山口付近まで',entry_only:'入口まで',museum_origin:'資料館起点',museum_only:'資料館まで',taxi_only:'タクシーのみ',car_only:'自動車のみ',booking_only:'予約・催行条件あり',car_trailhead:'駐車場起点'})[a.routeScope]||'';
 const rem=legacy.history;
 if(valid(rem?.remains)&&src(rem.source))add('remains',rem.remains,'sourced',[rem.source],'現存建造物と復元・整備された部分を区別。');
 else if(visibleText.length)add('remains',visibleText.map(x=>x.text).join('\n'),'reference',visibleText.map(x=>x.source),'歴史資料に明記された内容。最新の保存・公開状況は別途確認。');
 else if(!facility&&valid(a.highlights))add('remains',a.highlights,'reference',[a.highlightsSource||a.historySource],'見どころの収録資料。現存・復元の内訳は未確認。');
 else if(valid(bf('learning').value)&&src(bf('learning').source)&&/現存|復元|遺構|石垣|土塁|空堀|水堀|曲輪|天守|御殿|古墳|門|建造物/.test(bf('learning').value))add('remains',bf('learning').value,'reference',[bf('learning').source],'収録済みの見どころ。現存・復元の区分は個別資料で確認。',b.checked);
 else add('remains','現存建造物・遺構・復元の区分は未確認。','missing');
 const routes=[{value:rawRoute,source:routeSource},{value:a.route,source:a.accessSource},{value:d.route,source:d.accessSource},{value:c.access,source:c.accessSource}].filter(x=>valid(x.value)&&src(x.source));
 const stationRoute=routes.find(x=>/駅|station/i.test(x.value)&&/\d+\s*(?:分|時間|min|hour)/i.test(x.value));
 const stationDirect=stationRoute&&/(?:駅(?:[東西南北]口)?(?:から|より)|station[^。]{0,10}(?:from|walk))[^。、;\n]{0,14}(?:徒歩|walk)[^。、;\n]{0,12}\d+\s*(?:分|min)/i.test(stationRoute.value)&&!/バス|タクシー|乗車|車で|ロープウェ|市電|bus|taxi/i.test(stationRoute.value);
 const candidate=b.station&&valid(b.station.name)&&Number.isFinite(b.station.km)?b.station:null;
 const nearNote=candidate?'地理上の駅候補：'+candidate.name+'（直線約'+candidate.km+' km）。入口・道路経路・利用可能な駅とは限りません。':'最寄り駅そのものは未確認。';
 if(stationRoute)add('station',stationRoute.value,'reference',[stationRoute.source,candidate?.source],(stationDirect?'掲載駅からの徒歩案内。':'駅起点の経路または区間時間。全区間の所要時間は別途確認。')+(scope?' 確認範囲：'+scope+'。':'')+' '+nearNote,b.checked);
 else if(candidate)add('station',candidate.name+'（直線約'+candidate.km+' km）','reference',[candidate.source],'徒歩時間・バス経路は未確認。直線距離から時間を推定しません。');
 else add('station','最寄り駅・駅からの所要時間は未確認。','missing');
 if(rawRoute)add('access',[...new Set([rawRoute,...routes.map(x=>x.value)])].slice(0,3).join('\n'),src(routeSource)?'sourced':'reference',[routeSource,...routes.map(x=>x.source)],scope?'確認範囲：'+scope+'。その先の経路は未確認。':'掲載された経路。往復の運行時刻・入口は別に確認。',b.checked);
 else add('access','個別の交通案内は未収録。','missing',[],'地図のピンは入口を保証しません。');
 const durCandidates=[{value:a.visitDuration,source:a.visitDurationSource},{value:d.visitDuration,source:d.visitDurationSource},{value:c.visitDuration,source:c.visitDurationSource}].filter(x=>valid(x.value)&&src(x.source));
 if(durCandidates.length)add('duration',durCandidates[0].value,'sourced',[durCandidates[0].source],'移動・待ち時間とは別。');
 else {const memo=[{value:a.terrain,source:a.terrainSource||a.accessSource},{value:d.terrain,source:d.terrainSource||d.accessSource},{value:bf('walk').value,source:bf('walk').source}].filter(x=>valid(x.value)&&src(x.source)).flatMap(x=>x.value.split(/(?<=。)|\n/).map(t=>({text:t.trim(),source:x.source}))).find(x=>/(?:見学|拝観|散策|周遊)(?:時間|の目安|目安|コース)?(?:は|約|およそ|：|:|に)?\s*\d+(?:[〜～\-–]\d+)?\s*(?:分|時間)|(?:見学|拝観|散策|周遊)(?:時間|の目安|目安|コース).{0,12}\d+(?:[〜～\-–]\d+)?\s*(?:分|時間)/.test(x.text)&&!/駅|登山口|駐車場|バス停|停留所/.test(x.text));
 if(memo)add('duration',memo.text,'reference',[memo.source],'収録済みの案内メモ。所要時間の原文・対象範囲は再確認。');
 else {const v=input.review?.reason||'',u=input.review?.source;if(src(u)&&/(?:見学|散策|周遊)(?:時間|コース)[^。]{0,35}(?:\d+分|\d+時間)|\d+(?:[〜～-]\d+)?時間の(?:見学|散策|周遊)コース/.test(v))add('duration',v,'reference',[u],'収録案内のモデルコース。移動時間とは区別。',input.review?.checked);else add('duration','見学時間は未確認。','missing',[],'交通時間を見学時間として転用しません。');}}
 const restrictRx=/立入禁止|立ち入り禁止|立入り禁止|立ち入らない|立入制限|通行止め|通行禁止|非公開|見学不可|閉鎖|私有地|臨時休館|長期休館|改修休館|全面休館|臨時休園|公開停止|上陸不可|規制区域|区間が規制|方面が規制|公開制限|立ち入りでき/;
 const restrictions=[{value:a.visitStatus,source:a.visitStatusSource,checked:a.checked},{value:bf('public').value,source:bf('public').source,checked:b.checked},...(facility?[{value:c.status,source:c.official,checked:c.checked},{value:c.relation,source:c.official,checked:c.checked}]:[])].filter(x=>valid(x.value)&&src(x.source)&&restrictRx.test(x.value));
 for(const t of [...(facility?c.temporary||[]:d.temporary||[]),...(facility?[]:a.temporary||[])])if(['closure','restriction'].includes(t.kind)&&now&&typeof t.start==='string'&&typeof t.end==='string'&&t.start<=now&&now<=t.end&&valid(t.text)&&src(t.source))restrictions.push({value:t.text,source:t.source,checked:facility?c.checked:d.checked||a.checked});
 if(restrictions.length)add('restricted',[...new Set(restrictions.map(x=>x.value))].join('\n'),'sourced',restrictions.map(x=>x.source),'収録されている規制のみ。これ以外が立入可能という意味ではありません。',restrictions[0].checked);
 else if(statusText.some(v=>/公開|開館|見学|開園/.test(v))&&src(bf('public').source))add('restricted',bf('public').value||'公開の案内あり','reference',[bf('public').source],'公開区域以外の制限・私有地の範囲は未確認。',b.checked);
 else add('restricted','立入可否・禁止区域は未確認。','missing',[],'柵の先・私有地・工事区域には入らず、現地掲示と管理者の案内を優先。');
 const rough=/獣道|藪漕ぎ|登山道|山道|滑落|崩落|急斜面|登山靴|登山装備|未整備/.test(terrainGeneral)&&!/登山装備(?:は|が)?(?:不要|必要ない)|山道(?:は|が)?(?:ない|ありません)|登山道(?:は|が)?(?:ない|ありません)/.test(terrainGeneral),slope=/坂|階段|石段|起伏|斜面/.test(terrainGeneral),walk=/平地|市街地|舗装|公園|整備された園路|平坦/.test(terrainGeneral);
 if(terrainKnown&&rough)add('equipment','滑りにくい靴・長ズボン・飲料。登山道の状態によって登山靴等を準備。','guidance',[terrainSource],'収録地形からの一般的な準備案。個別に必須の装備は公式案内を優先。');
 else if(terrainKnown&&(slope||walk))add('equipment','歩きやすい靴・動きやすい服装。天候に合わせた対策。','guidance',[terrainSource],'収録地形に基づく一般的な準備案。');
 else add('equipment','歩きやすい靴を基本に、現地の地形・天候・装備条件を事前確認。','guidance',[],'個別の装備条件は未確認。登山装備が不要とは判断していません。');
 if(terrainKnown)add('place',(rough?'山道・登山を含む可能性':slope?'坂・階段・起伏のある見学':walk?'街歩き・整備された場所の見学':'個別の地形・見学環境')+'：'+terrain,'sourced',[terrainSource],'収録案内の範囲に限る。',b.checked);
 else if(terrain)add('place',terrain,'reference',[],'地形の出典未確認。実際に登山が必要かは判断できません。');
 else if(valid(a.kind||c.kind))add('place',a.kind||c.kind,'reference',[],'史跡の分類。実際の歩行路・登山の必要性・公開条件は未確認。');
 else if(facility&&/博物館|資料館|史料館|記念館|歴史館|展示館/.test(c.name||'')&&c.verification!=='directory'&&src(c.official))add('place','展示・資料を扱う施設','reference',[c.official],'館内見学の可否・地形は別途確認。');
 else add('place','現地の種類・歩行環境を確認できていません。','missing');
 const stamps=(legacy.fields||[]).filter(x=>Array.isArray(x)&&x[0]==='stamp'&&valid(x[1])&&src(x[3]));
 if(stamps.length)add('stamp',stamps.map(x=>x[1]+(valid(x[2])?'（'+x[2]+'）':'')).join('\n'),'sourced',stamps.map(x=>x[3]),'設置場所・利用条件は変更される場合があります。','2026-12-03');
 else if(!facility&&(c.group===1||c.group===2))add('stamp','公式スタンプの設置場所は未収録。','missing',[],'日本城郭協会または管理施設の公式案内で確認。');
 else add('stamp','独自・公式スタンプの設置有無は未確認。','missing');
 const words=['縄文時代','弥生時代','古墳時代','大化の改新','律令','平城京','平安京','遣唐使','摂関政治','院政','鎌倉時代','鎌倉幕府','足利氏','北条氏','承久の乱','元寇','建武の新政','室町時代','室町幕府','南北朝','応仁の乱','戦国時代','戦国大名','戦国期','織田信長','豊臣秀吉','徳川家康','安土城','小田原攻め','関ヶ原の戦い','大坂の陣','江戸時代','江戸幕府','参勤交代','鎖国','開国','黒船','幕末','明治維新','明治時代','戊辰戦争','箱館戦争','廃藩置県','日清戦争','日露戦争','第一次世界大戦','第二次世界大戦','大日本帝国憲法','世界遺産','ローマ帝国','十字軍','百年戦争','宗教改革','フランス革命'];
 const material=history.map(x=>({text:x.body,source:x.source}));if(!story.metadata&&!story.unconfirmed&&valid(story.text)&&src(story.sources?.[0]?.[1]))material.unshift({text:story.text,source:story.sources[0][1]});
 const hits=words.map(w=>({w,items:material.filter(x=>x.text.includes(w))})).filter(x=>x.items.length).slice(0,6);
 if(hits.length)add('school',hits.map(x=>x.w).join('・'),'reference',hits.flatMap(x=>x.items.map(t=>t.source)),'個別史料に明記された学習関連語。教科書の掲載有無・ページ・学年を確認したものではありません。');
 else add('school','教科書に関連づけられる個別史料の確認が必要。','missing',[],'一般的な時代名だけで特定の事件との関係を断定しません。');
 // Explicitly researched facts override automatic summaries, never silently inferred.
 const matchEntry=e=>e?.name===c.name&&e?.area===c.area;
 const prior=VISIT_VERIFIED[String(c.id)],priorityEntry=VISIT_PRIORITY[String(c.id)],priority=matchEntry(priorityEntry)?priorityEntry:null;
 const existing=!facility&&matchEntry(prior)?prior:null;
 const curated=priority||existing?{...existing,...priority,fields:{...existing?.fields,...priority?.fields}}:null;
 const authored={...(d.visitGuide||{}),...(a.visitGuide||{}),...(curated?.fields||{}),...(c.visitGuide||{})};
 for(let i=0;i<fields.length;i++){
  const f=fields[i],v=authored[f.key];
  if(!v||!valid(v.value)||!src(v.source)||!['sourced','reference','guidance','not_applicable'].includes(v.status)||!/^20\d\d-\d\d-\d\d$/.test(v.checked||'')||(v.validUntil&&now&&v.validUntil<now))continue;
  if(f.key==='restricted'&&v.status==='not_applicable')continue;
  fields[i]={...f,value:tidy(v.value),status:v.status,sources:unique([v.source,...(Array.isArray(v.sources)?v.sources:[])]),note:tidy(v.note),checked:v.checked};
 }

 const modeNames={walk:'徒歩',hike:'登山・山道',bus:'バス',tram:'路面電車',train:'鉄道',taxi:'タクシー',car:'車',bike:'自転車',boat:'船',lift:'ロープウェイ・リフト'};
 const modesFor=s=>{const modes=[];for(const [key,re] of [['bus',/バス|bus/i],['tram',/市電|路面電車|tram/i],['train',/電車|鉄道|train/i],['taxi',/タクシー|taxi/i],['car',/自動車|自家用車|車で|car\b/i],['bike',/自転車|bicycle/i],['boat',/船|フェリー|ferry/i],['lift',/ロープウェ[ーイ]|ケーブルカー|リフト|cable car/i],['hike',/登山道|ハイキング|山道/],['walk',/徒歩|歩いて|walk/i]])if(re.test(s))modes.push(modeNames[key]);return modes;};
 const authoredRoutes=Array.isArray(c.visitRoutes)?c.visitRoutes:Array.isArray(a.visitRoutes)?a.visitRoutes:Array.isArray(d.visitRoutes)?d.visitRoutes:null;
 const structured=(curated?.routes?.length?curated.routes:authoredRoutes||[]).filter(x=>valid(x.name)&&src(x.source)&&Array.isArray(x.steps)&&x.steps.length&&x.steps.every(s=>modeNames[s.mode]&&valid(s.from)&&valid(s.to)&&(s.minutes==null||Number.isFinite(s.minutes)&&s.minutes>=0)&&(s.minutesMax==null||Number.isFinite(s.minutes)&&Number.isFinite(s.minutesMax)&&s.minutesMax>=s.minutes))&&(!x.validUntil||!now||now<=x.validUntil));
 const transit=structured.length?structured.map(x=>({...x,steps:x.steps.map(s=>({...s,label:modeNames[s.mode]})),total:!x.noTotal&&x.steps.every(s=>Number.isFinite(s.minutes))?x.steps.reduce((n,s)=>n+s.minutes,0):null,totalMax:!x.noTotal&&x.steps.every(s=>Number.isFinite(s.minutes))?x.steps.reduce((n,s)=>n+(s.minutesMax??s.minutes),0):null})):routes.filter((x,i,arr)=>arr.findIndex(y=>y.value===x.value)===i).slice(0,3).map(x=>({name:modesFor(x.value).join('・')||'公式交通案内',source:x.source,text:x.value,scope:scope||'掲載された経路・区間',steps:[],total:null}));
 if(structured.length){const first=transit[0],textRoute=x=>x.steps.map(s=>s.from+' → '+s.to+'（'+s.label+(Number.isFinite(s.minutes)?' 約'+s.minutes+(s.minutesMax!=null&&s.minutesMax!==s.minutes?'〜'+s.minutesMax:'')+'分':'')+'）').join(' / ')+(x.total!==null?'　合計約'+x.total+(x.totalMax!=null&&x.totalMax!==x.total?'〜'+x.totalMax:'')+'分（待ち時間別）':'')+'｜'+x.scope;
 const s=fields.find(f=>f.key==='station'),ac=fields.find(f=>f.key==='access');
 Object.assign(s,{value:textRoute(first),status:'sourced',sources:unique([first.source,...(first.sources||[])]),note:'経路の終点を明記。',checked:first.checked||(existing?'2026-12-09':'')});
 Object.assign(ac,{value:transit.map(x=>x.name+'：'+textRoute(x)).join('\n'),status:'sourced',sources:unique(transit.flatMap(x=>[x.source,...(x.sources||[])])),note:'待ち時間・混雑時間は含まない。',checked:first.checked||(existing?'2026-12-09':'')});}

 const practical=(priority?.practical||[]).filter(x=>valid(x.value)&&src(x.source)).map(x=>({...x,sources:unique([x.source,...(x.sources||[])])}));
 const service=priority?.service&&src(priority.service.source)?{...priority.service,sources:unique([priority.service.source,...(priority.service.sources||[])])}:null;
 return {id:String(c.id??''),name:tidy(c.name),area:tidy(c.area),bear:bearStatus(c,terrainGeneral),fields,transit,practical,service,priority:!!priority,coverage:{sourced:fields.filter(f=>f.status==='sourced').length,reference:fields.filter(f=>f.status==='reference').length,guidance:fields.filter(f=>f.status==='guidance').length,missing:fields.filter(f=>f.status==='missing').length,notApplicable:fields.filter(f=>f.status==='not_applicable').length}};
}
if(typeof window!=='undefined')window.CASTLE_VISIT_GUIDE={build:makeVisitGuide,routeTextParts,compactVisit,bearStatus,validBearFeed,setBearFeed,localBearReport,startBearSync,syncBearReports};
if(typeof module!=='undefined'&&module.exports)module.exports={build:makeVisitGuide,routeTextParts,compactVisit,bearStatus,validBearFeed,setBearFeed,localBearReport,startBearSync,syncBearReports};
