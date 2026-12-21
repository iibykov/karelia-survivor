import {syllable} from './voices.js'
import {outerwear} from './outfit.js'
import {speakPose} from './motion.js'
import {expression,illustrated} from './likeness.js'
import * as T from 'three'
import {makeActor} from './actors.js'

// A second camera frames the speaker beside the dialogue without disturbing
// the actual position, materials or pose of their counterpart in the world.
export function conversation(renderer){
 const scene=new T.Scene(),lens=new T.PerspectiveCamera(27,1,.05,12)
 const key=new T.DirectionalLight(0xffefdc,2.1),rim=new T.DirectionalLight(0xffc27a,4)
 key.position.set(3,3,5);rim.position.set(-2,3,-4)
 scene.add(key,rim,new T.HemisphereLight(0xfffbec,0xc0c6a9,2.02))
 const cast=[]
 let actor,elapsed,span,angle
 function focus(id,line,wear){
   if(actor)actor.visible=false
   actor=cast[id]??=makeActor(scene,id)
   actor.visible=true
   outerwear(actor.userData,wear)
   actor.scale.setScalar(1)
   actor.rotation.y=illustrated?.155:.27
   elapsed=0;span=line?Math.max(2,line.length*.052):0
   angle=[.09,.025,-.054,-.032,.04,.055][id]
 }
 function draw(dt){
   const {body,eyes,brows,mouth,hands,head,id}=actor.userData
   const {sin,cos}=Math
   const t=elapsed+=dt,speak=syllable(id,t<span?Math.abs(sin(t*(11+id*.53))*cos(t*3)):0)
   const nod=.68*Math.sin(t*2.7+id)+.32*sin(t*5+id)*speak
   mouth.scale.set(1-.09*speak,1+speak*.38,1)
   mouth.position.y=.098-speak*.009
   brows.position.y=.011*Math.max(0,nod)+speak*.007
   eyes.scale.y=Math.min(1,Math.abs((t+id*.155)%3.8-1)*12+.06)
   expression(head,1-eyes.scale.y,speak,brows.position.y/.018,.32+.29*nod,.15*sin(t*1.43+id)+.36*Math.tanh(11*cos(t*1.7+id)))
   head.rotation.set(.034*nod+.04*speak,-.09+.09*sin(t*1.6),angle+.027*cos(t*2))
   if(!illustrated){
     body.rotation.z=.017*nod
     hands[1].rotation.set(-.42-[1.4,.86,1.1,1.37,.59,.9][id]*Math.max(0,Math.sin(t*2.4))*Math.min(1,speak*3+.4),0,.12+.16*speak)
     hands[0].rotation.set(-.55+.18*nod,0,-.17)
   }else{
     speakPose(actor.userData,t,span,speak)
   }
   const w=innerWidth,h=innerHeight,rect=document.getElementById('panel').getBoundingClientRect()
   const stacked=matchMedia('(max-width:740px) and (orientation:portrait)').matches
   const x=stacked?w*.5:rect.left*.5,y=stacked?rect.top*.5:h*.5
   const size=Math.max(1,stacked?rect.top:Math.min(h,rect.left*1.26))
   lens.aspect=w/h
   lens.fov=illustrated?17:27
   lens.position.set(0,1.64,(illustrated?3.69:3.05)*h/size);lens.lookAt(0,illustrated?1.36:1.335,0)
   lens.updateProjectionMatrix()
   lens.projectionMatrix.elements[8]=1-2*x/w
   lens.projectionMatrix.elements[9]=2*y/h-1
   renderer.autoClear=false;renderer.clearDepth();renderer.render(scene,lens);renderer.autoClear=true
 }
 return {focus,draw,get speaker(){return actor?.userData.id}}
}
