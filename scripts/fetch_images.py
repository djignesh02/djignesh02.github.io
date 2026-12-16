import json,time,urllib.request,urllib.parse
out=[]
for p in json.load(open('data/publications.json'))['items']:
    a=None
    if p.get('doi'):
        try:
            time.sleep(1)
            m=json.load(urllib.request.urlopen(urllib.request.Request('https://api.crossref.org/works/'+urllib.parse.quote(p['doi']),headers={'User-Agent':'site/1.0 (mailto:jpd.fetr@gmail.com)'}),timeout=60))['message']
            a=[(x.get('given','')+' '+x.get('family','')).strip() for x in m.get('author',[])]
        except Exception as e: a=None
    out.append({'kind':p['kind'],'title':p['title'],'doi':p.get('doi'),'authors':a})
json.dump(out,open('images/open/authors.json','w'),indent=1,ensure_ascii=False)
