"""Compact machine-read candidates, not verified facts or copied descriptions."""
import re
import unicodedata

LABELS = {
    'history': r'築城|沿革|城の歴史|城郭の歴史|history',
    'remains': r'遺構|石垣|櫓|見どころ|見所|城内案内|remains',
    'museum': r'資料館|博物館|展示|museum|exhibit',
    'visit': r'利用案内|開館|営業時間|入館|料金|休館|opening hours|admission',
    'access': r'アクセス|交通|登城口|登山口|登城|徒歩|access|directions',
    'stamp': r'御城印|登城記念|100名城スタンプ|城郭符',
    'safety': r'通行止め|立入禁止|冬季|積雪|凍結|閉鎖|closure|winter',
}
def norm(s):
    return re.sub(r'[^\w]','',unicodedata.normalize('NFKC',str(s or '')).casefold())


def route_segments(blocks):
    out=[]
    origin=r'(?P<origin>登城口|登山口|駅(?:北口|南口|東口|西口)?|バス停|停留所)'
    target=r'(?P<target>登城口|登山口|本丸|山頂|天守(?:閣)?|城跡|城址|城門|大手門|資料館|博物館)'
    minutes=r'(?:徒歩|歩いて|登山|登城)\s*約?\s*(?P<lo>\d{1,3})(?:\s*[〜～~\-–]\s*(?P<hi>\d{1,3}))?\s*分'
    # Both endpoints must occur in the same short clause. Do not infer a destination
    # from the page title, or treat a museum or trailhead as the castle itself.
    pat=re.compile(origin+r'\s*(?:から|より|→)\s*[^。;；、,\n]{0,18}?'+target+r'\s*(?:まで|へ|に)\s*(?:は)?\s*'+minutes)
    pat2=re.compile(origin+r'\s*(?:から|より|→)\s*'+minutes+r'\s*(?:で|、|\s)\s*[^。;；、,\n]{0,18}?'+target)
    for block in blocks:
        for clause in re.split(r'[。；;\n]',block):
            for patx in (pat,pat2):
                for m in patx.finditer(clause):
                    a,b=int(m['lo']),int(m['hi'] or m['lo'])
                    if not 0<=a<=b<=300:continue
                    o=m['origin'];t=m['target']
                    start='trailhead' if o in ('登城口','登山口') else 'bus' if o in ('バス停','停留所') else 'station'
                    end='trailhead' if t in ('登城口','登山口') else 'summit' if t in ('本丸','山頂','天守','天守閣') else 'museum' if t in ('資料館','博物館') else 'castle'
                    x={'from':start,'to':end,'minutes':a,'maxMinutes':b}
                    if x not in out:out.append(x)
    return out[:10]

def extract(page, final, local_candidate):
    """Return bounded numeric/keyword tokens and same-domain link titles."""
    page.flush()
    title=' '.join(' '.join(page.title).split())[:240]
    values=[]
    def add(kind,value):
        x={'kind':kind,'value':value}
        if x not in values and sum(z['kind']==kind for z in values)<5:values.append(x)
    blocks=[unicodedata.normalize('NFKC',x) for x in page.blocks]
    for i,b in enumerate(blocks):
        # A short header and its adjacent value are often separate table cells.
        prev=blocks[i-1] if i else ''
        context=(prev+' '+b) if len(prev)<35 else b
        if re.search(r'開館|開園|営業時間|公開時間|入館|開場|opening hours',context,re.I):
            for m in re.finditer(r'(?<!\d)([0-2]?\d)[:時]([0-5]\d)?(?:分)?\s*[〜～~\-–ー]\s*([0-2]?\d)[:時]([0-5]\d)?(?:分)?',b):
                a,c=int(m[1]),int(m[3])
                if a<24 and c<24:add('hours',f'{a:02d}:{int(m[2] or 0):02d}〜{c:02d}:{int(m[4] or 0):02d}')
        if re.search(r'休館|休園|定休|閉館日|休業|closed',context,re.I):
            for m in re.finditer(r'(?:毎週|第[1-5](?:・第[1-5])?)?[月火水木金土日]曜(?:日)?|年末年始|\d{1,2}月\d{1,2}日\s*[〜～~\-–]\s*\d{1,2}月\d{1,2}日',b):add('closed',m[0])
        if re.search(r'料金|入[館場]料|観覧料|拝観料|見学料|一般|大人|高校生|admission',context,re.I):
            for m in re.finditer(r'(?:一般|大人|高校生以下|高校生|中学生以下|小学生以下|小中学生|小学生|子供|子ども)?\s*[:：]?\s*(?:[0-9,]{1,8}\s*円|無料)',b):
                add('fee',re.sub(r'\s+','',m[0]))
        if re.search(r'徒歩|歩行|登城|登山',b):
            for m in re.finditer(r'(?:徒歩|歩いて|登城|登山)\s*(?:約)?\s*\d{1,3}(?:[〜～~\-–]\d{1,3})?\s*分',b):add('walk',re.sub(r'\s+','',m[0]))
        for m in re.finditer(r'(?:標高|比高|高低差)\s*[:：]?\s*約?\s*\d{1,4}(?:\.\d+)?\s*(?:m|メートル)',b,re.I):add('height',re.sub(r'\s+','',m[0]))
        if re.search(r'築城|改築|廃城|落城|再建|指定|建造',b):
            for m in re.finditer(r'(?<!\d)(?:[1-9]\d{2,3})年',b):add('history',m[0])
        for kind,pattern in (
            ('remains',r'石垣|土塁|堀切|竪堀|曲輪|虎口|現存天守|伏見櫓|礎石|城門'),
            ('entrance',r'登城口|登山口|大手口|搦手口|階段|坂道|遊歩道'),
            ('museum',r'常設展示|企画展示|特別展示|出土品|発掘資料|模型|映像展示|史料'),
            ('stamp',r'御城印|登城記念|100名城スタンプ|ミュージアムショップ|案内所'),
            ('safety',r'冬季|積雪|凍結|通行止め|立入禁止|閉鎖|通行規制')):
            if kind=='stamp' and not re.search(r'御城印|登城記念|100名城スタンプ',context):continue
            for m in re.finditer(pattern,b):add(kind,m[0])
    links=[]
    for href,label in page.anchors:
        url=local_candidate(final,href)
        if not url or url==final:continue
        for kind,pattern in LABELS.items():
            if re.search(pattern,label,re.I):
                item={'kind':kind,'url':url,'label':label[:100]}
                if item not in links and sum(x['kind']==kind for x in links)<4:links.append(item)
    return {'title':title,'values':values[:45],'links':links[:28],'routes':route_segments(blocks)}

def selftest():
    class Page:
        title=['福山城博物館']
        blocks=['開館時間','9:00～17:00','休館日','月曜日','入館料金','一般 500円、高校生以下 無料','徒歩約5分','標高 30m','冬季は凍結','御城印販売','石垣と土塁']
        anchors=[('/guide/','利用案内'),('/access/','アクセス'),('/history/','城の歴史')]
        def flush(self):pass
    x=extract(Page(),'https://example.org/',lambda base,href:base.rstrip('/')+href)
    pairs={(z['kind'],z['value']) for z in x['values']}
    assert ('hours','09:00〜17:00') in pairs and ('fee','一般500円') in pairs and ('closed','月曜日') in pairs
    assert ('walk','徒歩約5分') in pairs and ('height','標高30m') in pairs and ('safety','凍結') in pairs
    assert {z['kind'] for z in x['links']}=={'visit','access','history'}
    assert route_segments(['福山駅北口から城跡まで徒歩約5分','登山口から本丸まで徒歩30〜45分','駅から徒歩3分','駅から資料館まで徒歩2分'])==[{'from':'station','to':'castle','minutes':5,'maxMinutes':5},{'from':'trailhead','to':'summit','minutes':30,'maxMinutes':45},{'from':'station','to':'museum','minutes':2,'maxMinutes':2}]
    print('PASS: bounded visit hints, explicit route endpoints and source links')
if __name__=='__main__':selftest()
