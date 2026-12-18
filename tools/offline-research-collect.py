"""Incremental all-catalogue collection, reusing the existing source checker."""
import argparse, datetime as dt, hashlib, importlib.util, json, pathlib, re, sys, threading, time
from visit_source_hints import norm
from visit_evaluation import evaluation, segment_ok
from collections import Counter
from urllib.parse import urlsplit
ROOT=pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0,str(ROOT))
from source_scheduler import collect_sources
BUCKETS=32
LIMIT=3_000_000
STATES={'baseline','unchanged','changed','unavailable','link_only','pending'}
def read(p,default):
    try:return json.loads(p.read_text(encoding='utf-8'))
    except FileNotFoundError:return default
def payload(x):return json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode('utf-8')
def digest(x):return hashlib.sha256(x).hexdigest()
def write(p,x):
    p.parent.mkdir(parents=True,exist_ok=True)
    t=p.with_suffix(p.suffix+'.tmp');t.write_bytes(payload(x));t.replace(p)
def stamp():return dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds').replace('+00:00','Z')
def epoch(s):
    try:return dt.datetime.fromisoformat(s.replace('Z','+00:00')).timestamp()
    except (ValueError,TypeError,AttributeError):return 0
def safe(u):
    try:
        p=urlsplit(u);return isinstance(u,str) and len(u)<=1600 and p.scheme=='https' and bool(p.hostname) and not p.username and not p.password and p.port in (None,443)
    except (TypeError,ValueError):return False
def names_key(item):return digest(payload(sorted(item['names'])))
def interval(item):
    k=set(item['kinds'])
    return 12*3600 if 'safety' in k else 48*3600 if k&{'visit','access','museum','timetable'} else 30*86400
def due(item,old,now):
    if old.get('state')=='link_only' or old.get('nextRetry',0)>now:return False
    if old.get('namesKey') and old['namesKey']!=names_key(item):return True
    if old.get('hintVersion',0)<2:return True
    checked=epoch(old.get('checkedAt'))
    return not checked or now-checked>=(6*3600 if old.get('state')=='unavailable' else interval(item))
def rank(item,old):
    return (0 if not epoch(old.get('checkedAt')) else 1 if old.get('hintVersion',0)<2 else 2,epoch(old.get('checkedAt')),0 if set(item['kinds'])&{'safety','visit','access','museum','timetable'} else 1)
def bucket(id):return int(digest(id.encode('utf-8'))[:2],16)%BUCKETS
GUIDE_KINDS={'history','remains','museum','visit','access','stamp','safety'}
HINT_KINDS={'hours','closed','fee','walk','height','history','remains','entrance','museum','stamp','safety'}
def identity(site,source,observation,inv):
    name=norm(site['name']);title=norm(observation.get('title'))
    if len(name)<2 or not title or name not in title:return False
    owners=inv['urls'].get(source['url'],{})
    if any(name!=norm(n) and name in norm(n) and norm(n) in title for n in owners.get('names',[])):return False
    # Same-name sites sharing a source must also match their region.
    if owners.get('nameAreas',{}).get(name,1)>1 and norm(site['area']) not in title:return False
    return True
def enrich_inventory(inv,observations):
    # Discover bounded same-host links from an already registered, named page.
    # Never treat these as reviewed claims. Retain original source priority.
    for item in inv['urls'].values():item['nameAreas']={}
    area_sets={}
    for site in inv['sites'].values():
        for s in site['sources']:
            area_sets.setdefault((s['url'],norm(site['name'])),set()).add(norm(site['area']))
    for (url,name),areas in area_sets.items():
        inv['urls'][url]['nameAreas'][name]=len(areas)
    kindmap={'history':'history','remains':'history','stamp':'visit','visit':'visit','museum':'museum','access':'access','safety':'safety'}
    for site in inv['sites'].values():
        known={s['url'] for s in site['sources']};extra=[]
        for s in site['sources']:
            obs=observations.get(s['url'],{}).get('observed',{}).get('visitHints',{})
            if not identity(site,s,obs,inv):continue
            for link in obs.get('links',[]):
                u=link.get('url');kind=link.get('kind')
                if kind not in kindmap or not safe(u) or u in known or urlsplit(u).hostname!=urlsplit(s['url']).hostname:continue
                if not set(s['kinds'])&{'visit','access','museum','safety','history'}:continue
                if len(site['sources'])+len(extra)>=24 or len(extra)>=4:break
                known.add(u);extra.append({'url':u,'kinds':[kindmap[kind]],'discoveredFrom':s['url']})
        for s in extra:
            item=inv['urls'].setdefault(s['url'],{'names':[],'kinds':[],'sites':0,'nameAreas':{}})
            if site['name'] not in item['names'] and len(item['names'])<100:item['names'].append(site['name'])
            for k in s['kinds']:
                if k not in item['kinds']:item['kinds'].append(k)
            item['sites']+=1
        site['sources'].extend(extra)
    for site in inv['sites'].values():
        for s in site['sources']:
            area_sets.setdefault((s['url'],norm(site['name'])),set()).add(norm(site['area']))
    for (url,name),areas in area_sets.items():inv['urls'][url]['nameAreas'][name]=len(areas)
def compact(s,old,site,inv):
    name=site['name'];state=old.get('state','pending')
    if state not in STATES:state='pending'
    facts=[]
    norm=lambda x:re.sub(r'\W','',str(x).casefold())
    for f in old.get('facts',[])[:10]:
        if norm(f.get('name'))!=norm(name):continue
        x={}
        if isinstance(f.get('address'),str) and len(f['address'])<=300:x['address']=f['address']
        h=f.get('openingHours')
        if isinstance(h,list):x['hours']=[z for z in h[:14] if isinstance(z,str) and len(z)<=100]
        specs=f.get('openingHoursSpecification')
        if isinstance(specs,list):x['specs']=[{k:v for k,v in z.items() if k in ('dayOfWeek','opens','closes','validFrom','validThrough')} for z in specs[:14] if isinstance(z,dict)]
        if x:facts.append(x)
    out={'url':s['url'],'kinds':s['kinds'],'state':state,'checkedAt':old.get('checkedAt') or None,'lastSuccess':old.get('lastSuccess') or None,'facts':facts[:3]}
    obs=old.get('observed',{}).get('visitHints',{})
    if identity(site,s,obs,inv) and old.get('lastSuccess') and set(s['kinds'])&{'visit','history','museum','access','safety'}:
        out['hints']=[x for x in obs.get('values',[]) if x.get('kind') in HINT_KINDS and isinstance(x.get('value'),str) and 0<len(x['value'])<=100][:45]
        out['routes']=[r for r in obs.get('routes',[]) if segment_ok(r)][:10]
        out['guideLinks']=[x for x in obs.get('links',[]) if x.get('kind') in GUIDE_KINDS and safe(x.get('url')) and isinstance(x.get('label'),str) and len(x['label'])<=100][:16]
    return out
def compile_packs(inv,observations,out):
    groups=[{} for _ in range(BUCKETS)];stats=Counter()
    for id,site in sorted(inv['sites'].items()):
        sources=[compact(s,observations.get(s['url'],{}),site,inv) for s in site['sources'] if safe(s['url'])]
        stats['sites']+=1
        if sources:stats['sourceLinked']+=1
        if any(s['lastSuccess'] for s in sources):stats['observed']+=1
        if any(s['facts'] for s in sources):stats['structuredCandidates']+=1
        if any(s.get('hints') for s in sources):stats['visitCandidates']+=1
        if site.get('reference'):stats['historicalReferences']+=1
        candidates=[]
        for s in sources:
            for link in observations.get(s['url'],{}).get('observed',{}).get('links',[])[:24]:
                label=str(link.get('label',''))[:100];kind=link.get('kind');url=link.get('url')
                if kind not in ('safety','access','museum','timetable') or not safe(url):continue
                if site['name'] not in label and not(kind=='safety' and 'safety' in s['kinds']):continue
                item={'kind':kind,'label':label,'url':url,'from':s['url']}
                if item not in candidates:candidates.append(item)
        assessment=evaluation(site,sources)
        stats['evaluationRows']+=1
        if assessment['candidate']!='pending' or assessment['measurements']:stats['evaluationCandidates']+=1
        groups[bucket(id)][id]={'name':site['name'],'area':site['area'],'sources':sources,'candidates':candidates[:8],'reference':site.get('reference'),'evaluation':assessment}
    shards=[]
    for i,rows in enumerate(groups):
        data=payload({'schema':1,'bucket':i,'rows':rows});h=digest(data)
        if len(data)>LIMIT:raise ValueError('Shard exceeds size limit: '+str(i))
        path='packs/'+h+'.json';target=out/path;target.parent.mkdir(parents=True,exist_ok=True)
        if not target.exists() or digest(target.read_bytes())!=h:
            tmp=target.with_suffix('.tmp');tmp.write_bytes(data);tmp.replace(target)
        shards.append({'bucket':i,'sha256':h,'path':path,'bytes':len(data),'count':len(rows)})
    manifest={'schema':1,'generatedAt':stamp(),'buckets':BUCKETS,'counts':{k:stats[k] for k in ('sites','sourceLinked','observed','structuredCandidates','historicalReferences','visitCandidates','evaluationRows','evaluationCandidates')},'shards':shards}
    for p in shards:
        data=(out/p['path']).read_bytes();assert len(data)==p['bytes'] and digest(data)==p['sha256']
    write(out/'index.json',manifest);print(json.dumps(manifest['counts'],ensure_ascii=False));return manifest
def selftest():
    import tempfile
    item={'names':['城'],'kinds':['safety']}
    assert due(item,{},100000) and not due(item,{'state':'link_only'},100000)
    assert not due(item,{'nextRetry':200000},100000)
    with tempfile.TemporaryDirectory() as tmp:
        out=pathlib.Path(tmp);u='https://example.org/castle'
        inv={'urls':{u:{'names':['城'],'kinds':['visit']}},'sites':{'castle:1':{'name':'城','area':'県','sources':[{'url':u,'kinds':['visit']}],'reference':None},'facility:2':{'name':'資料館','area':'県','sources':[],'reference':None}}}
        obs={u:{'state':'baseline','checkedAt':stamp(),'lastSuccess':stamp(),'facts':[{'name':'別の城','address':'wrong'},{'name':'城','address':'right'}]}}
        m=compile_packs(inv,obs,out);assert m['counts']['sites']==2 and m['counts']['observed']==1 and m['counts']['structuredCandidates']==1
        row=read(out/m['shards'][bucket('castle:1')]['path'],{})['rows']['castle:1'];assert row['sources'][0]['facts']==[{'address':'right'}]
        assert m['shards']==compile_packs(inv,obs,out)['shards']
        hint={'title':'城','values':[{'kind':'fee','value':'500円'}],'links':[{'kind':'visit','url':'https://example.org/guide','label':'利用案内'}]}
        obs[u]['observed']={'visitHints':hint}
        obs[u]['lastSuccess']=stamp()
        enrich_inventory(inv,obs)
        assert len(inv['sites']['castle:1']['sources'])==1 # single-character name is ambiguous
        inv['sites']['castle:1']['name']='福山城';inv['urls'][u]['names']=['福山城'];hint['title']='福山城博物館'
        enrich_inventory(inv,obs)
        assert len(inv['sites']['castle:1']['sources'])==2
        assert compact(inv['sites']['castle:1']['sources'][0],obs[u],inv['sites']['castle:1'],inv)['hints']==hint['values']
        inv['urls'][u]['names'].append('備中福山城');hint['title']='備中福山城'
        assert 'hints' not in compact(inv['sites']['castle:1']['sources'][0],obs[u],inv['sites']['castle:1'],inv)
        print('PASS: source identity, missing records, incremental discovery and integrity')
def main():
    p=argparse.ArgumentParser();p.add_argument('--inventory',type=pathlib.Path);p.add_argument('--output',type=pathlib.Path);p.add_argument('--limit',type=int,default=180);p.add_argument('--offline',action='store_true');p.add_argument('--selftest',action='store_true');a=p.parse_args()
    if a.selftest:selftest();return
    if not a.inventory or not a.output or not 0<=a.limit<=500:p.error('inventory/output and limit 0..500 required')
    out=a.output;out.mkdir(parents=True,exist_ok=True);inv=read(a.inventory,{})
    assert inv['schema']==1 and len(inv['sites'])>=300
    state=read(out/'observations.json',{});base=read(ROOT/'source-fingerprints.json',{}).get('sources',{})
    for u,item in inv['urls'].items():
        previous=state.get(u,{});old=base.get(u,{})
        if not previous or not previous.get('hintVersion') and epoch(old.get('lastSuccess'))>epoch(previous.get('lastSuccess')):state[u]={**old} if old else previous
    enrich_inventory(inv,state)
    state={u:x for u,x in state.items() if u in inv['urls']}
    if not a.offline and a.limit:
        spec=importlib.util.spec_from_file_location('castle_source_check',ROOT/'source-check.py')
        check=importlib.util.module_from_spec(spec);spec.loader.exec_module(check)
        now=time.time()
        ordered=sorted((u for u,x in inv['urls'].items() if safe(u) and due(x,state.get(u,{}),now)),key=lambda u:(rank(inv['urls'][u],state.get(u,{})),u))
        queue=[];host_counts=Counter()
        for u in ordered:
            host=urlsplit(u).hostname
            if host_counts[host]>=20:continue
            queue.append(u);host_counts[host]+=1
            if len(queue)>=a.limit:break
        blocked=set();lock=threading.Lock();counts=Counter()
        def worker(item,old):
            url,names=item;host=urlsplit(url).hostname
            with lock:
                if host in blocked:return None
            result=check.check(item,old,collect_visit=True);previous=old.get(url,{})
            result['namesKey']=names_key(inv['urls'][url]);result['hintVersion']=2
            if result.get('state')=='unavailable':
                n=min(6,int(previous.get('failureCount',0))+1);result['failureCount']=n;result['nextRetry']=int(time.time()+min(7*86400,3600*2**n))
                if re.search(r'\b(?:403|429|503)\b|robots or robots unavailable',str(result.get('error','')),re.I):
                    result['nextRetry']=max(result['nextRetry'],int(time.time()+12*3600))
                    with lock:blocked.add(host)
            else:result['failureCount']=0;result['nextRetry']=0
            return result
        start=time.monotonic()
        for i in range(0,len(queue),30):
            if time.monotonic()-start>1200:break
            batch={u:set(inv['urls'][u]['names']) for u in queue[i:i+30]}
            results=collect_sources(batch,state,worker,workers=10)
            for result in results:
                if result is not None:state[result['url']]=result;counts[result['state']]+=1
                else:counts['host_deferred']+=1
            write(out/'observations.json',state)
        print(json.dumps({'scheduled':len(queue),'results':counts},ensure_ascii=False))
    write(out/'observations.json',state);compile_packs(inv,state,out)
if __name__=='__main__':main()
