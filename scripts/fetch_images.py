"""Downloads openly licensed photos from Wikimedia Commons and records their credits."""
import json,re,os,time,html,urllib.request,urllib.parse
SLOTS={'teaching':'oscilloscope','publications':'bookshelves','awards':'wind turbines','products.html':'printed circuit board','work.html':'soldering iron','videos.html':'industrial robot','Robotics':'robot'}
def get(u):
    return urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'djignesh02-site/1.0 (jpd.fetr@gmail.com)'}),timeout=60).read()
os.makedirs('images/open',exist_ok=True); out=json.load(open('data/images.json')); used={'File:'+v['title'] for v in out.values()}
for n,(slot,q) in enumerate(SLOTS.items()):
    u='https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode({'action':'query','format':'json','generator':'search','gsrsearch':q+' filetype:bitmap','gsrnamespace':6,'gsrlimit':25,'prop':'imageinfo','iiprop':'url|extmetadata|mime|size','iiurlwidth':960})
    pages=sorted(json.loads(get(u)).get('query',{}).get('pages',{}).values(),key=lambda p:p['index'])
    for p in pages:
        i=p['imageinfo'][0]; m=i['extmetadata']; lic=m.get('LicenseShortName',{}).get('value','')
        if i['mime']!='image/jpeg' or i['width']<i['height']*1.2 or p['title'] in used or not re.match(r'(CC0|Public domain|CC BY(-SA)? [0-9.]+)',lic): continue
        f=f'images/open/b{n:02d}.jpg'; open(f,'wb').write(get(i['thumburl'])); used.add(p['title'])
        out[slot]={'src':f,'title':p['title'][5:],'by':html.unescape(re.sub('<[^>]+>','',m.get('Artist',{}).get('value','Unknown'))).strip()[:60],'license':lic,'url':i['descriptionurl']}
        break
    time.sleep(8)
json.dump(out,open('data/images.json','w'),indent=1,ensure_ascii=False); print(len(out))
