"""Adds one digest post a day from arXiv (standard library only)."""
import re,json,datetime,urllib.request,urllib.parse,xml.etree.ElementTree as ET
query='(abs:"power electronics" OR abs:"power converter" OR abs:"DC-DC converter" OR abs:"motor drive" OR abs:"grid-forming inverter")'
POWER=r'\b(power electronics?|power converters?|dc-dc|inverters?|motor drives?|rectifiers?)\b'
AI=r'\b(machine learning|deep learning|neural networks?|reinforcement learning|artificial intelligence|data-driven)\b'
url='https://export.arxiv.org/api/query?'+urllib.parse.urlencode({'search_query':query,'sortBy':'submittedDate','sortOrder':'descending','max_results':200})
ns={'a':'http://www.w3.org/2005/Atom'}
root=ET.fromstring(urllib.request.urlopen(url,timeout=60).read())
posts=json.load(open('data/blog.json'))
today=(datetime.datetime.now(datetime.timezone.utc)+datetime.timedelta(hours=5,minutes=30)).strftime('%d %b %Y')
seen={p['link'] for d in posts for p in d['papers']}
new=[]
for x in root.findall('a:entry',ns):
    t=lambda k:' '.join(x.findtext('a:'+k,'',ns).split())
    if t('id') in seen: continue
    names=[n.text for n in x.findall('a:author/a:name',ns)]
    s=t('summary')
    text=t('title')+' '+s
    if not ((re.search(POWER,t('title'),re.I) or len(re.findall(POWER,text,re.I))>1) and re.search(AI,text,re.I)): continue
    new.append({'title':t('title'),'link':t('id'),'authors':', '.join(names[:4])+(' et al.' if len(names)>4 else ''),'excerpt':s[:300].rsplit(' ',1)[0]+'…'})
    if len(new)==3: break
if new and not any(d['date']==today for d in posts):
    posts.insert(0,{'date':today,'papers':new})
    json.dump(posts[:60],open('data/blog.json','w'),indent=1,ensure_ascii=False)
print(len(new),'new papers')
