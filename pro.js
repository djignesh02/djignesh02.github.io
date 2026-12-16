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
