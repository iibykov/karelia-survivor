import * as T from 'three'
import {rear,weave} from './likeness.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'

// This file also runs under file://. GLB contains the texture and skin.
const encoded=typeof __TRAIL_GLB__==='undefined'?null:__TRAIL_GLB__
export const hasTrail=!!encoded
const company=typeof __COMPANY_GLB__==='undefined'?null:__COMPANY_GLB__
const source=[]
const swatches=[null,[46,299,24,150],[212,354,160,119],[252,413,165,73],[71,299,53,128],[244,442,175,46]]
function adapt(m){
 const id=+m.name[1]
 const name=m.name.slice(3)
 m.name=name
 const {position:p,uv}=m.geometry.attributes
 const skin=/^(skin|neck)/.test(name)
 const cloth=/^(jersey|sleeve)/.test(name)
 if(!skin&&!cloth)return
 m.material=m.material.clone()
 m.material.map=skin?rear:weave
 m.material.roughness=skin?.73:.94
 const [x,y,w,h]=swatches[id]
 for(let j=0;j<p.count;j++){
   const u=(uv.getX(j)*1536-10)/492,v=(uv.getY(j)*1024-10)/492
   const face=name==='jersey'&&p.getZ(j)>.042
   const a=skin?255+Math.sin(j*.13)*13:face?255+(u-.5)*493*(1-.37*Math.max(0,1-v*6)):x+w*(2*u-1)
   const b=skin?450+Math.sin(p.getY(j)*28)*17:face?(id===3?4:65)+v*(id===3?492:429):y+h*(v*2-1)
   uv.setXY(j,(id%3*512+a)/1536,1-(Math.floor(id/3)*512+b)/1024)
 }
}
async function loadTrail(encoded,extra=false){
 const binary=atob(encoded),bytes=new Uint8Array(binary.length)
 for(let i=0;i<bytes.length;i++)bytes[i]=binary.charCodeAt(i)
 const {scene}=await new GLTFLoader().parseAsync(bytes.buffer,'')
 const parts=[]
 scene.traverse(m=>{
   if(!m.isSkinnedMesh)return
   if(m.material.map)m.material.map.anisotropy=4
   if(extra){
     const id=+m.name[1]
     adapt(m);(source[id]??=[]).push(m)
   }else parts.push(m)
 })
 if(extra)return
 if(!parts.length)throw Error('Trail GLB is missing skinning')
 source[0]=parts
}
export const trailReady=hasTrail?Promise.all([loadTrail(encoded),company&&loadTrail(company,true)]):Promise.resolve()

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
   const parts=source[root.userData.id]
   const bones=parts[0].skeleton.bones.map(b=>joints[b.name])
   const skeleton=new T.Skeleton(bones,bones.map(b=>inverse.get(b)))
   for(const original of parts){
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
 if(source[root.userData.id])install()
 else trailReady.then(install)
}
