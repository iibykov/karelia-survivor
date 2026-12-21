import * as T from 'three'
import {hand} from './hands.js'
const V=T.Vector3,down=new V(0,-1,0),{sin,cos,min}=Math
export function rodView(gear){
 const rig=new T.Group()
 gear.add(rig)
 const skin=new T.MeshStandardMaterial({roughness:.72,color:0xd49771})
 const fabric=new T.MeshStandardMaterial({roughness:.95,color:0x28413b})
 const palms=[0,1].map(i=>{
   const wrist=new T.Bone()
   // Isolate the first-person grip from skin matrices of third-person actors.
   const palm=new T.Mesh(hand(10,i,wrist,{bones:[wrist]}),skin)
   const arm=new T.Mesh(new T.CylinderGeometry(.048,.031,1,24),skin)
   const cuff=new T.Mesh(new T.CylinderGeometry(.058,.079,1,24),fabric)
   rig.add(palm,arm,cuff)
   return {palm,arm,cuff}
 })
 function segment(mesh,a,b){
   mesh.position.copy(a).lerp(b,.5)
   mesh.quaternion.setFromUnitVectors(down,b.clone().sub(a).normalize())
   mesh.scale.y=a.distanceTo(b)
 }
 return function update(m,camera,point,yaw,t,tackle,cast,bend){
   rig.visible=!!(m.firstPerson&&!m.motor&&!m.jump&&m.phase!=='net')
   if(!rig.visible)return false
   const {base,crank}=tackle
   const f=new V(sin(yaw),0,cos(yaw)),s=new V(f.z,0,-f.x)
   const here=(x,y,z)=>point.clone().addScaledVector(f,z).addScaledVector(s,x).add(new V(0,y,0))
   camera.position.copy(point)
   camera.lookAt(here(0,-.27+.105*cast-.095*bend,1))
   const narrow=min(1,camera.aspect/.87)
   base.position.copy(here(-.173*narrow,-.162+.132*cast+.016*sin(t*2.7),.687-.106*cast+.19*(1-narrow)))
   base.rotation.set(-.064-.94*cast-.45*bend-(m.lift?.24:0),yaw+.073,.014*cos(t*2.11),'YXZ')
   for(const [i,{palm,arm,cuff}] of palms.entries()){
     const sign=i?1:-1
     const grip=i?crank.localToWorld(new V(-.052,.077,0)):base.localToWorld(new V(0,0,.005))
     palm.quaternion.copy(base.quaternion)
     palm.rotateZ(-sign*1.98)
     palm.rotateX(-.6)
     if(i)palm.rotateY(1.48)
     palm.scale.setScalar(1.17)
     palm.position.copy(grip).sub(new V(-sign*.027,-.091,.004).applyQuaternion(palm.quaternion))
     const start=here(sign*.53,-.51,.068),mid=start.clone().lerp(palm.position,.56)
     segment(arm,mid,palm.position)
     segment(cuff,start,mid.clone().lerp(palm.position,.045))
   }
   return true
 }
}
