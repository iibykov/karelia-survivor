import {toss} from './skillet.js'
import * as T from 'three'
const {sin,cos,PI,max,min,atan2,acos,hypot}=Math
const mix=T.MathUtils.lerp,clamp=T.MathUtils.clamp
const V=T.Vector3,down=new V(0,-1,0)

// Targets in chest space. The pole keeps the elbows on the outside of
// the body even when a wrist crosses the centre line.
function elbowWrist(r,i){
 return r.id===0?r.elbows[i].getObjectByName('wrist'):null
}
function reach(r,i,x,y,z,pole=.58,lower=.321){
 const shoulder=r.hands[i],elbow=r.elbows[i],s=i?1:-1
 const ray=new V(x,y,z).sub(shoulder.position)
 const d=clamp(ray.length(),.065,.309+lower),upper=.313
 ray.normalize()
 const out=new V(s*pole,-1,r.id===4?.02:-.44)
 out.addScaledVector(ray,-ray.dot(out)).normalize()
 const h=(d*d+upper*upper-lower*lower)/(2*d)
 const mid=out.multiplyScalar(Math.sqrt(max(0,upper*upper-h*h))).addScaledVector(ray,h)
 const fore=ray.multiplyScalar(d).sub(mid).normalize()
 shoulder.quaternion.setFromUnitVectors(down,mid.normalize())
 // Compute flexion in upper-arm space to avoid rolling the elbow as
 // the hand turns across the chest.
 fore.applyQuaternion(shoulder.quaternion.clone().invert())
 elbow.quaternion.setFromUnitVectors(down,fore)
}

// Width of stance, foot advanced, weight shift, shoulder turn, head cant.
const stance=[
 [.205,.095,.044,-.23,.085],[.19,-.108,-.036,.32,-.024],
 [.139,.145,-.057,-.36,-.092],[.164,-.131,.048,.24,-.053],
 [.155,.074,.046,-.18,.047],[.176,-.116,-.047,.31,.06]
]
// Individual resting poses, with the wrists on a hip, jacket, opposite
// forearm, shoulder strap, etc. Coordinates refer to the centre of the grip.
const poses=[
 [[-.228,1.016,.063,1.5],[.268,.8,.142]],
 [[-.133,.886,.088],[.108,1.264,.139]],
 [[-.21,.817,.073],[.117,.903,.103]],
 [[-.19,1.006,.049,1.4],[.187,1.011,.046,1.48]],
 [[.112,1.201,.215,1.2],[-.104,1.101,.19,1.2]],
 [[-.144,1.308,.13],[.219,.815,.096]]
]
export function fingers(r,i,open){
 const mesh=r.elbows[i].getObjectByName('grip')
 if(mesh)mesh.morphTargetInfluences[0]=open
}

export function pose(r,time,phase=0,move=0,carry=false,sit=false,show=false,crouch=0){
 const {id,body,head,spine,feet,knees,ankles,hands}=r
 const [width,advance,shift,turn,cant]=stance[id]
 const q=time*(1.46+id*.067)+id*2.7,breathe=sin(q)
 const a=clamp(move,0,1),rest=sit||carry?0:1-a
 if(id===0){
   const wind=.24*sin(q*.91)+.72*sin(phase-.65)*a
   const bounce=.062*(1+breathe)+a*(.36+.32*cos(2*phase-.7))
   for(const name of ['sweater','cuffs']){
     const cloth=body.getObjectByName(name)
     if(!cloth)continue
     const {Swing,Flutter}=cloth.morphTargetDictionary
     cloth.morphTargetInfluences[Swing]=wind
     cloth.morphTargetInfluences[Flutter]=bounce
   }
 }
 const bias=show?1:.66+.34*sin(q*.28)
 const hip=rest*(shift*bias+.009*sin(q*.64))+.023*sin(phase)*a
 body.position.set(hip,sit?-.435:mix(-.029-.005*bias,-.075-.029*cos(phase*2),a)-.184*crouch,-.168*crouch)
 body.rotation.set(0,-.116*cos(phase)*a,0)
 spine.position.y=.948+.005*breathe
 spine.rotation.set((.039+.009*breathe+.122*a+(sit?.066:0)),turn*rest+.234*cos(phase)*a+.024*sin(q*.79),
   hip*.96+.013*breathe)
 spine.scale.set(1+.008*breathe,1,1+.013*breathe)
 head.rotation.set(.036+.03*cos(q)-.095*a,-turn*rest*.91-.083*cos(phase)*a+(show?0:.24*sin(q*.51)*cos(q*.18)*rest),cant*rest-spine.rotation.z*.67+.018*cos(q))
 for(let i=0;i<2;i++){
   const s=i?1:-1,f=phase+i*PI
   const wrist=elbowWrist(r,i)
   if(wrist)wrist.rotation.set(.065*sin(q+i)+a*.13*sin(f),s*(.14+.09*cos(f)),s*.086)
   fingers(r,i,carry?0:.56+.19*cos(q+i))
   const leg=feet[i],knee=knees[i],ankle=ankles[i]
   if(sit){
     const shade=ankle.getObjectByName('contact')
     if(shade)shade.visible=false
     leg.rotation.set(-1.45+.076*s,.12*s,.13*s);knee.rotation.x=1.34+.08*s
     ankle.rotation.set(.1,0,0)
   }else{
     // Heel strike, planted sole and toe-off. Solve each two-link leg to
     // its ankle; counterrotate the boot independently of the shin.
     const swing=max(0,-sin(f)),rise=swing*swing
     const shade=ankle.getObjectByName('contact')
     if(shade)shade.visible=rise*a<.08
     const z=mix(advance*s,.349*cos(f),a)-body.position.z+leg.position.x*sin(body.rotation.y)
     const x=mix(width,.108,a)*s-hip-leg.position.x
     const y=.8+body.position.y-.196*a*rise
     const d=clamp(hypot(y,x,z),.12,.7999),u=.435,v=.365
     const bend=acos(clamp((d*d-u*u-v*v)/(2*u*v),-1,1))
     const pitch=-atan2(z,hypot(y,x))-atan2(v*sin(bend),u+v*cos(bend))
     const roll=atan2(x,y)
     leg.rotation.set(pitch,0,roll,'ZXY')
     knee.rotation.set(bend,0,0)
     ankle.quaternion.copy(leg.quaternion).multiply(knee.quaternion).invert()
       .multiply(new T.Quaternion().setFromEuler(new T.Euler(a*(.53*rise-.087*cos(f)),s*(.17-.14*a)-body.rotation.y,0)))
   }
   if(carry||sit){
     reach(r,i,s*(carry?.198:.218),carry?1.09:1.034,(carry?.53:.382)+s*.032)
     continue
   }
   const [px,py,pz,pole]=poses[id][i]
   const relax=show?1:.5+.5*clamp(2.4*sin(.33*q+i*1.1),-1,1)
   reach(r,i,mix(mix(s*(Math.abs(hands[i].position.x)+.05),px,relax),s*.257,a),
     mix(mix(.797,py,relax)+.012*sin(q+i),.91-.109*cos(f),a),
     mix(mix(.127,pz,relax)+.014*cos(q+i),.131-.363*cos(f),a),mix(pole??.58,.22,a))
 }
}

export function speakPose(r,t,span,syllable){
 const {id,head,spine}=r
 pose(r,t,0,0,false,false,true)
 const beat=t*(1.94+id*.11),active=min(1,max(0,(span-t)*2))*min(1,t*3.1)
 const emph=(.5-.5*cos(beat*2))*active
 const side=[1,0,1,0,1,1][id]
 const nod=.07*sin(beat*1.91)+.046*syllable
 spine.rotation.x+=.056*emph
 spine.rotation.y+=.083*sin(beat)*active
 head.rotation.x+=nod-.058
 head.rotation.y-=.186+.064*sin(beat)*active
 head.rotation.z+=.045*cos(beat)
 for(let i=0;i<2;i++){
   const s=i?1:-1
   const w=i===side?emph:id===0||id===2?.62*active*Math.max(0,-sin(beat)):0
   if(!w)continue
   fingers(r,i,.63+.37*w)
   const [x,y,z,p]=poses[id][i]
   const [open,level,forward]=[[.341,1.315,.438],[.095,1.305,.31],[.321,1.186,.415],
     [.166,1.382,.233],[.127,1.24,.284],[.231,1.331,.382]][id]
   reach(r,i,mix(x,s*(open+.086*sin(beat)),w),mix(y,level+.038*sin(beat),w),mix(z,forward,w),p)
 }
}

// Both palms turn onto the hips. The eyes lead the change of posture.
export function akimbo(r,t){
 pose(r,t,0,0,false,false,true)
 const shift=sin(t*1.6),laugh=max(0,sin(2.1*t-.9))**3
 r.spine.rotation.x+=.048+.036*laugh
 r.spine.rotation.y+=.13+.047*shift
 r.spine.rotation.z-=.036
 r.head.rotation.set(-.018+.046*sin(4*t)-.086*laugh,.112+.19*sin(1.47*t),-.046+.05*shift)
 for(let i=0;i<2;i++){
   const s=i?1:-1
   reach(r,i,s*.245,1.015+.009*shift*s,.09,1.6,.264)
   const wrist=elbowWrist(r,i)
   if(wrist){
     const x=new V(.78,0,s*.625).normalize()
     const y=new V(s*.625,.69,-.78).normalize()
     const palm=new T.Matrix4().makeBasis(x,y,x.clone().cross(y))
     wrist.quaternion.copy(r.hands[i].quaternion).multiply(r.elbows[i].quaternion)
       .invert().multiply(new T.Quaternion().setFromRotationMatrix(palm))
   }
   fingers(r,i,.93)
 }
}

export function handle(r,kind,t,moving){
 const {head,spine,tool}=r
 const beat=sin(t*2.2+r.id),sip=max(0,cos(t*1.09))**3
 const pan=kind===0&&r.id===0&&!moving
 const phase=t%4.6
 const pulse=(center,width)=>Math.exp(-(((phase-center)/width)**2))
 const kick=pan?pulse(1.84,.132)+.62*pulse(2.54,.15):0
 const air=pan?pulse(2.025,.128)+.56*pulse(2.71,.144):0
 const [x,y,z]=[[.204+.039*beat,1.056+.034*beat+.106*kick,.425+.046*air-.063*kick],[.238,1.076,.37],[.146,1.014,.29],
   [.241,1.07,.315],[.185-.126*sip,1.064+.316*sip,.31-.096*sip],[.319,.82,.164]][kind]
 reach(r,1,x,y,z)
 fingers(r,1,0)
 if(kind===4||r.id===4)reach(r,0,-.243,.808,.127)
 head.rotation.x+=moving?0:kind===4?-.128*sip:.22+.059*beat
 if(pan){
   const share=pulse(3.57,.51)
   head.rotation.x+=.025-.28*share-.054*kick
   head.rotation.y+=.105+.065*beat-.16*share
   spine.rotation.x+=.038*air
   spine.rotation.y+=.073*beat
   reach(r,0,-.238+.091*share,1.02+.164*share,.11+.315*share,1.27)
   fingers(r,0,.93)
   elbowWrist(r,0).rotation.set(.08,-.28+.67*share,.16)
 }
 if(kind===3)reach(r,0,-.219,1.053,.326)
 if(kind===2){spine.rotation.x+=.105;reach(r,0,-.101+.178*beat,1.242-.091*beat,.33)}
 // Rotate around the grip, compensating for the forearm and back.
 tool.quaternion.copy(spine.quaternion).multiply(r.hands[1].quaternion).multiply(r.elbows[1].quaternion).invert()
   .multiply(new T.Quaternion().setFromEuler(new T.Euler(kind===1?-2.59+.08*beat:-PI/2-(kind===4?sip*.48:0),kind===0?.34*beat:kind===4||kind===2?-1.27:0,0,'YXZ')))
 if(kind===0){
   tool.rotateX(.21*kick-.148*air-.045*beat)
   toss(tool,t,air)
   const wrist=elbowWrist(r,1)
   if(wrist){
     // Align the finger channel with the wooden handle. Keep the centre
     // of the grip stationary when the wrist turns during the toss.
     wrist.quaternion.copy(tool.quaternion).multiply(new T.Quaternion().setFromAxisAngle(new V(1,0,0),PI/2))
     tool.position.set(0,.622,0).applyQuaternion(tool.quaternion)
       .add(new V(-.009,-.071,-.009).applyQuaternion(wrist.quaternion)).add(wrist.position)
     return
   }
 }
 tool.position.set(0,[.594,.55,.522,.64,.487,.568][kind],[0,0,-.096,-.09,-.128,-.045][kind]).applyQuaternion(tool.quaternion)
 tool.position.y-=.34
}

// A short squat with both soles planted. Bring the palm to the moving
// crown, then turn the world-space contact back into shoulder coordinates.
export function stroke(actor,crown,weight,time){
 const r=actor.userData
 if(!r.spine||weight<=0)return
 pose(r,time,0,0,false,false,false,weight)
 const {spine,head}=r
 spine.rotation.x=mix(spine.rotation.x,.761,weight)
 spine.rotation.y*=1-weight
 head.rotation.x=mix(head.rotation.x,.205,weight)
 head.rotation.y=mix(head.rotation.y,.19,weight)
 const target=crown.localToWorld(new V(.02,.115,.041+.059*sin(6*time)))
 const local=r.hands[1].parent.worldToLocal(target)
 const start=r.elbows[1].localToWorld(new V(0,-.321,0))
 const p=r.hands[1].parent.worldToLocal(start).lerp(local,weight)
 reach(r,1,p.x,p.y,p.z,.31)
 fingers(r,1,.95)
 const off=r.elbows[0].localToWorld(new V(0,-.321,0))
 const support=r.hands[0].parent.worldToLocal(off).lerp(new V(-.23,.88,.17),weight)
 reach(r,0,support.x,support.y,support.z)
}
