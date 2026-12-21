"""Nightly website health report (standard library only). Prints Markdown."""
import os,re,time,json,datetime,urllib.request,urllib.parse
BASE=os.environ.get('BASE','https://djignesh02.github.io/')

def get(url,timeout=30):
    t=time.time()
    try:
        with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'site-report'}),timeout=timeout) as r:
            return r.status,r.read(),time.time()-t
    except Exception as e:
        return getattr(e,'code',0),b'',time.time()-t

pages=['','products.html','work.html','gallery.html','videos.html','cv.html','enquiry.html','blog.html','opensource.html','collaboration.html']
rows,assets,broken=[],{},[]
for p in pages:
    url=BASE+p; code,body,sec=get(url)
    rows.append(f"| {p or 'index.html'} | {'OK' if code==200 else 'FAIL '+str(code)} | {sec:.2f} s | {len(body)/1024:.0f} KB |")
    for link in re.findall(r'<(?:img|script|link|a|source|video)\b[^>]*?\b(?:src|href|poster)="([^"#]+)',body.decode('utf-8','ignore')):
        full=urllib.parse.urljoin(url,link)
        if full.startswith(BASE): assets.setdefault(full,p or 'index.html')
for a,page in sorted(assets.items()):
    code,body,_=get(a)
    if code!=200: broken.append(f"- `{a[len(BASE):]}` on {page} ({code})")
    elif len(body)>(3_000_000 if a.endswith('.mp4') else 500_000): broken.append(f"- `{a[len(BASE):]}` is large ({len(body)//1024} KB); compress it")

now=datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=5,minutes=30)))
print(f"## Website report, {now:%d %b %Y, %H:%M} IST\n")
print("| Page | Status | Load (server) | HTML size |\n|---|---|---|---|")
print('\n'.join(rows))
print("\n### Problems to fix\n"+('\n'.join(broken) or 'None found.'))
print("\n### Google PageSpeed, home page, mobile (out of 100)")
q=[('url',BASE),('strategy','mobile')]+[('category',c) for c in ('performance','accessibility','best-practices','seo')]
if os.environ.get('PSI_KEY'): q.append(('key',os.environ['PSI_KEY']))
code,body,_=get('https://www.googleapis.com/pagespeedonline/v5/runPagespeed?'+urllib.parse.urlencode(q),120)
if code==200:
    for c in json.loads(body)['lighthouseResult']['categories'].values():
        print(f"- {c['title']}: {round((c['score'] or 0)*100)}")
else:
    print(f"Not available tonight (error {code}). Adding a free PSI_KEY secret usually fixes this.")
