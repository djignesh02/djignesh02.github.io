import json,re,os,time,html,urllib.request,urllib.parse
Q={'publication':['academic journals shelf','scientific journals library'],'ai':['artificial neural network computer','server room data center'],'thesis':['writing notebook laptop desk','student writing laptop library'],'phd':['researcher laboratory electronics','engineer oscilloscope laboratory'],'hardware':['soldering circuit board','PCB soldering hands']}
def get(u):
    time.sleep(4)
    return urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'djignesh02-site/1.0 (jpd.fetr@gmail.com)'}),timeout=60).read()
os.makedirs('images/open/cand',exist_ok=True); out={}
for slot,qs in Q.items():
    n=0
    for q in qs:
        try:
            u='https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode({'action':'query','format':'json','generator':'search','gsrsearch':q+' filetype:bitmap','gsrnamespace':6,'gsrlimit':30,'prop':'imageinfo','iiprop':'url|extmetadata|mime|size','iiurlwidth':960})
            got=0
            for p in sorted(json.loads(get(u)).get('query',{}).get('pages',{}).values(),key=lambda p:p['index']):
                i=p['imageinfo'][0]; m=i['extmetadata']; lic=m.get('LicenseShortName',{}).get('value','')
                if i['mime']!='image/jpeg' or i['width']<1200 or i['width']<i['height']*1.2 or not re.match(r'(CC0|Public domain|CC BY(-SA)? [0-9.]+)',lic): continue
                f=f'images/open/cand/{slot}{n}.jpg'; open(f,'wb').write(get(i['thumburl']))
                out[f]={'src':f,'title':p['title'][5:],'by':html.unescape(re.sub('<[^>]+>','',m.get('Artist',{}).get('value','Unknown'))).strip()[:60],'license':lic,'url':i['descriptionurl']}
                n+=1; got+=1
                if got==4: break
        except Exception as e: print(q,e)
json.dump(out,open('images/open/cand/meta.json','w'),indent=1,ensure_ascii=False)
