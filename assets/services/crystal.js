/* Дерябин · Объёмная инфографика. Фазы 0…1, одна сцена на активный слайд. */
(function () {
'use strict';
const keys=['audit','interfaces','crm','automation','ai','analytics','support','turnkey'];
const loop = t=>Math.sin(2*Math.PI*t);
const ramp = x=>{x=Math.max(0,Math.min(x,1));return x*x*(3-2*x)};
const rise=(t,a,b)=>ramp((t-a)/(b-a));
const pulse=(t,a,b,c,d)=>rise(t,a,b)-rise(t,c,d);
const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const paint=s=>s[0]==='@'?'url(#PREFIX-'+s.slice(1)+')':s;
const group=(tf,s,op=1)=>'<g transform="'+tf+'" opacity="'+op+'">'+s+'</g>';
const tr=(x,y)=>'translate('+x+' '+y+')';
const at=(x,y,s,o=1)=>group(tr(x,y),s,o);
const zoom=(x,y,k,v=k)=>tr(x,y)+' scale('+k+' '+v+') '+tr(-x,-y);
const rect=(x,y,w,h,r,c,line='none',sw=1,o=1)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+paint(c)+'" stroke="'+paint(line)+'" stroke-width="'+sw+'" opacity="'+o+'"/>';
const oval=(x,y,w,h,c,line='none',sw=1,o=1)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+w+'" ry="'+h+'" fill="'+paint(c)+'" stroke="'+paint(line)+'" stroke-width="'+sw+'" opacity="'+o+'"/>';
const dot=(x,y,r,c,l,w,o)=>oval(x,y,r,r,c,l,w,o);
const path=(d,c='none',l='none',w=1,o=1,attr='')=>'<path d="'+d+'" fill="'+paint(c)+'" stroke="'+paint(l)+'" stroke-width="'+w+'" opacity="'+o+'" '+attr+'/>';
const line=(d,l,w,o,a)=>path(d,'none',l,w,o,a);
function gradient(id,str,dir='x2="0%" y2="100%"',type='linearGradient'){
 const a=str.split(' ');
 return '<'+type+' id="PREFIX-'+id+'" '+dir+'>'+a.map((it,i)=>{
 const [c,o=1,p=i*100/(a.length-1)]=it.split(':');
 return '<stop offset="'+p+'%" stop-color="#'+c+'" stop-opacity="'+o+'"/>';
 }).join('')+'</'+type+'>';
}
function studio(){
 const diag='x2="84%" y2="100%"', hor='x2="100%" y2="0%"',rev='x1="100%" y1="0%" x2="0%" y2="100%"';
 return '<defs>'+
 gradient('glass','fafcff:.92 b6c3ce:.55:25 ffffff:.78:41 e5ebf0:.62:42 c5d1dc:.55:72 ffffff:.82:94 a6b3be:.6',diag)+
 gradient('rim','7e8d9d ffffff:1:6 d4e1e9:1:12 8194a1:1:28 fafcff:1:32 abb8c6:1:48 ffffff:1:58 99a6b0:1:78 44515d:1:84 ffffff:1:90 919da5',diag)+
 gradient('edge','f5fbff b2bdc7 61727e:1:18 d3dce4:1:23 ffffff:1:29 c6cdd6:1:53 717e89:1:79 fbfdfd:1:87 bbc6cd:1:95 788896',hor)+
 gradient('glint','ffffff:0 ffffff:.05:25 ffffff:.94:26 ffffff:.22:45 ffffff:0:46 ffffff:0:65 ffffff:.7:66 ffffff:0',diag)+
 gradient('white','ffffff fdfdfc:1:32 f2f0ef:1:66 dbd8d6',diag)+
 gradient('porcelain','c0bdbb fbfcfd:1:7 e9e6e4:1:15 c1bcb9:1:65 a19d9c:1:90 cfc9c6',hor)+
 gradient('inset','73818e aeb8c2 e4e8eb')+
 gradient('orange','fff4ad ffc54e:1:6 ff9b04:1:25 ff6b00:1:65 f14b00:1:90 ffa702',diag)+
 gradient('amber','ffcc45 ee6400:1:10 ff9600:1:29 f94700:1:71 b93101:1:90 ff9200',hor)+
 gradient('tube','ff7c00 fdb52a:1:18 ee4200:1:45 ffab09:1:68 f86000:1:86 ff8d00',hor)+
 gradient('lens','ffffff:.88 b9d8ec:.67:20 ffffff:.7:21 f5fafe:.64:54 a7bfce:.64:94 ffffff:.86',rev)+
 gradient('shadow','282c3a:.38 525869:.19:36 87909d:0','','radialGradient')+
 gradient('warm','ff9000:.47 ff8700:.2:48 ff7e00:0','','radialGradient')+
 gradient('shine','ffffff:.92 ffffff:.5:40 ffffff:0','','radialGradient')+
 '</defs>';
}
const shadow=(x,y,w,h,o=1)=>oval(x,y,w,h,'@shadow','none',0,o);
const glow=(x,y,w,h,o=1)=>oval(x,y,w,h,'@warm','none',0,o);
function slab(x,y,w,h,r=16,m='glass',dx=7,dy=5){
 const g=m==='glass', a=m==='orange', side=g?'@edge':a?'@amber':'@porcelain';
 const front='@'+m;
 return at(x,y,rect(dx,dy,w,h,r,side,g?'@rim':side,1.3)+
 rect(dx*.6,dy*.6,w,h,r,side,g?'#f9fcff':side,.95)+
 rect(dx*.25,dy*.25,w,h,r,side,g?'@rim':side,1)+
 rect(0,0,w,h,r,front,g?'@rim':a?'#ff8b00':'#d7d6d5',g?2.2:1.2)+
 rect(1.3,1.3,w-2.6,h-2.6,r-1,'none','#fff',g?1.9:1,a?.45:.92)+
 (g?rect(4,4,w-8,h-8,r-2,'@glass','@rim',1,.67)+rect(6,6,w-12,h-12,r-4,'none','#fff',1.25,.84)+rect(2,2,w-4,h-4,r,'@glint','none',0,.47):''));
}
function disc(x,y,r,m='white'){
 const a=m==='orange',g=m==='glass';
 return at(x,y,dot(4,4,r,a?'@amber':g?'@edge':'@porcelain')+dot(2,2,r,a?'@amber':'@rim')+
 dot(0,0,r,'@'+m,a?'#ed6500':'@rim',1.25)+dot(0,0,r-1.6,'none','#fff',1.2,.83));
}
function browserPanel(w,h){
 return slab(0,0,w,h)+rect(10,10,w-20,h-20,11,'#ffffff','#fff',1,.66)+
 rect(11,32,w-22,1.6,.8,'#b4bec5','none',0,.64)+
 repeat(3,i=>dot(22+i*12,21,3.8,i?'@inset':'@orange'))+
 rect(71,18,w-93,6,3,'#c7cfd5','white',.6,.8);
}
function tick(x,y,k=1,col='#fff'){
 return group(tr(x,y)+' scale('+k+')',line('M-13 0 L-4 9 14 -10',col,6));
}
const cableShapes=[
 'M-16 180 C58 185 70 95 158 130 S330 245 457 54',
 'M-16 76 C62 67 95 193 208 173 S365 34 457 93',
 'M-16 150 C87 165 83 26 205 97 S345 234 457 99',
 'M-16 71 C97 96 113 209 226 153 S339 45 457 61',
 'M-16 186 C61 174 103 29 221 98 S360 236 457 96',
 'M-16 137 C117 19 131 203 259 170 S398 49 457 50',
 'M-16 65 C71 89 78 191 215 160 S342 39 457 78',
 'M-16 161 C96 183 89 35 202 103 S357 221 457 70'
];
function design(index,prefix='sample',phase=.64){
 const moves=[];
 function anim(s,fn,attr='transform'){
   const i=moves.push({fn,attr})-1;
   return '<g data-motion="'+i+'" '+attr+'="'+fn(phase)+'">'+s+'</g>';
 }
 const alpha=(s,fn)=>anim(s,fn,'opacity');
 const bounce=(s,d=0,h=4)=>anim(s,t=>tr(0,h*loop(t+d)));
 function draw(d,c,w,fn,extra=''){
   const i=moves.push({fn,attr:'stroke-dashoffset'})-1;
   return line(d,c,w,1,'data-motion="'+i+'" stroke-dashoffset="'+fn(phase)+'" '+extra);
 }
 function wire(d){
   const tube=line(d,'#c64300',7.4)+line(d,'@tube',6.2)+at(0,1.9,line(d,'#ffb102',1.35,.93))+
   at(0,-1.7,line(d,'#ffeb9c',1.2,.95))+at(0,-2.4,line(d,'white',.75,.65))+
   draw(d,'#fff7d9',2.4,t=>45-t*605,'stroke-dasharray="31 574"');
   return anim(at(0,4,line(d,'#ffa848',4,.13))+tube,t=>tr(0,loop(t)*3));
 }
 function checkSeal(x,y,r,delay=.26){
   return anim(at(x,y,glow(0,6,r*1.6,r*1.45)+disc(0,0,r,'orange')+tick(0,0,r/22)),t=>zoom(x,y,.001+pulse(t,delay,delay+.13,.86,.98)+.09*pulse(t,delay+.06,delay+.13,delay+.13,delay+.20)));
 }
 function audit(){
   const page=browserPanel(174,132)+rect(22,46,49,42,8,'@inset','#fff')+
    path('M25 81L39 66 48 73 58 61 69 75V84H25Z','#fff','none',0,.86)+dot(36,57,4,'white')+
    repeat(3,i=>rect(83,48+i*14,71-i*9,6,3,'@inset'))+
    rect(22,100,66,14,7,'@orange')+rect(99,101,47,10,5,'#c6cfd6');
   const handle=group('rotate(-43)',rect(-8,37,16,56,8,'@edge','@rim')+rect(-12,48,24,61,11,'@porcelain','@rim')+rect(-11,48,19,59,9,'@white','white')+rect(-12,51,24,7,3,'@amber'));
   const lens=handle+dot(4,4,50,'@lens','@amber',10)+dot(1,1,50,'none','#ba4100',9)+
    dot(0,0,49,'@lens','@orange',9)+dot(0,0,52,'none','#ffe588',1.35)+dot(0,0,44,'none','@edge',2.5)+
    dot(0,0,42.4,'none','white',1.3)+dot(0,0,40.5,'@glint','none',0,.33)+line('M-34 -12 Q-24 -38 4 -36','white',4.5,.9)+
    line('M24 28 Q31 24 34 16','white',3,.87)+
    alpha(line('M-19 0 L-6 13 20 -15','#fff',11)+line('M-19 0 L-6 13 20 -15','@orange',8),t=>pulse(t,.31,.4,.79,.91));
   return bounce(group('matrix(1 -.119 0 1 112 56)',page),.1)+
     anim(shadow(4,52,58,14,.62)+lens,t=>tr(250-54*pulse(t,0,.15,.15,.34)+14*pulse(t,.17,.35,.76,1),108+12*loop(t+.22)));
 }
 function interfaces(){
   const grid=repeat(15,i=>{
    const x=27+i%5*31,y=59+Math.floor(i/5)*26;
    return rect(x,y,20,16,4,'@inset','white',1,.63)+(i===7?alpha(rect(x-2,y-2,24,21,5,'@orange')+tick(x+10,y+9,.48),t=>pulse(t,.19,.3,.85,.98)):'');
   });
   const calendar=slab(0,0,191,145,20,'white',9,6)+path('M1 43V21Q1 2 21 2H170Q190 2 190 21V43Z','@orange')+
    repeat(2,i=>dot(40+i*111,19,9,'#984305')+rect(34+i*111,-14,12,39,6,'@edge','#fcf8f2',1))+grid;
   const clock=disc(0,0,44,'glass')+dot(0,0,37,'@white','white')+
    repeat(12,i=>group('rotate('+30*i+')',rect(-1.3,-33,2.6,i%3?4:7,1,'#84909b')))+
    anim(line('M0 0V-18','#424d56',5),t=>'rotate('+(60+30*rise(t,.02,.4)-30*rise(t,.85,1))+')')+
    anim(line('M0 0V-25','#fd7100',4),t=>'rotate('+(360*rise(t,.01,.4))+')')+dot(0,0,4.4,'@orange');
   return bounce(group('matrix(1 -.092 0 1 116 49)',calendar))+
    bounce(at(292,151,shadow(0,43,51,10)+clock),.47,6);
 }
 function crm(){
   const board=slab(0,0,217,141,18)+repeat(3,i=>at(14+i*65,16,
      rect(0,0,59,109,8,'#fff','white',1,.64)+rect(7,8,45,6,3,i===2?'@orange':'@inset')+
      repeat(i===0?2:1,j=>at(5,23+j*41,slab(0,0,47,32,5,'white',2,2)+rect(6,8,33,5,2,'@inset')+rect(6,18,23,4,2,'@inset')))));
   const lead=shadow(22,43,38,10)+slab(0,0,49,38,7,'orange',3,3)+dot(14,14,5,'white')+rect(6,21,16,9,4,'white')+rect(26,12,16,4,2,'white')+rect(26,21,11,4,2,'white');
   const fly=anim(lead,t=>tr(84+65*pulse(t,.07,.45,.77,1),79-14*pulse(t,.02,.22,.26,.45)));
   return bounce(group('matrix(1 -.09 0 1 106 54)',board+fly),.35)+checkSeal(326,157,24,.45);
 }
 function automation(){
   const table=slab(0,0,148,151,18)+rect(13,13,122,125,9,'#fff','white',1,.83)+
    rect(17,17,114,21,6,'@orange')+repeat(3,i=>at(21,46+i*31,rect(0,0,106,25,5,'#dfe5e9')+
      alpha(dot(12,12,7,'@orange')+rect(27,8,38,7,3,'@inset')+rect(76,8,23,7,3,'@inset'),t=>pulse(t,.15+i*.17,.25+i*.17,.85,.99))));
   return bounce(group('matrix(1 -.085 0 1 194 43)',table))+
    repeat(3,i=>anim(at(0,0,shadow(0,26,38,9)+slab(-32,-18,64,37,10,'white',4,3)+
     [line('M-16 -7H16V9H-16Z M-15 -6L0 4 15 -6','#ff7300',3),
      path('M-14 -10H14V6H-3L-10 12V6H-14Z','@orange')+repeat(3,j=>dot(-7+j*7,-2,1.9,'white')),
      rect(-13,-10,26,21,4,'@orange')+line('M-7 -4H7M-7 3H3','white',2.5)][i]),t=>tr(124+6*loop(t+i*.2),62+i*53)))+
    repeat(3,i=>anim(dot(0,0,6,'@orange','white'),t=>{const p=rise(t,.01+i*.17,.22+i*.17);return tr(153+p*78,62+i*53+p*(20-i*22))+' scale('+(Math.sin(Math.PI*p)*1.1)+')'}));
 }
 function ai(){
   const spark=(x,y,n,c)=>group(tr(x,y)+' scale('+n+')',path('M0 -31C5 -9 9 -5 31 0C9 5 5 9 0 31C-5 9 -9 5 -31 0C-9 -5 -5 -9 0 -31Z',c,c,2));
   const book=slab(18,-5,131,152,16,'glass')+slab(0,0,131,151,16,'white')+
    rect(17,19,48,10,5,'@orange')+repeat(6,i=>rect(17,42+i*16,i%3===2?60:95,6,3,'@inset'))+
    anim(rect(12,66,106,21,5,'@orange','none',1,.42),t=>tr(0,32*loop(t-.25)));
   const answer=shadow(4,51,74,14)+slab(-60,-46,117,91,24,'orange')+
    path('M-42 41 L-42 64 Q-42 67 -37 64 L-8 41Z','#f76800')+
    anim(spark(-5,1,1,'#fff')+spark(23,-22,.32,'#fff')+spark(25,18,.21,'#fff'),t=>'rotate('+(90*rise(t,.08,.52))+') scale('+(1+.14*loop(t-.21))+')');
   return bounce(group('matrix(1 -.1 0 1 124 44)',book))+
     bounce(group('matrix(1 .09 0 1 278 125)',answer),.54,8);
 }
 function analytics(){
   const bars=repeat(4,i=>{
     const h=[51,82,67,119][i],x=139+47*i;
     const bar=slab(-17,-h,34,h,7,i===3?'orange':i===1?'glass':'white',7,-4);
     return anim(at(x,178,bar),t=>zoom(x,178,1,.41+.59*pulse(t,.01+i*.075,.3+i*.075,.8,1)));
   });
   const d='M121 113L183 68 225 83 293 24';
   return shadow(225,181,137,19)+bars+
    line(d,'#fdb872',2,.52)+draw(d,'#fe7300',5,t=>235*(1-pulse(t,.04,.48,.8,1)),'stroke-dasharray="235 235"')+
    alpha(line('M270 25L294 23 291 46','#fc7400',5),t=>pulse(t,.41,.5,.79,.9))+
    repeat(3,i=>dot([121,183,225][i],[113,68,83][i],5,'white','#fc7500',3));
 }
 function support(){
   const d='M0 -84 Q37 -61 82 -59 Q86 42 0 84 Q-86 42 -82 -59 Q-37 -61 0 -84Z';
   const shield=at(8,4,path(d,'@edge','@rim',4))+at(4,2,path(d,'@glass','#fff',3))+
    path(d,'@glass','@rim',4)+path(d,'none','#fff',1.8)+group('scale(.91)',path(d,'@white','@rim',2))+
    group('scale(.86)',path(d,'@glass','#fff',2))+group('scale(.78)',path(d,'@white','#fff',2));
   const wave='M-81 1H-42L-31 -14 -16 18 2 -35 19 29 32 1H80';
   return bounce(group('matrix(1 -.06 0 1 215 107)',shield+line(wave,'#fff',10)+line(wave,'#f97600',6)+
      draw(wave,'#ffec98',4,t=>45-360*t,'stroke-dasharray="29 331"')))+checkSeal(285,147,29,.35);
 }
 function turnkey(){
  const level=(i,content)=>anim(group('matrix(.876 .386 -.876 .386 218 '+(147-i*38)+')',slab(-72,-72,144,144,23,['glass','orange','white'][i],14,14)+content),t=>tr(0,(i-1)*(16*pulse(t,0,.35,.64,1)-6)+3*loop(t)));
  const top=repeat(4,i=>group('rotate('+(i*90)+')',line('M0 0H44','#b2b9c0',4)+dot(44,0,11,'@edge')+dot(43,-2,9,'@orange')))+
   slab(-20,-20,40,40,7,'orange',5,5)+group('matrix(.7 -.7 1.2 1.2 0 0)',tick(0,0,.83));
  return level(0,'')+level(1,'')+level(2,top);
 }
 const objects=[audit,interfaces,crm,automation,ai,analytics,support,turnkey];
 const scene=objects[index]();
 const base=glow(288,198,128,20,.32)+shadow(221,201,161,22,.84)+shadow(215,200,94,10,.63)+glow(246,207,69,12,.23);
 const body=base+wire(cableShapes[index])+scene;
 const svg=('<svg xmlns="http://www.w3.org/2000/svg" class="dm-picture" aria-hidden="true" focusable="false" viewBox="0 0 440 238" fill="none" stroke-linecap="round" stroke-linejoin="round">'+studio()+body+'</svg>').replace(/PREFIX/g,prefix);
 return {svg,moves};
}
if(typeof document==='undefined'&&typeof module!=='undefined'&&module.exports){module.exports={keys,design};return;}
let serial=0;
const reduce=window.matchMedia('(prefers-reduced-motion: reduce)');
function attach(track){
 if(track.hasAttribute('data-dm-ready'))return;
 const scenes=[];
 track.querySelectorAll('.sv-card').forEach(card=>{
   const original=card.querySelector('.sv-art'),slide=card.closest('.fin-slide');
   if(!original||!slide)return;
   const file=(original.getAttribute('src')||original.dataset.src||original.dataset.file||'').split(/[?#]/)[0];
   const n=keys.findIndex(k=>file.endsWith('-'+k+'.svg'));
   if(n<0)return;
   const {svg,moves}=design(n,'dm'+(++serial));
   const template=document.createElement('template');
   template.innerHTML=svg;
   const art=template.content.firstElementChild;
   const bindings=Array.from(art.querySelectorAll('[data-motion]'),el=>({el,...moves[+el.getAttribute('data-motion')]}));
   original.after(art);card.classList.add('dm-card');
   scenes.push({slide,paint(t){bindings.forEach(({el,fn,attr})=>{
      const value=String(fn(t)); if(el.getAttribute(attr)!==value)el.setAttribute(attr,value);
   })}});
 });
 if(!scenes.length)return;
 track.setAttribute('data-dm-ready','');
 let current=null,visible=false,raf=0,elapsed=0,last=null;
 function frame(now){
   if(last===null)last=now;
   const dt=now-last;
   if(dt>=1000/30-1){
     elapsed+=Math.min(dt,100);last=now;
     current.paint((elapsed%4100)/4100);
   }
   raf=requestAnimationFrame(frame);
 }
 function sync(){
   const next=scenes.find(s=>s.slide.classList.contains('is-active'));
   if(current!==next){
     current?.paint(.64);current=next;elapsed=0;
     if(current)current.paint(reduce.matches ? .64 : 0);
   }
   const play=!track.hasAttribute('data-crystal')&&current&&visible&&!reduce.matches&&!document.hidden&&!track.hasAttribute('data-motion-paused');
   if(reduce.matches)current?.paint(.64);
   if(play&&!raf){last=null;raf=requestAnimationFrame(frame)}
   if(!play&&raf){cancelAnimationFrame(raf);raf=0;last=null}
 }
 const observer=new MutationObserver(sync);
 scenes.forEach(s=>observer.observe(s.slide,{attributes:true,attributeFilter:['class']}));
 observer.observe(track,{attributes:true,attributeFilter:['data-motion-paused','data-crystal']});
 if('IntersectionObserver' in window){
   new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(track);
 }else visible=true;
 document.addEventListener('visibilitychange',sync);
 reduce.addEventListener('change',sync);sync();
}
function mount(){document.querySelectorAll('.fin-track').forEach(attach)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();

(()=>{
'use strict';
const VERTEX=`#version 300 es
void main(){
 vec2 uv=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);
 gl_Position=vec4(uv*2.-1.,0.,1.);
}
`;
const GLASS=`#version 300 es
precision highp float;
precision highp int;
uniform vec2 sizePx;
uniform vec4 objects[60],info,cable;
out vec4 fragColor;
const float TAU=6.28318530718;
const float EPS=.00042;
const vec3 porcelain=vec3(.914,.893,.878);
const vec3 amber=vec3(1.,.172,.003);
const vec3 ink=vec3(.10,.125,.16);
const vec3 paper=vec3(.99,.994,1.);
float sq(float a){return a*a;}
float sat(float v){return clamp(v,0.,1.);}
float band(float x,float c,float w,float k){return 1.-smoothstep(w,w+k,abs(x-c));}
float box(vec2 p,vec2 h,float r){
 vec2 a=abs(p)-h+r;
 return length(max(a,0.))+min(max(a.x,a.y),0.)-r;
}
float segment(vec2 p,vec2 a,vec2 b){
 vec2 ab=b-a;
 return length(p-a-ab*sat(dot(p-a,ab)/dot(ab,ab)));
}
float tick(vec2 p){
 return min(segment(p,vec2(-.155,.0),vec2(-.046,-.108)),segment(p,vec2(-.046,-.108),vec2(.165,.126)));
}
vec3 sky(vec3 d,vec3 p){
 // Softboxes, windows, black flags, a warm bounce on the right.
 d=normalize(d+.19*p);
 float x=atan(d.x,d.z),y=d.y;
 vec3 c=mix(vec3(.085,.10,.118),vec3(.42,.49,.56),smoothstep(-.5,.9,y));
 c=mix(c,vec3(.044,.053,.065),band(y,-.03,.095,.07)*.96);
 c+=vec3(1.,.98,.96)*(2.5*band(x,-1.29,.155,.018)*band(y,.41,.42,.045)
 +4.6*band(x,.95,.10,.018)*band(y,.28,.59,.034)
 +5.5*band(y,.855,.075,.016)*band(x,-.3,1.43,.04)
 +2.6*band(x,2.4,.46,.014)*band(y,.41,.29,.03));
 c+=vec3(1.,.88,.75)*3.2*band(x,1.65,.105,.025)*band(y,.15,.65,.025);
 c*=1.-.94*band(x,-.52,.052,.025);
 c*=1.-.92*band(y,.55,.054,.03)*band(x,-.25,1.9,.15);
 c=mix(c,vec3(.64,.69,.74),smoothstep(.08,.58,-y));
 c+=vec3(3.2,3.3,3.4)*band(x+y*.50,-.805,.055,.025)*band(y,.52,.45,.04);
 c*=1.-.91*band(x-y*.07,1.30,.158,.036);
 c+=vec3(1.,.98,.96)*3.9*band(x-y*.4,.195,.055,.02)*band(y,.43,.32,.045);
 c*=1.-.82*band(x+y*.46,-.59,.074,.04);
 return c;
}
// Soft proximity shadows on the face of the glass.
float contact(vec3 p,int id){
 float k=0.;
 for(int j=0;j<12;j++){
   if(j>=int(info.x))break;
   int i=j*5;
   if(i==id||objects[i+4].w>.38)continue;
   vec3 q=p-objects[i].xyz;
   vec3 d=abs(vec3(dot(q,objects[i+2].xyz),dot(q,objects[i+3].xyz),dot(q,objects[i+4].xyz)))-objects[i+1].xyz;
   float gap=length(max(d,0.));
   k+=.36*exp(-gap*8.);
 }
 return min(k,.58);
}
float wireY(float x){return cable.x+cable.y*cos(cable.z*x-(info.z==6.?2.96:info.z==3.?-1.:.8)+.34*sin(TAU*info.y));}
float wireSlope(float x){return -cable.y*cable.z*sin(cable.z*x-(info.z==6.?2.96:info.z==3.?-1.:.8)+.34*sin(TAU*info.y));}
// Swept rounded rectangle, optionally with a circular bore.
float sdf(vec3 p,vec3 h,float r,float b,float hole){
 float q=box(p.xy,h.xy,r);
 if(hole>0.)q=max(q,hole-length(p.xy));
 vec2 a=vec2(q,abs(p.z)-h.z)+b;
 return min(max(a.x,a.y),0.)+length(max(a,0.))-b;
}
struct Hit{float t;vec3 n;int id;vec3 uv;};
Hit trace(vec3 ro,vec3 rd,int inside){
 Hit hit=Hit(80.,vec3(0,1,0),-1,vec3(0.));
 if(rd.y<-.00001&&ro.y>0.){hit.t=-ro.y/rd.y;hit.id=-2;}
 if(abs(rd.z)>.02){
   float t=(cable.w-ro.z)/rd.z;
   vec3 mid=ro+t*rd;
   float slope=wireSlope(mid.x);
   vec3 axis=normalize(vec3(1.,slope,0.));
   vec3 v=rd-axis*dot(rd,axis),w=vec3(0.,mid.y-wireY(mid.x),0.);
   w-=axis*dot(axis,w);
   float b=dot(v,w),a=dot(v,v),disc=b*b-a*(dot(w,w)-.00182);
   if(disc>0.){
     float dt=(-b-sqrt(disc))/a;
     if(t+dt>EPS&&t+dt<hit.t)hit=Hit(t+dt,normalize(w+v*dt),-3,mid);
   }
 }
 for(int j=0;j<12;j++){
   if(j>=int(info.x))break;
   int i=j*5;
   if(inside>=0&&inside!=i)continue;
   vec4 center=objects[i],dim=objects[i+1];
   mat3 m=mat3(objects[i+2].xyz,objects[i+3].xyz,objects[i+4].xyz);
   vec3 o=(ro-center.xyz)*m,d=rd*m;
   vec3 inv=1./(d+vec3(1.e-8)),v=-o*inv,k=abs(inv)*dim.xyz;
   vec3 lo=v-k,hi=v+k;
   float nearT=max(max(lo.x,lo.y),lo.z),farT=min(min(hi.x,hi.y),hi.z);
   if(farT<EPS||nearT>hit.t||nearT>farT)continue;
   bool inner=inside==i;
   float t=inner?farT:max(nearT,EPS);
   float hole=objects[i+3].w==0.?objects[i+4].w:0.;
   vec3 q;
   float sd=0.;
   for(int a=0;a<15;a++){
     q=o+d*t;
     sd=sdf(q,dim.xyz,center.w,dim.w,hole);
     if(sd<.00014)break;
     t+=inner?-sd:sd;
     if(t>farT||t<nearT||t>hit.t||t<EPS)break;
   }
   if(sd>.0008||t>=hit.t||t<EPS)continue;
   vec2 xy=abs(q.xy)-dim.xy+center.w;
   vec2 g=sign(q.xy)*(max(xy.x,xy.y)>0.?normalize(max(xy,0.)):xy.x>xy.y?vec2(1,0):vec2(0,1));
   float dist=box(q.xy,dim.xy,center.w);
   if(hole>0.&&hole-length(q.xy)>dist){g=-normalize(q.xy);dist=hole-length(q.xy);}
   vec2 z=normalize(max(vec2(dist,abs(q.z)-dim.z)+dim.w,0.));
   hit=Hit(t,m*vec3(g*z.x,sign(q.z)*z.y),i,q);
 }
 return hit;
}
vec3 floorColor(vec3 p){
 float occ=0.,hot=0.;
 for(int j=0;j<12;j++){
   if(j>=int(info.x))break;
   int i=j*5;
   vec4 ce=objects[i],h=objects[i+1];
   float alt=max(.0,ce.y-dot(vec3(abs(objects[i+2].y),abs(objects[i+3].y),abs(objects[i+4].y)),h.xyz));
   vec2 d=p.xz-ce.xz;
   vec2 local=vec2(dot(d,objects[i+2].xz),dot(d,objects[i+4].xz));
   if(abs(objects[i+3].y)<.7)local=vec2(d.x,d.y*.5);
   float edge=box(local,vec2(h.x*.86,h.z*.82),min(h.z*.76,ce.w));
   float s=exp(-max(edge,0.)/(.07+.45*alt)-alt*3.1);
   occ+=s*.81+exp(-dot(d,d)*1.6-ce.y*1.35)*.24;
   if(objects[i+2].w==1.)hot+=.37*exp(-abs(edge-.175)*17.-alt*3.);
 }
 float wy=wireY(p.x);
 float glow=exp(-abs(p.z-cable.w)*4.-4.*wy);
 occ+=glow*.53;
 hot+=.42*exp(-abs(p.z+.51+.09*sin(p.x*4.7))*19.-abs(p.x+.67)*1.78)*(.63+.3*cos(p.x*15.+info.y*TAU));
 float y=smoothstep(-2.2,1.1,p.z);
 vec3 c=mix(vec3(.982,.980,.984),vec3(.809,.807,.816),y);
 return c*exp(-min(occ*1.24,1.56))+vec3(1.,.41,.054)*(glow*1.16+hot*.61)+vec3(hot*.246);
}
// Artwork is evaluated at the ray hit, in each object's local coordinates.
int printLayer(int id,vec3 pt,out vec3 albedo){
 vec2 p=pt.xy;
 albedo=vec3(.82,.85,.89);
 if(id==1){
   if(abs(p.y-.487)<.009&&abs(p.x)<.99)return 2;
   if(abs(p.y-.619)<.048&&abs(p.x+.737)<.22){
     if(length(vec2(mod(p.x+.807,.142)-.071,p.y-.619))<.043)return p.x<-.8?3:5;
   }
   if(box(p-vec2(-.654,.045),vec2(.274,.256),.059)<0.){
     albedo=vec3(.36,.43,.50);
     if(length(p-vec2(-.76,.127))<.047||p.y<.03-abs(p.x+.75)*.83||p.y<.092-abs(p.x+.53)*1.28)albedo=paper;
     return 2;
   }
   if(box(p-vec2(-.567,-.427),vec2(.355,.075),.074)<0.)return 3;
   for(int j=0;j<3;j++){
     float x=float(j);
     if(box(p-vec2(.329-.085*x,.206-.171*x),vec2(.57-.085*x,.043),.042)<0.){
       albedo=mix(vec3(.175,.211,.254),vec3(.57,.61,.65),x*.4);return 2;
     }
   }
 }
 if(id==2){
   if(info.w>.03&&tick(mat2(.744,.668,-.668,.744)*p/info.w)<.042)return 3;
 }
 if(id==3){
   if(p.y>.413&&box(p,vec2(.913,.743),.136)<0.)return 3;
   vec2 grid=vec2(.326,.314);
   vec2 cell=round((p+vec2(0.,.147))/grid);
   vec2 q=p+vec2(0.,.147)-cell*grid;
   if(abs(cell.x)<2.1&&abs(cell.y)<1.1&&box(q,vec2(.106,.092),.03)<0.){
     if(cell==vec2(1.,1.)&&info.y>.17&&info.y<.92){
       if(tick(q*2.07)<.041){albedo=paper;return 2;}return 3;
     }
     albedo=vec3(.364,.419,.483);return 2;
   }
 }
 if(id==4){
   float radius=length(p);
   float hand=smoothstep(.01,.38,info.y);
   float a=TAU*hand,b=TAU*(.1667+.08333*(hand-smoothstep(.82,1.,info.y)));
   if(radius<.045||segment(p,vec2(0.),vec2(sin(a),cos(a))*.286)<.019)return 3;
   if((radius>.308&&radius<.366&&abs(sin(6.*atan(p.y,p.x)))<.163)||segment(p,vec2(0.),vec2(sin(b),cos(b))*.193)<.024)return 5;
 }
 if(id==5){
   if(abs(p.y-.611)<.033&&abs(p.x)<1.064&&abs(mod(p.x+.378,.756)-.378)<.251)return p.x>.374?3:5;
   if(abs(abs(p.x)-.378)<.008&&abs(p.y)<.56)return 5;
 }
 if(id==6){
   if(box(p-vec2(-.013,.051),vec2(.212,.029),.025)<0.||box(p-vec2(-.071,-.059),vec2(.15,.021),.02)<0.){
      albedo=vec3(.26,.296,.351);return 2;
   }
 }
 if(id==7){
   albedo=paper;
   if(length(p-vec2(-.136,.045))<.055||box(p-vec2(-.136,-.064),vec2(.106,.044),.037)<0.)return 2;
   if(abs(p.y)<.083&&abs(abs(p.y)-.049)<.016&&abs(p.x-.114)<.104)return 2;
 }
 if(id==8){
   if(box(p-vec2(0.,.55),vec2(.574,.11),.045)<0.)return 3;
   for(int k=0;k<3;k++){
      float i=float(k);
      vec2 q=p-vec2(0.,.206-.346*i);
      if(abs(q.x)<.585&&abs(q.y+.172)<.006)return 5;
      if(info.y>.166+i*.175&&info.y<.941){
        if(length(q-vec2(-.474,0))<.057)return 3;
        if(box(q-vec2(.002,0),vec2(.283,.038),.029)<0.||box(q-vec2(.5,0),vec2(.064,.037),.031)<0.)return 5;
      }
   }
 }
 if(id==9){
   if(abs(box(p,vec2(.131,.087),.018))<.015||abs(abs(p.x)*.71-p.y-.014)<.015&&abs(p.x)<.12)return 3;
 }
 if(id==10){
   if(box(p-vec2(0,.01),vec2(.14,.09),.031)<0.||(p.y<-.067&&p.y>-.136&&p.x>-.084&&p.x<p.y+.078)){
      if(length(vec2(mod(p.x+.04,.08)-.04,p.y-.01))<.017&&abs(p.x)<.104){albedo=paper;return 2;}
      return 3;
   }
 }
 if(id==11){
   if(box(p,vec2(.104,.123),.021)<0.){
     if(abs(p.x)<.063&&abs(p.y)<.08&&abs(mod(p.y+.029,.058)-.029)<.012){albedo=paper;return 2;}
     return 3;
   }
 }
 if(id==12){
   if(box(p-vec2(-.267,.571),vec2(.279,.044),.033)<0.)return 3;
   for(int k=0;k<6;k++){
     vec2 q=p-vec2(0.,.322-.173*float(k));
     if(abs(q.y)<.029&&p.x>-.545&&p.x<(k%3==2?.09:.546)){
       if(k==int(5.95*(.5-.5*cos(info.y*TAU))))return 3;
       albedo=vec3(.18,.212,.274);return 2;
     }
   }
 }
 if(id==13){
   float a=1.5707963*smoothstep(.06,.594,info.y);
   vec2 q=mat2(cos(a),-sin(a),sin(a),cos(a))*(p+vec2(.034,.012));
   vec2 v=sqrt(abs(q)/.294);
   albedo=paper;
   if(v.x+v.y<1.064)return 2;
   v=sqrt(abs(p-vec2(.199,.209))/.094);
   if(v.x+v.y<1.04)return 2;
 }
 if(id==14){
   float d=segment(p,vec2(-.69,.0),vec2(-.36,0.));
   d=min(d,segment(p,vec2(-.36,0.),vec2(-.256,.19)));
   d=min(d,segment(p,vec2(-.256,.19),vec2(-.136,-.155)));
   d=min(d,segment(p,vec2(-.136,-.155),vec2(.008,.404)));
   d=min(d,segment(p,vec2(.008,.404),vec2(.175,-.277)));
   d=min(d,segment(p,vec2(.175,-.277),vec2(.277,0.)));
   d=min(d,segment(p,vec2(.277,0.),vec2(.69,0.)));
   if(d<.047){
     if(abs(p.x+1.-info.y*2.)<.083){albedo=vec3(1.,.52,.02);return 2;}
     return 3;
   }
   float b=abs(box(p,vec2(.747,.685),.328));
   if(b<.015){albedo=paper;return 2;}
 }
 if(id==15&&tick(p*1.03)<.039){albedo=paper;return 2;}
 if(id==16){
    if(length(p)<.248){if(tick(mat2(.75,.66,-.66,.75)*p*1.35)<.055){albedo=paper;return 2;}return 3;}
    if(length(vec2(min(abs(p.x),abs(p.y)),max(abs(p.x),abs(p.y))-.56))<.088)return 3;
    if(min(abs(p.x),abs(p.y))<.017&&max(abs(p.x),abs(p.y))<.536)return 5;
 }
 return 0;
}
float roughFloor=0.;
vec3 render(vec3 ro,vec3 rd){
 vec3 color=vec3(0),weight=vec3(1.);
 int inside=-1;
 bool mirror=false;
 for(int bounce=0;bounce<8;bounce++){
   Hit h=trace(ro,rd,inside);
   vec3 p=ro+h.t*rd;
   if(h.id==-1||h.t>65.){color+=weight*paper;break;}
   vec3 n=h.n;
   bool exitG=inside==h.id;
   if(exitG)n=-n;
   float rim=0.;
   if(h.id>=0&&objects[h.id+2].w==1.){
     int k=h.id;
     vec4 dims=objects[k+1];
     vec3 q=h.uv;
     // Polished shoulder between the central face and the outer radius.
     float u=-box(q.xy,dims.xy,objects[k].w);
     vec2 a=abs(q.xy)-dims.xy+objects[k].w;
     vec2 g=sign(q.xy)*(max(a.x,a.y)>0.?normalize(max(a,0.)):a.x>a.y?vec2(1,0):vec2(0,1));
     vec3 dir=objects[k+2].xyz*g.x+objects[k+3].xyz*g.y;
     float f=exp(-sq((u-dims.w-.006)/.028));
     rim=exp(-sq((u-dims.w*.60)/.036));
     n=normalize(n-(exitG?-1.:1.)*dir*f*.132);
   }
   float nv=sat(dot(-rd,n));
   vec3 refl=reflect(rd,n);
   vec3 env=sky(refl,p);
   if(mirror)env=min(env,vec3(1.25));
   float edge=pow(1.-nv,5.);
   if(h.id==-2){
      if(bounce==0)roughFloor=.4+.58*smoothstep(-.86,1.9,p.z);
      vec3 floorC=floorColor(p);
      float f=mirror?0.:.378*exp(-.47*abs(p.z-.12));
      color+=weight*floorC*(1.-f);
      if(f<.012)break;
      weight*=f;ro=p+vec3(0,.001,0);rd=refl;mirror=true;continue;
   }
   if(h.id==-3){
      float g=exp(-sq((p.x+3.1-6.2*info.y)*4.7));
      vec3 body=mix(vec3(1.,.245,.001),vec3(.31,.018,.0002),1.-nv);
      vec3 lit=body*(.78+.52*env.r)+env*(.015+.29*edge)+vec3(1.,.77,.25)*g;
      lit+=vec3(1.,.5,.1)*(edge*.44+.06);
      lit+=vec3(.94,.52,.139)*band(n.y,-.615,.095,.113);
      lit+=vec3(1.,.90,.69)*band(dot(n,normalize(vec3(-.43,.8,.42))),.90,.018,.036);
      color+=weight*lit;break;
   }
   int i=h.id;
   int mat=int(objects[i+2].w);
   vec3 pigment=porcelain;
   int layer=0;
   if(h.uv.z>objects[i+1].z-.0006){
     layer=printLayer(int(objects[i+3].w),h.uv,pigment);
     if(layer!=0)mat=layer;
   }
   if(mat==1){
     if(exitG)weight*=exp(-vec3(.34,.243,.185)*h.t);
     else if(bounce==0)weight*=1.-contact(p,i);
     if(rim>.0){
       weight*=1.-vec3(.41,.354,.31)*rim;
       color+=weight*rim*.092*env;
     }
     float eta=exitG?1.505:1./1.505;
     vec3 next=refract(rd,n,eta);
     if(dot(next,next)<.1){
       color+=weight*.056*env;
       rd=refl;weight*=vec3(.83,.854,.885);
     }else{
       float f=.065+.935*pow(1.-(exitG?abs(dot(n,next)):nv),5.);
       color+=weight*f*mix(env,min(env,vec3(.93)),exitG?.76:.33);
       color+=weight*vec3(1.,.5,.14)*.05*f*env.r;
       if(bounce==0)color+=weight*vec3(1.,.52,.16)*.028*pow(nv,3.);
       weight*=1.-f;
       rd=next;inside=exitG?-1:i;
     }
     ro=p+rd*.00062;continue;
   }
   float diff=.61+.415*n.y-.237*n.x+.122*n.z;
   diff+=.12*smoothstep(-.8,1.,p.y*.8-p.x*.32);
   if(mat==2&&layer==0)diff+=.08*band(n.x,-.4,.34,.19);
   float ao=1.-.36*exp(-max(0.,p.y)*8.);
   if(bounce==0&&layer==0)ao*=1.-contact(p,i)*.6;
   vec3 base=layer!=0?pigment:porcelain;
   if(mat==3)base=amber;
   if(mat==5)base=ink;
   diff*=1.-.145*sat(-n.y*.88+n.x*.43-.15);
   vec3 surface=diff*ao*base;
   if(mat==4)surface=env*.89;
   else if(mat==3)surface=base*(diff+.06+.1*env.x)*ao+(.03+.34*edge)*env+vec3(.14,.05,.008)*(1.-nv)+vec3(1.,.72,.22)*pow(edge,1.6)*.2;
   else surface+=env*(.027+.135*edge)+vec3(1.,.56,.18)*.036*env.r*max(0.,.45+.55*n.x);
   color+=weight*surface;break;
 }
 return color;
}
void main(){
 vec2 uv=gl_FragCoord.xy/sizePx;
 vec2 v=(uv-.5)*vec2(4.88,2.64);
 vec3 ro=vec3(0.,2.46,8.6),f=normalize(vec3(0.,.858,0.)-ro);
 vec3 rd=normalize(f*8.75+vec3(v.x,0,0)+cross(vec3(1,0,0),f)*v.y);
 vec3 c=render(ro,rd);
 c=clamp((c-.49)*1.068+.476,0.,1.);
 c=mix(vec3(.987,.99,.995),c,smoothstep(.0,.085,uv.y)*smoothstep(0.,.055,1.-uv.y));
 fragColor=vec4(pow(clamp(c,0.,1.),vec3(.454545)),roughFloor);
}
`;
const POLISH=`#version 300 es
precision highp float;
uniform sampler2D frame;
out vec4 fragColor;
void main(){
 vec2 delta=1./vec2(textureSize(frame,0));
 vec2 uv=gl_FragCoord.xy*delta;
 vec4 c=texture(frame,uv);
 vec3 rgb=c.rgb;
 // Floor-only diffusion. Keep glass edges and orange filaments in focus.
 if(c.a>.04){
   vec3 acc=c.rgb;
   float mass=1.;
   vec2 blur=c.a*vec2(.0023,.009);
   for(int i=0;i<12;i++){
     float f=float(i);
     vec2 offset=vec2(cos(2.4*f),sin(2.4*f))*sqrt((f+.5)*.08333);
     vec4 sampleColor=texture(frame,uv+offset*blur);
     float w=(1.-f*.062)*smoothstep(.03,.34,sampleColor.a);
     acc+=sampleColor.rgb*w; mass+=w;
   }
   rgb=acc/mass;
 }
 // Тёплый bloom оранжевой дуги и неона: только яркие оранжевые пиксели.
 vec3 bloom=vec3(0.);
 vec2 bdelta=delta*vec2(5.,9.);
 for(int i=0;i<8;i++){
   float f=float(i);
   vec2 offset=vec2(cos(2.4*f),sin(2.4*f))*sqrt((f+.5)*.125);
   vec3 s=texture(frame,uv+offset*bdelta).rgb;
   float warm=smoothstep(.58,.9,s.r)*smoothstep(.28,.55,s.g)*(1.-smoothstep(.22,.46,s.b));
   bloom+=s*warm;
 }
 rgb+=bloom*vec3(1.,.52,.18)*.021;
 fragColor=vec4(rgb,1.);
}
`;
// Distances are in studio units. Column-major transforms, Y points up.
function studio(index,phase,pointer=0){
 const PI=Math.PI,{sin,cos,min,max}=Math,t=phase*2*PI;
 const pulse=(k,a,b)=>{let x=min(1,max(0,(k-a)/(b-a)));return x*x*(3-2*x)};
 const action=(a,b,c=.82,d=1)=>pulse(phase,a,b)-pulse(phase,c,d);
 const rot=(x,y,z)=>{
  const a=cos(x),b=sin(x),c=cos(y),d=sin(y),e=cos(z),f=sin(z);
  return [[c*e,b*d*e+a*f,-a*d*e+b*f],[-c*f,-b*d*f+a*e,a*d*f+b*e],[d,-b*c,a*c]];
 };
 const turn=(m,v)=>v.map((_,i)=>m[0][i]*v[0]+m[1][i]*v[1]+m[2][i]*v[2]);
 const sum=(u,v)=>u.map((x,i)=>x+v[i]);
 const objects=[];
 // 5 vectors per solid: centre, half extents, orientation with bevel, finish and artwork.
 function group(pos,angles){
   const M=rot(...angles);
   return (p,dim,radius,bevel,finish,ink=0,angles=[0,0,0],param=0)=>{
     const [a,b,c]=rot(...angles).map(v=>turn(M,v));
     objects.push(...sum(pos,turn(M,p)),radius,...dim,bevel,...a,finish,...b,ink,...c,param);
   };
 }
 const fixed=group([0,0,0],[0,0,0]);
 const swing=.103*sin(t)+pointer*.15, bob=.043*sin(t-.7);
 const pane=group([-.24,.964+bob,0],[-.07,-.44+swing,.025]);
 let cable=[.545,.486,2.10,-.79];
 const G=1,W=2,O=3,C=4,B=5;
 if(index===0){
   pane([0,0,0],[1.11,.817,.137],.208,.082,G,1);
   const p=action(.07,.38,.76,1);
   const m=group([.02+.44*p,1.16+.1*cos(t),.745],[.065,.20+swing,.75+.09*cos(t)]);
   m([0,0,0],[.485,.485,.083],.485,.034,O,0,[0,0,0],.392);
   m([0,0,0],[.391,.391,.052],.391,.03,G,2,[0,0,0],action(.34,.44,.77,.94)*.35);
   m([0,-.52,0],[.073,.112,.073],.04,.037,C);
   m([0,-.766,0],[.115,.247,.115],.07,.055,W);
 }
 if(index===1){
   const cal=group([-.16,.941+bob,0],[-.068,-.434+swing,.01]);
   cal([0,0,0],[.985,.80,.172],.185,.071,G,3);
   for(const x of [-.57,.57])cal([x,.748,.17],[.067,.157,.058],.065,.047,C);
   const dial=group([.652,.718-.04*sin(t),.877],[-.106,.215+swing,-.063]);
   dial([0,0,0],[.446,.446,.113],.446,.07,W,4);
   dial([0,0,.086],[.459,.459,.049],.459,.024,O,0,[0,0,0],.415);
   cable=[.658,.561,1.8,-.81];
 }
 if(index===2){
   const board=group([-.035,.94+bob,0],[-.095,-.46+swing,.01]);
   board([0,0,0],[1.257,.804,.144],.191,.062,G,5);
   for(let j=0;j<3;j++){
     board([-.756+.756*j,.23,.236],[.321,.205,.068],.063,.026,W,6);
   }
   board([-.756,-.26,.236],[.321,.205,.068],.063,.026,W,6);
   const f=action(.07,.53,.76,1);
   board([.756*f,-.26+.034*sin(t),.245+.18*sin(PI*f)],[.32,.204,.081],.065,.031,O,7,[0,.1*sin(t),.048*sin(t)]);
   cable=[.62,.50,2.4,-.79];
 }
 if(index===3){
   const book=group([.49,.95+bob,0],[-.06,-.447+swing,0]);
   book([0,0,0],[.751,.842,.17],.17,.071,G,8);
   for(let j=0;j<3;j++){
     const y=1.485-.533*j;
     const tile=group([-.99,y+.04*sin(t+j),.27],[.018,.33+swing,-.065+.06*sin(t+j)]);
     tile([0,0,0],[.299,.204,.148],.089,.066,W,9+j);
     const f=pulse(phase,.03+.173*j,.255+.173*j);
     if(f>.001&&f<.999){
       const r=.055*sin(PI*f);
       fixed([-.67+f*.79, y-(.34-.18*j)*f,.274+.18*f],[r,r,r],r,r*.86,O);
     }
   }
   cable=[.677,.534,2.06,-.98];
 }
 if(index===4){
   const pages=group([-.35,.97+bob,0],[-.12,-.42+swing,.03]);
   pages([.13,.047,-.166],[.739,.81,.068],.139,.034,W,0,[0,0,-.077]);
   pages([0,0,0],[.739,.816,.091],.143,.044,G,12);
   const chip=group([.626,.833-.05*sin(t),.713],[-.127,.37+swing,-.05]);
   chip([0,0,0],[.495,.497,.235],.164,.129,O,13);
   cable=[.69,.559,1.96,-.925];
 }
 if(index===5){
   const bars=group([-.035,.096,0],[0,-.415+swing,0]);
   for(let j=0;j<4;j++){
     let h=[.62,1.19,.913,1.69][j]*(.36+.64*action(.015+j*.074,.295+j*.07,.76,1));
     bars([-.902+.602*j,h*.5,0],[.234,h*.5,.249],.069,.058,[G,W,G,O][j]);
   }
   cable=[.73,.63,1.62,-.994];
 }
 if(index===6){
   const base=group([-.05,1.012+bob,0],[-.089,-.489+swing,-.04]);
   base([0,0,0],[.91,.854,.164],.472,.075,G,14);
   const ok=group([.69,.67-.057*sin(t),.65],[-.08,.32+swing,.08]);
   ok([0,0,0],[.318,.318,.138],.318,.074,O,15);
   cable=[.575,.487,2.14,-.91];
 }
 if(index===7){
   const kit=group([0,.937+.026*cos(t),0],[.142,.04,0]);
   const open=action(0,.37,.655,1);
   for(let j=0;j<3;j++){
     kit([0,(j-1)*(.303+.176*open),0],[.94,.917,.112],.155,.054,[G,O,G][j],j===2?16:0,[-PI*.5,0,.67+.107*sin(t)+pointer*.12+j*.027]);
   }
   cable=[.652,.54,1.87,-1.47];
 }
 return {objects,info:[objects.length/20,phase,index,action(.34,.44,.77,.94)],cable};
}
/* Single GPU surface per carousel. Each static thumbnail is rendered once. */
function crystal(track){
 const names=['audit','interfaces','crm','automation','ai','analytics','support','turnkey'];
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const slides=Array.from(track.querySelectorAll('.dm-card')).map(card=>{
   const fallback=card.querySelector('svg.dm-picture');
   const original=card.querySelector('.sv-art');
   const src=(original?.getAttribute('src')||original?.dataset.src||original?.dataset.file||'').split(/[?#]/)[0];
   const index=names.findIndex(key=>src.endsWith('-'+key+'.svg'));
   return {card,index,fallback,slide:card.closest('.fin-slide')};
 }).filter(s=>s.index>=0&&s.fallback&&s.slide);
 if(!slides.length||track.hasAttribute('data-crystal-mounted'))return;
 track.setAttribute('data-crystal-mounted','');
 const canvas=document.createElement('canvas');
 canvas.setAttribute('aria-hidden','true');
 canvas.className='crystal-live';
 let gpu=null,program=null,polish=null,uniforms,buffer,target;
 let scheduling=0,previous=null,elapsed=0,active,visible=false,ready=false,started=false,failed=false;
 let pointer=0,aim=0,scale=1,delays=0,stable=0,dirty=true;
 const disposables=[];
 const listen=(el,name,fn,opts)=>{el.addEventListener(name,fn,opts);disposables.push(()=>el.removeEventListener(name,fn,opts))};
 const isCurrent=s=>s.slide.classList.contains('is-active');
 function fail(error){
   if(failed)return;
   failed=true;ready=false;
   cancelAnimationFrame(scheduling);canvas.remove();
   for(const s of slides){
     if(!s.panel)continue;
     s.fallback.classList.add('dm-picture');s.panel.replaceWith(s.fallback);
   }
   track.removeAttribute('data-crystal');
   disposables.forEach(f=>f());
   if(error)console.warn('Crystal • включена резервная SVG-графика.',error);
 }
 function shader(type,text){
   const gl=gpu,s=gl.createShader(type);
   gl.shaderSource(s,text);gl.compileShader(s);return s;
 }
 function link(vertex,source){
   const gl=gpu,p=gl.createProgram(),fragment=shader(gl.FRAGMENT_SHADER,source);
   gl.attachShader(p,vertex);gl.attachShader(p,fragment);gl.linkProgram(p);
   gl.deleteShader(fragment);return p;
 }
 function init(){
   started=true;
   const gl=gpu=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:false,powerPreference:'low-power'});
   if(!gl){fail();return}
   listen(canvas,'webglcontextlost',()=>fail());
   const ext=gl.getExtension('KHR_parallel_shader_compile');
   const vs=shader(gl.VERTEX_SHADER,VERTEX);
   program=link(vs,GLASS);polish=link(vs,POLISH);gl.deleteShader(vs);
   function check(){
     if(failed)return;
     try{
       if(ext&&[program,polish].some(p=>!gl.getProgramParameter(p,ext.COMPLETION_STATUS_KHR))){
         requestAnimationFrame(check);return;
       }
       for(const p of [program,polish]){
         if(!gl.getProgramParameter(p,gl.LINK_STATUS)){
           throw Error(gl.getProgramInfoLog(p)+' '+gl.getAttachedShaders(p).map(s=>gl.getShaderInfoLog(s)).join(' '));
         }
       }
       const u=n=>gl.getUniformLocation(program,n);
       uniforms={size:u('sizePx'),objects:u('objects[0]'),info:u('info'),cable:u('cable')};
       buffer=gl.createFramebuffer();target=gl.createTexture();
       gl.bindTexture(gl.TEXTURE_2D,target);
       for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);
       for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
       gl.disable(gl.DITHER);gl.disable(gl.DEPTH_TEST);
       for(const s of slides){
         const panel=s.panel=document.createElement('div');
         panel.className='dm-picture crystal-view';
         panel.setAttribute('aria-hidden','true');
         s.fallback.replaceWith(panel);s.fallback.classList.remove('dm-picture');panel.append(s.fallback);
       }
       ready=true;track.setAttribute('data-crystal','');sync();
     }catch(error){fail(error)}
   }
   check();
 }
 let width=0;
 function render(index,phase,pointer,w){
   const gl=gpu,h=Math.round(w*238/440);
   if(w!==width){
     width=w;
     canvas.width=w;canvas.height=h;
     gl.viewport(0,0,w,h);
     gl.bindTexture(gl.TEXTURE_2D,target);
     gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
     gl.bindFramebuffer(gl.FRAMEBUFFER,buffer);
     gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,target,0);
     if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Framebuffer');
   }
   const state=studio(index,phase,pointer);
   gl.bindTexture(gl.TEXTURE_2D,null);
   gl.bindFramebuffer(gl.FRAMEBUFFER,buffer);gl.useProgram(program);
   gl.uniform2f(uniforms.size,w,h);
   gl.uniform4fv(uniforms.objects,state.objects);
   gl.uniform4fv(uniforms.info,state.info);gl.uniform4fv(uniforms.cable,state.cable);
   gl.drawArrays(gl.TRIANGLES,0,3);
   gl.bindFramebuffer(gl.FRAMEBUFFER,null);
   gl.bindTexture(gl.TEXTURE_2D,target);gl.useProgram(polish);
   gl.drawArrays(gl.TRIANGLES,0,3);
 }
 function poster(s){
   render(s.index,.565,0,660);
   const still=document.createElement('canvas');
   still.className='crystal-still';still.width=canvas.width;still.height=canvas.height;
   still.getContext('2d',{alpha:false}).drawImage(canvas,0,0);
   s.panel.append(still);s.poster=still;
   track.dispatchEvent(new CustomEvent('crystalposter',{detail:{index:s.index,still}}));
 }
 function run(now){
   scheduling=0;
   if(!ready||document.hidden||!visible||!active||track.hasAttribute('data-motion-paused'))return;
   try{
     if(!track.isConnected){fail();return}
     const pending=slides.find(s=>!s.poster);
     if(pending){
       const best=[active,slides[(slides.indexOf(active)+1)%slides.length],slides[(slides.indexOf(active)+slides.length-1)%slides.length]].find(s=>!s.poster);
       poster(best||pending);
       dirty=true;
     }
     if(!pending||active.poster){
       const dt=previous===null?0:now-previous;
       if(dirty||dt>32){
         const still=reduce.matches;
         if(!still&&!dirty){
           if(dt>52){delays++;stable=0}else{delays=Math.max(0,delays-1);stable++}
           if(delays>=4&&scale>.51){scale=Math.max(.5,scale-.165);delays=0}
           if(stable>=110&&scale<1){scale=Math.min(1,scale+.08);stable=0}
         }
         if(!still)elapsed=(elapsed+Math.min(dt,100))%4600;
         pointer=still?0:pointer+(aim-pointer)*.14;
         const large=track.classList.contains('crystal-large');
         const quality=still?1:scale;
         const w=pending?660:Math.max(352,Math.round((large?1440:792)*quality/4)*4);
         render(active.index,still ? .565 : elapsed/4600,pointer,w);
         if(canvas.parentElement!==active.panel)active.panel.append(canvas);
         else if(active.panel.lastElementChild!==canvas)active.panel.append(canvas);
         dirty=false;previous=now;
       }
     }
     if(pending||!reduce.matches)scheduling=requestAnimationFrame(run);
   }catch(error){fail(error)}
 }
 function sync(){
   if(failed)return;
   const next=slides.find(isCurrent);
   if(next!==active){elapsed=0;pointer=aim=0;active=next}
   previous=null;dirty=true;
   if(!visible||!active||document.hidden||track.hasAttribute('data-motion-paused')){
     cancelAnimationFrame(scheduling);scheduling=0;return;
   }
   if(!started){try{init()}catch(e){fail(e)}return}
   if(ready&&!scheduling)scheduling=requestAnimationFrame(run);
 }
 listen(track,'pointermove',e=>{
   if(reduce.matches||!active||e.pointerType!=='mouse')return;
   const r=active.card.getBoundingClientRect();
   aim=Math.min(1,Math.max(-1,(e.clientX-r.left)*2/Math.max(1,r.width)-1));
 },{passive:true});
 listen(track,'pointerleave',()=>{aim=0});
 listen(document,'visibilitychange',sync);listen(reduce,'change',sync);
 const mutations=new MutationObserver(sync);
 for(const s of slides)mutations.observe(s.slide,{attributes:true,attributeFilter:['class']});
 mutations.observe(track,{attributes:true,attributeFilter:['class','data-motion-paused']});
 disposables.push(()=>mutations.disconnect());
 if('IntersectionObserver' in window){
   const viewport=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()});
   viewport.observe(track);disposables.push(()=>viewport.disconnect());
 }else{visible=true;sync()}
}
function boot(){document.querySelectorAll('.fin-track').forEach(crystal)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();

})();
