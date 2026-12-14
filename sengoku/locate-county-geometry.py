import re,urllib.request,urllib.parse,json,pathlib
base='https://miru-lab.jp/contents/sengoku-map'
out=pathlib.Path('export');out.mkdir(exist_ok=True)
def fetch(url):
  u=urllib.parse.urlparse(url)
  if u.scheme!='https' or u.hostname!='miru-lab.jp': raise ValueError(url)
  req=urllib.request.Request(url,headers={'User-Agent':'Sengoku educational map geometry research'})
  with urllib.request.urlopen(req,timeout=20) as r:
    data=r.read(12000001)
    if len(data)>12000000:raise ValueError('large response')
    return data
html=fetch(base).decode('utf-8');(out/'page.txt').write_text(html)
paths=list(dict.fromkeys(re.findall(r'<script[^>]*?src="([^"]+)"',html)))
summary=[]
for i,path in enumerate(paths[:45]):
  url=urllib.parse.urljoin(base,path)
  try:
    js=fetch(url).decode('utf-8')
    if re.search(r'sengoku|\.geojson|county|district',js,re.I):
      (out/f'chunk-{i}.txt').write_text(js)
      found=list(dict.fromkeys(re.findall(r'["\x27]([^"\x27\s]{0,200}(?:\.geojson|\.json|\.pmtiles|\.topojson)(?:\?[^"\x27\s]{0,100})?)["\x27]',js,re.I)))
      summary.append({'url':url,'size':len(js),'dataPaths':found[:100]})
  except Exception as e:summary.append({'url':url,'error':str(e)})
(out/'summary.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2))
print(json.dumps(summary,ensure_ascii=False))
