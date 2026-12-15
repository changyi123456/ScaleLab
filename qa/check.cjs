const fs=require('fs'),assert=require('assert').strict;
const read=name=>fs.readFileSync('src/'+name+'.js','utf8');
const {scenes,refs,MAX,MIN,stops,at,unit,metric,sci,handDriver,handSample}=new Function(read('data')+'\n'+read('hand').split('const driver=')[0]+';return {scenes,refs,MAX,MIN,stops,at,unit,metric,sci,handDriver,handSample}')();
assert.equal(scenes.length,25);
scenes.forEach((s,i)=>{assert.equal(i,at(s.l),s.zh); if(i)assert(s.l<scenes[i-1].l); for(const key of s.links)assert(refs[key][1].startsWith('https://'))});
console.log('Checked',scenes.length,'destinations and',Object.keys(refs).length,'source entries');
let count=0;
for(const [w,h] of [[320,568],[390,844],[768,1024],[1113,626],[1366,768],[1920,1080],[2560,1080]]){
 const small=w/h<=1.1;
 const u=small?Math.min(1.06*h,1.79*w):Math.min(w/.55,h*1.76);
 for(let l=MAX;l>MIN;l-=.007){
   const width=10**l*w/u;
   const b=metric(width,w,small?Math.min(w*.26,h*.15):u*.146);
   assert(Math.abs((b.px/w)*width/b.distance-1)<1e-9);
   assert(b.px>6&&b.px<w*.44);
   assert(Number.isFinite(b.distance)&&!sci(width).includes('NaN'));
   assert(!unit(b.distance).includes('NaN'));count++;
 }
}
console.log('Scale checks passed',count);
// Deterministic 3-D joint fixtures with perspective foreshortening and
// independent finger angles for an open palm, relaxed curl, fist, V and point.
function model(angles,{w=960,h=540,mirror=1,size=.205,tilt=0,rotation=0,crop=[],noDepth=false}={}){
 const space=[{x:0,y:.65,z:0},{x:-.3,y:.45,z:0},{x:-.54,y:.22,z:0},{x:-.75,y:0,z:0},{x:-.91,y:-.14,z:0}];
 for(let j=0;j<4;j++){
  let x=(j-1.5)*.3,y=[-.18,-.32,-.26,-.14][j],z=0;
  space.push({x,y,z});
  let a=angles[j]*Math.PI/180;
  for(const [f,r] of [[.45,.3],[.32,1],[.23,1.36]]){
   let length=[.95,1.08,.97,.79][j]*f;
   x+=length*.12*(j-1.5);y-=length*Math.cos(r*a);z+=length*Math.sin(r*a);
   space.push({x,y,z});
  }
 }
 let coords=space.map(({x,y,z})=>{
  const u=(x*Math.cos(tilt)+z*Math.sin(tilt))*mirror;
  return {x:.5+(u*Math.cos(rotation)-y*Math.sin(rotation))*size*Math.min(w,h)/w,
   y:.5+(u*Math.sin(rotation)+y*Math.cos(rotation))*size*Math.min(w,h)/h,z};
 });
 for(const i of crop)coords[i].x=-.09;
 return handSample(coords,w,h,noDepth?null:space);
}
const all=a=>Array(4).fill(a),open=all(5),grip=all(144),half=all(88);
assert.equal(model([0,144,144,144],{crop:[8]}).pose,0);
let tested=0;
for(let mirror of [1,-1])for(let [w,h] of [[640,480],[1280,720],[720,1280]])for(let size of [.115,.225,.307])for(let tilt of [0,.56,.88])for(let rotation of [-1,-.4,0,.8,1.65,2.8])for(let [angles,expected] of [[open,-1],[grip,1],[half,0],[[0,144,144,144],0],[[0,0,144,144],0]]){
 const o={w,h,mirror,rotation,tilt,size},m=model(angles,o);
 assert.equal(m.pose,expected,JSON.stringify([o,m.values,m.reason,angles]));
 tested++;
}
console.log(tested,'geometry checks');
let t=1000;const g=handDriver();
function seq(frame,n=1,ms=50){let r;for(let i=0;i<n;i++)r=g.sample(frame?[frame]:[],t+=ms);return r}
const spread=model(open),closed=model(grip),semi=model(half),v=model([5,5,144,144]),point=model([5,144,144,144]);
for(const crop of [[4],[8],[12],[16],[20],[4,20]]){
 assert.equal(model(open,{crop}).pose,-1);
 assert.equal(model(grip,{crop}).pose,1);
}
for(let opts of [{crop:[8,12]},{crop:[5,9,13,17]},{size:.033},{size:.94}])assert(!model(open,opts).valid);
for(let [shape,d] of [[open,-1],[grip,1],[half,0]])assert.equal(model(shape,{noDepth:true}).pose,d);
assert.equal(model([4,6,6,144]).pose,-1);
assert.equal(seq(spread).velocity,0);assert(seq(spread).velocity<0);
assert(seq(spread,55).velocity<-2);assert.equal(seq(null).velocity,0);assert(seq(spread).velocity<-2);
assert.equal(seq(semi).velocity,0);assert.equal(seq(closed).velocity,0);assert(seq(closed).velocity>0);
assert.equal(g.rate(t+165),0);assert.equal(seq(closed,1,250).velocity,0);
assert.equal(seq(null).velocity,0);assert(seq(closed).velocity>0);
assert.equal(seq(null,5).velocity,0);assert.equal(seq(closed).velocity,0);
assert(seq(closed).velocity>0);assert.equal(seq(semi,5).velocity,0);
assert.equal(seq(closed).velocity,0);
g.reset();assert.equal(seq(semi,10).velocity,0);
for(let i=0;i<12;i++){assert.equal(seq(v).velocity,0);assert.equal(seq(spread).velocity,0)}
assert(seq(spread).velocity<0);
assert.equal(seq(point,5).velocity,0);assert.equal(seq({...spread,valid:false},8).velocity,0);
g.reset();assert.equal(g.rate(t),0);
for(let i=0;i<8;i++){assert.equal(seq(spread).velocity,0);assert(seq(spread).velocity<0);assert.equal(seq(closed).velocity,0);assert(seq(closed).velocity>0)}
let brakes=0;
for(const start of [closed,spread]){
 for(const tilt of [0,.35,.88])for(const mirror of [-1,1]){
  g.reset();assert(Math.abs(seq(start,48).velocity)>2);
  for(const a of [85,65,71,88,95,110,118,103,94,75,65]){
   const h=model([a-4,a-1,a+1,a+4],{tilt,mirror});
   const tick=seq(h);
   assert(h.half&&tick.velocity===0&&g.rate(t+10)===0&&tick.label==='半握拳 · 暫停',JSON.stringify([h.values,tick]));
   brakes++;
  }
  assert.equal(seq(start).velocity,0);
  assert(Math.abs(seq(start).velocity)<=.5);
 }
}
for(const off of [v,point]){assert.equal(off.half,false);assert(!seq(off).label.includes('半握拳'));assert.equal(g.rate(t),0)}
console.log(brakes,'brakes from both directions with jitter, gentle restart, no V mapping passed');
console.log("Open, close, cropped fingers, neutral, pointing, missing hand, timeout, reversals and acceleration passed");
const app=read('app'); const play=app.slice(app.indexOf('function advanceTour'),app.indexOf("$('tour').onclick"));
const test=new Function(read('data')+'\n'+play+';let l=MAX,goal=l,tourOn=true,rest=1.62,stopIndex=0,seen=new Set,dt=1/60;const syncTour=()=>{};for(let n=0;n<9000;++n){let b=l;advanceTour(dt);if(l>b)throw Error("Reversed");seen.add(at(l));if(!tourOn)return {seconds:n/60,count:seen.size,complete:l===MIN}}');
const done=test();console.log(done);assert(done.complete);assert.equal(done.count,scenes.length);

