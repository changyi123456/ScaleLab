function $(id){return document.getElementById(id)}
const clamp=(x,l=0,h=1)=>Math.min(h,Math.max(l,x)),mix=(a,b,u)=>a+(b-a)*u;
const smooth=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)};
const LY=9.46073047258e15,AU=149597870700,A0=5.29177210544e-11,RP=8.4075e-16;
const refs={
 univ:['英國公開大學 · 可觀測宇宙','https://www.open.edu/openlearn/mod/oucontent/view.php?id=72547&section=2.1'],
 web:['NASA · 宇宙網','https://science.nasa.gov/mission/hubble/science/science-highlights/mapping-the-cosmic-web/'],
 mw:['NASA · 銀河系尺度','https://science.nasa.gov/universe/exoplanets/our-milky-way-galaxy-how-big-is-space/'],
 and:['NASA · 仙女座星系','https://science.nasa.gov/asset/hubble/compass-and-scale-image-for-portion-of-andromeda-galaxy-and-star-clusters/'],
 proxima:['NASA · 最近的恆星與光年','https://imagine.gsfc.nasa.gov/features/cosmic/nearest_star_info.html'],
 solar:['NASA · 太陽系','https://science.nasa.gov/solar-system/solar-system-facts/'],
 planets:['NASA · 行星大小與距離','https://science.nasa.gov/solar-system/planets/planet-sizes-and-locations-in-our-solar-system/'],
 earth:['NASA · 地球與月球數據','https://science.nasa.gov/moon/by-the-numbers/'],
 blue:['NASA · Blue Marble 地形與海深','https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography-bathymetry/'],
 cloud:['NASA · 全球雲層合成','https://science.nasa.gov/earth/earth-observatory/the-blue-marble-true-color-global-imagery-at-1km-resolution/'],
 night:['NASA · Black Marble 夜間燈光','https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/'],
 island:['NASA NTRS · 臺灣地理尺度','https://ntrs.nasa.gov/citations/19770023633'],
 valley:['NASA · 臺灣中部山區影像','https://science.nasa.gov/earth/earth-observatory/landslide-scars-in-taiwan-50936/'],
 cell:['Harvard BioNumbers · 植物細胞','https://bionumbers.hms.harvard.edu/bionumber.aspx?id=108685'],
 green:['Scientific Reports · 葉綠體大小','https://www.nature.com/articles/srep03768'],
 granum:['Harvard BioNumbers · 基粒直徑','https://bionumbers.hms.harvard.edu/bionumber.aspx?id=107014&ver=1'],
 membrane:['PMC · 葉綠體結構與膜厚','https://pmc.ncbi.nlm.nih.gov/articles/PMC4075315/'],
 water:['NIST CCCBDB · 水分子幾何','https://cccbdb.nist.gov/expgeom2x.asp?casno=7732185'],
 bohr:['NIST CODATA · 波耳半徑','https://physics.nist.gov/cgi-bin/cuu/Value?bohrrada0'],
 hydrogen:['Georgia State University · 氫原子徑向機率','https://www.hyperphysics.phy-astr.gsu.edu/hbase/quantum/hydwf.html'],
 proton:['NIST CODATA · 質子電荷半徑','https://physics.nist.gov/cgi-bin/cuu/Value?rp']
};
// Reference view width, caption, model interpretation and source keys.
const scenes=[
[2.55e27,'可觀測宇宙','OBSERVABLE UNIVERSE','直徑約 930 億光年','外圓表示今天可觀測範圍的截面，沒有代表整個宇宙的邊界。光在傳播期間空間也在膨脹。圖中亮點與絲狀分布為結構示意。','univ web'],
[1.4e25,'宇宙網','COSMIC WEB','星系沿絲狀結構聚集','宇宙中的物質分布有緻密的交會區，也有稀疏的大空洞。這裡用多層粒子取樣呈現大尺度分布，不對應特定的巡天區域。','web'],
[9e22,'本星系群','LOCAL GROUP','仙女座星系距離約 250 萬光年','銀河系和仙女座星系屬於同一個星系群。圖中兩個中心的間距依此距離繪製，個別星系的亮度及傾角為示意。','and mw'],
[2.96e21,'銀河系','MILKY WAY','星盤直徑約 10 萬光年','視角從星盤上方逐漸移向太陽所在區域。旋臂是統計示意，粒子代表許多恆星，無法逐一數出真實恆星數量。','mw'],
[1e19,'銀河星野','STAR FIELD','一光年約 9.46 兆公里','光年是長度單位。每放大十倍，原來一光年的間距在畫面上會變成十倍長。星野取樣用來表現空間深度。','proxima'],
[2.3e17,'鄰近恆星','NEARBY STARS','比鄰星距太陽約 4.25 光年','比鄰星與太陽的間距依距離繪製。恆星的發光斑經過放大，便於辨認。位置方向為示意。','proxima'],
[7.5e16,'歐特雲','OORT CLOUD','外緣估計可達 10 萬天文單位','天文單位近似日地平均距離。此處畫出從約 2,000 到 100,000 天文單位的假想冰體殼層，分布與內外界仍有不確定性。','solar'],
[2.68e13,'太陽系','SOLAR SYSTEM','海王星軌道半徑約 30 天文單位','軌道按平均距離簡化為同心圓。行星依圓軌道的克卜勒第三定律加速運動，初始位置為示例，沒有對應特定日期。行星光點、太陽光暈及小行星帶的塵點放大以便看見。','planets solar'],
[6e11,'地球軌道','EARTH ORBIT','日地平均距離約 1.5 億公里','視角沿日地連線轉移到地球。軌道間距依比例顯示，光點大小為識別標記。','planets'],
[1.55e9,'地月系','EARTH & MOON','平均中心距離 384,400 公里','兩個天體間的間距以中心為準，模型採追蹤地球的移動視角，月球直徑約 3,475 公里。小於辨識極限時以光點標記天體位置。','earth'],
[3.02e7,'地球','EARTH','平均直徑約 12,742 公里','用 6,371 公里的平均半徑建立球體。地表採 NASA 2004 年 7 月的合成影像，搭配不同時期的雲層與夜光。視角繞行、日照和高低雲層的速度經過加速，雲影為模擬效果。比例尺以視野中心所在的投影平面計算。','earth blue cloud night'],
[1.06e6,'臺灣','TAIWAN','本島南北長約 394 公里','視角對準臺灣中部。NASA 地貌底圖由多張衛星影像合成，沿岸藍色深淺包含海深資訊。','island blue'],
[2.05e4,'中央山區','MOUNTAIN FOREST','臺灣中部 · 衛星影像','切換至 NASA EO-1 於 2010 年 12 月 17 日拍攝的中部山林。裁切範圍以約略地面尺度展示，並未精確套合上一幅地圖，也不適合用來量測地界。','valley'],
[480,'森林冠層','FOREST CANOPY','樹冠寬度示例約 8 公尺','樹冠的大小取決於樹種、樹齡及環境。這裡改用形狀與高度各異的樹冠模型，從林地放大到枝梢。','valley'],
[5.5,'枝葉','FOLIAGE','葉長示例約 12 公分','這段使用合成的枝葉模型，重點是比較公尺與公分的差異。縮放時請留意比例尺同步改變。',''],
[.30,'一片葉子','LEAF','葉長示例 12 公分','葉片大小是教學示例。風吹時葉柄和葉面傾角改變，投影長度會略有不同。葉脈延伸至葉肉組織，送入水分並運輸光合作用的產物。','cell green'],
[.003,'葉脈','LEAF VEINS','一毫米等於 1,000 微米','細小葉脈在葉面交織。往內觀察時會轉到葉肉細胞切面的示意模型，細胞排列、色彩與深度經過簡化。','cell'],
[1.42e-4,'植物細胞','PLANT CELL','典型大小約 10 至 100 微米','葉肉細胞切面以約 50 微米作示例。相鄰細胞之間有細胞壁，綠色橢圓體表示葉綠體。胞質流動以加速示意呈現。不同組織的大小和排列差異很大。','cell green'],
[1.65e-5,'葉綠體','CHLOROPLAST','常見大小約 5 至 10 微米','鏡頭轉向單一葉綠體的剖面。裡面的類囊體膜可堆疊成基粒，外形、膜的配色和密度是教學示意。','green granum'],
[1.5e-6,'基粒','GRANUM','直徑約 300 至 600 奈米','放大一組堆疊的類囊體。模型採用約 450 奈米的盤片直徑，圖示堆疊數量僅為示例。','granum membrane'],
[4.3e-8,'類囊體膜','THYLAKOID MEMBRANE','脂質雙層厚度約 4 奈米','圖示為類囊體的局部切面，雙層脂質旁有水分子。厚度取自阿拉伯芥的代表值，省略膜蛋白與其他複雜結構。','membrane'],
[8.25e-10,'水分子','WATER MOLECULE','氧氫鍵長約 95.8 皮米','紅色代表氧，白色代表氫。各球表面為示意，轉動時畫面上的投影距離會改變。氧氫鍵長與約 104.48° 的夾角採氣相平衡幾何。球的半徑與顏色是辨識符號。接下來切換到孤立氫原子模型。','water'],
[3.42e-10,'氫原子','HYDROGEN ATOM','波耳半徑約 52.9 皮米','忽略有限核質量的修正，在氫原子 1s 基態中，徑向機率分布在波耳半徑附近最高。光點是同一電子位置的多次取樣。動畫用不同權重顯示這些樣本，基態的機率密度不隨時間變化。','bohr hydrogen'],
[1e-12,'原子內部','INSIDE HYDROGEN','一皮米等於 1,000 飛米','中心定位線指示質子的位置。電子雲逐漸淡去以顯示核區。虛線圈以核中心為圓心，標出不同距離。機率由氫原子 1s 波函數積分到標示半徑，採用固定點核的近似。','hydrogen proton'],
[4.8e-15,'氫原子核','PROTON','電荷均方根半徑約 0.841 飛米','普通氫的原子核只有一個質子。虛線半徑對應 CODATA 2022 的電荷均方根半徑 0.84075 飛米。光點是依此半徑取樣的三維高斯分布示例，用於呈現尺度。亮度變化表示重新取樣，不能用來推斷質子的實際電荷分布、內部運動或光色。質子沒有硬球表面。','proton']
].map(([width,zh,en,fact,detail,links])=>({width,l:Math.log10(width),zh,en,fact,detail,links:links.split(' ').filter(Boolean)}));
const MAX=scenes[0].l,MIN=scenes.at(-1).l,stops=[0,3,7,10,15,17,22,24];
const edges=[26.52,23.65,22.19,20.28,17.85,16.98,14.19,12.29,10.18,8.13,6.38,5.20,3.35,1.50,-.08,-1.76,-3.45,-4.46,-5.31,-6.53,-8.47,-9.31,-10.57,-13.47];
function at(l){const i=edges.findIndex(x=>l>=x);return i<0?scenes.length-1:i}
const numberFormat=new Intl.NumberFormat('en-US',{maximumSignificantDigits:3});
function fmt(n){return numberFormat.format(n)}
function sci(num){let exp=Math.floor(Math.log10(num)),mant=+(num/10**exp).toPrecision(3);
 if(mant>=10){mant=1;exp++}
 return mant.toFixed(2)+' × 10<sup>'+String(exp).replace('-','−')+'</sup> m'}
function unit(d){
 if(d>=1e8*LY)return fmt(d/LY/1e8)+' 億光年';
 if(d>=1e4*LY)return fmt(d/LY/1e4)+' 萬光年';
 if(d>=.1*LY)return fmt(d/LY)+' 光年';
 if(d>=AU*.2)return fmt(d/AU)+' AU';
 const table=[[1e3,'km'],[1,'m'],[1e-2,'cm'],[1e-3,'mm'],[1e-6,'µm'],[1e-9,'nm'],[1e-12,'pm'],[1e-15,'fm']];
 const [f,s]=table.find(([f])=>d>=f*.999999)||table.at(-1);return fmt(d/f)+' '+s
}
function metric(width,pixels,wanted){
 const goal=width*wanted/pixels;
 const basis=goal>=LY*.2?LY:goal>AU*.2?AU:1;
 const decade=basis*10**Math.floor(Math.log10(goal/basis));
 const n=[1,2,5,10].reduce((a,b)=>Math.abs(Math.log(goal/(a*decade)))<Math.abs(Math.log(goal/(b*decade)))?a:b);
 return {distance:n*decade,px:n*decade/width*pixels};
}
