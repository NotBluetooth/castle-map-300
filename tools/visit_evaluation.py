"""Evidence-gated visitor evaluation for every catalogue record.

Existing reviewed ratings are reported separately from automatic candidates.
A walking segment is not a full public-transport journey, and mention of a
closure or winter is not proof that a route is closed today.
"""
from datetime import datetime, timezone

FIELDS=('public','access','learning','walk','position')
BEGINNER={'recommended','conditional','caution','not_recommended','unknown'}
ACCESS={'verified','walk','distance','pending'}
SIGNALS={
    'public':{'hours','closed'},'access':{'walk','entrance'},'learning':{'history','remains','museum'},
    'terrain':{'height','entrance'},'fee':{'fee'},'stamp':{'stamp'},'safety':{'safety'},
}
def grade(minutes):
    return 1 if minutes<=10 else 2 if minutes<=20 else 3 if minutes<=40 else 4

def segment_ok(r):
    return isinstance(r,dict) and r.get('from') in ('station','bus','trailhead') and r.get('to') in ('castle','summit','trailhead','museum') and type(r.get('minutes')) is int and type(r.get('maxMinutes')) is int and 0<=r['minutes']<=r['maxMinutes']<=300

def evaluation(site,sources):
    base=site.get('ratingBase',{})
    beginner=base.get('beginner',{})
    key=beginner.get('key','unknown')
    if key not in BEGINNER:key='unknown'
    access=base.get('access') or {}
    kind=access.get('kind','pending')
    if kind not in ACCESS:kind='pending'
    g=access.get('grade',0)
    if kind not in ('verified','walk') or type(g) is not int or not 1<=g<=4:g=0
    coverage=[k for k in FIELDS if (base.get('located') if k=='position' else base.get('fields',{}).get(k))]
    # References by index keep pack size small and preserve source/last success.
    signals={}
    segments={'walk':[],'hike':[],'trailhead':[],'museum':[]}
    changed=[]
    for i,s in enumerate(sources):
        if s.get('state') in ('changed','unavailable') and s.get('lastSuccess'):changed.append(i)
        if not s.get('lastSuccess') or s.get('state') not in ('baseline','unchanged','changed'):continue
        kinds={h.get('kind') for h in s.get('hints',[]) if isinstance(h,dict)}
        if any(f.get('hours') or f.get('specs') for f in s.get('facts',[])):kinds.add('hours')
        for k,m in SIGNALS.items():
            if kinds&m and len(signals.get(k,[]))<4:signals.setdefault(k,[]).append(i)
        for r in s.get('routes',[]):
            if not segment_ok(r):continue
            end=r['to'];origin=r['from']
            k='hike' if origin=='trailhead' and end in ('castle','summit') else 'trailhead' if origin in ('station','bus') and end=='trailhead' else 'museum' if end=='museum' else 'walk' if origin in ('station','bus') and end in ('castle','summit') else ''
            if k and len(segments[k])<8:segments[k].append({**r,'source':i})
    measurements={}
    for k,rows in segments.items():
        if not rows:continue
        measurements[k]={'min':min(x['minutes'] for x in rows),'max':max(x['maxMinutes'] for x in rows),'gradeMin':grade(min(x['minutes'] for x in rows)),'gradeMax':grade(max(x['maxMinutes'] for x in rows)),'sources':sorted({x['source'] for x in rows})}
    # A positive assessment needs multiple different dimensions. Do not infer 
    # public opening, absence of restrictions or current timetable from a keyword.
    candidate='pending'
    if 'safety' in signals:candidate='conditions'
    elif measurements.get('hike',{}).get('max',0)>20 or measurements.get('walk',{}).get('max',0)>40:candidate='burden'
    elif measurements.get('walk',{}).get('max',301)<=20 and signals.get('public') and signals.get('learning'):candidate='partial'
    return {'schema':1,'beginner':key,'accessKind':kind,'accessGrade':g,'coverage':coverage,'candidate':candidate,'signals':signals,'measurements':measurements,'reviewSources':changed[:8]}

def selftest():
    u={'state':'baseline','lastSuccess':'2026-12-18T01:00:00Z','hints':[{'kind':'hours','value':'9:00〜17:00'},{'kind':'museum','value':'展示'}]}
    a=evaluation({},[dict(u,routes=[{'from':'station','to':'museum','minutes':2,'maxMinutes':2}])])
    assert a['candidate']=='pending' and 'walk' not in a['measurements'] and a['measurements']['museum']['min']==2
    a=evaluation({},[dict(u,routes=[{'from':'station','to':'castle','minutes':5,'maxMinutes':15}])])
    assert a['candidate']=='partial' and a['accessKind']=='pending' and a['measurements']['walk']['gradeMax']==2
    b=evaluation({'ratingBase':{'beginner':{'key':'not_recommended'},'access':{'kind':'verified','grade':3}}},[dict(u,state='unavailable',routes=[{'from':'station','to':'castle','minutes':2,'maxMinutes':2}])])
    assert b['beginner']=='not_recommended' and b['accessGrade']==3 and b['candidate']=='pending' and b['reviewSources']==[0]
    c=evaluation({},[dict(u,hints=[{'kind':'safety','value':'冬季'}])]);assert c['candidate']=='conditions'
    print('PASS: scope, rating preservation, missing evidence, stale sources and safety gate')
if __name__=='__main__':selftest()
