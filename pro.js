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
