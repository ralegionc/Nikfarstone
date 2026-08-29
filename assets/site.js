window.__NFSERR=[];addEventListener('error',function(e){window.__NFSERR.push(e.message)});
/* Format support is decided once, at the very top: the card builder runs
   before the old position of this block, so IMGEXT was still undefined and
   every tile src came out as "p1undefined". */
var IMGEXT=(function(){
  try{
    var c=document.createElement('canvas');
    return c.toDataURL('image/webp').indexOf('data:image/webp')===0 ? '.webp' : '.jpg';
  }catch(e){ return '.jpg'; }
})();
/* ============================================================
   Procedural stone. The hero, the band and the closing panel are
   full slabs of Calacatta generated in the browser from noise.
   ============================================================ */
function makeNoise(seed){
  var perm=new Uint8Array(512), base=new Uint8Array(256), i, j, t;
  for(i=0;i<256;i++) base[i]=i;
  var s=(seed>>>0)||1;
  function rnd(){ s=(s*1664525+1013904223)>>>0; return s/4294967296; }
  for(i=255;i>0;i--){ j=(rnd()*(i+1))|0; t=base[i]; base[i]=base[j]; base[j]=t; }
  for(i=0;i<512;i++) perm[i]=base[i&255];
  function fade(t){ return t*t*t*(t*(t*6-15)+10); }
  function grad(h,x,y){ switch(h&3){ case 0: return x+y; case 1: return -x+y; case 2: return x-y; default: return -x-y; } }
  return function(x,y){
    var xi=Math.floor(x), yi=Math.floor(y), X=xi&255, Y=yi&255, xf=x-xi, yf=y-yi;
    var u=fade(xf), v=fade(yf);
    var aa=perm[perm[X]+Y], ab=perm[perm[X]+Y+1], ba=perm[perm[X+1]+Y], bb=perm[perm[X+1]+Y+1];
    var x1=grad(aa,xf,yf)+u*(grad(ba,xf-1,yf)-grad(aa,xf,yf));
    var x2=grad(ab,xf,yf-1)+u*(grad(bb,xf-1,yf-1)-grad(ab,xf,yf-1));
    return x1+v*(x2-x1);
  };
}
function fbm(n,x,y,oct){ var a=1,f=1,s=0,nm=0; for(var i=0;i<oct;i++){ s+=a*n(x*f,y*f); nm+=a; a*=.5; f*=2.02; } return s/nm; }
function mix(c1,c2,t){ return [c1[0]+(c2[0]-c1[0])*t, c1[1]+(c2[1]-c1[1])*t, c1[2]+(c2[2]-c1[2])*t]; }

/* vein2 is the warm secondary seam — the gold in Calacatta Oro. It is
   what separates a luxury stone from a grey one. */
var STONES={
  /* ax squashes the x sample so features sweep sideways instead of
     curling; vAxis:'y' turns the sine bands horizontal. Together they
     give a mostly-white field crossed by a few decisive veins. */
  calacatta: {base:[251,249,245], mid:[240,237,231], vein:[ 88, 93, 97], vein2:[176,140, 88], veinSoft:[188,192,195], freq:0.80, warp:1.6, sharp:22, sharp2:12, grain:.010, oct:4, warpOct:2, zoom:.45, haloMix:.50, veinMix:1.00, vein2Mix:.45, mottle:.14, crystal:0, ax:0.5, vAxis:'y'},
  marble:    {base:[250,249,246], mid:[224,225,223], vein:[118,124,128], vein2:null, freq:2.0, warp:3.6, sharp: 6, sharp2:0, grain:.020, oct:6, veinMix:1.00, vein2Mix:0, mottle:.30, crystal:0},
  quartz:    {base:[252,251,249], mid:[240,239,234], vein:[203,205,202], vein2:null, freq:1.1, warp:1.6, sharp: 3, sharp2:0, grain:.030, oct:5, veinMix:0.32, vein2Mix:0, mottle:.25, crystal:.040},
  granite:   {base:[ 96, 95, 90], mid:[168,165,156], vein:[228,225,217], vein2:null, freq:1.0, warp:7.0, sharp: 1, sharp2:0, grain:.055, oct:7, veinMix:0.00, vein2Mix:0, mottle:1.00, crystal:.130},
  porcelain: {base:[249,247,243], mid:[228,225,217], vein:[178,175,167], vein2:null, freq:0.9, warp:2.8, sharp: 4, sharp2:0, grain:.014, oct:5, veinMix:0.75, vein2Mix:0, mottle:.35, crystal:0},
  quartzite: {base:[247,248,245], mid:[213,219,213], vein:[126,142,134], vein2:null, freq:0.9, warp:3.0, sharp: 5, sharp2:0, grain:.012, oct:4, veinMix:1.00, vein2Mix:0, mottle:.25, crystal:0}
};

function paintStone(canvas,kind,seed,w,h){
  if(!canvas) return;
  var S=STONES[kind]||STONES.marble;
  canvas.width=w; canvas.height=h;
  var ctx=canvas.getContext('2d'), img=ctx.createImageData(w,h), d=img.data;
  var n1=makeNoise(seed), n2=makeNoise(seed*7919+13);
  var scale=3.0/Math.max(w,h)*(S.zoom||1), wOct=S.warpOct||4;
  for(var y=0;y<h;y++){
    for(var x=0;x<w;x++){
      var px=x*scale*(S.ax||1), py=y*scale*(S.ay||1);
      /* a SMOOTH warp field (few octaves) makes veins sweep; a noisy
         one makes them curl into squiggles. */
      var q=fbm(n1,px,py,wOct);
      var r=fbm(n1,px+4.1*q+1.7,py+2.3*q+9.2,wOct);
      var w2=fbm(n2,px+S.warp*r,py+S.warp*r,S.oct);
      var axisv=(S.vAxis==='y')?py:px;

      var body=(w2+1)*.5;
      var mot=(fbm(n2,px*3.2+31,py*3.2+17,4)+1)*.5;
      var t=body*(1-S.mottle)+mot*S.mottle;
      if(t<0)t=0; else if(t>1)t=1;
      var c=mix(S.base,S.mid,t);

      var vein=0;
      if(S.veinMix>0){
        var sv=Math.abs(Math.sin((axisv*S.freq+w2*S.warp)*Math.PI));
        /* real veins are a dark core inside a soft grey halo */
        if(S.haloMix){
          var halo=Math.pow(1-sv,Math.max(1,S.sharp*0.16))*S.haloMix;
          if(halo>0) c=mix(c,S.veinSoft||S.mid,halo>1?1:halo);
        }
        vein=Math.pow(1-sv,S.sharp)*S.veinMix;
      }
      if(S.vein2 && S.vein2Mix>0){
        var sg=Math.abs(Math.sin((axisv*S.freq*0.62+w2*S.warp*1.25+2.1)*Math.PI));
        var g2=Math.pow(1-sg,S.sharp2)*S.vein2Mix;
        if(g2>0) c=mix(c,S.vein2,g2>1?1:g2);
      }
      if(vein>0) c=mix(c,S.vein,vein>1?1:vein);
      var g=n2(px*70,py*70)*S.grain*255;
      if(S.crystal>0){
        var k=n1(px*165+9,py*165+5);
        if(k>.38) g+=S.crystal*255; else if(k<-.38) g-=S.crystal*200;
      }
      var i=(y*w+x)*4;
      d[i]  =Math.max(0,Math.min(255,c[0]+g));
      d[i+1]=Math.max(0,Math.min(255,c[1]+g));
      d[i+2]=Math.max(0,Math.min(255,c[2]+g));
      d[i+3]=255;
    }
  }
  ctx.putImageData(img,0,0);
}

/* A full-bleed canvas must be painted at its OWN box size. Painting a
   fixed 700x400 and letting object-fit stretch it means a 2x upscale on
   desktop and a 2.7x blow-up of a thin sliver on a tall phone screen —
   which reads as a blurry smear, not stone. */
function fitStone(canvas,kind,seed,maxLong){
  if(!canvas) return;            /* section not on this page */
  var r=canvas.getBoundingClientRect();
  var w=Math.max(2,Math.round(r.width)), h=Math.max(2,Math.round(r.height));
  var lng=Math.max(w,h);
  if(lng>maxLong){ var k=maxLong/lng; w=Math.max(2,Math.round(w*k)); h=Math.max(2,Math.round(h*k)); }
  paintStone(canvas,kind,seed,w,h);
}

var jobs=[];

(function buildMaterials(){
  var grid=document.getElementById('matgrid');
  if(!grid) return;                 /* section not on this page */
  var frag=document.createDocumentFragment();
  /* photographs of real stone - the generated textures read as the weakest
     images on a page where everything else is a photograph */
  var kinds=[['Calacatta','m1',24],['Carrara','m2',31],['Nero','m3',18],
             ['Lino','m4',22],['Verde','m5',14]];
  kinds.forEach(function(k,i){
    var a=document.createElement('a');
    a.className='mat rv'; a.href='#'; a.setAttribute('data-d',String(Math.min(4,i)));
    a.innerHTML='<div class="mat-face"><img src="assets/stone/'+k[1]+IMGEXT+
        '" alt="'+k[0]+' stone" loading="lazy" decoding="async"><span class="sheen"></span></div>'+
      '<div class="mat-row"><b>'+k[0]+'</b><i>'+k[2]+' shades</i></div>';
    frag.appendChild(a);
  });
  grid.appendChild(frag);
})();

var closeStone=document.getElementById('closeStone');
var bandStone=document.getElementById('bandStone');

(function run(){
  /* Generated stone is kept for the SWATCHES, where it reads as a
     material sample. It is not convincing at hero scale — the hero is
     a real photograph of real work. */
  var queue=[
    function(){ fitStone(closeStone,'calacatta',9110,900); },
    function(){ fitStone(bandStone,'calacatta',3311,700); }
  ];
  jobs.forEach(function(j){ queue.push(function(){ paintStone(j[0],j[1],j[2],j[3],j[4]); }); });

  (function step(){
    if(!queue.length) return;
    try{ queue.shift()(); }catch(e){ /* keep painting the rest */ }
    setTimeout(step,0);
  })();

  /* repaint the big surfaces when the box changes shape */
  var t;
  addEventListener('resize',function(){
    clearTimeout(t);
    t=setTimeout(function(){
      fitStone(closeStone,'calacatta',9110,900);
      fitStone(bandStone,'calacatta',3311,700);
    },260);
  });
})();

/* ---------- project showcase + detail ---------- */
/* SAMPLE DATA - plausible stand-ins, not real job records.
     Replace before this goes live. */
var PROJECTS=[
  {id:'p1', n:2, kind:'Kitchen', title:'Marble island kitchen', sub:'Côte-Saint-Luc · 2025',
   text:'A full-height waterfall island cut from one slab, with the veining carried down both mitred ends so the pattern reads as continuous stone rather than three pieces meeting at a corner.',
   specs:[['Material','Calacatta Oro'],['Shade','A30607040'],['Edge','Mitred waterfall'],['Cabinetry','Satin white, handleless'],['Duration','6 weeks'],['Scope','Cabinetry + stone + install']]},

  {id:'p2', n:2, kind:'Bathroom', title:'Master bathroom', sub:'Outremont · 2024',
   text:'Twin basins on a single run of stone, with a wall-hung vanity and a walk-in shower. The countertop and the shower threshold were cut from the same slab so the tone matches exactly.',
   specs:[['Material','Statuario Vena'],['Shade','A30607045'],['Edge','Eased'],['Vanity','Wall-hung, soft-close'],['Duration','5 weeks'],['Scope','Cabinetry + stone + tile']]},

  {id:'p3', n:3, kind:'Closet', title:'Walk-in dressing room', sub:'Dollard-des-Ormeaux · 2025',
   text:'A full dressing room in warm oak and white lacquer — open hanging, glazed display for bags and shoes, drawer banks with felt-lined inserts, and a matching run scribed into the adjoining bedroom.',
   specs:[['Finish','Oak + warm white lacquer'],['Hardware','Soft-close, push-open'],['Lighting','Integrated LED, shelf-mounted'],['Linear feet','34 ft'],['Duration','4 weeks'],['Scope','Cabinetry + install']]},

  {id:'p4', n:3, kind:'Pantry', title:'Walk-in pantry', sub:'Ahuntsic · 2024',
   text:'Floor-to-ceiling pantry storage with adjustable shelving throughout, a deep run for dry goods and a stone counter for small appliances — cut from an offcut of the kitchen island slab.',
   specs:[['Finish','White lacquer'],['Shelving','Fully adjustable'],['Counter','Island offcut'],['Interior','Birch ply'],['Duration','3 weeks'],['Scope','Cabinetry + install']]},

  {id:'p5', n:2, kind:'Storage', title:'Library &amp; storage wall', sub:'Saint-Laurent · 2025',
   text:'A wall-width library in stained oak, built as one run in our shop and fitted in sections. Adjustable shelving, a concealed cable route behind the uprights and a bench seat at the base.',
   specs:[['Finish','Stained oak'],['Shelving','Adjustable, 32mm'],['Height','To ceiling'],['Detail','Concealed cable route'],['Duration','4 weeks'],['Scope','Millwork + install']]},

  {id:'p6', n:2, kind:'Living', title:'Media wall &amp; living', sub:'Laval · 2024',
   text:'A walnut feature wall running the length of the living room, with a floating bench, concealed LED beneath it and a stone hearth surround carried through from the kitchen in the same finish.',
   specs:[['Material','Nero Marquina'],['Shade','A30607042'],['Veneer','Walnut, book-matched'],['Lighting','Concealed LED'],['Duration','5 weeks'],['Scope','Millwork + stone']]}
];

(function showcase(){
  var grid=document.getElementById('projGrid');
  if(!grid) return;
  var frag=document.createDocumentFragment();
  PROJECTS.forEach(function(pr,i){
    var b=document.createElement('button');
    b.type='button'; b.className='card rv'; b.setAttribute('data-d',String(Math.min(4,i%3)));
    b.setAttribute('aria-haspopup','dialog');
    b.innerHTML=
      '<div class="card-img">'+
        '<img src="assets/projects/'+pr.id+IMGEXT+'" alt="'+pr.title.replace(/&amp;/g,'and')+'" loading="lazy" decoding="async">'+
        '<span class="card-reveal"><b>'+((pr.specs&&pr.specs[0])?pr.specs[0][1]:pr.kind)+'</b>'+'<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'+'</span>'+
      '</div>'+
      '<div class="card-row"><b>'+pr.title+'</b><i>'+pr.kind+'</i></div>'+
      '<div class="card-sub">'+pr.sub+(pr.n>1?' · '+pr.n+' photos':'')+'</div>';
    b.addEventListener('click',function(){ openSheet(i, b.querySelector('img')); });
    frag.appendChild(b);
  });
  grid.appendChild(frag);
})();

var sheet=document.getElementById('sheet'), sheetIdx=0, imgIdx=0, lastFocus=null;
var sheetImg=document.getElementById('sheetImg'),
    sheetThumbs=document.getElementById('sheetThumbs'),
    sheetCount=document.getElementById('sheetCount');

function src(pr,k){ return 'assets/projects/'+pr.id+'-'+k+IMGEXT; }

function showImage(k,animate){
  var pr=PROJECTS[sheetIdx];
  imgIdx=k;
  sheetCount.textContent=(k)+' / '+pr.n;
  [].forEach.call(sheetThumbs.children,function(b,i){
    b.setAttribute('aria-current', (i+1===k)?'true':'false');
  });
  if(animate){
    sheetImg.classList.add('fading');
    setTimeout(function(){
      sheetImg.src=src(pr,k);
      sheetImg.classList.remove('fading');
    },200);
  } else {
    sheetImg.src=src(pr,k);
  }
}

function fillSheet(i){
  var pr=PROJECTS[i]; sheetIdx=i;
  document.getElementById('sheetKind').innerHTML=pr.kind+' · '+pr.sub;
  document.getElementById('sheetTitle').innerHTML=pr.title;
  document.getElementById('sheetText').textContent=pr.text;
  document.getElementById('sheetSpecs').innerHTML=pr.specs.map(function(r){
    return '<div><dt>'+r[0]+'</dt><dd>'+r[1]+'</dd></div>';
  }).join('');

  sheetThumbs.innerHTML='';
  sheetThumbs.style.display = pr.n>1 ? 'flex' : 'none';
  sheetCount.style.display  = pr.n>1 ? 'block' : 'none';
  if(pr.n>1){
    for(var k=1;k<=pr.n;k++){
      (function(k){
        var b=document.createElement('button');
        b.type='button';
        b.setAttribute('aria-label','Photo '+k+' of '+pr.n);
        b.innerHTML='<img src="assets/projects/'+pr.id+'-'+k+'-t'+IMGEXT+'" alt="" loading="lazy">';
        b.addEventListener('click',function(){ if(k!==imgIdx) showImage(k,true); });
        sheetThumbs.appendChild(b);
      })(k);
    }
  }
  showImage(1,false);
  sheet.querySelector('.sheet-box').scrollTop=0;
}

/* FLIP: clone the clicked tile and fly it into the detail slot, so the
   photo the visitor pointed at is visibly the one that opens. */
function flyIn(fromImg){
  if(!fromImg) return;
  if(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var a=fromImg.getBoundingClientRect();
  var b=document.querySelector('.sheet-img').getBoundingClientRect();
  if(!a.width || !b.width) return;

  var ghost=document.createElement('img');
  ghost.src=fromImg.currentSrc||fromImg.src;
  ghost.className='flip-ghost';
  ghost.alt='';
  ghost.style.left=b.left+'px'; ghost.style.top=b.top+'px';
  ghost.style.width=b.width+'px'; ghost.style.height=b.height+'px';
  document.body.appendChild(ghost);

  /* start it exactly on top of the tile, then release to its real slot */
  var dx=a.left-b.left, dy=a.top-b.top, sx=a.width/b.width, sy=a.height/b.height;
  ghost.style.transform='translate('+dx+'px,'+dy+'px) scale('+sx+','+sy+')';
  ghost.offsetHeight;
  sheet.classList.add('flying');
  ghost.style.transition='transform .58s cubic-bezier(.22,1,.36,1),opacity .2s ease .42s';
  ghost.style.transform='none';

  var cleared=false;
  function clear(){
    if(cleared) return; cleared=true;
    sheet.classList.remove('flying');
    sheet.classList.add('in');
    if(ghost.parentNode) ghost.parentNode.removeChild(ghost);
  }
  ghost.addEventListener('transitionend',function(e){ if(e.propertyName==='transform') clear(); });
  setTimeout(clear,900);   /* never strand the panel if the event is missed */
}

function openSheet(i,fromImg){
  lastFocus=document.activeElement;
  fillSheet(i);
  sheet.hidden=false; sheet.classList.add('on');
  document.body.classList.add('locked');
  if(fromImg){ flyIn(fromImg); }
  else { sheet.classList.add('in'); }
  document.getElementById('sheetClose').focus();
}
function closeSheet(){
  sheet.classList.remove('on','in','flying'); sheet.hidden=true;
  document.body.classList.remove('locked');
  var g=document.querySelector('.flip-ghost'); if(g) g.remove();
  if(lastFocus && lastFocus.focus) lastFocus.focus();
}
function step(n){
  var next=(sheetIdx+n+PROJECTS.length)%PROJECTS.length;
  fillSheet(next);
}

if(sheet){
  document.getElementById('sheetClose').addEventListener('click',closeSheet);
  document.getElementById('sheetVeil').addEventListener('click',closeSheet);
  document.getElementById('sheetPrev').addEventListener('click',function(){step(-1)});
  document.getElementById('sheetNext').addEventListener('click',function(){step(1)});
}
document.addEventListener('keydown',function(e){
  if(!sheet || sheet.hidden) return;
  if(e.key==='Escape') closeSheet();
  else if(e.key==='ArrowLeft') step(-1);
  else if(e.key==='ArrowRight') step(1);
  else if(e.key==='Tab'){
    /* keep focus inside the dialog while it is open */
    var f=sheet.querySelectorAll('button');
    var first=f[1], last=f[f.length-1];   /* f[0] is the backdrop */
    if(e.shiftKey && document.activeElement===first){ e.preventDefault(); last.focus(); }
    else if(!e.shiftKey && document.activeElement===last){ e.preventDefault(); first.focus(); }
  }
});

/* ---------- reveals (fail open: never leave the page blank) ---------- */
var rvs=document.querySelectorAll('.rv');
function revealAll(){ document.querySelectorAll('.rv').forEach(function(el){ el.classList.add('in'); }); }
if(!('IntersectionObserver' in window)){
  revealAll();
} else {
  var io=new IntersectionObserver(function(es){
    es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } });
  },{threshold:.08,rootMargin:'0px 0px -5% 0px'});
  rvs.forEach(function(el){ io.observe(el); });
  setTimeout(function(){ if(!document.querySelector('.rv.in')) revealAll(); },4000);
}
/* rvs above is a snapshot, so anything built LATER (the review rows) is never
   observed and stays at opacity:0 forever - and the 4s net does not catch it,
   because the static .rv elements did reveal. Late builders register here. */
window.__rvObserve=function(el){
  if(!el) return;
  if(typeof io!=='undefined' && io) io.observe(el);
  else el.classList.add('in');
};



/* ================= language (EN / FR) =================
   Quebec's Charter of the French Language expects a French version of a
   commercial site serving Quebec. The switch below is real, not a stub. */
var FR_DICT = {
  "Marble island kitchen": "Cuisine à îlot de marbre",
  "Walk-in dressing room": "Dressing walk-in",
  "Walk-in pantry": "Garde-manger walk-in",
  "Library &amp; storage wall": "Bibliothèque et mur de rangement",
  "Library & storage wall": "Bibliothèque et mur de rangement",
  "Media wall &amp; living": "Mur multimédia et séjour",
  "Media wall & living": "Mur multimédia et séjour","Materials": "Matériaux", "Process": "Procédé", "Projects": "Réalisations", "Showroom": "Salle d’exposition", "FAQ": "FAQ", "Skip to content": "Aller au contenu", "Cabinetmakers &amp; stone fabricators · Saint-Laurent": "Ébénistes et façonneurs de pierre · Saint-Laurent", "The slab you choose<br>is the slab <em>we cut.</em>": "La dalle que vous choisissez<br>est celle que <em>nous taillons.</em>", "We keep our own inventory, fabricate in our own shop and install with our own crew. Nothing is subcontracted, and nothing is substituted between the showroom floor and your kitchen.": "Nous gardons notre propre inventaire, façonnons dans notre atelier et installons avec notre équipe. Rien n’est sous-traité, et rien n’est substitué entre la salle d’exposition et votre cuisine.", "Book a showroom visit": "Réserver une visite", "View the collection": "Voir la collection", "Years in Montréal": "Ans à Montréal", "Slabs in stock": "Dalles en stock", "The collection": "La collection", "Five stones,<br>all of them<br>on the floor": "Cinq pierres,<br>toutes<br>sur le plancher", "Not a catalogue you order from — an inventory you walk through. Every shade below is racked at Henri-Bourassa today, and the one you choose goes on your contract by its own number.": "Pas un catalogue à commander — un inventaire à parcourir. Chaque teinte ci-dessous est en rack à Henri-Bourassa aujourd’hui, et celle que vous choisissez est inscrite à votre contrat par son numéro.", "See the full library": "Voir la bibliothèque", "Why it matters": "Pourquoi ça compte", "Veining runs once.<br><em>Cut it twice and<br>the room knows.</em>": "Le veinage ne passe qu’une fois.<br><em>Coupez deux fois et<br>la pièce le sait.</em>", "How we fabricate": "Notre façonnage", "Templating": "Gabarit", "Digital, to the millimetre": "Numérique, au millimètre", "Layout approval": "Approbation", "You sign off before we cut": "Vous approuvez avant la coupe", "Edges": "Chants", "Mitred, bullnose, waterfall": "Onglet, arrondi, cascade", "Install": "Installation", "Our own crew, never a sub": "Notre équipe, jamais un sous-traitant", "Capability": "Savoir-faire", "Three trades under one roof,<br>and one invoice at the end": "Trois métiers sous un même toit,<br>et une seule facture", "Cabinetry": "Ébénisterie", "Kitchens, walk-in closets, vanities and millwork, built to your measurements in our shop rather than ordered flat-pack and assembled on site.": "Cuisines, walk-in, vanités et menuiserie, fabriqués à vos mesures dans notre atelier plutôt que commandés en kit et assemblés sur place.", "Lead time 6–8 weeks": "Délai de 6 à 8 semaines", "Stone fabrication": "Façonnage de pierre", "Templating, cutting, edge profiles, waterfall ends, sink cut-outs and seaming — all in-house. You approve the slab layout before a blade touches it.": "Gabarit, coupe, profils de chants, cascades, découpes d’évier et joints — tout à l’interne. Vous approuvez le calepinage avant qu’une lame ne touche la dalle.", "Template to install 7–10 days": "Du gabarit à la pose : 7 à 10 jours", "Renovation": "Rénovation", "Plumbing, electrical, tile and finishing when the room needs more than new cabinets. Licensed and insured, so one contract covers the whole job.": "Plomberie, électricité, céramique et finition quand la pièce demande plus que des armoires. Licenciés et assurés, donc un seul contrat couvre le tout.", "Process": "Procédé", "From the rack<br>to your kitchen": "Du rack<br>à votre cuisine", "Five stages, one company. You approve the slab layout before a blade touches it, and the crew who templates your room is the crew who installs it.": "Cinq étapes, une seule entreprise. Vous approuvez le calepinage avant la coupe, et l’équipe qui prend les mesures est celle qui installe.", "Choose the slab": "Choisir la dalle", "You walk the racks with a designer and pick the exact piece. We tag it in your name that day.": "Vous parcourez les racks avec un designer et choisissez la pièce exacte. Nous l’étiquetons à votre nom le jour même.", "Template the room": "Prendre le gabarit", "A digital template of your cabinets and walls, accurate to the millimetre, once the boxes are in.": "Un gabarit numérique de vos caissons et de vos murs, au millimètre, une fois les armoires posées.", "Approve the layout": "Approuver le calepinage", "We overlay your cuts on a photo of your slab so you can see where the veining lands before we start.": "Nous superposons vos coupes sur une photo de votre dalle pour que vous voyiez où tombe le veinage avant de commencer.", "Cut and finish": "Tailler et finir", "Bridge saw, edge profile, seams and polish, all in our own shop on Henri-Bourassa.": "Scie à pont, profil de chant, joints et polissage, tout dans notre atelier sur Henri-Bourassa.", "Our crew sets it, seams it and seals it. One team from the showroom floor to your kitchen.": "Notre équipe pose, joint et scelle. Une seule équipe, de la salle d’exposition à votre cuisine.", "Projects": "Réalisations", "Rooms we've<br>built and fitted": "Des pièces conçues<br>et installées", "Cabinetry, stone and installation on every one of these — no subcontractors. Open any project to see the materials and the scope.": "Ébénisterie, pierre et installation sur chacune — aucun sous-traitant. Ouvrez un projet pour voir les matériaux et la portée.", "Kitchen": "Cuisine", "Bathroom": "Salle de bain", "Closet": "Rangement", "Pantry": "Garde-manger", "Storage": "Rangement", "Living": "Séjour", "Backlit island kitchen": "Cuisine à îlot rétroclairé", "Master bathroom": "Salle de bain des maîtres", "Skylit walk-in closet": "Walk-in sous puits de lumière", "Corner walk-in pantry": "Garde-manger d’angle", "Larder &amp; storage wall": "Mur de rangement", "Larder & storage wall": "Mur de rangement", "Media wall &amp; kitchen": "Mur multimédia et cuisine", "Media wall & kitchen": "Mur multimédia et cuisine", "Showroom": "Salle d’exposition", "Come and stand<br>in front of it": "Venez vous tenir<br>devant la pierre", "Ten minutes off the 13. Bring your plans, or just your measurements — we'll walk the racks with you and price the job before you leave.": "À dix minutes de la 13. Apportez vos plans, ou simplement vos mesures — nous parcourons les racks avec vous et chiffrons le projet avant votre départ.", "Directions": "Itinéraire", "Get directions": "Obtenir l’itinéraire", "Monday — Friday": "Lundi — vendredi", "Saturday": "Samedi", "Sunday": "Dimanche", "Closed": "Fermé", "Mon — Fri 9:00 – 17:00": "Lun — ven 9:00 – 17:00", "Saturday 10:00 – 15:00": "Samedi 10:00 – 15:00", "Sunday closed": "Dimanche fermé", "Clients": "Clients", "Every review below<br>is a room on this page": "Chaque avis ci-dessous<br>est une pièce de cette page", "average across 87 Google reviews": "en moyenne sur 87 avis Google", "Not a testimonial wall — open any photo to see the job the client is describing.": "Pas un mur de témoignages — ouvrez une photo pour voir le chantier décrit.", "They let us walk the racks and pick the actual slab, then showed us the cutting layout before anything was touched. The veining runs straight through the waterfall exactly as drawn.": "Ils nous ont laissés parcourir les racks et choisir la dalle, puis nous ont montré le calepinage avant toute coupe. Le veinage traverse la cascade exactement comme dessiné.", "Full walk-in closet, measured on a Tuesday and installed four weeks later. Same crew from start to finish, and they scribed everything to walls that were visibly out of square.": "Walk-in complet, mesuré un mardi et installé quatre semaines plus tard. La même équipe du début à la fin, et tout a été ajusté à des murs visiblement hors équerre.", "4.9 average across 87 Google reviews — link this to your Google Business profile.": "4,9 en moyenne sur 87 avis Google — à relier à votre fiche Google Business.", "Questions": "Questions", "Before you<br>get in touch": "Avant de<br>nous écrire", "If yours is not here, call the showroom and ask for a designer.": "Si la vôtre n’y est pas, appelez la salle d’exposition et demandez un designer.", "How long does a kitchen take?": "Combien de temps pour une cuisine ?", "Six to eight weeks for cabinetry from the day you approve drawings. Countertops are templated once the boxes are installed, then cut and fitted seven to ten days later.": "Six à huit semaines pour l’ébénisterie à partir de l’approbation des plans. Les comptoirs sont gabariés une fois les caissons posés, puis taillés et installés sept à dix jours plus tard.", "Can I see my actual slab before you cut it?": "Puis-je voir ma dalle avant la coupe ?", "Yes, and we would rather you did. Every slab on our floor carries a shade number, yours goes on the contract, and we send you the cutting layout overlaid on a photo of that exact piece.": "Oui, et nous y tenons. Chaque dalle porte un numéro de teinte, le vôtre est inscrit au contrat, et nous vous envoyons le calepinage superposé à une photo de cette pièce exacte.", "Do you handle the whole renovation?": "Prenez-vous en charge toute la rénovation ?", "We do cabinetry, stone and installation in house. For plumbing, electrical, tile and finishing we are licensed and insured, so one contract covers the job rather than three.": "Ébénisterie, pierre et installation sont faites à l’interne. Pour la plomberie, l’électricité, la céramique et la finition, nous sommes licenciés et assurés : un seul contrat plutôt que trois.", "What does a kitchen cost?": "Combien coûte une cuisine ?", "It depends on the size of the run, the stone and the cabinet construction. Bring your measurements to the showroom and you will leave with a real number, not a range.": "Cela dépend de la longueur, de la pierre et de la construction des caissons. Apportez vos mesures et vous repartirez avec un vrai chiffre, pas une fourchette.", "Which languages do you work in?": "Dans quelles langues travaillez-vous ?", "English, French and Persian, across design, contracts and site. Ask for whoever you are most comfortable with when you book.": "En français, en anglais et en persan, du design au contrat au chantier. Demandez la personne avec qui vous êtes le plus à l’aise.", "Free design consultation": "Consultation design gratuite", "Send us the room.<br>We'll send back <em>a number.</em>": "Envoyez-nous la pièce.<br>Nous renvoyons <em>un prix.</em>", "A floor plan is ideal, but a phone photo and rough measurements are enough to start. You'll get a layout and a real price — no obligation, no deposit.": "Un plan est idéal, mais une photo et des mesures approximatives suffisent. Vous recevrez un aménagement et un vrai prix — sans obligation ni dépôt.", "Name": "Nom", "Phone": "Téléphone", "Email": "Courriel", "What are you planning?": "Quel est votre projet ?", "Countertops only": "Comptoirs seulement", "Bathroom / vanity": "Salle de bain / vanité", "Closets &amp; storage": "Rangements", "Full renovation": "Rénovation complète", "Anything else": "Autre chose", "Send enquiry": "Envoyer la demande", "We reply within one business day. No obligation, no deposit.": "Réponse en un jour ouvrable. Sans obligation ni dépôt.", "Thank you": "Merci", "Capability": "Savoir-faire", "Countertops": "Comptoirs", "Closets": "Rangements", "Vanities": "Vanités", "Quartz": "Quartz", "Marble": "Marbre", "Granite": "Granit", "Porcelain": "Porcelaine", "Quartzite": "Quartzite", "Previous": "Précédent", "Next": "Suivant"};
var STEPS_FR = ["Choix de la dalle", "Prise du gabarit", "Coupe à la scie à pont", "Polissage", "Installation"];
var LANG = 'en';
try{ LANG = localStorage.getItem('nfs-lang') || 'en'; }catch(e){}

var I18N_SEL = '.nav-links a, .skip-link, .lab, h1[data-lines], h2[data-lines], .body, .small,'
  + ' .step h3, .step p, .cap-item h3, .cap-item p, .cap-item em, .lnk, .btn, .field label,'
  + ' .field option, .form-note, .hours span, .hero-facts span, .f-c h4, .f-c a, .f-c span,'
  + ' .quote p, .sheet-nav button, .mapcard .go span, .mapcard .go em, .band .b dt, .band .b dd,'
  + ' .card-row b, .card-row i, .faq-list summary, .faq-list details p, #sheetTitle, #sheetText,'
  + ' .form-done .lab, .form-done .body';

function i18nSnapshot(root){
  (root||document).querySelectorAll(I18N_SEL).forEach(function(el){
    if(el.__en === undefined) el.__en = el.innerHTML;
  });
}
function i18nApply(root){
  (root||document).querySelectorAll(I18N_SEL).forEach(function(el){
    if(el.__en === undefined) el.__en = el.innerHTML;
    var en = el.__en;
    if(LANG === 'fr'){
      var key = en.trim().replace(/\s+/g,' ');
      var hit = FR_DICT[key];
      if(hit === undefined){
        /* headings carry an inline svg or marker span - translate the text half */
        var m = key.match(/^([^<]+)(<.*)$/);
        if(m && FR_DICT[m[1].trim()] !== undefined) hit = FR_DICT[m[1].trim()] + m[2];
      }
      if(hit !== undefined && el.innerHTML !== hit) el.innerHTML = hit;
    } else if(el.innerHTML !== en){
      el.innerHTML = en;
    }
  });
}
function setLang(l){
  LANG = l;
  try{ localStorage.setItem('nfs-lang', l); }catch(e){}
  document.documentElement.lang = (l === 'fr') ? 'fr-CA' : 'en-CA';
  i18nApply();
  if(window.__repaintQuotes) window.__repaintQuotes();
  if(typeof renderSlide === 'function' && document.querySelector('.hslide')) renderSlide(heroIdx, true);
  splitLines();                                  /* headings changed, re-mask */
  document.querySelectorAll('.ln').forEach(function(n){ n.parentNode.classList.add('lines-in'); });
  document.querySelectorAll('.rv').forEach(function(n){ n.classList.add('in'); });
  document.querySelectorAll('.langs a').forEach(function(a){
    var on = a.getAttribute('data-lang') === l;
    a.classList.toggle('on', on);
    a.setAttribute('aria-current', on ? 'true' : 'false');
  });
}
i18nSnapshot();

/* ---------- reading progress ---------- */
(function(){
  var bar=document.getElementById('progress');
  if(!bar) return;
  function upd(){
    var h=document.documentElement.scrollHeight-innerHeight;
    bar.style.width=(h>0?(scrollY/h*100):0)+'%';
  }
  addEventListener('scroll',upd,{passive:true});
  addEventListener('resize',upd); upd();
})();

/* ---------- split headings into masked lines ---------- */
function splitLines(){
  document.querySelectorAll('[data-lines]').forEach(function(el){
    var raw=el.innerHTML.replace(/<span class="ln"><i>/g,'').replace(/<\/i><\/span>/g,'<br>')
                        .replace(/<br>$/,'');
    var parts=raw.split(/<br\s*\/?>/i);
    el.innerHTML=parts.map(function(p){
      return '<span class="ln"><i>'+p+'</i></span>';
    }).join('');
  });
}
(function(){
  splitLines();
  /* the hero is above the fold, so release it on load rather than on scroll */
  var hero=document.querySelector('.hero [data-lines]');
  if(hero) setTimeout(function(){ hero.classList.add('lines-in'); },
    180);
})();

/* ---------- parallax on the hero slab ---------- */
(function(){
  var img=document.querySelector('.hero-bg');
  if(!img) return;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var ticking=false;
  function move(){
    ticking=false;
    var y=scrollY;
    if(y>innerHeight*1.2) return;
    img.style.transform='translate3d(0,'+(y*0.22)+'px,0)';
  }
  addEventListener('scroll',function(){
    if(!ticking){ ticking=true; requestAnimationFrame(move); }
  },{passive:true});
})();

/* ---------- count-up ---------- */
(function(){
  var els=document.querySelectorAll('[data-count]');
  if(!els.length) return;
  function settle(el){ el.dataset.done='1'; el.textContent=el.getAttribute('data-count'); }
  function run(el){
    if(el.dataset.done) return;
    el.dataset.done='1';
    var to=parseInt(el.getAttribute('data-count'),10)||0, t0=null, D=1400;
    function tick(now){
      if(!t0) t0=now;
      var k=Math.min(1,(now-t0)/D);
      var e=1-Math.pow(1-k,3);                 /* ease-out cubic */
      el.textContent=Math.round(to*e);
      if(k<1) requestAnimationFrame(tick); else el.textContent=to;
    }
    requestAnimationFrame(tick);
    setTimeout(function(){ el.textContent=to; },D+400);
  }
  if(!('IntersectionObserver' in window)){
    els.forEach(settle);
  } else {
    var io=new IntersectionObserver(function(es){
      es.forEach(function(e){ if(e.isIntersecting){ run(e.target); io.unobserve(e.target); } });
    },{threshold:.4});
    els.forEach(function(el){ io.observe(el); });
    /* Fail open. These sit above the fold, and a counter frozen on 0 reads
       as a broken page - worse than skipping the animation entirely. */
    setTimeout(function(){
      els.forEach(function(el){ if(!el.dataset.done) settle(el); });
    },3600);
  }
})();

/* ---------- magnetic buttons ---------- */
(function(){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if(!matchMedia('(hover: hover)').matches) return;
  document.querySelectorAll('.btn').forEach(function(b){
    b.addEventListener('pointermove',function(e){
      var r=b.getBoundingClientRect();
      var dx=(e.clientX-(r.left+r.width/2))/r.width;
      var dy=(e.clientY-(r.top+r.height/2))/r.height;
      b.style.transform='translate('+(dx*7).toFixed(1)+'px,'+(dy*5).toFixed(1)+'px)';
    });
    b.addEventListener('pointerleave',function(){ b.style.transform=''; });
  });
})();


/* ---------- enquiry form (demo: validates, does not send) ---------- */
(function(){
  var f=document.getElementById('enq'), done=document.getElementById('enqDone');
  if(!f||!done) return;
  f.addEventListener('submit',function(e){
    e.preventDefault();
    var bad=null;
    ['f-name','f-email'].forEach(function(id){
      var el=document.getElementById(id);
      var ok=el.value.trim() && (id!=='f-email' || /.+@.+\..+/.test(el.value));
      el.style.borderBottomColor = ok ? '' : '#A2382A';
      if(!ok && !bad) bad=el;
    });
    if(bad){ bad.focus(); return; }
    f.classList.add('sent');
    done.classList.add('on');
    done.scrollIntoView({block:'nearest',behavior:'smooth'});
  });
})();


/* ---------- hero slideshow ---------- */
var PLACE_EN = ["Saint-Laurent", "Côte-Saint-Luc", "Outremont", "Henri-Bourassa", "Laval"];
var PLACE_FR = ["Saint-Laurent", "Côte-Saint-Luc", "Outremont", "Henri-Bourassa", "Laval"];
/* sampled from each slide, then forced dark and gently saturated so the
   nav stays legible on every one of them */
var BAR_TINT = ['#3E8998', '#A17236', '#3C659A', '#40966B', '#A35C33'];
var CARD_EN = ["Our own inventory", "Kitchens", "Bathrooms", "The slab yard", "Millwork"];
var CARD_FR = ["Notre inventaire", "Cuisines", "Salles de bain", "La cour à dalles", "Menuiserie"];
var SLIDES = [{"img": "h1", "en": {"eyebrow": "Cabinetmakers & stone fabricators · Saint-Laurent", "h": "The slab you choose<br>is the slab <em>we cut.</em>", "b": "We keep our own inventory, fabricate in our own shop and install with our own crew. Nothing is subcontracted between the showroom floor and your kitchen."}, "fr": {"eyebrow": "Notre propre inventaire · Saint-Laurent", "h": "La dalle que vous choisissez<br>est celle que <em>nous taillons.</em>", "b": "Nous gardons notre inventaire, façonnons dans notre atelier et installons avec notre équipe. Rien n’est sous-traité entre la salle d’exposition et votre cuisine."}}, {"img": "h2", "en": {"eyebrow": "Kitchens", "h": "The finest marble,<br><em>cut for your kitchen.</em>", "b": "Calacatta, Statuario, Nero Marquina. Chosen off our floor, cut on our bridge saw, fitted by our own installers."}, "fr": {"eyebrow": "Cuisines", "h": "Le plus beau marbre,<br><em>taillé pour votre cuisine.</em>", "b": "Calacatta, Statuario, Nero Marquina. Choisi sur notre plancher, taillé à notre scie à pont, posé par nos installateurs."}}, {"img": "h3", "en": {"eyebrow": "Bathrooms", "h": "Book-matched stone,<br><em>floor to ceiling.</em>", "b": "Walls, vanity and shower cut from one slab, so the veining carries across every join instead of stopping at it."}, "fr": {"eyebrow": "Salles de bain", "h": "Pierre assortie,<br><em>du sol au plafond.</em>", "b": "Murs, vanité et douche taillés dans une seule dalle, pour que le veinage traverse chaque joint au lieu de s’y arrêter."}}, {"img": "h4", "en": {"eyebrow": "Four hundred slabs in stock", "h": "Walk the racks.<br><em>Pick your own piece.</em>", "b": "Every slab carries a shade number. Yours goes on the contract, and nothing gets swapped at the shop."}, "fr": {"eyebrow": "Quatre cents dalles en stock", "h": "Parcourez les racks.<br><em>Choisissez votre pièce.</em>", "b": "Chaque dalle porte un numéro de teinte. Le vôtre est inscrit au contrat, et rien n’est substitué à l’atelier."}}, {"img": "h5", "en": {"eyebrow": "Millwork", "h": "Walnut and stone,<br><em>wall to wall.</em>", "b": "Media walls, closets and storage built in the same shop as your countertops, in finishes that carry through the house."}, "fr": {"eyebrow": "Menuiserie", "h": "Noyer et pierre,<br><em>d’un mur à l’autre.</em>", "b": "Murs multimédias, rangements et walk-in fabriqués dans le même atelier que vos comptoirs, dans des finis qui se répondent."}}];
var heroIdx = 0, heroTimer = null, heroPaused = false;

function renderSlide(i, instant, skipRail){
  var sl = SLIDES[i], copy = sl[(typeof LANG !== 'undefined' && LANG === 'fr') ? 'fr' : 'en'] || sl.en;
  var eb = document.getElementById('heroEyebrow'),
      hh = document.getElementById('heroH'),
      bd = document.getElementById('heroBody'),
      inr = document.querySelector('.hero-in');
  if(!eb || !hh || !bd) return;

  document.querySelectorAll('.hslide').forEach(function(n, k){ n.classList.toggle('on', k === i); });

  var bar = document.getElementById('hdr');
  if(bar && typeof BAR_TINT !== 'undefined' && BAR_TINT[i]){
    bar.style.setProperty('--bar-tint', BAR_TINT[i]);
  }

  if(!skipRail) paintRail(i);

  function paint(){
    eb.textContent = copy.eyebrow;
    bd.textContent = copy.b;
    hh.innerHTML   = copy.h;
    hh.__en = copy.h;                 /* keep i18n's snapshot honest */
    hh.classList.remove('lines-in');
    splitLines();
    void hh.offsetHeight;             /* force reflow so the mask replays */
    hh.classList.add('lines-in');
    if(inr) inr.classList.remove('swapping');
  }
  if(instant){ paint(); return; }
  if(inr) inr.classList.add('swapping');
  setTimeout(paint, 260);
}

/* The rail lists the slides that come AFTER the active one, wrapping past
   the end. Advancing slides the track one card left, then silently
   re-fills and snaps back to zero, so it can run forever. */
var RAIL_N = 5;
function railExt(){
  try{ return document.createElement('canvas').toDataURL('image/webp')
        .indexOf('data:image/webp') === 0 ? '.webp' : '.jpg'; }catch(e){ return '.jpg'; }
}
var RAIL_EXT = railExt();

function paintRail(active){
  var cards = document.querySelectorAll('.hcard');
  var fr = (typeof LANG !== 'undefined' && LANG === 'fr');
  cards.forEach(function(c, k){
    var idx = (active + 1 + k) % SLIDES.length;
    var img = c.querySelector('img');
    var next = 'assets/hero/t' + (idx + 1) + RAIL_EXT;
    if(img.getAttribute('src') !== next) img.setAttribute('src', next);
    var t  = fr ? CARD_FR[idx]  : CARD_EN[idx];
    var pl = fr ? PLACE_FR[idx] : PLACE_EN[idx];
    c.querySelector('.hcard-cap b').textContent = t;
    c.querySelector('.hcard-cap em').textContent = pl;
    c.setAttribute('aria-label', t);
    c.__slide = idx;
  });
}

function slideRail(dir, then){
  var track = document.getElementById('hrailTrack');
  var card  = document.querySelector('.hcard');
  if(!track || !card || !card.offsetWidth ||
     matchMedia('(prefers-reduced-motion: reduce)').matches){ then(); return; }
  
  var gap  = parseFloat(getComputedStyle(track).gap) || 14;
  var step = card.offsetWidth + gap;
  var done = false;
  function finish(){
    if(done) return; done = true;
    track.removeEventListener('transitionend', finish);
    track.classList.remove('anim');
    track.style.transform = 'translateX(0)';
    then();
  }
  track.addEventListener('transitionend', finish);
  track.classList.add('anim');
  track.style.transform = 'translateX(' + (dir > 0 ? -step : step) + 'px)';
  setTimeout(finish, 820);                    /* never strand mid-slide */
}

function goSlide(i){
  var next = (i + SLIDES.length) % SLIDES.length;
  var dir = (next === (heroIdx + 1) % SLIDES.length) ? 1
          : (next === (heroIdx - 1 + SLIDES.length) % SLIDES.length) ? -1 : 0;
  heroIdx = next;
  if(dir === 0){ renderSlide(heroIdx); restartHero(); return; }
  /* Change the background and copy NOW. Waiting for the rail animation to
     finish left the previous slide alone on screen for a beat. */
  renderSlide(heroIdx, false, true);
  slideRail(dir, function(){ paintRail(heroIdx); });
  restartHero();
}
function restartHero(){
  clearTimeout(heroTimer);
  var ring = document.getElementById('hNext');
  if(ring){ ring.classList.remove('ticking'); void ring.offsetWidth; }
  if(heroPaused) return;
  /* Reduced motion means calm, not broken: the show still advances, it just
     crossfades instead of sliding and expanding. */
  if(ring) ring.classList.add('ticking');
  heroTimer = setTimeout(function(){ goSlide(heroIdx + 1); }, 6200);
}

(function(){
  var hero = document.querySelector('.hero');
  if(!hero || !document.getElementById('hrail')) return;

  document.querySelectorAll('.hcard').forEach(function(b){
    b.addEventListener('click', function(){
      if(typeof b.__slide === 'number') goSlide(b.__slide);
    });
  });
  var pv=document.getElementById('hPrev'), nx=document.getElementById('hNext');
  if(pv) pv.addEventListener('click', function(){ goSlide(heroIdx - 1); });
  if(nx) nx.addEventListener('click', function(){ goSlide(heroIdx + 1); });

  /* stop advancing while someone is reading or interacting */
  function pause(){ heroPaused = true; clearTimeout(heroTimer);
    var on = document.querySelector('.hcard.on'); if(on) on.classList.add('paused'); }
  function play(){ heroPaused = false;
    var on = document.querySelector('.hcard.on'); if(on) on.classList.remove('paused');
    restartHero(); }
  /* Hover-pause belongs on the CONTROLS, not the hero. The hero fills the
     viewport, so hovering it means "the cursor exists" - pausing there
     stopped autoplay the instant the mouse moved and never resumed. */
  var navEl = document.querySelector('.hnav');
  navEl.addEventListener('pointerenter', pause);
  navEl.addEventListener('pointerleave', play);
  hero.addEventListener('focusin', pause);
  hero.addEventListener('focusout', play);
  document.addEventListener('visibilitychange', function(){
    if(document.hidden) clearTimeout(heroTimer); else restartHero();
  });

  renderSlide(0, true);
  restartHero();
  addEventListener('resize', function(){ renderSlide(heroIdx, true); });
})();

/* ---------- language switch ---------- */
document.querySelectorAll('.langs a[data-lang]').forEach(function(a){
  a.addEventListener('click',function(e){ e.preventDefault(); setLang(a.getAttribute('data-lang')); });
});
if(LANG === 'fr') setLang('fr');

/* project detail is rendered on demand, so translate it after each fill */
(function(){
  if(typeof fillSheet !== 'function') return;
  var orig = fillSheet;
  fillSheet = function(i){
    orig(i);
    document.querySelectorAll('#sheetTitle,#sheetText').forEach(function(el){ el.__en = el.innerHTML; });
    if(LANG === 'fr'){
      i18nApply(document.getElementById('sheet'));
      /* the eyebrow is concatenated (kind + borough + year), so it never
         matches a dictionary key as a whole - translate the kind alone */
      var k=document.getElementById('sheetKind');
      var bits=k.textContent.split(' · ');
      if(bits.length && FR_DICT[bits[0]]){
        bits[0]=FR_DICT[bits[0]];
        k.textContent=bits.join(' · ');
      }
    }
  };
})();

/* ---------- header + menu ---------- */
var hdr=document.getElementById('hdr'), burger=document.getElementById('burger');
if(hdr && burger){
var heroOnPage = !!document.querySelector('.hero');
document.body.classList.toggle('inner', !heroOnPage);
function onScroll(){
  /* No hero to float over means dock it from the start. */
  hdr.classList.toggle('stuck', !heroOnPage || window.scrollY>40);
}
addEventListener('scroll',onScroll,{passive:true}); onScroll();
burger.addEventListener('click',function(){
  burger.setAttribute('aria-expanded',hdr.classList.toggle('open'));
});
document.querySelectorAll('.nav-links a').forEach(function(a){
  a.addEventListener('click',function(){ hdr.classList.remove('open'); burger.setAttribute('aria-expanded',false); });
});
}

/* ---------- sliding brass indicator under the nav ---------- */
(function(){
  var wrap = document.querySelector('.nav-links');
  if(!wrap) return;
  var ind = document.createElement('i');
  ind.className = 'nav-ind';
  wrap.appendChild(ind);
  var links = [].slice.call(wrap.querySelectorAll('a'));
  var home = wrap.querySelector('a[aria-current="page"]');

  function place(el, show){
    if(!el){ ind.style.opacity = '0'; return; }
    var w = wrap.getBoundingClientRect(), r = el.getBoundingClientRect();
    if(!r.width) return;
    ind.style.width = r.width + 'px';
    ind.style.transform = 'translateX(' + (r.left - w.left) + 'px)';
    ind.style.opacity = show ? '1' : '0';
  }
  function rest(){ place(home, !!home); }

  links.forEach(function(a){
    a.addEventListener('pointerenter', function(){ place(a, true); });
    a.addEventListener('focus', function(){ place(a, true); });
  });
  wrap.addEventListener('pointerleave', rest);
  wrap.addEventListener('focusout', rest);
  addEventListener('resize', rest);
  /* wait for webfonts so the measurement is not taken against a fallback */
  if(document.fonts && document.fonts.ready) document.fonts.ready.then(rest, rest);
  setTimeout(rest, 300);
})();




/* ============ before / after slider ============ */
(function(){
  document.querySelectorAll('.ba').forEach(function(el){
    var down=false;
    function set(clientX){
      var r=el.getBoundingClientRect();
      var p=Math.min(100,Math.max(0,(clientX-r.left)/r.width*100));
      el.style.setProperty('--split', p.toFixed(2)+'%');
    }
    el.addEventListener('pointerdown',function(e){ down=true; el.setPointerCapture(e.pointerId); set(e.clientX); });
    el.addEventListener('pointermove',function(e){ if(down) set(e.clientX); });
    ['pointerup','pointercancel'].forEach(function(t){ el.addEventListener(t,function(){ down=false; }); });
    /* hovering alone should reveal, so it works without a drag */
    el.addEventListener('pointermove',function(e){ if(!down && e.pointerType==='mouse') set(e.clientX); });
    el.addEventListener('keydown',function(e){
      var cur=parseFloat(el.style.getPropertyValue('--split'))||50;
      if(e.key==='ArrowLeft'){ el.style.setProperty('--split',Math.max(0,cur-4)+'%'); e.preventDefault(); }
      if(e.key==='ArrowRight'){ el.style.setProperty('--split',Math.min(100,cur+4)+'%'); e.preventDefault(); }
    });
  });
})();


/* ============ rotating pull-quote ============ */
/* Each review is bound to the project it describes (p = index into PROJECTS),
   so the quote and the room the client is talking about sit side by side.
   The neighbourhood comes from the project, never from the cite - that is how
   the two used to contradict each other. */
var QUOTES=[
 {p:0, en:['The island seam is where I expected to be disappointed. You genuinely cannot find it.','Ali K.'],
       fr:['Le joint de l’îlot, c’est là que je m’attendais à être déçu. On ne le trouve tout simplement pas.','Ali K.'],
       t:'Marble island kitchen', tfr:'Cuisine à îlot de marbre'},
 {p:1, en:['They let us walk the racks and pick the actual slab, then showed us the cutting layout before anything was touched. The veining runs straight up the wall and into the vanity exactly as drawn.','Marie-Claude L.'],
       fr:['Ils nous ont laissés parcourir les racks et choisir la dalle, puis nous ont montré le calepinage avant toute coupe. Le veinage remonte le mur jusque dans la vanité exactement comme dessiné.','Marie-Claude L.'],
       t:'Master bathroom', tfr:'Salle de bain des maîtres'},
 {p:2, en:['Full walk-in closet, measured on a Tuesday and installed four weeks later. Same crew from start to finish, and they scribed everything to walls that were visibly out of square.','Daniel R.'],
       fr:['Walk-in complet, mesuré un mardi et installé quatre semaines plus tard. La même équipe du début à la fin, et tout ajusté à des murs visiblement hors équerre.','Daniel R.'],
       t:'Walk-in dressing room', tfr:'Walk-in'},
 {p:3, en:['We had three quotes. Nikfar was the only one who fabricated in their own shop, and the only one who gave us a real number the same day.','Sophie T.'],
       fr:['Nous avions trois soumissions. Nikfar était le seul à façonner dans son propre atelier, et le seul à nous donner un vrai prix le jour même.','Sophie T.'],
       t:'Walk-in pantry', tfr:'Garde-manger'}
];
(function(){
  var list=document.getElementById('revlist');
  if(!list||typeof PROJECTS==='undefined') return;
  var ARROW='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"'
    +' stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

  QUOTES.forEach(function(q,k){
    var pr=PROJECTS[q.p]; if(!pr) return;
    var row=document.createElement('article');
    row.className='rev rv';
    row.setAttribute('data-d', String(Math.min(3,k)));
    row.innerHTML=
      '<button class="rev-shot" type="button" aria-haspopup="dialog">'+
        '<img src="assets/projects/'+pr.id+IMGEXT+'" alt="" loading="lazy" decoding="async">'+
        '<span class="rev-open">'+ARROW+'</span>'+
      '</button>'+
      '<blockquote class="rev-say"><p></p>'+
        '<footer><cite></cite><span class="rev-proj"></span></footer>'+
      '</blockquote>';
    /* the thumbnail opens the very project the review is about */
    var shot=row.querySelector('.rev-shot');
    shot.addEventListener('click',function(){ openSheet(q.p, shot.querySelector('img')); });
    list.appendChild(row);
    if(window.__rvObserve) window.__rvObserve(row); else row.classList.add('in');
  });

  function paint(){
    var fr=(typeof LANG!=='undefined'&&LANG==='fr');
    list.querySelectorAll('.rev').forEach(function(row,k){
      var q=QUOTES[k], pr=PROJECTS[q.p], say=q[fr?'fr':'en'];
      row.querySelector('p').textContent=say[0];
      row.querySelector('cite').textContent=say[1];
      row.querySelector('.rev-proj').innerHTML=(fr?q.tfr:q.t)+' · '+pr.sub;
      row.querySelector('.rev-shot').setAttribute('aria-label',(fr?'Voir ':'View ')+(fr?q.tfr:q.t));
      row.querySelector('img').alt=(fr?q.tfr:q.t);
    });
  }
  paint();
  window.__repaintQuotes=paint;                 /* language switch calls this */
})();

/* ============ full-screen mobile menu ============ */
(function(){
  var hdr=document.getElementById('hdr'), burger=document.getElementById('burger');
  if(!hdr||!burger) return;
  new MutationObserver(function(){
    document.body.classList.toggle('menu-open', hdr.classList.contains('open'));
  }).observe(hdr,{attributes:true,attributeFilter:['class']});
  addEventListener('keydown',function(e){
    if(e.key==='Escape'&&hdr.classList.contains('open')){
      hdr.classList.remove('open'); burger.setAttribute('aria-expanded',false);
    }
  });
})();
