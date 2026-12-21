import {survey} from './camp-map.js'
import {boatTrip} from './ride.js'
import {skiff,floatHull} from './boats.js'
import {multiplayer} from './multiplayer.js'
import {canopy,equipment as campGear} from './camp-art.js'
import {intensity} from './survival.js'
import {outerwear} from './outfit.js'
import {seatedTake} from './motion.js'
import {lakeTake} from './likeness.js'
import {skillet} from './skillet.js'
import {trailReady} from './atelier.js'
import {focusPass} from './focus.js'
import {laika,laikaReady} from './laika.js'
import {pose,handle,stroke,boatGesture,campGesture} from './motion.js'
import {clone as copyRig} from 'three/addons/utils/SkeletonUtils.js'
import {illustrated,expression,castReady,boatTake} from './likeness.js'
import {plan as campPlan} from './camp-map.js'
import {album} from './album.js'
import {wildUI} from './wild-ui.js'
import {olympiad} from './olympiad.js'
import {Skipping,skippingScene} from './skipping.js'
import {Tournament} from './tournament.js'
import {makeActor} from './actors.js'
import {conversation} from './conversation.js'
import {routine,recollect,traits,campWalk,fieldTrips,schedule,jobName,banter} from './camp.js'
import {paddleGame,paddleTick,paddleScene} from './paddle.js'
import {suspension,chain,safeLoad} from './adventures.js'
import {fishingScene} from './boat.js'
import {collection,keepsakes,postcard} from './journal.js'
import {underwater,fishModel,fishReady,fishLength} from './underwater.js'
import {fishingUI} from './spinner-ui.js'
import {waters,lures,fishingBook} from './spinning.js'
import {campGames} from './activities.js'
import {voiced,samples,quiet,say,line as recorded,take as clipFor,syllable as lipSync,listen} from './voices.js'
import {stories,evening,detours,greetings,personal,tableTalk,nightA,reports,onTheWay} from './stories.js'
import {atmosphere} from './atmosphere.js'
import {surroundings} from './sound.js'
import * as T from 'three'
import {shoreHeight,forestFloor,growBanks} from './terrain.js'
import {plantForest} from './forest.js'
import sounds from './audio.json'
const $=s=>document.querySelector(s),pi=Math.PI,TA=pi*2,{sin,cos,hypot,min,max,abs,sqrt}=Math,cl=(a,l,h)=>max(l,min(h,a)),lerp=(a,b,k)=>a+(b-a)*k,V=T.Vector3,C=T.Color
let seed=31412
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),pick=a=>a[Math.floor(rand()*a.length)]
const touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0
const canvas=$('#view'),scene=new T.Scene(),camera=new T.PerspectiveCamera(56,1,.08,3200)
let renderer
try{renderer=new T.WebGLRenderer({canvas,antialias:!touch,powerPreference:'high-performance'})}catch(e){$('#panel').innerHTML='<h2>Не удалось включить 3D</h2>Открой файл в браузере с поддержкой WebGL 2 и аппаратным ускорением.';throw e}
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
let reduced=false,high=false
function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setPixelRatio(min(devicePixelRatio,reduced?1:high?2:touch?1.15:1.55,Math.sqrt((reduced?990000:high?4200000:2350000)/(innerWidth*innerHeight))));renderer.setSize(innerWidth,innerHeight,false)}
resize();addEventListener('resize',resize)
const sun=new T.DirectionalLight(0xffedc2,2.4),hemi=new T.HemisphereLight(0xfffaff,0x849571,1.63)
scene.add(sun,sun.target,hemi)
sun.castShadow=true;sun.shadow.mapSize.setScalar(touch?1024:2048)
Object.assign(sun.shadow.camera,{left:-28,right:28,top:28,bottom:-28,near:1,far:155})
sun.shadow.bias=-.00032;sun.shadow.normalBias=.036
scene.fog=new T.FogExp2(0xc0dfdd,.00097)
const weather=atmosphere(scene,touch,sun,hemi)
const {sky,waterMat}=weather
const group=(root=scene)=>{const a=new T.Group();root.add(a);return a}
const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.93,flatShading:true,side:T.DoubleSide})
const unlit=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
const boxg=new T.BoxGeometry(),icos=new T.DodecahedronGeometry(1,0),geos={},tmp=new T.Matrix4(),rot=new T.Quaternion(),vert=new V(),col=new C()
let pos=[],cols=[]
function tri(a,b,c,color){col.set(color);pos.push(...a,...b,...c);for(let i=0;i<3;i++)cols.push(col.r,col.g,col.b)}
function geom(g,x,y,z,w,h,d,c,rx=0,ry=0,rz=0){
 if(!g.userData.flat)g.userData.flat=(g.index?g.toNonIndexed():g).attributes.position.array
 const ar=g.userData.flat
 if(rx instanceof T.Quaternion)rot.copy(rx);else rot.setFromEuler(new T.Euler(rx,ry,rz,'YXZ'))
 tmp.compose(vert.set(x,y,z),rot,new V(w,h,d));col.set(c)
 for(let i=0;i<ar.length;i+=3){vert.fromArray(ar,i).applyMatrix4(tmp);pos.push(vert.x,vert.y,vert.z);cols.push(col.r,col.g,col.b)}
}
const box=(x,y,z,w,h,d,c,...r)=>geom(boxg,x,y,z,w,h,d,c,...r)
function cylinder(n,k){return geos[n+'_'+k]??=new T.CylinderGeometry(k,1,1,n)}
const cy=(x,y,z,r,h,c,n=8,k=1,...angles)=>geom(cylinder(n,k),x,y,z,r,h,r,c,...angles)
const blob=(x,y,z,w,h,d,c,...r)=>geom(icos,x,y,z,w,h,d,c,...r)
function bar(a,b,r,c,n=6){const v=new V(...b).sub(new V(...a));let q=new T.Quaternion().setFromUnitVectors(new V(0,1,0),v.clone().normalize());cy((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,v.length(),c,n,1,q)}
function flush(root=scene,shadow=true,material=mat){
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(cols,3));g.computeVertexNormals()
 const mesh=new T.Mesh(g,material);mesh.castShadow=shadow;mesh.receiveShadow=true;root.add(mesh);pos=[];cols=[];return mesh
}
import {E,W,trail,berry,land,edge} from './shores.cjs'
function height(x,z){
 const d=land(x,z),r=hypot(x,z)
 if(d<0)return max(-3,d*.4)
 const hump=sin(x*.07)*cos(z*.044)*.9+cos(z*.11+x*.15)*.29+sin(z*.023-x*.017)*1.4
 const y=min(1,d/70)*(6.6+hump*cl((r-18)/20,0,1))+min(1.3,d*.25)
 return x< -85&&d<54?shoreHeight(x,z,d,y):y
}
function pathD(x,z,path){let d=1e5;for(let i=1;i<path.length;i++){let [a,b]=path[i-1],dx=path[i][0]-a,dz=path[i][1]-b,t=cl(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz),0,1);d=min(d,hypot(x-a-dx*t,z-b-dz*t))}return d}
const clearing=(x,z)=>min(pathD(x,z,trail)-1.75,pathD(x,z,berry)-1.4,hypot(x,z*1.14)-16,abs(z+5)-2.5+max(0,-x,x-110),hypot(x-168,z+277)-12)
function ground(x,z){const d=land(x,z),r=clearing(x,z)
 if(x< -1280&&abs(z+790)<49&&d<14)return new C(0xdec594)
 const c=d<3?(x< -300&&z> -180?0x536436:0xc2aa74):r<0?(r<-3?0xb39763:0xae9563):r<2?0x8e984a:pick([0x6a8547,0x738945,0x698245,0x5c773b])
 return new C(x>10&&z< -22&&d>3?0x506738:c).multiplyScalar(.86+.24*rand())}
function meshPatch(x0,x1,z0,z1,step){
 for(let z=z0;z<z1;z+=step)for(let x=x0;x<x1;x+=step){
  let a=[x,height(x,z),z],b=[x+step,height(x+step,z),z],c=[x,height(x,z+step),z+step],d=[x+step,height(x+step,z+step),z+step]
  if(max(a[1],b[1],c[1],d[1])<0)continue
  const co=ground(x+step/2,z+step/2)
  tri(a,c,b,co);tri(c,d,b,co.multiplyScalar(.94+rand()*.1))
 }flush(scene,false,step===2?forestFloor(mat,edge,pathD,trail,waterMat.uniforms.rain):mat)
}
meshPatch(-260,300,-340,100,2)
meshPatch(-1780,-260,-340,100,10)
meshPatch(-1780,300,-1480,-340,10)
meshPatch(-1780,300,100,400,10)
const obstacles=[]
function obstacle(x,z,w,d){obstacles.push({x,z,w:w*.5,d:d*.5})}
const forest=plantForest({scene,blob,height,land,edge,west:z=>edge(z,W),trail,berry,pathD,touch,clock:waterMat.uniforms.time})
// Keep the camp decorations reproducible regardless of forest density.
seed=538132798
for(let i=0;i<210;i++)blob(-2300+rand()*3700,0,-1600-rand()*120,80+rand()*200,14+rand()*13,130,0x486658)
flush(scene,false)
function grass(x,z,n){
 for(let i=0;i<n;i++){
 let X=x+rand()*2-1,Z=z+rand()*2-1,y=height(X,Z),h=.14+rand()*.36
 if(land(X,Z)<-.4||Z>4.7&&Z<10.5&&(abs(X+7)<3.3||abs(X-9)<3.3))continue
 const co=pick([0x92ab3c,0x6e9332,0xd1bf59,0x567b39])
 tri([X-.047,y-.04,Z],[X+rand()*.25,y+h,Z+.06],[X+.05,y-.04,Z],co)
 if(i===2&&rand()<.39){bar([X,y,Z],[X,y+.55,Z],.014,0x667e37,4);cy(X,y+.59,Z,.06,.24,pick([0xd95690,0xe47fa4,0xe7d8ab]),5,.25)}
 }}
for(let i=0;i<2650;i++){
 const x=rand()*188-155,z=rand()*90-68,q=clearing(x,z)
 if(land(x,z)<0||q<-1||q>9)continue
 grass(x,z,18)
 if(q>1&&rand()<.16)blob(x,height(x,z),z,.7,.32,.58,0x727867)
}
for(let i=0;i<900;i++){const x=rand()*29-14,z=rand()*25-12;if(hypot(x,z)<12&&rand()<.89)continue
 if(i%2)grass(x,z,12);else blob(x,height(x,z),z,.05+rand()*.09,.03,.067,0x94846b)}
flush(scene,false)
const updateBanks=growBanks({scene,mat,saplings:forest.saplings(),tri,bar,blob,flush,height,land,pathD,trail,edge,west:z=>edge(z,W),clock:waterMat.uniforms.time})
const Y=height(0,0),wood=0x9c5e33,dark=0x543b2d,iron=0x303b40,red=0x994735,light=0xe7be82,cream=0xeddcaa
const cabins=[]
const furnish=campGear({box,cy,bar,blob,flush,group,tri,edge,height,scene,clock:waterMat.uniforms.time})
furnish.bank()
function plank(w,h,text,color='#ffdda0'){
 let c=document.createElement('canvas');c.width=512;c.height=128;let g=c.getContext('2d')
 g.fillStyle='#563a25';g.fillRect(0,0,512,128);g.strokeStyle=color;g.lineWidth=5;g.strokeRect(6,6,500,116);g.fillStyle=color;g.font='bold 72px Arial';g.textAlign='center';g.fillText(text,256,89,480)
 let map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 return new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}))
}
// Grain follows the length of each wall, including the return at the corner.
const timberSurface=mat.clone()
timberSurface.onBeforeCompile=shader=>{
 shader.vertexShader='varying vec3 plankCoord;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nplankCoord=position;')
 shader.fragmentShader='varying vec3 plankCoord;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
 #include <color_fragment>
 float board=floor((plankCoord.y-.2)*5.65);
 float u=plankCoord.x+plankCoord.z+board*17.64;
 float v=plankCoord.y+.005*sin(4.*u)+.002*sin(6.7*u+board);
 float veins=.058*sin(v*273.+.7*sin(u*7.))+.043*sin(v*433.+u*1.1);
 float w=.93+veins+.13*sin(1.7*u+sin(54.*v))+.04*sin(board*73.);
 diffuseColor.rgb*=w;
 `)
}
function cabin(x,z,label,b){
 const root=group();root.position.set(x,Y,z);cabins.push(root)
 const timber=b?0x92725a:0x95816e
 for(let i=0;i<15;i++){
  const h=.29+i*.177,co=new C(timber).multiplyScalar(.73+rand()*.36)
  const hole=i>=8&&i<=11
  for(const s of hole?[-1,1]:[0]){
    box(s*1.83,h,2.1,hole?2.24:5.9,.171,.23,co)
    if(b)box(s*1.74,h,1.976,hole?2.07:5.53,.168,.03,red)
  }
  for(const k of [-1,1]){
    if(hole&&k===1){
      for(const s of [-1,1]){
        box(2.83,h,s*1.55+.095,.24,.17,1.5-s*.19,co)
        if(b)box(2.7,h,s*1.43+.095,.03,.165,1.25-s*.19,red)
      }
    }else{
      box(k*2.83,h,0,.24,.17,4.59,co)
      if(b)box(k*2.7,h,0,.03,.165,4.11,red)
    }
    if(i%2===0)box(k*2.83,h,-2.323,.23,.166,.08,co)
    if(i>11)continue
    box(k*1.72,h,-2.1,2.2,.17,.22,co)
  }
  if(i>=12)box(0,h,-2.1,5.85,.17,.22,co)
 }
 for(let i=0;i<10;i++){let w=5.8-i*.57;for(let k of [-1,1])box(0,2.9+i*.14,k*2.11,w,.144,.2,timber)}
 flush(root,true,timberSurface)
 box(0,.15,0,5.85,.17,4.4,dark)
 for(let i=0;i<21;i++)box(0,.24,2.05-i*.205,5.54,.06,.196,b?red:wood)
 for(const k of [-1,1]){
  box(k*.68,1.31,-2.25,.13,2.27,.14,light)
  box(k*2.75,1.51,-2.24,.15,2.8,.14,dark)
  box(k*1.62,3.54,0,3.75,.15,5.2,0x354548,0,0,-k*.46)
  for(let i=0;i<=15;i++)box(k*1.63,3.63,-2.54+i*.34,3.72,.05,.04,0x536064,0,0,-k*.46)
  box(k*1.62,3.54,-2.62,3.83,.19,.14,light,0,0,-k*.46)
  if(k===(b?-1:1)){
  box(k*1.72,1.43,-2.245,1.28,1.09,.08,cream)
  box(k*1.72,1.43,-2.31,1.12,.93,.07,0x345661)
  box(k*1.72,1.43,-2.36,.055,.93,.04,cream)
  box(k*1.72,1.43,-2.36,1.12,.055,.04,cream)
  box(k*1.72,.87,-2.36,1.42,.09,.26,light)
  }
  for(let level=0;level<(b?1:2);level++){
   box(k*1.98,.65+level*.97,.32,1.3,.23,2.75,wood)
   box(k*1.98,.81+level*.97,.32,1.18,.18,2.55,k===1?0x4d736a:0x5e688b)
   box(k*1.98,.96+level*.97,1.26,1.05,.15,.54,cream)
   for(let j=0;j<6;j++)box(k*1.98,.923+level*.97,-.91+j*.18,1.2,.051,.18,j%3?0x644943:0xc97443)
   cy(k*1.98,1+level*.97,.13,.115,1.18,0x456750,10,1,0,0,pi/2)
   for(const a of [-1,1])cy(k*1.98+.4*a,1+level*.97,.13,.121,.046,dark,10,1,0,0,pi/2)
  }
  obstacle(x+k*2.86,z,.31,4.5);obstacle(x+k*1.77,z-2.1,2.16,.25)
 }
 // Small attic vent, shelf and enamel mugs.
 box(0,3.54,-2.24,.71,.44,.035,0x352d23)
 for(let j=-1;j<=1;j++)box(j*.23,3.54,-2.275,.035,.43,.042,wood)
 box(0,1.36,1.77,1.93,.076,.4,wood)
 for(let j=0;j<4;j++){
   cy(-.68+.34*j,1.51,1.71,.091,.216,cream)
   cy(-.68+.34*j,1.615,1.71,.097,.022,iron)
 }
 box(0,.28,-1.23,1.04,.024,1.3,0x5c6551)
 for(let j=0;j<8;j++)box(0,.295,-1.78+j*.15,1.04,.01,.036,0xe3ad76)
 obstacle(x,z+2.1,5.8,.2)
 box(0,.1,-2.5,1.75,.21,.69,wood)
 box(-1.85,4.13,.91,.32,1.85,.36,iron);box(-1.85,5.03,.91,.48,.12,.46,iron)
 const board=plank(.54,.18,label)
 board.position.set(.97,1.88,-2.253);board.rotation.y=pi;root.add(board)
 // Hinge at the outer edge, clear of the walking line.
 flush(root)
 const pivot=group(root)
 pivot.position.set(-.61,0,-2.108)
 root.userData.hinge=pivot
 for(const s of [-1,1])obstacle(x+s*1.98,z+.32,1.3,2.75)
 if(b)obstacle(x,z+.25,2.7,2.36)
 for(let j=0;j<7;j++)box(-.526+.175*j,1.34,-2.108,.17,2.13,.098,j%2?0x665342:0x735f49)
 for(const h of [.59,2.08])box(0,h,-2.17,1.16,.112,.053,dark)
 box(.43,1.28,-2.23,.2,.043,.115,iron)
 box(.43,1.28,-1.993,.2,.043,.115,iron)
 flush(pivot).position.set(.61,0,2.108)
 // Wet clothes draped on the line. The dark hem catches rain.
 bar([-2.63,2.42,-1.53],[2.63,2.41,-1.53],.009,cream)
 for(const s of [-1,1]){
  const x=s*1.68
  for(let j=0;j<20;j++){
    const u=j/19
    bar([x-.31+.62*u,2.42,-1.53],[x-.34+.68*u,1.81+.025*cos(u*6),-1.54+.044*sin(u*15)],.024,s>0?0x537381:0xb09772)
  }
  for(const a of [-1,1])box(x+a*.24,2.44,-1.53,.036,.105,.04,wood)
 }
 if(b){
   for(let j=0;j<12;j++)box(0,.718,-1.02+j*.222,3.98,.12,.213,wood)
   for(let j=0;j<6;j++)box(0,.795,-1.1+j*.41,2.79,.035,.416,j%2?0x705349:0x7d5a50)
   for(let j=0;j<3;j++)box(.46,.848+j*.052,.37,.39,.051,.28,[0x61442d,0xbc8945,0x304c36][j],0,.13*j)
   cy(-.29,.94,.46,.092,.225,0xb7c2bf,22)
   cy(-.29,1.053,.46,.085,.008,0x583929,22)
   for(let j=0;j<11;j++)bar([-.382,.931+.061*sin(j*.32),.46+.085*cos(j*.32)],[-.382,.931+.061*sin((j+1)*.32),.46+.085*cos((j+1)*.32)],.012,cream)
   cy(.97,.887,-.22,.065,.46,iron,14,1,pi/2,.83)
   cy(1.15,.887,-.057,.093,.122,0xb58a46,14,1,pi/2,.83)
 }
 flush(root)
 furnish.room(root,b)
}
cabin(-7,7.8,'КОРПУС Б',true);cabin(9,7,'КОРПУС А',false)
function vehicle(x,z,color,moving=false){
 for(let f of [-1,1])for(let s of [-1,1]){
  const X=x+f*1.53
  cy(X,Y+.49,z+s*.91,.49,.39,0x242526,14,1,pi/2)
  cy(X,Y+.49,z+s*1.12,.28,.05,0xa6a49c,10,1,pi/2)
  cy(X,Y+.49,z+s*1.155,.13,.06,iron,8,1,pi/2)
  box(x+f*2.49,Y+1,z+s*.69,.09,.21,.44,f>0?0xffe6a1:0xca4026)
 }
 box(x,Y+.85,z,4.98,.72,1.97,color);box(x+.52,Y+1.53,z,2.39,.76,1.79,0x304755)
 box(x+.52,Y+1.94,z,2.38,.14,1.94,color)
 for(let i of [-.65,.42,1.69])box(x+i,Y+1.55,z,.11,.73,1.85,color)
 for(let s of [-1,1]){box(x-1.6,Y+1.33,z+s*.94,1.8,.41,.13,color);box(x+s*2.51,Y+.62,z,.16,.2,2,iron)}
 box(x-1.62,Y+1.21,z,1.72,.06,1.72,iron);box(x-2.42,Y+1.33,z,.15,.41,1.89,color)
 box(x+2.51,Y+.93,z,.11,.45,.75,iron)
 if(!moving)obstacle(x,z,5,2.2)
}
const pickup=group()
vehicle(3,-8,0x252f35)
const carBlock=obstacles.at(-1)
for(const s of [-1,1]){
 for(const i of [2.67,3.8])box(i,Y+1.094,-8+s,.24,.048,.067,cream)
 box(4.47,Y+1.5,-8+s*1.14,.28,.18,.16,iron)
 box(3.12,Y+.49,-8+s*1.1,1.89,.072,.16,iron)
}
for(let j=0;j<6;j++)box(5.58,Y+.74+j*.072,-8,.02,.027,.75,0x988c75)
box(1.47,Y+1.48,-8,1.27,.52,1.48,0x4b5143)
for(const j of [1.01,1.94])box(j,Y+1.76,-8,.124,.044,1.54,cream)
flush(pickup)
vehicle(10,-6,0xe4e5e2)
box(8.42,Y+1.57,-6,1.81,.69,1.79,0x374850)
box(8.48,Y+1.94,-6,1.88,.14,1.94,0xdddeda)
for(const j of [7.6,8.48])box(j,Y+1.56,-6,.104,.68,1.85,0xbec5c2)
for(let s of [-1,1])bar([7.98,Y+2.06,-6+s*.73],[11,Y+2.06,-6+s*.73],.044,iron)
for(let j=0;j<8;j++)box(-3.45+j*.13,Y+1.06,-14.22,.124,1.93,.074,j%2?0x78583a:0x6a4830)
for(const h of [.35,1.83])box(-3,Y+h,-14.15,.99,.094,.065,dark)
bar([-3.39,Y+.41,-14.15],[-2.63,Y+1.82,-14.15],.063,wood)
box(-2.61,Y+1,-14.09,.147,.059,.095,iron)
for(let j=0;j<30;j++){
 const x=-3.12+(j%6)*.34,y=Y+.165+Math.floor(j/6)*.284
 cy(x,y,-2.81,.171,.78,wood,8,1,pi/2)
 cy(x,y,-2.401,.152,.04,light,8,1,pi/2)
}
for(let j=0;j<17;j++){
 box(13+j*.183,Y+1.28,5.55,.17,2.52,.11,0x745a42)
 box(13+j*.183,Y+2.56,7,.188,.107,3.58,iron,.12)
}
for(let f of [-1,1])for(let k of [-1,1]){
 cy(f*2.85,Y+1.3,7.5+k*1.92,.079,2.7,0xbfb8a1)
 for(let j=0;j<10;j++)cy(f*2.85,Y+j*.245+.06,7.5+k*1.92,.083,.045+.022*sin(j*4),dark)
 bar([0,Y+3.33,7.5+k*2],[f*3.06,Y+2.41,7.5+k*2.26],.019,cream)
 bar([0,Y+3.12,7.5+k*2],[f*2.9,Y+2.26,7.5+k*2],.058,wood)
}
canopy(scene,Y,bar,waterMat.uniforms.time)
for(let s of [-1,1]){
 box(0,Y+.45,7.5+s*1.13,4.3,.14,.39,wood)
 for(let k of [-1,1]){
  box(k*1.6,Y+.45,7.5+s*.38,.12,.89,.12,wood)
  box(k*1.6,Y+.21,7.5+s*1.13,.2,.44,.28,dark)
 }
}
box(0,Y+.89,7.5,4.44,.12,1.34,wood)
for(let i=0;i<40;i++)for(let j=0;j<12;j++)box(-2.145+i*.11,Y+.957,6.895+j*.11,.11,.016,.11,(i+j)%2===0?0xc55346:cream)
for(let i=0;i<6;i++){
 const x=(i%3-1)*1.23,z=i<3?7.12:7.89
 cy(x,Y+.99,z,.197,.056,0xe6e1d5,12,1.18)
 cy(x,Y+1.02,z,.187,.014,0x786542,12)
 cy(x+.4,Y+1.05,z,.093,.173,i%2?0x49a8ad:cream,10)
 cy(x+.4,Y+1.14,z,.095,.012,iron,10)
}
cy(.33,Y+1.029,7.49,.288,.101,iron,16,1.09)
bar([.52,Y+1.05,7.48],[1.04,Y+1.1,7.59],.036,iron)
for(let j=0;j<14;j++)blob(.33+.19*sin(11*j),Y+1.09,7.49+.15*cos(j*4),.065,.044,.058,j%3?0xebbd68:0xb96042)
for(let j=0;j<3;j++){
 const x=-2.38,z=5.85+j*.55
 cy(x,Y+.32,z,.21,.6,j===2?cream:0x4788ab,10)
 cy(x,Y+.66,z,.21,.134,0x6da6b6,10,.57)
 cy(x,Y+.75,z,.081,.099,0x294e89)
 for(let k=0;k<4;k++)cy(x,Y+.12+k*.14,z,.216,.022,0x9bc3c6,10)
}
for(let j=0;j<6;j++){
 const u=4.8+.51*(j%3),v=2.9+Math.floor(j/3)*.65
 cy(u,Y+.27,v,.21,.54,0x56412c,9)
 cy(u,Y+.54,v,.2,.018,light,9)
}
for(let i=0;i<4;i++){cy(i*.28-1.97,Y+1.14,7.42,.091,.35,0x387459);cy(i*.28-1.97,Y+1.34,7.42,.04,.16,0x254930)}
obstacle(0,7.5,4.33,2.48)
for(let i=0;i<12;i++)blob(1.02*cos(i/6*pi),Y+.16,1.02*sin(i/6*pi),.29,.21,.27,pick([0x62584d,0x887567,0x655f57]))
for(let i=0;i<5;i++)cy(0,Y+.17+rand()*.18,0,.12,1.45,dark,7,1,pi/2,i)
for(let s of [-1,1])bar([s*.89,Y,0],[0,Y+2,0],.05,iron)
cy(0,Y+1.23,0,.027,1.2,iron);cy(0,Y+.83,0,.34,.45,iron,12,1.18);cy(0,Y+1.06,0,.43,.06,0x68787b,12)
for(let i=0;i<5;i++)for(let j=0;j<5-i;j++)cy(5+.37*j+.18*i,Y+.2+.3*i,4,.183,1.53,pick([wood,dark,light]),8,1,pi/2)
cy(7,Y+.55,-2.9,.44,1.05,0x417469,12);for(let h of [.22,.85])cy(7,Y+h,-2.9,.46,.05,iron,12)
for(let k of [-1,1])cy(8+k*3,Y+1.04,-3,.075,2.13,dark)
bar([5,Y+2,-3],[11,Y+2,-3],.019,cream)
for(let i=0;i<4;i++)box(5.5+i*1.18,Y+1.34,-3,.76,1.32,.04,[0x59818c,0xe6a558,0x994835,0xcacbbc][i])
obstacle(0,0,1.62,1.62)
const wc=[-3,-15]
box(-3,Y+1.07,-15,1.55,2.35,1.4,wood);box(-3,Y+2.26,-15,1.86,.13,1.85,iron,.12)
box(-3,Y+1,-14.28,1.01,2,.07,dark);cy(-3,Y+1.56,-14.134,.14,.08,0x151713,10,1,pi/2)
obstacle(-3,-15,1.55,1.4)
for(let j=0;j<15;j++){
 let x=-3+rand()*2,z=-13.6+rand()*1.5
 cy(x,Y+.125,z,.047,.22,0xe69429,6,1.3);cy(x,Y+.24,z,.075,.09,0xffb52c,8,2.15)
}
for(let i=0;i<8;i++){const x=-130+i*.46,z=-41+(rand()-.5)*3;blob(x,height(x,z),z,.34,.2,.26,0x8e8978)}
for(let i=0;i<210;i++){
 let z=-35+rand()*19,x=edge(z)+rand()*3-1.2;let y=height(x,z)
 bar([x,y,z],[x+.11,y+.35+rand()*.5,z],.021,0x95a347,4)
}

// Low ground cover around the tent, huts and the irregular edge of the clearing.
for(let j=0;j<52;j++){
 const x=13*cos(j*2.4),z=11*sin(j*2.4)
 for(let i=0;i<24;i++){
   const a=j*7+i*2.4,X=x+1.7*sin(i*221),Z=z+1.58*cos(i*68),y=height(X,Z)
   if(abs(Z+5)<2||abs(Z+1.6)<1.4||Z>4&&abs(X)<10)continue
   for(let k=0;k<6;k++){
     const v=a+k*1.05,w=.27+.14*sin(i+k*8),h=y+.17+.12*sin(j+i)
     const end=[X+w*sin(v),h,Z+w*cos(v)]
     const mid=[X+w*.6*sin(v),h+.06,Z+w*.6*cos(v)]
     const side=[mid[0]+.086*cos(v),h,mid[2]-.086*sin(v)]
     const color=[0x476324,0x577833,0x779642][k%3]
     tri([X,y,Z],mid,side,color);tri(mid,end,side,color)
   }
 }
}
flush()
// The last stretch of the approach road uses the same clearing as the walk.
const truck=group(),pits=group()
vehicle(0,0,0x252f35,true)
box(-1.6,Y+1.53,0,1.3,.46,1.46,0x455944)
for(let z of [-.54,.54])box(-1.6,Y+1.78,z,1.36,.055,.09,cream)
for(let z of [-.65,.65])box(-2.51,Y+.97,z,.05,.22,.38,red)
flush(truck)
const ruts=[[-1,94],[1,84],[1,72],[-1,61],[1,47],[-1,36],[-1,24]]
for(let [side,x] of ruts){
 const z=-5+side*.97,y=height(x,z)
 for(let i=0;i<11;i++){
   const X=x+cos(i*.571)*1.27,Z=z+sin(i*.571)*.65
   blob(X,height(X,Z)+.08,Z,.42,.18,.27,0x574431)
 }
 blob(x,y+.13,z,1.45,.12,.76,0x56635d)
}
flush(pits)
const flock=[]
for(let i=0;i<5;i++){
 const root=group(),wings=[]
 blob(0,.27,0,.142,.152,.27,0x21232a)
 blob(0,.405,.165,.135,.135,.132,0x20232b)
 cy(0,.4,.32,.068,.23,iron,5,0,pi/2)
 for(let s of [-1,1]){
  blob(.115*s,.422,.198,.021,.022,.021,cream)
  bar([s*.07,0,0],[s*.07,.23,.05],.015,iron)
 }
 flush(root)
 for(let s of [-1,1]){
  const wing=group(root)
  wing.position.set(s*.083,.31,0)
  blob(s*.23,0,-.02,.31,.05,.16,0x15181e)
  for(let n=0;n<4;n++)blob(s*(.48-n*.039),0,.085-n*.079,.19,.023,.042,0x252836,0,n*.14*s)
  flush(wing);wings.push(wing)
 }
 flock.push({root,wings})
}
const scraps=group()
for(let i=0;i<32;i++){
 const x=sin(i*57)*2.45,z=5.1+cos(i*23)*.95
 box(x,Y+.058,z,.25,.085,.16,[cream,red,0x477954,light][i%4],i*.1,i*3)
}
flush(scraps)
let scattered=null
const lid=group()
box(.33,Y+1.17,7.49,.69,.19,.68,0x59866f)
box(.33,Y+1.27,7.49,.71,.05,.7,cream)
bar([.19,Y+1.34,7.49],[.47,Y+1.34,7.49],.032,iron)
for(const x of [.19,.47])bar([x,Y+1.29,7.49],[x,Y+1.34,7.49],.032,iron)
flush(lid)
const flames=[],smokes=[]
for(let i=0;i<9;i++){cy(0,.25,0,.19,.74,i%2?0xff711e:0xffd84a,7,0);let m=flush(scene,false,unlit);m.position.set(sin(i*1.47)*.34,Y+.34,cos(i*1.47)*.32);flames.push(m)}
const fireLight=new T.PointLight(0xff9439,13,10);fireLight.position.set(0,Y+1.6,0);scene.add(fireLight)
const torch=new T.SpotLight(0xffe6be,0,14,.62,.81,1.55)
scene.add(torch,torch.target)
const lamp=new T.PointLight(0xffde9f,10,12);lamp.position.set(.5,Y+2,6.8);scene.add(lamp)
function equipment(id){
 const tool=new T.Group()
 if(id===0)return skillet()
 if(id===1){
   bar([0,-.35,0],[0,-.68,0],.021,0x715742,18)
   bar([0,-.62,0],[0,-1.94,.035],.008,0x3e4945,16)
   for(let j=0;j<5;j++){
     const y=-.82-.27*j
     geom(new T.TorusGeometry(.012,.002,6,16),0,y,.024+j*.006,1,1,1,0xa59c87,pi/2)
   }
   bar([0,-.66,0],[0,-.725,.065],.01,0x3a4242)
   for(const z of [.034,.048,.077])cy(0,-.72,z,.045,.02,z===.048?0xb9813f:0x344953,24,1,pi/2)
   bar([0,-.72,.08],[.058,-.72,.096],.007,0x3a4242)
   bar([.058,-.72,.096],[.058,-.675,.096],.012,0x553d27)
   bar([0,-1.94,.035],[0,-.71,.12],.003,cream)
 }else if(id===2){
   cy(0,-.61,.097,.072,.149,0xb3c6c1,32,1.12,pi/2)
   cy(0,-.61,.172,.084,.008,0x27474e,32,1,pi/2)
   geom(new T.TorusGeometry(.046,.008,8,24),0,-.526,.101,1,1,1,0xc0cfc2,0,pi/2,0)
   for(let i=0;i<58;i++){
     const a=i*2.4,r=.009*Math.sqrt(i)
     geom(new T.SphereGeometry(.011,9,7),r*sin(a),-.61+r*cos(a),.183-.016*r/.071+.005*sin(14*i),1,1,1,i%3?0x363663:0x525787)
   }
 }else if(id===3){
   for(let k of [-1,0,1])cy(0,-.65+k*.076,.106,.051,.77,0x965c35,8,1,0,0,pi/2)
 }else if(id===5){
   const bottle=0x638d95
   cy(0,-.66,.02,.081,.224,bottle,32,1,pi/2)
   for(const z of [-.083,-.072,.09,.102])cy(0,-.66,z,.084,.006,0x3b6871,32,1,pi/2)
   cy(0,-.66,.16,.081,.06,bottle,32,.48,pi/2)
   cy(0,-.66,.206,.041,.039,0xe3e6cd,32,1,pi/2)
   geom(new T.TorusGeometry(.054,.012,8,24),0,-.565,.045,1,1,1,bottle,0,pi/2,0)
 }else if(id===4){
   cy(0,-.57,.14,.061,.116,0xb7d8d1,32,1,pi/2)
   cy(0,-.57,.198,.064,.008,0x344c56,32,1,pi/2)
   geom(new T.TorusGeometry(.035,.007,8,24),0,-.504,.14,1,1,1,0xafcdc7,0,pi/2,0)
   cy(0,-.57,.201,.058,.004,0x76452c,32,1,pi/2)
 }
 flush(tool)
 return tool
}
const props=Array.from({length:6},(_,id)=>equipment(id))
function human(id){
 const root=makeActor(scene,id),{hands}=root.userData
 const tool=group(root.userData.elbows?.[1]??hands[1])
 if(illustrated)tool.position.y=.23
 tool.add(props[id].clone())
 tool.visible=false
 root.userData.tool=tool;return root
}
function animateMan(m,phase,amount,carry=false,sit=false){
 const {feet,knees,hands,spine,body,head,id}=m.userData
 m.userData.tool.visible=false
 if(m.userData.hat)m.userData.hat.visible=!!(state.aboard||state.rain)
 if(!spine)phase*=[.91,1,1.12,1.07,.94,1.02][id]
 const blink=(t+id*1.27)%(3.1+id*.25)
 m.userData.eyes.scale.y=blink<.16?max(.08,abs(blink-.08)*12.5):1
 expression(head,1-m.userData.eyes.scale.y,0,.13*max(0,sin(t+id)),.28+.22*cos(t*1.3+id),.65*sin(t*1.46+id))
 outerwear(m.userData,wear(id))
 if(spine){
   pose(m.userData,t,phase,amount,carry,sit)
   return
 }
 body.rotation.y=sin(phase)*amount*.095
 body.position.y=sit?-.36:abs(sin(phase))*.048*amount
 head.rotation.y=.17*sin(t*1.38+id*3)*(1-amount)
 head.rotation.x=.056*sin(t*1.69+id)
 body.rotation.z=.017*sin(t*1.42+id)+[.061,.038,.026,.031,.042,.034][id]*amount*sin(phase)
 head.rotation.z=[.052,.021,-.04,.024,.016,-.025][id]*(1-amount)
 body.rotation.x=amount*[.072,.05,.11,.08,.03,.075][id]
 for(let i=0;i<2;i++){
  const a=sin(phase+i*pi)*amount
  feet[i].rotation.x=sit?-1.42:a*.62
  knees[i].rotation.x=sit?1.38:Math.max(0,cos(phase+i*pi))*.58*amount
  hands[i].rotation.z=(i?1:-1)*.07;hands[i].rotation.x=carry?-1.35:sit?-.71+.07*sin(t+i):-.55*a-.08+.046*sin(t*2+i+id)
 }
}
const closeUp=conversation(renderer)
let walkCamp=campWalk(),nextChat=9,reply=null,lastPair=-1,banterTurn=null
function exchangeLine(speaker,listener,text,sec){
 const duration=say(prefs,recorded(speaker,text),()=>hero.position.distanceTo(crew[speaker].m.position))
 sec=max(sec,duration+.25)
 if(!duration||prefs.captions)notify(crew[speaker].name+' · '+text,sec)
 else toastEnd=t+sec
 banterTurn={speaker,listener,start:t,end:t+sec}
}
function overhear(){
 if(state.online||!prefs.tease||state.aboard||t<toastEnd||t<nextChat||roadChat||match||hypot(state.x,state.z)>16)return
 if(reply&&hero.position.distanceTo(crew[reply[0]].m.position)>7)reply=null
 if(reply){
   exchangeLine(reply[0],reply[2],reply[1],3.7)
   reply=null;nextChat=t+21;return
 }
 const close=id=>id!==state.player&&hero.position.distanceTo(crew[id].m.position)<6
 for(let k=1;k<=banter.length;k++){
   const j=(lastPair+k)%banter.length,[a,b,q,r]=banter[j]
   if(!close(a)||!close(b)||crew[a].m.position.distanceTo(crew[b].m.position)>5)continue
   const special=state.wild?.totals.treats&&!state.wild.bag.bar&&[a,b].includes(2)?
     ['А у нас случайно «Пикника» нигде не завалялось?','Даже фантик поделили. Сходи ещё раз к машине.']:
     state.wild?.totals.fish&&state.wild?.bag.fish&&[a,b].includes(0)?
     ['Сколько окуней на сковородку входит?','Смотря кто считает. При Андрее в два захода.']:
     state.wild?.mess?['Все тарелки на земле. Это кто сервировал?','Вороны. И счёт, похоже, на нас.']:
     state.wild?.bearDay===state.wild?.day&&state.wild?['Слышишь? Опять пилят.','Это Чих сапог сушит.']:
     state.rain&&[a,b].includes(3)?['Майка-то по погоде?','Конечно. Вода не задерживается.']:null
   exchangeLine(a,b,special?.[0]??q,3.8);reply=[b,special?.[1]??r,a];nextChat=t+4;lastPair=j;return
 }
 nextChat=t+1.6
}
let hero,friends
const crew=[
 ['Чих',-2.5,3,'Вам с какой скоростью тарахтеть?'],
 ['Андрей',2.8,1.4,'Кто сегодня за «Спартак», тем покажу, где клюёт.'],
 ['Ржавый',-4,-3.3,'А у нас случайно пикника нигде не завалялось?'],
 ['Карел',4.6,-4.6,'Я на эту майку ещё и кэшбэк получил.'],
 ['СТС',2.9,6.3,'Да-да, я вас внимательно слушаю.'],
 ['Иваныч',-4.9,1.3,'Ооо, у нас ещё «Пикник» остался!']
].map(([name,x,z,line],id)=>{let m=human(id);m.position.set(x,Y,z);m.rotation.y=Math.atan2(-x,-z);return {id,name,x,z,m,line}})
const nicknames=['Большой Чих Пых','Андрей','Ржавый','Карел','СТС','Иваныч']
const realNames=['Дима','Пудож','Никита','Вадим','Антон','Илья']
const taglines=['Мобильная студия и сковородка','Хозяин Тайги и обоих моторов','Хозяйство, ягоды и Сибирь','Кэшбэкович в летней майке','Большой Тони, терпеливый слушатель','Вологда, хранитель сладкого']
const roomB=id=>id===0||id===5
const room=id=>roomB(id)?'Корпус Б':'Корпус А'
const bed=id=>roomB(id)?[-7,4.35]:[9,3.55]
function cast(id){
 petUntil=0;state.player=crew[id]?id:5
 hero=crew[state.player].m
 // A slot is a place in the choreography. Identity stays on the actor.
 friends=crew.slice(0,5).map(f=>f.id===state.player?crew[5]:f)
 for(const person of crew){
   person.m.visible=true
   person.m.rotation.set(0,0,0)
 }
}
const {root:dog,animate:animateDog,head:dogHead}=laika(scene)
dog.position.set(-6,Y,1.1)
const bear=group()
blob(0,1.14,0,.71,1.14,.63,0x563623);blob(0,2.24,.04,.56,.53,.53,0x613e28);blob(0,2.11,.48,.31,.23,.25,0xa47046);blob(0,2.17,.69,.14,.1,.09,0x22201d)
for(let s of [-1,1]){
 blob(s*.37,2.63,0,.17,.18,.12,0x482f23);blob(s*.182,2.32,.525,.05,.05,.05,0x201c1a)
 blob(s*.61,1.42,.15,.21,.58,.21,0x483020);blob(s*.34,.43,0,.295,.55,.31,0x513323)
}flush(bear);bear.visible=false
const overturned=skiff(scene,true)
overturned.userData.engine.visible=false;overturned.userData.spray(0,0,0)
overturned.position.set(-128,height(-128,-44.3)+.61,-44.3)
overturned.rotation.set(-.04,-1.81,pi-.09,'YXZ')
const launch=[-141,-40],boat=skiff(scene,true),tow=skiff(scene,false)
boat.position.set(...[launch[0],0,launch[1]]);boat.rotation.y=-pi/2
const board=group()
blob(0,.12,0,.745,.169,2.38,0xed8f32)
blob(0,.161,0,.726,.15,2.345,cream)
blob(0,.227,0,.66,.099,2.145,0x189c9a)
for(let i=-9;i<=9;i++){
 const w=.586*sqrt(1-(i/10)**2)
 box(0,.325-.00058*i*i,i*.193,w*2,.013,.149,i%2?0x187d83:0x20898e)
}
for(const k of [-1,1]){
 bar([k*.17,.274,1.98],[-k*.25,.3,1.67],.023,cream)
 bar([k*.21,.289,-1.8],[0,.262,-2.085],.037,0xffc25a)
}
flush(board)
const drawPaddle=paddleScene(scene,board)
const safe=group();box(0,.6,0,1.5,1.18,.85,0x54635c);box(0,.63,-.44,1.34,.97,.07,0x374940);cy(.32,.68,-.52,.11,.09,iron,8,1,pi/2);bar([.31,.67,-.59],[.64,.67,-.59],.036,cream)
flush(safe)
const log=group()
bar([-93,height(-93,-54),-54],[-90,height(-90,-58),-58],.29,0x684a34,8)
flush(log)
const extraLogs=[6,11].map(idx=>{
 const [x,z]=trail[idx],[u,v]=trail[idx-1]
 const angle=Math.atan2(x-u,z-v)
 const ends=[-1,1].map(s=>{
   const a=x+s*cos(angle)*2,b=z-s*sin(angle)*2
   return [a,height(a,b)+.1,b]
 })
 const root=group();bar(...ends,.26,0x684a34,8);flush(root)
 return root
})
const marker=group()
cy(0,.23,0,.245,.45,0xffbd3b,4,0);cy(0,-.22,0,.245,.45,0xffe6a1,4,0,pi)
flush(marker,false,unlit)
const cord=group()
for(let i=0;i<14;i++){const m=new T.Mesh(new T.TorusGeometry(.098,.021,5,8),new T.MeshStandardMaterial({color:0xb8b7a5}));m.scale.x=1.6;m.position.set(0,.52-.20*sin(i/14*pi),-2.03-i*.157);m.rotation.set(0,pi/2,i%2?pi/4:0);cord.add(m)}
const cup=group()
cy(0,0,0,.088,.25,0xf5ebd6,10,1.35);cy(0,.12,0,.116,.042,0x414574);flush(cup)
const cans=[],sling=group()
for(let i=0;i<3;i++){
 const enamel=[0xe85232,0xffbb29,0x24afad][i]
 cy(0,0,0,.14,.4,enamel,20)
 for(const s of [-1,1]){
   cy(0,s*.199,0,.15,.018,0xdedacc,20)
   cy(0,s*.096,0,.142,.017,cream,20)
 }
 cy(0,0,.14,.079,.014,cream,18,1,pi/2)
 cy(0,0,.153,.049,.015,red,16,1,pi/2)
 cy(0,0,.165,.019,.012,cream,14,1,pi/2)
 const c=flush();c.position.set(6.6+i*1.35,Y+1.6,-2.36);cans.push(c)
}
box(8,Y+1.35,-2.36,4.4,.11,.44,0x89583b)
for(let x of [6.13,9.87])box(x,Y+.68,-2.36,.1,1.36,.12,0x765533)
flush()
bar([0,0,0],[0,.32,0],.048,wood);for(let s of [-1,1]){bar([0,.27,0],[s*.18,.55,0],.04,wood);for(let j=0;j<4;j++)cy(s*.18,.554-.019*j,0,.043,.014,0xce8c39,14)}flush(sling)
const bandMat=new T.MeshStandardMaterial({color:0xe6b04c})
const slingBands=[-1,1].map(s=>{
 const band=new T.Mesh(new T.CylinderGeometry(.012,.009,1,10),bandMat)
 band.userData.side=s;sling.add(band);return band
})
const pouch=new T.Mesh(new T.SphereGeometry(1,16,10),new T.MeshStandardMaterial({color:0x583524}))
pouch.scale.set(.062,.035,.021);sling.add(pouch)
const drawUnder=underwater()
const renderSpinning=fishingScene({scene,bar,blob,box,cy,flush,group,animateMan})
for(let i=0;i<120;i++){
 const a=rand()*50-25
 blob(61+a,height(61+a,-166+a*.15)+.04,-166+a*.15+(rand()-.5)*1.46,.3+rand()*.3,.13,.31,pick([0x77705f,0x524737,0x8c8167]))
}
flush(scene,false)
const {kitchen,divide,mushrooms,berryGame}=campGames({panel,resume,next,tone,story,ctx:()=>({state,easy:prefs.easy})})
const photoContext=()=>({
 trip:state.online?net.world?.week.trip:state.trip||'free',
 day:state.online?state.day:state.wild?1+(state.wild.day-1)%7:state.free||state.fishing?1:state.day+1,
 name:crew[state.player??prefs.player].name
})
const photos=album({canvas,panel,context:photoContext})
function rememberFrame(){
 if(mode==='vignette'){
   const label={bear:'Эти люди пережили встречу с медведем',creek:'Стакан за бортом',circle:'До четырёх утра',car:'Ооо, у нас ещё «Пикник» остался',B:'Наш корпус Б',pine:'За черникой'}[cut]
   if(label)photos.queue(cut,label,.12)
 }else if(mode==='minigame'){
   if(match?.fish){
     if(match.jump>0)photos.queue('jump','Щука вышла на свечку',0)
     else if(match.phase==='net')photos.queue('net','Подсачек сюда!',0)
     else if(match.phase==='flight')photos.queue('cast','Первый заброс · '+match.bait.name,.14)
     else if(match.phase==='tangle')photos.queue('tangle','А это чья леска?')
   }else if(match?.sup&&match.arrivals===6)photos.queue('sup','Шестеро на одном сапе',0)
   else if(match?.tug)photos.queue('tug','Неквалифицированная грязная работа')
   else if(match?.carry)photos.queue('safe','Двести килограммов до берега')
 }else if(mode==='play'){
   if(t<petUntil)photos.queue('taiga','Тайга на связи')
   else if(state.aboard)photos.queue('boat','По большой воде')
   else if(hypot(state.x,state.z)<17)clockHour()>=20?photos.queue('night','У костра'):photos.queue('home','Снова приехали',.11)
 }else if(mode==='ride')photos.queue('ride','Большой и малый Чих-Пых',.19)
 photos.capture(dt)
}
const net=multiplayer({cutScene,album:(back,id)=>photos.show(back,id),crew,panel,title,face:id=>portrait(crew[id]),notify,ctx:()=>({state,mode,walking,match}),
 voyage(id){
   state={...progress,day:1,stage:2,x:-170,z:-43,yaw:-1.85,online:true,free:true,aboard:true,hour:9}
   cast(id);walking=0;setMode('ride');trip.open(true)
 },
 hauling(){state.hauling=true;state.x=-3;state.z=-3;cameraYaw=-1.9},
 camp(id,reset){
   trip.close();haul.hidden=true
   match=null;angling.reset();walking=0
   if(id==null)return
   if(reset){state={...progress,day:1,online:true,free:true,hour:8,x:id-3,z:2};cast(id);cameraYaw=0}
   resume()
 },
 range:id=>startTour(new Tournament(prefs.easy),id),
 fish:id=>{
   const w=waters[0]
   state={...progress,day:1,stage:4,x:w.x,z:w.z,yaw:w.yaw,aboard:true,replay:true,online:true,fishing:true,afterFish:fishingBook(id)}
   cast(id);cameraYaw=w.yaw;goFish()
 }
})
const angling=fishingUI({
 sync:m=>net.sync(m),scored:(grams,fifth)=>net.score({grams,fifth}),
 panel,tone,save:checkpoint,read,write,random:rand,face:id=>portrait(crew[id]),trophy,
 ctx:()=>({state,crew,touch,tease:prefs.tease,easy:prefs.easy}),
 move:w=>changePosition([w.x,w.z],w.yaw),
 anchor:rock=>{if(prefs.sound){anchorAudio?.pause();anchorAudio=new Audio(sounds[rock?0:1]);anchorAudio.play().catch(()=>{})}},
 set:m=>{match=m;walking=0;if(m)setMode('minigame')},
 home:()=>{match=null;if(state.wild){angling.reset();life.complete('fish');return}interview(()=>next())},
 finishSport,
 close:()=>{match=null;if(state.online)return net.back();if(state.wild)life.complete('fish');else if(state.cup)sports.home();else if(state.fishing)title();else resume()}
})
function goFish(){
 walking=0
 angling.box()
}
function weekend(){
 const w=waters[0]
 state={...progress,day:1,stage:4,x:w.x,z:w.z,yaw:w.yaw,aboard:true,replay:true,fishing:true,afterFish:fishingBook(prefs.player)}
 cast(prefs.player);cameraYaw=state.yaw;goFish()
}
const drawSkipping=skippingScene(scene)
const sports=olympiad({
 panel,ctx:()=>({crew,prefs}),face:id=>portrait(crew[id]),read,write,title,
 reset(){
   angling.reset();match=null;walking=0;toastEnd=0
   state={...progress};cast(prefs.player)
 },
 begin(event,id){
   const day={sup:2,skip:2,range:4,safe:0,spin:1,tow:5}[event]
   const [stage,x,z,yaw]=highlights[day]
   state={...progress,day,stage,x,z,yaw,replay:true,aboard:[1,2,5].includes(day),cup:event}
   cast(id);cameraYaw=yaw;camTilt=.29
   if(event==='sup')supGame()
   if(event==='safe')hauling()
   if(event==='tow'){state.stage=2;towGame()}
   if(event==='range')startTour()
   if(event==='spin'){
     state.fishing=true;state.stage=4;state.afterFish=fishingBook(id)
     changePosition([waters[0].x,waters[0].z],waters[0].yaw);goFish()
   }
   if(event==='skip'){
     state.stage=1;changePosition(beachWater,pi/2)
     match={skip:new Skipping(prefs.easy),balance:true,held:0,side:0}
     setMode('minigame');$('#hoist').hidden=false
     $('#left').textContent='↘ Ниже';$('#right').textContent='Выше ↗'
     skipTick()
   }
 }
})
function finishSport(m){chime();sports.finish(m)}
function skipTick(){
 const m=match,g=m.skip
 const event=g.tick(dt,correction(m))
 if(event==='done'){finishSport(g);return}
 if(event==='hop')tone(520+g.hops*41,.095,.07,174)
 if(event==='sink')tone(225,.28,.1,67)
 const flying=g.phase==='fly'||g.phase==='rest'
 $('#hoist').textContent=g.phase==='draw'?'Отпусти':touch?'Бросок':'Бросок · E'
 $('#hoist').disabled=flying
 $('#barname').textContent=flying?'Отскоков '+g.hops+' · '+g.x.toFixed(1)+' м'+(g.ring?' · В круге!':''):
   g.stone[0]+' · Угол '+Math.round(g.angle)+'° · Цель '+g.stone[1]+' м'
 $('#score').textContent='Камень '+(g.throws.length+1)+' / 3 · '+(g.phase==='rest'?'+'+g.gain+' · ':'')+g.points+' очк.'
 $('.zone').style.left='84%';$('.zone').style.width='16%'
 $('.hand').style.left=100*g.force+'%'
 $('#tips').hidden=true
}
function hauling(){
 match={balance:true,carry:true,cup:!!state.cup,clock:0,clean:0,cleared:0,rest:0,lean:0,vel:0,held:0,side:0,stay:0,lift:0,hike:0,bumps:0,
    original:{...state},points:[...trail.slice(5,-1),pier],over:false}
 setMode('minigame')
}
function correction(m){
 const force=aKey('KeyD','ArrowRight')-aKey('KeyA','ArrowLeft')+(m.held>0?m.side:0)
 m.held-=dt
 return cl(force,-1,1)
}
function carryTick(){
 const m=match,p=m.points[0],distance=D(p)
 const a=Math.atan2(p[0]-state.x,p[1]-state.z)
 const turn=sin(a-state.yaw),slope=height(state.x+sin(a),state.z+cos(a))-height(state.x,state.z)
 const stuck=safeLoad(m,dt,correction(m),turn,slope,prefs.easy,state.player===0)
 m.clock+=dt;m.rest=max(0,m.rest-dt)
 const obstacle=m.cup?[6,8,11][m.cleared]:8
 const toLog=obstacle===undefined?Infinity:D(trail[obstacle])
 let blocked=toLog<2&&!m.over
 if(blocked&&m.lift>0){
   if(!m.waiting)m.clean++
   m.cleared++;m.over=!m.cup||m.cleared===3
   m.waiting=false;blocked=false;tone(441,.12,.06,722)
 }else if(blocked)m.waiting=true
 state.yaw=smoothAng(state.yaw,a,min(1,dt*4))
 cameraYaw=smoothAng(cameraYaw,a,min(1,dt*2.8))
 walking=stuck||blocked?0:.91
 m.stay+=dt*(.24+walking)
 stepT+=dt*walking*8.6
 const step=min(distance,dt*walking*(4.68-abs(m.lean)))
 state.x+=step*sin(a);state.z+=step*cos(a)
 if(distance<.67)m.points.shift()
 $('#barname').textContent=stuck?(m.lean>0?'Просел правый край! Левее!':'Просел левый край! Правее!'):
    blocked?'Подними сейф над бревном!':'Держите сейф ровно'
 $('#score').textContent='До берега '+Math.round(D(pier))+' м · '+(touch?'кнопки внизу':'← и →')
 $('.zone').style.left='13%';$('.zone').style.width='74%';$('.hand').style.left=(50+48*m.lean)+'%'
 $('#tips').hidden=true
 $('#hoist').hidden=m.over||toLog>6
 if(m.cup){
   $('#score').textContent='Брёвна '+m.cleared+' / 3 · '+Math.round(D(pier))+' м · '+Math.ceil(max(0,42-m.clock))+' с'
   $('#hoist').disabled=m.rest>0
   if(!m.over&&toLog<6&&!blocked&&!m.rest)$('#barname').textContent='Бревно! Поднять сейчас'
   if(!m.points.length||m.clock>=42){finishSport(m);return}
 }
 if(!m.points.length){
   match=null;walking=0
   interview(()=>next('На берегу. Осторожно с сапогами!'))
 }
}
function hoist(){
 if(!match?.carry||match.rest>0)return
 match.lift=1.26;match.rest=match.cup?1.8:0
}
$('#hoist').onclick=hoist
function towGame(){
 match={balance:true,tug:true,cup:!!state.cup,clock:0,strain:0,throttle:0,sway:0,turn:0,pull:0,lean:0,vel:0,held:0,side:0,stay:0,original:{...state},
    buoys:[[-248,-132],[-176,-62],launch],stops:0}
 setMode('minigame')
 if(match.cup){$('#hoist').hidden=false;$('#hoist').textContent=touch?'Газ':'Газ · E'}
}
function towTick(){
 const m=match
 const force=correction(m)
 m.stay+=dt
 const p=m.buoys[0],distance=D(p)
 const angle=Math.atan2(p[0]-state.x,p[1]-state.z)
 state.yaw=smoothAng(state.yaw,angle,min(1,dt*3.6))
 cameraYaw=smoothAng(cameraYaw,angle,min(1,dt*2))
 m.turn=sin(angle-state.yaw)
 m.clock+=dt
 m.gas=m.cup&&!!(m.brace||aKey('KeyE','Space','Enter'))
 const stalled=chain(m,dt,force,prefs.easy||state.player===4)
 if(stalled&&!m.stalled)m.stops++
 m.stalled=stalled
 if(m.pull>.62)m.strain+=dt
 walking=m.throttle
 const step=min(distance,dt*15.3*walking)
 state.x+=step*sin(angle)
 state.z+=step*cos(angle)
 if(distance<3)m.buoys.shift()
 $('#barname').textContent=stalled?(m.lean>0?'Цепь натянулась! Жми влево':'Цепь натянулась! Жми вправо'):'Удерживай лодку в зелёной зоне'
 $('.zone').style.left='12%';$('.zone').style.width='76%'
 $('.hand').style.left=(50+48*m.lean)+'%'
 $('#score').textContent='До берега '+Math.round(D(launch))+' м · цепь '+Math.round(100*m.pull)+'% · ← →'
 $('#tips').hidden=true
 if(m.cup){
   $('#score').textContent=Math.round(D(launch))+' м · Натяжение '+Math.round(m.pull*100)+'% · '+Math.ceil(max(0,55-m.clock))+' с'
   if(!stalled)$('#barname').textContent=m.pull>.6?'Сбрось газ!':m.gas?'Держи цепь ровно':'Можно газовать'
   if(!m.buoys.length||m.clock>=55){finishSport(m);return}
 }
 if(!m.buoys.length){
   match=null;walking=0
   interview(()=>next('Обе лодки в бухте. Можно причаливать.'))
 }
}
function cancelRound(){
 if(state.online)return net.back()
 if(state.cup){sports.home();return}
 if(match?.tour){title();return}
 if(match?.original)state={...match.original}
 match=null;walking=0;resume()
}
function supGame(){
 toastEnd=0;walking=0
 match=paddleGame(state.player,!!state.cup)
 setMode('minigame')
 $('#speech').hidden=true
 $('#hoist').hidden=false
 $('#hoist').textContent=touch?'Вцепиться':'Вцепиться · E'
}
const splashLines=[
 ['У меня тут чья-то нога. Хозяин, отзовись!','Прошу освободить винт. Большой Чих Пых запускается!'],
 ['На лодку мотор ставил. На вас пока не пробовал.','Кто мне в семейники воду набирает?'],
 ['В Красноярске на такой льдине ещё костёр разводят.','А у нас случайно второго сапа не завалялось?'],
 ['А если всем лечь, аренду на шесть делим?','Сап один, а кэшбэк каждому?'],
 ['Извините, это у меня на плече ваша пятка?','Я бы вышел, но, боюсь, всем придётся.'],
 ['Я же говорил, сначала надо было съесть «Пикник».','Чих, это мой локоть. Не весло.']
]
function balanceTick(){
 const m=match
 const event=paddleTick(m,dt,correction(m),m.brace||aKey('KeyE','Space','Enter'),prefs.easy)
 if(event==='fall')tone(185,.38,.16,39)
 if(event==='aboard')tone(270+38*m.arrivals,.14,.08,110)
 if(prefs.tease&&event==='aboard'&&[2,5,6].includes(m.arrivals)){
   const speaker=m.ids[m.arrivals-1]
   m.line=crew[speaker].name+' · '+splashLines[speaker][m.falls%2]
   m.until=m.clock+2.6
 }
 if(prefs.tease&&event==='fall'){m.line='Чих · Пересчитайте нас по панамам!';m.until=m.clock+1.6}
 const talk=$('#waterTalk')
 talk.hidden=!(m.until>m.clock)
 if(!talk.hidden)talk.textContent=m.line
 const number=m.arrivals
 const duration=m.cup?18:9
 $('#barname').textContent=m.splash?'Бульк! Вылезаем заново':m.warning?'Волна! Вцепись и сместись '+(m.warning>0?'влево':'вправо'):
   abs(m.lean)>.39?(m.lean>0?'Все левее!':'Все правее!'):m.bracing?'Держим борт!':m.exhausted?'Дай рукам отдохнуть':number<6?'На доске '+number+' / 6 · '+crew[m.ids[number]].name+' лезет':'Шестеро! Держи баланс'
 $('.zone').style.left='34%';$('.zone').style.width='32%'
 $('.hand').style.left=50+48*m.lean+'%'
 $('#score').textContent=(number===6&&!m.splash?'Ещё '+(max(0,duration-m.stay)).toFixed(1)+' с':'Держимся животом · ← →')+' · Хват '+Math.round(m.grip*100)+'%'
 $('#hoist').style.background='linear-gradient(90deg,#ffbf61 '+100*m.grip+'%,#a7b9af 0%)'
 $('#tips').hidden=true
 if(event==='done'||m.cup&&event==='fall'&&m.falls>=2){
   if(m.cup){finishSport(m);return}
   match=null;if(state.wild)return life.complete('sup');story('Все шестеро!',prefs.absurd?'Девять секунд! Из воды торчали шесть голов и одна пятка. Хозяин пятки пока не установлен.':'Удержались! Ровно до тех пор, пока кто-то не предложил поменяться местами.')
 }
}
$('#hoist').onpointerdown=e=>{
 if(match?.skip){e.currentTarget.setPointerCapture(e.pointerId);match.skip.press();return}
 if(match?.sup||match?.tug){e.currentTarget.setPointerCapture(e.pointerId);match.brace=true}
}
$('#hoist').onlostpointercapture=()=>{if(match?.skip)match.skip.release();if(match)match.brace=false}
for(let [s,b] of [[-1,'left'],[1,'right']]){
 const el=$('#'+b);el.onpointerdown=e=>{if(match?.balance){el.setPointerCapture(e.pointerId);match.held=8;match.side=s}}
 el.onlostpointercapture=()=>{if(match?.balance)match.held=.14}
}

const lodge=[-7,4.35],fire=[-.9,1.67],pier=[-131,-41],bay=[-355.7,-769.8],beach=[-1352,-790],beachWater=[-1345,-795],car=[3,-5.7],stove=[-.2,5.5]
const fieldTrip=fieldTrips([[-4,1],...trail.slice(1,-1),pier],[[4,2],...berry.slice(1,4)])
const gpsTrail=trail.slice(1,-1),boatway=[[-176,-62],[-264,-143],[-327,-360],[-355,-570]]
const titles=['Двести кило до берега','Брякнуло!','Один сап на всех','Кто здесь пилит дрова?','Миланская коллекция','Живой буксир','Последний «Пикник»']
const days=[
 [['Станчек привёз сейф','Всем вместе спустить его к лодкам. Подойди к сейфу.',[-2.8,-3.6],'Поднять сейф'],['Держим ровно','Идите по тропе вместе с Чихом.',[-65,-28],'Понести вместе'],['Поворот к воде','Пронести сейф мимо поворота. Береги сапоги!',pier,'Установить на берегу']],
 [['Завтрак у тента','Заодно взять спиннинги.',stove,'Собрать снасти'],['К лодкам','Тайга знает дорогу.',pier,'Выйти на озеро'],['Якорь вместо эхолота','Проверь дно на подходе к месту ловли.',[-312,-662],'Опустить якорь'],['Ещё немного к северу','Попробуй на месте первого улова.',bay,'Проверить дно'],['На камнях','Выбери спиннинг, блесну и направление.',bay,'Забросить'],['Уха сама не сварится','Вернуться к узкому проходу у лагеря.',launch,'Выйти из лодки']],
 [['Все на озеро','Один сап, желающих шестеро.',pier,'Отчалить'],['Западный пляж','Пройти через залив и повернуть на запад.',beachWater,'Достать сап'],['Места хватит!','Ложимся поперёк сапа. Удержись вшестером 9 секунд. На волне вцепись в борт.',beachWater,'Залезть на сап'],['Обратно к лагерю','На этот раз в лодке.',launch,'Причалить']],
 [['Сладкое кончилось','Найди Ржавого у машин.',[-4,-3.3],'Пойти за черникой'],['Жара и комары','За ягодами по боровине.',[77,-83],'Набрать черники'],['Ещё один стакан','Лес становится гуще. Чих просится домой.',[143,-203],'Собрать ягоды'],['Кто-то пилит дрова?','До ближайшей деревни километров двадцать.',[168,-277],'Прислушаться'],['Все вместе','Не отстаём. Вывести ребят к ручью.',[61,-166],'Помочь Чиху'],['Знакомая тропа','Выйти к повороту на лодки.',[-89,-53],'Свистнуть ребятам']],
 [['Турнир с рогаткой','Найти жестяные банки у бочки.',[6,-1.7],'Прицелиться'],['Грибное место','Проверь, что растёт у туалета.',[-2,-12.7],'Собрать лисички'],['Чистая вода кончилась','Набрать воды у лодок. На кухне её вскипятим.',pier,'Набрать воды'],['Дымовая завеса','Сварить суп, пока все меняются местами.',stove,'Готовить суп']],
 [['Снова на воду','У ребят барахлит мотор.',pier,'Завести Чих Пыха'],['Второй мотор встал','Подойти к голубой лодке.',[-310,-481],'Взяться за цепь'],['Неквалифицированная работа','Везём вторую лодку до поворота. Дальше — вдвоём за цепь.',[-274,-204],'Перехватить цепь'],['Медленно к берегу','Довести обе лодки до стоянки.',launch,'Выгрузиться']],
 [['Кто здесь хозяйничал?','Ржавый зовёт посмотреть на стол.',stove,'Осмотреть припасы'],['Магия сладкого','Осталось проверить пикап.',car,'Поискать «Пикник»'],['Последний вечер','Поделить один батончик на всю компанию.',fire,'Разделить поровну']]
]
let progress={day:0,stage:0,x:-10,z:-1,yaw:1.91,aboard:false,evening:false},prefs={volume:84,captions:true,player:5,easy:false,eco:false,sound:true,tease:true,absurd:true,rough:false,drink:true}
let state={...progress},mode='title',back='play',t=0,dt=0,stepT=0,camTilt=.26,cameraYaw=1.38,walking=0,joy=[0,0],keys={},drag=null,auto=false,route=[],toastEnd=0,match=null,wet=false,ctx,anchorAudio,ambient=0
let storage=true, mixSound
function read(k,def){try{return JSON.parse(localStorage.getItem('shal6'+k))??def}catch{return def}}
function write(k,v){try{localStorage.setItem('shal6'+k,JSON.stringify(v))}catch{storage=false}}
prefs={...prefs,...read('options',{})}
reduced=prefs.eco;high=!reduced&&prefs.high;resize()
const at=(d,n)=>state.online?false:state.wild?d===2&&n===2&&!!match?.sup:state.day===d&&state.stage===n
const wildPoints={table:stove,fire,car,pine:berry[4],pier,range:[6,-1.7],mush:[-2,-12.7],wood:[-13,-3.3],fruit:berry[3],
 home:launch,sup:beachWater,lake0:bay,lake1:[waters[1].x,waters[1].z],lake2:[waters[2].x,waters[2].z]}
function playWild(kind){
 if(kind==='fish'){angling.reset();goFish();return}
 if(kind==='range')return shootGame()
 if(kind==='sup')return supGame()
 const activities=campGames({panel,resume,next:()=>life.complete(kind),tone,story,ctx:()=>({state,easy:prefs.easy})})
 ;({fruit:activities.berryGame,mush:activities.mushrooms,divide:activities.divide})[kind]()
}
const life=wildUI({album:back=>photos.show(back,state.trip),rooms,scene:cutScene,leverage,
 ctx:()=>({state,prefs,touch,walking}),panel,resume,save:checkpoint,read,title,choose,start,notify,
 autosave:()=>write('wild',state),move:changePosition,guide:navigate,exchange,speak,room,
 stories:(id,leave)=>talkTo(crew[id],leave),positions:(k,id)=>k==='bed'?bed(id):wildPoints[k],play:playWild,
 volume:rock=>{if(prefs.sound){anchorAudio?.pause();anchorAudio=new Audio(sounds[rock?0:1]);anchorAudio.play().catch(()=>{})}},
 portrait:id=>portrait(crew[id]),map:()=>!state.aboard&&abs(state.x)<19&&abs(state.z)<16?campPlan(state,{...wildPoints,car:state.wild.parked?[-7,1.8]:car},bed):mapView(true),occupation:id=>occupation(crew[id]),
 friend:()=>!state.aboard&&nearestFriend(),dog:nearDog,pet:()=>{earn('dog');petStart=t;petUntil=t+15;notify('Тайга виляет хвостом и идёт за тобой.');tone(190,.16,.12,80)}
})
const baseStage=()=>state.free?(state.aboard?['Свободное плавание','У лагеря можно сойти на берег.',launch,'Причалить']:['Прогулка','У воды можно сесть в лодку.',pier,'Выйти на озеро']):days[state.day][state.stage]|| (state.stage===days[state.day].length?['Вечер у костра','Собраться за столом под тентом.',stove,'Ужинать']:[room(state.player),roomB(state.player)?'Иваныч и Чих ещё не всё обсудили.':'В домике уже шуршат спальниками.',bed(state.player),'Лечь на нары'])
function stage(){
 if(state.online)return ['Компания','',state.aboard?launch:pier,'В комнату']
 if(state.wild)return life.stage()
 const task=baseStage(),id=state.player
 if(id===0&&at(0,1))return [task[0],'Держи свой край. Иваныч ведёт по тропе.',...task.slice(2)]
 if(id===2&&at(3,0))return [task[0],'Собери ребят у машин. За черникой!',...task.slice(2)]
 if(id===0&&at(3,4))return [task[0],'У ручья сапог уходит в грязь.',task[2],'Дать руку']
 if(id===2&&at(6,0))return [task[0],'Посмотри, что осталось на столе.',...task.slice(2)]
 return task
}
const target=()=>stage()[2]
const D=([x,z])=>hypot(state.x-x,state.z-z)
const radius=()=>state.aboard?18:state.day===3&&state.stage>0&&state.stage<=5?5:state.day===0&&state.stage===1?4:2.55
function tone(f,len=.13,vol=.09,end=f,wait=0,type='sine'){
 if(!prefs.sound)return
 try{
 ctx??=new (window.AudioContext||window.webkitAudioContext)()
 if(ctx.state==='suspended')ctx.resume()
 mixSound??=surroundings(ctx)
 const a=ctx.createOscillator(),g=ctx.createGain(),start=ctx.currentTime+wait
 a.type=type;a.frequency.setValueAtTime(f,start);a.frequency.exponentialRampToValueAtTime(end,start+len)
 g.gain.setValueAtTime(.0001,start);g.gain.linearRampToValueAtTime(vol,start+.012);g.gain.exponentialRampToValueAtTime(.0001,start+len)
 a.connect(g);g.connect(ctx.destination);a.start(start);a.stop(start+len)
 }catch{}
}
function chime(){tone(550,.22);tone(825,.33,.06,825,.1)}
function notify(line,seconds=4){$('#speech').textContent=line;toastEnd=t+seconds}
function stopAuto(){auto=false;route=[]}
function setMode(m){
 quiet()
 againBoat.hidden=!(m==='play'&&state.parkedBoat)
 haul.hidden=!(m==='play'&&state.hauling)
 if(mode==='vignette'){camera.fov=56;camera.updateProjectionMatrix()}
 if(mode==='detail'){
   const v=$('#veil')
   v.onpointerdown=v.onpointermove=v.onlostpointercapture=null
 }
 if(mode==='photo'){
   camera.fov=56;camera.updateProjectionMatrix()
   $('#zoom').value=56;$('#photobar').hidden=true
 }
 const wild=!!state.wild&&m==='play'
 $('#ui').classList.toggle('freeWorld',wild)
 $('#pack').hidden=$('#people').hidden=$('#vitals').hidden=!wild
 $('#waterTalk').hidden=true
 $('#ui').classList.remove('contest')
 $('#ui').classList.toggle('angling',!!match?.fish)
 $('#hoist').hidden=true;$('#hoist').style.background='';$('#hoist').disabled=false
 $('#left').textContent='← Левее';$('#right').textContent='Правее →'
 $('#hoist').textContent=touch?'Поднять':'Поднять · E'
 $('#ui').classList.toggle('paddling',!!(match?.sup||match?.skip||match?.cup&&match?.balance))
 $('#reticle').hidden=!match?.shoot
 $('.track').hidden=!!match?.shoot
 mode=m;$('#roads').hidden=m!=='drive';$('#lean').hidden=!(m==='minigame'&&match?.balance);$('#ui').hidden=!['play','minigame'].includes(m);$('#veil').hidden=m==='drive'||m==='ride'||m==='photo'||!$('#ui').hidden;$('#veil').className=m
 $('#meters').hidden=m!=='minigame';$('#touch').hidden=!touch||!!match?.balance;$('#stick').hidden=m==='minigame';$('#ui').classList.toggle('mini',m==='minigame');$('#legend').hidden=touch
 keys={};drag=null;resetStick();if(m!=='play')stopAuto()
}
function panel(eyebrow,title,content,options,m='story'){
 setMode(m)
 $('#panel').innerHTML='<div class="eyebrow">'+eyebrow+'</div><h2>'+title+'</h2>'+content+'<div class="actions"></div>'
 for(let [label,fn] of options){let b=document.createElement('button');b.textContent=label;b.className=$('.actions').childElementCount?'secondary':'';b.onclick=()=>{tone(350,.1,.036,510);fn()};$('.actions').append(b)}
 $('#panel').scrollTop=0
 const lastVoice=[...$('#panel').querySelectorAll('[data-voice]')].at(-1)
 if(lastVoice)say(prefs,recorded(+lastVoice.dataset.voice,lastVoice.textContent))
}
const book=read('book',{})
function earn(id){
 if(!id||book[id])return
 book[id]=true
 write('book',book)
 const note=keepsakes.find(a=>a[0]===id)
 $('#seal').textContent='В дневнике · '+note[1]
 $('#seal').hidden=false
 clearTimeout(earn.timer)
 earn.timer=setTimeout(()=>$('#seal').hidden=true,3000)
}
function journal(ret=title){
 const total=keepsakes.filter(([key])=>book[key]).length
 const catches=read('trophies',{})
 const stats=['Окунь','Щука'].filter(n=>catches[n]).map(n=>n+' · '+catches[n].grams+' г · '+catches[n].bait)
 panel('Шалозеро · '+total+' из '+keepsakes.length,'Дневник поездок',(stats.length?'<div class="exchange"><b>Рекорды со спиннингом</b>'+stats.join('<br>')+'</div>':'')+collection(book),[['Назад',ret]],'journal')
}
const highlights=[
 [1,-64,-27,-2.36],[2,-311,-657,-2.66],[2,-1342,-789,-1.57],
 [3,166,-273,2.7],[0,6,-1.65,pi],[1,-311,-477,1.3],[0,-.4,2.8,0]
]
function chapters(){
 panel('Поездка · Быстрый старт','Выбери день',
   '<p>Можно начать с утра или сразу перейти к событию. Основное сохранение останется на месте.</p><div id="chapters"></div>',
   [['В меню',title]],'chapters')
 titles.forEach((name,day)=>{
   const row=document.createElement('div')
   const [stage,x,z,yaw]=highlights[day]
   row.innerHTML='<b>'+(day+1)+'</b><span>'+name+'</span><button class="secondary">С утра</button><button>К событию</button>'
   row.children[2].onclick=()=>start({...progress,day,replay:true})
   row.children[3].onclick=()=>start({...progress,day,replay:true,stage,x,z,yaw,aboard:[1,2,5].includes(day)})
   $('#chapters').append(row)
 })
}
function stroll(ret=title){
 const spots=[
  ['Хижины',-10,-1,1.52],['Тропа',-70.6,-33.5,-2.39],['У лодок',-129,-41,-1.8],
  ['Боровина',76,-80,2.88],['Закат на озере',-400,-520,-1.52,21],['Пляж',-1338,-795,-1.4,13],
  ['Ночной костёр',-3,1.9,1.76,23]
 ]
 panel('Без заданий','Свободная прогулка','<p>Выбери место. В паузе можно сменить время суток, перейти в другую точку или сделать открытку.</p>',
  [...spots.map(([name,x,z,yaw,hour=11])=>[name,()=>start({...progress,day:1,stage:0,x,z,yaw,free:true,hour,evening:hour>21,aboard:x< -200})]),['Назад',ret]],'stroll')
}
function timeOfDay(){
 panel('Прогулка · Свет и погода','Время суток','',
   [...[[8,'Утро'],[14,'День'],[21,'Закат'],[23,'Ночь'],[13,'Дождь']].map(([hour,name])=>[name,()=>{
     state.hour=hour;state.rain=name==='Дождь';state.evening=hour>21;resume()
   }]),['Назад',pause]])
}
function photo(){
 setMode('photo')
 $('#photobar').hidden=false
 $('#snap').onclick=()=>{
   renderer.render(scene,camera)
   const spot=state.aboard?'По волнам':D(pier)<20?'У лодок':hypot(state.x,state.z)<20?'У хижин':state.x>15?'На боровине':'Тропа к озеру'
   postcard(canvas,state.free?'Прогулка':'День '+(state.day+1),spot)
   earn('photo')
 }
 $('#backphoto').onclick=resume
 $('#zoom').oninput=e=>{camera.fov=+e.target.value;camera.updateProjectionMatrix()}
}
// Render the lake and the posed pair separately so the postcard keeps
// its framing on a phone, irrespective of the player's gameplay camera.
const anglers=[]
function trophy(record){
 const {player:id,grams,name}=record
 const water=waters[record.spot??0],yaw=water.yaw
 const w=1200,h=800,rt=new T.WebGLRenderTarget(w,h,{samples:2})
 rt.texture.colorSpace=T.SRGBColorSpace
 const view=new T.PerspectiveCamera(54,w/h,.1,3200)
 view.position.set(water.x+sin(yaw)*8,1.28,water.z+cos(yaw)*8)
 view.lookAt(view.position.x+sin(yaw),1.22,view.position.z+cos(yaw))
 const studio=new T.Scene(),lens=new T.PerspectiveCamera(30,w/h,.04,10)
 const model=anglers[id]??=makeActor(studio,id)
 studio.add(model)
 const {hands,elbows,head}=model.userData
 const len=fishLength(record)*1.2
 const fish=fishModel(name==='Щука')
 hands.forEach((arm,i)=>{
   const reach=Math.min(.235,len*.26)
   if(elbows){
     const x=(i?reach:-reach)-arm.position.x
     const dy=1.115/model.scale.y-arm.position.y,dz=.538/model.scale.z-arm.position.z
     const a=.313,b=.342
     const span=Math.hypot(dy,dz),distance=Math.min(a+b,Math.hypot(span,x))
     const bend=Math.acos(cl((distance**2-a*a-b*b)/(2*a*b),-1,1))
     const direction=new V(x,dy,dz).normalize()
     const aim=new T.Quaternion().setFromUnitVectors(new V(0,-1,0),direction)
     arm.quaternion.copy(aim);arm.rotateX(Math.atan2(b*sin(bend),a+b*cos(bend)))
     elbows[i].rotation.set(-bend,0,0)
     return
   }
   arm.quaternion.setFromUnitVectors(new V(0,-1,0),new V((i?reach:-reach)-arm.position.x,-.245,.46).normalize())
 })
 head.rotation.set(.029,-.12,.048)
 fish.scale.setScalar(len);fish.position.set(0,1.142,.538);fish.rotation.z=.049
 const light=new T.DirectionalLight(0xffefd7,2.1),rim=new T.DirectionalLight(0xffcb88,3.8)
 light.position.set(-2,3,3);rim.position.set(1,2,-3)
 studio.add(fish,light,rim,new T.HemisphereLight(0xfffffa,0xd5ccaf,1.75))
 lens.position.set(-.04,1.4,3.07);lens.lookAt(-.264,1.367,0)
 const data=new Uint8Array(w*h*4),clear=renderer.autoClear
 const hidden=[...crew.map(c=>c.m),boat,tow],visible=hidden.map(o=>o.visible)
 const oldSky=sky.position.clone()
 try{
   renderSpinning({m:null})
   hidden.forEach(o=>o.visible=false)
   sky.position.copy(view.position)
   renderer.setRenderTarget(rt);renderer.render(scene,view)
   renderer.autoClear=false;renderer.clearDepth();renderer.render(studio,lens)
   renderer.readRenderTargetPixels(rt,0,0,w,h,data)
 }finally{
   renderer.setRenderTarget(null);renderer.autoClear=clear;rt.dispose()
   hidden.forEach((o,i)=>o.visible=visible[i]);sky.position.copy(oldSky)
   studio.remove(model)
 }
 const card=document.createElement('canvas'),g=card.getContext('2d')
 card.width=w;card.height=h
 const pixels=g.createImageData(w,h)
 for(let row=0;row<h;row++)pixels.data.set(data.subarray(row*w*4,(row+1)*w*4),(h-row-1)*w*4)
 g.putImageData(pixels,0,0)
 const fade=g.createLinearGradient(0,0,0,h)
 fade.addColorStop(0,'#08282555');fade.addColorStop(.28,'#08282500');fade.addColorStop(.6,'#08282500');fade.addColorStop(1,'#062522f5')
 g.fillStyle=fade;g.fillRect(0,0,w,h)
 g.strokeStyle='#fffbdfac';g.lineWidth=2;g.strokeRect(21,21,w-42,h-42)
 g.fillStyle='#103934';g.fillRect(54,58,358,54)
 g.fillStyle='#ffe0a2';g.font='bold 22px system-ui';g.fillText('КАРЕЛИЯ   /   ШАЛОЗЕРО',76,93)
 g.fillStyle='#fff7e2';g.font='bold 76px Georgia';g.fillText(name+' · '+grams+' г',58,675)
 g.font='500 29px system-ui';g.fillStyle='#ffdb90'
 g.fillText(crew[id].name+'   /   '+water.name+'   /   '+(record.rig??lures[record.bait].name),62,739)
 return card.toDataURL('image/jpeg',.94)
}
const portraits=[],studioModels=[]
function portrait(person,angle=null,full=false){
 if(angle===null&&portraits[person.id])return portraits[person.id]
 const studio=new T.Scene(),lens=new T.PerspectiveCamera(26,1,.05,12)
 // Copy just the visible hierarchy. Cloning the root would serialize the
 // whole rig and its texture maps through userData on every turn.
 const model=studioModels[person.id]??=new T.Group()
 if(!model.children.length)for(const child of person.m.children)model.add(copyRig(child))
 const joints=person.m.userData
 const original=[],copy=[]
 person.m.traverse(o=>original.push(o));model.traverse(o=>copy.push(o))
 const part=node=>copy[original.indexOf(node)]
 part(joints.tool).visible=false
 part(joints.eyes).scale.y=1
 expression(part(joints.head),0)
 if(joints.hat)part(joints.hat).visible=false
 for(const v of [...joints.feet,...joints.knees])part(v).rotation.set(0,0,0)
 if(!joints.spine){
   part(joints.head).rotation.set(.012,.065,.028)
   joints.hands.forEach((v,i)=>part(v).rotation.set(-.07,0,(i?1:-1)*.08))
 }
 model.scale.setScalar(1)
 model.visible=true
 model.position.set(0,0,0)
 model.rotation.set(0,angle??-.28,0)
 model.children[0].position.y=0
 model.children[0].rotation.set(0,0,0)
 if(joints.spine){
   const rig={id:person.id}
   for(const name of ['body','head','spine','hands','feet','knees','ankles','elbows']){
     const v=joints[name]
     rig[name]=Array.isArray(v)?v.map(part):part(v)
   }
   pose(rig,1.1,0,0,false,false,true)
 }
 const rim=new T.DirectionalLight(0xffdba8,3.8)
 rim.position.set(1,2,-3);studio.add(rim)
 const key=new T.DirectionalLight(0xffefdb,2.05)
 key.position.set(-2,3,3)
 studio.add(model,new T.HemisphereLight(0xffffff,0xdfd7b6,1.95),key)
 studio.background=new C([0x745a30,0x74433b,0x536445,0x456877,0x477066,0x3a5874][person.id])
 lens.position.set(0,1.67,2.07);lens.lookAt(0,1.619,0)
 if(illustrated&&!full){
   lens.fov=9.9;lens.updateProjectionMatrix()
   lens.position.set(0,1.65,2.92);lens.lookAt(0,1.585,0)
 }
 if(full){lens.position.set(0,1.24,illustrated?4.44:4.84);lens.lookAt(0,illustrated?.898:.993,0)}
 const size=angle===null?320:600,rt=new T.WebGLRenderTarget(size,size,{samples:2})
 rt.texture.colorSpace=T.SRGBColorSpace
 renderer.setRenderTarget(rt);renderer.render(studio,lens)
 const data=new Uint8Array(size*size*4)
 renderer.readRenderTargetPixels(rt,0,0,size,size,data)
 renderer.setRenderTarget(null);rt.dispose()
 const c=document.createElement('canvas'),g=c.getContext('2d')
 c.width=c.height=size
 const pixels=g.createImageData(size,size)
 for(let row=0;row<size;row++)pixels.data.set(data.subarray(row*size*4,(row+1)*size*4),(size-row-1)*size*4)
 g.putImageData(pixels,0,0)
 const url=c.toDataURL()
 if(angle===null)portraits[person.id]=url
 return url
}
function choose(ret=title,playing=false){
 const current=playing?state.player:prefs.player
 function select(id){
   prefs.player=id;write('options',prefs)
   if(playing){cast(id);checkpoint();resume();notify('Теперь ты — '+nicknames[id]+'. '+room(id)+'.')}
   else {cast(id);ret()}
 }
 function studio(id,angle=-.28,full=false){
   const rotate=step=>studio(id,angle+step,full)
   panel(room(id)+' · '+realNames[id],nicknames[id],
     '<div id="showcase"><img alt="'+nicknames[id]+'" src="'+portrait(crew[id],angle,full)+'">'+
     '<div class="turns"><button id="turnBack" aria-label="Повернуть влево">↶</button><button id="closer">'+(full?'Лицо':'В полный рост')+'</button><button id="turnNext" aria-label="Повернуть вправо">↷</button></div></div>'+
     '<p class="talent">'+traits[id]+'</p>',
     [['Играть за героя',()=>select(id)],['←',()=>studio((id+5)%6,angle,full)],['→',()=>studio((id+1)%6,angle,full)],['Все герои',()=>choose(ret,playing)]],'choose')
   const view=$('#showcase img')
   view.draggable=false
   view.title='Потяни в сторону, чтобы повернуть'
   let start,frame
   view.onpointerdown=e=>{
     if(!e.isPrimary||e.button!==0)return
     view.setPointerCapture(e.pointerId)
     start={x:e.clientX,angle}
   }
   view.onpointermove=e=>{
     if(!start||!view.hasPointerCapture(e.pointerId))return
     angle=start.angle+(e.clientX-start.x)*pi/view.clientWidth
     if(!frame)frame=requestAnimationFrame(()=>{
       frame=null
       if(view.isConnected)view.src=portrait(crew[id],angle,full)
     })
   }
   view.onlostpointercapture=()=>{start=null}
   $('#turnBack').onclick=()=>rotate(-pi/4)
   $('#turnNext').onclick=()=>rotate(pi/4)
   $('#closer').onclick=()=>studio(id,angle,!full)
 }
 panel('Компания · '+room(current),'За кого играем?',
   '<div id="cast"></div><small>У каждого свои реплики и соседи по хижине. '+(playing?'Задание продолжится с места остановки.':'В паузе можно сменить героя.')+'</small>',[['Рассмотреть героев',()=>studio(current)],['Назад',ret]],'choose')
 for(const id of [5,0,1,2,3,4]){
   const b=document.createElement('button')
   b.className='person'+(current===id?' chosen':'')
   b.innerHTML='<img alt="" src="'+portrait(crew[id])+'"><strong>'+nicknames[id]+'</strong><span>'+realNames[id]+' · '+room(id)+'</span><em>'+taglines[id]+' · '+traits[id]+'</em>'
   b.onclick=()=>select(id)
   $('#cast').append(b)
 }
}
const focusCamp=focusPass(renderer,scene,camera)
function contactShade(parent,w,d,strength,y=.009,z=0){
 const shade=new T.Mesh(new T.PlaneGeometry(w,d),new T.ShaderMaterial({
   transparent:true,depthWrite:false,uniforms:{opacity:{value:strength}},
   vertexShader:'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec2 v; uniform float opacity;void main(){gl_FragColor=vec4(.04,.021,.01,opacity*pow(max(0.,1.-dot(v,v)),2.));}'
 }))
 shade.name='contact';shade.rotation.x=-pi/2;shade.position.set(0,y,z);parent.add(shade)
}
contactShade(dog,.76,1.45,.49)
dog.traverse(o=>{if(o.name==='paw')contactShade(o,.182,.241,.75,-.023,.019)})
for(const person of crew){
 contactShade(person.m,1.1,.835,.39)
 for(const ankle of person.m.userData.ankles??[])contactShade(ankle,.302,.526,.71,-.086,.049)
}
let cut='',cutAt=0
function leverage(){return .5+.5*sin((t-cutAt)*3.2)}
function cutScene(key,time,label,line,opts){
 if(cut!==key||mode!=='vignette')cutAt=t
 cut=key
 panel(time,label,'<p>'+line+'</p>',opts,'vignette')
}
function rooms(exit=title,key='B'){
 const b=key==='B'
 cutScene(key,'Шалозеро  /  Изнутри',b?'Корпус Б':'Корпус А',b?'Иваныч и Чих. Красные стены и разговоры до четырёх.':'Андрей, Карел, СТС и Ржавый. Здесь помещаются все.',[
   [b?'В корпус А':'В корпус Б',()=>rooms(exit,b?'A':'B')],['Назад',exit]])
}
const bulb=new T.PointLight(0xffdbac,0,6,1.56)
scene.add(bulb)
function renderCut(){
 const age=t-cutAt,slide=sin(age*.37)*.19
 const frame=(from,to)=>{
   camera.position.set(...from);camera.lookAt(...to)
   const w=Math.min(.46,$('#panel').offsetHeight/innerHeight)
   camera.projectionMatrix.elements[9]=-w*.78
 }
 camera.fov=cl(68/Math.max(.5,camera.aspect)*1.39,53,102)
 camera.updateProjectionMatrix()
 marker.visible=dog.visible=false
 for(const c of crew)c.m.visible=false
 function place(id,x,z,angle,crouch=0){
   const m=crew[id].m;m.visible=true;m.rotation.set(0,angle,0)
   m.position.set(x,height(x,z)-crouch,z)
   animateMan(m,t,0)
   if(illustrated&&crouch)pose(m.userData,t,0,0,false,false,false,.77)
 }
 if(cut==='nightB'||cut==='nightA'){
   const b=cut==='nightB',{x,z}=cabins[b?0:1].position
   bulb.position.set(x,Y+2.35,z-.35);bulb.intensity=4.2
   for(const [j,id] of (b?[0,5]:[2,1,4,3]).entries()){
     const m=crew[id].m,s=j%2?1:-1,r=m.userData
     m.visible=true;animateMan(m,t,0)
     m.position.set(x+s*1.91,Y+1.174+(j>1?.97:0),z-.46)
     m.rotation.set(pi/2,0,s*.12,'XYZ')
     if(r.spine){
       r.head.rotation.set(-.19,-s*.61+.052*sin(age),.06)
       r.knees[j%2].rotation.x=.42;r.feet[j%2].rotation.x=-.26
       expression(r.head,1-r.eyes.scale.y,lipSync(id),.11,.48,-s*.25)
     }
   }
   camera.fov=cl(106/camera.aspect,74,114);camera.updateProjectionMatrix()
   frame([x+slide,Y+2.52,z-1.42],[x,Y+1.35,z+1.09])
 }else if(cut==='B'||cut==='A'){
   const {x,z}=cabins[cut==='B'?0:1].position
   bulb.position.set(x,Y+2.35,z+.31)
   bulb.intensity=state.wild&&clockHour()>22?4.7:8.6
   frame([x+slide,Y+1.76,z-1.95],[x-slide*.6,Y+1.33,z+.56])
 }else if(cut==='car'){
   const x=pickup.position.x+3,z=pickup.position.z-8
   frame([x-3.1+slide,Y+3.26,z+4.38],[x-.72,Y+1.16,z])
 }else if(cut==='circle'){
   for(let j=0;j<6;j++){
     const a=-1.52+.59*j
     place(j,2.4*sin(a),2.32*cos(a),pi+a)
   }
   frame([slide,Y+2.34,-3.9],[0,Y+1.29,.94])
 }else if(cut==='path'){
   frame([-73,height(-73,-35)+1.78,-35],[-67,height(-67,-29)+1.45,-29])
 }else{
   const pine=cut==='pine',x=pine?130:168,z=pine?-127:-277,y=height(x,z)
   const creek=cut==='creek',alert=cut==='bear'
   if(creek){
     place(0,x,z,0,.6);place(2,x+1.1,z+.41,-1.69);place(5,x-1.11,z+.45,1.69);place(3,x+1.9,z-1,-1.1)
     const dial=$('#rescueDial')
     if(dial){
       dial.style.left=leverage()*100+'%'
       crew[0].m.position.y+=leverage()*.126
     }
     if(illustrated){
       for(const id of [2,5])pose(crew[id].m.userData,t,0,0,true,false,false,.84)
       const rig=crew[0].m.userData
       pose(rig,t,0,0,true,false,false,.37)
       rig.head.rotation.x=-.26
     }
     frame([x+slide,y+1.96,z+3.65],[x,y+.83,z])
   }else{
     place(0,x-1.39,z,.12);place(2,x+.93,z-.92,2.55)
     place(3,x-2.82,z-2.62,.56);place(5,x+1.95,z+.25,-2.62)
     frame([x+.15+slide,y+2.05,z+3.63],[x,y+1.51,z-2.18])
   }
   bear.visible=alert
   if(alert){
     bear.position.set(x,height(x,z-5.7),z-5.7)
     bear.rotation.y=.12
     bear.scale.y=.74+.25*T.MathUtils.smoothstep(age,0,.84)
   }
 }
}

const wear=id=>prefs.outfits?.[id]??(state.rain?2:state.aboard?1:0)
const seat=skiff(scene,true)
seat.visible=false
function lakeClothes(r,active){
 for(const name of ['jersey','sleeve0','sleeve1','collar']){
   const part=r.body.getObjectByName(name)
   if(!part)continue
   if(!part.sunny){
     part.sunny=part.material
     part.indigo=part.material.clone()
     part.indigo.onBeforeCompile=shader=>{
       shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        float print=dot(diffuseColor.rgb,vec3(.31,.52,.17));
        diffuseColor.rgb=mix(vec3(.156,.209,.242),vec3(.026,.05,.083),smoothstep(.056,.41,print));
       `)
     }
   }
   part.material=active?part.indigo:part.sunny
 }
}
let detailPose=0,emotion=0
let detailId=6,detailTime=0,detailAngle=0,detailNear=false,slow=false,detailSlot=1,detailAction=false
function detail(id,initialPose=0){
 emotion=0;detailPose=initialPose;detailId=id;detailTime=0;detailNear=false;detailAction=false;slow=false
 detailAngle=initialPose===1?.08:id===6?-.61:id>6?.03:id===0?.34:.22
 const switchTo=n=>()=>detail(n)
 const label=id===6?'Тайга':id>6?id===7?'Окунь':'Щука':nicknames[id]
 const opts=[['←',switchTo((id+8)%9)],['→',switchTo((id+1)%9)],
   ['Ближе',()=>{detailNear=!detailNear;$('.actions button:nth-child(3)').textContent=detailNear?'Дальше':'Ближе'}]]
 if(id<7){
   const action=id===6?'Позвать':'В движении'
   opts.push([action,()=>{
     detailAction=!detailAction;detailTime=0;detailPose=0
     if(id===0&&illustrated)$('#pose').textContent='Руки в боки'
     $('.actions button:nth-child(4)').textContent=detailAction?'В покое':action
   }])
 }else{
   opts.push(['Приманка',()=>{detailSlot=(detailSlot+1)%4;detailTime=0}],
     ['× 0,25',()=>{slow=!slow;$('.actions button:nth-child(5)').textContent=slow?'× 1':'× 0,25'}])
 }
 if(id===0&&illustrated)opts.push([initialPose===1?'Сковорода':'Руки в боки',()=>{
   detailPose=(detailPose+1)%3
   detailAction=false;detailTime=0
   $('.actions button:nth-child(4)').textContent='В движении'
   $('#pose').textContent=['Руки в боки','Сковорода','В полный рост'][detailPose]
   detailNear=false
   $('.actions button:nth-child(3)').textContent='Ближе'
   detailAngle=[.34,.08,-.42][detailPose]
 }])
 if(id<6&&illustrated){
   const labelWear=()=>['По погоде','В лагере','Жилет','Дождевик'][(prefs.outfits?.[id]??-1)+1]
   const index=opts.length+1
   opts.push([labelWear(),()=>{
     prefs.outfits??={}
     const k=(prefs.outfits[id]??-1)+1
     if(k===3)delete prefs.outfits[id]
     else prefs.outfits[id]=k
     write('options',prefs)
     $('.actions button:nth-child('+index+')').textContent=labelWear()
   }])
   opts.push(['Мимика',()=>{
     emotion=(emotion+1)%4
     $('.actions button:nth-child('+(index+1)+')').textContent=['Мимика','Прищур','Улыбка','Говорит'][emotion]
   }])
   if(!id&&lakeTake)opts.push(['Чих · 2025',()=>detail(0,3)])
 }
 opts.push(['Компания',switchTo(0)],['Тайга',switchTo(6)],['Поклёвка',switchTo(id===7?8:7)],['Назад',title])
 panel('Шалозеро',label,'',opts,'detail')
 if(id===0&&illustrated)$('.actions button:nth-child(5)').id='pose'
 let start
 const veil=$('#veil')
 veil.onpointerdown=e=>{
   if(mode!=='detail'||e.target!==veil)return
   start=[e.clientX,detailAngle];veil.setPointerCapture(e.pointerId)
 }
 veil.onpointermove=e=>{
   if(mode==='detail'&&start&&veil.hasPointerCapture(e.pointerId))detailAngle=start[1]+(e.clientX-start[0])*5/innerWidth
 }
 veil.onlostpointercapture=()=>{start=null}
}
function showDetail(){
 const id=detailId,pet=id===6,near=detailNear
 detailTime+=dt*(slow&&id>6?.25:1)
 const time=detailTime
 if(id>6){
   const slot=detailSlot,pike=id===8,cycle=time%6.6,bite=cycle>=4
   const a=T.MathUtils.smoothstep(cycle,.23,3.98)
   const target={pike,catch:{name:pike?'Щука':'Окунь',grams:pike?1750:485},
     x:.036*sin(4*time),y:16+(pike?1.12:.87)-(pike?.61:.48)*a,z:1.55+.18*(1-a),seed:2,heading:pi,
     state:cycle>3.74?'attack':'follow',timer:max(0,(cycle-3.74)*.51)}
   const m={preview:true,macro:near,orbit:detailAngle,site:0,depth:1.55,elapsed:time,bearing:0,
     scale:pike?1.149:.728,log:{slot,gauge:1,leader:1},bait:lures[slot],bottom:2.6,
     phase:bite?'bite':'retrieve',speed:bite?0:.97,spin:min(4,cycle)*14,point:()=>({x:0,y:16}),
     station:[{x:0,y:0}],boat:{x:0,y:0},school:[target],targetFish:bite?target:null,
     timer:max(0,cycle-4)*.36,margin:min(.32,$('#panel').offsetHeight/innerHeight)}
   const heading=target.catch.name+' · '+lures[slot].name
   if($('#panel h2').textContent!==heading)$('#panel h2').textContent=heading
   drawUnder(renderer,m,camera.aspect);return
 }
 stepScene()
 for(const c of crew)c.m.visible=c.id===id
 marker.visible=false;dog.visible=pet
 const model=pet?dog:crew[id].m
 const angle=-1.87
 model.position.set(-5.4,Y,1.15)
 model.rotation.set(0,angle+detailAngle,0)
 if(pet){
   const approach=detailAction?max(0,1-time/1.82):0
   model.position.addScaledVector(new V(sin(angle),0,cos(angle)),-3.15*approach)
   animateDog(time,dt,approach?1.73:0,.14,detailAction&&!approach,detailAction)
 }
 else if(illustrated){
   const rig=model.userData
   rig.tool.visible=false
   if(detailPose!==1){
     const blink=max(0,1-abs((time+.69)%3.41-1.6)*11)
     expression(rig.head,blink,0,.16*max(0,sin(time)),.35+.32*cos(time*1.7),.68*sin(time*1.23))
   }
   if(detailPose===3){
     seatedTake(rig,time,lakeTake)
     model.rotation.y-=.19
     seat.visible=true
     seat.position.set(-343,.04+.041*sin(time*2.7),-742)
     seat.rotation.set(.021*sin(time*2.1),model.rotation.y,.024*cos(time*1.72),'YXZ')
     model.quaternion.copy(seat.quaternion)
     model.position.copy(seat.localToWorld(new V(0,.154,-1.34)))
     if(!wear(id))for(const name of ['sweater','cuffs'])rig.body.getObjectByName(name).visible=false
     lakeClothes(rig,true)
   }
   else if(detailPose===1)boatGesture(rig,time,boatTake)
   else if(detailAction)pose(rig,time,time*(id===0?5.55:7),id===0?.81:.89)
   else{
     pose(rig,time,0,0,false,false,true)
     rig.tool.visible=true
     if(rig.tool.userData.item!==id){
       rig.tool.clear();rig.tool.add(props[id].clone());rig.tool.userData.item=id
     }
     handle(rig,id,time,false)
   }
   if(emotion){
     const syllable=abs(sin(time*12.7)*cos(time*3.1))
     const blink=max(0,1-abs((time+.69)%3.41-1.6)*11)
     expression(rig.head,max(blink,emotion===1?.37:0),emotion===3?syllable:0,
       emotion===1?-.22:.29+.18*sin(time*3),[0,0,.98,.35][emotion],.63*sin(time*1.72))
   }
 }else animateMan(model,time*6,detailAction?1:0)
 const target=new V(-5.4,Y,1.15)
 target.y+=pet?(near?.626:.414):(near?1.416:.88)*model.scale.y
 if(pet&&near)target.addScaledVector(new V(sin(model.rotation.y),0,cos(model.rotation.y)),.38)
 const width=pet?(near?.62:.934):(near?.64:.52)
 const pan=detailPose===2
 if(pan){
   const meal=model.userData.tool.getObjectByName('supper')
   target.copy(meal.parent.localToWorld(new V(0,0,.035)))
   target.y=Y+1.089*model.scale.y
 }else if(id===0&&near)target.y=Y+1.505*model.scale.y
 if(detailPose===1&&near){
   const pivot=model.userData.head.getWorldPosition(new V())
   target.lerp(pivot,.66);target.y-=.036
 }
 if(detailPose===3){target.copy(model.position);target.y+=(near?1.062:.716)*model.scale.y}
 const span=(detailPose===3&&!near?1.91:pan?(near?.54:.93):pet?(near?.563:1.13):(near?(id===0?.785:1.06):2.39))*max(1,(pan?.78:width)/camera.aspect)
 const distance=span/(2*Math.tan(.208))
 camera.fov=.416*180/pi;camera.updateProjectionMatrix()
 const pitch=pan?.71:0
 camera.position.copy(target).add(new V(sin(angle)*distance*cos(pitch),pan?distance*sin(pitch):pet?.12:.225,cos(angle)*distance*cos(pitch)))
 camera.lookAt(target)
 camera.projectionMatrix.elements[9]=-(Math.min(.34,$('#panel').offsetHeight/innerHeight))+.02
 sky.position.copy(camera.position)
 if(detailPose===3){
   weather.reflect(renderer,camera,true,t,prefs.eco)
   const light=hemi.intensity
   hemi.intensity+=.94;renderer.render(scene,camera);hemi.intensity=light
 }
 else focusCamp(model)
 camera.fov=56;camera.updateProjectionMatrix()
}
const haul=document.createElement('button'),againBoat=document.createElement('button')
haul.id='haul';againBoat.id='boardAgain';haul.hidden=againBoat.hidden=true
document.body.append(haul,againBoat)
haul.onclick=()=>net.world.week.carry>=12?net.back():net.act('grip',net.world.week.carry)
function carryTogether(){
 const w=net.world.week
 const n=net.players.filter(p=>p.online&&p.activity==='safe').length
 haul.hidden=false;haul.disabled=w.carry<12&&w.grip.includes(state.player)
 haul.textContent=w.carry===12?'Донесли · В комнату':n<2?'Нужен ещё один игрок':(haul.disabled?'Держу':'Поднять вместе')+' · '+w.carry+'/12 · Руки '+w.grip.length+'/'+n
 const path=[[-3,-3],...trail.slice(1,12),[-129,-39]],dest=path[w.carry]
 const dx=dest[0]-state.x,dz=dest[1]-state.z
 const d=hypot(dx,dz),step=min(d,dt*6.2)
 if(d>.04){
  state.x+=step*dx/d;state.z+=step*dz/d;state.yaw=Math.atan2(dx,dz)
  stepT+=step*2.7
 }
 walking=min(1,d)
}
const trip=boatTrip({land,network:net,disembark:(parked,x,z,board)=>{
 state.parkedBoat=parked;state.aboard=false;state.x=x;state.z=z;cameraYaw=state.yaw+pi
 resume();againBoat.hidden=false
 againBoat.onclick=()=>{
  Object.assign(state,{x:parked.x,z:parked.z,yaw:parked.yaw,aboard:true,parkedBoat:null})
  setMode('ride');board()
 }
},scene,crew,boat,tow,title,animate:animateMan,canvas})
function goBoating(){
 state={...progress,day:1,stage:2,x:-668,z:-701,yaw:-.89,free:true,hour:15.5,aboard:true}
 cast(prefs.player);walking=0;setMode('ride');trip.open()
}
function title(){
 trip.close()
 if(net.active)net.stop()
 angling.reset()
 state={...progress};cast(prefs.player)
 match=null;journey=null

 let saved=read('save',null),opts=[]
 if(saved&&saved.day<7)opts.push(['Продолжить · '+(saved.day+1)+' день',()=>start(saved)])
 opts.push([saved&&saved.day<7?'Новая поездка':'В лагерь',()=>{if(saved&&saved.day<7)panel('Сначала','Новая поездка?','<p>Текущее сохранение заменится после старта.</p>',[['Начать',intro],['Назад',title]]);else intro()}],['Заезд через Пудож',()=>{let save=read('save',null);if(save&&save.day<7)panel('Сначала','Новая поездка?','<p>Прежнее сохранение заменится после начала недели.</p>',[['Поехали',pudozh],['Назад',title]]);else pudozh()}],['Настройки',()=>settings(title)])
 opts.splice(-1,0,['Герой · '+crew[prefs.player].name,()=>choose()],['Свободное выживание',life.menu],['Карельская олимпиада',sports.open],['Свободная рыбалка',weekend],['Рогатка',rangeMenu],['План лагеря',()=>survey(panel,wildPoints,read,write,title)],['По дням',chapters],['Прогулка',()=>stroll()],['Дневник',()=>journal()],['Альбом поездок',()=>photos.show(title)],['Изнутри хижин',()=>rooms()],['Крупным планом',()=>detail(6)])
 if(voiced)opts.splice(1,0,['Голоса компании',()=>samples(panel,prefs,crew,portrait,title,(i,x)=>closeUp.focus(i,x,wear(i)))])
 if(lakeTake)opts.splice(1,0,['Чих · 2025',()=>detail(0,3)])
 if(boatTake)opts.splice(1,0,['Чих · 2024',()=>detail(0,1)])
 opts.splice(1,0,['Играть по сети',()=>net.menu()],['На лодках',goBoating])
 panel('Шалозеро  /  Семь дней в Карелии','', '',opts,'title')
 $('#panel h2').outerHTML='<h1>Карельский<br>выживальщик</h1><div class="sub">Последний «Пикник»</div>'
 $('#panel').insertAdjacentHTML('afterbegin','<div class="stamp"><svg viewBox="0 0 118 63" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M5 45h108M22 51h74M38 57h42M50 62h18"/><path d="M24 45V11l-9 13h5L9 37h30L28 24h5L24 11M94 45V5L83 22h6L76 37h36L99 22h6L94 5" fill="#143531"/><path d="M39 44a20 20 0 0 1 40 0M59 10v7m-17-2 4 6m30-6-4 6M37 30l-5-3m49 3 4-3"/></svg></div>')
 $('#panel').insertAdjacentHTML('beforeend','<small>5.7 · Свои люди · '+(touch?'Сенсорное управление':'Клавиатура и мышь')+'</small>')
}
let journey=null
function pudozh(){
 panel('По пути · Пудож','Первая остановка','<p>Иваныч с дороги заходит в кафе. За стойкой скучает продавщица.</p>',[
  ['Что вы посоветуете?',()=>panel('Ответ продавщицы','Ничего.','<p>С обедом определились. В соседнем магазине вся компания покупает резиновые сапоги. Продавцы уверяют, что это последняя миланская коллекция.</p>',
    [['Сесть за руль',drive],['Сразу в лагерь',intro]])],
  ['Сразу в лагерь',intro]])
}
function drive(){
 state={...progress,x:105,z:-5,yaw:-pi/2};cast(prefs.player)
 journey={lane:0,hit:0,bump:0,i:0,bog:0,bank:1,z:-5,lateral:0,bounce:0,roll:0,vy:0,speed:3}
 setMode('drive')
 $('#roads').hidden=false
 $('#roadtext').textContent='Объезжай лужи · '+(touch?'кнопки внизу':'← и → или A и D')
 $('#skip').onclick=()=>{journey=null;intro()}
 $('#gas').onpointerdown=e=>{e.currentTarget.setPointerCapture(e.pointerId);if(journey)journey.boost=true}
 $('#gas').onlostpointercapture=()=>{if(journey)journey.boost=false}
 $('#steerL').onclick=()=>journey.lane=-1
 $('#steerR').onclick=()=>journey.lane=1
}
function driveTick(){
 const j=journey
 if(document.hidden)return
 state.x-=suspension(j,dt,j.boost)
 state.z=j.z
 j.bump=Math.max(0,j.bump-dt)
 if(j.i<ruts.length&&state.x<=ruts[j.i][1]){
   const [side]=ruts[j.i++]
   if(abs(state.z+5-side*.97)<1.25){
    j.hit++;j.bump=.65;j.bog=1.3;j.bank=side;j.vy=2.3;tone(123,.26,.12,38)
   }else tone(525,.12,.039)
   $('#roadtext').textContent=(j.bump?'Бух! Сковорода поехала.':'Обошли!')+' · В объезд '+(j.i-j.hit)+' / 7'
 }
 if(state.x<15){
   if(!j.hit)earn('dry')
   journey=null
   panel('У хижин · '+(7-j.hit)+' из 7 луж в объезд',j.hit?'Хорошо, что взяли сапоги':'Милан в целости','<p>Пикап у хижин. '+(j.hit?'Чих пересчитывает сковородки. Была одна, по звуку ехало девять.':'Карел проверяет чек. Сапоги ещё можно вернуть.')+'</p>',[['Выйти из машины',intro],['Ещё заезд',drive]])
 }
}
function intro(){
 const id=prefs.player
 panel('День первый · '+room(id),'Ты — '+nicknames[id],
   '<p>В корпусе Б у тента живут Иваныч и Чих. В корпусе А поместились Андрей, Карел, СТС и Ржавый.</p><p>Станчек приехал не с пустыми руками. А вот уехать с пустыми руками он очень хочет.</p><small>'+help()+'</small>',
   [['Начать неделю',()=>start({...progress,player:id})],['Сменить героя',()=>choose(intro)],['Назад',title]])
}
function help(){return touch?'Слева движение, справа проводи пальцем для обзора. Нажми ладонь для действия. «Идти» ведёт к цели.':'WASD или стрелки — движение, Shift — бег. Для обзора веди мышью с зажатой кнопкой. E — действие, F — идти к цели, M — карта, Esc — пауза.'}
function settings(ret){
 back=ret===title?'title':'pause'
 const labels=[['sound','Звуки'],['easy','Облегчить мини-игры'],['tease','Дружеские подколы'],['absurd','Абсурд'],['rough','Крепкие выражения'],['drink','Упоминания алкоголя']]
 panel('Игра и юмор','Настройки',labels.map(([k,name])=>'<label>'+name+'<input id="opt'+k+'" type="checkbox" '+(prefs[k]?'checked':'')+'></label>').join('')+'<small>Истории собраны из ваших поездок. В игровых диалогах есть вымышленные фразы.</small>',[['Готово',ret]],'settings')
 if(voiced){
   $('#panel h2').insertAdjacentHTML('afterend','<label>Громкость речи<input id="speechVolume" type="range" min="0" max="100" value="'+prefs.volume+'"></label><label>Субтитры в пути<input id="captions" type="checkbox" '+(prefs.captions?'checked':'')+'></label>')
   $('#speechVolume').oninput=e=>{prefs.volume=+e.target.value;write('options',prefs)}
   $('#captions').onchange=e=>{prefs.captions=e.target.checked;write('options',prefs)}
 }
 const quality=document.createElement('div')
 quality.className='weatherRow'
 const update=()=>[...quality.children].forEach((b,i)=>b.classList.toggle('active',i===(reduced?0:high?2:1)))
 for(const [i,name] of ['Лёгкая','Обычная','Детальная'].entries()){
   const b=document.createElement('button');b.textContent=name;quality.append(b)
   b.onclick=()=>{
     reduced=prefs.eco=i===0;high=prefs.high=i===2
     resize();update();write('options',prefs)
   }
 }
 $('#panel h2').after(quality);update()
 labels.forEach(([k])=>$('#opt'+k).onchange=e=>{prefs[k]=e.target.checked;write('options',prefs);if(!prefs.sound)anchorAudio?.pause()})
}
function restartDay(){
 panel('Текущее задание будет сброшено','Начать день заново?','',
   [['С начала дня',()=>start({...progress,day:state.day,yesterday:state.yesterday,bonds:state.bonds,replay:state.replay,player:state.player})],['Назад',pause]])
}
function pause(){
 if(state.hauling)return net.back()
 if(state.online)return net.lobby()
 if(state.wild){
   checkpoint()
   panel('День '+state.wild.day+' · '+crew[state.player].name,'Свободное выживание',
    '<p>'+help()+'</p><small>'+(storage?'Сохранено в этом браузере.':'Сохранение недоступно. Мир останется до закрытия страницы.')+
    ' Выбери цель на карте. Рюкзак открывает припасы, компания — разговоры и помощь. Спать можно в своём корпусе. В четыре утра ребята отведут тебя к нарам.</small>',
    [['Продолжить',resume],['Рюкзак',life.bag],['Карта',life.map],['Компания',life.team],['Дневник',life.diary],['Открытка',photo],['Настройки',()=>settings(pause)],['Главное меню',title]],'pause')
   return
 }
 if(state.free){
   panel('Шалозеро','Прогулка','<p>'+help()+'</p>',[['Продолжить',resume],['Куда пойдём?',()=>stroll(pause)],['Время суток',timeOfDay],['Открытка',photo],['Сменить героя',()=>choose(pause,true)],['Поговорить',()=>company(pause)],['Настройки',()=>settings(pause)],['Главное меню',title]],'pause')
   return
 }
 panel('День '+(state.day+1)+' из 7',titles[state.day],'<p>'+help()+'</p><small>'+(state.replay?'Отдельный день. Основное сохранение не изменится.':storage?'Игра сохраняется после каждого задания в этом браузере.':'Хранилище браузера недоступно. Прогресс живёт до закрытия страницы.')+'</small>',[['Продолжить',resume],['Сменить героя',()=>choose(pause,true)],['Поговорить',()=>company(pause)],['Настройки',()=>settings(pause)],['К цели',()=>{resume();navigate()}],['Дневник',()=>journal(pause)],['Открытка',photo],['В начало дня',restartDay],['Главное меню',title]],'pause')
}
function resume(){setMode('play');updateHud()}
function start(save){
 angling.reset();roadChat=null;match=null;walking=0;scattered=null;state={...save}
 state.trip??='solo-'+Date.now()
 walkCamp=campWalk();nextChat=t+9;reply=null;banterTurn=null;campTime=0
 cast(save.player??prefs.player);camTilt=.26;cameraYaw=state.yaw;chime()
 if(state.wild){life.sync();if(state.afterFish)life.recover()}
 checkpoint();resume()
 notify(state.wild?'Выбери место на карте или загляни в рюкзак.':state.free?'Свободная прогулка · В паузе есть выбор места и времени.':state.replay?'Отдельный день · Сохранение недели не изменится.':'Ориентир — золотой ромб. '+(touch?'Кнопка «Идти» ведёт к нему.':'Нажми F, чтобы добраться до него.'),5)
}
function checkpoint(){if(state.wild)write('wild',state);else if(!state.free&&!state.replay)write('save',state);stopAuto()}
function changePosition(p,yaw=state.yaw){state.x=p[0];state.z=p[1];state.yaw=yaw;cameraYaw=yaw}
let roadChat=null
function chatWhileMoving(){
 if(!prefs.tease||!roadChat||!walking||state.free||mode!=='play'||t<toastEnd||t<roadChat.at)return
 const [id,line]=roadChat.lines[roadChat.index++]
 const duration=say(prefs,recorded(id,line))
 if(!duration||prefs.captions)notify(crew[id].name+' · '+line,max(3.8,duration+.25))
 else toastEnd=t+duration+.25
 if(roadChat.index===roadChat.lines.length)roadChat=null
}
function interview(after){
 if(!prefs.tease){after();return}
 const [id,title,prompt,answers]=reports[state.day],me=state.player
 const host=id===me?(me===0?5:0):id
 const opening=id===me?exchange(me,prompt):exchange(host,prompt)
 const options=answers.map(([answer,reply,callback],index)=>[answer,()=>{
   const close=()=>{state.anecdote=callback;after()}
   const actor=id===me?host:me
   const response=id===me?me:host
   const pair=exchange(actor,answer)+exchange(response,reply)
   if(state.day===3&&index===0){
     panel('На боровине','Местные жители',pair,[['Работаю.',()=>{
       panel('А кем?','Сборщиком ягод',exchange(actor,'Сборщиком ягод.')+exchange(response,'Понял.'),[['Дальше',close]])
     }],['Дальше',close]])
   }else panel('Мобильная студия',title,pair,[['Дальше',close],['Другой дубль',()=>interview(after)]])
 }])
 panel('Шалозеро · День '+(state.day+1),title,opening+
  '<small>'+(id===me?'Ты ведёшь интервью. Выбери реплику для собеседника.':'Твой ответ · '+crew[me].name)+'</small>',
  [...options,['Выключить камеру',after]])
}
function next(line){
 const d=state.day,n=state.stage
 if(state.free){
   state.aboard=!state.aboard
   if(state.aboard)changePosition(launch,-pi/2)
   else changePosition(pier,pi/2)
   checkpoint();resume();return
 }
 const reward={'0-2':'safe','1-4':'stone','2-2':'board','3-4':'cup','4-3':'soup','5-3':'link','6-2':'picnic'}
 earn(reward[d+'-'+n])
 if((d===1&&n===1)||((d===2||d===5)&&n===0)){
  state.aboard=true;changePosition(launch,-pi/2)
 }
 if(state.aboard&&n===days[d].length-1){state.aboard=false;changePosition(pier,pi/2)}
 if(d===3&&n===3){state.yaw=-.73;cameraYaw=-.73}
 if(d===0&&n===2)changePosition(pier,pi/2)
 if(d===2&&n===1)changePosition([beachWater[0]+3,beachWater[1]+6],pi/2);if(d===2&&n===2)changePosition(beachWater,pi/2)
 state.stage++
 const lines=onTheWay[state.day+'-'+state.stage]
 roadChat=lines?{lines,index:0,at:t+1.8}:null
 if(state.stage===days[d].length)state.evening=true
 if(at(3,4))line='Вместе к ручью. Не отстаём.'
 chime();checkpoint();resume();if(line)notify(line,5)
}
function story(title,body,line){panel('День '+(state.day+1)+' · '+titles[state.day],title,'<p>'+body+'</p>',[['Дальше',()=>next(line)]])}
function finish(){
 write('save',{day:7})
 const total=keepsakes.filter(([key])=>book[key]).length
 const album='<div class="exchange"><b>В дневнике '+total+' из '+keepsakes.length+'</b>'+
   keepsakes.filter(([key])=>book[key]).map(([,name])=>name).join(' · ')+'</div>'
 panel('Семь дней на Шалозере','Всем досталось','<p>Сейф на берегу. Медведь ушёл. Обе лодки на месте. Последний «Пикник» поделили на шестерых.</p><p>За дверью хижины снова светает. Через год — сюда же?</p>'+album,[['Дневник поездок',()=>journal(finish)],['Снимки недели',()=>photos.show(finish,state.trip)],['Ещё одна неделя',intro],['В меню',title]],'finish')
}
const chats=['А если мотор Большой Чих Пых, то я теперь запасной?','Завтра надо попросить якорь брякать поближе к берегу.','На шестерых сап маловат. Зато на дне места сколько угодно.','Дим, ты стакан-то где оставил?','Дым всегда выбирает того, кто только что пересел.','Иваныч, как руки? Цепь во сне не держишь?','А вдруг в машине ещё один?']
function sleep(){
 const id=state.player,day=state.day
 const line=prefs.tease?(roomB(id)?chats[day]:nightA[day]):'Обсуждаем день. Никто не спешит засыпать.'
 const echo=state.retort&&prefs.tease?'<small>С соседних нар доносится знакомое «'+state.retort.text+'»</small>':''
 const body='<p>'+line+'</p>'+echo
 cut=roomB(id)?'nightB':'nightA';cutAt=t
 const bedtime=()=>{if(prefs.tease&&roomB(id))say(prefs,recorded([0,5,0,5,5,0,5][day],line))}
 if(state.replay){
   panel(room(id)+' · Отбой','День пройден',body,[['Выбрать день',chapters],['В меню',title]],'vignette');bedtime()
   return
 }
 const last=state.day===6
 const [x,z]=bed(id)
 const yesterday={day,catch:catchReport(),soup:state.soup,reply:state.retort}
 const tomorrow=()=>start({...progress,yesterday,bonds:state.bonds,player:id,day:day+1,x,z,yaw:roomB(id)?2.05:-1.85})
 panel(room(id)+(roomB(id)?' · 01:45 → 04:00':' · 01:45'),'Перед сном',
   body+'<small>'+(last?'Завтра домой.':'Завтра — «'+titles[day+1]+'».')+'</small>',
   [[last?'Закончить поездку':'До утра',last?finish:tomorrow]],'vignette');bedtime()
}
function anchor(isRock){
 if(prefs.sound){anchorAudio?.pause();anchorAudio=new Audio(sounds[isRock?0:1]);anchorAudio.play().catch(()=>{})}
 const msg=isRock?'Звонкий металлический бряк.':'Глухой шлепок и тишина.'
 panel('Якорь за бортом','Здесь ловим?', '<p id="subtitle">'+(prefs.sound?'Прислушайся. Камни звенят, а ил глушит удар.':msg)+'</p>',
 [['Остаёмся',()=>isRock?next('Брякнуло! Вот здесь и ловим.'):notifyRetry()],['Ищем дальше',()=>!isRock?next('Ил. Тут нам ничего не светит.'):notifyRetry()],['Повторить',()=>anchor(isRock)],['Подпись',()=>$('#subtitle').textContent=msg]])
 function notifyRetry(){ $('#subtitle').textContent=msg+' Подумай ещё раз.'}
}
const pellet=group()
blob(0,0,0,.052,.052,.052,0xecc775)
flush(pellet)
const backstop=group()
for(let i=0;i<14;i++){
 box(7.95,Y+.17+i*.196,-2.81,5.13,.19,.09,i%2?0x485c50:0x43584b)
 for(let s of [-1,1])cy(7.95+s*2.35,Y+.17+i*.196,-2.756,.021,.022,iron,7,1,pi/2)
}
for(const x of [5.36,10.54])box(x,Y+1.39,-2.74,.116,2.78,.13,wood)
box(7.95,Y+2.882,-2.81,5.44,.112,.29,light)
flush(backstop,true,timberSurface)
const cables=cans.map(()=>{
 const wire=new T.Mesh(new T.CylinderGeometry(.008,.008,1,6),new T.MeshStandardMaterial({color:0xc2b692}))
 scene.add(wire);return wire
})
const crossbar=group()
bar([5.79,Y+2.52,-2.36],[10.12,Y+2.52,-2.36],.041,wood)
for(const x of [5.79,10.12])bar([x,Y,-2.36],[x,Y+2.57,-2.36],.052,dark)
flush(crossbar)
function personalBest(){return prefs.easy?'rangeEasy':'rangeBest'}
function rangeMenu(){
 const top=read(personalBest(),0)
 panel('Рогатка · '+crew[prefs.player].name,'Девять банок',
   '<p>Три серии по три банки. Сначала стойка, затем подвесы, в финале порывистый ветер. На весь турнир '+(prefs.easy?20:14)+' выстрелов.</p>'+
   '<p>Удерживай палец или кнопку мыши, веди прицел и отпусти. Высота банки 40 см. Чем сильнее натяжение, тем меньше падение и снос. Бери выше и на ход банки.</p>'+
   '<small>'+(touch?'': 'Стрелки или WASD — прицел. Удерживай E для натяжения. ')+
   'За центр и попадания подряд — бонус. Рекорд '+top+' очков.</small>',
   [['Начать турнир',()=>startTour()],['В меню',title]],'range')
}
function startTour(game=new Tournament(prefs.easy),onlineId=net.id){
 const sport=state.cup==='range',id=onlineId??(sport?state.player:prefs.player)
 state={...progress,online:onlineId!=null,day:4,stage:0,x:6,z:-1.7,yaw:pi,replay:true,range:true,cup:sport?'range':null}
 cast(id);walking=0
 match={shoot:true,tour:game,aim:7.95,height:Y+1.6,elevation:0,down:[],flight:0}
 setMode('minigame')
 updateHud()
 $('#tips').hidden=true;$('#touch').hidden=true
 $('#ui').classList.add('contest')
 updateTour()
}
function updateTour(){
 const m=match,g=m.tour
 const dx=aKey('KeyD','ArrowRight')-aKey('KeyA','ArrowLeft')
 const dy=aKey('KeyW','ArrowUp')-aKey('KeyS','ArrowDown')
 const event=g.tick(dt,dx,dy)
 if(event==='hit')photos.queue('hit','Банка, до свидания!',0)
 if(state.online&&event==='hit')net.score({hit:true})
 if(event)tone(event==='hit'?1120:176,.2,.11,event==='hit'?521:61)
 if(event&&(g.complete||!g.ammo)){
   const more=g.complete&&g.rack<2&&g.ammo>0
   const best=max(g.score,read(personalBest(),0))
   write(personalBest(),best)
   if(state.cup){
     if(more){g.rack++;g.resetRack();startTour(g)}
     else finishSport(g)
     return
   }
   match=null
   panel('Рогатка · '+g.score+' очков',more?'Стойка пуста!':g.hits===9?'Девять из девяти!':'Камешки кончились',
     '<p>Сбито '+g.hits+' из 9. Лучшая серия — '+g.best+'. Осталось выстрелов — '+g.ammo+'.</p><p>'+
     (more?(g.rack===0?'Банки повесили на верёвки. Теперь целься немного впереди.':'Следи за ветром. Снос фиксируется в момент выстрела.'):'Рекорд в этом режиме — '+best+'.')+'</p>',
     [[more?'Дальше':'Ещё турнир',()=>{if(more){g.rack++;g.resetRack();startTour(g)}else startTour()}],[state.online?'К компании':'В меню',state.online?net.back:title]],'range')
   return
 }
 const shot=g.shot
 m.aim=7.95+g.x;m.height=Y+1.6+g.y;m.elevation=g.y
 m.flight=shot?shot.duration-shot.elapsed:0
 m.travel=shot?.duration;m.drop=shot?.dy;m.drift=shot?.dx
 $('#day').textContent='Рогатка · '+(g.rack+1)+' / 3 · '+g.score+' очк.'
 $('#mission').textContent='Банки '+g.hits+'/9 · Выстрелов '+g.ammo
 $('#hint').textContent=g.note
 $('#barname').textContent=shot?'В полёте':g.held?'Натяжение '+Math.round(g.force*100)+'%':touch?'Зажми, прицелься и отпусти':'Зажми мышь или E и отпусти'
 $('#score').textContent='Снос '+(g.drift<0?'← ':'→ ')+Math.round(abs(g.drift)*100)+' см · Вниз '+Math.round(g.drop*100)+' см'
 $('.track').hidden=false
 $('.zone').style.left='78%';$('.zone').style.width='22%'
 $('.hand').style.left=100*g.force+'%'
}
function pointTour(e){
 const g=match.tour,p=new V(),ray=new T.Raycaster()
 ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},camera)
 if(ray.ray.intersectPlane(new T.Plane(new V(0,0,1),2.36),p))g.aim(p.x-7.95,p.y-Y-1.6)
}
function rangeConditions(m){
 const hits=m.down.filter(Boolean).length
 m.travel=.265+.035*hits
 m.drift=prefs.easy?0:[.31,-.42,.51][hits]
 m.drop=prefs.easy?0:4.905*m.travel*m.travel
 m.elevation=prefs.easy?0:.36
 $('#score').textContent=prefs.easy?(touch?'Коснись банки':'Клик по банке или E при совпадении'):
   'Снос '+(m.drift>0?'→':'←')+' '+Math.round(abs(m.drift)*100)+' см · Падение '+Math.round(m.drop*100)+' см'+(innerHeight<520?' · Бери выше и против ветра':'')
 $('#hint').textContent=prefs.easy?'Целься в банку.':'Бери выше и против ветра. Высота банки 40 см. '+(touch?'Коснись точки прицеливания.':'Клик или E. Высота прицела ↑ ↓.')
}
function shootGame(){
 match={shoot:true,phase:0,aim:7.95,down:[false,false,false],flight:0,misses:0,pending:[]}
 setMode('minigame')
 $('#reticle').hidden=false
 $('#barname').textContent='Банки · 0 из 3'
 rangeConditions(match)
 $('#tips').hidden=false
 $('#use').textContent='Выстрел'
}
function shoot(x=match.aim,y=Y+1.6+match.elevation){
 const m=match
 if(m.flight>0){
   // A second touch can arrive before the first pellet lands on slower GPUs.
   if(arguments.length&&m.pending.length<2)m.pending.push([x,y])
   return
 }
 m.aim=cl(x,5.62,10.28);m.height=cl(y,Y+.72,Y+2.56)
 const impact=m.aim+m.drift,h=m.height-m.drop
 m.target=cans.findIndex((can,i)=>!m.down[i]&&abs(impact-can.position.x)<(prefs.easy?.26:.19)&&abs(h-Y-1.6)<(prefs.easy?.33:.24))
 const nearest=cans.filter((_,i)=>!m.down[i]).sort((a,b)=>abs(a.position.x-impact)-abs(b.position.x-impact))[0]
 m.miss=abs(h-Y-1.6)>.23?(h>Y+1.6?'Бери ниже':'Бери выше'):impact>nearest.position.x?'Бери левее':'Бери правее'
 m.flight=m.travel
 tone(420,.12,.064,87)
}
function shootTick(){
 const m=match
 if(m.flight>0){
   m.flight=max(0,m.flight-dt)
   if(m.flight<=0){
     if(m.target<0){
       m.misses++
       $('#barname').textContent=!prefs.easy?m.miss+' · Промахов '+m.misses:prefs.tease?pick(['Да, вообще мимо. Ничего.','Я пока не понял, как целиться.','Банка не пострадала.']):'Мимо! Попробуй ещё раз.'
     }else{
       m.down[m.target]=t;tone(1150,.18,.091,475)
       const hits=m.down.filter(Boolean).length
       $('#barname').textContent='Банки · '+hits+' из 3'
       if(hits<3)rangeConditions(m)
       if(hits===3){
         state.shots=3+m.misses
         match=null
         if(state.wild)return life.complete('range')
         interview(()=>next('Все банки сбиты. Промахов за турнир — '+m.misses+'.'))
       }
     }
   }
 }else{
   if(m.pending.length){shoot(...m.pending.shift());return}
   m.phase+=dt*(prefs.easy?.77:1.28)
   m.aim=7.95+(prefs.easy?1.62:2)*sin(m.phase)
   if(!prefs.easy)m.elevation=cl(m.elevation+dt*.72*(aKey('ArrowUp','KeyW')-aKey('ArrowDown','KeyS')),0,.89)
 }
}
function minigame(name,n,end,speed=2){
 match={name,n,goal:n,end,speed,phase:0,value:0,center:.5,span:.16,wait:.23}
 setMode('minigame');$('#barname').textContent=name;$('#speech').hidden=true
}
function barTick(){
 const m=match;m.phase+=dt*m.speed*(prefs.easy?.7:1);m.wait-=dt;m.value=.5-.482*cos(m.phase)
 $('.zone').style.left=((m.center-m.span)*100)+'%';$('.zone').style.width=m.span*200+'%';$('.hand').style.left=(m.value*100)+'%'
 $('#score').textContent=m.n+' ост. · '+(touch?'Нажми ладонь':'E или пробел')+' в зелёной зоне'
 $('#tips').hidden=false;$('#use').textContent='Сейчас!'
}
function hit(){
 const m=match;if(m.wait>0)return
 if(abs(m.value-m.center)<=m.span){
  chime();m.n--;m.center=.28+rand()*.44;m.phase+=.51;m.wait=.32
  if(!m.n){match=null;m.end();return}
 }else{tone(130,.23,.115,63);m.wait=.23;$('#barname').textContent='Чуть мимо! Ещё раз.'}
 if(m.n)$('#barname').textContent=(abs(m.value-m.center)>m.span&&m.wait===.23?'Ещё раз · ':'')+m.name
}
function picnic(taken=0){
 if(taken===1)earn('milk')
 panel('У пикапа · Чай уже остыл','Где-то здесь…','<p>'+(taken?'В бардачке один чек. «Вологоша», две штуки.':'Ржавый спрашивает, не завалялось ли случайно ещё одного «Пикника».')+'</p>',[
 ['В бардачке',()=>picnic(1)],['Под сиденьем',()=>{story('Ооо, у нас ещё «Пикник» остался!','Один батончик. В лагере шестеро. Все уже слышали шуршание обёртки.');say(prefs,clipFor('take5_0'))}],['В багажнике',()=>picnic(2)]])
 if(taken===2)$('#panel p').textContent='Сапоги из последней миланской коллекции. Один почему-то до сих пор хлюпает.'
}
function exchange(id,text){
 return '<div class="speech"><img src="'+portrait(crew[id])+'" alt=""><div><b>'+crew[id].name+'</b><span data-voice="'+id+'">'+text+'</span></div></div>'
}
function speak(id,caption,heading,html,options){
 panel(caption,heading,html,options,'chat')
 closeUp.focus(id,$('#panel').querySelector('.speech:last-of-type')?.textContent||heading,wear(id))
}
function talkTo(friend,leave=resume){
 const id=friend.id,me=state.player
 if(id===me)return leave()
 const again=()=>talkTo(friend,leave)
 const opts=stories[id].map(([q,answer,more,reply],i)=>{
   const [other,alternate]=detours[id][i]
   function result(question,line){
     state.bonds??={}
     state.bonds[id]={day:state.day,me,question,topic:q}
     checkpoint()
     if(id===4)earn('tony')
     speak(id,'У костра · '+crew[me].name,friend.name,exchange(me,question)+exchange(id,line),
       [['А ещё…',again],['До встречи',leave]])
   }
   return [q,()=>speak(id,'Отвечает '+friend.name,q,exchange(id,answer),
     [[more,()=>result(more,reply)],[other,()=>result(other,alternate)],['К темам',again],['До встречи',leave]])]
 })
 const casual=[['Что берём с собой?',()=>speak(id,'Сборы',friend.name,
   exchange(id,['Сковородку. Её я понесу сам.','Якорь и спиннинги. Ещё воды набери.','Чистые стаканы. Чай по дороге попьём.','На всякий случай свисток.','Давай я понесу термос.','Перекус и молоко к завтраку.'][id]),[['Спасибо',leave]])]]
 const hello=prefs.tease?greetings[id][me]:'Хорошо здесь. До ближайшей деревни двадцать километров.'
 const memory=recollect(state,id),bond=state.bonds?.[id],yesterday=state.yesterday
 const recall=prefs.tease&&memory?[['Помнишь вчера?',()=>speak(id,'День '+(yesterday.day+1)+' · '+titles[yesterday.day],friend.name,
   exchange(id,memory)+(yesterday.reply?'<small>'+crew[yesterday.reply.id].name+' вчера за ужином · «'+yesterday.reply.text+'»</small>':''),
   [['А ещё…',again],['До встречи',leave]])]]:[]
 const repeat=prefs.tease&&bond?.me===me&&bond.day<state.day?'<small>Вспоминает твой вопрос · «'+bond.question+'»</small>':''
 speak(id,friend.name+' · '+occupation(friend),'За разговором',exchange(id,hello)+repeat,
  [...(prefs.tease?opts:casual),...recall,...(voiced&&prefs.tease?[['Ещё пару слов',()=>{
   const select=j=>{
     const clip=clipFor('take'+id+'_'+j)
     speak(id,'У костра',friend.name,exchange(id,clip.x),[['Ещё',()=>select((j+1)%5)],['К темам',again],['До встречи',leave]])
   }
   select(id===0?1:0)
 }]]:[]),['До встречи',leave]])
}
function occupation(f){
 if(state.aboard)return 'в лодке'
 if(state.wild?.mate===f.id)return 'вместе с тобой'
 if(state.evening)return clockHour()>24?'клюёт носом':'у костра'
 if(at(3,0)&&f.id===2)return 'ждёт у машин'
 if(at(0,1)||at(0,2))return 'несёт сейф'
 if(state.day===3&&state.stage>0&&[0,2,3,5].includes(f.id))return 'на боровине'
 return jobName(schedule(f.id,clockHour(),state.wild?.day??state.day,state.wild))
}
function company(leave){
 panel('Вся компания · '+crew[state.player].name,'С кем поговорить?','<small>'+friends.map(f=>f.name+' · '+occupation(f)).join('<br>')+'</small>',
   [...friends.map(f=>[f.name,()=>talkTo(f,()=>company(leave))]),['Назад',leave]])
}
function catchReport(){
 const L=state.afterFish
 if(!L?.records.length)return ''
 const top=L.board.reduce((id,row,i)=>row.total>L.board[id].total?i:id,0)
 const best=L.records.reduce((a,b)=>a.grams>b.grams?a:b)
 return 'Первое место по весу — '+crew[top].name+' ('+L.board[top].total+' г). Самый крупный улов игрока — '+best.name.toLowerCase()+', '+best.grams+' г.'
}
function supper(meal,joke){
 const d=state.day,me=state.player
 const [a,b,c,e]=evening[d]
 const recap=d===1?catchReport():d===4&&state.shots?'Три банки за '+state.shots+' выстр. '+(state.soup==='smoky'?'Все по очереди пробуют картошку с дымком.':''):''
 const chat=prefs.tease?'<div class="exchange"><b>'+a+'</b>'+b+'<b>'+c+'</b>'+e+'</div>':''
 const speaker=[1,0,2,5,3,0,2][d]
 const other=speaker===me?(me===5?4:5):speaker
 const back=()=>supper(meal,joke)
 function answer([q,r]){
   state.retort={id:me,text:q}
   panel('У костра · Вечер '+(d+1),'Слово за слово',exchange(me,q)+exchange(other,r),
     [['К хижинам',()=>next()],['Поговорить с ребятами',()=>company(back)],['Ответить иначе',back]])
 }
 const choices=prefs.tease?[personal[d][me],...tableTalk[d]].map(pair=>[pair[0],()=>answer(pair)]):[]
 panel('Вечер '+(d+1)+' · Под тентом','Ужин у костра',
  '<p>'+meal+' '+recap+joke+(prefs.drink?' На столе «Рижское» и «Честная».':' На столе чай и «Вологоша».')+'</p>'+chat+
  (prefs.tease?'<small>Твой ответ · '+crew[me].name+'</small>':''),
  [...choices,['Поговорить с ребятами',()=>company(back)],['К хижинам',()=>next()]])
 if(prefs.tease){
  const who=['Чих','Андрей','Ржавый','Карел','СТС','Иваныч']
  say(prefs,recorded(who.indexOf(a),b),undefined,()=>say(prefs,recorded(who.indexOf(c),e),undefined,d===4?()=>say(prefs,clipFor('laugh')):null))
 }
}
function interact(){
 if(mode==='minigame'){if(match.carry){hoist();return}if(match.skip){match.skip.press();return}if(match.shoot){shoot();return}if(match.fish){angling.press();return}if(match.sup||match.cup&&match.tug)return;if(match.balance){match.side=match.lean>0?-1:1;match.held=.22}else hit();return}
 if(mode!=='play')return
 if(state.parkedBoat)return againBoat.click()
 if(state.hauling)return haul.click()
 if(state.online)return net.lobby()
 if(state.wild){stopAuto();return life.act()}
 if(D(target())>radius()){
  if(nearDog()){earn('dog');petStart=t;petUntil=t+9;notify('Тайга виляет хвостом и идёт за тобой.');tone(190,.16,.12,80);return}
  let f=nearestFriend()
  if(f&&!state.aboard&&!at(0,1)&&!at(0,2)){talkTo(f);return}
  navigate();return
 }
 stopAuto()
 if(state.free){next();return}
 let {day:d,stage:n}=state
 if(n>days[d].length){sleep();return}
 if(n===days[d].length){
  const meal=['Уха на огне. За столом решают, кто завтра первым заведёт Чих Пыха.','Рыбу жарим на Диминой сковороде.','У костра рассматриваем двух раков. Один совсем крошечный. Отпускаем обоих.','Машину уже переставили к хижинам. В туалет теперь ходим с сопровождением.','Под тент потянуло дымом. Поменялись местами. Дым тоже.','Наконец-то можно разжать пальцы. Тайга сушит лапы.','Ржавый вспоминает все истории из Huawei, в котором он ни дня не работал.'][d]
  const joke=prefs.absurd?[' Станчек спросил, куда завтра поставить второй.',' Якорь единогласно выбрали главным специалистом по рыбе.',' На берегу требуют показать права на управление шестиместным сапом.',' Стакан объявлен без вести пропавшим.',' Лисички прислали геометку. Просят не публиковать.',' Цепь попросила отпуск.',' Вороны оставили отзыв. «Мало сладкого».'][d]:''
  supper(meal,prefs.tease&&state.anecdote?' '+state.anecdote:joke);return
 }
 switch(d+'-'+n){
 case '0-0':story('Всего-то двести кило','Станчек с приятелями привёз сейф для моторов. Берёмся с двух сторон. По команде поднимаем и идём вместе.','Пошли! На повороте надо сменить хват.');break
 case '0-1':hauling();break
 case '0-2':story('Миланский сапог',(state.player===0?'У самого берега ты проваливаешься ногой в воду. В сапоге хлюпает.':'У самого берега Чих уходит ногой в воду по самый верх сапога.')+' Сейф установлен.'+(prefs.rough?' «Хрен с ним, с сапогом. Сейф-то сухой?»':prefs.absurd?' Коллекция теперь называется «Осень — озеро».':''));break
 case '1-0':story('Молоко — только вологодское','Позавтракали без спешки. Берём спиннинги, якорь и кое-что к чаю.');break
 case '1-2':anchor(false);break
 case '1-3':anchor(true);break
 case '1-4':goFish();break
 case '2-1':interview(()=>next());break
 case '2-2':supGame();break
 case '3-0':story('На сладкое — черника','Первый урок. Выживание со свистком. Ржавый предлагает пройтись за ягодами. Чих идти совсем не хочет. Жарко, а комары, кажется, выбрали именно его.');break
 case '3-1':interview(berryGame);break
 case '3-2':berryGame(true);break
 case '3-3':panel('Ржавый кричит','Медведь!','<p>Так вот что за звук. За боровиной тяжело дышит медведь. Иваныч и Ржавый тянутся за фальшфейерами. Чих стоит спиной. Вадим ниже остальных и пытается побежать.</p>',[[state.player===3?'Подойти к ребятам':'Окликнуть Вадима',()=>story('Все рядом','Вадим подошёл к вам. Медведя уже не видно. Вместе отходим с криками к пересохшему ручью.')]]);say(prefs,clipFor('take2_3'));break
 case '3-4':minigame(state.player===0?'Бросай стакан, цепляйся за ребят!':'Стакан летит прочь! Вытащи Чиха',3,()=>story('По пояс','Трое перескочили ручей. Чих провалился почти по пояс и отбросил стакан, чтобы освободить руки. Ребята вытягивают Диму.','Теперь к знакомой тропе.'),2.3);break
 case '3-5':tone(1400,.5,.055,1800);next('Тропа от лодок. До лагеря рукой подать.');say(prefs,clipFor('orig0'));break
 case '4-0':shootGame();break
 case '4-1':mushrooms();break
 case '4-2':next('Несём воду на кухню.');break
 case '4-3':kitchen();break
 case '5-1':minigame('Ухватись за цепь',2,()=>next('Тяни плавно. Чих открыл мобильную студию.'),1.9);say(prefs,clipFor('take5_3'));break
 case '5-2':towGame();break
 case '6-0':interview(()=>story('Пока все были на воде','Вороны дождались ухода компании. У стола разгром. Вся надежда на багаж Иваныча.'));break
 case '6-1':picnic();break
 case '6-2':divide();break
 default:next()
 }
}
// The lake and the two foot trails form chains. Slice from the closest
// waypoint in either direction, including mid-route destination changes.
function wildRoute(){
 const end=target()
 const way=state.aboard?[launch,...boatway.slice(0,2),wildPoints.lake1,...boatway.slice(2),wildPoints.lake2,bay,[-430,-793],[-1260,-800],beachWater]:
    [pier,...gpsTrail.slice().reverse(),[-6,-1],[-3,1.9],[3,1.9],...berry.slice(1,5)]
 const nearest=dist=>way.reduce((best,p,i)=>dist(p)<dist(way[best])?i:best,0)
 const i=nearest(D),j=nearest(p=>hypot(end[0]-p[0],end[1]-p[1]))
 const path=i<=j?way.slice(i,j+1):way.slice(j,i+1).reverse()
 if(path.length&&D(end)<D(path[0])+hypot(path[0][0]-end[0],path[0][1]-end[1])*.64)path.shift()
 if(!state.aboard&&D(end)<13)return [end]
 return [...path,end]
}
function navigate(){
 if(state.hauling)return net.back()
 if(state.parkedBoat)return againBoat.click()
 if(state.online)return net.lobby()
 if(auto||D(target())<=radius()*.8){stopAuto();return}
 if(state.wild){route=wildRoute();auto=true;return}
 let {day:d,stage:n}=state
 let route0=[]
 if(state.aboard){
  if(state.free&&state.z< -100)route0=(state.x< -500?[[-1260,-800],[-430,-793]]:[]).concat(boatway.slice().reverse())
  if(at(2,1))route0=[...boatway,[-430,-793],[-1260,-800]]
  if(at(2,3))route0=[[-1260,-800],[-430,-793],...boatway.slice().reverse()]
  if(at(1,2)||at(5,1))route0=boatway.slice(0,at(5,1)?3:4)
  if(at(1,5))route0=boatway.slice().reverse()
  if(at(5,3))route0=boatway.slice(0,2).reverse()
 }else{
  if(!state.free&&state.stage>days[d].length&&!roomB(state.player))route0=[[3,3],[6,2.4]]
  else if(target()===pier)route0=at(0,2)?gpsTrail.slice(5):[
    ...(state.x>1?[[4,2.1],[-3,2.1]]:[]),[-6,-1],...gpsTrail]
  else if(at(0,1))route0=gpsTrail.slice(0,4)
  else if(at(3,1))route0=berry.slice(1,4)
  else if(at(3,2))route0=berry.slice(4,5)
  else if(at(3,4))route0=[[134,-235],[90,-193]]
  else if(at(3,5))route0=[[23,-108],[-30,-63]]
  else if(state.x<-26)route0=[...gpsTrail.slice().reverse(),[-6,-1],[-3,1.8],[-1.3,3.8]]
  else if(target()===stove)route0=state.x>2?[[3,2],[1.8,4]]:[[-3,2.1],[-1.8,4]]
  else if(target()===fire)route0=[[-2,-2],[-2,1.5]]
 }
 let plan=[...route0,target()]
 let start=0,dist=Infinity
 for(let i=0;i<plan.length;i++){
  const p=plan[i],dis=D(p)
  if(dis<dist){dist=dis;start=i}
 }
 route=plan.slice(start)
 if(state.aboard&&D(launch)<80&&target()!==launch)route=plan
 if(state.aboard&&target()===launch&&state.z<-115&&route.length===1)route=[[-260,-130],[-176,-62],launch]
 auto=true
}
function mapView(embed=false){
 if(state.hauling)return net.back()
 if(state.online)return net.lobby()
 if(state.wild&&!embed)return life.map()
 const path=(arr)=>arr.map(a=>a.join(',')).join(' ')
 let p=target(),x=state.x,z=state.z
 const close=!state.aboard&&[p,[x,z]].every(([u,v])=>u> -165&&u<46&&v> -90&&v<40)
 const view=close?'-175 -100 231 148':'-1490 -1010 1880 1200',r=close?3.2:22,fs=close?7:53
 let map='<svg viewBox="'+view+'" style="background:#638561" font-family="Arial" fill="#fffdf3"><polygon fill="#256879" points="'+path([...E,...W.slice().reverse()].map(([z,x])=>[x,z]))+'"/><polyline fill="none" points="'+path(trail)+'" stroke="#f4d0a4" stroke-width="'+(close?2:10)+'"/>'
 if(!close){
    for(const [trailPoints,col] of [[berry,'#c7df8a'],[[launch,...boatway,bay,beachWater],'#b5dfef']]){
      map+='<polyline fill="none" points="'+path(trailPoints)+'" stroke="'+col+'" stroke-width="6" stroke-dasharray="14 12"/>'
    }
 }else{
    map+='<rect x="-11" y="5" width="7" height="5" fill="#9c5338"/><rect x="5" y="5" width="8" height="5" fill="#deac6c"/>'
 }
 for(let [a,b,name] of (close?[[-155,-64,'Лодки'],[-17,-25,'Лагерь'],[-40,21,'Корпус Б'],[5,21,'Корпус А']]:[[-1440,-862,'Пляж'],[-607,-842,'Камни'],[-13,-325,'Лес'],[-128,97,'Лагерь']]))map+='<text x="'+a+'" y="'+b+'" font-size="'+fs+'">'+name+'</text>'
 map+='<circle cx="'+p[0]+'" cy="'+p[1]+'" r="'+r*1.6+'" stroke="#543" fill="#ffc354"/><circle cx="'+x+'" cy="'+z+'" r="'+r+'" fill="#fff" stroke="#154233"/></svg>'
 if(embed&&state.aboard){
   const pins=[['lake0','',-236,-28],['lake1','Трава',-226,12],['lake2','Плёс',-205,19],['sup','Сап',44,25],['home','Берег',-221,-28]]
   map=map.replace('</svg>',pins.map(([key,label,dx,dz])=>{
     const [a,b]=wildPoints[key]
     return '<g data-place="'+key+'" style="cursor:pointer"><circle cx="'+a+'" cy="'+b+'" r="27" stroke="#12332c" stroke-width="6" fill="'+(state.wild.mark===key?'#ffcd68':'#ade4b3')+'"/><text x="'+(a+dx)+'" y="'+(b+dz)+'" font-size="48">'+label+'</text></g>'
   }).join('')+'<circle cx="'+x+'" cy="'+z+'" r="17" fill="white" stroke="#132"/></svg>')
 }
 if(embed)return map
 panel('Карта · Север сверху',stage()[0],map+'<small>Белая точка — ты, золотая — цель. По прямой ещё '+Math.round(D(p))+' м. Путь от лагеря к озеру частично восстановлен по памяти.</small>',[['Продолжить',resume],['Вести к цели',()=>{resume();navigate()}]],'map')
}
const aKey=(...k)=>k.some(code=>keys[code])?1:0
function resetStick(){joy=[0,0];$('#nub').style.transform='none'}
function stick(e){let r=$('#stick').getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2,sz=r.width*.32,l=max(sz,hypot(x,y));joy=[x/l,-y/l];$('#nub').style.transform='translate('+x/l*sz+'px,'+y/l*sz+'px)';stopAuto()}
$('#stick').onpointerdown=e=>{e.currentTarget.setPointerCapture(e.pointerId);stick(e)}
$('#stick').onpointermove=e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))stick(e)}
$('#stick').onlostpointercapture=resetStick
canvas.onpointerdown=e=>{
 if(match?.fish&&mode==='minigame'){
   const m=match,ray=new T.Raycaster(),p=new V(),a=m.water.yaw
   ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},camera)
   if(ray.ray.intersectPlane(new T.Plane(new V(0,1,0),0),p)){
     const x=p.x-state.x,z=p.z-state.z
     m.aimAt(-x*cos(a)+z*sin(a)-m.boat.x,x*sin(a)+z*cos(a)-m.boat.y)
   }
   return
 }
 if(match?.tour){
   if(match.tour.shot||match.tour.held)return
   canvas.setPointerCapture(e.pointerId)
   match.pointer=e.pointerId
   pointTour(e);match.tour.press();return
 }
 if(match?.shoot){
   const ray=new T.Raycaster(),p=new V()
   ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},camera)
   if(ray.ray.intersectPlane(new T.Plane(new V(0,0,1),2.36),p))shoot(p.x,p.y)
   return
 }
 if(mode==='play'||mode==='photo'){canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]}}
canvas.onpointerup=e=>{
 if(match?.tour&&match.pointer===e.pointerId){
   pointTour(e);match.tour.release();match.pointer=null
 }
}
canvas.onpointercancel=()=>{if(match?.tour){match.pointer=null;match.tour.held=false;match.tour.draw=0}}
canvas.onpointermove=e=>{
 if(match?.tour&&match.pointer===e.pointerId){pointTour(e);return}
 if(!drag)return;cameraYaw-=(e.clientX-drag[0])*.006;camTilt=cl(camTilt+(e.clientY-drag[1])*.004,-.06,1.04);drag=[e.clientX,e.clientY]}
canvas.onlostpointercapture=()=>drag=null
$('#tap').onclick=$('#use').onclick=interact
$('#auto').onclick=()=>{if(mode==='play')navigate()}
$('#pack').onclick=life.bag
$('#people').onclick=life.team
$('#mapbtn').onclick=()=>{if(mode==='play')mapView()}
$('#pause').onclick=()=>{if(mode==='play')pause();else if(mode==='minigame')cancelRound()}
onkeydown=e=>{
 if(mode==='ride'){
   keys[e.code]=1
   if(e.code==='Escape')state.online?net.back():title()
   return
 }
 if(e.repeat)return
 if(e.code==='KeyL'&&mode==='play'&&!state.aboard){state.beam=!state.beam;notify(state.beam?'Налобник включён':'Налобник в автоматическом режиме',2);return}
 if(mode==='drive'){
   if(e.code==='ArrowUp'||e.code==='KeyW')journey.boost=true
   if(e.code==='Escape')$('#skip').click()
   if(['KeyA','ArrowLeft'].includes(e.code))journey.lane=-1
   if(['KeyD','ArrowRight'].includes(e.code))journey.lane=1
   return
 }
 if(mode==='photo'){
  if(e.code==='Escape'||e.code==='KeyP')resume()
  if(e.code==='Space'){e.preventDefault();$('#snap').click()}
  return
 }
 if(match?.tour&&mode==='minigame'){
   if(e.code==='Escape'){cancelRound();return}
   keys[e.code]=1
   if(['Space','Enter','KeyE'].includes(e.code)){e.preventDefault();match.tour.press()}
   return
 }
 if(state.online&&mode==='play'&&e.code==='KeyG')net.wave()
 if(state.wild&&mode==='play'&&e.code==='KeyB'){life.bag();return}
 if(state.wild&&mode==='play'&&e.code==='KeyC'){life.team();return}
 if(state.wild&&mode==='wild'&&['KeyB','KeyM','KeyC'].includes(e.code)){resume();return}
 if(mode==='wild'&&e.code==='Escape'){if(state.wild)resume();else title();return}
 if(state.wild&&mode==='story'&&e.code==='Escape'){resume();return}
 if(mode==='sports'&&e.code==='Escape'){$('.actions button:last-child').click();return}
 if(mode==='vignette'&&e.code==='Escape'&&['A','B','car'].includes(cut)){state.wild?resume():title();return}
 if(mode==='detail'&&e.code==='Escape'){title();return}
 if(mode==='range'&&e.code==='Escape'){state.online?net.back():title();return}
 if(mode==='tackle'){if(e.code==='Escape')angling.quit();return}
 if(match?.fish&&mode==='minigame'){
   if(e.code==='Escape')angling.quit()
   else {keys[e.code]=1;angling.key(e)}
   return
 }
 if(e.code==='Escape'){
  if(['chapters','stroll','journal','choose','chat'].includes(mode)){$('.actions button:last-child').click();return}
  if(mode==='play')pause()
  else if(['pause','map','minigame'].includes(mode))cancelRound()
  else if(mode==='settings')$('#panel .actions button').click()
  return
 }
 if(mode==='map'&&e.code==='KeyM'){resume();return}
 if(!['play','minigame'].includes(mode))return
 keys[e.code]=1
 if(['KeyE','Space','Enter'].includes(e.code)){e.preventDefault();interact()}
 if(mode!=='play')return
 if(e.code==='KeyM')mapView()
 if(e.code==='KeyF')navigate()
 if(e.code==='KeyP'&&!state.online)photo()
 if(['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight'].includes(e.code))stopAuto()
}
onkeyup=e=>{if(match?.skip&&['Space','Enter','KeyE'].includes(e.code))match.skip.release();if(match?.tour&&['Space','Enter','KeyE'].includes(e.code))match.tour.release();if(journey&&(e.code==='ArrowUp'||e.code==='KeyW'))journey.boost=false;delete keys[e.code];if(match?.fish&&['KeyE','Enter','Space'].includes(e.code))angling.release()}
onblur=()=>{keys={};if(match?.skip?.phase==='draw'){match.skip.phase='ready';match.skip.charge=0}if(match?.balance){match.held=0;match.brace=false}if(match?.tour){match.tour.held=false;match.tour.draw=0;match.pointer=null}angling.clear();resetStick();if(mode==='play'&&!state.online)pause()}
function nearestFriend(){
 let best=null,limit=2.9
 for(const f of friends){
   const distance=hypot(state.x-f.m.position.x,state.z-f.m.position.z)
   if(distance<limit){best=f;limit=distance}
 }
 return best
}
function nearDog(){return !state.aboard&&hypot(state.x-dog.position.x,state.z-dog.position.z)<2.4}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){if(state.wild)write('wild',state);anchorAudio?.pause();mixSound?.(false)}
})
function updateHud(){
 const [name,desc,p,action]=stage(),len=D(p)
 const hour=clockHour()
 $('#day').textContent=(state.free?'Шалозеро':(state.replay?'Эпизод ':'День ')+(state.day+1)+' / 7')+' · '+String(Math.floor(hour)%24).padStart(2,'0')+':'+String(Math.round(hour%1*60)).padStart(2,'0')
 $('#day').textContent+=' · '+crew[state.player].name
 $('#mission').textContent=name;if(!match?.shoot)$('#hint').textContent=desc
 $('#dist').textContent=Math.round(len)+' м'
 $('#agenda').hidden=mode==='minigame'&&!!(match?.fish||match?.tug||match?.sup||match?.skip||match?.cup)
 $('#aim').hidden=state.free&&!state.wild||len<radius()||mode==='minigame'||t<petUntil&&t-petStart<3.2
 $('#arrow').style.transform='rotate('+(cameraYaw-Math.atan2(p[0]-state.x,p[1]-state.z))+'rad)'
 $('#speech').hidden=toastEnd<t||mode==='minigame'||at(2,2)
 $('#legend').textContent=mode==='minigame'?'Esc · отменить попытку':'WASD · ходить    /    мышь · обзор    /    E · действие    /    F · маршрут    /    M · карта    /    L · свет'
 $('#mapbtn').hidden=mode==='minigame';$('#auto').hidden=mode==='minigame'||len<=radius()*.8
 $('#auto').textContent=auto?'Стоп':state.aboard?'Плыть':'Идти'
 $('#pause').textContent=mode==='minigame'?'×':'II'
 if(mode!=='play')return
 if(state.online){
   $('#day').textContent=crew[state.player].name+' · День '+state.day+' из 7'
   $('#legend').textContent='WASD · ходить    /    G · помахать    /    E · компания'
   $('#mission').textContent='Шалозеро · '+(state.rain?'Дождь':'Ясно')+' · Сытость '+(net.world?.week.fed[state.player]??78)+'%'
   $('#hint').textContent=state.hauling?'Поднимайте вместе. Следующий участок откроется, когда все возьмутся.':'Кнопка «Компания» откроет занятия и приглашение.'
   $('#tips').hidden=false;$('#auto').hidden=$('#mapbtn').hidden=true
   $('#use').textContent=state.hauling?'E · Сейф':touch?'Компания':'E · Компания'
   return
 }
 if(state.parkedBoat){
   $('#mission').textContent='На берегу';$('#hint').textContent='E · Вернуться к лодке'
   $('#tips').hidden=$('#auto').hidden=$('#mapbtn').hidden=true
   return
 }
 if(state.wild){
   $('#legend').textContent='WASD · ходить    /    E · действие    /    F · маршрут    /    M · карта    /    L · свет    /    B · рюкзак    /    C · компания'
   life.hud();return
 }
 const talk=!auto&&!state.aboard&&!at(0,1)&&!at(0,2)&&nearestFriend()
 $('#tips').hidden=len>radius()&&!talk&&!nearDog()
 $('#use').textContent=(touch?'':'E · ')+(len<=radius()?action:nearDog()?'Погладить Тайгу':talk?'Слово · '+talk.name:'')
}
function collide(x,z){
 if(state.aboard)return land(x,z)>-.85||x< -1500||z< -993||z>45
 if(land(x,z)<.62||x>245||z>67||z<(state.parkedBoat?-1390:-328)||x< -1680)return true
 return obstacles.some(o=>abs(o.x-x)<o.w+.24&&abs(o.z-z)<o.d+.24)
}
function smoothAng(a,b,k){return a+Math.atan2(sin(b-a),cos(b-a))*k}
let speed=0
const hours=[
 [10,12,16],[8,9,12,14,16,21],[9,12,15,21],
 [10,12,14,15,16,18],[9,11,13,17],[9,14,18,21],[10,14,19]
]
function clockHour(){
 if(state.online)return state.hour??8
 if(state.fishing)return state.afterFish.hour??20.25
 if(at(1,4))return 20.25
 if(state.free)return state.hour
 return hours[state.day][state.stage]??(state.stage===days[state.day].length?22.6:25.75)
}
function move(){
 if(at(2,2)){walking=0;stopAuto();return}
 let x=state.x,z=state.z,sa=sin(cameraYaw),ca=cos(cameraYaw),forward=aKey('KeyW','ArrowUp')-aKey('KeyS','ArrowDown')+joy[1],side=aKey('KeyD','ArrowRight')-aKey('KeyA','ArrowLeft')+joy[0]
 let dx=sa*forward-ca*side,dz=ca*forward+sa*side
 if(auto){
  if(D(target())<=radius()*.8){stopAuto();tone(525);return}
  while(route.length>1&&D(route[0])<(state.aboard?6:1.15))route.shift()
  dx=route[0][0]-x;dz=route[0][1]-z
  const head=Math.atan2(dx,dz)
  cameraYaw=smoothAng(cameraYaw,head,cl(dt*3.4,0,1));camTilt=lerp(camTilt,state.aboard?.32:.2,dt*4)
 }
 if(state.aboard&&!auto&&!state.online){
   const b=state.coast??={x:0,z:0}
   const ease=1-Math.exp(-dt*(hypot(dx,dz)>.01?2.45:3.2))
   b.x=lerp(b.x,dx,ease);b.z=lerp(b.z,dz,ease)
   dx=b.x;dz=b.z
 }else state.coast=null
 const power=min(1,hypot(dx,dz))
 walking=lerp(walking,power,min(1,dt*13))
 speed=(state.aboard?auto?39:28:state.day===0&&[1,2].includes(state.stage)?4.5:auto?9:aKey('ShiftLeft','ShiftRight')||touch?7.4:4.7)
 if(state.wild&&!state.aboard){
   const a=state.wild
   if(Math.min(a.power,a.heat,a.hunger,a.thirst)<20)speed*=.68
 }
 if(power>.02){
  const angle=Math.atan2(dx,dz)
  state.yaw=smoothAng(state.yaw,angle,min(1,dt*(state.aboard?3.6:12)))
  const dd=min(dt*speed*power,auto?D(route[0]):50)
  const nx=x+sin(angle)*dd,nz=z+cos(angle)*dd
  if(auto||!collide(nx,z))state.x=nx
  if(auto||!collide(state.x,nz))state.z=nz
  const travelled=hypot(state.x-x,state.z-z)
  stepT+=state.aboard?0:min(travelled*2.85,dt*16)
  if(auto&&state.aboard&&land(state.x,state.z)>0){state.x=cl(state.x,edge(state.z,W)+1.4,edge(state.z)-1.4)}
  if(!auto&&state.x===x&&state.z===z&&t>toastEnd)notify('Здесь не пройти. Можно включить маршрут.',2)
 }
}
// Warm lit windows, soft wood smoke, airborne sparks.
const glass=new T.MeshBasicMaterial({color:0xffbd63,transparent:true})
for(const cabin of cabins)for(const k of [cabin===cabins[0]?-1:1]){
 const pane=new T.Mesh(new T.BoxGeometry(1.11,.92,.012),glass)
 pane.position.set(1.72*k,1.43,-2.353)
 cabin.add(pane)
}
const gnats=group()
for(let i=0;i<74;i++)blob(3.1*sin(i*4.2),.76+1.61*sin(i*43)**2,3.1*cos(i*1.17),.014,.009,.011,0x201e18)
flush(gnats,false)
const smokeMap=document.createElement('canvas')
smokeMap.width=smokeMap.height=96
const brush=smokeMap.getContext('2d')
for(let i=0;i<32;i++){
 const a=i*2.39,x=48+Math.sin(a)*i*.68,y=48+Math.cos(a)*i*.68
 const grad=brush.createRadialGradient(x,y,0,x,y,23)
 grad.addColorStop(0,'rgba(255,255,255,.32)')
 grad.addColorStop(1,'rgba(255,255,255,0)')
 brush.fillStyle=grad;brush.fillRect(0,0,96,96)
}
const vapor=new T.CanvasTexture(smokeMap)
for(let i=0;i<19;i++){
 const m=new T.Sprite(new T.SpriteMaterial({map:vapor,depthWrite:false,color:0xd9d3be}))
 scene.add(m);smokes.push(m)
}
const sparks=new T.Points(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(new Float32Array(126),3)),
 new T.PointsMaterial({color:0xffbb39,size:.046,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
scene.add(sparks)
let campTime=0,petUntil=0,petStart=-10
const prints=Array.from({length:36},()=>{
 const root=group()
 for(const s of [-1,1])for(let n=0;n<6;n++)box(.031*s,0,n*.045-.115,.065,.005,.024,0x443329,0,s*.33)
 flush(root,false);root.visible=false;return root
})
let stepAt=null,foot=0
function stepScene(){
 if(seat.visible)lakeClothes(crew[0].m.userData,false)
 seat.visible=false
 const parked=state.wild?.parked
 pickup.position.set(parked?-10:0,0,parked?8:0)
 carBlock.x=parked?-7:3;carBlock.z=parked?0:-8
 bulb.intensity=0
 if(mode==='play'||mode==='title')campTime+=dt
 const {x,z,day,stage:n,aboard}=state
 if(mode==='play'&&!aboard&&walking&&(state.rain||land(x,z)<4)&&(!stepAt||D(stepAt)>.51)){
   const mark=prints[foot++%prints.length],s=foot%2?.13:-.13
   stepAt=[x,z];mark.visible=true;mark.userData.at=t
   mark.position.set(x+s*cos(state.yaw),height(x,z)+.023,z-s*sin(state.yaw));mark.rotation.y=state.yaw
 }
 for(const mark of prints)if(mark.visible&&t-mark.userData.at>48)mark.visible=false
 const intro=mode==='title'||mode==='finish'||mode==='settings'&&back==='title'
 const y=aboard?0:height(x,z),carrying=state.hauling||day===0&&n>=1&&n<=2,hunt=!state.online&&day===3&&n>0&&n<6
 const skyState=weather.update(intro?-1:day,intro?(mode==='finish'?8:19.8):clockHour(),dt,t,intro?0:x,intro?0:z,state.wild?intensity(state.wild):(state.rain||state.fishing&&state.afterFish.rain||!state.online&&day===4&&n<4)&&!intro?.92:0)
 const {rain,night,dusk}=skyState
 glass.opacity=.87*dusk
 lamp.intensity=4+dusk*17
 const near=Math.max(0,1-land(x,z)/23)
 const soundSpeed=mode==='ride'?trip.speed:match?.motor ? .32+.21*hypot(match.driveX,match.driveY) : walking
 listen()
 mixSound?.(prefs.sound&&!document.hidden&&['play','minigame','drive','ride'].includes(mode),t,journey?1:soundSpeed,aboard,near,cl(1-hypot(x,z)/11,0,1),rain,at(3,3)&&D(target())<50,!!journey,mode==='ride'?!trip.large:aboard&&day!==5?2:0,
   !aboard&&(hypot(x,z-7.5)<3.25||cabins.some(c=>hypot(c.position.x-x,c.position.z-z)<3)),
   !!state.wild&&Object.values(state.wild.work).some(w=>w.job==='pan')&&hypot(x,z)<10,match?.pull||0)
 renderer.shadowMap.enabled=!prefs.eco
 sun.castShadow=!aboard&&!prefs.eco
 const wooded=cl((land(x,z)-12)/40,0,1)*cl((hypot(x,z)-10)/24,0,1)
 scene.fog.density=.00085+wooded*.0105+rain*.0025
 hero.rotation.z=0;hero.position.set(x,y,z);hero.rotation.y=at(3,3)&&state.player===0&&D(target())<14?-.45:state.yaw;hero.visible=!intro&&!(mode==='photo'&&state.free&&!aboard)
 animateMan(hero,stepT,aboard?0:walking,carrying,aboard&&!at(2,2))
 if(aboard){boat.position.set(x,.04+sin(t*2.7)*.07,z);boat.rotation.set(.022*sin(t*2),state.yaw,.03*cos(2*t),'YXZ');hero.position.y=.08+boat.position.y;hero.position.z-=cos(state.yaw)*1.4;hero.position.x-=sin(state.yaw)*1.4}
 else{boat.position.set(launch[0],.065*sin(t*2.4),launch[1]);boat.rotation.set(0,-pi/2,.016*sin(t*2))}
 boat.visible=!at(2,2)&&!match?.skip
 const towing=!state.online&&day===5&&n>=2&&n<=3
 tow.visible=!at(2,2)&&!match?.skip
 if(towing){
    const twist=(match?.tug?match.sway*.53:0)
    const a=state.yaw+twist
    tow.position.set(x-2*sin(state.yaw)-4.5*sin(a),.11*sin(t*1.9),z-2*cos(state.yaw)-4.5*cos(a))
    tow.rotation.y=a
    cord.position.set(x-2*sin(state.yaw)+2*sin(a),0,z-2*cos(state.yaw)+2*cos(a));cord.rotation.y=a
 }
 else if(aboard&&day!==5){
   // Keep the companion on the cleared side of the inlet on the way home.
   const offset=target()===launch?-6:6
   const tx=x+offset*cos(state.yaw),tz=z-offset*sin(state.yaw)
   tow.position.set(cl(tx,edge(tz,W)+3,edge(tz)-3),sin(t*2.6)*.075,tz);tow.rotation.y=state.yaw
 }else{tow.position.set(at(5,1)?-310:-141,0,at(5,1)?-481:-34);tow.rotation.y=-1.52}
 waterMat.uniforms.boats.value.forEach((v,i)=>{
   const craft=i?tow:boat
   v.set(craft.visible?craft.position.x:5000,craft.position.z,sin(craft.rotation.y),cos(craft.rotation.y))
 })
 board.visible=(day===2||state.wild&&at(2,2))&&aboard&&!match?.skip
 board.position.set(beachWater[0]-3,sin(t*3)*.07,beachWater[1]);board.rotation.x=match?.balance?-match.lean*.34:0
 board.rotation.z=.035*sin(t*3)
 hero.rotation.x=0
 if(at(2,2))hero.visible=false
 cord.visible=towing
 if(towing)cord.children.forEach((link,i)=>link.position.y=.52-(.24-.19*min(1,match?.pull||0))*sin(i/14*pi))


 const shots=!!match?.shoot,tour=match?.tour
 backstop.visible=shots
 crossbar.visible=!!tour?.rack
 const rangeZoom=shots?min(1,camera.aspect*1.11):1
 if(camera.zoom!==rangeZoom){camera.zoom=rangeZoom;camera.updateProjectionMatrix()}
 cables.forEach(c=>c.visible=false)
 sling.visible=shots
 pellet.visible=shots&&match.flight>0
 cans.forEach((can,i)=>{
   can.visible=day<4||at(4,0)
   if(tour){
     const fall=tour.fallen[i],p=fall||tour.target(i)
     const elapsed=fall?cl(tour.time-fall.time,0,.81):0
     can.rotation.x=elapsed*9.65;can.rotation.z=p.angle
     can.position.set(7.95+p.x,Y+max(.17,1.6+p.y+elapsed*1.92-5.3*elapsed*elapsed),-2.36-elapsed*1.09)
     const c=cables[i]
     if(tour.rack&&!fall){
       c.visible=true;c.rotation.z=p.angle;c.scale.y=.74
       c.position.set(can.position.x-.55*sin(p.angle),can.position.y+.55*cos(p.angle),-2.36)
     }
     return
   }
   can.rotation.z=0
   const start=shots&&match.down[i]
   const elapsed=start?cl(t-start,0,.81):0
   can.rotation.x=elapsed*9.65
   can.position.set(6.6+i*1.35,Y+max(.17,1.6+elapsed*1.92-5.3*elapsed*elapsed),-2.36-elapsed*1.09)
 })
 if(shots){
   hero.visible=false
   const start=new V(7.95+(match.aim-7.95)*.18,Y+1.61,.77)
   sling.position.copy(start);sling.position.y-=.53
   const pull=tour?.held?tour.force:shots&&!tour?.49:0
   sling.rotation.x=-pull*.16
   pouch.position.set(0,.517-.046*pull,.025+.465*pull)
   for(const band of slingBands){
     const u=new V(band.userData.side*.18,.54,0)
     band.position.copy(u).lerp(pouch.position,.5)
     const dir=pouch.position.clone().sub(u)
     band.scale.y=dir.length()
     band.quaternion.setFromUnitVectors(new V(0,1,0),dir.normalize())
   }
   if(pellet.visible){
     const u=1-match.flight/match.travel
     pellet.position.copy(start).lerp(new V(match.aim,match.height,-2.36),u)
     pellet.position.x+=match.drift*u*u
     pellet.position.y+=prefs.easy&&!tour?.36*sin(u*pi):-match.drop*u*u
   }
 }
 cup.visible=at(3,4)&&!!match&&match.phase<4
 if(cup.visible){const k=match.phase/4;cup.position.set(61+k*4,height(61,-166)+.4+3*sin(pi*k),-166);cup.rotation.z=k*13}

 log.visible=carrying&&(match?.cup?match.cleared<2:!match?.over)
 extraLogs.forEach((root,i)=>root.visible=!!(match?.carry&&match.cup&&match.cleared<1+i*2))
 const fx=sin(state.yaw),fz=cos(state.yaw)
 safe.rotation.z=0
 if(carrying){
   safe.position.set(x+fx*1.15,y+.35+sin(stepT)*.06+(match?.hike||0),z+fz*1.15)
   safe.rotation.set(0,state.yaw,(match?.lean||0)*.43,'YXZ')
 }
 else if(day===0&&n===0){safe.position.set(-2.8,Y,-3.6);safe.rotation.y=pi}
 else safe.position.set(-129,height(-129,-38),-38)
 const hikers=hunt?friends.filter(f=>[0,2,3,5].includes(f.id)):[]
 friends.forEach(({m,id,x:mx,z:mz},i)=>{
  m.visible=!shots&&!match?.skip
  let job
  const rank=hikers.findIndex(f=>f.m===m)
  const companion=state.wild?.today.buddy&&clockHour()>21&&hypot(x,z)<24&&id===(state.player===2?5:2)&&state.wild.mate==null
  const withPlayer=(state.wild?.mate===id||companion)&&!aboard
  const onDuty=aboard&&state.wild?.work[id]
  let following=carrying||(hunt&&rank>=0)||withPlayer
  if(withPlayer){
   const tx=x-1.6*fx+1.12*fz,tz=z-1.6*fz-1.12*fx
   const Ease=m.position.distanceTo(hero.position)>9?1:Math.min(1,dt*6)
   mx=lerp(m.position.x,tx,Ease);mz=lerp(m.position.z,tz,Ease)
   m.rotation.y=walking>.1?state.yaw:Math.atan2(x-mx,z-mz)
  }else if(following){
   const b=carrying?(i===0?2.36:i<=2?.65:1.72):-2.3-(rank%2)*1.6,l=carrying?(i===0?0:i%2?1.36:-1.36):(rank-(hikers.length-1)/2)*1.6
   mx=x+b*fx+l*fz;mz=z+b*fz-l*fx
   m.rotation.y=carrying?(i===0?state.yaw+pi:state.yaw+(i%2?-pi/2:pi/2)):state.yaw
  }else if(state.evening){
   mx=cos(i*TA/5)*2.65;mz=sin(i*TA/5)*2.65;m.rotation.y=Math.atan2(-mx,-mz)
  }else if((!aboard||onDuty)&&!(at(3,0)&&id===2)&&!(at(6,0)&&id===2)){
    job=(state.wild&&fieldTrip(state.wild.work[id],state.wild,id))||walkCamp(id,schedule(id,clockHour(),state.wild?.day??day,state.wild),mode==='play'||intro?dt:0,state)
    mx=job.x;mz=job.z;m.rotation.y=job.yaw
  }else {if(at(6,0)&&id===2){mx=-3.6;mz=5.1}m.rotation.y=Math.atan2(-mx,-mz)}
  m.rotation.x=0;m.position.set(mx,height(mx,mz),mz)
  m.rotation.z=0
  if(at(2,2))m.visible=false
  if(aboard&&!at(2,2)&&!onDuty){
    const mate=state.wild?.mate
    const slot=mate==null?i:id===mate?1:i===1?friends.findIndex(f=>f.id===mate):i
    const own=slot===1||slot===4,craft=own?boat:tow,a=craft.rotation.y
    const seat=own?(slot===1?1.32:0):(slot===0?1.32:slot===2?0:-1.4)
    m.position.set(craft.position.x+sin(a)*seat,craft.position.y+.08,craft.position.z+cos(a)*seat)
    m.rotation.y=a+(seat>1?pi:0)
  }
  if(at(3,3)&&m===crew[0].m)m.rotation.y=-.45

  if(at(3,3)&&m===crew[3].m)m.position.set(x-3,y-.25,z+2)
  if(!at(2,2))m.rotation.z=0
  if(job&&job.moving)m.userData.stride=(m.userData.stride??i)+dt*[6.4,8.02,9.21,8.91,6.83,7.96][id]
  animateMan(m,job?m.userData.stride??i:stepT+i,following?walking:job?.moving?.74:0,carrying,aboard&&!at(2,2)&&!onDuty)
  const {hands,head,tool}=m.userData
  if(boatTake&&id===0&&!aboard&&!job&&!carrying&&mode==='play'&&!state.evening&&!at(3,4)){
    campGesture(m.userData,t,following?walking:0,boatTake)
  }
  if(job&&!job.moving){
    const gesture=sin(campTime*2.7+i)
    if(!illustrated){
      hands[1].rotation.x=-1.24+.32*gesture
      hands[1].rotation.z=-.19
    }
    const kind={pan:0,fish:1,berries:2,wood:3,tea:4,water:5,table:4,car:1}[job.station]
    tool.visible=kind!==undefined
    if(tool.visible&&tool.userData.item!==kind){
      tool.clear();tool.add(props[kind].clone());tool.userData.item=kind
    }
    if(illustrated&&tool.visible)handle(m.userData,kind,t,false)
    else if(kind===1)hands[1].rotation.x=-1.85+.11*gesture
    if(!illustrated&&kind===4)hands[1].rotation.x=-1.44-.53*max(0,sin(t*1.2))
    if(!illustrated&&kind===3)hands[0].rotation.x=hands[1].rotation.x=-1.13
    if(!illustrated&&kind===2){head.rotation.x=.39;hands[0].rotation.x=-1.12-.2*gesture}
    if(job.station.startsWith('seat')){
      if(!illustrated)hands[1].rotation.x=-.19-.8*Math.max(0,gesture)
      head.rotation.y=.23*sin(t*.71+id)
    }else if(!illustrated&&id===1&&gesture>.38)hands[1].rotation.x=-2.38
  }else if(job?.moving&&state.wild?.work[id]){
    const kind={fish:1,berries:2,wood:3,water:5}[job.station]
    if(kind!==undefined){
      if(tool.userData.item!==kind){tool.clear();tool.add(props[kind].clone());tool.userData.item=kind}
      tool.visible=true;if(illustrated)handle(m.userData,kind,t,true)
      else hands[1].rotation.x=kind===1?-2.13:-1.25
    }
  }else if(state.evening){
    if(clockHour()>24)head.rotation.x=.28+.13*sin(t+id)
    else if(!illustrated&&Math.floor(t/3)%5===i)hands[0].rotation.x=-1.45+.32*sin(t*4)
  }
   if(illustrated&&mode==='play'&&banterTurn&&t<banterTurn.end&&!aboard){
     const {speaker,listener,start,end}=banterTurn
     const speaking=id===speaker
     if(speaking||id===listener){
       const peer=crew[speaking?listener:speaker].m.position
       const turn=Math.atan2(peer.x-m.position.x,peer.z-m.position.z)-m.rotation.y
       const u=t-start,k=min(1,u*3,(end-t)*3)
       const gaze=cl(Math.atan2(sin(turn),cos(turn)),-1.2,1.2)
       const syllable=speaking?lipSync(id,abs(sin(12*u)*cos(3.2*u))):0
       head.rotation.y=lerp(head.rotation.y,gaze-m.userData.spine.rotation.y,k)
       head.rotation.x=lerp(head.rotation.x,.064*sin((speaking?5:3.4)*u),k)
       expression(head,1-m.userData.eyes.scale.y,k*syllable,.41*k*max(0,sin(u*3)))
     }
   }
 })
 drawPaddle(at(2,2),match,state.player,t)
 if(at(3,4)&&D(target())<14){
   const chikh=crew[0].m
   chikh.position.set(61,height(61,-166)-.8+(match?1-match.n/3:0),-166)
   chikh.rotation.y=.12
   chikh.userData.hands.forEach(hand=>hand.rotation.x=-2)
   if(match){
     const helpers=[crew[2],crew[5],crew[3]]
     helpers.forEach(({m},i)=>{
       const u=i===1?1.9:i===2?-2.25:-1.22
       m.position.set(61+u,height(61+u,-166),-165.7)
       m.rotation.y=u>0?-1.85:1.85
       m.userData.hands.forEach(hand=>hand.rotation.x=-1.24)
     })
   }
 }
 dog.visible=!shots
 const pet=t<petUntil&&!aboard,patrol=routine(6,campTime,clockHour(),day)
 const master=crew[1].m.position
 const follows=!aboard&&(state.wild&&(state.wild.mate===1||state.player===1)||state.online&&(state.player===1||net.players.some(p=>p.online&&p.id===1&&p.activity==='camp')))
 let dx=pet?x-1.15*fz:follows?master.x-1.3*fz-1.8*fx:patrol.x,dz=pet?z+1.15*fx:follows?master.z+1.3*fx-1.8*fz:patrol.z
 if(state.wild?.today.guard&&!pet){dx=-1.24;dz=5.28}
 if(pet&&walking<.08&&t-petStart<3.2){
   dx=x+.22*fz+.98*fx;dz=z-.22*fx+.98*fz
 }
 if(!pet&&at(1,1)&&D(pier)>3){
   const i=trail.findIndex(p=>p[0]<x-2)
   const p=trail[i===-1?trail.length-1:i]
   const a=Math.atan2(p[0]-x,p[1]-z)
   dx=x+sin(a)*3.9;dz=z+cos(a)*3.9
 }
 const dist=hypot(dx-dog.position.x,dz-dog.position.z),close=nearDog()
 const speed=dist>18?0:min(8,dist*6)
 const toward=atanDog(dx,dz),gaze=atanDog(x,z)
 function atanDog(u,v){return Math.atan2(u-dog.position.x,v-dog.position.z)}
 const yaw=speed>.55?toward:close?gaze:patrol.yaw
 dog.rotation.y=smoothAng(dog.rotation.y,yaw,min(1,dt*7))
 const k=dist>18?1:min(1,dt*speed/max(.001,dist))
 dog.position.x+=k*(dx-dog.position.x);dog.position.z+=k*(dz-dog.position.z)
 dog.position.y=height(dog.position.x,dog.position.z)
 const offset=gaze-dog.rotation.y
 if(mode!=='detail')animateDog(t,dt,speed,Math.atan2(sin(offset),cos(offset)),close,pet)
 const petAge=t-petStart
 const pat=pet&&mode==='play'&&!carrying&&walking<.08&&dist<.34?
   T.MathUtils.smoothstep(petAge,.36,1.08)*(1-T.MathUtils.smoothstep(petAge,2.38,3.15)):0
 if(pat){
   stroke(hero,dogHead,pat,t)
   $('#speech').hidden=true
 }
 gnats.visible=(day===3&&n>0&&n<=3||state.wild&&x>30&&!state.rain)&&!prefs.eco
 if(gnats.visible){
   gnats.position.set(x+.29*sin(5*t),y+.21*sin(7*t),z+.21*cos(t*4))
   gnats.rotation.y=t*1.2+.22*sin(t*4)
 }
 bear.visible=at(3,3)&&D(target())<20
 bear.position.set(172,height(172,-285),-285);bear.rotation.y=-.43
 bear.scale.y=1+.016*sin(t*5)
 bear.rotation.z=.043*sin(t*2)
 const burn=state.wild?cl(state.wild.fire/34,0,1):1
 lid.visible=!!state.wild?.covered
 sparks.visible=burn>0
 flames.forEach((f,i)=>{f.visible=burn>0;f.scale.y=burn*(.7+.46*sin(8*t+i*3)+.24*sin(13*t+i))})
 smokes.forEach((f,i)=>{
   const a=(t*.19+i/smokes.length)%1
   f.position.set(.26*sin(i+t)+a*a*(.55+1.6*sin(.18*t)+rain*2),Y+.66+3.45*a,a*a*(dusk*6+2.5+rain*2.1))
   f.scale.setScalar(.7+2.9*a)
   f.material.rotation=i+t*.29
   f.material.opacity=.19*(1-a)*burn
 })
 const pts=sparks.geometry.attributes.position
 for(let i=0;i<pts.count;i++){
   const a=(t*.56+i*.236)%1
   pts.setXYZ(i,.39*sin(i*3+t*4*a),Y+.39+a*(1.9+cos(i)),cos(i*13)*.32+a*a*.58)
 }
 pts.needsUpdate=true
 // Keep the path legible in the evening, without lighting up the forest.
 torch.intensity=!aboard&&!intro?(state.beam?128:night*90*cl((hypot(x,z)-10)/12,0,1)):0
 if(torch.intensity){
   const u=sin(cameraYaw),v=cos(cameraYaw)
   torch.position.set(x+u*.36,y+1.66,z+v*.36)
   const reach=cl(7.5-camTilt*6,2.1,10)+.11*sin(t*4)
   torch.target.position.set(x+u*reach,height(x+u*reach,z+v*reach)+.18+.056*walking*sin(stepT),z+v*reach)
 }
 fireLight.intensity=burn*((state.evening||state.wild&&dusk>.35?28:10)+3*sin(10*t))
 waterMat.uniforms.time.value=t
 const p=target();marker.position.set(p[0],(aboard?0:height(...p))+(at(0,0)?1.9:2.6)+sin(t*2)*.16,p[1]);marker.visible=(!state.free||!!state.wild)&&mode!=='photo'&&!match&&!intro&&!at(2,2)&&!(at(6,0)&&D(stove)<4.4)&&!bear.visible&&D(p)>radius()*.8;marker.rotation.y=t*1.75
 truck.visible=pits.visible=!!journey
 scraps.visible=at(6,0)||!!state.wild?.mess
 if(!scraps.visible)scattered=null
 else if(!scattered&&D(stove)<4)scattered=t
 flock.forEach(({root,wings},i)=>{
   const a=scattered===null?0:Math.max(0,t-scattered-.09*i)
   root.visible=scraps.visible&&a<3
   if(!root.visible)return
   root.position.set((i-2)*.82+(i-2)*a*a,Y+(i%2?.975:0)+a*2.7+.05*sin(t*7+i),i%2?7.25-a*2:5.06-a*2)
   root.rotation.y=pi-(i-2)*.57
   root.rotation.x=a?-.18:.45*sin(i+t*4)
   wings.forEach((w,k)=>w.rotation.z=(k?1:-1)*(a?sin(20*a): -1.32))
 })
 if(journey){
   hero.visible=marker.visible=false
   const j=journey,angle=sin(t*19)*j.bump
   truck.position.set(x,y-Y+.09+j.bounce,z)
   truck.rotation.set(j.roll,pi-j.lateral*.055,.04*sin(t*6)+angle*.16,'YXZ')
   camera.position.set(x+8.8,y+5.25,z)
   camera.lookAt(x-5,y+.2,-5)
 }else if(intro){
  camera.position.set(-13+.8*sin(t*.13),Y+3.55,-4+1.5*cos(t*.13));camera.lookAt(-.9,Y+1.65,-.25)
 }else{
  const sup=at(2,2)
  let yaw=sup?-pi/2:cameraYaw,dist=aboard?10.4:carrying?6.35:5.18,aim=new V(x,y+(aboard?1.4:1.32),z)
  if(sup){
    yaw=-1.87;camTilt=.44
    aim.copy(board.position);aim.y-=innerHeight<520?.54:.14
    dist=max(5.36,5.1/camera.aspect)
  }
  if(aboard&&!towing&&!sup&&day!==5){aim.x+=(tow.position.x-x)*.44;aim.z+=(tow.position.z-z)*.44;dist=max(11,8.6/camera.aspect)}
  if(towing){yaw+=.63;dist=max(15,8.5/camera.aspect);aim.x-=fx*3.6;aim.z-=fz*3.6}
  let over=0
  for(const cabin of cabins){
   const p=cabin.position,inside=abs(p.x-x)<2.8&&abs(p.z-z)<2.1
   if(inside||abs(p.x-x)<.86&&abs(p.z-2.1-z)<1.02)over=1
  }
  let cx=aim.x-sin(yaw)*dist*cos(camTilt),cz=aim.z-cos(yaw)*dist*cos(camTilt),cy=aim.y+sin(camTilt)*dist+.6
  if(over){cx=x;cz=z;cy=y+1.91;aim.set(x+sin(yaw)*2,cy-2*sin(camTilt),z+cos(yaw)*2);hero.visible=false}
  else{
   for(const c of cabins)if(abs(cx-c.position.x)<3.45&&abs(cz-c.position.z)<2.88){cx=x-sin(yaw)*1.5;cz=z-cos(yaw)*1.5;cy=y+2.16}
   cy=max(cy,height(cx,cz)+1.28)
  }
  if(shots){
    camera.position.set(7.95,Y+1.98,tour?3.1:2.6)
    camera.lookAt(7.95,Y+1.18,-2.35)
    camera.updateMatrixWorld()
    const aimPoint=new V(match.aim,match.flight?match.height:Y+1.6+match.elevation,-2.36).project(camera)
    $('#reticle').style.left=(aimPoint.x+1)*50+'%'
    $('#reticle').style.top=(1-aimPoint.y)*50+'%'
  }
  else if(at(6,0)&&D(stove)<4.4){camera.position.set(-2.8,Y+2.35,3.8);camera.lookAt(.15,Y+.76,6.45)}
  else if(cup.visible||at(3,4)&&match){camera.position.set(61,height(61,-166)+2.1,-166+max(5.1,3.8/camera.aspect));camera.lookAt(61,height(61,-166)+.57,-166)}
  else {
    camera.position.set(cx,cy,cz)
    if(pat&&!over){
      const offset=max(2.41,2.34/camera.aspect)
      const side=new V(x+fz*offset+fx*1.25,y+1.14,z-fx*offset+fz*1.25)
      if(!cabins.some(c=>abs(c.position.x-side.x)<3.3&&abs(c.position.z-side.z)<2.8)){
        camera.position.lerp(side,pat)
        aim.lerp(new V(x+.46*fx,y+.728,z+.46*fz),pat)
      }
    }
    camera.lookAt(aim)
  }
 }
 drawSkipping(match?.skip,camera,hero,x,z)
 renderSpinning({m:match?.fish?match:null,hero,friends,boat,tow,state,t,camera,waterMat})
 const throttle=aboard?(match?.fish?min(1,hypot(match.driveX,match.driveY)*.28):match?.tug?min(1,match.throttle):walking):0
 if(mode==='ride'){
   marker.visible=false
   boat.visible=trip.large;tow.visible=!trip.large
   for(const c of [boat,tow]){c.position.set(x,0,z);c.rotation.y=state.yaw}
   if(state.online){
     const idx=trip.large?1:0,other=net.world?.week.voyages[idx]
     if(other&&net.players.some(p=>p.online&&p.activity==='ride'&&p.vessel===idx)){
       const hull=idx?tow:boat
       hull.visible=true;hull.position.set(other.x,0,other.z);hull.rotation.y=other.yaw
     }
   }
 }
 floatHull(boat,t,dt,mode==='ride'&&trip.large?trip.speed:throttle,waterMat,0)
 floatHull(tow,t,dt,mode==='ride'&&!trip.large?trip.speed:match?.fish&&match.fleet?min(1,hypot(match.fleet[1-match.vessel].vx,match.fleet[1-match.vessel].vy)*.32):!match?.fish&&day!==5?throttle:0,waterMat,1,towing)
 if(match?.fish?.fleet){
   const b=match.fleet[1-match.vessel]
   const dx=boat.position.x-tow.position.x,dz=boat.position.z-tow.position.z
   const rear=-dx*sin(tow.rotation.y)-dz*cos(tow.rotation.y)
   const across=abs(dx*cos(tow.rotation.y)-dz*sin(tow.rotation.y))
   const shift=across-1-rear*.263
   const wave=rear>0&&rear<30?Math.exp(-shift*shift*.59)*min(1,hypot(b.vx,b.vy)*.39)*(1-rear/30):0
   boat.rotation.z+=.108*wave*sin(t*5)
   boat.position.y+=.104*wave*cos(t*5)
 }
 if(mode==='ride'){
   trip.pose(camera,state,t)
   if(state.online){
     const idx=trip.large?1:0,hull=idx?tow:boat
     const team=net.players.filter(p=>p.online&&p.activity==='ride'&&p.vessel===idx)
     hull.visible=team.length>0
     team.forEach(({id},j)=>{
       const m=crew[id].m
       m.visible=true
       m.position.copy(hull.localToWorld(new V(j?.14:-.23,.093,[-1.4,0,1.32][j])))
       m.quaternion.copy(hull.quaternion)
       if(j)m.rotateY(j===2?2.45:-.64)
       animateMan(m,t+j,0,false,true)
     })
   }
 }
 if(state.parkedBoat){
   const b=state.parkedBoat,s=b.large?boat:tow
   boat.visible=b.large;tow.visible=!b.large
   s.position.set(b.x,0,b.z);s.rotation.y=b.yaw
   floatHull(s,t,dt,0,waterMat,b.large?0:1)
   againBoat.textContent='Вернуться в лодку · '+Math.round(D([b.x,b.z]))+' м'
 }
 else if(aboard&&!match?.fish&&!at(2,2)&&!match?.skip){
   // Anchor each passenger to the bank, including heel on turns.
   for(const person of crew){
     const {m}=person
     if(!m.visible||state.wild?.work[person.id])continue
     const ship=m.position.distanceTo(boat.position)<m.position.distanceTo(tow.position)?boat:tow
     const yaw=ship.rotation.y
     const d=(m.position.x-ship.position.x)*sin(yaw)+(m.position.z-ship.position.z)*cos(yaw)
     const aft=d< -1
     m.position.copy(ship.localToWorld(new V(aft?-.23:0,.085,d)))
     m.quaternion.copy(ship.quaternion)
     if(d>1)m.rotateY(pi)
     if(aft&&!towing){
       m.userData.hands[1].rotation.x=.44
       if(m.userData.elbows)m.userData.elbows[1].rotation.x=-.24
     }
   }
   if(towing){
     const start=boat.localToWorld(new V(.53,.61,-2.14)),end=tow.localToWorld(new V(.11,.724,2.77))
     cord.position.copy(start);cord.rotation.y=Math.atan2(start.x-end.x,start.z-end.z)
     const distance=hypot(start.x-end.x,start.z-end.z)
     cord.children.forEach((link,i)=>{
       const f=i/13,u=link.userData,slack=1-min(1,match?.pull||0)
       const target=(end.y-start.y)*f-(.08+.28*slack)*sin(f*pi)
       const k=min(.04,dt)
       u.drop??=target;u.v??=0
       u.v+=k*(95*(target-u.drop)-8*u.v)
       u.drop+=k*u.v
       link.position.set(.085*slack*sin(f*pi)*sin(3*t-f*3),i&&i<13?u.drop:target,-distance*f)
       link.rotation.x=(i%2?pi/2:0)+sin(t*3+i*.4)*.1
       link.scale.x=cl(distance/1.53,.85,2.1)
     })
   }
 }
 if(intro)for(const f of friends)if(f.m.position.distanceTo(camera.position)<4.8)f.m.visible=false
 if(mode==='chat'){crew[closeUp.speaker].m.visible=false;marker.visible=false}
 if(state.online&&mode==='play'&&!state.hauling){
   marker.visible=false
   function greeting(m){
     const u=m.userData
     u.hands[1].rotation.set(-2.41,0,.7+.19*sin(11*t))
     if(u.elbows)u.elbows[1].rotation.set(-.42,0,-.52+.22*cos(t*11))
   }
   if(net.waving)greeting(hero)
   for(const f of friends){
     const remote=net.players.find(p=>p.id===f.id)
     if(!remote?.online)continue
     const m=f.m
     m.visible=remote.online&&['camp','range'].includes(remote.activity)
     if(!m.visible)continue
     const point=new V(remote.x,height(remote.x,remote.z),remote.z)
     const last=m.userData.networkPosition??=point.clone()
     if(last.distanceTo(point)>5)last.copy(point)
     m.position.copy(last.lerp(point,min(1,dt*12)))
     m.rotation.y=remote.yaw
     animateMan(m,t*8,remote.walk)
     if(remote.gest)greeting(m)
     if(remote.activity==='range')for(const h of m.userData.hands)h.rotation.x=remote.shot?-1.52:-1.04
   }
 }
 for(const c of cabins){
   for(const pack of c.userData.packs)pack.visible=!(mode==='vignette'&&['nightA','nightB'].includes(cut))
   const door=c.userData.hinge
   const near=!aboard&&hypot(x-c.position.x,z-c.position.z+2.1)<2.06
   door.rotation.y=lerp(door.rotation.y,near?1.67:0,1-Math.exp(-dt*9))
 }
 if(mode==='vignette')renderCut()
 else for(const c of cabins)if(abs(c.position.x-camera.position.x)<2.78&&abs(c.position.z-camera.position.z)<2.1){
   bulb.position.copy(c.position).add(new V(0,2.31,.45));bulb.intensity=7
 }
 forest.update(camera)
 updateBanks(camera)
 sky.position.copy(camera.position)
}
let last=performance.now(),lastDraw=0,lastMode=''
function tickRound(){
 if(match.skip)skipTick();else if(match.tour)updateTour();else if(match.carry)carryTick();else if(match.shoot)shootTick();else if(match.tug)towTick();else if(match.fish)angling.tick(dt,keys);else if(match.balance)balanceTick();else barTick()
}
function run(now){
 // Still panels need only an occasional background frame. The gameplay clock
 // stays separate from the render cap.
 const interval=mode==='title'||mode==='chat'||mode==='detail'?1000/30:['play','minigame','photo','drive','ride'].includes(mode)?0:100
 if(mode==='network'&&lastMode===mode){
   // Static room panels don't need another lake render on every packet.
   last=now;requestAnimationFrame(run);return
 }
 if(mode===lastMode&&now-lastDraw<interval){requestAnimationFrame(run);return}
 lastDraw=now;lastMode=mode
 dt=cl((now-last)/1000,0,.064);last=now;t+=dt
 net.update();if(match?.fish&&state.online)net.sync(match)
 if(mode==='ride')trip.step(state,keys,dt)
 if(mode==='drive')driveTick()
 if(mode==='play'){
   if(state.hauling)carryTogether();else move();chatWhileMoving();overhear()
   if(state.wild)life.tick(dt)
 }
 if(mode==='play'||mode==='minigame'){
  if(!match?.tour&&!match?.fish)updateHud();if(mode==='minigame'){tickRound()}
  if(prefs.sound&&t>ambient&&mode==='play'){
   ambient=t+4+rand()*7
   if(!state.aboard){tone(1900,.18,.012,2610);tone(1840,.2,.012,2240,.21)}
  }
 }
 if(mode==='detail'){showDetail();requestAnimationFrame(run);return}
 if(match?.fish&&match.underwaterActive){
   drawUnder(renderer,match,camera.aspect)
   requestAnimationFrame(run)
   return
 }
 stepScene()
 weather.reflect(renderer,camera,state.aboard||land(state.x,state.z)<30,t,prefs.eco,high)
 if(mode==='chat'){focusCamp();closeUp.draw(dt)}
 else renderer.render(scene,camera)
 rememberFrame()
 requestAnimationFrame(run)
}
Promise.all([castReady,laikaReady,fishReady,trailReady]).then(()=>{
 title()
 requestAnimationFrame(run)
 net.entry()
})
