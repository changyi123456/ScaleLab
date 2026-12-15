// Measure four independent finger curls. A tucked thumb must work in both poses.
function handSample(joints,w,h,world){
 if(!joints||joints.length!==21||!w||!h)return null;
 const p=joints.map(j=>({x:1-j.x,y:j.y})),aspect=h/w;
 const xy=(i,j)=>Math.hypot(p[i].x-p[j].x,(p[i].y-p[j].y)*aspect);
 const inView=(i,m=.025)=>p[i].x>=-m&&p[i].x<=1+m&&p[i].y>=-m&&p[i].y<=1+m;
 const knuckles=[5,9,13,17],anchors=[0,...knuckles];
 if(anchors.some(i=>!Number.isFinite(p[i].x+p[i].y)))return null;
 const palm=Math.max(.85*xy(0,9),xy(5,17),.8*xy(0,5));
 const real=world?.length===21&&world.every(j=>Number.isFinite(j.x+j.y+j.z));
 const d=real?(i,j)=>Math.hypot(world[i].x-world[j].x,world[i].y-world[j].y,world[i].z-world[j].z):xy;
 const scale=Math.max(.0001,d(0,9),d(5,17));
 const visible=knuckles.map(i=>inView(i,.02)&&inView(i+1,.03)&&inView(i+2,.04)&&inView(i+3,.045));
 // Compare fingertip reach with this finger's own bone length, so a short
 // little finger and an oblique palm are not judged by the middle finger.
 const values=knuckles.map(i=>{
  const tip=i+3,arc=d(i,i+1)+d(i+1,i+2)+d(i+2,tip);
  if(arc<.24*scale||arc>1.88*scale)return NaN;
  const extension=d(i,tip)/arc;
  const reach=(d(0,tip)-d(0,i))/arc;
  const advance=(d(0,tip)-d(0,i+1))/arc;
  const image=(xy(0,tip)-xy(0,i))/Math.max(palm,.0001);
  // A shallow curl can still put the tip far beyond the knuckle. Separate
  // the final straightening from the return of the tip into a closed fist.
  const unfurl=smooth(-.10,.24,.47*reach+.25*advance+.18*extension+.10*image);
  const straight=smooth(.827,.94,.72*extension+.28*reach);
  return .48*unfurl+.52*straight;
 });
 const votes=values.filter((x,i)=>visible[i]&&Number.isFinite(x)).sort((a,b)=>a-b);
 const span=palm/Math.min(1,aspect);
 let reason='';
 if(!Number.isFinite(span)||span<.067)reason='手再靠近鏡頭';
 else if(span>.72)reason='手稍微退後';
 else if(knuckles.filter(i=>inView(i,.015)).length<3||!inView(0,.14)||visible.filter(Boolean).length<3)reason='手往畫面中央移';
 else if(votes.length<3)reason='手心朝向鏡頭';
 const hi=votes.slice(-3),lo=votes.slice(0,3);
 const mean=v=>v.reduce((a,x)=>a+x,0)/(v.length||1);
 // Require agreement at the ends of the movement. The wide middle band is
 // an intentional brake. Mixed straight and tucked fingers are unassigned.
 const mixed=votes.filter(x=>x<.27).length>=2&&
    values.some((v,i)=>v>.73&&(visible[i]||inView(knuckles[i]+1)));
 const pose=reason||mixed?0:hi[0]>=.72&&mean(hi)>=.84?-1:
    lo[2]<=.26&&mean(lo)<=.19&&votes.at(-1)<.54?1:0;
 const keep=reason||mixed?0:hi[0]>=.67&&mean(hi)>=.78?-1:
    lo[2]<=.30&&mean(lo)<=.23&&votes.at(-1)<.55?1:0;
 const half=!reason&&!mixed&&!keep&&votes.filter(v=>v>.24&&v<.77).length>=2;
 return {p,palm,values,visible,valid:!reason,reason,pose,keep,half,mixed};
}
function handDriver(){
 let prev=-Infinity,last=-Infinity,direction=0,since=0,hits=0,velocity=0;
 function reset(){prev=last=-Infinity;since=direction=hits=velocity=0}
 function sample(hands,now){
  const m=hands[0];
  if(now-last>165||now<=prev||m?.half||m?.mixed)reset();
  prev=now;
  const next=m?.valid?(m.pose||(hits>=2&&m.keep===direction?direction:0)):0;
  // No coasting. A missed detection freezes the view, but a short dropout
  // does not erase the two observations or force the ramp to restart.
  if(!next){
   velocity=0;
   return {next,velocity,progress:0,label:!m?'請讓單手入鏡':m.reason||(m.half?'半握拳 · 暫停':'請四指一起彎曲')};
  }
  if(direction!==next){since=now;hits=0;direction=next}
  last=now;hits++;
  const hold=now-since,active=hits>=2&&hold>=28;
  velocity=active?next*(.46+1.04*smooth(110,690,hold)+1.55*smooth(850,2430,hold)):0;
  return {next,velocity,progress:active?1:.5,label:(next<0?'張掌 · 放大':'握緊 · 縮小')+(active?'中':'')};
 }
 return {sample,reset,rate:t=>t-prev<155?velocity:0};
}
const driver=handDriver(),feed=$('feed'),marks=$('marks'),mg=marks.getContext('2d');
let tracking=false,busy=false,blockUntil=0;
let roi=null,recent=null,misses=0,preview=null,arrived=0,consumed=0,frameCallback;
const scan=document.createElement('canvas'),sg=scan.getContext('2d');
scan.width=scan.height=512;
function cameraState(text,next=0){
 const el=$('status');
 if(el.textContent!==text)el.textContent=text;
 const action=next<0?'in':next>0?'out':'hold';
 if(el.dataset.action!==action)el.dataset.action=action;
}
function resetSight(){
 recent=roi=preview=null;misses=arrived=consumed=0;driver.reset();
 if(frameCallback!=null)feed.cancelVideoFrameCallback?.(frameCallback);
 frameCallback=null;
 mg.clearRect(0,0,marks.width,marks.height);
 sg.clearRect(0,0,scan.width,scan.height);
}
function watchFrames(ticket){
 if(!feed.requestVideoFrameCallback)return;
 frameCallback=feed.requestVideoFrameCallback(()=>{
  if(ticket!==cameraRun)return;
  arrived++;watchFrames(ticket)
 })
}
function handBounds(m,w,h){
 const xs=m.p.map(q=>(1-q.x)*w),ys=m.p.map(q=>q.y*h);
 const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
 return {x:(x0+x1)*.5,y:(y0+y1)*.5,size:Math.max(x1-x0,y1-y0,2.38*m.palm*w)}
}
// Use one inference per frame. Search the previous hand region when full
// frame detection drops out, then return to the entire field on a miss.
function locateHand(now){
 const w=feed.videoWidth,h=feed.videoHeight,short=Math.min(w,h);
 if(roi&&(roi.w!==w||roi.h!==h))roi=null;
 const crop=roi;
 if(crop){
  const {x,y,s,mirror,angle}=crop;
  sg.fillStyle='#474747';sg.fillRect(0,0,512,512);
  sg.save();sg.translate(256,256);sg.rotate(angle);sg.scale(mirror?-1:1,1);
  sg.drawImage(feed,x,y,s,s,-256,-256,512,512);
  sg.restore();
 }
 const result=detector.detectForVideo(crop?scan:feed,now);
 let j=result.landmarks?.[0];
 if(j&&crop){
  const c=Math.cos(crop.angle),s=Math.sin(crop.angle);
  j=j.map(v=>{
   const x=v.x-.5,y=v.y-.5;
   const u=.5+(crop.mirror?-1:1)*(c*x+s*y),t=.5-s*x+c*y;
   return {x:(crop.x+u*crop.s)/w,y:(crop.y+t*crop.s)/h,z:v.z*crop.s/w};
  });
 }
 const m=handSample(j,w,h,result.worldLandmarks?.[0]);
 if(m?.valid&&m.p.every(q=>Number.isFinite(q.x+q.y))){
  const box=handBounds(m,w,h);recent={...box,t:now,w,h};misses=0;
  if(crop){
   const s=clamp(mix(crop.s,Math.max(box.size*1.75,short*.52),.2),short*.45,short);
   roi={w,h,s,mirror:crop.mirror,angle:crop.angle,x:clamp(mix(crop.x,box.x-s/2,.27),0,w-s),y:clamp(mix(crop.y,box.y-s/2,.27),0,h-s)};
  }
 }else{
  misses++;roi=null;
  if(!crop){
   const last=recent&&recent.w===w&&recent.h===h&&now-recent.t<530?recent:null;
   // A curled hand has fewer visible fingertips. Vary scale and handedness
   // on re-entry rather than repeating the same failed palm search.
   const pass=Math.floor(misses/2)%5,mirror=pass===1||pass===3;
   const angle=[.48,-.45,0,0,.21][pass];
   const s=last?clamp(last.size*1.85,short*.6,short):short*[1,.64,1,.86,.54][pass];
   const x=last?last.x:w*.5,y=last?last.y:h*.5;
   roi={w,h,s,mirror,angle,x:clamp(x-s*.5,0,w-s),y:clamp(y-s*.5,0,h-s)};
  }
 }
 return m;
}
function stopHands(){
 cameraRun++;tracking=busy=false;resetSight();
 if(stream){for(const t of stream.getTracks()){t.onended=null;t.stop()}stream=null}
 feed.pause();feed.srcObject=null;videoTime=-1;
 $('camera').hidden=true;$('hands').setAttribute('aria-pressed','false');$('hands').lastElementChild.textContent='開啟單手控制';
}
async function startHands(){
 if(busy||tracking){stopHands();return}
 if(!navigator.mediaDevices?.getUserMedia){say('相機需使用 HTTPS 或本機網址，仍可用滾輪或雙指縮放。');return}
 manual();busy=true;const ticket=++cameraRun;
 $('hands').setAttribute('aria-pressed','true');$('hands').lastElementChild.textContent='取消';
 $('camera').hidden=false;cameraState('載入本機手勢模型');
 try{
  await loadDetector();if(ticket!==cameraRun)return;
  cameraState('請允許相機權限');
  const cap=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:1280},height:{ideal:720},frameRate:{ideal:30}},audio:false});
  if(ticket!==cameraRun||document.hidden){cap.getTracks().forEach(t=>t.stop());if(ticket===cameraRun)stopHands();return}
  stream=cap;feed.srcObject=cap;
  stream.getVideoTracks()[0].onended=()=>{stopHands();say('鏡頭已中斷')};
  await feed.play();if(ticket!==cameraRun)return;
  marks.width=480;marks.height=300;
  resetSight();blockUntil=0;previousTick=performance.now()-32;busy=false;tracking=true;
  watchFrames(ticket);
  $('hands').lastElementChild.textContent='關閉手勢';cameraState('請讓單手入鏡');
  say('張掌放大，半握拳暫停，握緊縮小。',3200);
 }catch(e){
  if(ticket!==cameraRun)return;
  stopHands();say(!detector?'手勢模型未載入，請改用新版瀏覽器':e.name==='NotAllowedError'?'沒有相機權限，仍可用滾輪或雙指縮放。':'找不到可用的相機，仍可使用下方刻度。')
 }
}
// Show a synchronised, mirrored close-up. Smoothing only affects the overlay,
// never the decisions. The camera and landmarks share one aspect-preserving transform.
function showHand(m,now){
 const W=marks.width,H=marks.height,w=feed.videoWidth,h=feed.videoHeight;
 const fit=Math.min(W/w,H/h);
 let scale=fit,x=w*.5,y=h*.5,points;
 if(m&&m.p.every(q=>Number.isFinite(q.x+q.y))){
  const b=handBounds(m,w,h);
  const dt=now-(preview?.t??0);
  const prior=preview&&preview.w===w&&preview.h===h&&dt<145&&Math.hypot(b.x-preview.x,b.y-preview.y)<.75*b.size?preview:null;
  const follow=prior?1-Math.exp(-dt/72):1;
  const target=m.valid?clamp(H/(b.size*1.28),fit,fit*3.1):fit;
  scale=mix(prior?.scale??fit,target,follow);
  x=mix(prior?.x??x,b.x,follow);y=mix(prior?.y??y,b.y,follow);
  const r=Math.max(m.palm*w,10);
  points=m.p.map((q,i)=>{
   const a=prior?.points[i];
   if(!a)return q;
   const speed=Math.hypot((q.x-a.x)*w,(q.y-a.y)*h)/r;
   const alpha=1-Math.exp(-dt/mix(48,6,smooth(.02,.19,speed)));
   return {x:mix(a.x,q.x,alpha),y:mix(a.y,q.y,alpha)};
  });
  preview={w,h,x,y,scale,points,t:now};
 }else if(!preview||now-preview.t>140)preview=null;
 else ({scale,x,y}=preview);
 const tx=w*scale<=W?(W+w*scale)/2:clamp(W*.5+x*scale,W,w*scale);
 const ty=h*scale<=H?(H-h*scale)/2:clamp(H*.5-y*scale,H-h*scale,0);
 mg.clearRect(0,0,W,H);
 mg.save();mg.setTransform(-scale,0,0,scale,tx,ty);mg.drawImage(feed,0,0,w,h);mg.restore();
 if(!points)return;
 const xy=points.map(q=>[tx-(1-q.x)*w*scale,ty+q.y*h*scale]);
 const dark='#071520e0',white='#f7fbff',mint='#66ffbb',orange='#ffc082';
 const segs=[[0,1,2,3,4],[5,6,7,8],[9,10,11,12],[13,14,15,16],[17,18,19,20],[0,5,9,13,17,0]];
 mg.lineCap=mg.lineJoin='round';
 const colors=m.values.map((v,i)=>!m.visible[i]?'#abb6bf':v>=.77?mint:v<=.24?orange:white);
 for(const [i,chain] of segs.entries()){
  mg.beginPath();mg.moveTo(...xy[chain[0]]);
  for(const k of chain.slice(1))mg.lineTo(...xy[k]);
  mg.strokeStyle=dark;mg.lineWidth=6.4;mg.stroke();
  mg.strokeStyle=colors[i-1]||white;mg.lineWidth=3;mg.stroke();
 }
 for(const [i,pt] of xy.entries()){
  const tip=i>0&&i%4===0;
  mg.beginPath();mg.arc(...pt,tip?8:3.8,0,TAU);
  mg.strokeStyle=dark;mg.lineWidth=tip?4:2;mg.stroke();
  mg.fillStyle=tip?colors[i/4-2]||white:white;mg.fill();
 }
}
function track(now){
 if(!tracking||!detector||!stream)return;
 const paused=now<blockUntil||currentInput||fingers.size||tourOn||$('panel').open;
 if(paused)driver.reset();
 // Some browsers throttle frame callbacks for transparent video. Check that
 // the stream itself has advanced before falling back to its media clock.
 const gap=now-previousTick;
 const fresh=frameCallback!=null&&consumed!==arrived||
             (frameCallback==null||gap>92)&&feed.currentTime!==videoTime;
 if(feed.readyState<2||!feed.videoWidth||!feed.videoHeight||gap<27||!fresh){
  if(gap>230){driver.reset();preview=roi=recent=null;mg.clearRect(0,0,marks.width,marks.height);cameraState('等待鏡頭畫面')}
  return;
 }
 previousTick=now;videoTime=feed.currentTime;consumed=arrived;
 if(paused){
  preview=roi=recent=null;showHand(null,now);
  cameraState(tourOn?'漫遊中 · 手勢暫停':'手勢暫停');return;
 }
 const m=locateHand(now),g=driver.sample(m?[m]:[],now);
 const label=g.next<0&&l<=MIN+.0001?'已到原子核':g.next>0&&l>=MAX-.0001?'已到宇宙尺度':
   !m&&misses>20?'手心朝前，靠近入鏡':g.label;
 cameraState(label,g.next);showHand(m,now);
}
$('hands').onclick=startHands;
document.addEventListener('visibilitychange',()=>{if(document.hidden){stopHands();pauseTour()}});
window.addEventListener('pagehide',stopHands);
