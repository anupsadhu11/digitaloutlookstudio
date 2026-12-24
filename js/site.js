(function(){
  var N='917439777879', DEF='Hi Digital Outlook Studio! I want to grow my business online.';
  var ua=navigator.userAgent||'';
  var isMobile=/Android|iPhone|iPad|iPod|Mobile|Opera Mini|IEMobile/i.test(ua)||(navigator.maxTouchPoints>1&&/Macintosh/.test(ua));
  var enc=encodeURIComponent;
  function appLink(t){return 'https://api.whatsapp.com/send?phone='+N+'&text='+enc(t);}   // opens WhatsApp app directly on phones
  function webLink(t){return 'https://web.whatsapp.com/send?phone='+N+'&text='+enc(t);}
  function deskApp(t){return 'whatsapp://send?phone='+N+'&text='+enc(t);}
  function waMe(t){return 'https://wa.me/'+N+'?text='+enc(t);}                              // universal link for QR

  var qrQueue=[], qrLoading=false;
  function withQR(fn){
    if(window.qrcode){ fn(); return; }
    qrQueue.push(fn);
    if(qrLoading) return; qrLoading=true;
    var s=document.createElement('script'); s.src='qr.js';
    s.onload=function(){ qrQueue.forEach(function(f){f();}); qrQueue=[]; };
    document.head.appendChild(s);
  }
  function drawQR(el,t,cell){ withQR(function(){ var q=qrcode(0,'M'); q.addData(waMe(t)); q.make(); el.innerHTML=q.createSvgTag({cellSize:cell||3,margin:2,scalable:true}); }); }

  /* ---- mobile menu & services dropdown ---- */
  var mb=document.getElementById('menu-btn'), mnav=document.getElementById('mnav');
  if(mb&&mnav){
    mb.addEventListener('click',function(){
      var o=mnav.classList.toggle('open'); document.body.classList.toggle('menu-open',o);
      mb.setAttribute('aria-expanded',o?'true':'false');
    });
    mnav.addEventListener('click',function(e){ if(e.target.closest('a')){ mnav.classList.remove('open'); document.body.classList.remove('menu-open'); mb.setAttribute('aria-expanded','false'); } });
  }
  document.querySelectorAll('.dd>button').forEach(function(b){
    b.addEventListener('click',function(e){ e.stopPropagation(); var d=b.parentNode; var o=d.classList.toggle('open'); b.setAttribute('aria-expanded',o?'true':'false'); });
  });
  document.addEventListener('click',function(){ document.querySelectorAll('.dd.open').forEach(function(d){d.classList.remove('open');}); });

  /* ---- WhatsApp chat box ---- */
  var fab=document.getElementById('fab'), panel=document.getElementById('wa-panel'), hint=document.getElementById('fab-hint');
  var msg=document.getElementById('wp-msg'), desk=document.getElementById('wp-desk');

  function send(t){
    t=(t||'').trim()||DEF;
    try{ if(window.fbq) fbq('track','Contact'); if(window.gtag) gtag('event','whatsapp_click'); }catch(e){}
    if(isMobile){ window.location.href=appLink(t); }
    else { window.open(webLink(t),'_blank','noopener'); }
  }
  function refreshDesk(){
    if(isMobile||!msg) return;
    var t=msg.value.trim()||DEF;
    document.getElementById('wp-web').href=webLink(t);
    document.getElementById('wp-app').href=deskApp(t);
    drawQR(document.getElementById('wp-qr'),t,3);
  }
  function open(prefill){
    if(!panel){ send(prefill); return; }
    panel.hidden=false; fab.classList.add('open'); fab.setAttribute('aria-expanded','true'); hint.classList.remove('show');
    if(prefill) msg.value=prefill;
    if(!isMobile){ desk.hidden=false; refreshDesk(); setTimeout(function(){msg.focus();},50); }
  }
  function close(){ panel.hidden=true; fab.classList.remove('open'); fab.setAttribute('aria-expanded','false'); }

  if(fab&&panel){
    fab.addEventListener('click',function(){ panel.hidden?open():close(); });
    panel.querySelector('.wp-close').addEventListener('click',close);
    document.addEventListener('keydown',function(e){ if(e.key==='Escape'&&!panel.hidden) close(); });
    panel.querySelectorAll('[data-q]').forEach(function(b){ b.addEventListener('click',function(){ send(b.getAttribute('data-q')); }); });
    document.getElementById('wp-form').addEventListener('submit',function(e){ e.preventDefault(); send(msg.value); });
    msg.addEventListener('keydown',function(e){ if(e.key==='Enter'&&!e.shiftKey){ e.preventDefault(); send(msg.value); } });
    var qt; msg.addEventListener('input',function(){ clearTimeout(qt); qt=setTimeout(refreshDesk,300); });
    // Gentle nudge after 6 seconds, once per visit
    setTimeout(function(){ if(panel.hidden){ hint.classList.add('show'); setTimeout(function(){hint.classList.remove('show');},5000); } },6000);
  }

  // Every WhatsApp button: one tap straight into the chat on phones; on computers, open the chat box prefilled.
  document.querySelectorAll('[data-wa]').forEach(function(a){
    var t=a.getAttribute('data-wa');
    a.href=isMobile?appLink(t):webLink(t);
    a.rel='noopener';
    a.addEventListener('click',function(e){
      e.preventDefault();
      if(isMobile){ send(t); } else { open(t); }
    });
  });

  // QR code on the contact page
  var cq=document.getElementById('contact-qr'); if(cq) drawQR(cq,DEF,4);

  var yr=document.getElementById('yr'); if(yr) yr.textContent=new Date().getFullYear();
})();

/* ---- share a game: phone share sheet, else WhatsApp ---- */
(function(){
  document.querySelectorAll('[data-share]').forEach(function(b){
    b.addEventListener('click',function(e){
      e.preventDefault();
      var t=b.getAttribute('data-share'), title=b.getAttribute('data-share-title')||document.title;
      var m=t.match(/https?:\/\/\S+/), url=m?m[0]:location.href, text=t.replace(url,'').trim();
      if(navigator.share){ navigator.share({title:title,text:text,url:url}).catch(function(){}); return; }
      window.open('https://api.whatsapp.com/send?text='+encodeURIComponent(t),'_blank','noopener');
    });
  });
})();
