/* Dailyeng film projection. The control points are top/bottom screen coordinates
   at rest and the corresponding camera-space depths, in millimetre-like units. */
const Reel=(()=>{
const W=1090,H=884,offset=350;
const bands=[
 // Tail spiralling out of the picture
 {slot:-1,holes:27,frame:[.05,.95],points:[
 [1226,-86,1208,-18,-360],[1133,-34,1128,78,-326],[1100,36,1090,158,-290],[1116,76,1082,205,-280],[1210,108,1199,226,-270],[1325,136,1308,286,-278],[1388,166,1358,319,-263],[1398,193,1340,255,-245]]},
 // Far loop
 {slot:2,holes:27,frame:[.26,.84],points:[
 [889,168,786,352,-158],[924,128,818,299,-144],[1018,114,912,273,-130],[1126,123,1037,277,-132],[1242,147,1171,311,-138],[1347,177,1287,340,-149],[1394,193,1350,320,-183],[1392,179,1359,292,-220]]},
 // Reflected underside
 {slot:-1,holes:23,frame:[.03,.96],points:[
 [893,154,799,322,-160],[915,184,824,349,-132],[966,207,863,390,-115],[1092,251,968,460,-84],[1235,335,1130,591,-41],[1308,418,1197,713,-30],[1312,451,1183,714,-21]]},
 // Centre frame
 {slot:1,holes:23,frame:[.094,.69],points:[
 [890,154,772,361,-97],[912,177,800,354,-68],[996,206,892,363,-25],[1105,243,999,393,-5],[1215,297,1105,476,-14],[1282,365,1193,573,-29],[1310,422,1210,687,-39],[1311,449,1200,721,-43]]},
 // Foreground
 {slot:0,holes:23,frame:[.063,.74],points:[
 [514,501,354,957,85],[562,432,433,867,117],[674,391,528,827,146],[816,381,665,811,164],[960,399,813,815,152],[1092,443,937,826,107],[1202,484,1053,818,54],[1275,491,1145,795,25],[1309,465,1192,750,7],[1309,427,1210,697,-28]]}
];
const clip=(x,l=0,r=1)=>Math.max(l,Math.min(x,r));
const interp=(a,b,t)=>a+(b-a)*t;
const ease=(t)=>t*t*(3-2*t);
function curve(layer,u){
 const a=layer.points,b=u*(a.length-1),i=Math.min(a.length-2,Math.floor(b)),f=b-i;
 return a[i].map((q,j)=>{
   const p=i?a[i-1][j]:2*q-a[1][j],r=a[i+1][j],s=i+2<a.length?a[i+2][j]:2*r-q;
   return q+.5*f*((r-p)+f*(2*p-5*q+4*r-s+f*(3*q-p-3*r+s)));
 });
}
function mesh(b){
 let m=[];const count=112;
 for(let i=0;i<=count;i++){
   const u=i/count,[x1,y1,x2,y2,z]=curve(b,u);
   for(let v=0;v<=1;v++){
     const x=interp(x1,x2,v)-offset,y=interp(y1,y2,v),depth=z+(v-.5)*16;
     m.push(x,y,depth,u,v);
   }
 }
 return new Float32Array(m);
}
const grids=bands.map(mesh);
function stock(create,b,img){
 const w=b.slot===0?1872:b.slot===-1?672:1312,h=b.slot===0?896:b.slot===-1?256:512;
 const sheet=create(w,h),c=sheet.getContext('2d',{willReadFrequently:true});
 const rect=(x,y,r,d,fill)=>{c.fillStyle=fill;c.fillRect(x,y,r,d)};
 const metal=c.createLinearGradient(0,0,w,0);
 const stops=b.slot===0?[[0,'#2c1913'],[.065,'#170e0a'],[.14,'#5b3321'],[.195,'#ce7639'],[.20,'#ffb363'],[.246,'#512919'],[.316,'#201713'],[.42,'#120f0e'],[.6,'#0e1114'],[.72,'#151518'],[.84,'#130e0c'],[.88,'#341b10'],[.936,'#f98631'],[.957,'#ffc079'],[.988,'#5a2515'],[1,'#140c09']]:
 [[0,'#130f0d'],[.13,'#392318'],[.19,'#110e0e'],[.35,'#171313'],[.61,'#120f10'],[.78,'#17100c'],[.87,'#683015'],[.9,'#eb8b46'],[.956,'#5f3019'],[1,'#140d0c']];
 stops.forEach(([s,k])=>metal.addColorStop(s,k));rect(0,0,w,h,metal);
 const rim=c.createLinearGradient(0,0,w,0);
 [[0,'#291712'],[.083,'#b14d1b'],[.20,'#ffe0ae'],[.325,'#fbb45e'],[.52,'#814828'],[.68,'#b3622b'],[.83,'#ffd283'],[.953,'#fff5cd'],[1,'#9b4c23']].forEach(([s,k])=>rim.addColorStop(s,k));
 const [l,r]=b.frame,dy=h*.114;
 function picture(a,d,dim){
  if(!img||d-a<.02)return;
  const x=a*w,L=(d-a)*w,K=h-2*dy;
  c.save();
  c.beginPath();c.roundRect(x,dy,L,K,h*.019);c.clip();rect(x,dy,L,K,'#130e0d');
  // The exposure is aligned to the optical plane and bleeds under the frame mask.
  const skew=b.slot===0?.139:b.slot===1?.136:.106;
  const bleed=b.slot===0?.106:.10;
  c.translate(x,dy);c.transform(1,0,skew*L/K,1,0,0);
  c.drawImage(img,-L*(skew/2+bleed),-K*.009,L*(1+2*bleed),K*1.018);
  c.restore();
  if(dim)rect(x,dy,L,K,'rgba(11,10,9,.64)');
 }
 if(b.slot>=0){
    picture(-.52,l-.016,true);picture(r+.016,1.57,true);
 }else{
    rect(0,0,w,h,'rgba(0,0,0,.60)');
    for(let i=0;i<5;i++)rect(i*.2*w,.09*h,w*.191,.8*h,'rgba(24,18,16,.47)');
 }
 // Map the negatives through a virtual projector. The focal plane is parallel to
 // the gate at the centre, with a small fall-off at the two curved extremities.
 if(b.slot>=0){
  const focal=b.slot===0?[782,643,807,.028]:b.slot===1?[1034,334,398,.206]:[1178,222,365,.137];
  const [mx,my,span,theta]=focal,co=Math.cos(theta),si=Math.sin(theta);
  const a=create(Math.round(span*1.56),Math.round(span*1.56*9/16));
  const ac=a.getContext('2d',{willReadFrequently:true});ac.drawImage(img,0,0,a.width,a.height);
  const aw=a.width,ah=a.height,data=new Uint32Array(ac.getImageData(0,0,aw,ah).data.buffer);
  const px=c.getImageData(0,0,w,h),dst=new Uint32Array(px.data.buffer);
  for(let i=Math.ceil(w*l);i<w*r;i++){
   const u=i/w, [x1,y1,x2,y2]=curve(b,u);
   const v1=Math.ceil(dy),v2=Math.floor(h-dy);
   const tilt=b.slot===0? .1*Math.pow((u-.39)/.33,2):.145;
   for(let j=v1;j<v2;j++){
    const v=j/h;
    const s=interp(x1,x2,v)-mx, t=interp(y1,y2,v)-my;
    let U=.5+(s*co+t*si)/span;
    let V=.5+(t*co-s*si)*1.77778/span;
    U=interp(U,(u-l)/(r-l),tilt);
    V=interp(V,(v-.114)/.772,b.slot===0?.08:.09);
    if(U<0)U=-U;else if(U>1)U=2-U;
    if(V<0)V=-V;else if(V>1)V=2-V;
    const index=Math.min(ah-1,Math.floor(V*ah))*aw+Math.min(aw-1,Math.floor(U*aw));
    dst[j*w+i]=data[index];
   }
  }
  c.putImageData(px,0,0);a.width=a.height=1;
 }
 const side=c.createLinearGradient(0,0,w,0);
 const core=b.slot===0?.724:b.slot===1?.71:.8;
 [[0,'rgba(0,0,0,.80)'],[.105,'rgba(0,0,0,.18)'],[.23,'rgba(1,4,7,0)'],[core,'rgba(3,5,8,0)'],[.87,'rgba(4,4,5,.65)'],[.929,'rgba(255,131,46,.18)'],[.959,'rgba(255,168,82,.6)'],[.978,'rgba(236,120,49,.16)'],[1,'rgba(0,0,0,.5)']].forEach(([s,k])=>side.addColorStop(s,k));
 rect(0,0,w,h,side);
 if(b.slot===0||b.slot===1){
   const shade=c.createLinearGradient(0,0,0,h);
   shade.addColorStop(0,'rgba(7,6,6,.06)');shade.addColorStop(.34,'rgba(2,5,7,0)');
   shade.addColorStop(.64,'rgba(2,5,7,0)');shade.addColorStop(.91,b.slot===0?'rgba(0,3,6,.54)':'rgba(0,4,6,.29)');
   shade.addColorStop(1,'rgba(23,12,6,.3)');rect(0,0,w,h,shade);
 }
 if(b.slot===2)rect(0,0,w,h,'rgba(7,6,5,.08)');
 // Specular highlights along the two turns where the stock leaves the focal plane.
 const reflection=c.createLinearGradient(0,0,w,0);
 const peak=b.slot===0?.85:b.slot===1?.79:.86;
 for(const [x,a] of [[0,0],[peak-.065,0],[peak-.023,.20],[peak,.65],[peak+.007,.83],[peak+.021,.37],[peak+.059,0],[1,0]]){
   reflection.addColorStop(x,'rgba(255,136,51,'+a+')');
 }
 c.globalCompositeOperation='screen';rect(0,0,w,h,reflection);c.globalCompositeOperation='source-over';
 // Physical perforations, recessed bottom and hot edge along the transparent stock.
 for(let y of [0,h-4]){
   rect(0,y,w,4,rim);
   rect(0,y===0?4:y-3,w,3,'rgba(246,129,54,.31)');
 }
 for(let k=0;k<b.holes;k++)for(let y of [.056,.944]){
   const tw=w/b.holes*.46,th=h*.049,x=(k+.5)*w/b.holes-tw/2,yy=h*y-th/2;
   c.beginPath();c.roundRect(x,yy,tw,th,h*.006);
   c.strokeStyle='rgba(12,5,4,.85)';c.lineWidth=h*.006;c.stroke();
   c.save();c.translate(0,h*.003);
   c.beginPath();c.roundRect(x,yy,tw,th,h*.006);c.strokeStyle=rim;c.lineWidth=h*.0028;c.stroke();c.restore();
   c.beginPath();c.roundRect(x,yy,tw,th,h*.006);
   c.globalCompositeOperation='destination-out';c.fillStyle='#100808';c.fill();c.globalCompositeOperation='source-over';
 }
 const s=c.createLinearGradient(0,0,w,0);
 const edges=b.slot===0?[[0,0],[.052,.05],[.16,.52],[.196,1],[.262,.12],[.50,0],[.82,.08],[.92,.56],[.967,.97],[1,.18]]:[[0,.04],[.18,.1],[.4,0],[.5,.18],[.6,0],[.82,.09],[.938,.81],[1,.12]];
 for(const [x,a] of edges)s.addColorStop(x,'rgba(255,135,49,'+a+')');
 c.globalCompositeOperation='source-atop';c.globalAlpha=.22;rect(0,0,w,h,s);c.globalAlpha=.9;rect(0,0,w,6,s);rect(0,h-6,w,6,s);c.globalAlpha=1;
 c.globalCompositeOperation='source-over';
 return sheet;
}
function raster(ctx,grid,tex,scale){
 const dst=ctx.canvas,xm=dst.width,ym=dst.height,sw=tex.width,sh=tex.height;
 const d=ctx.getImageData(0,0,xm,ym),p=new Uint32Array(d.data.buffer),q=new Uint32Array(tex.getContext('2d').getImageData(0,0,sw,sh).data.buffer);
 for(let i=0;i<grid.length-10;i+=5){
   const x0=grid[i]*scale,y0=grid[i+1]*scale;
   const ex=grid[i+5]*scale-x0,ey=grid[i+6]*scale-y0,fx=grid[i+10]*scale-x0,fy=grid[i+11]*scale-y0;
   const det=ex*fy-ey*fx;
   if(Math.abs(det)<.001)continue;
   const u0=grid[i+3]*(sw-1),v0=grid[i+4]*(sh-1);
   const ue=grid[i+8]*(sw-1)-u0,uf=grid[i+13]*(sw-1)-u0,ve=grid[i+9]*(sh-1)-v0,vf=grid[i+14]*(sh-1)-v0;
   const L=Math.max(0,Math.floor(x0+Math.min(0,ex,fx))),R=Math.min(xm-1,Math.ceil(x0+Math.max(0,ex,fx)));
   const T=Math.max(0,Math.floor(y0+Math.min(0,ey,fy))),B=Math.min(ym-1,Math.ceil(y0+Math.max(0,ey,fy)));
   for(let y=T;y<=B;y++){
     const yy=y-y0;
     let a=((L-x0)*fy-yy*fx)/det,b=(yy*ex-(L-x0)*ey)/det;
     const da=fy/det,db=-ey/det;
     for(let x=L;x<=R;x++,a+=da,b+=db){
       if(a<-.00001||b<-.00001||a+b>1.00001)continue;
       const u=(u0+a*ue+b*uf+.5)|0,v=(v0+a*ve+b*vf+.5)|0;
       const col=q[v*sw+u];if(col>>>24>100)p[y*xm+x]=col;
     }
   }
 }
 ctx.putImageData(d,0,0);
}
function makeCPU(canvas,create,stills,scale=1){
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 canvas.width=Math.round(W*scale);canvas.height=Math.round(H*scale);
 bands.forEach((b,i)=>raster(ctx,grids[i],stock(create,b,stills[b.slot]),scale));
}
const vertex=`
attribute vec3 aCoord;
attribute vec2 aUV;
uniform mediump float time;
uniform vec2 mouse;
uniform float roll;
varying mediump vec2 vUV;
void main(){
  float z=aCoord.z;
  vec2 p=aCoord.xy-vec2(545.,442.);
  float camera=2200.;
  float depth=(camera-z)/camera;
  vec3 world=vec3(p*depth,z);
  float ax=.027*mouse.x+.013*sin(time*.45);
  float ay=.019*mouse.y+.006*cos(time*.62);
  world.xz=mat2(cos(ax),-sin(ax),sin(ax),cos(ax))*world.xz;
  world.yz=mat2(cos(ay),-sin(ay),sin(ay),cos(ay))*world.yz;
  world.y+=sin(.65*time+.006*world.x+z*.008)*4.5;
  world.x+=cos(.57*time+world.y*.008)*3.2;
  world.xy+=vec2(3.0,12.0)*roll;
  float k=1.-world.z/camera;
  gl_Position=vec4(world.x/545.,-world.y/442.,0.,k);
  vUV=aUV;
}`;
const fragment=`
precision mediump float;
uniform sampler2D still;
uniform sampler2D nextImage;
uniform mediump float time;
uniform float shift;
uniform float mixing;
uniform float layer;
uniform float direction;
varying mediump vec2 vUV;
void main(){
  vec2 uv=vUV;
  float x=uv.x;
  vec4 c=texture2D(still,uv);
  if(mixing>0.0){
    float border=mix(1.055,-.055,mixing);
    float t=direction>0.?x:1.-x;
    float w=smoothstep(border-.032,border+.032,t);
    c=mix(c,texture2D(nextImage,uv),w);
    c.rgb+=vec3(.85,.33,.06)*exp(-abs(t-border)*36.)*sin(mixing*3.14159);
  }
  float pos=.3+.3*sin(time*.55+layer*1.2)+.32*shift;
  float d=abs(x-pos+uv.y*.048);
  float f=1.-smoothstep(.102,.12,min(uv.y,1.-uv.y));
  float shine=exp(-d*43.)*(.46*f+.033);
  float g=exp(-abs(x-.9+.04*sin(.8*time+layer))*35.);
  c.rgb+=vec3(1.,.61,.3)*(shine+.27*g);
  gl_FragColor=vec4(c.rgb,c.a);
}`;
function engine(canvas,create,images,initial){
 const gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:false,antialias:true,preserveDrawingBuffer:true,depth:false,powerPreference:'low-power'});
 if(!gl)return null;
 const program=gl.createProgram();
 function shader(type,src){
  const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
  gl.attachShader(program,s);gl.deleteShader(s);
 }
 shader(gl.VERTEX_SHADER,vertex);shader(gl.FRAGMENT_SHADER,fragment);
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);
 const xy=gl.getAttribLocation(program,'aCoord'),uv=gl.getAttribLocation(program,'aUV');
 const loc=Object.fromEntries(['time','shift','mouse','roll','mixing','layer','direction','still','nextImage'].map(k=>[k,gl.getUniformLocation(program,k)]));
 gl.enableVertexAttribArray(xy);gl.enableVertexAttribArray(uv);
 gl.uniform1i(loc.still,0);gl.uniform1i(loc.nextImage,1);
 gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
 const buffers=grids.map(data=>{let b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);return b});
 const cache=new Map();
 function getTexture(b,index){
  const j=b.slot===-1?-1:(b.slot+index)%3,key=b.slot+'_'+j;
  if(!cache.has(key)){
    const tex=gl.createTexture(),art=stock(create,b,images[j]);
    gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,art);
    art.width=art.height=1;
    cache.set(key,tex);
  }
  return cache.get(key);
 }
 function prepare(i){return bands.map(b=>getTexture(b,i))}
 function size(){
  const s=clip(canvas.clientWidth*window.devicePixelRatio/W,.78,1.7);
  canvas.width=Math.round(W*s);canvas.height=Math.round(H*s);gl.viewport(0,0,canvas.width,canvas.height);
 }
 size();prepare(initial);
 function draw(t,x,y,index,to,progress,direction){
  const curr=prepare(index),next=to===index?curr:prepare(to);
  gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
  gl.uniform1f(loc.time,t);gl.uniform2f(loc.mouse,x,y);gl.uniform1f(loc.shift,x*.45);
  gl.uniform1f(loc.roll,Math.sin(progress*Math.PI));gl.uniform1f(loc.mixing,progress);
  gl.uniform1f(loc.direction,direction);
  bands.forEach((b,i)=>{
   gl.bindBuffer(gl.ARRAY_BUFFER,buffers[i]);
   gl.vertexAttribPointer(xy,3,gl.FLOAT,false,20,0);gl.vertexAttribPointer(uv,2,gl.FLOAT,false,20,12);
   gl.uniform1f(loc.layer,i);
   gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,curr[i]);
   gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,next[i]);
   gl.drawArrays(gl.TRIANGLE_STRIP,0,grids[i].length/5);
  });
 }
 return {draw,prepare,size};
}
function mount(canvas,images,reduce){
 const create=(w,h)=>{let a=document.createElement('canvas');a.width=w;a.height=h;return a};
 let render=null,play=!reduce.matches,onscreen=true,index=0,to=0,start=null,time=0,previous=0,dir=1,raf=0,tx=0,ty=0,x=0,y=0;
 const frames=new Map();
 function software(){
   render=null;cancelAnimationFrame(raf);
   if(canvas.dataset.renderer!=='canvas'){
    let clean=document.createElement('canvas');clean.id=canvas.id;clean.setAttribute('aria-hidden','true');canvas.replaceWith(clean);canvas=clean;
   }
   canvas.dataset.renderer='canvas';
   index=to;
   if(!frames.has(index)){
     const surface=create(1,1);
     makeCPU(surface,create,images.map((_,j)=>images[(index+j)%3]),window.innerWidth<700?1.04:1.55);
     frames.set(index,surface);
   }
   const frame=frames.get(index);
   canvas.width=frame.width;canvas.height=frame.height;
   canvas.getContext('2d').drawImage(frame,0,0);
   canvas.classList.toggle('moving',play);
 }
 function frame(now){
  const dt=previous?Math.min((now-previous)/1000,.12):0;
  previous=now;
  if(play){time+=dt;x+=(tx-x)*Math.min(1,dt*5);y+=(ty-y)*Math.min(1,dt*5)}
  let f=0;
  if(to!==index){if(start===null)start=now;f=reduce.matches?1:clip((now-start)/650);if(f>=1){index=to;f=0;start=null}}
  render.draw(time,x,y,index,to,ease(f),dir);
  if((play||index!==to)&&onscreen&&!document.hidden)raf=requestAnimationFrame(frame);
 }
 function refresh(){
  cancelAnimationFrame(raf);previous=0;
  if(render){if(onscreen&&!document.hidden)frame(performance.now())}
  else canvas.classList.toggle('moving',play);
 }
 try{render=engine(canvas,create,images,0)}catch(e){render=null}
 if(render){
   canvas.dataset.renderer='webgl';
   canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();software()},{once:true});
   const target=canvas.parentElement;
   target.addEventListener('pointermove',ev=>{
    if(!play||ev.pointerType!=='mouse')return;
    const rect=canvas.getBoundingClientRect();
    tx=(ev.clientX-rect.x)/rect.width*2-1;ty=(ev.clientY-rect.y)/rect.height*2-1;
   });
   target.addEventListener('pointerleave',()=>{tx=ty=0});
   new ResizeObserver(()=>{if(render){render.size();refresh()}}).observe(target);
   new IntersectionObserver(([e])=>{onscreen=e.isIntersecting;refresh()}).observe(target);
   document.addEventListener('visibilitychange',refresh);refresh();
 }else software();
 return {
   pause(on){play=!on;refresh()},
   select(n,direction){
    if(n===to)return;
    index=to;to=n;dir=direction;start=null;
    if(render){render.prepare(to);refresh()}
    else {
      software();
      if(!reduce.matches)canvas.animate([
        {opacity:.67,filter:'brightness(1.34)',translate:(dir*10)+'px 5px'},
        {opacity:1,filter:'brightness(1)',translate:'0px 0px'}
      ],{duration:460,easing:'ease-out'});
    }
   }
 }
}
return {makeCPU,mount};
})();

