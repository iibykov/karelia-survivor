import {expression} from './likeness.js'
import * as T from 'three'
import {swimmer} from './actors.js'
const {abs,min,max,sin,cos,PI}=Math
const clip=x=>max(0,min(1,x))
const smooth=x=>clip(x)**2*(3-2*clip(x))
// Positions along the board from centre to tips. A rider swims in from
// the opposite side to their head, transfers weight and then hangs on.
const stations=[-.34,.34,1.03,-1.03,-1.69,1.69]
const sides=[1,-1,1,-1,1,-1]
const weights=[1.29,1.05,.91,.94,1,.98]
export function paddleGame(player,cup=false){
 const ids=[player,...[0,1,2,3,4,5].filter(id=>id!==player)]
 return {balance:true,sup:true,cup,ids,lean:0,vel:0,held:0,side:0,stay:0,age:0,clock:0,
   falls:0,splash:0,grip:1,bracing:false,arrivals:0,ride:Array(6).fill(0),stress:0,
   best:0,steady:0,balanced:0,wave:0,warning:0,shift:0,roll:0}
}
export function paddleTick(m,dt,force,brace,easy){
 m.clock+=dt
 if(m.splash>0){
   m.splash=max(0,m.splash-dt)
   if(!m.splash){
     m.age=m.vel=m.lean=m.balanced=m.roll=m.shift=m.arrivals=m.stay=m.stress=0
     m.ride.fill(0);m.grip=1;m.exhausted=false
   }
   return
 }
 m.age+=dt
 const previous=m.arrivals
 m.arrivals=0
 let load=0,moment=0,roll=0
 for(let i=0;i<6;i++){
   const k=m.ids[i],mass=weights[k]
   const u=m.ride[i]=smooth((m.age-i*.93-.32)/1.07)
   const reach=4*u*(1-u),move=.045*sin(m.clock*2.7+k*1.7)
   load+=mass*u
   moment-=mass*(u*(stations[i]+move)+reach*.48*stations[i])
   roll+=sides[i]*mass*(.6*reach+.12*u)
   if(u===1)m.arrivals++
 }
 m.roll=roll*.24
 if(m.arrivals===6)m.stay+=dt
 const t=m.stay
 if(m.arrivals===6&&abs(m.lean)<.31)m.balanced+=dt
 if(t>=m.best){m.best=t;m.steady=m.balanced}
 // Short sharp wakes alternate with calmer stretches. Letting go restores grip.
 const gap=m.cup?3.15:4.15,n=Math.floor(t/gap),until=gap*n+2.35-t
 const sign=[1,-1,-1,1,-1,1,1][n%7]
 m.warning=until>0&&until<1.17?sign:0
 m.wave=sign*max(0,1-abs(until)/.68)*(m.cup?3.9+.105*t:2.9)
 if(!brace&&m.grip>.29)m.exhausted=false
 m.bracing=!!brace&&!m.exhausted
 m.grip=clip(m.grip+dt*(m.bracing?-.56:.29))
 if(!m.grip)m.exhausted=true
 m.shift+=(force-m.shift)*min(1,dt*6.4)
 const chop=sin(m.age*2.58)*.63+sin(m.age*1.73+.31)*.67+.18
 const torque=(moment/max(3.1,load)*5.1+chop+m.wave)*(easy?.63:1)*(.35+.65*smooth(m.age/6))
 m.vel+=dt*(torque*(m.bracing?.43:1)+m.shift*(m.bracing?2.45:4.3)+m.lean*(m.arrivals===6?.78:-1.85)-m.vel*(m.bracing?3.9:2.25))
 m.lean=max(-1,min(1,m.lean+dt*m.vel))
 m.stress=max(0,m.stress+dt*(abs(m.lean)>.87?1:-2))
 if(m.stress>.21){
   m.falls++;m.splash=1.65;m.bracing=false;m.warning=0
   return 'fall'
 }
 if(t>=(m.cup?18:9))return 'done'
 if(m.arrivals>previous)return 'aboard'
}

export function paddleScene(scene,board){
 const rig=new T.Group();scene.add(rig)
 let people
 const rings=[],drops=[]
 const ring=new T.RingGeometry(.95,1,42)
 const water=new T.MeshBasicMaterial({color:0xe1ffff,transparent:true,opacity:.65,depthWrite:false,side:T.DoubleSide})
 for(let i=0;i<12;i++){
   const r=new T.Mesh(ring,water.clone())
   r.rotation.x=-PI/2;rig.add(r);rings.push(r)
 }
 const wake=new T.Group();rig.add(wake)
 for(let row=0;row<3;row++){
   const line=new T.Mesh(new T.PlaneGeometry(4,.035+row*.022,28,1),water.clone())
   const vertices=line.geometry.attributes.position
   for(let j=0;j<vertices.count;j++)vertices.setY(j,vertices.getY(j)+.069*sin((j%29)*.7+row))
   line.rotation.x=-PI/2;line.position.z=.19*row;wake.add(line)
 }
 const spray=new T.InstancedMesh(new T.SphereGeometry(1,6,4),water,144)
 spray.frustumCulled=false;rig.add(spray)
 const temp=new T.Object3D()
 for(let i=0;i<144;i++)drops.push([sin(154*i),cos(89*i),.45+.53*sin(3.3*i)**2])
 function update(active,m,id,t){
   rig.visible=active
   if(!active)return
   people??=Array.from({length:6},(_,i)=>swimmer(rig,i))
   const idle=!m?.sup
   if(idle)m=paddleGame(id)
   const tumble=m.splash?1-m.splash/1.65:0
   const spill=smooth(tumble*2.6),reset=smooth((tumble-.5)*2)
   const level=m.arrivals/6*(1-spill)
   board.position.y=.045*sin(3*t)-level*.19
   board.rotation.x=.033*sin(2*t)-m.lean*.215*(1-spill)
   board.rotation.z=m.roll+.043*cos(2*t)+sin(PI*tumble)*1.25*Math.sign(m.lean)
   rig.position.copy(board.position)
   wake.visible=!!(m.warning||m.wave)&&!m.splash
   if(wake.visible){
     const dir=m.warning||Math.sign(m.wave),phase=m.stay%(m.cup?3.15:4.15)
     wake.position.set(0,.068-board.position.y,(2.35-phase)*3.1*dir)
     wake.children.forEach((v,i)=>v.material.opacity=(.54-.1*i)*clip((3.03-phase)*1.8))
   }
   for(let i=0;i<6;i++){
     const {root,head,eyes,arms,legs}=people[m.ids[i]]
     const side=sides[i],s=stations[i],u=m.ride[i]*(1-spill)
     const swim=t*4.8+i*2.45
     const z=s-m.shift*.145*u+.03*sin(swim*.6)
     const reach=sin(u*PI)
     const y=.533-.032*abs(z)+.032*sin(swim*.6)-.034*Number(m.bracing)
     const x=side*(-1.74+1.66*u-.14*cos(swim)*(1-u)-.52*spill*(1-reset))
     const dry=y-z*sin(board.rotation.x)+x*sin(board.rotation.z)
     const wet=-.368-board.position.y+.064*sin(swim)-.35*sin(PI*tumble)
     root.position.set(x,wet+(dry-wet)*smooth(u*1.65)+.097*reach,z)
     root.rotation.set(.74+u*.80+.038*sin(swim)+.42*spill*(1-reset),side*PI/2+.11*cos(swim*.4),side*board.rotation.x*u,'YXZ')
     // Distribute the look up from the board across the back and neck.
     const spine=root.userData.spine
     const arch=spine?.105+.24*u:0
     if(spine)spine.rotation.x=-arch
     head.rotation.set(-.77-.73*u+arch+.11*cos(swim),.21*sin(t*1.55+i),.075*sin(swim))
     eyes.scale.y=m.splash||((t+i*.69)%3.1)<.12?.15:1
     expression(head,1-eyes.scale.y)
     for(let j=0;j<2;j++){
       const dir=j?1:-1,{arm,elbow}=arms[j],{hip,knee}=legs[j]
       arm.rotation.set(-2.27-.54*u-.25*reach+arch+dir*.42*sin(swim)*(1-u),0,dir*(.18-.46*u))
       elbow.rotation.x=-.48+.92*u+.35*reach
       hip.rotation.set(-.26-.26*reach+dir*.17*cos(swim),0,dir*.086)
       knee.rotation.x=.57+dir*.39*sin(swim*1.37)+.33*reach
       const r=rings[i*2+j],k=(t*1.4+i*.24+j*.5)%1
       r.position.set(x-side*.8*u,.059-board.position.y,z+.13*dir)
       r.scale.set(.19+.45*k,.125+.3*k,1);r.material.opacity=(1-k)*.54
     }
     for(let j=0;j<24;j++){
       const h=i*24+j,[dx,dz,b]=drops[h]
       const k=(t*2.3+b+j*.13)%1
       const impact=Math.max(reach,tumble?sin(tumble*PI):0)
       const height=(.06+impact*.92)*b*4*k*(1-k)
       temp.position.set(x-side*.83*u+dx*k*.53,height+.053-board.position.y,z+dz*k*.41)
       temp.scale.setScalar((.01+.034*impact)*(1-k*.63));temp.scale.y*=1.6
       temp.updateMatrix();spray.setMatrixAt(h,temp.matrix)
     }
   }
   spray.instanceMatrix.needsUpdate=true
 }
 return update
}
