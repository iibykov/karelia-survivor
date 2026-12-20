import * as T from 'three'
const {sin,cos,PI,max,min,abs}=Math
const vec=(...a)=>new T.Vector3(...a)
const forward=a=>vec(sin(a),0,cos(a))
const up=vec(0,1,0)

export function fishingScene({scene,bar,blob,box,cy,flush,group,animateMan}){
 const gear=group()
 function strand(n,color,opacity=1){
   const buffer=new T.BufferGeometry()
   const p=new T.BufferAttribute(new Float32Array(3*n),3)
   buffer.setAttribute('position',p)
   const line=new T.Line(buffer,new T.LineBasicMaterial({color,transparent:true,opacity}))
   line.frustumCulled=false;gear.add(line)
   return (a,b,drop,knot=null)=>{
     line.material.color.set(knot?0xff653e:color)
     line.material.opacity=knot?1:opacity
     for(let j=0;j<n;j++){
       const u=j/(n-1),f=knot?(u<.5?u*2:u*2-1):u
       const from=knot&&u>=.5?knot:a,to=knot&&u<.5?knot:b
       p.setXYZ(j,from.x+(to.x-from.x)*f,from.y+(to.y-from.y)*f-drop*4*f*(1-f),from.z+(to.z-from.z)*f)
     }
     p.needsUpdate=true
   }
 }
 const tackle=Array.from({length:6},()=>{
   const base=group(gear)
   bar([0,0,-.33],[0,0,.24],.032,0x936633,10)
   bar([0,-.1,.08],[0,0,.08],.018,0x252928)
   cy(0,-.105,.12,.064,.125,0xc0ad75,10,1,PI/2)
   cy(0,-.105,.15,.069,.056,0x485652,10,1,PI/2)
   flush(base)
   const parts=[]
   for(let j=0;j<7;j++){
     const pole=group(base)
     bar([0,0,0],[0,0,.32],.017-j*.0016,0x272d2d)
     bar([0,0,.26],[0,0,.278],.021-j*.0015,0xd78d3c)
     cy(0,-.017,.31,.016,.008,0xb5b7a5,7,1,PI/2)
     flush(pole);parts.push(pole)
   }
   return {base,parts,line:strand(17,0xfffcdb,.62)}
 })
 const lure=group(gear)
 blob(0,0,0,.045,.086,.02,0xffc448);blob(0,-.09,0,.035,.038,.03,0xe54412)
 flush(lure)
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
   const f=group(gear),olive=pike?0x687648:0x849557
   blob(0,0,0,.073,pike?.079:.112,.26,olive)
   blob(0,-.029,.015,.07,.058,.235,0xd4cca2)
   blob(0,0,.223,.068,.064,pike?.149:.08,olive)
   for(let k of [-1,1]){
     blob(k*.051,.023,.24,.014,.014,.017,0x13181c)
     blob(0,k*.041,-.281,.02,.055,.092,pike?olive:0xc95128,k*.51)
     for(let j=0;j<5;j++)blob(k*.066,.017,.127-.061*j,.009,pike?.012:.058,.015,pike?0xc1bd76:0x3e4b34)
   }
   flush(f);return f
 })
 const reeds=group(gear)
 for(let i=0;i<320;i++){
   const x=(i%2?1:-1)*(5+4*sin(73*i)**2+5*cos(31*i)**2),z=5+23*sin(821*i)**2
   const h=.29+.75*cos(81*i)**2
   for(let j=0;j<3;j++)bar([x,-.08,z],[x+.28*sin(i+j*2),h*(1-j*.16),z+.23*cos(i+j)],.024,j?0x869547:0x677a33,3)
   if(i%6===0)cy(x,h,z,.045,.24,0x765034,5)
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
   const phi=m.water.yaw,dir=forward(phi),side=forward(phi+PI/2),start=vec(state.x,0,state.z)
   const pt=(d,l,h)=>start.clone().addScaledVector(dir,d).addScaledVector(side,l).addScaledVector(up,h)
   boat.rotation.y=phi+PI/2
   tow.position.copy(pt(12,-10,.07*sin(2*t)));tow.rotation.y=phi+PI/2+.22
   for(const [i,obj] of [boat,tow].entries())waterMat.uniforms.boats.value[i].set(obj.position.x,obj.position.z,sin(obj.rotation.y),cos(obj.rotation.y))
   reeds.visible=m.site===1
   reeds.position.copy(start);reeds.rotation.y=phi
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
   const preview=charge||m.phase==='ready'
   guide.visible=target.visible=preview
   const {player,hazard}=m.forecast()
   if(preview){
     target.position.copy(pt(player.ty,-player.tx,.09))
     target.scale.setScalar(.52+.038*player.length)
     target.material.color.set(hazard?0xff6339:0xffd675)
     guide.material.color.copy(target.material.color)
   }
   for(let i=0;i<6;i++){
     const {id,seat,x,y}=m.station[i],person=people[ids.indexOf(id)],craft=i<3?boat:tow,other=m.lines[i]
     const {base,parts,line}=tackle[i],c=m.contestants[id]
     const bow=seat>2
     const sit=bow||i===2||i===4
     const face=i?phi-other.angle:yaw
     const cast=i?(other.casting?(other.age<.85?max(0,1-other.age*4):.73):0):charge?m.power:flight?max(0,1-6*m.timer):0
     person.position.copy(pt(y,-x,craft.position.y+(bow?.22:sit?.08:.2)))
     person.rotation.set(0,face,0)
     animateMan(person,t,0,false,sit)
     const {hands,feet,knees,body}=person.userData
     if(bow)for(let k=0;k<2;k++){
       feet[k].rotation.x=-1.52;knees[k].rotation.x=1.38+sin(2*t+k)*.22
     }
     const bend=i?min(1,c.pose):hooked?m.tension:m.phase==='bite'?.54+.32*sin(29*t):.07
     const tilt=.18+cast*1.73+bend*.67+(i===0&&m.lift?.45:0)+.028*sin(3*t+i)
     hands[1].rotation.x=-1.22-tilt*.53
     hands[0].rotation.x=-1.18-tilt*.52+.076*sin(t*11)
     hands[0].rotation.z=.62;hands[1].rotation.z=-.29
     const hand=hands[1].localToWorld(vec(0,-.5,.04))
     base.position.copy(hand);base.rotation.set(-tilt,face,0,'YXZ')
     const local=vec(0,0,.15)
     base.scale.z=i?.9:m.rod.length/2.39
     parts.forEach((part,j)=>{
       part.position.copy(local)
       part.rotation.x=bend*.97*(j/6)**1.39
       local.y-=sin(part.rotation.x)*.32;local.z+=cos(part.rotation.x)*.32
     })
     const tip=base.localToWorld(local)
     const end=i?pt(other.ty,-other.tx,other.air):dest
     if((i?other.length:m.dist)===0)end.copy(tip).add(vec(.08*sin(4*t),-.59,0))
     const joined=snag&&(i===0||snag.index===i)
     line(tip,end,joined?.22:m.dist&&i===0?.025+.012*m.dist:0,joined?knot:null)
     if(!i&&preview){
       const pos=guide.geometry.attributes.position
       for(let j=0;j<pos.count;j++){
         const k=j/(pos.count-1)
         const u=tip.clone().lerp(target.position,k)
         u.y+=player.length*.52*k*(1-k)
         pos.setXYZ(j,u.x,u.y,u.z)
       }
       pos.needsUpdate=true
       guide.computeLineDistances()
     }
   }
   lure.visible=!hooked&&(flight||m.dist===0)
   lure.position.copy(dest);lure.rotation.y=7*t
   const fwd=forward(phi-m.aim)
   nets.visible=m.phase==='net';nets.position.copy(origin).addScaledVector(fwd,2.32);nets.position.y=.068;nets.rotation.y=phi-m.aim
   fishes.forEach((fish,i)=>{
     fish.visible=hooked&&Number(m.hooked.name==='Щука')===i&&m.dist<8
     if(!fish.visible)return
     fish.position.copy(dest);fish.position.y=.08+.115*sin(10*t)
     fish.rotation.set(.21*cos(8*t),yaw+PI+.34*sin(t*14),.29*cos(12*t))
     fish.scale.setScalar(.52+.3*Math.sqrt(m.hooked.grams/300))
   })
   rings.forEach((ring,i)=>{
     const k=(t*1.13+i/3)%1
     ring.visible=(m.phase==='retrieve'&&m.timer<1.6)||hooked||m.phase==='bite'
     ring.position.copy(dest);ring.position.y=.028;ring.scale.setScalar(.16+k*.93)
     ring.material.opacity=(1-k)*.64
   })
   const near=m.phase==='net',portrait=camera.aspect<.94
   const pan=preview||flight?sin(m.aim):0
   camera.position.copy(near?pt(.02,2.6-spot.x,3.54):pt(portrait?-6.1:-4.85,(portrait?.7:1.55)+pan*3,portrait?4.1:3.37))
   camera.lookAt(near?nets.position:pt(3.4,(atBow?1.45:portrait?.5:.15)-pan*3.1,portrait?.64:1.04))
 }
 return update
}
