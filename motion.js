import {expression} from './likeness.js'
import {toss} from './skillet.js'
import * as T from 'three'
const {sin,cos,PI,max,min,atan2,acos,hypot}=Math
const mix=T.MathUtils.lerp,clamp=T.MathUtils.clamp
const V=T.Vector3,down=new V(0,-1,0)

// Targets in chest space. The pole keeps the elbows on the outside of
// the body even when a wrist crosses the centre line.
function elbowWrist(r,i){
 return r.elbows[i].getObjectByName('wrist')
}
function reach(r,i,x,y,z,pole=.58,lower=.321,lift=0){
 const shoulder=r.hands[i],elbow=r.elbows[i],s=i?1:-1
 const ray=new V(x,y,z).sub(shoulder.position)
 const d=clamp(ray.length(),.065,.309+lower),upper=.313
 ray.normalize()
 const out=new V(s*pole,-1,r.id===4?.02:-.44+lift*1.63)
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

export function pose(r,time,phase=0,move=0,carry=false,sit=false,show=false,crouch=0,balance=0){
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
 clothPose(r,.08+.17*a+.39*crouch,.24+.17*a*sin(phase),.24-.17*a*sin(phase))
 const bias=show?1:.66+.34*sin(q*.28)
 const shiftFeet=rest*sin(q*.64+id)*[.013,.018,.022,.02,.009,.016][id]
 const chikh=id===0
 const characteristic=[.94,1.02,1.08,1.064,.91,1][id]
 phase*=characteristic
 const stride=phase+[.018,.037,.081,.065,.028,.049][id]*sin(phase)
 const hip=balance+rest*(shift*bias+.009*sin(q*.64))+(chikh?-.033*sin(stride-.12):.023*sin(phase))*a
 body.position.set(hip+shiftFeet,sit?-.435:mix(-.029-.005*bias,chikh?-.052-.016*cos(2*stride-.24):-.075-.029*cos(phase*2),a)-.184*crouch,-.168*crouch)
 body.rotation.set(0,-.116*cos(phase)*a,chikh?-.026*sin(stride)*a:0)
 spine.position.y=.948+.005*breathe
 spine.rotation.set((.039+.009*breathe+(chikh?.055:.122)*a+(sit?.066:0)),turn*rest+shiftFeet*2+(chikh?.212*cos(stride-.32):.234*cos(phase))*a+.024*sin(q*.79),
   hip*.96+.013*breathe)
 spine.scale.set(1+.008*breathe,1,1+.013*breathe)
 head.rotation.set(.036+.03*cos(q)-.095*a,-turn*rest*.91-.083*cos(phase)*a+(show?0:.24*sin(q*.51)*cos(q*.18)*rest),cant*rest-spine.rotation.z*.67+.018*cos(q))
 for(let i=0;i<2;i++){
   const s=i?1:-1,f=stride+i*PI
   const wrist=elbowWrist(r,i)
   if(wrist)wrist.rotation.set(.065*sin(q+i)+a*.13*sin(f),s*(.14+.09*cos(f)),s*.086)
   fingers(r,i,carry?0:.56+.19*cos(q+i))
   const leg=feet[i],knee=knees[i],ankle=ankles[i]
   if(sit){
     const shade=ankle.getObjectByName('contact')
     if(shade)shade.visible=false
     const stretch=[.06,.14,.27,.25,.04,.12][id]*(i?.4:1)
     leg.rotation.set(-1.45+.076*s+.025*sin(q+i),(.1+stretch*.37)*s,.13*s)
     knee.rotation.x=1.34+.08*s-stretch+.034*sin(q*.8+i)
     ankle.rotation.set(.1+stretch*.7,s*.1,.02*sin(q))
   }else{
     // Heel strike, planted sole and toe-off. Solve each two-link leg to
     // its ankle; counterrotate the boot independently of the shin.
     const cycle=(f/(2*PI))%1
     const swing=sin(PI*ramp(cycle,.57,.99)),rise=swing*swing
     const shade=ankle.getObjectByName('contact')
     if(shade)shade.visible=rise*a<.08
     const travel=[.297,.325,.359,.317,.308,.342][id]*(cycle<.57?1-2*cycle/.57:2*ramp(cycle,.57,1)-1)
     const z=mix(advance*s,travel+.025*rise*sin(f),a)-body.position.z+leg.position.x*sin(body.rotation.y)
     const x=mix(width,.108+.028*rise,a)*s-hip-leg.position.x
     const y=.8+body.position.y-([.116,.122,.17,.148,.113,.139][id])*a*rise
     const d=clamp(hypot(y,x,z),.12,.7999),femur=.435,v=.365
     const bend=acos(clamp((d*d-femur*femur-v*v)/(2*femur*v),-1,1))
     const pitch=-atan2(z,hypot(y,x))-atan2(v*sin(bend),femur+v*cos(bend))
     const roll=atan2(x,y)
     leg.rotation.set(pitch,0,roll,'ZXY')
     knee.rotation.set(bend,0,0)
     ankle.quaternion.copy(leg.quaternion).multiply(knee.quaternion).invert()
       .multiply(new T.Quaternion().setFromEuler(new T.Euler(a*(chikh?.34*rise+.16*sin(2*PI*cycle-1.4)*rise-.04*cos(f):.53*rise-.087*cos(f)),s*(.17-.14*a)-body.rotation.y,0)))
   }
   if(carry||sit){
     reach(r,i,s*(carry?.198:.218),carry?1.09:1.034,(carry?.53:.382)+s*.032)
     continue
   }
   const [px,py,pz,pole]=poses[id][i]
   const relax=show?1:.5+.5*clamp(2.4*sin(.33*q+i*1.1),-1,1)
   reach(r,i,mix(mix(s*(Math.abs(hands[i].position.x)+.05),px,relax),s*(chikh?.293:.257),a),
     mix(mix(.797,py,relax)+.012*sin(q+i),chikh?.844-.032*cos(f-.32):.855-.061*cos(f-.26),a),
     mix(mix(.127,pz,relax)+.014*cos(q+i),chikh?.071-.229*cos(f-.26):.1-[0,.221,.301,.277,.167,.246][id]*cos(f-.28),a),mix(pole??.58,.22,a))
 }
}

export function speakPose(r,t,span,syllable){
 const {id,head,spine}=r
 pose(r,t,0,0,false,false,true)
 if(id===0){
   const phrase=(at,span)=>Math.exp(-(((t-at)/span)**2))
   const invite=phrase(.73,.38)+.68*phrase(2.48,.42)
   const shrug=phrase(1.6,.41)+.55*phrase(3.28,.6)
   const active=ramp(t,0,.26)*(1-ramp(t,span-.1,span+.55))
   spine.rotation.x+=.074*invite+.032*shrug
   spine.rotation.y+=.083*invite-.062*shrug
   head.rotation.set(.046*invite+.043*syllable-.047*shrug,.039+.105*shrug,.055*shrug-.024*invite)
   reach(r,1,.273+.056*invite,.835+.42*invite*active,.141+.283*invite*active,.45)
   reach(r,0,-.235-.03*shrug,1.009+.103*shrug,.101+.287*shrug*active,1.33)
   fingers(r,1,.65+.34*invite)
   fingers(r,0,.78+.19*shrug)
   turnWrist(r,1,new T.Quaternion().setFromEuler(new T.Euler(-1.39,-.25,-.61)),invite*active)
   clothPose(r,.29*invite,.15+.42*shrug,.17+.56*invite)
   return
 }
 const beat=t*(1.94+id*.11),active=min(1,max(0,(span-t)*2))*min(1,t*3.1)
 const emphasis=.31+.55*syllable+.14*sin(beat*.41)
 const emph=(.5-.5*cos(beat*1.67))*active*emphasis
 clothPose(r,.11+.35*emph,.14+.39*emph,.13+.42*emph)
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
   turnWrist(r,i,new T.Quaternion().setFromEuler(new T.Euler(-1.32,-s*.44,s*(id===1?.92:-.64))),w*.7)
 }
}

// A single-camera take. Normalise all image offsets by shoulder span,
// filter out the camera pan, then solve the missing depth with contact
// constraints at the hip, thigh and temple. Samples are private cast data.
const ramp=(x,a,b)=>T.MathUtils.smoothstep(x,a,b)
function takeSample(track,frame){
 const tail=track.length-1,k=Math.min(frame,tail),j=Math.floor(k),u=k-j
 const a=track[Math.max(0,j-1)],b=track[j],c=track[min(j+1,tail)],d=track[min(j+2,tail)]
 const loop=ramp(frame,tail,tail+16)
 return b.map((v,i)=>mix(v+.5*u*(c[i]-a[i]+u*(2*a[i]-5*v+4*c[i]-d[i]+u*(3*(v-c[i])+d[i]-a[i]))),track[0][i],loop))
}
function clothPose(r,compression,left,right){
 for(const [name,value] of [['jersey',compression],['sleeve0',left],['sleeve1',right]]){
   const part=r.body.getObjectByName(name)
   if(part)part.morphTargetInfluences[0]=clamp(value,0,1)
 }
}
function turnWrist(r,i,world,amount){
 const wrist=elbowWrist(r,i)
 if(!wrist)return
 const local=r.hands[i].quaternion.clone().multiply(r.elbows[i].quaternion).invert().multiply(world)
 wrist.quaternion.slerp(local,amount)
}
const pocketRotation=s=>{
 const x=new V(.78,0,s*.625).normalize(),y=new V(s*.625,.69,-.78).normalize()
 return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,x.clone().cross(y)))
}
export function boatGesture(r,time,track){
 if(!track?.length){akimbo(r,time);return}
 const frame=(time*15)%(track.length+15),f=frame+8
 const [roll,lean,depth,tilt,pitch,yaw,smile,blink,brow,lx,ly,lz,rx,ry,rz]=takeSample(track,frame)
 const envelope=(a,b,c,d)=>ramp(f,a,b)*(1-ramp(f,c,d))
 const forward=clamp(.65*depth+.35*envelope(56,74,144,161),0,1)
 const laugh=envelope(97,104,118,126),bend=.39*forward
 const shift=clamp(.46*lean-.068,-.075,.082)
 const toEar=envelope(93,105,119,132)*(.94+.06*ramp(1.13-ly,.08,.91))
 pose(r,time,0,0,false,false,true,.29*forward,shift*.39)
 const {spine,head,body}=r
 spine.rotation.set(.04+bend+.016*laugh*sin(15*time),-.065+.12*yaw+.045*sin(time*1.6),
   .54*roll-.028+shift*.2)
 head.rotation.set(.63*pitch-.102-bend*.97,.85*yaw+.035,.79*tilt-spine.rotation.z)
 const wink=max(0,1-Math.abs((time+1.64)%3.73-1.6)*12)
 expression(head,max(wink,clamp((blink-.35)*1.45,0,1)),.16*laugh*(1+sin(time*13))+.08*smile,brow,.07+.88*smile)
 const point=envelope(74,82,85,94),show=envelope(18,26,29,39),drop=envelope(54,63,66,74)
 const down=envelope(121,132,142,155)
 const settle=ramp(f,145,162)
 const loose=max(drop,settle,1-ramp(f,8,18))
 const elbowShift=.013*sin(time*2.9)
 for(let i=0;i<2;i++){
   const s=i?1:-1,X=i?rx:lx,Y=i?ry:ly,Z=i?rz:lz
   const spread=i?show+point:down
   const release=clamp(max(spread,loose,i?0:toEar),0,1)
   const thigh=forward*(1-spread)
   const wrist=new V(s*(.242-.056*thigh)+clamp((X-s*.75)*.063,-.032,.032),
     1.015-.066*thigh+clamp((1.24-Y)*.097,-.04,.04),.101+.153*thigh)
   wrist.lerp(new V(s*.286,.835,.11+forward*.19),loose)
   wrist.lerp(new V(s*(i?.334:.224)+elbowShift,i?1.109+.118*show:.986,.399+.031*point+clamp(Z*.21,-.035,.035)),spread)
   if(!i){
     // Follow the moving head. Aim just behind the fingertips so the
     // fingers brush the temple without sending the palm into the face.
     const ear=new V(-.139,-.04,.012).applyQuaternion(head.quaternion).add(head.position)
     ear.y+=.007*sin(time*18);ear.x+=.004*cos(time*17)
     wrist.lerp(ear,toEar)
     wrist.z+=.175*sin(PI*toEar)
     wrist.x-=.081*sin(PI*toEar)
   }
   const raised=i?0:toEar
   reach(r,i,...wrist.toArray(),mix(1.62,.51,release)+raised*.41,.264,raised)
   turnWrist(r,i,pocketRotation(s),(1-release)*(1-.52*thigh))
   if(i){
     turnWrist(r,i,new T.Quaternion().setFromEuler(new T.Euler(-1.15+.21*point,.27,-.28)),spread)
   }else{
     turnWrist(r,i,head.quaternion.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(-3.23,.27,.15))),toEar)
   }
   fingers(r,i,clamp(.94-.31*loose-.26*thigh+(i?.055*spread:-.21*toEar),0,1))
 }
 clothPose(r,forward,.28+.57*toEar,.18+.57*show+.17*point)
 const prev=takeSample(track,Math.max(0,frame-3))
 for(const name of ['sweater','cuffs']){
   const cloth=body.getObjectByName(name)
   if(!cloth)continue
   const {Swing,Flutter}=cloth.morphTargetDictionary
   cloth.morphTargetInfluences[Swing]=clamp((prev[0]-roll)*3.2-.89*roll,-.8,.8)
   cloth.morphTargetInfluences[Flutter]=clamp(.63*forward+.5*(depth-prev[2]),0,1)
 }
}

// Briefly bring the recorded gestures into idle moments in camp.
// The base pose keeps control as soon as the player begins to walk.
export function campGesture(r,t,move,track){
 if(!track||move>=.48)return
 const clock=t%32-7
 const weight=ramp(clock,0,1.3)*(1-ramp(clock,9.7,11.3))*(1-ramp(move,.01,.48))
 if(!weight)return
 const joints=[r.body,r.spine,r.head,...r.hands,...r.elbows,...r.feet,...r.knees,...r.ankles,
   ...r.elbows.map(b=>b.getObjectByName('wrist'))]
 const morphs=[r.head.children[0],r.head.children[1],...r.elbows.map(b=>b.getObjectByName('grip')),
   ...['sweater','cuffs','jersey','sleeve0','sleeve1'].map(name=>r.body.getObjectByName(name))]
 const base=joints.map(j=>[j.position.clone(),j.quaternion.clone(),j.scale.clone()])
 const weights=morphs.map(m=>m.morphTargetInfluences.slice())
 boatGesture(r,clock,track)
 joints.forEach((j,i)=>{
   const [position,rotation,scale]=base[i]
   j.position.lerp(position,1-weight)
   j.quaternion.slerp(rotation,1-weight)
   j.scale.lerp(scale,1-weight)
 })
 morphs.forEach((m,i)=>weights[i].forEach((v,j)=>{
   const a=m.morphTargetInfluences
   a[j]=mix(v,a[j],weight)
 }))
}

function akimbo(r,t){
 pose(r,t,0,0,false,false,true)
 const shift=sin(t*1.6),laugh=max(0,sin(2.1*t-.9))**3
 r.spine.rotation.x+=.048+.036*laugh
 r.spine.rotation.y+=.13+.047*shift
 r.spine.rotation.z-=.036
 r.head.rotation.set(-.018+.046*sin(4*t)-.086*laugh,.112+.19*sin(1.47*t),-.046+.05*shift)
 for(let i=0;i<2;i++){
   const s=i?1:-1
   reach(r,i,s*.245,1.015+.009*shift*s,.09,1.6,.264)
   turnWrist(r,i,pocketRotation(s),1)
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

export function seatedTake(r,time,track){
 const [roll,pitch,yaw,smile,blink,brow,open,gaze,slope,height,lx,rx]=takeSample(track,time*15%(track.length+15))
 pose(r,time,0,0,false,true)
 r.spine.rotation.set(.21+(height-.45)*2,.1*yaw,-slope*1.4)
 r.head.rotation.set(pitch*.72-.24,yaw*.86,roll*.83+slope)
 expression(r.head,clamp((blink-.29)*2.1,0,1),open*18,brow,smile,clamp(gaze*1.8,-1,1))
 for(const i of [0,1]){
   const s=i?1:-1
   r.feet[i].rotation.set(-1.48,s*.36,.08*s,'YXZ')
   r.knees[i].rotation.x=1.49
   reach(r,i,s*.048+clamp(((i?lx:rx)-.43)*.24,-.042,.042),1.019+.019*s,.437+.011*s,1.75,.266)
   fingers(r,i,.37+.11*s)
   turnWrist(r,i,new T.Quaternion().setFromEuler(new T.Euler(-.48,s*.29,-s*.55)),.89)
 }
 clothPose(r,.75,.53,.55)
}
