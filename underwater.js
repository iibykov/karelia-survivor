import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {habitat,depthAt,timber} from './lake.js'
const {sin,cos,min,max,PI,abs}=Math
const vec=(...a)=>new T.Vector3(...a)
const skin=new T.MeshStandardMaterial({roughness:.55,vertexColors:true,side:T.DoubleSide})
const sphere=new T.SphereGeometry(1,12,8)
const surface=(color,options={})=>new T.MeshStandardMaterial({color,...options})
function mesh(g,mat,parent,x=0,y=0,z=0){
 const o=new T.Mesh(g,mat);parent.add(o);o.position.set(x,y,z);return o
}
function bead(parent,mat,x,y,z,w,h,d){
 const o=mesh(sphere,mat,parent,x,y,z);o.scale.set(w,h,d);return o
}
function geometry(pos,colors,indices){
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setIndex(indices);g.computeVertexNormals();return g
}
// Body length is normalised. The dorsal outline, bars and markings follow
// the cross sections, so both sides are visible in the lake and on a trophy.
function fishShape(pike){
 const pos=[],colors=[],indices=[],n=26
 const profile=pike?[[0,.006,.003],[.026,.018,.021],[.087,.024,.031],[.158,.059,.054],[.2,.071,.061],[.47,.077,.066],[.7,.062,.052],[.81,.031,.023],[.95,.002,.001]]:
 [[0,.002,.002],[.055,.055,.034],[.18,.117,.078],[.37,.139,.081],[.57,.108,.065],[.77,.04,.021],[.89,.001,.001]]
 const dark=new T.Color(pike?0x314733:0x344c3a),side=new T.Color(pike?0x869548:0xaeb357),light=new T.Color(0xfaf1c6)
 for(let i=0;i<=84;i++){
   const u=i/84,q=u*profile.at(-1)[0]
   const j=profile.findIndex((a,k)=>k>0&&a[0]>=q),[a,h,w]=profile[j-1],[b,H,W]=profile[j],v=(q-a)/(b-a)
   for(let k=0;k<n;k++){
     const angle=k*2*PI/n,f=cos(angle)
     const x=.45-q,y=f*(h+(H-h)*v),z=sin(angle)*(w+(W-w)*v)
     pos.push(x,y,z)
     const c=side.clone().lerp(f>0?dark:light,abs(f)**1.35)
     if(q<(pike?.126:.074)&&abs(f+.22+q*1.8)<.135)c.lerp(dark,.95)
     if(abs(q-(pike?.225:.196)+.052*f*f)<.009&&abs(f)<.77)c.lerp(dark,.66)
     if(!pike&&q>.19&&q<.74&&f>-.52&&cos(q*61+f*1.03)> .31-.47*f)c.lerp(dark,.84)
     if(pike&&q>.2&&q<.78&&abs(f)<.86&&sin(q*108+f*3.1)+cos(f*12+sin(25*q))>1.16)c.lerp(light,.72)
     c.multiplyScalar(.94+.1*sin(i*31+k*44));colors.push(c.r,c.g,c.b)
     if(i){const p=(i-1)*n+k,r=(i-1)*n+(k+1)%n;indices.push(p,p+n,r,r,p+n,r+n)}
   }
 }
 const finColor=pike?0x93904a:0xdf5d26
 function fin(points,color){
   const start=pos.length/3
   points.forEach(([x,y,z=0],i)=>{
     pos.push(x,y,z)
     const c=new T.Color(color).multiplyScalar(i%2?.85:1.04);colors.push(c.r,c.g,c.b)
     if(i>1)indices.push(start,start+i-1,start+i)
   })
 }
 if(pike)fin([[-.17,.036],[-.244,.143],[-.352,.129],[-.317,.036]],0x787634)
 else{
   fin([[.208,.085],[.137,.22],[.078,.211],[-.028,.168],[-.072,.103]],0x647848)
   for(let i=0;i<6;i++)fin([[.181-i*.038,.122],[.143-i*.038,.244-i*.012],[.107-i*.038,.161]],0x4b613d)
 }
 for(const s of [-1,1]){
   fin([[.192,.02,s*.067],[.07,-.066,s*.124],[.043,-.021,s*.103]],finColor)
   fin([[.087,-.048,s*.04],[.012,pike?-.125:-.197,s*.051],[-.076,-.086,s*.033]],finColor)
 }
 fin([[-.193,-.036],[-.299,pike?-.113:-.15],[-.32,-.047]],finColor)
 const body=geometry(pos,colors,indices)
 const parts=[body]
 for(const s of [-1,1]){
   for(const [z,r,color] of [[.06,.028,0xffd66e],[.073,.018,0x151f1c],[.08,.005,0xffffff]]){
     const g=sphere.clone().scale(r,r,r*.65).translate(pike?.286:.319,.024,(pike?z-.011:z)*s)
     const c=new T.Color(color),arr=new Float32Array(g.attributes.position.count*3)
     for(let i=0;i<arr.length;i+=3)c.toArray(arr,i)
     g.setAttribute('color',new T.BufferAttribute(arr,3));g.deleteAttribute('uv');parts.push(g)
   }
 }
 const trunk=mergeGeometries(parts)
 const tail=geometry([.026,0,0,-.17,.112,0,-.136,0,0,-.17,-.112,0,.026,-.036,0,.026,.036,0],
   Array.from({length:6},(_,i)=>new T.Color(finColor).multiplyScalar(i%2?.82:1).toArray()).flat(),
   [0,5,1,0,1,2,0,2,3,0,3,4])
 return {trunk,tail}
}
const shapes=[fishShape(false),fishShape(true)]
export function fishModel(pike){
 const shape=shapes[+pike],g=new T.Group()
 mesh(shape.trunk,skin,g)
 mesh(shape.tail,skin,g,pike?-.365:-.331)
 return g
}
export function fishLength(f){return (f.name==='Щука'?.44:.295)*Math.cbrt(f.grams/370)}
function scenery(site){
 const lake=new T.Group(),pos=[],col=[],idx=[],N=170
 let seed=90348+site
 const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){
   const x=(i-N/2)*.92,y=j*.74-37,d=depthAt(site,x,y)
   const c=new T.Color({sand:0xbab182,mud:0x827859,rock:0x818574,weeds:0x778444}[habitat(site,x,y)]).multiplyScalar((.73+.37*r())*(1-.067*d))
   pos.push(x,-d,-y);col.push(c.r,c.g,c.b)
   if(i&&j){const q=(N+1)*j+i;idx.push(q-N-2,q-N-1,q,q-N-2,q,q-1)}
 }
 const bottom=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 const timer={value:0}
 bottom.onBeforeCompile=s=>{
   s.uniforms.clock=timer
   s.vertexShader='varying vec3 floorP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloorP=position;')
   s.fragmentShader='varying vec3 floorP; uniform float clock;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 p=floorP.xz*4.0;
   float f=sin(p.x+sin(1.7*p.y+clock))+cos(1.1*p.y+cos(p.x-clock*.8))+.42*sin(dot(p,vec2(2.1,1.3))+clock);
   float grain=fract(sin(dot(floor(p*21.),vec2(12.9898,78.233)))*43758.5453);
   diffuseColor.rgb*=.68+.21*grain+.54*exp(-abs(f)*9.)+.055*sin(p.x*7.+f)*cos(p.y*6.);
   `)
 }
 mesh(geometry(pos,col,idx),bottom,lake)
 const stone=new T.InstancedMesh(new T.DodecahedronGeometry(1,0),surface(0xffffff,{flatShading:true}),3900)
 const temp=new T.Object3D()
 const grass=[],shade=[],tri=[]
 for(let i=0;i<3900;i++){
   const x=108*r()-54,y=82*r()-21,d=depthAt(site,x,y),kind=habitat(site,x,y)
   const w=(kind==='rock'?.55:.18)*r()**1.5+.035
   temp.position.set(x,-d-w*.12,-y);temp.scale.set(w*1.28,w*.78,w)
   temp.rotation.set(r(),r()*5,r());temp.updateMatrix()
   stone.setMatrixAt(i,temp.matrix);stone.setColorAt(i,new T.Color(i%2?0x72795e:0x948671).multiplyScalar(.52+r()*.62))
   if(kind!=='weeds'&&i%4)continue
   for(let j=0;j<7;j++){
     const a=r()*6.28,h=(.15+.93*r())*(kind==='weeds'?1.04:.46),dx=sin(a)*.24,dz=cos(a)*.24
     const k=grass.length/3
     for(let b=0;b<=3;b++){
       const u=b/3,w=.025*(1-u*.91)
       for(const sign of [-1,1]){
         grass.push(x+dx*(.4+u)+w*sign-.16*u*u,-d-.1+h*u,-y+dz*(.5+u)+sign*w*cos(a))
         shade.push(.03+.13*u,.073+.25*u,.018+.035*u)
       }
       if(b){const q=k+b*2;tri.push(q-2,q-1,q,q,q-1,q+1)}
     }
   }
 }
 lake.add(stone)
 mesh(geometry(grass,shade,tri),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),lake)
 const wood=surface(0x584735)
 for(const [x,y,len,a] of timber[site]){
   const log=new T.Group();log.position.set(x,-depthAt(site,x,y)+.18,-y);log.rotation.y=a
   mesh(new T.CylinderGeometry(.113,.157,len,9),wood,log).rotation.z=PI/2
   for(const s of [-1,1])mesh(new T.CylinderGeometry(.026,.075,.68,7),wood,log,s*.48,.18).rotation.z=-s*.69
   lake.add(log)
 }
 return {lake,timer}
}
function waterCeiling(world){
 const clock={value:0}
 const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{clock},
 vertexShader:'varying vec3 pt; varying vec3 eye; void main(){eye=(modelMatrix*vec4(position,1.)).xyz;pt=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 pt; varying vec3 eye; uniform float clock;
 void main(){
   vec2 p=pt.xy;
   float k=sin(p.x*3.+cos(p.y*8.+clock))+sin(p.y*12.+sin(p.x*5.-clock)*2.+clock)+.34*sin(p.y*32.+clock);
   float lum=.55+.19*k;
   vec3 tint=mix(vec3(.053,.21,.185),vec3(.69,.92,.72),lum);
   gl_FragColor=vec4(mix(tint,vec3(.0176,.136,.127),smoothstep(1.4,12.,length(eye-cameraPosition))),1.);
   #include <colorspace_fragment>
 }`})
 mesh(new T.PlaneGeometry(230,230),mat,world,0,.02,0).rotation.x=PI/2
 return clock
}
function lureModel(scene){
 const g=new T.Group(),metal=surface(0xffcc48,{metalness:.28,roughness:.22}),wire=surface(0xdee6df)
 scene.add(g)
 const rotor=new T.Group();g.add(rotor)
 const blade=bead(rotor,metal,-.025,.032,0,.061,.008,.024)
 for(let i=0;i<3;i++)bead(rotor,surface(0xc63523),-.019-i*.019,.041,0,.006,.003,.006)
 const spoon=bead(g,metal,0,0,0,.097,.027,.039)
 const jig=bead(g,metal,-.026,0,0,.084,.023,.02)
 const paddle=bead(g,metal,-.105,0,0,.014,.042,.016)
 const body=bead(g,wire,.013,0,0,.065,.012,.012)
 bead(g,surface(0xde4425),-.064,0,0,.027,.017,.017)
 for(let k=0;k<3;k++){
   const hook=new T.CatmullRomCurve3([vec(-.058,0,0),vec(-.107,0,0),vec(-.108,.019,0),vec(-.09,.025,0)])
   mesh(new T.TubeGeometry(hook,9,.0026,5),wire,g).rotation.x=k*2*PI/3
 }
 return (m,v,a)=>{
   g.position.copy(v);g.rotation.y=-PI/2-a
   g.rotation.z=m.speed>.4?.09:.64
   const slot=m.log.slot;metal.color.set(m.bait.colour)
   rotor.visible=slot<2;rotor.rotation.x=m.spin;spoon.visible=slot===2;spoon.rotation.x=sin(m.spin*.39)*1.3
   paddle.visible=jig.visible=slot===3;paddle.position.z=sin(m.spin)*.025;body.visible=slot!==2
   blade.scale.x=slot===1?.069:.056
   g.scale.setScalar(.85)
 }
}
export function underwater(){
 const world=new T.Scene(),lens=new T.PerspectiveCamera(54,1,.028,46),sun=new T.DirectionalLight(0xfffee1,2.4)
 sun.position.set(-5,9,3)
 world.add(sun,new T.HemisphereLight(0xbdfaff,0x567439,1.68))
 world.fog=new T.FogExp2(0x246764,.18);world.background=world.fog.color
 const clock=waterCeiling(world),bait=lureModel(world),beds=[],fish=[]
 const particles=new T.BufferGeometry()
 const dust=Array.from({length:740},(_,i)=>[sin(i*88)*4,cos(i*134)*4,cos(i*97)*4]).flat()
 particles.setAttribute('position',new T.Float32BufferAttribute(dust,3))
 const flecks=new T.Points(particles,new T.PointsMaterial({color:0xe9f9ca,size:.009,transparent:true,opacity:.54,depthWrite:false}))
 world.add(flecks)
 const line=mesh(new T.CylinderGeometry(.001,.001,1,5),new T.MeshBasicMaterial({color:0xe6eac9,transparent:true,opacity:.56}),world)
 const leader=mesh(new T.CylinderGeometry(.002,.002,.25,6),surface(0x464e49),world)
 return (renderer,m,aspect)=>{
   const site=m.site,t=m.elapsed,bed=beds[site]??=scenery(site)
   if(!bed.lake.parent)world.add(bed.lake)
   for(const b of beds)if(b)b.lake.visible=b===bed
   bed.timer.value=clock.value=t
   const p=m.point(),v=vec(p.x,-max(.13,min(m.bottom-.092,m.depth)),-p.y),a=m.bearing+(m.phase==='fight'?m.fishSide*.35:0)
   const along=vec(sin(a),0,-cos(a)),right=vec(cos(a),0,sin(a))
   bait(m,v,a)
   const seat=m.station[0],end=vec(m.boat.x+seat.x,1.6,-m.boat.y-seat.y)
   const unit=end.clone().sub(v).normalize()
   leader.visible=!!m.log.leader;leader.position.copy(v).addScaledVector(unit,.125)
   leader.quaternion.setFromUnitVectors(vec(0,1,0),unit)
   line.position.lerpVectors(v,end,.5);line.quaternion.copy(leader.quaternion)
   line.scale.set(.72+m.log.gauge*.23,end.distanceTo(v),.72+m.log.gauge*.23)
   for(let i=0;i<max(fish.length,m.school.length);i++){
     const f=m.school[i]
     if(!f){fish[i].visible=false;continue}
     if(!fish[i]||fish[i].userData.pike!==f.pike){
       if(fish[i])world.remove(fish[i])
       fish[i]=fishModel(f.pike);world.add(fish[i]);fish[i].userData.pike=f.pike
     }
     const obj=fish[i],contact=f===m.targetFish&&['fight','bite'].includes(m.phase)
     const len=fishLength(f.catch)*1.26
     obj.position.set(f.x,-f.z,-f.y);obj.visible=obj.position.distanceTo(v)<10
     if(!obj.visible)continue
     obj.rotation.y=PI/2-f.heading+.1*sin(t*7+f.seed)
     obj.scale.setScalar(len)
     obj.children[1].rotation.y=.52*sin(t*(f.state==='patrol'&&!contact?7:19)+f.seed)
     if(contact){
       obj.position.copy(v).addScaledVector(along,.45*len+.068)
       obj.rotation.y=-PI/2-a+.14*sin(t*13)
     }
   }
   lens.aspect=aspect;lens.updateProjectionMatrix()
   const zoom=aspect<.9?1.86:1.19
   const focus=v.clone().addScaledVector(along,aspect<.9?.18:.34)
   lens.position.copy(focus).addScaledVector(right,-zoom).addScaledVector(along,-.31)
   lens.position.y=min(-.11,max(v.y+.21,-depthAt(site,lens.position.x,-lens.position.z)+.24))
   focus.y-=.11
   lens.lookAt(focus)
   flecks.position.copy(v);flecks.rotation.y=t*.066
   world.fog.density=site===2?.29:.174+m.depth*.012
   sun.intensity=2.66-.18*m.depth-(m.log.rain?.5:0)
   renderer.render(world,lens)
 }
}
