const icons={
 hand:'<path d="M8 13V5a1.45 1.45 0 0 1 2.9 0v6-8a1.45 1.45 0 0 1 2.9 0v8-6.9a1.45 1.45 0 0 1 2.9 0V12 7a1.45 1.45 0 0 1 2.9 0v8.3c0 4.3-2.4 6.7-6.6 6.7-2.8 0-4.9-1.4-6.1-3.4L3.2 12a1.65 1.65 0 0 1 2.8-1.7l2 2.7Z"/>',
 info:'<circle cx="12" cy="12" r="10"/><path d="M12 11v6M12 6.6v.65"/>',
 help:'<circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 1 1 4.75 2.38Q12 12.4 12 14v.6m0 2.6v.2"/>',
 expand:'<path d="M3 8V3h5m8 0h5v5M3 16v5h5m8 0h5v-5"/>',
 small:'<path d="M8 3v5H3m13-5v5h5m-5 13v-5h5M3 16h5v5"/>',
 play:'<path d="M5.8 3.8 20 12 5.8 20.2z"/>',pause:'<path d="M8 5v14M16 5v14" stroke-width="2.8"/>',
 minus:'<path d="M4 12h16"/>',plus:'<path d="M4 12h16M12 4v16"/>',
 mouse:'<rect x="5" y="3.4" width="14" height="18.4" rx="7"/><path d="M12 1v9"/>',
 close:'<path d="M5 5l14 14M5 19 19 5"/>'
};
const icon=n=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[n]+'</svg>';
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
const panel=$('panel'),viewer=$('viewer'),rail=$('range'),scene=$('scene');
let w,h,u,cx,cy,ratio,aspect,small,quality=1,average=0,frames=0;
let l=scenes[10].l,goal=l,idx=-1,prev=0,stampTime=null,clockTime=0,view,lastValue='',messageTimer;
let tourOn=false,tourPaused=false,stopIndex=0,rest=0,currentInput='',reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
function say(s,duration=3600){
 clearTimeout(messageTimer);$('toast').hidden=false;$('toast').textContent=s;
 messageTimer=setTimeout(()=>$('toast').hidden=true,duration)
}
const stopNames=['宇宙','銀河系','太陽系','地球','日常','細胞','原子','原子核'];
const pos=v=>100*(MAX-v)/(MAX-MIN);
const stopButtons=stops.map((j,i)=>{
 const b=document.createElement('button');b.textContent=stopNames[i];b.title=scenes[j].zh;
 b.style.left=pos(scenes[j].l)+'%';$('stops').append(b);b.onclick=()=>go(j);return b
});
rail.max=MAX-MIN;rail.value=MAX-l;
function drawTicks(){
 const c=$('ticks'),ctx=c.getContext('2d'),k=Math.min(devicePixelRatio||1,2),width=c.clientWidth,height=c.clientHeight;
 c.width=Math.round(k*width);c.height=Math.round(k*height);ctx.scale(k,k);
 const base=height*.87;ctx.strokeStyle='#e7eaed';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(0,base);ctx.lineTo(width,base);
 const n=(width/(MAX-MIN)>21?[1,2,4,6]:[1]);
 function tick(p,t){
  if(p<0||p>100)return;
  const x=.5+Math.round(width*p/100);
  ctx.moveTo(x,base);ctx.lineTo(x,base-height*t)
 }
 for(let j=Math.floor(MIN);j<=Math.ceil(MAX);j++)for(const n0 of n)tick(pos(j+Math.log10(n0)),n0===1?(j%5===0?.45:.31):.105);
 for(const st of stops)tick(pos(scenes[st].l),.58);
 ctx.stroke()
}
function fit(){
 w=viewer.clientWidth;h=viewer.clientHeight;aspect=w/h;small=aspect<=1.10;
 ratio=Math.min(2,devicePixelRatio||1);
 u=Math.min(w/.55,h*1.76);cx=w*(small?.5:.57);cy=h*(small?(h<=720?.30:.315):.40);
 if(small)u=Math.min(u,.989*h,1.62*w);
 const d=Math.min(ratio,Math.sqrt((quality> .8?1780000:quality>.53?1020000:604000)/(w*h)));
 scene.width=Math.round(w*d);scene.height=Math.round(h*d);
 ink.width=Math.round(w*ratio);ink.height=Math.round(h*ratio);
 drawTicks();lastValue='';
}
function ui(){
 const s=at(l);
 if(s!==idx){
  idx=s;const a=scenes[idx];
  $('title').textContent=a.zh;$('title').classList.toggle('long',a.zh.length>=5);
  $('english').textContent=a.en;$('english').classList.toggle('long',a.en.length>13);
  $('fact').textContent=a.fact;viewer.dataset.bright=String(s>=11&&s<=20);
  const nearest=stops.reduce((m,i)=>Math.abs(scenes[i].l-l)<Math.abs(scenes[m].l-l)?i:m);
  stopButtons.forEach((b,i)=>{b.classList.toggle('active',stops[i]===nearest);if(stops[i]===nearest)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')});
 }
 const width=10**l*w/u,val=sci(width),k=metric(width,w,small?Math.min(w*.26,h*.15):u*.146);
 if(val!==lastValue){$('value').innerHTML=val;lastValue=val;rail.setAttribute('aria-valuetext',scenes[s].zh+'，視野寬度 '+unit(width))}
 $('bar').firstElementChild.style.width=k.px.toFixed(2)+'px';
 if($('bar').lastElementChild.textContent!==unit(k.distance))$('bar').lastElementChild.textContent=unit(k.distance);
 $('marker').style.left=pos(l)+'%';if(currentInput!=='slider')rail.value=MAX-l;
 $('in').disabled=goal<=MIN+1e-6;$('out').disabled=goal>=MAX-1e-6;
}
function syncTour(){
 $('tour').firstElementChild.innerHTML=icon(tourOn?'pause':'play');
 $('tour').lastElementChild.textContent=tourOn?'暫停漫遊':tourPaused?'繼續漫遊':'自動漫遊';
}
function pauseTour(){if(tourOn){tourOn=false;tourPaused=true;goal=l;syncTour()}}
function manual(){
 if(tourOn||tourPaused){tourOn=tourPaused=false;syncTour();goal=l}
 blockUntil=performance.now()+180;driver.reset()
}
function go(i){manual();goal=scenes[i].l}
function stepZoom(d){manual();goal=clamp(goal+d,MIN,MAX)}
function switchTour(){
 if(tourOn){pauseTour();return}
 if(!tourPaused){stopIndex=0;rest=1.62;l=goal=MAX}
 tourPaused=false;tourOn=true;driver.reset();syncTour()
}
function advanceTour(dt){
 if(rest>0){rest-=dt;return}
 if(stopIndex>=scenes.length-1){tourOn=false;syncTour();return}
 const a=scenes[stopIndex],b=scenes[stopIndex+1];
 const left=l-b.l;
 const distance=a.l-b.l;
 const v=Math.min(1.12,.18+Math.sqrt(Math.max(0,Math.min(left,distance-left)))*1.51);
 goal=l=Math.max(b.l,l-dt*v);
 if(l<=b.l+1e-7){goal=l=b.l;stopIndex++;rest=stops.includes(stopIndex)?1.29:.56}
}
$('tour').onclick=switchTour;
$('in').onclick=()=>stepZoom(-.45);$('out').onclick=()=>stepZoom(.45);
rail.onpointerdown=()=>{manual();currentInput='slider'};
rail.oninput=()=>{manual();goal=clamp(MAX-Number(rail.value),MIN,MAX)};
rail.addEventListener('lostpointercapture',()=>{currentInput=''});
rail.onpointerup=rail.onpointercancel=rail.onchange=()=>{currentInput=''};
viewer.addEventListener('wheel',e=>{
 if(panel.open||e.ctrlKey&&Math.abs(e.deltaY)<.01)return;
 e.preventDefault();stepZoom(clamp(e.deltaY*(e.ctrlKey?.019:e.deltaMode?.049:.00365),-.68,.68))
},{passive:false});
const fingers=new Map();let pinch=0;
function span(){const [a,b]=[...fingers.values()];return Math.hypot(a.x-b.x,a.y-b.y)}
scene.onpointerdown=e=>{
 if(e.button!==0)return;
 manual();scene.setPointerCapture(e.pointerId);fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(fingers.size===2)pinch=span()
};
scene.onpointermove=e=>{
 if(!fingers.has(e.pointerId))return;
 const p=fingers.get(e.pointerId),prevY=p.y;p.x=e.clientX;p.y=e.clientY;
 if(fingers.size===2){
  const next=span();if(pinch>12&&next>12)stepZoom(-Math.log10(next/pinch)*4.8);pinch=next
 }else if(fingers.size===1)stepZoom((p.y-prevY)/h*3.9)
};
scene.onlostpointercapture=e=>fingers.delete(e.pointerId);
scene.ondblclick=()=>stepZoom(-.85);
document.addEventListener('keydown',e=>{
 if(panel.open||e.target===rail)return;
 if(e.code==='Space'&&!e.target.closest('button')){e.preventDefault();switchTour();return}
 const n={'ArrowRight':-.23,'ArrowUp':-.23,'ArrowLeft':.23,'ArrowDown':.23,'-':.45,'+':-.45,'=':-.45}[e.key];
 if(n){e.preventDefault();stepZoom(n)}
 if(e.key==='Home')go(0);if(e.key==='End')go(scenes.length-1);
 if(e.key==='Escape'&&tracking)stopHands()
});
$('expand').onclick=async()=>{
 try{
 if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()
 }catch{say('這個瀏覽器不支援全螢幕，可將手機橫放。')}
};
document.addEventListener('fullscreenchange',()=>{
 const t=document.fullscreenElement?'退出全螢幕':'全螢幕';$('expand').title=t;$('expand').setAttribute('aria-label',t);$('expand').firstElementChild.innerHTML=icon(document.fullscreenElement?'small':'expand')
});
function openPanel(title,html){
 pauseTour();goal=l;driver.reset();$('panelTitle').textContent=title;$('body').innerHTML=html;
 panel.showModal();panel.scrollTop=0;
}
$('info').onclick=()=>{
 const item=scenes[idx];
 const links=item.links.map(k=>'<a target="_blank" rel="noopener noreferrer" href="'+refs[k][1]+'">'+refs[k][0]+' ↗</a>').join('');
 openPanel(item.zh+' · 尺度資料','<h3>'+item.fact+'</h3><p>'+item.detail+'</p><h3>目前視野</h3><p>畫面橫向寬度為 '+sci(10**l*w/u)+'，約 '+unit(10**l*w/u)+'。下方白色線段表示在畫面中心投影平面上的距離。</p>'+(links?'<h3>資料來源</h3>'+links:'')+'<small>這是一趟跨尺度模型導覽。不同觀測範圍之間採平滑銜接，物體與地點可能會切換。</small>')
};
$('help').onclick=()=>{
 const guide=$('handGuide').content.cloneNode(true);
 guide.querySelectorAll('[data-action-icon]').forEach(el=>el.innerHTML=icon(el.dataset.actionIcon));
 openPanel('操作與尺度說明','<h3>手動探索</h3><p>可滑動滾輪、雙指縮放、上下拖動畫面或按 ＋／−。點下方地標可直接前往，拖曳刻度可跳到任意尺度。「自動漫遊」從宇宙出發，途中可暫停。</p><h3>怎麼讀尺度</h3><p>視野寬度是整個畫面橫跨的距離。對數尺每相差一個整數次方就是十倍，向右放大。圖中的白色比例尺跟著更新。點物件旁的 ⓘ 可讀取模型假設與參考來源。</p><h3>時間與動態</h3><p>不同場景使用各自的時間倍率。鏡頭移動、星球軌道、雲層與水中運動用來呈現空間深度，無法比較實際速度。原子與質子的顏色是密度示意。</p><h3>資料與隱私</h3><p>採 NASA 合成影像及程式模型。手部追蹤在裝置本機完成，沒有錄影或上傳。離開頁面會關閉相機。</p><a id="credits" href="#" download="ScaleLab-credits.txt">影像與模型授權 ↓</a>');
 $('body').prepend(guide);
 panel.scrollTop=0;
};
$('body').addEventListener('click',async e=>{
 if(e.target.id!=='credits')return;e.preventDefault();
 const a=document.createElement('a');a.href=URL.createObjectURL(await unpack('credits','text/plain'));a.download='ScaleLab-credits.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),20000)
});
$('close').onclick=()=>panel.close();
panel.onclick=e=>{if(e.target===panel&&e.target.getBoundingClientRect().width>0){
 const b=panel.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)panel.close()
}};
function loop(now){
 requestAnimationFrame(loop);
 if(document.hidden||panel.open)return;
 if(now-prev<(reduce&&!tracking&&!tourOn&&Math.abs(l-goal)<.0001?85:quality<.53&&!tracking&&!tourOn?23:10))return;
 const elapsed=now-prev,dt=clamp(elapsed*.001,0,.078);prev=now;
 const before=performance.now();clockTime+=dt*(reduce?.14:1);
 try{track(now)}catch(e){console.error(e);stopHands();say('相機追蹤中斷，可以重新開啟。')}
 if(tourOn)advanceTour(dt);
 else{
  const speed=driver.rate(now);
  if(speed){
   if(tourPaused){tourPaused=false;syncTour()}
   goal=clamp(l+dt*speed,MIN,MAX);l=goal
  }
  else{
   const d=goal-l;
   l=Math.abs(d)<.00008?goal:l+clamp(d*(1-Math.exp(-dt/(currentInput==='slider'?.039:.117))),-dt*(currentInput?99:9.5),dt*(currentInput?99:9.5));
  }
 }
 if(l!==stampTime){ui();stampTime=l}
 const v={w,h,cx,cy,u,l,quality,t:clockTime,meters:10**l,ex:-.106*smooth(10.24,9.29,l)*smooth(8.19,9.02,l)};
 view.render(v);drawObjects(v);
 average=.94*average+.06*Math.max(performance.now()-before,Math.min(100,elapsed)*(tracking||tourOn?.7:.38));
 if(++frames>25&&average>31&&quality>.53){quality-=.26;fit();ui();average=frames=0}
}
async function boot(){
 fit();ui();view=createViews();await view.ready;
 new ResizeObserver(()=>{fit();ui()}).observe(viewer);
 requestAnimationFrame(loop)
}
boot().catch(e=>{console.error(e);say('請用支援 WebGL 2 的新版瀏覽器，並開啟硬體加速。',65000)});
