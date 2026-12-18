"""Re-read public source pages, respecting robots, and preserve the last good baseline.
Machine observations are not a reviewed opening-hours/timetable update.
"""
import concurrent.futures, datetime, hashlib, html.parser, ipaddress, json, pathlib, re, socket, threading, time, urllib.error, urllib.parse, urllib.request, urllib.robotparser
from source_scheduler import collect_sources
from tools.visit_source_hints import extract as visit_hints
import official_video_auto
ROOT=pathlib.Path(__file__).resolve().parent
UA='CastleArchiveSourceCheck/1.1 (+https://github.com/NotBluetooth/castle-map-300)'
MAX=3_000_000
locks={}; robots={}; master=threading.Lock()
def now(): return datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds').replace('+00:00','Z')
def read(name,default):
    try: return json.loads((ROOT/name).read_text())
    except (OSError,ValueError): return default
def save(name,data):
    p=ROOT/name;t=p.with_suffix('.tmp');t.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n');t.replace(p)
def public_url(url):
    u=urllib.parse.urlsplit(url)
    if u.scheme!='https' or not u.hostname or u.username or u.password or u.port not in (None,443): raise ValueError('not public HTTPS')
    ips=socket.getaddrinfo(u.hostname,443,type=socket.SOCK_STREAM)
    if not ips or any(not ipaddress.ip_address(x[4][0]).is_global for x in ips): raise ValueError('nonpublic host')
    return u
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs): return None
OPENER=urllib.request.build_opener(NoRedirect())
def host_lock(host):
    with master: return locks.setdefault(host,threading.Lock())
def robots_allowed(u,url):
    origin='https://'+u.netloc
    if origin not in robots:
        parser=urllib.robotparser.RobotFileParser();parser.set_url(origin+'/robots.txt')
        try:
            with OPENER.open(urllib.request.Request(origin+'/robots.txt',headers={'User-Agent':UA}),timeout=8) as r: parser.parse(r.read(200_000).decode('utf-8','replace').splitlines())
        except urllib.error.HTTPError as e:
            if e.code in (404,410): parser.parse([])
            else: robots[origin]=False;return False
        except Exception: robots[origin]=False;return False
        robots[origin]=parser
    parser=robots[origin];return bool(parser and parser.can_fetch(UA,url))
def retrieve(url,headers):
    for _ in range(5):
        u=public_url(url)
        if u.hostname=='timetables.jreast.co.jp': raise ValueError('Manual review only; automated timetable retrieval disabled')
        with host_lock(u.hostname):
            if not robots_allowed(u,url): raise ValueError('robots or robots unavailable')
            delay=robots['https://'+u.netloc].crawl_delay(UA) or 1
            if delay>10: raise ValueError('crawl delay exceeds checker limit')
            time.sleep(max(1,delay))
            try:
                with OPENER.open(urllib.request.Request(url,headers=headers),timeout=15) as r:
                    raw=r.read(MAX+1)
                    if len(raw)>MAX: raise ValueError('size limit')
                    return r.status,raw,r.headers,url
            except urllib.error.HTTPError as e:
                if e.code==304: return 304,b'',e.headers,url
                if e.code in (301,302,303,307,308) and e.headers.get('Location'):
                    url=urllib.parse.urljoin(url,e.headers['Location']);headers={'User-Agent':UA,'Accept':'text/html,application/pdf,application/json'};continue
                raise
    raise ValueError('redirect limit')
class Page(html.parser.HTMLParser):
    def __init__(self): super().__init__(convert_charrefs=True);self.skip=0;self.text=[];self.ld=False;self.ldbuf=[];self.docs=[];self.anchors=[];self.anchor=None;self.blocks=[];self.block=[];self.title=[];self.in_title=False
    def flush(self):
        t=' '.join(' '.join(self.block).split())
        if t and len(self.blocks)<3000:self.blocks.append(t[:500])
        self.block=[]
    def handle_starttag(self,tag,attrs):
        if tag=='title':self.in_title=True
        if not self.skip and tag in ('p','li','tr','div','section','h1','h2','h3','h4','br','dt','dd'):self.flush()
        if not self.skip and tag=='a':self.anchor=[dict(attrs).get('href',''),[]]
        if tag in ('script','style','nav','footer','noscript','header'):
            self.skip+=1
            if tag=='script' and dict(attrs).get('type','').lower()=='application/ld+json': self.ld=True;self.ldbuf=[]
    def handle_endtag(self,tag):
        if tag=='title':self.in_title=False
        if tag=='a' and self.anchor:
            href,parts=self.anchor;label=' '.join(' '.join(parts).split());self.anchor=None
            if href and label and len(self.anchors)<600:self.anchors.append((href,label[:100]))
        if not self.skip and tag in ('p','li','tr','div','section','h1','h2','h3','h4','dt','dd'):self.flush()
        if tag in ('script','style','nav','footer','noscript','header'):
            self.skip=max(0,self.skip-1)
            if tag=='script' and self.ld:
                try: self.docs.append(json.loads(''.join(self.ldbuf)))
                except ValueError: pass
                self.ld=False
    def handle_data(self,data):
        if self.ld: self.ldbuf.append(data)
        elif not self.skip:
            self.text.append(data);self.block.append(data)
            if self.in_title:self.title.append(data)
            if self.anchor:self.anchor[1].append(data)
def norm(s): return re.sub(r'[^\w]','',str(s).casefold())
def objects(x):
    if isinstance(x,dict):
        yield x
        if '@graph' in x: yield from objects(x['@graph'])
    elif isinstance(x,list):
        for v in x: yield from objects(v)
def facts_from(docs,names):
    res=[]
    for doc in docs:
        for x in objects(doc):
            name=x.get('name');types=x.get('@type',[]);types=[types] if isinstance(types,str) else types
            if not isinstance(name,str) or not any(norm(name)==norm(n) for n in names) or not isinstance(types,list) or not any(str(t).split('/')[-1] in ('Museum','TouristAttraction','Place','LocalBusiness','CivicStructure','LandmarksOrHistoricalBuildings','TouristInformationCenter') for t in types): continue
            fields={};h=x.get('openingHours');h=[h] if isinstance(h,str) else h
            if isinstance(h,list) and all(isinstance(z,str) and len(z)<=100 for z in h) and len(h)<=14: fields['openingHours']=h
            h=x.get('openingHoursSpecification');h=[h] if isinstance(h,dict) else h
            if isinstance(h,list) and len(h)<=14:
                specs=[]
                for z in h:
                    if not isinstance(z,dict): continue
                    s={k:v for k,v in z.items() if k in ('dayOfWeek','opens','closes','validFrom','validThrough') and (isinstance(v,str) and len(v)<=100 or isinstance(v,list) and len(v)<=7 and all(isinstance(w,str) and len(w)<=100 for w in v))}
                    if 'opens' in s and 'closes' in s: specs.append(s)
                if specs: fields['openingHoursSpecification']=specs
            adr=x.get('address')
            if isinstance(adr,dict):
                adr=' '.join(str(adr[k]) for k in ('postalCode','addressRegion','addressLocality','streetAddress') if isinstance(adr.get(k),str))
            if isinstance(adr,str) and 0<len(adr)<=300: fields['address']=adr
            if fields: res.append({'name':name[:200],**fields})
    return res[:10]
# Source discovery is bounded and is explicitly not a fact verification.
MUSEUM=re.compile(r'博物館|資料館|展示室|展示館|ガイダンス|史料館|文化財センター|歴史館|museum|visitor cent(?:er|re)|mus[eé]e|museo|museu|museet|muzeum|ausstellung',re.I)
SCHEDULE=re.compile(r'時刻表|運行ダイヤ|運行時刻|timetable|fahrplan|horaires|orario|horario|rejs(e|eplan)|fahrzeiten',re.I)
ACCESS=re.compile(r'アクセス|交通案内|行き方|交通手段|登城|公共交通|directions|getting (?:here|there)|how to get|anreise|access|come arrivare|c[oó]mo llegar',re.I)
WALK=re.compile(r'(?:徒歩|歩いて|歩行)[\s約:：]*([0-9０-９]{1,3})(?:[〜～–-]([0-9０-９]{1,3}))?\s*分|(?:(?:walk|on foot|zu fuß|à pied)\s*(?:of|for|about|ca\.?|approximately)?\s*([0-9]{1,3})\s*(?:min(?:ute)?s?))|(?:([0-9]{1,3})\s*[- ]?min(?:ute)?s?\s*(?:walk|on foot))',re.I)
def local_candidate(base,href):
    try:
        u=urllib.parse.urlsplit(urllib.parse.urljoin(base,href));b=urllib.parse.urlsplit(base)
        if u.scheme!='https' or u.hostname!=b.hostname or u.username or u.password or u.port not in (None,443):return None
        if re.search(r'\.(?:zip|jpg|jpeg|png|webp|svg|mp4|mp3|exe|docx?|xlsx?)$',u.path,re.I):return None
        if len(u.geturl())>1200 or re.search(r'login|logout|cart|checkout|search|wp-admin|contact|calendar|mailto',u.path,re.I):return None
        # Do not crawl tracking/session or other dynamic query forms. Preserve explicit static article ids.
        if u.query and any(k not in ('id','page','frmId','co','frmCd','p','page_id') for k,v in urllib.parse.parse_qsl(u.query)):return None
        return urllib.parse.urlunsplit((u.scheme,u.netloc,u.path,u.query,''))
    except (ValueError,TypeError):return None

def observe(p,final):
    p.flush();out=[];seen=set()
    for href,label in p.anchors:
        kind='safety' if re.search(r'クマ|熊出没|熊の出没|通行止め|立入禁止|立ち入り禁止|closed due to|bear sighting',label,re.I) else 'museum' if MUSEUM.search(label) else 'timetable' if SCHEDULE.search(label) else 'access' if ACCESS.search(label) else None
        u=local_candidate(final,href)
        if not kind or not u or u==final or u in seen:continue
        seen.add(u);out.append({'kind':kind,'url':u,'label':label})
    walking=[]
    for b in p.blocks:
        for m in WALK.finditer(b):
            v=[int(x) for x in m.groups() if x]
            if not v or min(v)<1 or max(v)>300:continue
            # Only display the matched measurement, not a copied article or paragraph.
            # A number without reviewed endpoints cannot be used to rate a castle.
            if re.search(r'駅|停留所|バス停|駅前|station|bus stop|bahnhof|gare|stazione|estaci[oó]n',b,re.I):
                scope='公共交通の記載を含む同一段落'
            elif re.search(r'登山|登城|山頂|parking|car park|駐車場|castle|城',b,re.I):scope='登城・見学経路の可能性'
            else:continue
            x={'minutes':max(v),'label':scope,'kind':'walking'}
            if x not in walking:walking.append(x)
    return {'title':' '.join(' '.join(p.title).split())[:160],'links':out[:24],'walking':walking[:12]}

def check(item,old,collect_visit=False):
    url,names=item;previous=old.get(url,{});stamp=now();base={'url':url,'checkedAt':stamp}
    # Timetable site restricts automated copying/processing; retain a human review link.
    if urllib.parse.urlsplit(url).hostname=='timetables.jreast.co.jp':
        return {**base,'state':'link_only','error':'Manual review only; automated timetable retrieval disabled'}
    headers={'User-Agent':UA,'Accept':'text/html,application/pdf,application/json'}
    # Fetch the entire current page each run; avoids stale conditional responses.
    try:
        code,raw,h,final=retrieve(url,headers)
        if code!=200: raise ValueError('unexpected response')
        content=h.get('Content-Type','').lower();facts=[];observed={}
        if 'html' in content:
            p=Page();p.feed(raw.decode(h.get_content_charset() or 'utf-8','replace'));visible=' '.join(' '.join(p.text).split())
            if len(visible)<60: raise ValueError('insufficient page text')
            facts=facts_from(p.docs,names);observed=observe(p,final);observed['officialVideo']=official_video_auto.extract(raw.decode(h.get_content_charset() or 'utf-8','replace'),final,observed.get('title',''));digest=hashlib.sha256((visible+'\n'+json.dumps(facts,ensure_ascii=False,sort_keys=True)).encode()).hexdigest()
        elif 'pdf' in content or raw.startswith(b'%PDF'): digest=hashlib.sha256(raw).hexdigest()
        elif 'json' in content: digest=hashlib.sha256(raw).hexdigest()
        else: raise ValueError('unsupported response type')
        if collect_visit and 'html' in content:observed['visitHints']=visit_hints(p,final,local_candidate)
        old_digest=previous.get('digest');changed=bool(old_digest and old_digest!=digest)
        return {**base,'state':'changed' if changed else 'unchanged' if old_digest else 'baseline','digest':digest,'lastSuccess':stamp,'changedAt':stamp if changed else previous.get('changedAt'),'lastModified':str(h.get('Last-Modified',''))[:100],'facts':facts,'observed':observed}
    except Exception as e:
        # Keep the previous hash and last good observations on failure.
        return {**previous,**base,'state':'unavailable','error':str(e)[:120]}
def run():
    registry_doc=read('source-registry.json',{});registry=registry_doc['castles'];assert len(registry)>=383
    standalone=registry_doc.get('standaloneMuseums',{})
    old=read('source-fingerprints.json',{}).get('sources',{});urls={}
    for c in registry.values():
        for s in c['sources']: urls.setdefault(s['url'],set()).update([c['name'],*s.get('facilities',[])])
    for m in standalone.values():
        for u in m['sources']: urls.setdefault(u,set()).add(m['name'])
    def collect(entries):
        return collect_sources(entries,old,check,workers=18)
    results=collect(urls);index={x['url']:x for x in results};version=read('version.json',{})['version'];output={}
    # One extra level; at most three newly found pages per castle, deduplicated globally.
    # Candidate pages must come from one of its already registered public sources.
    related={};pending={}
    for id,c in registry.items():
        known={x['url'] for x in c['sources']}; options={};needs=c.get('needs',{})
        for s in c['sources']:
            x=index[s['url']];obs=x.get('observed',{})
            if x['state']=='unavailable' and not x.get('lastSuccess'):continue
            if not any(k in ('history','official','museum','access','timetable') for k in s['kinds']):continue
            for link in obs.get('links',[]):
                kind=link['kind'];u=link['url'];label=link['label']
                if u in known or u in options or kind=='museum' and not needs.get('museum',True) or kind=='access' and not needs.get('walk',True) or kind=='timetable' and not needs.get('rating',True):continue
                names=[norm(n) for n in c.get('aliases',[c['name']]) if len(norm(n))>=3]
                match=any(n in norm(label) for n in names)
                options[u]={**link,'from':s['url'],'score':(4 if match else 0)+(2 if kind in s['kinds'] else 0)}
        # Prioritize explicit castle names and diversify missing categories.
        ranked=sorted(options.values(),key=lambda x:(-x['score'],x['url']));chosen=[]
        for kind in ('museum','access','timetable'):
            hit=next((r for r in ranked if r['kind']==kind),None)
            if hit:chosen.append(hit)
        chosen=sorted(chosen,key=lambda x:-x['score'])[:3]
        related[id]=chosen
        for item in chosen:
            if item['url'] not in index:pending.setdefault(item['url'],set())
    more=collect(pending);results+=more;index.update({x['url']:x for x in more})
    for id,c in registry.items():
        links=[];discoveries=[];seen=set()
        for s in c['sources']:
            x=index[s['url']];matched=[f for f in x.get('facts',[]) if norm(f['name']) in {norm(n) for n in [c['name'],*s['facilities']]}]
            links.append({'url':s['url'],'kinds':s['kinds'],'state':x['state'],'checkedAt':x['checkedAt'],'lastSuccess':x.get('lastSuccess'),'changedAt':x.get('changedAt'),'lastModified':x.get('lastModified',''),'facts':matched})
            if c.get('needs',{}).get('walk',True):
                for item in x.get('observed',{}).get('walking',[]):
                    key=(s['url'],item['minutes'],item['label'])
                    if key in seen:continue
                    seen.add(key);discoveries.append({**item,'url':s['url'],'from':s['url'],'state':x['state'],'lastSuccess':x.get('lastSuccess')})
        for item in related[id]:
            x=index[item['url']];discoveries.insert(0,{k:v for k,v in item.items() if k!='score'}|{'state':x['state'],'lastSuccess':x.get('lastSuccess')})
            if item['kind'] in ('access','timetable') and c.get('needs',{}).get('walk',True):
                for w in x.get('observed',{}).get('walking',[]):
                    discoveries.append({**w,'url':item['url'],'from':item['from'],'state':x['state'],'lastSuccess':x.get('lastSuccess')})
        output[id]={'links':links,'discoveries':discoveries[:12]}
        output[id]['review']={'missing':c.get('review',{}).get('missing',[]),'scope':c.get('review',{}).get('scope','unknown'),'changed':sum(x['state']=='changed' for x in links),'unavailable':sum(x['state']=='unavailable' for x in links)}
    import nearby
    nearby_rows=nearby.collect(registry,read('source-refresh.json',{}))
    for id,row in output.items():row['nearby']=nearby_rows[id]
    museum_reviews={id:{'name':m['name'],'links':[{'url':u,'state':index[u]['state'],'checkedAt':index[u]['checkedAt'],'lastSuccess':index[u].get('lastSuccess')} for u in m['sources']]} for id,m in standalone.items()}
    stamp=now();save('source-fingerprints.json',{'schema':1,'checkedAt':stamp,'sources':index});save('source-refresh.json',{'schema':1,'version':version,'checkedAt':stamp,'castles':output,'standaloneMuseums':museum_reviews,'totals':{k:sum(x['state']==k for x in results) for k in ('baseline','unchanged','changed','unavailable','link_only')}})
    save('source-review-queue.json',{'schema':1,'checkedAt':stamp,'version':version,'castles':{id:{'name':registry[id]['name'],'review':row['review'],'candidates':row['discoveries'],'changedSources':[x['url'] for x in row['links'] if x['state']=='changed'],'unavailableSources':[x['url'] for x in row['links'] if x['state']=='unavailable'],'manualReviewSources':[x['url'] for x in row['links'] if x['state']=='link_only']} for id,row in output.items()}})
    try:
        previous=read('official-videos-auto.json',{}).get('sites',{})
        auto,extra=official_video_auto.collect(registry_doc.get('videoSites',{}),index,read('official-video-source-cache.json',{}).get('sources',{}),previous,check,collect_sources)
        save('official-videos-auto.json',auto)
        save('official-video-source-cache.json',{'schema':1,'sources':extra})
        print('Official video sites:',auto['matchedSites'],'/',auto['totalSites'],'Links:',auto['links'],'Sources checked:',auto['checkedSites'])
    except Exception as e:
        # The original source refresh is independent; never overwrite the last good video snapshot with an exception.
        print('Official video collector failed:',type(e).__name__)
    print('Sources:',len(results),'Castles:',len(output),'Newly followed URLs:',len(pending),'Candidate-bearing castles:',sum(bool(c['discoveries']) for c in output.values()))
if __name__=='__main__': run()
