import json, urllib.request, pathlib
out=pathlib.Path('export');out.mkdir(exist_ok=True)
results=[]
for path in ['data/ryoseikoku/gun.geojson','data/ryoseikoku/gun-simplified.geojson','data/sengoku/gun.geojson','data/sengoku-map/gun.geojson','data/ryoseikoku/counties.geojson','data/ryoseikoku/kuni.geojson']:
 url='https://miru-lab.jp/'+path
 try:
  req=urllib.request.Request(url,headers={'User-Agent':'Educational map geometry research'})
  with urllib.request.urlopen(req,timeout=15) as r:
   raw=r.read(30000001)
   if len(raw)>30000000:raise ValueError('over size limit')
  j=json.loads(raw)
  if j.get('type')!='FeatureCollection':raise ValueError('not GeoJSON')
  f=j['features']
  results.append({'url':url,'count':len(f),'size':len(raw),'sample':f[0]['properties']})
  (out/('county.geojson' if len(f)>200 else 'kuni.geojson')).write_bytes(raw)
  if len(f)>200: break
 except Exception as e:results.append({'url':url,'error':str(e)})
(out/'results.json').write_text(json.dumps(results,ensure_ascii=False,indent=2))
print(json.dumps(results,ensure_ascii=False))
