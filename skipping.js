import * as T from 'three'
import {swimmer} from './actors.js'
const {sin,cos,PI,max,min}=Math
const clip=(x,l,h)=>max(l,min(h,x))
const stones=[['Гладкий',7.9,.87],['Плоский',6.3,.89],['Тяжёлый',9.7,.85]]
export class Skipping {
 constructor(easy){
   this.easy=easy;this.angle=4;this.throws=[];this.points=0
   this.clock=0;this.ripples=[];this.phase='ready';this.charge=0
 }
 get stone(){return stones[min(this.throws.length,2)]}
 get force(){return 1-Math.abs(1-this.charge%2)}
 get radius(){return this.easy?1.45:.86}
 press(){if(this.phase==='ready'){this.phase='draw';this.charge=0}}
 release(){
   if(this.phase!=='draw')return
   const speed=7+this.force*14,a=this.angle*PI/180
   this.v=speed*cos(a);this.vy=speed*sin(a)
   this.spin=.74+this.force*.26;this.hops=0;this.x=0;this.y=.76;this.ring=false
   this.phase='fly';this.flight=0;this.ripples=[]
 }
 tick(dt,dir){
   this.clock+=dt
   if(this.phase==='ready'||this.phase==='draw'){
     this.angle=clip(this.angle+dir*dt*14,-12,16)
     if(this.phase==='draw')this.charge+=dt*(this.easy?.79:1.04)
     return
   }
   if(this.phase==='rest'){
     this.wait-=dt
     if(this.wait<=0){
       this.throws.push({hops:this.hops,x:this.x,ring:this.ring})
       this.phase=this.throws.length===3?'done':'ready';this.charge=0
       return this.phase
     }
     return
   }
   // Solve the time of each surface contact inside the frame. The stone
   // loses forward speed and spin on each bounce.
   let left=dt*.66,event
   while(left>.000001){
     const impact=(this.vy+Math.sqrt(this.vy**2+19.62*this.y))/9.81
     const step=min(left,impact)
     this.flight+=step;this.x+=this.v*step;this.y=max(0,this.y+this.vy*step-4.905*step*step)
     this.vy-=9.81*step;left-=step
     if(impact>step)break
     this.y=0
     const slope=sin(this.x*1.52+this.throws.length*1.35)*.027
     const angle=-this.vy/this.v+slope
     const sinks=this.v<5.4||this.spin<.42||angle>(this.easy?.46:.34)
     this.ripples.push({x:this.x,born:this.clock})
     if(sinks){
       this.phase='rest';this.wait=1.6
       this.gain= Math.round(19*this.hops+this.x*1.25+(this.ring?94:0))
       this.points+=this.gain
       return 'sink'
     }
     if(!this.hops)this.ring=Math.abs(this.x-this.stone[1])<=this.radius
     this.hops++
     this.v*=this.stone[2]-max(0,angle-.18)*.4
     this.vy=min(this.v*.177,2.1)*this.spin
     this.spin*=.932
     event='hop'
   }
   return event
 }
}

export function skippingScene(scene){
 const group=new T.Group(),throwers=[];scene.add(group)
 const disk=new T.Mesh(new T.DodecahedronGeometry(.14,1),new T.MeshStandardMaterial({color:0x594a35,flatShading:true}))
 disk.scale.set(1,.34,.82);group.add(disk)
 function ring(color){
   const o=new T.Mesh(new T.RingGeometry(.9,1,56),new T.MeshBasicMaterial({color,transparent:true,side:T.DoubleSide,depthWrite:false}))
   group.add(o);o.rotation.x=-PI/2;return o
 }
 const target=ring(0xffc14b),ripples=Array.from({length:14},()=>ring(0xedffff))
 const dots=new T.InstancedMesh(new T.SphereGeometry(.041,6,5),new T.MeshBasicMaterial({color:0xfff3c7}),32)
 dots.frustumCulled=false;group.add(dots)
 const matrix=new T.Matrix4()
 return (g,camera,hero,x,z)=>{
   group.visible=!!g
   if(!g)return
   group.position.set(x,0,z)
   const flying=['fly','rest'].includes(g.phase)
   const d=flying?g.x:0,h=flying?g.y:.76
   hero.visible=false
   const id=hero.userData.id
   const {root,head,arms}=throwers[id]??=swimmer(group,id)
   for(const actor of throwers)if(actor)actor.root.visible=actor.id===id
   const swing=flying?max(0,1-g.flight*9)*g.force:g.force
   root.position.set(-.56,.64,-.39);root.rotation.set(.053,1.45-swing*.83,.09,'YXZ')
   head.rotation.set(.23,.55*swing,0)
   arms[1].arm.rotation.set(-.44,0,.33)
   arms[0].arm.rotation.set(-1.3+swing*1.54,0,-.8)
   arms[0].elbow.rotation.x=-.24-.7*swing
   const grip=new T.Vector3(0,-.318,0)
   group.worldToLocal(arms[0].elbow.localToWorld(grip))
   const follow=max(0,d-3)
   disk.visible=g.phase!=='rest'
   disk.position.set(d,h,0)
   if(!flying)disk.position.copy(grip)
   else if(g.flight<.11)disk.position.lerp(grip,1-g.flight/.11)
   disk.rotation.set(.1,flying?g.clock*24:0,.08)
   target.position.set(g.stone[1],.062,0);target.scale.setScalar(g.radius)
   target.material.color.set(g.ring&&flying?0x8bff9a:0xffc14b)
   ripples.forEach((r,i)=>{
     const p=g.ripples[i]
     r.visible=!!p&&g.clock-p.born<1.6
     if(!r.visible)return
     const k=(g.clock-p.born)/1.6
     r.scale.setScalar(.15+k*1.34);r.material.opacity=1-k
     r.position.set(p.x,.056+i*.001,0)
   })
   const dir=g.angle*PI/180
   dots.count=0
   if(!flying){
     for(let i=0;i<15;i++){
       const u=i*.18
       matrix.makeTranslation(grip.x+u,grip.y+u*Math.tan(dir),grip.z)
       dots.setMatrixAt(dots.count++,matrix)
     }
   }else{
     const p=g.ripples.at(-1),k=p?(g.clock-p.born)/.47:1
     if(k<1)for(let i=0;i<26;i++){
       matrix.makeTranslation(p.x+k*(.8+.65*cos(i*9)),.08+k*(1-k)*(1.2+1.6*cos(i)**2),k*sin(7*i)*.56)
       dots.setMatrixAt(dots.count++,matrix)
     }
   }
   dots.instanceMatrix.needsUpdate=true
   const narrow=camera.aspect<.9
   camera.position.set(x+follow-2.85,2.18,z+(narrow?1.36:3.58))
   camera.lookAt(x+follow+(narrow?2.45:3.13),.04,z)
 }
}
