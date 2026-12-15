const {createCanvas}=require('@napi-rs/canvas'),fs=require('fs');
const w=2240,h=1400,c=createCanvas(w,h),g=c.getContext('2d'),im=g.createImageData(w,h),b=im.data;
let seed=1559;function r(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
let n=Float32Array.from({length:256*256},()=>r()-.5);
const at=(x,y)=>n[(x&255)+((y&255)<<8)];
function noise(x,y){const i=Math.floor(x),j=Math.floor(y);x-=i;y-=j;x=x*x*(3-2*x);y=y*y*(3-2*y);
return (at(i,j)*(1-x)+at(i+1,j)*x)*(1-y)+(at(i,j+1)*(1-x)+at(i+1,j+1)*x)*y}
function cloud(x,y){let f=0,t=1;for(let i=0;i<8;i++){f+=noise(x,y)*t;t*=.71;x=x*2.13+17;y=y*2.07-3}return f}
function value(i,j){
 const a=i/w,b=j/h,x=a*6.7+13,y=b*4.2-15;
 const m=cloud(x*1.65,y*1.53),s=cloud(x*5.7-2.3,y*5.4);
 const u=b+(.91*a)+Math.sin(a*12)*.034-.01*m;
 let lane=Math.exp(-Math.pow((u-.558)/.112,2))+Math.exp(-Math.pow((u-1.46)/.087,2));
 return (.018+1.74*lane)*Math.max(0,.45+m*.67+s*.4)**2;
}
for(let j=0,p=0;j<h;j++)for(let i=0;i<w;i++){
 const z=value(i,j),v=r()**6;
 const l=z*(5.2+11.1*v)+1.52*v;
 b[p++]=1+l*.72;b[p++]=4+l*1.98;b[p++]=10+l*3.54;b[p++]=255}
g.putImageData(im,0,0);g.globalCompositeOperation='lighter';
for(let i=0;i<62000;i++){
 const x=w*r(),y=h*r(),q=value(x,y);
 const s=Math.pow(r(),7.7),f=.063+.77*s,sz=(.19+r()*.58+.68*s);
 const a=Math.min(.96,f*(.43+r()*.95)+q*.33);
 if(r()<.043){let d=(r()>.94?12:4)*sz;let v=g.createRadialGradient(x,y,0,x,y,d);v.addColorStop(0,'rgba(94,171,255,'+a+')');v.addColorStop(.2,'rgba(43,120,233,'+a*.49+')');v.addColorStop(1,'rgba(20,80,210,0)');g.fillStyle=v;g.fillRect(x-d,y-d,2*d,2*d)}
 g.fillStyle=(r()<.1?'rgba(248,216,170,':'rgba(150,194,255,')+a+')';g.beginPath();g.arc(x,y,sz*.79,0,7);g.fill();
}
fs.writeFileSync('assets/sky.jpg',c.toBuffer('image/jpeg',96));
