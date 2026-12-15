const ink=$('ink'),pen=ink.getContext('2d');
function line(x,y,X,Y,hue,w=1){
 pen.strokeStyle=hue;pen.lineWidth=w;pen.beginPath();pen.moveTo(x,y);pen.lineTo(X,Y);pen.stroke()
}
function disk(x,y,r,color,ry=r,angle=0,outline=0){
 if(!(r>.001))return;
 pen.beginPath();pen.ellipse(x,y,r,ry,angle,0,TAU);
 if(outline){pen.lineWidth=outline;pen.strokeStyle=color;pen.stroke()}
 else{pen.fillStyle=color;pen.fill()}
}
function bloom(x,y,r,rgb){
 if(r<.06)return;
 const gr=pen.createRadialGradient(x,y,0,x,y,r);
 for(const [p,a] of [[0,1],[.075,.73],[.22,.33],[.46,.111],[1,0]])gr.addColorStop(p,'rgba('+rgb+','+a+')');
 disk(x,y,r,gr)
}
function orb(x,y,r,palette){
 const g=pen.createRadialGradient(x-.34*r,y-.36*r,.025*r,x,y,r);
 for(const [k,s] of palette.entries())g.addColorStop(k/(palette.length-1),s);
 disk(x,y,r,g);
}
function stamp(x,y,text,opacity=1,color='#d4e3f9'){
 if(opacity<.04||x<14||y<12)return;
 pen.save();pen.globalAlpha*=opacity;pen.font='500 '+clamp(ink.clientWidth*.0123,12,20)+'px system-ui';pen.textAlign='center';pen.shadowBlur=6;pen.shadowColor='#01070a';pen.fillStyle=color;pen.fillText(text,x,y);pen.restore()
}
function layer(alpha,fn){if(alpha<.001)return;pen.save();pen.globalAlpha*=alpha;fn();pen.restore()}
function galaxyAngle(l,t){return (.29*Math.sin(t*.335)+.19*Math.sin(t*.19))*smooth(22.65,21.75,l)*smooth(19.4,20.55,l)}
function space(v){
 const {u,w,h,cx,cy,l,meters,ex,t}=v,M=u/meters;
 const sunA=smooth(16.93,16.1,l)*smooth(10.57,11.61,l),earthX=cx+ex*u;
 if(l>26.19){
  const r=4.65e10*LY*M;
  layer(smooth(26.19,26.93,l),()=>{
   const g=pen.createRadialGradient(cx,cy,0,cx,cy,r);
   g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.78,'rgba(34,66,134,.018)');
   g.addColorStop(.986,'rgba(97,178,255,.16)');g.addColorStop(1,'rgba(110,174,250,.32)');
   disk(cx,cy,r,g);disk(cx,cy,r,'#8caad6ae',r,0,.9);
   pen.fillStyle='#010611fa';pen.beginPath();pen.rect(-1,-1,w+2,h+2);pen.arc(cx,cy,r,0,TAU);pen.fill('evenodd');
  })
 }
 if(l<24.3&&l>19.25){
  const roll=galaxyAngle(l,t),dx=.264*1e5*LY*M*smooth(21.52,20.72,l),my=cy-dx*Math.sin(roll);
  const d=1e5*LY*M,x=cx-dx*Math.cos(roll)-.094*u*smooth(21.88,22.78,l),k=smooth(24.1,22.96,l)*smooth(19.28,20.5,l);
  layer(k,()=>{
   layer(.55,()=>bloom(x,my,clamp(d*.22,5,u*.42),'255,195,130'));
   const b=2.5e6*LY*M;
   if(b<1.22*w){
    const a=x+b*.95394,y=cy-.3*b;
    bloom(a,y,clamp(d*.43,4,48),'197,208,255');
    stamp(a,y+24,'仙女座星系',smooth(52,158,b));stamp(x,cy+26,'銀河系',smooth(52,160,b)*smooth(.06,.016,d/u))
   }
   const tx=x+.264*d*Math.cos(roll),ty=my+.264*d*Math.sin(roll);
   layer(smooth(21.95,21.53,l)*smooth(19.56,20.6,l),()=>{
    const dx=Math.min(.25*d,.155*u,w-tx-42),dy=Math.min(.24*d,.12*u);
    if(dx<29)return;
    disk(tx,ty,6,'#030b1d');disk(tx,ty,3.7,'#9bffca');
    line(tx+3,ty-3,tx+dx-8,ty-dy,'#020a19',3);line(tx+3,ty-3,tx+dx-8,ty-dy,'#a6ffda',1.25);
    stamp(tx+dx,ty-dy-6,'太陽系',1,'#bdffe3')
   })
  });
 }
 if(l<18.35&&l>15.78)layer(smooth(18.35,17.61,l)*smooth(15.78,16.43,l),()=>{
  const d=4.25*LY*M,x=cx+d*.86,y=cy-d*Math.sqrt(1-.86**2);
  if(d<w){line(cx,cy,x,y,'#8eacc059');bloom(x,y,19,'255,132,76');stamp(x,y-18,'比鄰星',smooth(58,108,d))}
  bloom(cx,cy,28,'255,208,121');stamp(cx,cy+26,'太陽')
 });
 layer(sunA,()=>{
  const au=AU*M,cam=.39*Math.sin(.34*t),eAng=.81*t+cam;
  const follow=smooth(12.58,11.66,l);
  const sx=cx-Math.cos(eAng)*au*follow,sy=cy-Math.sin(eAng)*au*follow;
  const bodies=[[.387,2.82,'#ae9e91','水星'],[.723,4.25,'#ffe4ac','金星'],[1,0,'#77baff','地球'],[1.524,1.57,'#ec9668','火星'],[5.203,-1.84,'#e9bc93','木星'],[9.537,2.74,'#f8dfba','土星'],[19.19,.78,'#8bd6da','天王星'],[30.07,-.72,'#5785e0','海王星']];
  pen.lineWidth=1;
  for(const [r,a,color,name] of bodies){
   const R=au*r;if(R<1||R>w*5)continue;
   const theta=a+.81*t/Math.pow(r,1.5)+cam;
   const x=sx+Math.cos(theta)*R,y=sy+Math.sin(theta)*R;
   layer(smooth(1,6,R),()=>{
    disk(sx,sy,R,'#a1c1e439',R,0,clamp(w*.00073,.7,1.5));
    const size=clamp(R*.155,1.45,r>4?6.3:4.1);
    if(R>24) {
     const arc=pen.createLinearGradient(x,y,sx+Math.cos(theta-.36)*R,sy+Math.sin(theta-.36)*R);
     arc.addColorStop(0,color+'a0');arc.addColorStop(1,color+'00');pen.strokeStyle=arc;
     pen.lineWidth=1.25;pen.beginPath();pen.arc(sx,sy,R,theta-.36,theta);pen.stroke();
     layer(.34,()=>bloom(x,y,size*3.2,'164,198,238'));
    }
    const shade=pen.createRadialGradient(x-.65*size*Math.cos(theta),y-.65*size*Math.sin(theta),0,x,y,size*1.3);
    shade.addColorStop(0,'#f6f8ff');shade.addColorStop(.28,color);shade.addColorStop(.75,'#151b2b');shade.addColorStop(1,'#030813');
    disk(x,y,size,shade);
    if(r===9.537)disk(x,y,size*2.5,'#d9b691',size*.65,-.36,1.6);
    stamp(x,y-size-10,name,smooth(23,53,R)*smooth(14.25,13.35,l))
   })
  }
  if(au>4&&au<w*.32){
   const rand=randomStream(7192);
   layer(.5*smooth(4,23,au)*smooth(.32,.1,au/w),()=>{
    pen.fillStyle='#c5b791';
    for(let i=0;i<1100;i++){
     const r=2.18+rand()*.96+.11*Math.sin(i),a=rand()*TAU+.81*t/r**1.5+cam;
     const k=.39+rand()*.94;pen.fillRect(sx+Math.cos(a)*r*au,sy+Math.sin(a)*r*au,k,k)
    }
   });
  }
  if(Math.abs(cx-sx)<w&&Math.abs(cy-sy)<h){
   const r=Math.max(2.3,6.96e8*M);
   layer(.37,()=>bloom(sx,sy,clamp(au*.49,63,208),'255,157,47'));
   bloom(sx,sy,clamp(r*14+6*Math.sin(t*.94),34,100),'255,161,43');
   disk(sx,sy,r+2.6,'#fff9de');
   stamp(sx,sy+32,'太陽',smooth(30,65,au));
  }
 });
 if(l<=11.75&&l>=8.0){
  const d=384400000*M,r=6371000*M;
  layer(smooth(11.75,11.26,l)*smooth(7.98,8.86,l),()=>{
   layer(smooth(12,4,r),()=>{bloom(earthX,cy,28,'78,166,255');disk(earthX,cy,Math.max(r,2.4),'#a7d7ff')})
   stamp(earthX,cy+24+r,'地球');
   if(d<1.6*w&&d>3)layer(smooth(3,50,d),()=>{
    const phase=-.45+.49*Math.sin(t*.48);
    const x=earthX+Math.cos(phase)*d,y=cy+Math.sin(phase)*d;
    pen.setLineDash([3,5]);line(earthX,cy,x,y,'#a9bdd080');pen.setLineDash([]);
    orb(x,y,Math.max(2,1737500*M),['#fffdea','#afb0b5','#242a35']);
    stamp(x,y-12-1737500*M,'月球',smooth(24,69,d))
   })
  });
 }
}
function chemistry(v){
 const {l,cx,cy,meters,u,t}=v,M=u/meters;
 if(l> -10.45)return;
 const reach=.125*u;
 const radial=reach/M;
 const base=10**Math.floor(Math.log10(radial));
 const marker=(radial>=5*base?5:radial>=2*base?2:1)*base;
 layer(smooth(-10.45,-11.14,l)*smooth(-13.95,-13.21,l),()=>{
  for(let j=-2;j<=2;j++){
   const R=10**(Math.floor(l)+j)*M;
   if(R>u||R<6)continue;
   layer(smooth(6,26,R)*smooth(.75,.27,R/u),()=>{
    pen.setLineDash([3,6]);disk(cx,cy,R,'#8cc5e891',R,0,1);pen.setLineDash([]);
    if(R>48)stamp(cx,cy-R-8,unit(R/M));
   })
  }
  pen.setLineDash([3,5]);line(cx-reach*1.9,cy,cx+reach*1.9,cy,'#69afcd57');line(cx,cy-reach*1.6,cx,cy+reach*1.6,'#69afcd57');pen.setLineDash([]);
  const gap=marker*M;line(cx,cy,cx+gap,cy,'#83f1d3');line(cx+gap,cy-4,cx+gap,cy+4,'#83f1d3');stamp(cx+gap*.5,cy+20,unit(marker),1,'#93f1db');
  const q=2*marker/A0;
  // Stable evaluation of the integrated 1s radial density at very small distances.
  const chance=q*q*q/6*Math.exp(-q)*(1+q/4+q*q/20+q**3/120+q**4/840+q**5/6720);
  const [n,e]=chance.toExponential(1).split('e');
  const superscript=Array.from(e).map(x=>x==='-'?'⁻':'⁰¹²³⁴⁵⁶⁷⁸⁹'[+x]).join('');
  stamp(cx,cy+reach*1.45,'電子距核小於 '+unit(marker)+' 的機率約 '+n+' × 10'+superscript,.95);
  stamp(cx,cy-17,'核中心',.88,'#ffddbe');
 });
 layer(smooth(-10.73,-11.68,l)*smooth(-14.03,-13.10,l),()=>{
  bloom(cx,cy,29,'255,148,72');disk(cx,cy,2.15,'#fff0be')
 });
 if(l< -12.86)layer(smooth(-12.86,-13.87,l),()=>{
  const r=RP*M;pen.setLineDash([3.2,5.3]);disk(cx,cy,r,'#ffddb9c4',r,0,1.1);pen.setLineDash([]);
  line(cx,cy,cx+r,cy,'#251211bd',2.8);line(cx,cy,cx+r,cy,'#ffebcd',1.2);disk(cx,cy,2.6,'#722b0f');stamp(cx+r*.52,cy-9,'0.841 fm',smooth(67,119,r),'#fff2db')
 });
}
function drawObjects(v){
 const k=ink.width/v.w;pen.setTransform(k,0,0,k,0,0);pen.clearRect(0,0,v.w,v.h);
 if(v.l>7.98)space(v);
 if(v.l< -8.23)chemistry(v)
}
