function randomStream(seed){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)}
const PI=Math.PI,TAU=2*PI;
const fullscreenVS=`#version 300 es
void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0.,1.);}`;
const pointVS=`#version 300 es
precision highp float;
layout(location=0) in vec3 pos;
layout(location=1) in vec4 color;
uniform vec2 size,base,sc;
uniform vec4 motion;
uniform float alpha,spin,depth,clock,mode;
out vec4 col;
void main(){
 float a=motion.x,b=motion.y;
 vec3 q=vec3(pos.x*cos(a)+pos.z*sin(a),pos.y,-pos.x*sin(a)+pos.z*cos(a));
 vec2 xy=vec2(q.x,q.y*cos(b)-q.z*sin(b));
 float z=q.y*sin(b)+q.z*cos(b);
 float parallax=1./max(.54,1.+depth*z);
 vec2 p=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*xy*sc*parallax;
 vec2 screen=(p+base)/size;
 gl_Position=vec4((screen-.5)*vec2(2.,-2.),.0,1.);
 gl_PointSize=clamp(motion.z*(.59+color.w)*parallax,1.,42.);
 float light=1.;
 if(mode==1.){
  float a0=fract(float(gl_VertexID)*.61803399);
  light=.13+2.75*pow(.5+.5*cos(clock*(2.+4.*a0)+float(gl_VertexID)*37.34),4.);
 }else{
  light=.93+.21*sin(clock*(1.+color.w)+pos.x*167.+pos.z*32.)+.09*cos(clock*2.+pos.y*718.);
 }
 col=vec4(color.xyz,alpha*(.45+.55*color.w)*light);
}`;
const pointFS=`#version 300 es
precision highp float;
in vec4 col;
out vec4 frag;
void main(){
 vec2 q=gl_PointCoord*2.-1.;
 float d=dot(q,q);
 float f=max(0.,exp(-4.6*d)-.0101);
 frag=vec4(col.rgb*(col.a*f),1.);
}`;
function createViews(){
 const c=$('scene'),gl=c.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'});
 if(!gl)throw Error('這台裝置需要支援 WebGL 2 的瀏覽器');
 function program(v,f,fields){
  const pr=gl.createProgram();
  for(const [type,code] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){
   const sh=gl.createShader(type);gl.shaderSource(sh,code);gl.compileShader(sh);
   if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
   gl.attachShader(pr,sh);gl.deleteShader(sh)
  }
  gl.linkProgram(pr);
  if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr));
  return Object.fromEntries([['pr',pr],...fields.split(' ').map(k=>[k,gl.getUniformLocation(pr,k)])]);
 }
 const f=program(fullscreenVS,field,'level time res axis U ex detail earth cloud night taiwan valley noiseMap sky');
 const pt=program(pointVS,pointFS,'size base sc motion alpha spin depth clock mode');
 let rand=randomStream(61839);const norm=()=>Math.sqrt(-2*Math.log(Math.max(1e-9,rand())))*Math.cos(TAU*rand());
 function tex(k,i,img){
  gl.useProgram(f.pr);
  const o=gl.createTexture();gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,o);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,k==='noiseMap'?gl.REPEAT:gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,['taiwan','valley','sky'].includes(k)?gl.CLAMP_TO_EDGE:gl.REPEAT);
  if(img)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
  else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,256,256,0,gl.RGBA,gl.UNSIGNED_BYTE,Uint8Array.from({length:256*256*4},()=>rand()*256));
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.uniform1i(f[k],i)
 }
 tex('noiseMap',6);
 const ready=Promise.all(['earth','cloud','night','sky','taiwan','valley'].map(async(k,i)=>{
  const img=new Image();img.src='data:image/jpeg;base64,'+assets[k];await img.decode();tex(k,i,img);delete assets[k];
 }));
 const clouds={};
 function mesh(key,count,fn){
  const data=new Float32Array(count*7);
  for(let i=0;i<count;i++)data.set(fn(i),i*7);
  const vao=gl.createVertexArray();gl.bindVertexArray(vao);
  const v=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,v);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
  for(let i=0;i<2;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,i?4:3,gl.FLOAT,false,28,i?12:0)}
  gl.bindVertexArray(null);clouds[key]={vao,count}
 }
 function spherical(r,col){const t=TAU*rand(),z=2*rand()-1,s=r*Math.sqrt(1-z*z);return [s*Math.cos(t),s*Math.sin(t),r*z,...col]}
 function generate(key){
  rand=randomStream({web:771045,disk:8801,zone:3478,oort:12471,charge:55818,"1s":48950}[key]);
  if(key==='disk')mesh(key,98200,i=>{
   const bulge=i<16100,r=bulge?Math.abs(norm())*.062:Math.pow(rand(),1.15)*.5;
   const arm=i%4;
   const a=TAU*arm/4-3.04*Math.log(r+.035)+norm()*(.106+.049/(r+.05))+.096*Math.sin(47*r+arm*6.9)+.13*Math.sin(23*r+3*arm);
   const rad=r+norm()*(.006+.024*r);
   const col=bulge||r<.13?[1,.68,.34]:rand()<.04?[1,.36,.38]:[.50+.37*rand(),.65+.3*rand(),1];
   let x=rad*Math.cos(a),y=rad*Math.sin(a);
   if(bulge){y*=.46;const z=x*.913+y*.408;y=y*.913-x*.408;x=z}
   const contrast=clamp(.81+.27*Math.sin(63*x+3*Math.sin(20*y))+.21*Math.sin(155*y-3*Math.cos(62*x)),.32,1.3)*smooth(.55,.36,r);
   return [x,y,norm()*(bulge?.026:.013),...col.map(c=>c*contrast),rand()**4*1.9+.15]
  });
  else if(key==='web'){
   const knots=Array.from({length:360},()=>spherical(.526*Math.cbrt(rand()),[]));
   const d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
   const links=knots.flatMap(a=>knots.slice().sort((u,v)=>d(a,u)-d(a,v)).slice(1,6).map(b=>[a,b,rand()]));
   mesh(key,97100,i=>{
    const [a,b,k]=links[i%links.length],x=rand(),t=.5-.5*Math.cos(PI*x),f=.0015+.009*rand()**3;
    const pos=a.map((v,j)=>mix(v,b[j],t)+f*norm()+.012*Math.sin(t*PI)*Math.sin(j*2+k*10));
    const hot=k>.86;
    return [...pos,...hot?[1,.58,.27]:[.24+.34*k,.35+.32*k,.98],.21+rand()**4*1.6]
   });
  }else if(key==='zone')mesh(key,7400,()=>[norm()*.39,norm()*.32,norm()*.32,...(rand()>.73?[1,.68,.39]:[.59,.74,1]),.13+rand()**9*2.3]);
  else if(key==='oort')mesh(key,19400,()=>spherical(.02+.98*rand()**1.4,[.43,.72,.93,.15+rand()**4*.8]));
  else if(key==='charge')mesh(key,52700,()=>{
   // Projection of an isotropic Gaussian with RMS radius 1.
   const d=1/Math.sqrt(3);
   return [norm()*d,norm()*d,norm()*d,1,.42+.29*rand(),.12+.16*rand(),.08+.82*rand()**4]
  });
  else if(key==='1s')mesh(key,84000,()=>{
   // r / a0 has density 4 r² exp(-2 r), sampled as Gamma(shape 3, rate 2).
   const r=-.5*Math.log(Math.max(1e-18,rand()*rand()*rand()));
   return spherical(r,[.23+.2*rand(),.71,.97,.13+rand()**4*.95])
  });
 }
 function render(v){
  const {w,h,cx,cy,u,l,t,meters,ex}=v,px=c.width/w;
  gl.viewport(0,0,c.width,c.height);gl.useProgram(f.pr);
  gl.uniform2f(f.res,c.width,c.height);gl.uniform2f(f.axis,cx*px,cy*px);gl.uniform1f(f.U,u*px);
  gl.uniform1f(f.detail,v.quality||1);gl.uniform1f(f.time,t);gl.uniform1f(f.level,l);gl.uniform1f(f.ex,ex);
  gl.drawArrays(gl.TRIANGLES,0,3);
  gl.useProgram(pt.pr);gl.uniform1f(pt.clock,t);gl.uniform2f(pt.size,w,h);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
  function cloud(key,width,a,b,alpha,size,x=0,y=0,cut=1,spin=0){
   if(alpha<.001)return;
   if(!clouds[key])generate(key);
   const data=clouds[key],d=width*u/meters;
   gl.bindVertexArray(data.vao);
   gl.uniform1f(pt.spin,spin);gl.uniform1f(pt.mode,key==='1s'||key==='charge'?1:0);
   gl.uniform1f(pt.depth,key==='zone'?.74:key==='web'?.38:key==='oort'?.21:0);
   gl.uniform2f(pt.base,cx+x,cy+y);gl.uniform2f(pt.sc,d,d);
   gl.uniform4f(pt.motion,a,b,size*px,1);gl.uniform1f(pt.alpha,alpha);
   gl.drawArrays(gl.POINTS,0,Math.floor(data.count*cut));
  }
  if(l>22.22){
   for(const a of [26.91,26.02,25.18,24.34,23.5]){
    const vis=smooth(1.05,.23,l-a)*smooth(-1.18,-.32,l-a)*smooth(22.36,23.55,l);
    const wide=10**a,sz=Math.min(4,1.42*(wide/meters)**.46)*(u/1120)**.7;
    cloud('web',wide,a*.47+.065*t,.21,vis*.91,sz);
    cloud('web',wide,a*.47+.065*t,.21,vis*.035,sz*5.6)
   }
  }
  if(l>19.28&&l<24.1){
   const width=1e5*LY,dx=-.264*width*u/meters*smooth(21.52,20.72,l);
   const roll=galaxyAngle(l,t),incline=.62+.25*Math.sin(t*.29);
   const x=dx*Math.cos(roll)-.094*u*smooth(21.88,22.78,l),y=dx*Math.sin(roll);
   const vis=smooth(24.1,22.96,l)*smooth(19.28,20.5,l);
   const k=clamp((width*u/meters/440)**.42,.14,3.2);
   cloud('disk',width,0,incline,vis*.39,1.31*k,x,y,1,roll);
   cloud('disk',width,0,incline,vis*.016,5.75*k,x,y,1,roll);
   if(l>22.19){
    const d=2.5e6*LY*u/meters;
    cloud('disk',1.3*width,-.49,1.05,smooth(22.19,22.77,l)*.31,Math.max(.42,2.37*k),x+.95394*d,-d*.3,.46);
   }
  }
  for(const a of [23,20.3,19.3,18.3,17.3,16.3]){
   const alpha=smooth(1.22,.28,l-a)*smooth(-1.53,-.62,l-a)*smooth(15.89,16.82,l);
   if(alpha>.01)cloud('zone',10**a,.082*t+a,.42+.14*Math.sin(.31*t),alpha*.91,clamp(2.67*(10**(a-l))**.41,.33,5.4));
  }
  if(l>13.58&&l<17.4)cloud('oort',1e5*AU,t*.14,.42,smooth(17.4,16.85,l)*smooth(13.58,14.62,l)*.89,clamp(3.5*(1e16/meters)**.31,.24,5.8));
  if(l< -9.19&&l> -11.99){
   const a=smooth(-9.19,-9.45,l)*smooth(-11.99,-10.47,l);
   const sz=clamp(1.9*Math.pow(A0*u/meters/130,.66),1,7.8);
   cloud('1s',A0,t*.116,.41,a*.56,sz);
   cloud('1s',A0,t*.116,.41,a*.067,sz*2.72);
  }
  if(l< -12.95){
   const k=smooth(-12.95,-14.19,l),sz=clamp(2.69*RP*u/meters/195,1.12,4.84);
   const a=.16*Math.sin(.74*t),b=.24*Math.cos(.59*t);
   cloud('charge',RP,a,b,.49*k,sz);
   cloud('charge',RP,a,b,.027*k,sz*2.7);
  }
  gl.bindVertexArray(null);gl.disable(gl.BLEND);
 }
 // Build vertex buffers in small pieces so first-time visits do not block zooming.
 const idle=window.requestIdleCallback?fn=>requestIdleCallback(fn,{timeout:720}):fn=>setTimeout(fn,35);
 const queue=['zone','1s','disk','web','oort','charge'];
 function prepare(){
  const name=queue.shift();if(!clouds[name])generate(name);
  if(queue.length)idle(prepare)
 }
 ready.then(()=>requestAnimationFrame(()=>idle(prepare)),()=>{});
 return {ready,render}
}
