#version 300 es
precision highp float;
uniform vec2 res,axis;
uniform float level,time,U,ex,detail;
uniform sampler2D sky,earth,night,cloud,taiwan,valley,noiseMap;
out vec4 frag;
float sat(float a){return clamp(a,0.,1.);}
float S(float a,float b,float x){float u=sat((x-a)/(b-a));return u*u*(3.-2.*u);}
float inAt(float a,float b){return S(a,b,level);}
float ga(float x){return exp(-x*x);}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
float n(vec2 p){return textureLod(noiseMap,p/256.,0.).x;}
float fb(vec2 q){
 float f=0.,a=.50;
 for(int j=0;j<6;j++){f+=n(q)*a;a*=.52;q=rot(.67)*q*2.09+17.3;}
 return f;
}
vec2 hash(vec2 k){return textureLod(noiseMap,(k+.5)/256.,0.).xy;}
vec3 seedling(vec2 p){
 float d=9.,second=9.;vec2 best=vec2(0.);
 vec2 i=floor(p),f=fract(p);
 for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++){
  vec2 u=vec2(a,b),v=f-u-(hash(i+u)-.5)*.76-.5;float ds=dot(v,v);
  if(ds<d){second=d;d=ds;best=v;}else second=min(second,ds);
 }
 return vec3(best,sqrt(second)-sqrt(d));
}
float spin(){return (.29*sin(time*.335)+.19*sin(time*.19))*inAt(22.65,21.75)*inAt(19.4,20.55);}
vec3 galacticLight(vec2 p){
 // Soft stellar populations and patchy absorption in the plane of the schematic disk.
 float scale=pow(10.,20.975921-level);
 vec2 g=rot(-spin())*(p+vec2(.094*inAt(21.88,22.78),0.))/scale+vec2(.264*inAt(21.52,20.72),0.);
 g.y/=cos(.62+.25*sin(time*.29));
 float r=length(g);
 if(r>.61)return vec3(0.);
 vec2 bar=rot(.42)*g;
 float barFall=length(bar*vec2(5.4,13.));
 float spiral=atan(g.y,g.x)+3.04*log(.035+r);
 float swirl=fb(g*19.+.12),grain=fb(g*97.);
 float dust=fb(rot(spiral*.21)*g*41.)+.29*grain;
 float phase=spiral*4.+1.52*(swirl-.48);
 float outer=1.-S(.39,.55,r);
 float arm=ga(1.05*(1.-cos(phase)));
 vec3 disk=vec3(.31,.36,.43)*(.39+.73*arm)*outer*exp(-2.78*r);
 disk+=vec3(.07,.26,.48)*arm*outer*(swirl+.35*grain);
 disk+=vec3(.78,.53,.35)*exp(-1.74*barFall*barFall);
 disk*=.28+1.09*S(.29,.82,dust);
 disk+=vec3(.40,.24,.12)*ga(r/.19);
 return disk*inAt(22.47,21.54)*inAt(19.58,20.65);
}
vec2 earthUV(vec3 normal,float lat,float lon) {
 float south=normal.y*cos(lat)-normal.z*sin(lat);
 float lng=lon+atan(normal.x,normal.z*cos(lat)+normal.y*sin(lat));
 return vec2(.5+lng/6.283185,.5+asin(clamp(south,-1.,1.))/3.141593);
}
vec3 globe(vec2 p,vec3 backdrop){
 float distM=pow(10.,level);
 vec2 g=(p-vec2(ex,0.))*distM/6371000.;
 float r=length(g);
 float settle=inAt(7.5,6.28);
 float a=S(2.,61.,2.*6371000./distM*U);
 float phase=.164*time;
 float angle=.64+.19*sin(phase*.57);
 vec2 solar=vec2(-cos(angle),-sin(angle));
 vec3 sun=normalize(mix(vec3(solar,.21+.16*cos(.87*phase)),vec3(-.42,-.33,.92),settle));
 float edgeLit=max(0.,dot(g/max(.001,r),solar));
 float ambient=.055+edgeLit*.78;
 vec3 blue=vec3(.12,.48,1.);
 float tail=max(0.,r-1.);
 float glare=ga(length(g-solar)/.54);
 vec3 aura=(blue*exp(-64.*tail)*.72+vec3(.19,.58,.99)*exp(-184.*tail)*1.02
   +vec3(.075,.28,.7)*exp(-17.*tail)*.53)*ambient;
 aura+=glare*(vec3(.23,.46,.83)*ga(tail*5.)+.97*vec3(.67,.86,1.)*exp(-47.*tail));
 if(r>=1.) return backdrop+a*aura;
 float z=sqrt(max(0.,1.-r*r));
 vec3 N=vec3(g,z);
 float lat=radians(mix(22.+5.4*sin(phase*.94),23.65,settle));
 float lon=radians(mix(117.+23.*sin(phase-.33),120.81,settle));
 vec2 uv=earthUV(N,lat,lon);
 vec3 albedo=texture(earth,uv).rgb;
 vec2 geo=(uv-.5)*vec2(360.,-180.);
 vec2 regional=(geo-vec2(116.,28.))/vec2(10.,-9.);
 float edge=min(min(regional.x,regional.y),min(1.-regional.x,1.-regional.y));
 albedo=mix(albedo,texture(taiwan,regional).rgb,S(.0,.13,edge)*inAt(7.1,6.25));
 float ocean=S(.01,.137,albedo.b-albedo.r);
 albedo=mix(albedo*vec3(1.21,1.29,1.04),albedo*vec3(.195,.58,.80)+vec3(.007,.021,.045),ocean);
 float sl=dot(N,sun);
 float day=S(-.17,.18,sl),light=sqrt(max(0.,sl));
 vec3 tint=mix(vec3(1.34,.67,.39),vec3(1.),S(.0,.34,sl));
 vec3 col=albedo*(.045+day*tint*(.43+.70*light));
 vec2 wave=uv*780.+vec2(.65,-.42)*time;
 float waves=fb(wave);
 float reflection=sat(dot(reflect(-sun,N),vec3(0.,0.,1.)));
 col+=vec3(1.,.86,.65)*ocean*(.21*pow(reflection,14.)+(.39+.5*waves)*pow(reflection,92.));
 vec3 lights=texture( night,uv ).rgb;
 float illum=pow(S(.145,.64,lights.r),.67);
 col+=(vec3(1.4,.82,.34)*illum+vec3(.38,.14,.013)*sqrt(illum))*(1.-S(-.18,.12,sl));
 // The cloud shell has its own normal, wind and cast shadow on the ground.
 vec2 sg=g/1.006;
 vec2 cg=earthUV(vec3(sg,sqrt(max(0.,1.-dot(sg,sg)))),lat,lon);
 vec2 wind=vec2(time*.0021+.004*sin(uv.y*26.+time*.34),.0019*cos(uv.x*40.+.52*time));
 vec2 flow=vec2(fb(cg*59.-.16*time),fb(cg*74.+.085*time))-.5;
 vec2 cUV=cg-wind+.0026*flow;
 float shape=texture(cloud,cUV).r;
 float f=fb(cUV*1121.+time*.068);
 float high=texture(cloud,cg-wind*1.54+.009*flow+.002).r;
 float cloudAlpha=inAt(6.21,7.34);
 float cover=clamp(S(.11,.83,shape+.24*(f-.48))*.98+.21*S(.35,.81,high),0.,1.)*cloudAlpha;
 float groundShadow=S(.15,.78,texture(cloud,uv-wind+.0026*flow+solar*.0028).r)*cloudAlpha;
 float rugged=shape-texture(cloud,cUV+solar*.00068).r;
 col*=1.-.48*groundShadow;
 float cday=S(-.134,.25,sl+.04);
 vec3 white=mix(vec3(.09,.117,.19),vec3(.72,.83,.99),cday)*(.68+.33*light+.34*f+.53*rugged);
 white+=vec3(1.,.43,.095)*.39*ga((sl-.025)*10.)+vec3(.10,.095,.069)*illum;
 col=mix(col,white,cover);
 float fres=pow(1.-z,2.65);
 col+=blue*(.055+.16*ocean)*(.31+.57*day)*(.44+fres);
 col+=fres*blue*1.29*(.044+S(-.23,.65,sl));
 col+=vec3(.55,.81,1.)*ga((r-.997)*124.)*(.064+.86*edgeLit)*a;
 col+=glare*vec3(.51,.69,1.)*ga((1.-r)*8.);
 col+=glare*.035;
 return mix(col,backdrop+a*aura,S(.998,1.,r));
}
vec3 canopy(vec2 p){
 float s=pow(10.,level);
 vec2 k=p*s/8.+vec2(.508,.514);
 k+=vec2(.026,-.014)*sin(.81*time+k.x*1.3+k.y*.32)+vec2(.041,.008)*sin(1.67*time+k.x*.49);
 k+=vec2(.02*sin(.55*time),.016*cos(.61*time))*s/8.;
 vec2 q=k+vec2(fb(k*3.1),fb(k*2.6-28.))*.32+vec2(fb(k*.28),fb(k*.38+7.3))*1.66;
 vec3 v=seedling(q);float r=length(v.xy);
 float h=fb(k*5.4),m=fb(k*28.);
 float crag=fb(k*.13+16.);
 float fac=sat(.55-dot(vec2(.72,.6),v.xy)*1.1+.54*(h-.5)+.49*(m-.43));
 fac*=S(-.12,.37,v.z)*(.75+.45*crag);
 vec3 color=mix(vec3(.012,.044,.036),vec3(.24,.443,.119),fac);
 color+=vec3(.15,.23,.083)*(h-.45)+vec3(.05,.11,.104)*(m-.4);
 color*=.70+.61*fb(k*1.32)+.61*(m-.47);
 color*=.39+1.22*S(.18,.85,crag);
 float sun=fb(k*.37+vec2(-.32,.15)*time+fb(.25*k));
 color*=vec3(.61,.70,.86)+vec3(.82,.69,.32)*S(.29,.71,sun);
 color+=vec3(.42,.41,.25)*S(.55,.87,h*.34+m*.66)*fac;
 return color;
}
// Defocused foliage at several object distances, with independent transport.
vec3 defocus(vec2 p,float seed,float drift){
 vec2 q=p+vec2(seed*3.52,.57)*.83+vec2(.052*sin(.58*time+seed),.012*cos(time+seed))*drift;
 vec2 h=hash(floor(q));
 vec2 d=fract(q)-(.24+.52*h);
 float R=.08+.185*h.x;
 float r=length(d)/R;
 float k=(1.-S(.76,1.16,r))*(.57+.29*ga((r-.91)*6.));
 float glint=.65+.35*sin(2.24*time+19.*h.y);
 vec3 light=mix(vec3(.39,.73,.24),vec3(1.,.96,.58),h.x)*k*glint;
 return light*S(.34,.92,h.y);
}
vec3 woodland(vec2 p,vec3 back){
 float light=fb(5.*p+vec2(.17,.047)*time+fb(p*7.));
 vec3 col=mix(vec3(.008,.047,.035),vec3(.24,.43,.097),S(.25,.81,light));
 col+=vec3(.42,.35,.12)*ga(length(p+vec2(.19,.235))*3.);
 col+=defocus(p*4.7,8.,.64)*.68+defocus(p*7.5,19.,1.08)*.55;
 if(detail>.53)col+=defocus(p*14.,29.,1.86)*.55;
 return mix(back,col,inAt(.59,-.45));
}
vec3 leafAt(vec2 p,vec3 back,float shift){
 float width=pow(10.,level);
 float stage=inAt(-1.66,-.62);
 float macro=inAt(.24,-.38);
 vec2 x=rot(.69+shift*1.26)*p*width/.12+vec2(1.9,1.4)*shift;
 float row=floor(x.y/1.21+.5);
 x.x+=row*.61;
 vec2 cell=vec2(floor(x.x/1.32+.5),row);
 vec2 rnd=hash(cell+shift*28.);
 float neighbor=step(.5,dot(cell,cell));
 vec2 c=vec2(x.x-1.32*cell.x,x.y-1.21*cell.y)-(rnd-.5)*vec2(.25,.21)*neighbor;
 float phase=rnd.y*6.283;
 float wind=(.57*sin(1.43*time+phase)+.24*sin(2.17*time+phase)+.28*sin(.7*time+phase))*stage;
 float fold=.28+.28*wind;
 vec2 ray=rot((rnd.r-.5)*4.1*neighbor+.21*wind)*c;
 ray*=1.+.64*rnd.g*neighbor;
 ray.y+=.065*wind;
 // Intersect the camera ray with a curved blade, anchored at the petiole.
 float xx=ray.x;
 float bend=.025*sin(xx*6.1)+.026*wind*xx*xx;
 float yy=(ray.y+bend)/cos(fold);
 for(int j=0;j<3;j++){
  float height=.16*sqrt(.000024+yy*yy)+.82*yy*yy+.018*cos(xx*5.+2.2*wind);
  yy=(ray.y+bend+height*sin(fold))/cos(fold);
 }
 vec2 a=vec2(xx,yy);
 float edge=.225*pow(max(0.,1.-4.*xx*xx),.86)*(1.-xx*.53);
 float v=abs(yy);
 float fine=fb(a*612.);
 float warp=fb(a*38.);
 float mask=edge-v+.003*(fine-.5)+.00149*sin(a.x*241.)*S(.01,.07,edge);
 float ruler=clamp(.51*width/U/.12,.00002,.02);
 float on=S(-ruler,ruler,mask)*(1.-S(.496,.501,abs(xx)));
 if(on<.0001)return back;
 float b=xx-v*.71-1.50*v*v+.013*warp;
 float branch=abs(fract(b*10.+.17)-.5)*.1;
 float veins=ga(v/.0037)+.52*ga(branch/.0015)*(1.-S(.07,.249,v));
 float branches=abs(fract((v+.45*branch+.005*warp)*127.)-.5);
 float thin=ga(branches/.068);
 vec3 micro=seedling(a*277.+.83*warp);
 float lace=ga(micro.z/.148);
 float f=fb(a*6.)*.62+warp*.31+fine*.17;
 vec3 N=normalize(vec3(-.11*cos(xx*6.)+.08*sin(24.*xx+yy*4.)+.17*(fine-.5),
   -(.16*sign(yy)+1.64*yy)+.16*cos(b*62.8)+.31*(warp-.5)-fold,1.));
 vec3 L=normalize(vec3(-.19,-.74,.63));
 float spec=pow(max(0.,dot(normalize(L+vec3(0.,0.,1.)),N)),48.);
 float dapple=fb(3.8*a+.71*fb(a*5.+time*.17)+vec2(.31,-.07)*time);
 vec3 base=mix(vec3(.015,.15,.039),vec3(.48,.72,.07),sat((f-.22)*1.65));
 base*=.55+.48*S(.0,.04,edge-v)+.21*S(.04,-.03,a.y);
 base*=.71+.5*max(dot(N,L),0.);
 base+=vec3(.58,.51,.16)*(.78*veins+.17*thin+.21*lace+.56*(fine-.49));
 base+=vec3(.53,.56,.24)*ga(mask/.004);
 base*=.62+.62*S(.29,.69,dapple);
 base+=vec3(.5,.73,.75)*spec*(.14+.32*fine);
 base*=(1.-neighbor*.48*rnd.x)*(1.-shift*.25);
 // Thin spherical caps with refracted green light, shadow and a moving sky reflection.
 if(neighbor<.5&&shift<.1&&macro>.0){
  vec2 uv=a*10.4+vec2(.03,.14);
  vec2 seed=hash(floor(uv)+14.);
  vec2 D=fract(uv)-.5-.24*(seed-.5);
  float radius=.034+.265*pow(seed.x,3.);
  float r=length(D)/radius;
  float water=macro*S(.03,.08,mask)*S(.03,.47,seed.y)*inAt(-2.25,-1.41);
  base*=1.-.42*water*ga(length(D/radius-vec2(.12,.47))*.86);
  if(r<1.12){
   vec3 droplet=normalize(vec3(D/radius,sqrt(max(.001,1.-r*r))));
   float specular=pow(sat(dot(droplet,normalize(vec3(-.29+.17*wind,-.56,.78)))),70.);
   float ref=ga((r-.88)*14.);
   vec3 refl=base*(.77+.53*droplet.y)+vec3(.82,1.,.55)*ga(length(D/radius-vec2(.14,.47))*3.65);
   refl+=vec3(.85,.95,1.)*(specular*1.62+.51*ref*(.67-.58*droplet.y)+.36*S(.39,.88,-droplet.y));
   base=mix(base,refl,water*(1.-S(.91,1.09,r)));
  }
 }
 return mix(back,base,on);
}
vec3 tissue(vec2 p){
 vec2 k=p*pow(10.,level+6.)/50.+hash(vec2(0.))*.76+.12;
 k+=.024*vec2(sin(.54*time),cos(.76*time));
 vec2 warp=vec2(fb(k*3.),fb(k*4.+19.))-.5;
 vec3 v=seedling(k+.158*warp);
 float wall=v.z,ed=ga(wall/.041);
 // Each cell has its own circulating stream. The distance field masks it at the wall.
 vec2 origin=k-v.xy;
 float a=.37*time+1.32*sin(2.9*length(v.xy)-.56*time);
 vec2 current=origin+rot(a)*(v.xy+.026*warp);
 float granules=fb(current*75.);
 float cyt=fb(current*16.);
 float light=fb(k*3.9+4.)*.57+cyt*.43;
 vec3 col=mix(vec3(.008,.085,.079),vec3(.18,.42,.207),sat(.32+light*.61-dot(v.xy,v.xy)));
 col*=.50+cyt*.45+ga(wall/.18)*.67;
 vec3 st=seedling(current*6.9);
 vec2 center=(current*6.9-st.xy);
 vec2 leaf=rot(.53*center.x+center.y*.38)*st.xy*vec2(.89,1.56);
 float chlor=length(leaf);
 float height=sqrt(max(0.,1.-pow(chlor/.32,2.)));
 float spot=(1.-S(.245,.327,chlor))*S(.03,.113,wall);
 vec3 plast=mix(vec3(.024,.11,.03),vec3(.57,.86,.12),sat(.24+.52*height-leaf.y*1.7-leaf.x+.27*cyt-.21));
 plast*=.69+.42*granules+.16*sin(59.*leaf.y+leaf.x*4.);
 col=mix(col,plast,spot*(.37+.61*ga(wall/.42)));
 col+=vec3(.33,.53,.16)*ga((chlor-.31)/.036)*.66*S(.025,.116,wall);
 col+=vec3(.77,.95,.41)*ga(length(leaf+vec2(.11,.18))/.051)*spot*.77;
 col+=vec3(.33,.48,.29)*(.89*ed+.45*ga(wall/.011)+.39*ga((wall-.06)/.014));
 col+=vec3(.42,.72,.45)*S(.71,.95,granules)*S(.06,.12,wall);
 col*=.76+.45*fb(k*65.);
 return col;
}
// Moving suspension, built out of particles at different focal depths.
vec3 suspension(vec2 p,float density){
 vec3 lum=vec3(0.);
 for(int j=0;j<4;j++){
  if(j>1&&detail<.54)break;
  float z=float(j);
  vec2 q=p*(5.2+z*10.5)+vec2(.12+z*.075,-.24)*time+vec2(2.28,3.7)*z;
  q.y+=.36*sin(q.x*.64+time*.39);
  vec2 rand=hash(floor(q));
  float r=length(fract(q)-.5-.71*(rand-.5));
  float size=(.02+.126*rand.y)/(1.+.12*z);
  float bright=(.55+.32*cos(time*1.9+rand.y*21.))*S(.22,.89,rand.x);
  lum+=vec3(.47,.92,.81)*bright*(.48*ga(r/size)+.088*ga((r/size-.89)*5.));
 }
 return lum*density;
}
vec3 chloroplast(vec2 p,vec3 back){
 float distM=pow(10.,level+6.);
 vec2 x=rot(.32+.13*sin(time*.83))*p*distM/3.16;
 float focus=inAt(-5.62,-4.96);
 x+=.079*focus*vec2(cos(time*.49),sin(time*.83));
 x.y/=.59+.042*sin(time*.76);
 float f=fb(7.*x);
 float r=length(x)+.045*(f-.5);
 float rim=1.-S(.995,1.009,r);
 if(r>1.13)return back;
 float h=sqrt(max(0.,1.-r*r));
 vec3 N=vec3(x,h);
 float light=sat(dot(N,normalize(vec3(-.63,-.69,.33))));
 float micro=fb(x*110.+vec2(.35,.1)*time);
 vec2 a=x*vec2(5.05,3.22)+.12*vec2(fb(x*2.),fb(x*3.))-vec2(.06);
 vec2 cell=floor(a+.5);
 vec2 st=a-cell-.24*(hash(cell)-.5)*step(.2,length(cell));
 float edge=length(st*vec2(1.,1.37));
 float row=st.y+.072*sqrt(max(0.,1.-st.x*st.x*8.))+.024*st.x;
 float disk=1.-S(.28,.39,edge);
 float piles=.5+.5*cos(94.*row);
 vec3 core=mix(vec3(.023,.113,.056),vec3(.49,.77,.147),sat(.1+f*.67+.42*light+.23*micro));
 core*=.7+.34*h+.1*micro;
 float truss=ga(st.y/.057);
 core*=.94-.26*truss;
 core=mix(core,vec3(.24,.55,.055)*(.17+.66*piles+.27*micro+.31*light),disk);
 core+=vec3(.31,.44,.17)*(ga((edge-.35)*37.)*.46+S(.73,.87,micro));
 float clearcoat=pow(max(0.,dot(N,normalize(vec3(-.34,-.57,.78)))),19.);
 core+=vec3(.57,1.,.78)*(.34*clearcoat+.24*ga((r-.88)*17.)+.58*ga((r-.967)*100.)+.68*ga((r-.997)*153.));
 return mix(back,core,rim)+vec3(.13,.37,.22)*ga((r-.98)*18.);
}
vec3 granum(vec2 p,vec3 back){
 float scale=pow(10.,level+9.)/225.;
 vec2 x=rot(.24+.11*sin(.69*time))*p*scale;
 x+=vec2(.065*cos(.71*time),.077*sin(.83*time))*inAt(-6.76,-5.93);
 float tex=fb(61.*x+time*.14);
 float slope=.31+.107*sin(time*.86);
 float front=sqrt(max(.0,1.-x.x*x.x));
 float y=x.y-slope*front-.02*sin(4.*x.x+time*.83)-.018*(tex-.5);
 float row=16.3/225.;
 float layer=round(y/row);
 float Y=y-layer*row;
 float depth=length(vec2(x.x,(x.y+7.*row)/slope));
 float body=(1.-S(1.,1.01,abs(x.x)))*(1.-S(7.35,7.54,abs(y/row)));
 float light=sat(.57-.46*x.x+.39*front+.34*(tex-.61));
 float disk=ga((Y/row+.11)*3.53);
 float seam=ga((Y/row+.23)*11.);
 vec3 side=vec3(.42,.75,.126)*light*(.14+.77*disk+.25*tex)+vec3(.26,.37,.14)*seam*light;
 vec3 col=mix(back,side,body);
 vec3 cap=vec3(.32,.64,.063)*(.63+.58*tex)+vec3(.32,.39,.125)*S(.54,.78,tex);
 cap*=.91-x.x*.19;
 cap+=vec3(.54,.66,.22)*ga((depth-.968)*55.);
 return mix(col,cap,1.-S(.96,1.02,depth));
}
// Curved slices through paired membrane leaflets, in nm.
vec3 membrane(vec2 p,vec3 back){
 vec2 nm=rot(.19+.085*sin(.78*time))*p*pow(10.,level+9.);
 nm.y-=.56*sin(.32*nm.x+1.56*time)+.25*sin(.41*nm.x-.85*time);
 nm.x+=.33*sin(time*1.14+.085*nm.y);
 vec3 col=back;
 for(int j=0;j<2;j++){
  float nearPlane=float(j);
  vec2 v=nm+vec2(.32,.38)*(1.-nearPlane);
  float center=8.15*floor(.5+v.y/8.15);
  float side=sign(v.y-center);
  float idx=floor(v.x/.75+.5);
  float phi=idx*.92+2.4*time+side;
  float pos=abs(v.y-center)-.09*sin(phi)-.064*cos(phi*1.74);
  float dx=v.x-.75*idx-.075*sin(.64*phi);
  float bend=.062*sin(phi+3.*pos)+.084*sin(.41*phi+pos*1.7);
  float tail=abs(abs(dx-bend)-.117);
  float tailA=ga(tail/.084)*S(-.045,.26,pos)*(1.-S(1.53,1.73,pos));
  vec3 organic=mix(vec3(.26,.20,.097),vec3(.86,.61,.22),.47+.44*sin(4.8*pos+phi));
  col=mix(col,organic,tailA*(.23+.76*nearPlane));
  vec2 d=vec2(dx,pos-1.69)/.319;
  float r=length(d);
  float height=sqrt(max(0.,1.-r*r));
  vec3 N=vec3(d.x,d.y*side,height);
  float diffuse=max(0.,dot(N,vec3(-.44,-.66,.56)));
  vec3 surface=vec3(.03,.29,.247)*(.59+.45*height)+vec3(.34,.61,.54)*diffuse;
  surface+=vec3(.70,.96,.95)*(.42*ga((r-.91)*9.)+pow(sat(dot(N,vec3(-.27,-.43,.858))),28.));
  col=mix(col,surface,(1.-S(.89,1.04+(1.-nearPlane)*.29,r))*(.38+.62*nearPlane));
 }
 return col;
}
vec3 ball(vec2 p,vec3 center,float radius,vec3 paint,vec3 back,float focus){
 vec2 xy=(p-center.xy)/radius;
 float r=length(xy);
 if(r>1.65)return back;
 float z=sqrt(max(.0,1.-r*r));
 vec3 N=normalize(vec3(xy,z));
 float rel=dot(N,normalize(vec3(-.59,-.77,.58)));
 vec3 glow=vec3(.23,.65,1.)*ga((r-.99)*12.)*(.36+.42*N.x);
 vec3 color=paint*(.12+.22*z+.68*max(0.,rel));
 float spec=pow(sat(dot(N,normalize(vec3(-.42,-.51,.85)))),27.);
 color+=vec3(.85,.96,1.)*(.83*spec+.21*pow(sat(-rel),2.)+.09*pow(1.-z,3.))+glow;
 color+=vec3(.6,.86,1.)*ga((N.y+.51)*15.)*ga((N.x+.29)*2.4)*.42;
 return mix(back,color,(1.-S(.978-.33*focus,1.01+.53*focus,r))*(1.-.48*focus));
}
vec3 waterAt(vec2 p,vec3 back,vec2 offset,float angle,float pitch,float yaw,float focus){
 vec3 oxygen=vec3(offset,0.);
 vec3 a=vec3(-.7906,.61235,0.),b=vec3(.7906,.61235,0.);
 a.yz=rot(pitch)*a.yz;b.yz=rot(pitch)*b.yz;
 a.xz=rot(yaw)*a.xz;b.xz=rot(yaw)*b.xz;
 a.xy=rot(angle)*a.xy;b.xy=rot(angle)*b.xy;
 a+=oxygen;b+=oxygen;
 vec3 c=back;
 // Space-filling, overlapping surfaces. Bond center distances are in units of the OH length.
 vec3 snow=vec3(.92,.97,1.);
 // Frontmost sphere intersection, avoiding a depth-order pop when the molecule turns.
 float dzO=.816*.816-dot(p-oxygen.xy,p-oxygen.xy);
 float dzA=.492*.492-dot(p-a.xy,p-a.xy);
 float dzB=.492*.492-dot(p-b.xy,p-b.xy);
 float surfO=dzO>0.?sqrt(dzO):-10.;
 float surfA=a.z+sqrt(max(0.,dzA));
 float surfB=b.z+sqrt(max(0.,dzB));
 c=ball(p,oxygen,.816,vec3(1.,.197,.113),c,focus);
 vec3 aa=ball(p,a,.492,snow,c,focus);
 vec3 bb=ball(p,b,.492,snow,c,focus);
 c=mix(c,aa,S(-.025,.025,surfA-surfO));
 c=mix(c,bb,S(-.025,.025,surfB-surfO));
 return c;
}
vec3 water(vec2 p,vec3 back){
 float unit=pow(10.,level+12.)/95.8;
 vec2 k=p*unit;
 float shift=inAt(-9.07,-9.42);
 vec2 orbit=.21*vec2(sin(1.57*time),.65*cos(1.88*time));
 float turn=-.15+.38*sin(time*1.26);
 float pitch=.33*sin(.97*time),yaw=.48*sin(1.65*time);
 vec3 tip=vec3(.7906,.61235,0.);
 tip.yz=rot(pitch)*tip.yz;tip.xz=rot(yaw)*tip.xz;tip.xy=rot(turn)*tip.xy;
 vec2 center=mix(orbit-vec2(.0,.28),-tip.xy,shift);
 vec3 color=back;
 for(int j=0;j<2;j++){
  float plane=float(j);
  vec2 q=(k-center)*mix(1.76,1.,plane);
  if(j==0)q+=vec2(.94*time,-.45*time)+vec2(3.9,2.);
  q+=.31*vec2(sin(.86*q.x+time),cos(.76*q.y+time));
  vec2 id=floor(q/3.34+.5);
  vec2 rand=hash(id+plane*23.);
  vec2 D=q-3.34*id-.47*(rand-.5);
  if(j==1&&length(id)<.5)continue;
  float f=6.28*rand.y+.94*time;
  vec3 molecule=waterAt(D,color,vec2(0.),f,cos(f),sin(f*.76),.89-.46*plane);
  color=mix(color,molecule,(.25+.55*plane)*inAt(-9.26,-8.73));
 }
 color+=vec3(.07,.31,.57)*ga(length(k)*.53)*.44;
 return waterAt(k,color,center,turn,pitch,yaw,0.);
}
void main(){
 vec2 screen=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y);
 vec2 p=(screen-axis)/U;
 vec2 uv=(screen-.5*res)/max(res.x,res.y*1.6)*vec2(1.,1.6)+.5;
 float z=level;
 vec3 col=vec3(.004,.013,.031);
 if(z>4.04){
  float m=1.+.037*sin(.17*time)+.09*sin(.8*z);
  uv=rot(.042*sin(time*.183)+.043*cos(.54*z))*(uv-.5)+.5+vec2(.028*sin(time*.18+.13*z),.018*cos(time*.217));
  col=texture(sky,(uv-.5)*(.79/m)+.5).rgb;
  col*=1.29-.97*S(14.,22.,z);
  if(z>14.2){
   float st=inAt(14.2,16.0)*inAt(21.65,20.28);
   vec2 fog=p*2.05+vec2(z*.27,.022*time);
   float lanes=fb(fog*4.+fb(fog*4.-time*.022));
   float veil=pow(sat(1.45*(lanes-.17)),3.)*S(.23,.71,fb(fog*19.));
   col+=vec3(.13,.24,.42)*st*veil;
  }
  if(z<10.28)col=globe(p,col);
  if(z>19.58&&z<22.47)col+=galacticLight(p);
 }
 if(z<=5.30&&z>2.8){
  vec2 travel=p+.026*vec2(sin(.51*time),cos(.35*time));
  vec2 coord=.5+travel*pow(10.,z)/vec2(24000.,36000.);
  float edge=max(abs(coord.x-.5),abs(coord.y-.5));
  vec3 land=texture(valley,coord).rgb;
  float f=inAt(5.30,4.05)*(1.-S(.23,.5,edge));
  col=mix(col,mix(vec3(.056,.158,.129),land,1.-S(.44,.50,edge)),f);
 }
 if(z<3.80&&z> -1.1)col=mix(col,canopy(p),inAt(3.8,2.84));
 if(z<6.68&&z>-.37){
  float broad=inAt(6.68,5.95)*inAt(-.37,1.1);
  vec2 layers=p*2.1+vec2(-.058,.028)*time+vec2(.076,.31)*level;
  float detailCloud=fb(3.*layers+fb(layers*1.7-time*.034));
  float fine=fb(17.*layers-vec2(.16,.06)*time);
  float fog=S(.51,.805,.75*detailCloud+.25*fine);
  float shadeCloud=fb(3.*layers-.44+fb(layers*1.7-time*.034));
  col*=1.-.41*broad*S(.49,.76,shadeCloud);
  col=mix(col,vec3(.79,.87,.95)*(.68+.45*fine),broad*fog*(.31+.27*inAt(2.,5.))*(.6+.4*S(.0,.25,length(p))));
 }
 if(z<1.24&&z>-3.94){
  float a=inAt(1.24,.31);
  vec3 back=woodland(p,col*.64);
  if(z>-.51)back=mix(back,leafAt(p,back,1.),inAt(-.51,.02));
  if(z<.5&&z>-1.13){
   float phase=hash(vec2(0.)).y*6.283;
   float wind=(.57*sin(1.43*time+phase)+.24*sin(2.17*time+phase)+.28*sin(.7*time+phase))*inAt(-1.66,-.62);
   vec2 a=rot(.69+.21*wind)*p*pow(10.,z)/.12;
   float hinge=.025*sin(-.5*6.1)+.0065*wind-.018*cos(-.5*5.+2.2*wind)*sin(.28+.28*wind);
   float stem=a.y+.065*wind+hinge+.106*pow(max(0.,-a.x-.48),1.5);
   float thick=.008+.009*max(0.,-a.x-.59);
   float m=(1.-S(.7,1.4,abs(stem)/thick))*S(.435,.487,-a.x)*inAt(.5,-.26);
   back=mix(back,mix(vec3(.136,.13,.04),vec3(.58,.64,.18),S(1.,-.6,stem/thick)),m);
  }
  vec3 leaf=leafAt(p,back,0.);
  col=mix(col,leaf,a);
  col+=vec3(.98,.77,.27)*.13*inAt(.97,-.4)*inAt(-1.46,-.6)*ga(length(p+vec2(.17+.12*sin(time*.73),.21))*6.);
 }
 if(z< -2.85&&z> -5.68)col=mix(col,tissue(p),inAt(-2.85,-3.66));
 if(z< -4.20){
  vec2 g=p*pow(10.,clamp(z+5.,-1.,1.));
  float ff=fb(3.*g+.23*vec2(sin(time*.11),cos(time*.103)));
  float a=inAt(-4.2,-4.87);
  vec3 far=mix(vec3(.005,.036,.042),vec3(.026,.20,.151),ff*ga(length(g)));
  far=mix(far,vec3(.004,.014,.043)+vec3(.029,.092,.17)*ff*ga(length(p)*3.9),inAt(-6.9,-8.8));
  far+=vec3(.016,.18,.103)*ga(length(p+vec2(.16,.11))/.33)*inAt(-9.,-6.75);
  col=mix(col,far,a);
  if(z>-5.94)col=mix(col,chloroplast(p,col),inAt(-4.2,-4.8)*inAt(-5.94,-5.07));
  if(z<-5.04&&z>-7.29)col=mix(col,granum(p,col),inAt(-5.04,-5.73)*inAt(-7.29,-6.49));
  if(z<-6.47&&z>-8.95)col=mix(col,membrane(p,col),inAt(-6.47,-7.25)*inAt(-8.95,-8.07));
  if(z<-8.23&&z>-9.45)col=mix(col,water(p,col),inAt(-8.23,-8.89)*inAt(-9.45,-9.15));
  if(z>-9.65)col+=suspension(p,.39)*a*inAt(-9.65,-9.04);
 }
 if(z< -9.2){
  vec2 u=p*pow(10.,z+10.)/0.529177;
  float r=length(u);
  col+=vec3(.057,.36,.70)*exp(-1.48*r)*inAt(-9.20,-9.45)*inAt(-11.89,-10.34);
  float d=length(p)*pow(10.,z+15.)/.84075;
  if(z<-10.54&&z>-14.4){
   // Soft finite-aperture locator, not a particle boundary.
   float lock=inAt(-10.54,-11.57)*inAt(-14.4,-13.53);
   float R=length(p);
   col+=lock*vec3(.31,.086,.017)*(.8+.22*sin(time*1.8))*exp(-R*51.);
   col+=lock*vec3(.23,.066,.017)*ga(p.y*440.)*ga(p.x*13.);
  }
  if(d<7.){
   float f=fb(p*pow(10.,z+15.)*3.1+vec2(time*.18,.15*time));
   float fact=.59+.19*f;
   col+=vec3(1.,.38,.15)*exp(-1.5*d*d)*fact+vec3(1.,.81,.53)*exp(-3.5*d*d)*fact+
    vec3(.22,.067,.036)*exp(-d*.83);
  }
 }
 frag=vec4(max(col,vec3(0.)),1.);
}
