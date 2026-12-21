import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'

// This file also runs under file://. GLB contains the texture and skin.
const encoded=typeof __TRAIL_GLB__==='undefined'?null:__TRAIL_GLB__
export const hasTrail=!!encoded
let source
async function loadTrail(){
 const binary=atob(encoded),bytes=new Uint8Array(binary.length)
 for(let i=0;i<bytes.length;i++)bytes[i]=binary.charCodeAt(i)
 const {scene}=await new GLTFLoader().parseAsync(bytes.buffer,'')
 const parts=[]
 scene.traverse(m=>{
   if(!m.isSkinnedMesh)return
   if(m.material.map)m.material.map.anisotropy=4
   parts.push(m)
 })
 if(!parts.length)throw Error('Trail GLB is missing skinning')
 source=parts
}
export const trailReady=hasTrail?loadTrail():Promise.resolve()

// Share buffers between the world, conversations and catch photographs.
// Bind before the first pose. The runtime rig uses vertical rest axes,
// independent of the orientation of a bone in the Blender armature.
export function dress(root,after){
 const {body,head,hands,elbows,feet,knees,ankles}=root.userData
 const joints={pelvis:body,chest:head.parent,neck:head}
 for(let i=0;i<2;i++){
   const wrist=new T.Bone()
   elbows[i].add(wrist)
   wrist.position.y=-.264
   wrist.name='wrist'
   for(const [name,node] of Object.entries({upper:hands[i],fore:elbows[i],palm:wrist,
       thigh:feet[i],calf:knees[i],boot:ankles[i]}))joints[name+i]=node
 }
 root.updateWorldMatrix(true,true)
 const inverse=new Map(Object.values(joints).map(b=>[b,b.matrixWorld.clone().invert().multiply(root.matrixWorld)]))
 function install(){
   const bones=source[0].skeleton.bones.map(b=>joints[b.name])
   const skeleton=new T.Skeleton(bones,bones.map(b=>inverse.get(b)))
   for(const original of source){
     const m=new T.SkinnedMesh(original.geometry,original.material)
     m.bind(skeleton,new T.Matrix4())
     m.frustumCulled=false
     m.castShadow=m.receiveShadow=true
     m.name=original.name
     if(/^Rib/.test(m.name))m.name="collar"
     if(original.morphTargetDictionary)m.morphTargetDictionary={...original.morphTargetDictionary}
     if(m.morphTargetDictionary?.Swing!==undefined)m.name=original.name==='Cuffs'?'cuffs':'sweater'
     if(m.morphTargetDictionary?.Gather!==undefined)m.name='jersey'
     if(m.morphTargetDictionary?.Bunch!==undefined)m.name='sleeve'+original.name.at(-1)
     if(/^Hands[01]$/.test(m.name)){
       elbows[+m.name.at(-1)].add(m)
       m.name='grip'
     }else body.add(m)
   }
   after()
 }
 if(source)install()
 else trailReady.then(install)
}
