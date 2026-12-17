(function(){
  var m=document.getElementById('menu');if(!m)return;
  var root=location.pathname.indexOf('/solar/')>-1?'../':'';
  var items=[['Software',root+'index.html#software'],['Courses',root+'courses.html'],['Consultancy',root+'consultancy.html'],['Register',root+'register.html']];
  var hrefs=[].map.call(m.querySelectorAll('a'),function(a){return a.getAttribute('href')});
  var first=m.querySelector('li');
  items.forEach(function(it){
    if(hrefs.some(function(h){return h&&(h===it[1]||h===it[1].replace('index.html',''))}))return;
    var li=document.createElement('li'),a=document.createElement('a');a.href=it[1];a.textContent=it[0];li.appendChild(a);
    first?m.insertBefore(li,first):m.appendChild(li);
  });
  // fold long menus into "More" (same markup as the home page)
  if(!m.querySelector('.nav-more')){
    var lis=[].slice.call(m.children);
    if(lis.length>8){
      var more=document.createElement('li');more.className='nav-more';
      more.innerHTML='<details><summary>More</summary><div class="nav-more-links"></div></details>';
      var box=more.querySelector('.nav-more-links');
      lis.slice(7).forEach(function(li){var a=li.querySelector('a');if(a)box.appendChild(a);li.remove()});
      m.appendChild(more);
      document.addEventListener('click',function(e){var d=more.querySelector('details');if(d.open&&!more.contains(e.target))d.open=false});
    }
  }
})();
(function(){
  var page=location.pathname.split('/').pop()||'index.html';
  document.querySelectorAll('#menu a').forEach(function(a){if(a.getAttribute('href')===page)a.setAttribute('aria-current','page')});
  var head=document.querySelector('header');
  if(head){if(!head.id)head.id='top';var s=document.createElement('a');s.className='skip';s.href='#'+head.id;s.textContent='Skip to content';document.body.prepend(s)}
  var bar=document.createElement('div');bar.className='progress';
  var up=document.createElement('button');up.className='top';up.textContent='Back to top';up.hidden=true;
  up.onclick=function(){scrollTo({top:0})};
  document.body.append(bar,up);
  addEventListener('scroll',function(){var m=document.documentElement.scrollHeight-innerHeight;bar.style.width=(m>0?scrollY/m*100:0)+'%';up.hidden=scrollY<600},{passive:true});
  var d=document.createElement('dialog');d.className='zoom';d.innerHTML='<img alt="">';d.onclick=function(){d.close()};document.body.append(d);
  document.querySelectorAll('.gallery img').forEach(function(i){i.tabIndex=0;
    function open(e){e.preventDefault();d.firstChild.src=i.src;d.firstChild.alt=i.alt;d.showModal()}
    i.addEventListener('click',open);i.addEventListener('keydown',function(e){if(e.key==='Enter')open(e)})});
})();
(function(){
  var w=document.querySelector('.hero .wrap');if(!w)return;
  var box=document.createElement('div');box.className='scope';
  box.innerHTML='<label>Try a buck converter: 24 V input, duty <b></b></label><input type="range" min="10" max="90" value="50" aria-label="Duty cycle"><canvas width="900" height="140"></canvas>';
  w.appendChild(box);
  var r=box.querySelector('input'),o=box.querySelector('b'),c=box.querySelector('canvas'),g=c.getContext('2d'),t=0;
  var still=matchMedia('(prefers-reduced-motion:reduce)').matches;
  function draw(){
    var d=r.value/100;o.textContent=r.value+'%, ideal output '+(24*d).toFixed(1)+' V';
    g.clearRect(0,0,900,140);g.lineWidth=2;g.strokeStyle='#d9a441';g.beginPath();
    for(var x=0;x<900;x++){var y=((x+t)%90)/90<d?20:120;x?g.lineTo(x,y):g.moveTo(x,y)}g.stroke();
    g.strokeStyle='#6fc2e8';g.beginPath();g.moveTo(0,120-100*d);g.lineTo(900,120-100*d);g.stroke();
    if(!still){t+=1;requestAnimationFrame(draw)}
  }
  r.oninput=function(){if(still)draw()};draw();
})();
fetch('data/images.json').then(function(r){return r.json()}).then(function(d){
  var page=location.pathname.split('/').pop()||'index.html';
  function add(host,v,after){
    if(!host||!v)return;
    var f=document.createElement('figure');f.className='photo';
    var i=document.createElement('img');i.src=v.src;i.alt='Illustrative photo: '+v.title.replace(/\.\w+$/,'');i.loading='lazy';
    var c=document.createElement('figcaption'),a=document.createElement('a');a.href=v.url;a.textContent='Illustrative photo by '+v.by+', '+v.license+', Wikimedia Commons (cropped)';
    c.appendChild(a);f.append(i,c);after?after.after(f):host.appendChild(f);
  }
  if(page==='index.html')['services','process','research','teaching','publications','experience','awards'].forEach(function(id){
    var s=document.getElementById(id),h=s&&s.querySelector('h2');if(h)add(h.parentNode,d[id],h)});
  else{
    add(document.querySelector('header .wrap'),d[page]);
    document.querySelectorAll('main h2').forEach(function(h){add(h.parentNode,d[h.textContent],h)});
  }
}).catch(function(){});
(function(){var p=location.pathname.split('/').pop()||'index.html';if(/enquiry|privacy/.test(p))return;var s=document.createElement('script');s.src='leads.js';s.defer=true;document.body.appendChild(s)})();
