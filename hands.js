// Adapted from the CC0 MakeHuman base. Positions in 10 micrometre units.
import * as T from 'three'
import data from './art/hand.json'
const cache=new Map()
export function hand(id,i,wrist,skeleton){
 const key=id*2+i
 const g=cache.get(key)??new T.BufferGeometry()
 const s=i?1:-1
 if(!cache.has(key)){
   const xyz=[],delta=[],uv=[],weights=[],indices=[]
   const index=skeleton.bones.indexOf(wrist)
   for(const [j,p] of data.grip.entries()){
     const [x,y,z]=p.map(v=>v/1e5)
     const [a,b,c]=data.open[j].map(v=>v/1e5)
     xyz.push(s*x,y,z);delta.push(s*(a-x),b-y,c-z)
     uv.push((id%3*512+251+z*710)/1536,1-(Math.floor(id/3)*512+430-y*210)/1024)
     indices.push(index,0,0,0);weights.push(1,0,0,0)
   }
   for(const [name,v,n] of [['position',xyz,3],['uv',uv,2],['skinWeight',weights,4]])g.setAttribute(name,new T.Float32BufferAttribute(v,n))
   g.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4))
   g.setIndex(data.tri.flatMap(([a,b,c])=>i?[a,b,c]:[a,c,b]))
   g.morphTargetsRelative=true
   g.morphAttributes.position=[new T.Float32BufferAttribute(delta,3)]
   g.computeVertexNormals()
   cache.set(key,g)
 }
 return g
}
export function attachHands(root,map){
 const {id,elbows}=root.userData
 elbows.forEach((elbow,i)=>{
   let wrist=elbow.getObjectByName('wrist')
   if(!wrist){
     wrist=new T.Bone();wrist.name='wrist';elbow.add(wrist);wrist.position.y=-.264
   }
   const old=elbow.getObjectByName('grip')
   const skeleton=old?.skeleton??new T.Skeleton([wrist],[new T.Matrix4()])
   if(old)old.removeFromParent()
   const g=hand(id,i,wrist,skeleton)
   const m=new T.SkinnedMesh(g,new T.MeshStandardMaterial({map,roughness:.71,color:0xf5edeb}))
   // Local positions are already relative to the wrist. The original bind
   // inverse is cancelled by the forward rest transform.
   m.bind(skeleton,skeleton.boneInverses[skeleton.bones.indexOf(wrist)].clone().invert())
   m.frustumCulled=false;m.name='grip';m.castShadow=m.receiveShadow=true
   m.morphTargetInfluences[0]=.62
   wrist.add(m)
 })
}
