import {rodView} from './rod-view.js'
import {fingers} from './motion.js'
import {lureModel} from './tackle.js'
import {animateFish} from './fish.js'
import {fishModel,fishLength} from './underwater.js'
import * as T from 'three'
const {sin,cos,PI,max,min,abs}=Math
const vec=(...a)=>new T.Vector3(...a)
const forward=a=>vec(sin(a),0,cos(a))
const up=vec(0,1,0)

export function fishingScene({scene,bar,blob,box,cy,flush,group,animateMan}){
 const gear=group(),first=rodView(gear)
 function strand(n,color,opacity=1){
   const buffer=new T.BufferGeometry()
   const p=new T.BufferAttribute(new Float32Array(3*n),3)
   buffer.setAttribute('position',p)
   const line=new T.Line(buffer,new T.LineBasicMaterial({color,transparent:true,opacity}))
   line.frustumCulled=false;gear.add(line)
   return (a,b,drop,knot=null,bow=0)=>{
     line.material.color.set(knot?0xff653e:color)
     line.material.opacity=knot?1:opacity
     for(let j=0;j<n;j++){
       const u=j/(n-1),f=knot?(u<.5?u*2:u*2-1):u
       const from=knot&&u>=.5?knot:a,to=knot&&u<.5?knot:b
       p.setXYZ(j,from.x+(to.x-from.x)*f+bow*4*f*(1-f),from.y+(to.y-from.y)*f-drop*4*f*(1-f),from.z+(to.z-from.z)*f)
     }
     p.needsUpdate=true
   }
 }
 const tackle=Array.from({length:6},()=>{
   const base=group(gear)
   bar([0,0,-.238],[0,0,.196],.022,0xb88552,24)
   bar([0,0,-.245],[0,0,-.174],.026,0x282e2a,24)
   bar([0,0,.053],[0,0,.135],.024,0x303936,24)
   for(const z of [-.172,-.164,.041,.134])bar([0,0,z],[0,0,z+.005],.024,0xd3ac68,24)
   bar([0,-.1,.08],[0,0,.08],.018,0x252928)
   cy(0,-.105,.12,.064,.125,0x363e41,32,1,PI/2)
   for(const [z,r,c] of [[.055,.052,0xb98a42],[.05,.043,0x1e292b],[.044,.027,0x515e5c],[.04,.015,0xc8984c]])
     cy(0,-.105,z,r,.007,c,32,1,PI/2)
   for(let j=0;j<12;j++){
     const a=j*PI/6
     cy(.039*cos(a),-.105+.039*sin(a),.045,.004,.006,0xa99d77,8,1,PI/2)
   }
   cy(0,-.105,.15,.069,.056,0x485652,10,1,PI/2)
   flush(base)
   const crank=group(base)
   crank.position.set(-.073,-.1,.09)
   bar([0,0,0],[0,.077,0],.011,0xb7b29c)
   bar([0,.077,0],[-.092,.077,0],.017,0x35312d,18)
   flush(crank)
   const rotor=group(base),spool=group(base)
   rotor.position.set(0,-.105,.157);spool.position.copy(rotor.position)
   for(let j=0;j<12;j++){
     const a=j*PI/12,b=a+PI/12
     bar([.078*cos(a),.078*sin(a),.095*sin(a)],[.078*cos(b),.078*sin(b),.095*sin(b)],.005,0xd3ddd8)
   }
   flush(rotor)
   for(let j=0;j<9;j++)cy(0,0,.03+j*.005,.055,.005,j===8?0xda9533:0x9ca99e,16,1,PI/2)
   bar([0,0,.079],[0,.05,.079],.006,0xe29d3f)
   flush(spool)
   const through=new T.Line(new T.BufferGeometry().setFromPoints(Array.from({length:23},()=>vec())),new T.LineBasicMaterial({color:0xfff6cd}))
   through.frustumCulled=false;base.add(through)
   const parts=[]
   for(let j=0;j<7;j++){
     const pole=group(base)
     bar([0,0,0],[0,0,.32],.017-j*.0016,0x272d2d)
     bar([0,0,.26],[0,0,.278],.021-j*.0015,0xd78d3c)
     cy(0,-.017,.31,.016,.008,0xb5b7a5,7,1,PI/2)
     flush(pole);parts.push(pole)
   }
   return {base,crank,rotor,spool,through,parts,line:strand(17,0xfffcdb,.62)}
 })
 const {root:lure,update:placeLure}=lureModel(gear)
 const nets=group(gear)
 bar([0,.85,-1.7],[0,.03,0],.024,0xb2ac9c)
 for(let j=0;j<16;j++){
   const a=j*PI/8,b=a+PI/8
   const p=[.43*cos(a),0,.51*sin(a)]
   bar(p,[.43*cos(b),0,.51*sin(b)],.016,0x333632)
   bar(p,[0,-.44,0],.006,0x394040)
 }
 flush(nets)
 const rings=Array.from({length:3},()=>{
   const r=new T.Mesh(new T.RingGeometry(.94,1,40),new T.MeshBasicMaterial({color:0xffffff,transparent:true,depthWrite:false,side:T.DoubleSide}))
   r.rotation.x=-PI/2;gear.add(r);return r
 })
 const fishes=[false,true].map(pike=>{
   const f=fishModel(pike);gear.add(f);return f
 })
 const wake=Array.from({length:18},()=>strand(5,0xd1f3eb,.46))
 const reeds=group(gear)
 for(let i=0;i<320;i++){
   const x=(i%2?1:-1)*(5+4*sin(73*i)**2+5*cos(31*i)**2),z=5+23*sin(821*i)**2
   const h=.29+.75*cos(81*i)**2
   for(let j=0;j<3;j++)bar([x,-.08,z],[x+.28*sin(i+j*2),h*(1-j*.16),z+.23*cos(i+j)],.024,j?0x869547:0x677a33,3)
   if(i%6===0)cy(x,h,z,.045,.24,0x765034,5)
 }
 for(const s of [-1,1])for(let i=0;i<4;i++){
   const x=s*(6.4+.68*sin(i*7)),z=4+i*3.1
   bar([x,-.4,z],[x+.65*s,5.6,z],.17,0x514735,8)
   for(let j=0;j<4;j++){
     const tip=x-s*(1.9+.43*cos(j*2.7)),h=2.69+j*.62
     bar([x+.41*s,h+.48,z],[tip,h,z+.39*j],.052,0x625441,5)
     for(let n=0;n<6;n++)blob(tip+s*n*.32,h+.15*sin(n*6+i),z+.53*sin(n*4)+.39*j,.71,.37,.53,n%2?0x50723b:0x335632)
   }
 }
 flush(reeds)
 const target=new T.Mesh(new T.RingGeometry(.87,1,56),new T.MeshBasicMaterial({color:0xffcf56,side:T.DoubleSide,depthWrite:false}))
 target.rotation.x=-PI/2;gear.add(target)
 const knotBall=new T.Mesh(new T.SphereGeometry(.11,12,8),new T.MeshBasicMaterial({color:0xff7946}))
 gear.add(knotBall)
 const guide=new T.Line(new T.BufferGeometry().setFromPoints(Array.from({length:31},()=>vec())),
   new T.LineDashedMaterial({color:0xffcf56,dashSize:.51,gapSize:.32,transparent:true,opacity:.91,depthWrite:false}))
 guide.frustumCulled=false;gear.add(guide)
 function update({m,hero,friends,boat,tow,state,t,camera,waterMat}){
   gear.visible=!!m
   if(!m)return
   const phi=m.water.yaw,dir=forward(phi),side=forward(phi+PI/2),center=vec(state.x,0,state.z)
   const start=center.clone().addScaledVector(dir,m.boat.y).addScaledVector(side,-m.boat.x)
   boat.position.x=start.x;boat.position.z=start.z
   const pt=(d,l,h)=>start.clone().addScaledVector(dir,d).addScaledVector(side,l).addScaledVector(up,h)
   const speed=Math.hypot(m.driveX,m.driveY)
   wake.forEach((draw,i)=>{
     const k=(t*.84+Math.floor(i/2)/9)%1,s=i%2?1:-1
     const behind=(d,w)=>pt(-m.driveY*d+s*w*m.driveX,m.driveX*d+s*w*m.driveY,.042+.016*cos(t*9+i))
     if(speed>.4)draw(behind(k*1.5+.32,.53+k*.52),behind(k*1.5+.42,.55+k*.53),.01)
     else draw(start,start,0)
   })
   boat.rotation.y=phi+(m.fleet?.[m.vessel]?.course??(m.motor?m.course:PI/2))
   tow.position.copy(pt(12,-10,.07*sin(2*t)));tow.rotation.y=phi+(m.motor?m.course:PI/2+.22)
   if(m.fleet){
     const other=m.fleet[1-m.vessel]
     tow.position.copy(pt(other.y-m.boat.y,m.boat.x-other.x,.07*sin(2*t)));tow.rotation.y=phi+other.course
   }
   for(const [i,obj] of [boat,tow].entries())waterMat.uniforms.boats.value[i].set(obj.position.x,obj.position.z,sin(obj.rotation.y),cos(obj.rotation.y))
   reeds.visible=m.site===1
   reeds.position.copy(center);reeds.rotation.y=phi
   if(m.motor)first(m)
   const hooked=['fight','net','landed'].includes(m.phase)
   const flight=m.phase==='flight',charge=m.phase==='charge'
   const snag=m.phase==='tangle'?m.knot:null
   const knot=snag?pt(snag.y,-snag.x,.7+snag.move*.48):null
   knotBall.visible=!!snag
   if(knot)knotBall.position.copy(knot)
   const spot=m.station[0],origin=pt(spot.y,-spot.x,0)
   const yaw=phi-m.aim-(hooked?m.fishSide*.23:snag?snag.move*snag.away*.62:0)
   const dest=origin.clone().addScaledVector(forward(phi-m.bearing-(hooked?m.fishSide*.35:0)),m.dist)
   dest.y=flight?m.air:-m.depth
   const people=[hero,...friends.map(f=>f.m)]
   const ids=[state.player,...friends.map(f=>f.id)]
   const atBow=m.log.bow
   const preview=!m.motor&&(charge||m.phase==='ready')
   guide.visible=target.visible=preview
   const {player,hazard}=m.forecast()
   if(preview){
     target.position.copy(pt(player.ty,-player.tx,.09))
     target.scale.setScalar(.52+.038*player.length)
     target.material.color.set(hazard?0xff6339:0xffd675)
     guide.material.color.copy(target.material.color)
   }
   let pov=false
   if(m.live)people.forEach(p=>p.visible=false)
   for(let i=0;i<6;i++){
     if(!m.station[i]){
       tackle[i].base.visible=false;tackle[i].line(start,start,0);continue
     }
     const {id,seat,x,y,slot=i}=m.station[i],person=people[ids.indexOf(id)],craft=Math.floor(slot/3)===(m.vessel||0)?boat:tow,other=m.lines[i]
     person.visible=true
     const {base,crank,rotor,spool,through,parts,line}=tackle[i],c=m.contestants[id]
     const idle=m.fleet?.[Math.floor(slot/3)]?.motor??m.motor
     base.visible=!idle
     crank.rotation.x=i?t*5:m.crank
     crank.scale.x=!i&&m.firstPerson?-1:1
     crank.position.x=-.073*crank.scale.x
     const bow=seat>2
     const sit=idle||bow||slot===2||slot===4
     const face=i?phi-other.angle:yaw
     const cast=i?(other.casting?(other.age<.85?max(0,1-other.age*4):.73):0):charge?m.power:flight?max(0,1-6*m.timer):0
     person.position.copy(pt(y,-x,craft.position.y+(bow?.22:sit?.08:.2)))
     if(idle){
       const height=person.position.y
       person.position.copy(craft.position).addScaledVector(forward(craft.rotation.y),seat)
       person.position.y=height
     }
     person.rotation.set(0,idle?craft.rotation.y:face,0)
     animateMan(person,t,0,false,sit)
     const {hands,feet,knees,body}=person.userData
     if(bow)for(let k=0;k<2;k++){
       feet[k].rotation.x=-1.52;knees[k].rotation.x=1.38+sin(2*t+k)*.22
     }
     if(idle){line(start,start,0);continue}
     const bend=i?m.station[i].load??min(1,c.pose):m.flex
     const tilt=.18+cast*1.73+bend*.67+(i===0&&m.lift?.45:0)+.028*sin(3*t+i)
     hands[1].rotation.x=-1.22-tilt*.53
     hands[0].rotation.x=-1.18-tilt*.52+.135*sin(crank.rotation.x)
     hands[0].rotation.z=.62;hands[1].rotation.z=-.29
     const elbows=person.userData.elbows
     if(elbows){
       person.userData.spine.rotation.y=-.12+.14*cast
       person.userData.head.rotation.y=.12
       hands[1].rotation.z=-.064;hands[0].rotation.z=.15
       for(let j=0;j<2;j++){
         fingers(person.userData,j,0)
         hands[j].rotation.y=0
         hands[j].rotation.x+=.43
         elbows[j].rotation.set(-.82-.21*cast,j?-.22:.38,j?-.18:.32)
       }
     }
     const hand=elbows?elbows[1].localToWorld(vec(0,-.341,0)):hands[1].localToWorld(vec(0,-.5,.04))
     base.position.copy(hand);base.rotation.set(-tilt,face,0,'YXZ')
     const local=vec(0,0,.15)
     base.scale.z=i?.9:m.rod.length/2.39
     if(!i){
       const eye=person.position.clone().addScaledVector(up,sit?1.18:1.55)
       pov=first(m,camera,eye,yaw,t,tackle[i],cast,bend)
       person.visible=!pov
     }
     rotor.rotation.z=i?t*15:m.rotor
     spool.rotation.z=i?0:m.spool
     spool.position.z=.164+.015*sin(crank.rotation.x)
     const wire=through.geometry.attributes.position
     const peeling=!i&&flight&&m.payout>0
     for(let k=0;k<16;k++){
       const f=k/15,a=peeling?m.out/.054+f*PI*5:rotor.rotation.z
       const radius=(peeling?.054:.078)*(1-f)
       wire.setXYZ(k,radius*cos(a),-.105+.088*f+radius*sin(a),spool.position.z+.061+.235*f)
     }
     parts.forEach((part,j)=>{
       part.position.copy(local)
       part.rotation.x=(bend*.97+(i?0:.016*m.flexSpeed*(j/6)**2))*(j/6)**1.39
       local.y-=sin(part.rotation.x)*.32;local.z+=cos(part.rotation.x)*.32
       wire.setXYZ(j+16,0,local.y-.017,local.z-.01)
     })
     wire.needsUpdate=true
     const tip=base.localToWorld(local)
     const end=i?pt(other.ty,-other.tx,other.air):dest
     if((i?other.length:m.dist)===0)end.copy(tip).add(vec(.08*sin(4*t),-.59,0))
     const joined=snag&&(i===0||snag.index===i)
     line(tip,end,joined?.22:m.dist&&i===0?.025+.012*m.dist+m.belly*.52:0,joined?knot:null,i?0:m.wind*m.belly*.24+(m.flow||0)*min(1,m.dist/12))
     if(!i&&preview){
       const pos=guide.geometry.attributes.position
       for(let j=0;j<pos.count;j++){
         const k=j/(pos.count-1)
         const u=tip.clone().lerp(target.position,k)
         u.y+=player.length*m.arc.height*k*(1-k)
         pos.setXYZ(j,u.x,u.y,u.z)
       }
       pos.needsUpdate=true
       guide.computeLineDistances()
     }
   }
   lure.visible=!m.motor&&!hooked&&(flight||m.dist===0)
   if(lure.visible)placeLure(m,dest,7*t,true)
   const fwd=forward(phi-m.bearing-(m.rim||0)*.35)
   nets.visible=m.phase==='net';nets.position.copy(origin).addScaledVector(fwd,2.32);nets.position.y=.068;nets.rotation.y=phi-m.bearing-(m.rim||0)*.35
   fishes.forEach((fish,i)=>{
     fish.visible=hooked&&Number(m.hooked.name==='Щука')===i&&(m.jump>0||m.dist<8)
     if(!fish.visible)return
     fish.position.copy(dest);fish.position.y=.055+.085*sin(10*t)+m.jump*.82
     fish.rotation.set(.16*cos(8*t),yaw+PI/2+.24*sin(t*14),m.jump*1.08+.22*cos(t*12),'YXZ')
     animateFish(fish,t*21,1.38,.26+m.jump*.63)
     fish.scale.setScalar(1.33*fishLength(m.hooked))
   })
   rings.forEach((ring,i)=>{
     const k=(t*1.13+i/3)%1
     ring.visible=(m.phase==='retrieve'&&m.timer<1.6)||hooked||m.phase==='bite'
     ring.position.copy(dest);ring.position.y=.028;ring.scale.setScalar(.16+k*.93)
     ring.material.opacity=(1-k)*.64
   })
   const portrait=camera.aspect<.94
   if(pov)return
   if(m.motor){
     camera.position.copy(pt(-8,0,10));camera.lookAt(pt(1.6,0,0));return
   }
   if(m.jump>0){
     camera.position.copy(dest).addScaledVector(side,portrait?3.8:2.9).addScaledVector(dir,-1.7)
     camera.position.y=.85;camera.lookAt(dest.x,.46,dest.z);return
   }
   const near=m.phase==='net'
   if(m.live){
     camera.position.copy(pt(spot.y-(portrait?7.2:5.6),-spot.x+.34,portrait?4.6:3.3))
     camera.lookAt(pt(spot.y+3,-spot.x-2*sin(m.aim),.58));return
   }
   const pan=preview||flight?sin(m.aim):0
   camera.position.copy(near?pt(.02,2.6-spot.x,3.54):pt(portrait?-6.1:-4.85,(portrait?.7:1.55)+pan*3,portrait?4.1:3.37))
   camera.lookAt(near?nets.position:pt(3.4,(atBow?1.45:portrait?.5:.15)-pan*3.1,portrait?.64:1.04))
   if(m.live&&!near){camera.position.addScaledVector(dir,spot.y).addScaledVector(side,-spot.x)}
 }
 return update
}
