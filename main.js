(function(){
'use strict';
var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* reveal on scroll */
var io=null;
function setupReveal(){
  var targets=[].slice.call(document.querySelectorAll('.view:not([hidden]) .rv:not(.in)'));
  if(reduce||!('IntersectionObserver' in window)){targets.forEach(function(e){e.classList.add('in');});return;}
  if(!io){io=new IntersectionObserver(function(es){es.forEach(function(en){if(en.isIntersecting){en.target.classList.add('in');io.unobserve(en.target);}});},{rootMargin:'0px 0px -6% 0px',threshold:0.06});}
  targets.forEach(function(e){io.observe(e);});
}

/* progress */
var prog=document.getElementById('progress');
function onScroll(){var h=document.documentElement.scrollHeight-window.innerHeight;prog.style.transform='scaleX('+(h>0?Math.min(1,window.scrollY/h):0)+')';}
window.addEventListener('scroll',onScroll,{passive:true});

/* views */
var views={pitch:document.getElementById('view-pitch'),event:document.getElementById('view-event')};
var current='pitch';
function setView(v,scrollTarget){
  if(!views[v])v='pitch';
  current=v;
  Object.keys(views).forEach(function(k){views[k].hidden=(k!==v);});
  [].forEach.call(document.querySelectorAll('.tab'),function(t){var on=t.getAttribute('data-view')===v;t.classList.toggle('on',on);t.setAttribute('aria-selected',on?'true':'false');});
  var fs=document.getElementById('foot-switch');
  fs.setAttribute('data-view',v==='pitch'?'event':'pitch');
  fs.textContent=v==='pitch'?'Preview the event page':'Back to the campaign pitch';
  if(scrollTarget){var el=document.getElementById(scrollTarget);if(el){el.scrollIntoView();}else{window.scrollTo(0,0);}}
  else window.scrollTo(0,0);
  setupReveal();onScroll();startFw();
  try{history.replaceState(null,'','#'+v+(scrollTarget&&scrollTarget!==v?'/'+scrollTarget:''));}catch(e){}
}
function parseHash(){var h=(location.hash||'').replace('#','');var parts=h.split('/');var v=parts[0]==='event'?'event':'pitch';return {v:v,t:parts[1]||null};}
document.addEventListener('click',function(e){
  var b=e.target.closest('[data-view]');
  if(b){e.preventDefault();setView(b.getAttribute('data-view'));return;}
  var a=e.target.closest('a');
  if(a&&!a.hasAttribute('target')){
    var tid=a.getAttribute('href').slice(1);
    if(tid!=='video'||current==='pitch'){e.preventDefault();var tel=document.getElementById(tid);if(tel)tel.scrollIntoView({behavior:reduce?'auto':'smooth'});return;}
  }
  if(a){
    var id=a.getAttribute('href').slice(1);
    if(id==='video'&&current!=='pitch'){e.preventDefault();setView('pitch','video');return;}
    var lb=a.closest('.piece');
    if(lb&&a.getAttribute('target')==='_blank'){e.preventDefault();openLb(a.getAttribute('href'),a.querySelector('img').alt);}
  }
});
window.addEventListener('hashchange',function(){var p=parseHash();if(p.v!==current)setView(p.v,p.t);});

/* lightbox */
var lb=document.getElementById('lb');
function openLb(src,alt){lb.querySelector('img').src=src;lb.querySelector('img').alt=alt||'';lb.hidden=false;document.body.style.overflow='hidden';}
function closeLb(){lb.hidden=true;document.body.style.overflow='';}
lb.addEventListener('click',closeLb);
document.addEventListener('keydown',function(e){if(e.key==='Escape')closeLb();});

/* fireworks */
var SYMS=[
 {n:'air',c:['#4DB2E4']},
 {n:'chaos',c:['#ED4899']},
 {n:'good',c:['#FAB939']},
 {n:'infinity',c:['#ED263A','#F7B81A','#EBE729','#81C440','#70C26B','#6AC194','#60C4B2','#4F68B1','#4A5EA9','#7C52A2','#9B4B9D','#BA3F96']},
 {n:'evil',c:['#ED2B2F']},
 {n:'all',c:['#FFFFFF']},
 {n:'fire',c:['#F37227']},
 {n:'void',c:['#7A54A3']},
 {n:'order',c:['#D7CFB9']}
];
var imgs={},loaded=0;
SYMS.forEach(function(s){var im=new Image();im.onload=function(){loaded++;};im.src='assets/symbols/'+s.n+'.webp';imgs[s.n]=im;});

function hexRgb(h){var n=parseInt(h.slice(1),16);return [(n>>16)&255,(n>>8)&255,n&255];}

function Field(canvas,opts){
  this.c=canvas;this.x=canvas.getContext('2d');this.opts=opts||{};
  this.rockets=[];this.parts=[];this.blooms=[];this.next=0;this.idx=Math.floor(Math.random()*SYMS.length);this.run=false;this.last=0;
  this.resize();
}
Field.prototype.resize=function(){
  var r=this.c.getBoundingClientRect();var d=Math.min(window.devicePixelRatio||1,2);
  this.w=r.width;this.h=r.height;this.c.width=Math.round(r.width*d);this.c.height=Math.round(r.height*d);this.x.setTransform(d,0,0,d,0,0);
};
Field.prototype.launch=function(){
  var s=SYMS[this.idx%SYMS.length];this.idx++;
  var mobile=this.w<760;
  var slots, ty;
  if(this.opts.low){slots=mobile?[0.14,0.86,0.5]:[0.12,0.88,0.3,0.7];ty=this.h*(0.1+Math.random()*0.12);}
  else if(mobile){slots=[0.17,0.83,0.5,0.3,0.7];ty=112+Math.random()*36;}
  else {slots=[0.12,0.88,0.2,0.8];ty=150+Math.random()*90;}
  var k=(this.rockets.launched||0)%slots.length;this.rockets.launched=k+1;
  var tx=this.w*slots[k]+(Math.random()-.5)*this.w*0.03;
  this.rockets.push({x:tx,y:this.h*0.92,tx:tx,ty:ty,t:0,dur:900+Math.random()*300,s:s,trail:[]});
};
Field.prototype.burst=function(r){
  var im=imgs[r.s.n];var cols=r.s.c.map(hexRgb);
  var size=this.opts.low?Math.min(this.w*0.22,150):(this.w<760?Math.min(this.w*0.24,100):Math.min(this.w*0.15,170));
  var pts=[];
  if(im&&im.complete&&im.naturalWidth){
    var N=44,oc=document.createElement('canvas');oc.width=N;oc.height=N;var ox=oc.getContext('2d');ox.drawImage(im,0,0,N,N);
    var d=ox.getImageData(0,0,N,N).data;
    for(var j=0;j<N;j++)for(var i=0;i<N;i++){var k=(j*N+i)*4;if(d[k+3]>110){pts.push([(i+.5)/N-.5,(j+.5)/N-.5,d[k],d[k+1],d[k+2]]);}}
  }
  var step=Math.max(1,Math.floor(pts.length/150));
  for(var p=0;p<pts.length;p+=step){
    var q=pts[p];var col;
    if(cols.length>1){var ang=(Math.atan2(q[1],q[0])+Math.PI)/(2*Math.PI);col=cols[Math.floor(ang*cols.length)%cols.length];}
    else col=cols[0];
    var bright=(q[2]+q[3]+q[4])/3;
    this.parts.push({x:r.tx,y:r.ty,tx:r.tx+q[0]*size,ty:r.ty+q[1]*size,life:0,max:2600+Math.random()*600,c:col,w:bright>200,sym:true});
  }
  for(var m=0;m<46;m++){
    var a=Math.random()*Math.PI*2,sp=size*(0.55+Math.random()*0.35);
    var cc=cols.length>1?cols[m%cols.length]:cols[0];
    this.parts.push({x:r.tx,y:r.ty,tx:r.tx+Math.cos(a)*sp,ty:r.ty+Math.sin(a)*sp,life:0,max:1100+Math.random()*500,c:cc,spark:true});
  }
  this.blooms.push({x:r.tx,y:r.ty,r:size,c:cols[0],life:0,max:3000,img:im,cols:cols});
};
Field.prototype.frame=function(ts){
  if(!this.run)return;
  var dt=this.last?Math.min(50,ts-this.last):16;this.last=ts;
  var x=this.x;x.clearRect(0,0,this.w,this.h);
  this.next-=dt;if(this.next<=0){this.launch();this.next=this.opts.gap||1500;}
  x.globalCompositeOperation='lighter';
  for(var i=this.rockets.length-1;i>=0;i--){
    var r=this.rockets[i];r.t+=dt;var p=Math.min(1,r.t/r.dur),e=1-Math.pow(1-p,2);
    var cx=r.x+(r.tx-r.x)*e,cy=r.y+(r.ty-r.y)*e;
    r.trail.push([cx,cy]);if(r.trail.length>10)r.trail.shift();
    var rc=hexRgb(r.s.c[0]);
    for(var t=1;t<r.trail.length;t++){x.strokeStyle='rgba('+rc.join(',')+','+(t/r.trail.length*.8)+')';x.lineWidth=2.2;x.beginPath();x.moveTo(r.trail[t-1][0],r.trail[t-1][1]);x.lineTo(r.trail[t][0],r.trail[t][1]);x.stroke();}
    x.fillStyle='#fff';x.beginPath();x.arc(cx,cy,2.4,0,7);x.fill();
    if(p>=1){this.burst(r);this.rockets.splice(i,1);}
  }
  for(var b=this.blooms.length-1;b>=0;b--){
    var bl=this.blooms[b];bl.life+=dt;var bp=bl.life/bl.max;
    if(bp>=1){this.blooms.splice(b,1);continue;}
    var g=x.createRadialGradient(bl.x,bl.y,0,bl.x,bl.y,bl.r*(0.7+bp*0.5));
    var flash=Math.max(0,1-bp*3);
    g.addColorStop(0,'rgba(255,255,255,'+(0.5*flash+0.12*(1-bp))+')');
    var bc=bl.cols.length>1?[255,200,120]:hexRgb(bl.c);
    g.addColorStop(.4,'rgba('+bc.join(',')+','+(0.3*(1-bp))+')');
    g.addColorStop(1,'rgba('+bc.join(',')+',0)');
    x.fillStyle=g;x.beginPath();x.arc(bl.x,bl.y,bl.r*1.2,0,7);x.fill();
    if(bl.img&&bl.img.complete&&bl.img.naturalWidth&&bl.life>250){
      var t=Math.min(1,(bl.life-250)/450), ease=1-Math.pow(1-t,3);
      var fade=bp>0.78?(1-bp)/0.22:1;
      var sz=bl.r*1.15*(0.35+0.65*ease)*(1+0.04*Math.sin(bl.life/180));
      x.save();x.globalCompositeOperation='source-over';x.globalAlpha=fade;
      x.shadowColor=bl.cols.length>1?'#FFFFFF':'rgba('+hexRgb(bl.c).join(',')+',0.95)';x.shadowBlur=22;
      x.drawImage(bl.img,bl.x-sz/2,bl.y-sz/2,sz,sz);x.shadowBlur=10;x.drawImage(bl.img,bl.x-sz/2,bl.y-sz/2,sz,sz);
      x.restore();
    }
  }
  for(var q2=this.parts.length-1;q2>=0;q2--){
    var pt=this.parts[q2];pt.life+=dt;var pp=pt.life/pt.max;
    if(pp>=1){this.parts.splice(q2,1);continue;}
    var ee=1-Math.pow(1-Math.min(1,pp*2.2),3);
    var px=pt.x+(pt.tx-pt.x)*ee, py=pt.y+(pt.ty-pt.y)*ee + (pp>0.45?(pp-0.45)*60:0);
    var alpha=(pp<0.75?1:(1-pp)/0.25)*(pt.sym?0.55:1);
    var flick=pt.sym?(0.8+0.2*Math.sin(pt.life/60+px)):1;
    var col=pt.c;
    x.fillStyle='rgba('+col.join(',')+','+(alpha*0.35*flick)+')';
    x.beginPath();x.arc(px,py,pt.spark?4.5:6,0,7);x.fill();
    x.fillStyle=pt.w?'rgba(255,255,255,'+(alpha*flick)+')':'rgba('+col.map(function(v){return Math.round(v+(255-v)*0.35);}).join(',')+','+(alpha*flick)+')';
    x.beginPath();x.arc(px,py,pt.spark?1.8:2.6,0,7);x.fill();
  }
  x.globalCompositeOperation='source-over';
  requestAnimationFrame(this.frame.bind(this));
};
Field.prototype.start=function(){if(this.run||reduce)return;this.run=true;this.last=0;this.resize();requestAnimationFrame(this.frame.bind(this));};
Field.prototype.stop=function(){this.run=false;this.x.clearRect(0,0,this.w,this.h);};

var fields={};
function field(id,opts){var c=document.getElementById(id);if(!c)return null;if(!fields[id])fields[id]=new Field(c,opts);return fields[id];}
function startFw(){
  var all=['fw-pitch','fw-event','fw-finale'];
  all.forEach(function(id){var f=fields[id];if(f)f.stop();});
  if(current==='pitch'){var a=field('fw-pitch',{gap:1700});if(a)a.start();}
  else{var b=field('fw-event',{gap:1400});if(b)b.start();var c=field('fw-finale',{gap:1600,low:true});if(c)c.start();}
}
var rt;window.addEventListener('resize',function(){clearTimeout(rt);rt=setTimeout(function(){Object.keys(fields).forEach(function(k){fields[k].resize();});},150);});
document.addEventListener('visibilitychange',function(){if(document.hidden){Object.keys(fields).forEach(function(k){fields[k].stop();});}else startFw();});

/* init */
var p0=parseHash();
if(p0.v==='event'){setView('event',p0.t);}else{setupReveal();onScroll();startFw();}
})();
