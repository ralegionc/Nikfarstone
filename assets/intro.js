(function(){
  var d=document.documentElement;
  if(d.className.indexOf('intro-on')<0) return;
  var el=document.getElementById('intro');
  if(!el){ d.className=d.className.replace(' intro-on',''); return; }
  try{ sessionStorage.setItem('nfs-intro','1'); }catch(e){}

  var polish=d.className.indexOf('intro-polish')>=0;
  var loader=d.className.indexOf('intro-load')>=0;
  var HOLD=polish?820:560;   /* when the exit begins */
  var OUT=polish?620:700;    /* how long the exit takes */
  if(loader) OUT=560;

  var done=false, evts=['click','touchstart','keydown','wheel'];
  function release(){ evts.forEach(function(t){ window.removeEventListener(t,skip); }); }
  function finish(fast){
    if(done) return; done=true; release();
    if(fast) el.classList.add('fast');
    el.classList.add('cut');
    setTimeout(function(){
      el.style.display='none';
      d.className=d.className.replace(' intro-on','');
    }, fast?300:OUT);
  }
  function skip(){ finish(true); }
  evts.forEach(function(t){ window.addEventListener(t,skip,{passive:true}); });

  setTimeout(function(){ el.classList.add('slice'); },50);

  if(loader){
    /* Steps run in the order a real job moves through the shop. */
    var STEPS=[
      [ 0,'Selecting your slab'],
      [20,'Templating the room'],
      [40,'Cutting on the bridge saw'],
      [60,'Polishing the surface'],
      [82,'Setting it in place']
    ];
    try{
      if((localStorage.getItem('nfs-lang')||'en')==='fr' && typeof STEPS_FR!=='undefined'){
        for(var q=0;q<STEPS.length && q<STEPS_FR.length;q++) STEPS[q][1]=STEPS_FR[q];
      }
    }catch(e){}
    var pctEl=document.getElementById('loadPct'),
        barEl=document.getElementById('loadBar'),
        stepEl=document.getElementById('loadStep');

    /* real progress: every non-lazy image on the page, plus webfonts */
    var imgs=[].slice.call(document.images).filter(function(i){
      return i.getAttribute('loading')!=='lazy';
    });
    var total=imgs.length+1, hit=0;
    function bump(){ hit++; }
    imgs.forEach(function(i){
      if(i.complete && i.naturalWidth>0) bump();
      else { i.addEventListener('load',bump); i.addEventListener('error',bump); }
    });
    if(document.fonts && document.fonts.ready) document.fonts.ready.then(bump, bump);
    else bump();

    var MIN=3000, MAX=5400, t0=Date.now(), shown=0, stepIdx=-1, swapT=null;
    var iv=setInterval(function(){
      /* Value is derived from elapsed time, not accumulated per tick, so a
         throttled background tab still shows the correct number when the
         tab is refocused instead of drifting behind. */
      var ms=Date.now()-t0;
      var ramp=ms/MIN*100;                 /* floor: can't flash past     */
      var real=hit/total*100;              /* ceiling: can't outrun truth */
      var pct=Math.min(ramp, real);
      if(ms>=MAX) pct=100;
      if(pct>shown) shown=pct;             /* never counts backwards */
      var v=Math.min(100, Math.round(shown));
      pctEl.textContent=v;
      barEl.style.width=v+'%';

      var want=0;
      for(var i=0;i<STEPS.length;i++){ if(v>=STEPS[i][0]) want=i; }
      if(want!==stepIdx){
        stepIdx=want;
        stepEl.classList.add('swap');
        /* Only schedule when nothing is pending, and let that pending
           callback read the LATEST step. Cancelling and rescheduling
           instead would starve the caption whenever bands change faster
           than the fade, and it would never update at all. */
        if(!swapT){
          swapT=setTimeout(function(){
            stepEl.textContent=STEPS[stepIdx][1];
            stepEl.classList.remove('swap');
            swapT=null;
          },120);
        }
      }

      if(v>=100){ clearInterval(iv); setTimeout(function(){ finish(false); },200); }
    },16);
    setTimeout(function(){ clearInterval(iv); finish(true); },7500);  /* hard cap */
  } else {
    setTimeout(function(){ finish(false); },HOLD);
    setTimeout(function(){ finish(true); },2800);   /* safety cap */
  }
})();