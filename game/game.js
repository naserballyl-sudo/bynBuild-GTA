const T=THREE,D=document,LA=24.7625,LO=46.6405,KX=111320*Math.cos(LA*Math.PI/180),KZ=110540;
D.body.innerHTML=`<style>body{overflow:hidden;font-family:sans-serif;user-select:none;touch-action:none}
canvas{display:block}button{background:#000a;color:#fff;border:1px solid #c9a86a;border-radius:12px;padding:8px 12px;font-size:14px;touch-action:none}
.b{position:fixed;display:flex;gap:8px}.k{width:64px;height:64px;font-size:24px}
#hud{position:fixed;top:8px;left:8px;background:#000a;padding:6px 10px;border-radius:12px;white-space:pre-line;font-size:13px}
#mini{position:fixed;top:56px;right:8px;width:130px;height:130px;border:2px solid #c9a86a;border-radius:12px}
#mini.big{left:10%;right:10%;top:10%;width:80%;height:80%;z-index:3}
#mats{position:fixed;inset:10%;background:#000e;overflow:auto;padding:12px;display:none;z-index:4;font-size:14px}</style>
<div id="hud"></div><div class="b" style="top:8px;right:8px"><button id="door">ركوب</button><button id="mb">المواد</button><button id="night">ليل/نهار</button><button id="q">الجودة</button><button id="up">تحديث</button><button id="rl">إعادة التحميل</button></div>
<canvas id="mini" width="600" height="400"></canvas><div class="b" id="zb" style="bottom:90px;right:8px"><button id="zi">＋</button><button id="zo">－</button></div><div id="mats"></div>
<div class="b" dir="ltr" style="bottom:12px;left:12px"><button class="k" data-k="l">◀</button><button class="k" data-k="r">▶</button></div>
<div class="b" dir="ltr" style="bottom:12px;right:12px"><button class="k" data-k="b">▼</button><button class="k" data-k="f">▲</button></div>`;
const $=i=>D.getElementById(i);
const R=new T.WebGLRenderer({antialias:true});D.body.prepend(R.domElement);
const sc=new T.Scene(),cam=new T.PerspectiveCamera(65,1,.5,900);
const hemi=new T.HemisphereLight(0xdcecff,0x8a7a60,.8),sun=new T.DirectionalLight(0xfff0d0,.8);sun.position.set(200,300,100);sc.add(hemi,sun);
const M={};for(const k in MAT){const m=MAT[k];M[k]=new T.MeshStandardMaterial({color:m.color,roughness:m.rough,metalness:m.metal*.6,side:T.DoubleSide})}
let night=false,qi=1;
function sky(){const c=night?0x0b1026:0xbfd3e6;sc.background=new T.Color(c);sc.fog=new T.Fog(c,250,800);hemi.intensity=night?.3:.8;sun.intensity=night?.1:.8;M.glass.emissive.set(night?0x554422:0)}
function size(){R.setPixelRatio(Math.min(devicePixelRatio,2)*[.5,.75,1][qi]);R.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()}
onresize=size;size();sky();
function flat(pts,m,y){const s=new T.Shape(pts.map(p=>new T.Vector2(p[0],-p[1])));const o=new T.Mesh(new T.ShapeGeometry(s),M[m]);o.rotation.x=-Math.PI/2;o.position.y=y;sc.add(o)}
const ground=new T.Mesh(new T.PlaneGeometry(3000,3000),M.sand);ground.rotation.x=-Math.PI/2;sc.add(ground);
const builds=[],areas=[],segs=[],grid={},rv=[];
function road(a,b,w){const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1,nx=-dz/l*w/2,nz=dx/l*w/2;
const p=[[a[0]+nx,a[1]+nz],[a[0]-nx,a[1]-nz],[b[0]+nx,b[1]+nz],[b[0]-nx,b[1]-nz]];
for(const i of[0,1,2,2,1,3])rv.push(p[i][0],.15,p[i][1]);
const s={a,b,w};segs.push(s);for(let i=0;i<=l/20+1;i++){const t=Math.min(1,i*20/l),k=Math.floor((a[0]+dx*t)/50)+','+Math.floor((a[1]+dz*t)/50);(grid[k]=grid[k]||new Set).add(s)}}
for(const e of(CITY?CITY.elements:[])){if(!e.geometry)continue;const p=e.geometry.map(g=>[(g.lon-LO)*KX,-(g.lat-LA)*KZ]),t=e.tags||{};
if(t.building&&p.length>3){const h=Math.min(385,parseFloat(t.height)||(+t['building:levels']||4)*3.5),m=h>30?'glass':'concrete';
const g=new T.ExtrudeGeometry(new T.Shape(p.map(v=>new T.Vector2(v[0],-v[1]))),{depth:h,bevelEnabled:false});g.rotateX(-Math.PI/2);
const o=new T.Mesh(g,M[m]);sc.add(o);builds.push({p,m,o,h,x:p[0][0],z:p[0][1]})}
else if(t.highway){const w=/motorway|trunk|primary/.test(t.highway)?16:/secondary|tertiary/.test(t.highway)?11:/foot|path|steps|cycle|pedestrian/.test(t.highway)?3:7;for(let i=1;i<p.length;i++)road(p[i-1],p[i],w)}
else if((t.leisure||t.natural)&&p.length>3){const m=t.natural?'water':'grass';areas.push({p,m});flat(p,m,m=='water'?.1:.05)}}
if(!CITY)road([0,-400],[0,400],16);
const rg=new T.BufferGeometry();rg.setAttribute('position',new T.Float32BufferAttribute(rv,3));rg.computeVertexNormals();sc.add(new T.Mesh(rg,M.asphalt));
const inside=(x,z,p)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>z)!=(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
function surface(x,z){const gx=Math.floor(x/50),gz=Math.floor(z/50);for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const s of grid[(gx+i)+','+(gz+j)]||[]){const dx=s.b[0]-s.a[0],dz=s.b[1]-s.a[1],t=Math.max(0,Math.min(1,((x-s.a[0])*dx+(z-s.a[1])*dz)/(dx*dx+dz*dz||1)));if(Math.hypot(x-s.a[0]-dx*t,z-s.a[1]-dz*t)<s.w/2)return'asphalt'}
const a=areas.find(a=>inside(x,z,a.p));return a?a.m:'sand'}
const hit=(x,z)=>builds.find(b=>inside(x,z,b.p));
function part(g,geo,m,x,y,z){const o=new T.Mesh(geo,M[m]||m);o.position.set(x,y,z);g.add(o);return o}
const car=new T.Group(),wheels=[];
function profile(pts,w,m){const g=new T.ExtrudeGeometry(new T.Shape(pts.map(p=>new T.Vector2(...p))),{depth:w,bevelSize:.1,bevelThickness:.1,bevelSegments:3});g.translate(0,0,-w/2);g.rotateY(-Math.PI/2);part(car,g,m,0,0,0)}
profile([[-2.2,.4],[2.2,.4],[2.35,.6],[1.2,.9],[.6,1],[-1.6,1.05],[-2.25,.95]],1.8,'paint');
profile([[-1.4,1.03],[.9,.95],[0,1.4],[-.7,1.42]],1.45,'glass');
for(const x of[-.95,.95])for(const z of[-1.4,1.45]){const w=new T.Group();w.position.set(x,.42,z);car.add(w);wheels.push(w);part(w,new T.CylinderGeometry(.42,.42,.3,20),'rubber',0,0,0).rotation.z=Math.PI/2;part(w,new T.BoxGeometry(.32,.5,.08),'metal',0,0,0)}
const man=new T.Group(),white=new T.MeshStandardMaterial({color:0xf4f4f0}),skin=new T.MeshStandardMaterial({color:0xb9825a}),red=new T.MeshStandardMaterial({color:0xb02a2a});
part(man,new T.CylinderGeometry(.22,.4,1.3,12),white,0,.7,0);part(man,new T.SphereGeometry(.2,12,10),skin,0,1.55,0);part(man,new T.SphereGeometry(.23,12,8,0,7,0,1.4),red,0,1.62,0);
const arms=[-.32,.32].map(x=>part(man,new T.CylinderGeometry(.06,.06,.7,8),white,x,1,0));
sc.add(car,man);
let sp=[0,0],best=1e9;for(const s of segs){const d=Math.hypot(...s.a);if(s.w>=7&&d<best){best=d;sp=s.a}}
car.position.set(sp[0],0,sp[1]);man.position.set(sp[0]+2.5,0,sp[1]);
let drive=false,v=0,h=0,mh=0,hp=100,zoom=.5,msg='',last=performance.now(),walk=0,frame=0;
const K={};for(const b of D.querySelectorAll('[data-k]')){b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);K[b.dataset.k]=1};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>K[b.dataset.k]=0}
$('door').onclick=()=>{if(drive){for(const s of[1,-1]){const x=car.position.x+Math.cos(h)*2.2*s,z=car.position.z-Math.sin(h)*2.2*s;if(!hit(x,z)){man.position.set(x,0,z);drive=false;v=0;break}}}else if(man.position.distanceTo(car.position)<5)drive=true;else msg='اقترب من السيارة';man.visible=!drive;$('door').textContent=drive?'نزول':'ركوب'};
$('night').onclick=()=>{night=!night;sky()};$('q').onclick=()=>{qi=(qi+1)%3;size();msg='الجودة: '+['منخفضة','متوسطة','عالية'][qi]};
$('up').onclick=()=>App.postMessage('update');$('rl').onclick=()=>App.postMessage('reload');
$('mats').innerHTML='<b>خصائص المواد (المس للإغلاق)</b>'+Object.values(MAT).map(m=>`<p><b style="color:${m.color=='#101010'?'#aaa':m.color}">■ ${m.name}</b>: تماسك ${m.grip} · مقاومة ${m.drag} · ارتداد ${m.bounce} · ضرر ${m.damage} · خشونة ${m.rough} · معدنية ${m.metal}</p>`).join('');
$('mb').onclick=()=>$('mats').style.display='block';$('mats').onclick=()=>$('mats').style.display='none';
$('mini').onclick=()=>$('mini').classList.toggle('big');$('zi').onclick=()=>zoom=Math.min(3,zoom*1.5);$('zo').onclick=()=>zoom=Math.max(.1,zoom/1.5);
function map(){const c=$('mini'),W=c.width=c.clientWidth,H=c.height=c.clientHeight,g=c.getContext('2d'),p=(drive?car:man).position,X=x=>W/2+(x-p.x)*zoom,Z=z=>H/2+(z-p.z)*zoom;
g.fillStyle=MAT.sand.color;g.fillRect(0,0,W,H);for(const a of[...areas,...builds]){g.fillStyle=MAT[a.m].color;g.beginPath();a.p.forEach(q=>g.lineTo(X(q[0]),Z(q[1])));g.fill()}
g.strokeStyle=MAT.asphalt.color;for(const s of segs){g.lineWidth=Math.max(1,s.w*zoom);g.beginPath();g.moveTo(X(s.a[0]),Z(s.a[1]));g.lineTo(X(s.b[0]),Z(s.b[1]));g.stroke()}
for(const[o,col]of[[car,'#f00'],[man,'#fff']])if(o.visible){g.fillStyle=col;g.beginPath();g.arc(X(o.position.x),Z(o.position.z),5,0,7);g.fill()}}
function loop(now){requestAnimationFrame(loop);const dt=Math.min(.05,(now-last)/1000);last=now;const gas=(K.f||0)-(K.b||0),turn=(K.l||0)-(K.r||0),o=drive?car:man,m=MAT[surface(o.position.x,o.position.z)];
if(drive){v+=gas*18*m.grip*(hp>0?1:.25)*dt;v-=v*m.drag*.4*dt;v=Math.max(-12,Math.min(55,v));h+=turn*Math.max(-1,Math.min(1,v/8))*1.7*m.grip*dt;
const x=car.position.x+Math.sin(h)*v*dt,z=car.position.z+Math.cos(h)*v*dt,f=v<0?-2.3:2.3,b=hit(x+Math.sin(h)*f,z+Math.cos(h)*f);
if(b){const n=MAT[b.m];hp=Math.max(0,hp-Math.abs(v)*n.damage*.4);v*=-n.bounce;msg='اصطدام: '+n.name}else{car.position.x=x;car.position.z=z}
car.rotation.y=h;wheels.forEach(w=>w.rotation.x+=v*dt/.42)}
else{mh+=turn*2.5*dt;const s=gas*5*Math.max(.5,m.grip),x=man.position.x+Math.sin(mh)*s*dt,z=man.position.z+Math.cos(mh)*s*dt;if(!hit(x,z)){man.position.x=x;man.position.z=z}man.rotation.y=mh;walk+=Math.abs(s)*dt*2;arms.forEach((a,i)=>a.rotation.x=gas?Math.sin(walk+i*Math.PI)*.7:0)}
const a=drive?h:mh,dist=drive?10:6;cam.position.lerp(new T.Vector3(o.position.x-Math.sin(a)*dist,drive?4:3,o.position.z-Math.cos(a)*dist),Math.min(1,dt*6));cam.lookAt(o.position.x,1.5,o.position.z);
if(frame++%10==0){for(const b of builds)b.o.visible=b.h>60||Math.hypot(b.x-o.position.x,b.z-o.position.z)<450;map();
$('hud').textContent=(drive?Math.round(Math.abs(v)*3.6)+' كم/س · سلامة '+Math.round(hp)+'%':'سيرًا على الأقدام')+'\nالأرضية: '+m.name+(CITY?'\n© OpenStreetMap':'\nلا يوجد إنترنت: حلبة تجربة، اضغط إعادة التحميل')+(msg?'\n'+msg:'')}
if(frame%180==0)msg='';R.render(sc,cam)}
requestAnimationFrame(loop);
