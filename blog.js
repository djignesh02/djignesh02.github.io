fetch('data/blog.json',{cache:'no-store'}).then(function(r){return r.json()}).then(function(posts){
  if(!posts.length)return;
  var box=document.getElementById('posts');box.textContent='';
  function el(t,x,p){var n=document.createElement(t);n.textContent=x;p.appendChild(n);return n}
  posts.forEach(function(post){
    var a=el('article','',box);a.className='card post';el('h2','Research digest, '+post.date,a);
    post.papers.forEach(function(q){
      var link=el('a',q.title,el('h3','',a));link.href=q.link;
      el('p',q.authors,a).className='by';el('p',q.excerpt,a);
    });
  });
}).catch(function(){});
