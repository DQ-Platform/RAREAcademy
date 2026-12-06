/* RARE Academy – preloader idarəsi: minimum göstərmə müddəti + sayt yükləndikdə solma */
(function(){
  var pre=document.getElementById('rare-pre'); if(!pre) return;
  var root=document.documentElement, bar=pre.querySelector('.rp-bar b');
  var MIN=2100, MAX=7000, t0=Date.now(), done=false;
  function finish(){
    if(done) return; done=true;
    if(bar) bar.style.transform='scaleX(1)';
    setTimeout(function(){
      pre.classList.add('rp-out'); root.classList.remove('rp-lock');
      setTimeout(function(){ if(pre.parentNode) pre.parentNode.removeChild(pre); },1000);
    },280);
  }
  function ready(){ var w=Math.max(0,MIN-(Date.now()-t0)); setTimeout(finish,w); }
  // yüklənmə irəliləyişi (real resurs sayı yoxdur – yumşaq doldurma)
  var p=0.08, iv=setInterval(function(){
    if(done){clearInterval(iv);return;}
    p+= (0.88-p)*0.08; if(bar) bar.style.transform='scaleX('+p.toFixed(3)+')';
  },120);
  if(document.readyState==='complete') ready(); else window.addEventListener('load',ready);
  setTimeout(finish,MAX); // təhlükəsizlik: heç vaxt ilişib qalmasın
})();
