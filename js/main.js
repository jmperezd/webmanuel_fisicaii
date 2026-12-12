/* Acoustic Portfolio · Física II · Manuel Pérez Inza — JS sin dependencias */
(()=>{
'use strict';
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const A='#61E0DB',B='#38BDF8',O='#FFC078',G='#A5BBC5',W='#F0F5F7',LINE='#1d3440';
const fmt=(n,d=2)=>Number(n).toLocaleString('es-ES',{minimumFractionDigits:d,maximumFractionDigits:d});
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');

/* ============ ancho ajustable de la barra lateral ============ */
(()=>{
  const rz=document.getElementById('resizer');if(!rz)return;
  const MIN=200,MAX=Math.min(560,Math.round(innerWidth*.5)),DEF=300,root=document.documentElement;
  const clamp=v=>Math.max(MIN,Math.min(MAX,v));
  const set=(v,save)=>{v=clamp(v);root.style.setProperty('--side',v+'px');rz.setAttribute('aria-valuenow',v);if(save){try{localStorage.setItem('sideW',v)}catch(e){}}};
  rz.setAttribute('aria-valuemin',MIN);rz.setAttribute('aria-valuemax',MAX);
  try{const v=parseInt(localStorage.getItem('sideW'));if(v)set(v)}catch(e){}
  let drag=false;
  const move=e=>{if(drag)set(e.clientX,false)};
  const end=()=>{if(!drag)return;drag=false;document.body.classList.remove('resizing');try{localStorage.setItem('sideW',parseInt(getComputedStyle(root).getPropertyValue('--side')))}catch(e){}};
  rz.addEventListener('pointerdown',e=>{drag=true;document.body.classList.add('resizing');rz.setPointerCapture(e.pointerId);e.preventDefault()});
  rz.addEventListener('pointermove',move);rz.addEventListener('pointerup',end);rz.addEventListener('pointercancel',end);
  rz.addEventListener('dblclick',()=>set(DEF,true));
  rz.addEventListener('keydown',e=>{const cur=parseInt(getComputedStyle(root).getPropertyValue('--side'))||DEF;
    if(e.key==='ArrowLeft'){set(cur-20,true);e.preventDefault()}else if(e.key==='ArrowRight'){set(cur+20,true);e.preventDefault()}else if(e.key==='Home'){set(DEF,true);e.preventDefault()}});
})();

/* ============ navegación ============ */
const body=document.body;
$('#menu')?.addEventListener('click',()=>body.classList.toggle('nav'));
$('#scrim')?.addEventListener('click',()=>body.classList.remove('nav'));
document.addEventListener('keydown',e=>{if(e.key==='Escape'){body.classList.remove('nav');closeLB();$('#results')?.classList.remove('on')}});
$$('#toc a').forEach(a=>a.addEventListener('click',()=>body.classList.remove('nav')));

const tocLinks=$$('#toc a[href^="#"]');
const targets=tocLinks.map(a=>({a,el:document.getElementById(a.getAttribute('href').slice(1))})).filter(t=>t.el);
let ticking=false;
function onScroll(){
  if(ticking)return;ticking=true;
  requestAnimationFrame(()=>{
    ticking=false;
    const st=scrollY,dh=document.documentElement.scrollHeight-innerHeight;
    $('#progress').style.width=(dh>0?Math.min(100,st/dh*100):0)+'%';
    $('.totop')?.classList.toggle('on',st>900);
    let cur=null;
    for(const t of targets){if(t.el.getBoundingClientRect().top<innerHeight*.35)cur=t;else break}
    // los destinos pueden no estar en orden estricto: se escoge el último que cumple
    if(cur){
      tocLinks.forEach(a=>a.classList.remove('cur'));
      cur.a.classList.add('cur');
      const d=cur.a.closest('details');
      if(d&&!d.open&&!cur.a.dataset.manual){$$('#toc details').forEach(x=>{if(x!==d)x.open=false});d.open=true}
      const box=$('#toc'),r=cur.a.getBoundingClientRect(),br=box.getBoundingClientRect();
      if(r.top<br.top+10||r.bottom>br.bottom-10)box.scrollTop+=r.top-br.top-br.height/3;
    }
  });
}
addEventListener('scroll',onScroll,{passive:true});addEventListener('resize',onScroll);
$('.totop')?.addEventListener('click',()=>scrollTo({top:0,behavior:RM?'auto':'smooth'}));

/* ============ lightbox ============ */
const lb=document.createElement('div');lb.id='lb';lb.setAttribute('role','dialog');lb.setAttribute('aria-modal','true');lb.setAttribute('aria-label','Imagen ampliada');
lb.innerHTML='<button class="btn sm" aria-label="Cerrar">Cerrar ✕</button><img alt=""><p></p>';document.body.append(lb);
function openLB(src,alt,cap){const i=$('img',lb);i.src=src;i.alt=alt||'';$('p',lb).textContent=cap||'';lb.classList.add('on');$('button',lb).focus()}
function closeLB(){lb.classList.remove('on')}
lb.addEventListener('click',e=>{if(e.target===lb||e.target.tagName==='BUTTON')closeLB()});
document.addEventListener('click',e=>{
  const im=e.target.closest('figure.fig img,.gal a[data-zoom]');
  if(!im)return;
  if(im.tagName==='A'){e.preventDefault();openLB(im.getAttribute('href'),$('img',im).alt,im.dataset.cap);return}
  openLB(im.currentSrc||im.src,im.alt,im.closest('figure')?.querySelector('figcaption')?.textContent);
});

/* ============ pestañas de figuras ============ */
$$('figure.fig').forEach(f=>{
  const tabs=$$('.tabs button',f);if(!tabs.length)return;
  tabs.forEach(b=>b.addEventListener('click',()=>{
    tabs.forEach(x=>x.setAttribute('aria-selected',x===b));
    $$('.pane',f).forEach(p=>p.hidden=p.dataset.pane!==b.dataset.tab);
  }));
});

/* ============ tablas: descarga CSV ============ */
$$('table.data[data-csv]').forEach(t=>{
  const w=t.closest('.tw');const bar=document.createElement('div');bar.className='tools';
  const b=document.createElement('button');b.className='btn sm';b.type='button';b.textContent='Descargar CSV';
  b.addEventListener('click',()=>{
    const rows=$$('tr',t).map(r=>$$('th,td',r).map(c=>'"'+c.textContent.replace(/\s+/g,' ').trim().replace(/"/g,'""')+'"').join(';'));
    const u=URL.createObjectURL(new Blob(['\ufeff'+rows.join('\n')],{type:'text/csv;charset=utf-8'}));
    const a=document.createElement('a');a.href=u;a.download=t.dataset.csv+'.csv';document.body.append(a);a.click();a.remove();URL.revokeObjectURL(u);
  });
  bar.append(b);w.after(bar);
});

/* ============ gráficas interactivas ============ */
function ticks(lo,hi,n=6){
  const span=hi-lo||1,raw=span/n,p=Math.pow(10,Math.floor(Math.log10(raw))),f=raw/p;
  const step=(f<1.5?1:f<3?2:f<7?5:10)*p,out=[];
  for(let v=Math.ceil(lo/step-1e-9)*step;v<=hi+step*1e-9;v+=step)out.push(+v.toFixed(10));
  return out;
}
function digitsFor(step){return step>=1?0:Math.min(4,Math.ceil(-Math.log10(step)))}
const tip=(host)=>{let t=$('.tip',host);if(!t){t=document.createElement('div');t.className='tip';host.append(t)}return t};

function xyChart(host,c){
  const W_=720,H_=380,m={l:74,r:22,t:30,b:62};
  const all=c.series.flatMap(s=>s.x.map((x,i)=>[x,s.y[i]]));
  let x0=c.xmin??Math.min(...all.map(p=>p[0])),x1=c.xmax??Math.max(...all.map(p=>p[0]));
  let y0=c.ymin??Math.min(...all.map(p=>p[1])),y1=c.ymax??Math.max(...all.map(p=>p[1]));
  if(c.ymin===undefined){const pad=(y1-y0)*.08||1;y0-=pad;y1+=pad}
  if(c.xmin===undefined){const pad=(x1-x0)*.04||1;x0-=pad;x1+=pad}
  const X=v=>m.l+(v-x0)/(x1-x0)*(W_-m.l-m.r),Y=c.yrev?(v=>m.t+(v-y0)/(y1-y0)*(H_-m.t-m.b)):(v=>H_-m.b-(v-y0)/(y1-y0)*(H_-m.t-m.b));
  const xt=c.xticks||ticks(x0,x1,c.nx||7),yt=c.yticks||ticks(y0,y1,c.ny||6);
  const xd=c.xd??digitsFor(xt[1]-xt[0]||1),yd=c.yd??digitsFor(yt[1]-yt[0]||1);
  let s=`<svg viewBox="0 0 ${W_} ${H_}" role="img" aria-label="${esc(c.title)}">`;
  yt.forEach(v=>{if(v<y0||v>y1)return;s+=`<line x1="${m.l}" x2="${W_-m.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="${LINE}"/><text x="${m.l-8}" y="${Y(v)+4}" text-anchor="end" fill="${G}" font-size="12" font-family="ui-monospace,monospace">${fmt(v,yd)}</text>`});
  xt.forEach(v=>{if(v<x0||v>x1)return;s+=`<line y1="${m.t}" y2="${H_-m.b}" x1="${X(v)}" x2="${X(v)}" stroke="${LINE}" stroke-dasharray="2 5"/><text x="${X(v)}" y="${H_-m.b+18}" text-anchor="middle" fill="${G}" font-size="12" font-family="ui-monospace,monospace">${fmt(v,xd)}</text>`});
  s+=`<line x1="${m.l}" y1="${m.t}" x2="${m.l}" y2="${H_-m.b}" stroke="${G}"/><line x1="${m.l}" y1="${H_-m.b}" x2="${W_-m.r}" y2="${H_-m.b}" stroke="${G}"/>`;
  s+=`<text x="${(m.l+W_-m.r)/2}" y="${H_-14}" text-anchor="middle" fill="${W}" font-size="13">${esc(c.xLabel)}</text>`;
  s+=`<text transform="translate(18 ${(m.t+H_-m.b)/2}) rotate(-90)" text-anchor="middle" fill="${W}" font-size="13">${esc(c.yLabel)}</text>`;
  if(c.eq)s+=`<text x="${m.l+12}" y="${m.t+12}" fill="${O}" font-size="13" font-family="ui-monospace,monospace">${esc(c.eq)}</text>`;
  c.series.forEach((se,si)=>{
    const col=se.color;
    if(se.line!==false&&se.x.length>1)s+=`<polyline fill="none" stroke="${col}" stroke-width="2.2" ${se.dash?'stroke-dasharray="7 6"':''} points="${se.x.map((x,i)=>X(x)+','+Y(se.y[i])).join(' ')}"/>`;
    if(!se.nomark)se.x.forEach((x,i)=>{s+=`<circle cx="${X(x)}" cy="${Y(se.y[i])}" r="4.2" fill="${col}" stroke="#000" stroke-width="1"/>`});
  });
  s+='<g class="hv"></g></svg>';
  const leg=c.series.length>1||c.legend?`<div class="legend">${c.series.map(se=>`<span><i style="background:${se.color};${se.dash?'background:repeating-linear-gradient(90deg,'+se.color+' 0 6px,transparent 6px 10px)':''}"></i>${esc(se.name)}</span>`).join('')}</div>`:'';
  host.innerHTML=leg+s;
  const svg=$('svg',host),t=tip(host),hv=$('.hv',svg);
  const pts=c.series.flatMap((se,si)=>se.x.map((x,i)=>({se,x,y:se.y[i],px:X(x),py:Y(se.y[i])})));
  function move(ev){
    const r=svg.getBoundingClientRect(),p=ev.touches?ev.touches[0]:ev;
    const sx=(p.clientX-r.left)*W_/r.width,sy=(p.clientY-r.top)*H_/r.height;
    let best=null,bd=1e9;pts.forEach(q=>{const d=(q.px-sx)**2+(q.py-sy)**2*.25;if(d<bd){bd=d;best=q}});
    if(!best||bd>3600){t.style.display='none';hv.innerHTML='';return}
    hv.innerHTML=`<circle cx="${best.px}" cy="${best.py}" r="8" fill="none" stroke="#fff" stroke-width="1.5"/>`;
    t.innerHTML=`<b style="color:${best.se.color}">${esc(best.se.name)}</b><br>${esc(c.xShort||c.xLabel)}: ${fmt(best.x,c.xd2??xd)}<br>${esc(c.yShort||c.yLabel)}: ${fmt(best.y,c.yd2??Math.max(yd,2))}`;
    t.style.display='block';t.style.left=(best.px/W_*r.width)+'px';t.style.top=(best.py/H_*r.height)+'px';
  }
  svg.addEventListener('mousemove',move);svg.addEventListener('touchstart',move,{passive:true});svg.addEventListener('touchmove',move,{passive:true});
  svg.addEventListener('mouseleave',()=>{t.style.display='none';hv.innerHTML=''});
}

function barChart(host,c){
  host.innerHTML='';
  const W_=720,H_=380,m={l:84,r:22,t:30,b:70};
  let log=!!c.log;
  const draw=()=>{
    const vals=c.series.flatMap(s=>s.y);
    const pos=vals.filter(v=>v>0);
    let y0,y1,yt;
    if(log){const lo=Math.floor(Math.log10(Math.min(...pos))),hi=Math.ceil(Math.log10(Math.max(...vals)));y0=lo;y1=hi;yt=[];for(let e=lo;e<=hi;e++)yt.push(e)}
    else{const neg=Math.min(...vals)<0;y0=neg?Math.min(...vals)*1.25:0;y1=Math.max(0,Math.max(...vals))*1.25||1;yt=ticks(y0,y1,6)}
    const Y=v=>{const u=log?Math.log10(Math.max(v,10**y0)):v;return H_-m.b-(u-y0)/(y1-y0)*(H_-m.t-m.b)};
    const n=c.cats.length,gw=(W_-m.l-m.r)/n,ns=c.series.length,bw=Math.min(70,gw*.7/ns);
    let s=`<svg viewBox="0 0 ${W_} ${H_}" role="img" aria-label="${esc(c.title)}">`;
    yt.forEach(v=>{const yy=Y(log?10**v:v);s+=`<line x1="${m.l}" x2="${W_-m.r}" y1="${yy}" y2="${yy}" stroke="${LINE}"/><text x="${m.l-8}" y="${yy+4}" text-anchor="end" fill="${G}" font-size="12" font-family="ui-monospace,monospace">${log?(v>=0?fmt(10**v,0):fmt(10**v,Math.min(4,-v))):fmt(v,c.yd??(v<1&&v>0?3:0))}</text>`});
    s+=`<line x1="${m.l}" y1="${m.t}" x2="${m.l}" y2="${H_-m.b}" stroke="${G}"/><line x1="${m.l}" y1="${H_-m.b}" x2="${W_-m.r}" y2="${H_-m.b}" stroke="${G}"/>`;
    if(!log&&y0<0)s+=`<line x1="${m.l}" x2="${W_-m.r}" y1="${Y(0)}" y2="${Y(0)}" stroke="${W}" stroke-width="1.2"/>`;
    c.cats.forEach((cat,i)=>{
      const cx=m.l+gw*(i+.5);
      c.series.forEach((se,j)=>{
        const bx=cx-bw*ns/2+bw*j,vv=se.y[i],yv=Y(vv),y00=log?H_-m.b:Y(0),yy=Math.min(yv,y00),h=Math.abs(yv-y00);
        s+=`<rect class="bar" data-i="${i}" data-j="${j}" x="${bx}" y="${yy}" width="${bw-3}" height="${Math.max(1,h)}" rx="3" fill="${se.color}"/>`;
        s+=`<text x="${bx+(bw-3)/2}" y="${vv<0?yy+h+15:yy-6}" text-anchor="middle" fill="${W}" font-size="11.5" font-family="ui-monospace,monospace">${c.label?c.label(se.y[i]):fmt(se.y[i],c.vd??2)}</text>`;
      });
      const words=String(cat).split(' ');const lines=[];let cur='';words.forEach(w=>{if((cur+' '+w).trim().length>16){lines.push(cur);cur=w}else cur=(cur+' '+w).trim()});lines.push(cur);
      lines.forEach((ln,k)=>s+=`<text x="${cx}" y="${H_-m.b+18+k*15}" text-anchor="middle" fill="${G}" font-size="12.5">${esc(ln)}</text>`);
    });
    s+=`<text transform="translate(18 ${(m.t+H_-m.b)/2}) rotate(-90)" text-anchor="middle" fill="${W}" font-size="13">${esc(c.yLabel)}${log?' (escala logarítmica)':''}</text>`;
    if(c.xLabel)s+=`<text x="${(m.l+W_-m.r)/2}" y="${H_-6}" text-anchor="middle" fill="${W}" font-size="13">${esc(c.xLabel)}</text>`;
    s+='</svg>';
    const leg=c.series.length>1?`<div class="legend">${c.series.map(se=>`<span><i style="background:${se.color}"></i>${esc(se.name)}</span>`).join('')}</div>`:'';
    const ctl=c.logToggle?`<div class="ctl"><button type="button" class="btn sm" data-lin>Lineal</button><button type="button" class="btn sm" data-log>Logarítmica</button></div>`:'';
    host.innerHTML=ctl+leg+s;
    if(c.logToggle){const bl=$('[data-lin]',host),bg=$('[data-log]',host);bl.style.borderColor=log?'':A;bg.style.borderColor=log?A:'';bl.onclick=()=>{log=false;draw()};bg.onclick=()=>{log=true;draw()}}
    const t=tip(host),svg=$('svg',host);
    $$('.bar',svg).forEach(r=>{
      const show=()=>{const i=+r.dataset.i,j=+r.dataset.j,se=c.series[j],bb=r.getBoundingClientRect(),hb=host.getBoundingClientRect();
        t.innerHTML=`<b style="color:${se.color}">${esc(se.name)}</b><br>${esc(c.cats[i])}<br>${esc(c.yShort||c.yLabel)}: ${c.tipFmt?c.tipFmt(se.y[i]):fmt(se.y[i],c.vd??2)}`;
        t.style.display='block';t.style.left=(bb.left-hb.left+bb.width/2)+'px';t.style.top=(bb.top-hb.top)+'px'};
      r.addEventListener('mouseenter',show);r.addEventListener('focus',show);r.addEventListener('touchstart',show,{passive:true});r.addEventListener('mouseleave',()=>t.style.display='none');
    });
  };
  draw();
}

/* ---- datos de las gráficas (valores de las tablas del portfolio) ---- */
const D={
  d1:[0,10,20,30,40,50,60,70,80,90,100],
  dist:[4,6,8,10,12],teo:[23.32,34.99,46.65,58.31,69.97],m1:[23,35,49,57,72],m2:[25,34,47,59,71],m3:[24,36,50,61,73],
  media:[24,35,48.67,59,72],calc:[4.1160,6.0025,8.3463,10.1185,12.3480],err:[2.900,0.042,4.329,1.185,2.900]
};
const CH={
  'c-1a':{type:'xy',title:'Distancia y tiempo de retorno',xLabel:'Distancia (m)',yLabel:'Tiempo de retorno (ms)',xShort:'d (m)',yShort:'t (ms)',xmin:0,xmax:100,ymin:0,xd:0,eq:'t = 1,3333 d · R² = 1,0000',
    series:[{name:'t = 2d/v (v = 1500 m/s)',color:A,x:D.d1,y:D.d1.map(d=>2*d/1500*1000)}]},
  'c-2':{type:'bar',title:'Impedancia acústica',cats:['Aire','Agua dulce','Agua marina','Tejido de caballa'],yLabel:'Impedancia (rayl)',yShort:'Z (rayl)',logToggle:true,log:false,
    series:[{name:'Z (rayl)',color:A,y:[429,1500000,1540000,1627000]}],label:v=>v>=1e6?fmt(v/1e6,3)+' M':fmt(v,0),tipFmt:v=>fmt(v,0)+' rayl'},
  'c-3':{type:'bar',title:'Reflexión de intensidad',cats:['Agua marina – aire','Agua marina – agua dulce','Agua marina – tejido de caballa'],yLabel:'Intensidad reflejada (%)',yShort:'R (%)',logToggle:true,log:false,vd:4,
    series:[{name:'Reflexión (%)',color:O,y:[99.8886,0.0173,0.0755]}],tipFmt:v=>fmt(v,4)+' %'},
  'c-4b':{type:'bar',title:'Reflexión ampliada',cats:['Agua marina – agua dulce','Agua marina – tejido de caballa'],yLabel:'Intensidad reflejada (%)',yShort:'R (%)',vd:4,yd:3,
    series:[{name:'Reflexión (%)',color:A,y:[0.0173,0.0755]}],tipFmt:v=>fmt(v,4)+' %'},
  'c-7':{type:'xy',title:'Tiempos de retorno: teoría y mediciones',xLabel:'Distancia de referencia (m)',yLabel:'Tiempo de retorno (ms)',xShort:'d ref. (m)',yShort:'t (ms)',xd:0,yd2:2,
    series:[{name:'Teórico (343 m/s)',color:G,dash:true,nomark:true,x:D.dist,y:D.teo},{name:'Medición 1',color:B,x:D.dist,y:D.m1},{name:'Medición 2',color:O,x:D.dist,y:D.m2},{name:'Medición 3',color:'#5be37d',x:D.dist,y:D.m3}]},
  'c-8':{type:'bar',title:'Distancias de referencia y calculadas',cats:D.dist.map(d=>d+' m'),yLabel:'Distancia (m)',yShort:'d (m)',vd:3,xLabel:'Distancia de referencia',
    series:[{name:'Referencia',color:B,y:D.dist},{name:'Calculada',color:O,y:D.calc}],tipFmt:v=>fmt(v,4)+' m'},
  'c-9':{type:'bar',title:'Error relativo de las distancias',cats:D.dist.map(d=>d+' m'),yLabel:'Error relativo (%)',yShort:'Er (%)',vd:3,xLabel:'Distancia de referencia',
    series:[{name:'Error relativo (%)',color:B,y:D.err}],tipFmt:v=>fmt(v,3)+' %'},
  'c-10':{type:'xy',title:'Regresión lineal del tiempo medio',xLabel:'Distancia de referencia (m)',yLabel:'Tiempo medio (ms)',xShort:'d ref. (m)',yShort:'t medio (ms)',xd:0,xmin:3,xmax:13,ymin:15,ymax:80,eq:'t = 6,0000 d − 0,2667 · R² = 0,99855',
    series:[{name:'Ajuste lineal',color:B,dash:true,nomark:true,x:[3.5,12.5],y:[6*3.5-.2667,6*12.5-.2667]},{name:'Mediciones medias',color:A,line:false,x:D.dist,y:D.media}]}
};
const VG=window.VIGO||{p:[],z:[],T:[],S:[],cT:[],cS:[],cD:[],dT:[],dS:[],dD:[],dJ:[],c:[],real:[],est:[],err:[]};
Object.assign(CH,{
  'c-v1':{type:'xy',title:'Influencia de la temperatura',xLabel:'Temperatura observada (°C)',yLabel:'Mackenzie, con S y D fijas (m/s)',xShort:'T (°C)',yShort:'c (m/s)',xd:1,yd:1,xd2:3,yd2:2,
    series:[{name:'Mackenzie (solo cambia T)',color:O,line:false,x:VG.T,y:VG.cT}]},
  'c-v2':{type:'xy',title:'Influencia de la salinidad',xLabel:'Salinidad observada',yLabel:'Mackenzie, con T y D fijas (m/s)',xShort:'S',yShort:'c (m/s)',xd:3,yd:3,xd2:4,yd2:3,
    series:[{name:'Mackenzie (solo cambia S)',color:B,line:false,x:VG.S,y:VG.cS}]},
  'c-v3':{type:'xy',title:'Influencia de la profundidad',xLabel:'Profundidad aproximada (m)',yLabel:'Mackenzie, con T y S fijas (m/s)',xShort:'D (m)',yShort:'c (m/s)',xd:0,yd:2,xd2:2,yd2:3,
    series:[{name:'Mackenzie (solo cambia D)',color:'#b7a0ed',nomark:true,x:VG.z,y:VG.cD}]},
  'c-v4':{type:'xy',title:'Comparación de efectos',xLabel:'Profundidad aproximada (m)',yLabel:'Δc respecto al primer registro (m/s)',xShort:'D (m)',yShort:'Δc (m/s)',xd:0,yd:1,xd2:2,yd2:3,
    series:[{name:'Temperatura',color:O,nomark:true,x:VG.z,y:VG.dT},{name:'Salinidad',color:B,nomark:true,x:VG.z,y:VG.dS},{name:'Profundidad',color:'#b7a0ed',nomark:true,x:VG.z,y:VG.dD},{name:'Conjunto',color:A,nomark:true,x:VG.z,y:VG.dJ}]},
  'c-v5':{type:'xy',title:'Perfil de temperatura',xLabel:'Temperatura (°C)',yLabel:'Profundidad (m)',xShort:'T (°C)',yShort:'D (m)',yrev:true,ymin:0,ymax:100,yticks:[0,20,40,60,80,100],xd:1,xd2:3,yd2:2,
    series:[{name:'T observada',color:O,nomark:true,x:VG.T,y:VG.z}]},
  'c-v6':{type:'xy',title:'Perfil de salinidad',xLabel:'Salinidad',yLabel:'Profundidad (m)',xShort:'S',yShort:'D (m)',yrev:true,ymin:0,ymax:100,yticks:[0,20,40,60,80,100],xd:3,xd2:4,yd2:2,
    series:[{name:'S observada',color:B,nomark:true,x:VG.S,y:VG.z}]},
  'c-v7':{type:'xy',title:'Perfil de velocidad acústica',xLabel:'Velocidad del sonido (m/s)',yLabel:'Profundidad (m)',xShort:'c (m/s)',yShort:'D (m)',yrev:true,ymin:0,ymax:100,yticks:[0,20,40,60,80,100],xd:1,xd2:2,yd2:2,
    series:[{name:'Mackenzie (T, S y D observadas)',color:A,nomark:true,x:VG.c,y:VG.z},{name:'Referencia 1500 m/s',color:G,dash:true,nomark:true,x:VG.z.map(()=>1500),y:VG.z}]},
  'c-v8':{type:'xy',title:'Error acumulado',xLabel:'Profundidad del objetivo (m)',yLabel:'Error firmado (cm)',xShort:'D (m)',yShort:'Error (cm)',xd:0,yd:1,xd2:2,yd2:2,
    series:[{name:'Error con 1500 m/s',color:A,nomark:true,x:VG.z,y:VG.err}]},
  'c-v9':{type:'xy',title:'Distancias real y estimada',xLabel:'Tramo real (m)',yLabel:'Distancia (m)',xShort:'Tramo real (m)',yShort:'Distancia (m)',xd:0,yd:0,xd2:2,yd2:3,
    series:[{name:'Real',color:A,nomark:true,x:VG.real,y:VG.real},{name:'Estimada con 1500 m/s',color:O,dash:true,nomark:true,x:VG.real,y:VG.est}]},
  'c-v10':{type:'bar',title:'Efecto entre los extremos del perfil',cats:['Temperatura','Salinidad','Profundidad','Conjunto'],yLabel:'Δc (m/s)',yShort:'Δc (m/s)',vd:3,yd:1,
    series:[{name:'Δc (m/s)',color:A,y:[-4.569,0.056,1.395,-3.118]}],tipFmt:v=>(v>0?'+':'')+fmt(v,3)+' m/s',label:v=>(v>0?'+':'')+fmt(v,3)}
});
function initCharts(){
  $$('.chart[data-chart]').forEach(h=>{const c=CH[h.dataset.chart];if(!c)return;(c.type==='bar'?barChart:xyChart)(h,c)});
}

/* ============ hero (ecosonda animada) ============ */
function hero(){
  const cv=$('#hero');if(!cv)return;const x=cv.getContext('2d');
  let w=0,h=0,dpr=1,run=true;
  const rnd=(a,b)=>a+Math.random()*(b-a);
  let fish=[],pulses=[],echoes=[],bed=[],t=0,last=0,nextP=0;
  function size(){dpr=Math.min(2,devicePixelRatio||1);w=cv.clientWidth;h=cv.clientHeight;cv.width=w*dpr;cv.height=h*dpr;x.setTransform(dpr,0,0,dpr,0,0);
    bed=[];const base=h*.88;let y=base;for(let i=0;i<=40;i++){y+= (Math.random()-.5)*26;y=Math.max(h*.8,Math.min(h*.95,y));bed.push([w*i/40,y])}
    fish=Array.from({length:Math.round(Math.max(6,w/150))},()=>({x:rnd(0,w),y:rnd(h*.32,h*.74),s:rnd(.7,1.4),v:rnd(10,26)*(Math.random()<.5?-1:1),ph:rnd(0,6)}));}
  const TX=()=>({x:w*.74,y:34});
  function bedY(px){for(let i=1;i<bed.length;i++)if(bed[i][0]>=px){const a=bed[i-1],b=bed[i],k=(px-a[0])/(b[0]-a[0]);return a[1]+(b[1]-a[1])*k}return bed[bed.length-1][1]}
  function drawFish(f){
    x.save();x.translate(f.x,f.y);x.scale(Math.sign(f.v)*f.s,f.s);
    const sw=Math.sin(t*3+f.ph)*3;
    x.fillStyle='#0d3a47';x.strokeStyle='#61e0db88';x.lineWidth=1;
    x.beginPath();x.moveTo(-16,0);x.quadraticCurveTo(0,-11,16,0);x.quadraticCurveTo(0,11,-16,0);x.fill();x.stroke();
    x.beginPath();x.moveTo(-16,0);x.lineTo(-27,-8+sw);x.lineTo(-27,8+sw);x.closePath();x.fill();x.stroke();
    x.fillStyle='#61e0db';x.beginPath();x.arc(8,-2,1.4,0,6.3);x.fill();
    x.restore();
  }
  function frame(ts){
    if(!run){requestAnimationFrame(frame);return}
    const dt=Math.min(.05,(ts-last)/1000||0);last=ts;t+=dt;
    x.clearRect(0,0,w,h);
    // rejilla de profundidad
    x.strokeStyle='#0d222b';x.lineWidth=1;x.font='11px ui-monospace,monospace';x.fillStyle='#3d6270';
    for(let i=0;i<=5;i++){const yy=34+(h*.88-34)*i/5;x.beginPath();x.moveTo(0,yy);x.lineTo(w,yy);x.stroke();x.fillText((i*25)+' m',w-44,yy-4)}
    // cono
    const tx=TX();
    const g=x.createRadialGradient(tx.x,tx.y,0,tx.x,tx.y,h);g.addColorStop(0,'#61e0db22');g.addColorStop(1,'#61e0db00');
    x.fillStyle=g;x.beginPath();x.moveTo(tx.x,tx.y);x.arc(tx.x,tx.y,h*1.1,Math.PI*.33,Math.PI*.67);x.closePath();x.fill();
    // lecho marino
    x.beginPath();x.moveTo(0,h);bed.forEach(p=>x.lineTo(p[0],p[1]));x.lineTo(w,h);x.closePath();
    const bg=x.createLinearGradient(0,h*.8,0,h);bg.addColorStop(0,'#0a2a38');bg.addColorStop(1,'#000');x.fillStyle=bg;x.fill();
    x.strokeStyle='#ffc07899';x.lineWidth=1.5;x.beginPath();bed.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.stroke();
    // peces
    fish.forEach(f=>{f.x+=f.v*dt;f.y+=Math.sin(t+f.ph)*.15;if(f.x<-40)f.x=w+40;if(f.x>w+40)f.x=-40;drawFish(f)});
    // transductor
    x.fillStyle='#31505c';x.strokeStyle=A;x.lineWidth=1.5;x.fillRect(tx.x-24,tx.y-16,48,16);x.strokeRect(tx.x-24,tx.y-16,48,16);
    // pulsos
    if(t>nextP){pulses.push({r:0,hit:new Set()});nextP=t+3.2}
    pulses.forEach(p=>{
      p.r+=170*dt;
      x.strokeStyle=`rgba(97,224,219,${Math.max(0,.8-p.r/(h*1.05))})`;x.lineWidth=2;
      x.beginPath();x.arc(tx.x,tx.y,p.r,Math.PI*.33,Math.PI*.67);x.stroke();
      fish.forEach((f,i)=>{if(!p.hit.has(i)){const d=Math.hypot(f.x-tx.x,f.y-tx.y);const ang=Math.atan2(f.y-tx.y,f.x-tx.x);if(p.r>=d&&ang>Math.PI*.33&&ang<Math.PI*.67){p.hit.add(i);echoes.push({x:f.x,y:f.y,r:4,c:'255,192,120',tx:tx.x,ty:tx.y})}}});
      if(!p.bed){const by=bedY(tx.x);if(p.r>=by-tx.y){p.bed=true;echoes.push({x:tx.x,y:by,r:4,c:'255,192,120',big:true,tx:tx.x,ty:tx.y})}}
    });
    pulses=pulses.filter(p=>p.r<h*1.1);
    echoes.forEach(e=>{
      e.r+=120*dt;const d=Math.hypot(e.x-e.tx,e.y-e.ty);
      x.strokeStyle=`rgba(${e.c},${Math.max(0,.75-e.r/(e.big?260:150))})`;x.lineWidth=1.6;x.setLineDash([5,5]);
      x.beginPath();x.arc(e.x,e.y,e.r,Math.PI*1.2,Math.PI*1.8);x.stroke();x.setLineDash([]);
    });
    echoes=echoes.filter(e=>e.r<(e.big?260:150));
    requestAnimationFrame(frame);
  }
  size();addEventListener('resize',()=>{size()});
  if(RM){nextP=0;let tt=0;for(let i=0;i<60;i++){t+=.05}
    pulses=[{r:h*.45,hit:new Set(),bed:false}];last=0;frame(0);run=false;requestAnimationFrame(()=>{});return}
  new IntersectionObserver(es=>{run=es[0].isIntersecting;if(run)last=performance.now()}).observe(cv);
  requestAnimationFrame(frame);
}

/* ============ decoración por capítulo ============ */
function deco(type){
  const sine=(y,amp,len,ph=0,w=520)=>{let d='';for(let x=0;x<=w;x+=6)d+=(x?'L':'M')+x+' '+(y+amp*Math.sin((x+ph)/len)).toFixed(1)+' ';return d};
  const rings=(cx,cy,n,col)=>Array.from({length:n},(_,i)=>`<circle class="pulse-ring" style="animation-delay:${i*1.1}s" cx="${cx}" cy="${cy}" r="${90}" fill="none" stroke="${col}" stroke-width="1.6"/>`).join('');
  const grid=`<g stroke="#0f2a35" stroke-width="1">${Array.from({length:9},(_,i)=>`<line x1="0" x2="520" y1="${i*25}" y2="${i*25}"/>`).join('')}</g>`;
  const V=(b)=>`<svg viewBox="0 0 520 200" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">${grid}${b}</svg>`;
  switch(type){
    case 'pulse':return V(`<rect x="380" y="6" width="60" height="16" fill="#31505c" stroke="${A}"/>${rings(410,22,4,A)}<path d="M410 22 L330 200 M410 22 L490 200" stroke="${A}44" fill="none"/><ellipse cx="380" cy="130" rx="17" ry="7" fill="#0d3a47" stroke="${A}"/><path d="M363 130 l-12 -7 v14z" fill="#0d3a47" stroke="${A}"/><path class="wavepath" d="M410 195 Q 410 150 380 135" stroke="${O}" fill="none" stroke-width="2"/>`);
    case 'device':return V(`<rect x="300" y="40" width="150" height="110" rx="10" fill="#04141c" stroke="${A}88"/><path d="${sine(95,22,12,0,520).replace(/M\d+/,'M310')}" stroke="${A}" fill="none" clip-path="inset(0)" opacity=".0"/><polyline fill="none" stroke="${A}" stroke-width="2" points="310,110 330,110 338,70 346,130 354,95 362,110 390,110 398,80 406,125 414,110 440,110"/><circle cx="470" cy="60" r="6" fill="${O}"/>${rings(220,100,3,B)}`);
    case 'wave':return V(`<path class="wavepath" d="${sine(100,26,26)}" stroke="${A}" fill="none" stroke-width="2"/><path class="wavepath" style="animation-duration:6s" d="${sine(100,14,18,40)}" stroke="${B}" fill="none" stroke-width="1.5"/>${Array.from({length:30},(_,i)=>`<line x1="${20+i*17+Math.sin(i/2)*5}" x2="${20+i*17+Math.sin(i/2)*5}" y1="30" y2="170" stroke="${A}33"/>`).join('')}`);
    case 'thermo':return V(`<rect x="440" y="30" width="14" height="120" rx="7" fill="none" stroke="${O}"/><circle cx="447" cy="158" r="14" fill="${O}"/><rect x="443" y="60" width="8" height="98" fill="${O}"/><path class="wavepath" d="${sine(70,22,20)}" stroke="${O}" fill="none" stroke-width="2"/><path class="wavepath" style="animation-direction:reverse" d="${sine(130,12,34)}" stroke="${B}" fill="none" stroke-width="2"/>`);
    case 'salt':return V(Array.from({length:46},(_,i)=>{const x=(i*97)%500+10,y=(i*53)%170+15;const c=i%3?A:O;return `<circle class="drift" style="animation-delay:${(i%7)*.5}s;animation-duration:${5+(i%5)}s" cx="${x}" cy="${y}" r="${i%3?3:4.5}" fill="${c}" opacity=".75"/>`}).join('')+`<path class="wavepath" d="${sine(100,10,30)}" stroke="${B}88" fill="none"/>`);
    case 'depth':return V(Array.from({length:7},(_,i)=>`<path d="${sine(30+i*24,5+i,60+i*8,i*30)}" stroke="${A}${(60-i*6).toString(16).padStart(2,'0')}" fill="none" stroke-width="1.5"/>`).join('')+`<line x1="470" x2="470" y1="10" y2="190" stroke="${G}"/>${Array.from({length:7},(_,i)=>`<line x1="462" x2="478" y1="${20+i*26}" y2="${20+i*26}" stroke="${G}"/><text x="452" y="${24+i*26}" fill="${G}" font-size="10" text-anchor="end" font-family="monospace">${i*1000}</text>`).join('')}<circle class="drift" cx="470" cy="60" r="6" fill="${O}"/>`);
    case 'imped':return V(`<rect x="250" y="20" width="130" height="160" fill="#0a3042"/><rect x="380" y="20" width="130" height="160" fill="#26363b"/><line x1="380" x2="380" y1="20" y2="180" stroke="#fff" stroke-dasharray="5 4"/><path class="wavepath" d="${sine(70,18,10,0,130).replace(/M0/,'M250')}" transform="translate(250 0)" stroke="${B}" fill="none" stroke-width="2"/><path class="wavepath" style="animation-direction:reverse" d="${sine(130,16,10,0,130)}" transform="translate(250 0)" stroke="${A}" fill="none" stroke-width="2"/><path class="wavepath" d="${sine(70,5,10,0,130)}" transform="translate(380 0)" stroke="${O}" fill="none" stroke-width="2"/>`);
    case 'fish':return V(Array.from({length:60},(_,i)=>{const cx=(i*37)%420+60,cy=(i*29)%120+40;return `<circle cx="${cx}" cy="${cy}" r="${1+i%3}" fill="${['#ffc078','#61e0db','#38bdf8'][i%3]}" opacity="${.35+(i%4)*.15}"/>`}).join('')+`<path d="M300 150 Q340 80 380 150" stroke="${O}" fill="none" stroke-width="3" opacity=".8"/><path d="M380 160 Q420 90 460 160" stroke="${A}" fill="none" stroke-width="3" opacity=".8"/><path d="M0 188 Q130 168 260 184 T520 176" stroke="${O}" fill="none" stroke-width="2.4"/>`);
    case 'reg':return V(`<line x1="260" y1="170" x2="500" y2="30" stroke="${B}" stroke-width="2" stroke-dasharray="7 6"/>${[[300,150],[340,118],[385,100],[430,62],[470,42]].map(([x,y],i)=>`<circle class="drift" style="animation-delay:${i*.4}s" cx="${x}" cy="${y}" r="5" fill="${A}"/><line x1="${x}" x2="${x}" y1="${y}" y2="${170-(x-260)*.583}" stroke="${O}" opacity=".7"/>`).join('')}<line x1="260" y1="10" x2="260" y2="180" stroke="${G}"/><line x1="260" y1="180" x2="515" y2="180" stroke="${G}"/>`);
    case 'lab':return V(Array.from({length:6},(_,i)=>`<rect x="${270+(i%3)*80}" y="${30+Math.floor(i/3)*80}" width="68" height="62" rx="8" fill="#06202a" stroke="${A}66"/><path class="wavepath" d="${sine(61+Math.floor(i/3)*80,10,8+i*3,0,68).replace(/M0/,'M0')}" transform="translate(${270+(i%3)*80} 0)" stroke="${[A,O,B,A,O,B][i]}" fill="none" stroke-width="1.6"/>`).join(''));
    case 'book':return V(Array.from({length:8},(_,i)=>`<rect x="${290+i*24}" y="${40+(i%3)*10}" width="18" height="${120-(i%3)*10}" rx="2" fill="${i%2?'#0a3042':'#092b40'}" stroke="${A}55"/>`).join('')+`<path class="wavepath" d="${sine(176,5,20)}" stroke="${O}" fill="none"/>`);
    default:return V(rings(420,100,3,A));
  }
}
function initDeco(){$$('.deco[data-deco]').forEach(e=>{e.innerHTML=deco(e.dataset.deco)})}

/* ============ laboratorio incrustado ============ */
addEventListener('message',e=>{
  if(!e.data||!e.data.acousticLab)return;
  $$('iframe.labframe').forEach(f=>{if(f.contentWindow===e.source&&e.data.h>200)f.style.height=(e.data.h+6)+'px'});
});

/* ============ buscador (índice generado en la construcción) ============ */
function initSearch(){
  const inp=$('#q'),box=$('#results');if(!inp)return;
  const IDX=(window.SEARCH||[]).map(r=>({...r,n:norm(r.x)}));
  const here=location.pathname.split('/').pop()||'index.html';
  const run=()=>{
    const q=norm(inp.value.trim());
    if(q.length<2){box.classList.remove('on');return}
    const terms=q.split(/\s+/).filter(Boolean),hits=[],seen=new Set();
    for(const r of IDX){
      if(terms.every(t=>r.n.includes(t))){
        const key=r.p+r.id+r.n.slice(0,40);if(seen.has(key))continue;seen.add(key);
        hits.push(r);if(hits.length>=14)break;
      }
    }
    if(!hits.length){box.innerHTML='<div class="none">Sin resultados para «'+esc(inp.value)+'».</div>';box.classList.add('on');return}
    box.innerHTML=hits.map(r=>{
      const p=r.n.indexOf(terms[0]);const a=Math.max(0,p-50),b=Math.min(r.x.length,p+90);
      let sn=esc(r.x.slice(a,b));
      terms.forEach(t=>{const re=new RegExp('('+t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+')','gi');sn=sn.replace(re,'<mark>$1</mark>')});
      return `<a href="${r.p}#${r.id}"><small>${esc(r.pt)} › ${esc(r.t.slice(0,50))}</small>${a>0?'…':''}${sn}${b<r.x.length?'…':''}</a>`;
    }).join('');
    box.classList.add('on');
    $$('a',box).forEach(a=>a.addEventListener('click',()=>{box.classList.remove('on');body.classList.remove('nav')}));
  };
  inp.addEventListener('input',run);
  inp.addEventListener('focus',run);
  document.addEventListener('click',e=>{if(!e.target.closest('.search'))box.classList.remove('on')});
}

/* ============ saltos con resaltado ============ */
addEventListener('hashchange',()=>{
  const el=document.getElementById(location.hash.slice(1));
  if(el&&el.tagName==='LI'){el.classList.remove('hl');void el.offsetWidth;el.classList.add('hl')}
});

/* ============ arranque ============ */
initCharts();initDeco();hero();initSearch();onScroll();
})();
