import {lureModel} from './tackle.js'
import {fishModel,animateFish} from './fish.js'
export {fishModel,fishReady} from './fish.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {habitat,depthAt,timber} from './lake.js'
const {sin,cos,min,max,PI,abs}=Math
const vec=(...a)=>new T.Vector3(...a)
const surface=(color,options={})=>new T.MeshStandardMaterial({color,...options})
function mesh(g,mat,parent,x=0,y=0,z=0){
 const o=new T.Mesh(g,mat);parent.add(o);o.position.set(x,y,z);return o
}
function geometry(pos,colors,indices){
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setIndex(indices);g.computeVertexNormals();return g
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
 const stoneShape=new T.DodecahedronGeometry(1,1)
 const rock=stoneShape.attributes.position
 for(let i=0;i<rock.count;i++){
   const x=rock.getX(i),y=rock.getY(i),z=rock.getZ(i)
   const f=.98+.09*sin(4*x-3*y)*cos(3*z+5*y)+.037*cos(x*8+y*2)
   rock.setXYZ(i,x*f,y*f,z*f)
 }
 const granite=surface(0xffffff,{roughness:.94})
 granite.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 rock;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrock=position;')
   shader.fragmentShader='varying vec3 rock;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     float grit=fract(sin(dot(floor(rock*134.),vec3(19.2,3.8,7.3)))*4156.);
     float grain=fract(sin(dot(floor(rock*37.),vec3(12.9,7.8,42.1)))*9524.);
     float vein=sin(rock.z*9.+cos(rock.y*8.)+rock.x*11.+grain);
     diffuseColor.rgb*=.49+.59*grit+.29*grain+.15*vein;
   `)
 }
 const stone=new T.InstancedMesh(stoneShape,granite,3900)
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
 const foam=new T.BufferGeometry()
 const drops=new T.BufferAttribute(new Float32Array(66*3),3)
 foam.setAttribute('position',drops)
 const burst=new T.Points(foam,new T.PointsMaterial({color:0xb8f7ed,size:.006,transparent:true,opacity:.8,depthWrite:false}))
 burst.material.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
     float r=length(gl_PointCoord-.5);
     diffuseColor.a*=smoothstep(.0,.4,r)*(1.-smoothstep(.32,.5,r));
     #include <opaque_fragment>
   `)
 }
 burst.frustumCulled=false;world.add(burst)
 const line=mesh(new T.CylinderGeometry(.001,.001,1,5),new T.MeshBasicMaterial({color:0xe6eac9,transparent:true,opacity:.56}),world)
 const leader=mesh(new T.CylinderGeometry(.002,.002,.25,6),surface(0x464e49),world)
 return (renderer,m,aspect)=>{
   const site=m.site,t=m.elapsed,bed=beds[site]??=scenery(site)
   if(!bed.lake.parent)world.add(bed.lake)
   for(const b of beds)if(b)b.lake.visible=b===bed
   bed.timer.value=clock.value=t
   const p=m.point(),v=vec(p.x,-max(.13,min(m.bottom-.092,m.depth)),-p.y),a=m.bearing+(m.phase==='fight'?m.fishSide*.35:0)
   const along=vec(sin(a),0,-cos(a)),right=vec(cos(a),0,sin(a))
   const pulse=m.phase==='bite'?Math.exp(-m.timer*6):0
   v.y+=.028*pulse*sin(m.timer*35)
   const knot=bait.update(m,v,a),hook=bait.contact(m.log.slot)
   const seat=m.station[0],end=vec(m.boat.x+seat.x,1.6,-m.boat.y-seat.y)
   const unit=end.clone().sub(knot).normalize()
   leader.visible=!!m.log.leader;leader.position.copy(knot).addScaledVector(unit,.125)
   leader.quaternion.setFromUnitVectors(vec(0,1,0),unit)
   line.position.lerpVectors(knot,end,.5);line.quaternion.copy(leader.quaternion)
   line.scale.set(.72+m.log.gauge*.23,end.distanceTo(knot),.72+m.log.gauge*.23)
   burst.visible=!!pulse&&m.timer<.69
   if(burst.visible){
     const u=m.timer
     burst.position.copy(hook)
     burst.material.opacity=.85*(1-u/.69)
     for(let i=0;i<drops.count;i++)drops.setXYZ(i,(u+.032)*sin(i*81)*.33,.16*u+sin(i*49)*(.04+.25*u),cos(i*53)*(.07+.34*u))
     drops.needsUpdate=true
   }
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
     const chase=f.state==='follow'||f.state==='attack'
     const lunge=f.state==='attack'?T.MathUtils.smoothstep(f.timer,0,m.preview?.12:.057):0
     const gape=contact?pulse:lunge
     const data=obj.userData,elapsed=t-(data.last??t)
     if((!m.preview&&data.subject!==f)||data.phase===undefined||elapsed<0||elapsed>.2)data.phase=f.seed+t*6
     else data.phase+=elapsed*(contact?19:chase?13:6)
     data.last=t;data.subject=f
     animateFish(obj,data.phase,contact?1.38:chase?.89:.46,gape)
     obj.rotation.z=.036*sin(6*t+f.seed)
     obj.rotation.x=0
     if(contact||lunge){
       // Rotate around the mouth during the strike so it stays on the treble.
       const offset=.14*sin(t*13)+(contact&&m.phase==='fight'?.32*m.fishSide:0)
       const aim=-PI/2-a+offset
       const pitch=contact?.16*sin(t*17)*pulse:.08
       const target=hook.clone()
       const jaw=vec(.422*len,(-.023-.033*gape)*len,0).applyEuler(new T.Euler(0,aim,pitch,'YXZ'))
       const blend=contact?1:lunge
       obj.position.lerp(target.sub(jaw),blend)
       obj.rotation.y+=Math.atan2(sin(aim-obj.rotation.y),cos(aim-obj.rotation.y))*blend
       obj.rotation.z=pitch
       obj.rotation.x=.145*sin(t*11)*blend
     }
   }
   lens.aspect=aspect;lens.updateProjectionMatrix()
   const action=m.phase==='bite'||m.phase==='fight'||m.follows>0
   const orbit=m.preview?m.orbit:0
   const macro=m.preview&&m.macro
   const size=m.preview?m.scale:action?1:.79
   const zoom=(macro?.249:.82*size)*max(1,1.42/aspect)
   const focus=v.clone().addScaledVector(along,macro?.015:(m.preview?.385:.332)*size)
   lens.position.copy(focus).addScaledVector(right,-zoom*cos(orbit)).addScaledVector(along,zoom*(sin(orbit)-.09))
   lens.position.y=min(-.065,max(v.y+.118*zoom,-depthAt(site,lens.position.x,-lens.position.z)+.158))
   focus.y-=zoom*(m.preview?.051:.064)
   lens.lookAt(focus)
   flecks.position.copy(v);flecks.rotation.y=t*.066
   world.fog.density=site===2?.29:.174+m.depth*.012
   sun.intensity=2.66-.18*m.depth-(m.log.rain?.5:0)
   if(m.preview)lens.projectionMatrix.elements[9]=-m.margin
   renderer.render(world,lens)
 }
}
