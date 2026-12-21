import {groom} from './groom.js'
import * as T from 'three'

// The local painting has six 512 px squares. Its fit is computed offline.
// Reuse geometry and texture between the world, SUP, close-ups and album.
const pack=typeof __LOCAL_CAST__==='undefined'?null:__LOCAL_CAST__
export const illustrated=!!pack
export const lakeTake=pack?.lakeTake
export const boatTake=pack?.boatTake
const {PI,sin,cos,sqrt,exp,abs,max,min}=Math
const mix=T.MathUtils.lerp,step=(a,b,x)=>T.MathUtils.smoothstep(x,a,b)
const loading=[]
function texture(url){
 const loader=new T.TextureLoader()
 let result
 loading.push(new Promise((resolve,reject)=>{result=loader.load(url,resolve,undefined,reject)}))
 result.colorSpace=T.SRGBColorSpace
 result.anisotropy=4
 return result
}
const atlas=pack?texture(pack.image):null
export const rear=pack?texture(pack.rear):null
export const weave=pack?texture(pack.shirts):null
export const castReady=Promise.all(loading)
const cache=[],locksCache=[]
let skin
if(atlas){
 skin=new T.MeshStandardMaterial({map:atlas,roughness:.89,vertexColors:true})
 // Blend the side of the scalp with hair from the same head. Keep lighting,
 // depth, skinning, shadows and morph targets in the standard shader.
 skin.onBeforeCompile=shader=>{
   shader.vertexShader='attribute vec3 scalp, cheek; attribute vec4 feature; varying vec4 vFeature; varying float speech; varying vec3 eyePose; varying vec3 vScalp, vCheek;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vScalp=scalp; vCheek=cheek; vFeature=feature; speech=morphTargetInfluences[1]; eyePose=vec3(morphTargetInfluences[0],morphTargetInfluences[3],morphTargetInfluences[4]);')
   shader.uniforms.rearMap={value:rear}
   shader.fragmentShader='uniform sampler2D rearMap; varying vec4 vFeature; varying float speech; varying vec3 eyePose; varying vec3 vScalp, vCheek;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
    vec4 front=texture2D(map,vMapUv);
    vec4 side=texture2D(rearMap,vScalp.xy);
    vec4 temple=texture2D(map,vCheek.xy);
    vec2 eye=vFeature.xy;
    float lid=1.-smoothstep(.68,1.,length(eye*vec2(.51,1.05)));
    float gaze=eyePose.z*.46;
    vec2 pupil=eye-vec2(gaze,0.);
    vec3 iris=texture2D(map,vMapUv-vec2(gaze*11./1536.,0.)).rgb;
    // Corneal cap and eyelid margins share the animated surface.
    float eyeHeight=(.49-.09*abs(eye.x))*(1.-eyePose.x);
    float rim=abs(eye.y+.05)-eyeHeight*(1.-.33*eye.x*eye.x);
    float aperture=1.-smoothstep(-.075,.07,rim);
    float radius=length(pupil);
    float fiber=sin(atan(pupil.y,pupil.x)*36.+radius*11.)*.012;
    vec3 color=mix(vec3(.084,.061,.041)+fiber,iris*.37,.45);
    color=mix(vec3(.013,.009,.006),color,smoothstep(.22,.32,radius));
    color=mix(color,vec3(.023,.017,.012),smoothstep(.49,.62,radius));
    color=mix(color,vec3(.32,.259,.215),smoothstep(.63,.72,radius));
    color*=.72+.28*smoothstep(-.34,.3,eye.y);
    iris=mix(iris,color,aperture*.88);
    float glint=aperture*(1.-smoothstep(.035,.145,length(pupil+vec2(.24,.17))));
    vec3 shut=texture2D(map,vMapUv+vec2(0.,13./1024.)).rgb*(.69+.3*smoothstep(.03,.25,abs(eye.y)));
    front.rgb=mix(front.rgb,mix(iris*1.08+glint*vec3(.46,.41,.38),shut,eyePose.x),lid);
    // Upper teeth stay anchored to the skull. The lower lip follows the jaw.
    float inside=1.-smoothstep(.52,.98,abs(vFeature.z));
    float lip=vFeature.w+.17*abs(vFeature.z);
    float gap=.52*(1.-eyePose.y)+speech*.62;
    float seam=1.-smoothstep(.0,.17+gap,abs(lip));
    float enamel=(1.-smoothstep(-.05,.17,lip+speech*.26))*smoothstep(.08,.47,gap);
    vec3 teeth=vec3(.58,.51,.42)*(.91+.09*cos(vFeature.z*32.));
    float tongue=smoothstep(.22,.65,lip)*smoothstep(.2,.6,gap);
    vec3 cavity=mix(mix(vec3(.048,.008,.007),vec3(.21,.045,.043),tongue),teeth*(1.-.24*abs(vFeature.z)),enamel);
    vec3 vermilion=texture2D(map,vMapUv+vec2(0.,sign(-lip)*14./1024.)).rgb*vec3(.84,.68,.68);
    front.rgb=mix(front.rgb,mix(vermilion,cavity,seam),inside*(1.-smoothstep(.45,.97,abs(lip)))*max(eyePose.y*.93,speech));
    vec3 surface=mix(mix(front,temple,vCheek.z),side,vScalp.z).rgb;
    float grain=fract(sin(dot(floor(vMapUv*vec2(3072.,2048.)),vec2(12.9898,78.233)))*43758.5453);
    float detail=1.-smoothstep(.00045,.0019,length(fwidth(vMapUv)));
    diffuseColor.rgb*=surface*(1.+.065*(grain-.5)*detail);
   `)
 }
}
// Scanline silhouettes in each tile. End points are inside the hairline.
// The depth of the cranium and the offset of the chin vary independently.
const {outlines,ears,pitch,widthScale,crown}=pack??{}
function contour(id,y){
 const rows=outlines[id]
 let j=1
 while(j<rows.length-1&&y>rows[j][0])j++
 const a=rows[j-1],b=rows[j],t=(y-a[0])/(b[0]-a[0])
 return [1,2].map(n=>{
   const lo=rows[max(0,j-2)],hi=rows[min(rows.length-1,j+1)]
   const c=(b[n]-lo[n])/(b[0]-lo[0])*(b[0]-a[0]),d=(hi[n]-a[n])/(hi[0]-a[0])*(b[0]-a[0])
   return mix(a[n],b[n],t*t*(3-2*t))+t*(1-t)*((1-t)*c-t*d)
 })
}
function makeGeometry(id,points){
 const [tileX,tileY]=[(id%3)*512,Math.floor(id/3)*512]
 const base=crown[id],profile=outlines[id],first=profile[0][0],last=profile.at(-1)[0]
 const unit=[.000829,.000812,.000827,.000815,.000856,.000829][id]
 const gaze=[],easeSmile=[],feature=[],xyz=[],uv=[],rgb=[],idx=[],scalp=[],cheek=[],blink=[],talk=[],brow=[]
 const rearCenter=[255,253,254,262,259,254][id]
 const eyes=[33,263].map((p,i)=>{
   const q=points[i?362:133]
   return [(points[p][0]+q[0])/2,(points[p][1]+q[1])/2]
 })
 const lip=(points[13][1]+points[14][1])/2
 const bell=(x,y,w,h)=>exp(-((x/w)**2+(y/h)**2))
 function emit(x,y,z,u,v,bu,bv,amt,light,face=0,tx=u,ty=v,weight=0){
   const [ex,ey]=eyes[+(x>base)]
   const iris=points[x>base?473:468]
   const lens=face*bell(x-iris[0],y-iris[1],19,11)
   xyz.push((x-base)*unit*widthScale[id]*1.17,.003+(last-y)*unit*.96-.00035*lens*(y-iris[1]),(z+9)*unit*1.1)
   uv.push((tileX+u)/1536,1-(tileY+v)/1024)
   scalp.push((tileX+bu)/1536,1-(tileY+bv)/1024,amt)
   cheek.push((tileX+tx)/1536,1-(tileY+ty)/1024,weight)
   rgb.push(light,light,light)
   const mx=(x-points[13][0])/((points[291][0]-points[61][0])*.48)
   const my=(y-lip-(points[x>base?291:61][1]-lip)*mx*mx)/14
   feature.push((x-iris[0])/11,(y-iris[1])/11,mx,my)
   if(face<.5){feature[feature.length-3]=30;feature[feature.length-1]=30}
   const closing=face*bell(x-ex,0,31,1)*(1-step(9,28,abs(y-ey)))
   blink.push(0,(y-ey-1)*closing*unit*.96,.0008*closing)
   const round=face*bell(x-base,y-lip,77,52)
   const open=step(lip-10,lip+16,y)*face*(id===0?bell(x-base,y-lip,112,215):bell(x-base,y-lip,78,105))
   talk.push((base-x)*unit*.18*round,-(id===0?.019:.014)*open-.002*round,.004*round-.005*open)
   const up=bell(x-ex,y-ey+30,42,18)*face
   brow.push(0,.006*up,.001*up)
   gaze.push(.0027*closing,0,0)
   {
     const corner=bell(abs(x-base)-53,y-lip,25,24)*face
     const cheeks=bell(abs(x-base)-80,y-278,40,43)*face
     const lips=bell(x-base,y-lip,52,22)*face
     easeSmile.push((base-x)*.00012*corner,-.011*corner-.006*cheeks+.00047*(y-lip)*lips,-.004*cheeks+.002*lips)
   }
 }
 // Estimate the front surface from a smooth local fit to measured depth.
 // Nearby portrait samples dominate. The nose and lips have finer support.
 const bins=Array.from({length:32*32},()=>[])
 for(const [x,y,z] of points.slice(0,468)){
   const r=6
   for(let j=max(0,(y>>4)-r);j<=min(31,(y>>4)+r);j++)
    for(let i=max(0,(x>>4)-r);i<=min(31,(x>>4)+r);i++)
      bins[j*32+i].push([x,y,131-z+(y-250)*pitch[id]])
 }
 function surface(x,y,cosine,shape){
   const sigma=16+12*step(45,112,abs(x-base))+8*(1-step(123,209,y))
   let sum=0,w=0
   for(const [px,py,d] of bins[(y>>4)*32+(x>>4)]){
     const f=exp(-((x-px)**2+(y-py)**2)/(sigma*sigma))
     sum+=d*f;w+=f
   }
   const k=step(.28,.78,cosine)*step(.02,1.8,w)*step(123,199,y)*(1-step(last-92,last-35,y))
   const ridge=(id===0?7:6)*bell(x-points[1][0],y-points[1][1],19,24)
   const flesh=id===0?8*bell(abs(x-base)-77,y-277,31,37)+8*bell(x-base,y-414,81,42)
     -4*bell(abs(x-base)-31,y-308,8,11)-2*bell(abs(x-base)-67,y-226,35,15):0
   const iris=points[x>base?473:468],dy=y-iris[1],dx=x-iris[0]
   const lens=bell(dx,dy,19,10)*6.8+bell(dx,abs(dy)-7,21,3)*2.1-bell(dx,dy,33,21)*3.9
   const lips=bell(x-base,abs(y-lip)-11,41,7)*3.4-bell(x-base,y-lip,52,5)*2.2
   return mix(shape,sum/(w+.00001)+ridge+flesh+lens+lips,k*.9)
 }
 const N=id===0?169:113,H=id===0?168:132
 for(let j=0;j<=H;j++){
   const h=j/H,y=mix(first,last,h),[left,right]=contour(id,y),r=(right-left)/2
   const center=(right+left)/2,seal=sqrt(step(0,.026,h)*(1-step(.976,1,h)))
   const cap=sqrt(max(0,1-(1-min(1,h/.37))**2)),jaw=step(.73,1,h)
   const inset=70*jaw-17*(1-cap)
   const front=(144-inset+9*step(.5,.8,h))*cap*sqrt(1-step(.9,1,h))
   const depth=id===0?208*cap*(1-step(.61,.976,h)):202*cap*(1-step(.528,.951,h))
   for(let i=0;i<N;i++){
     const a=PI*(i/(N-1)*2-1),c=cos(a),s=sin(a),side=abs(s)
     const x=center+s*r*seal
     const rounded=inset+front*Math.pow(max(0,c),.78)
     const z=c>0?mix(surface(x,y,c,rounded),rounded,1-step(.15,.37,h)):inset+depth*c
     const visible=step(-.02,.35,c)
     const wave=sin(x*1.72+y*.22+sin(11*a))*.85+cos(y*.44+a*8)*.72
     const curls=id===2?7*sin(17*a+sin(y/31))*cos(y/15)+4*cos(y/6+sin(a*15)):0
     const locks=id===2?(16+9*sin(x*.124+z*.051)*cos(z*.1)+6*cos(x*.21-.1*z))*(1-step(.045,.263,h)):0
     const hair=1-step(.28,id===2?.6:.47,h)
     const tuft=(wave+curls)*step(.02,.16,h)*hair*(1-step(.22,.74,c))
     // The side and nape use a rear projection. Blend above the ears and
     // at the sideburns, keeping the cheek on the front projection.
     const yBack=y-(1-step(-1,.29,c))*max(0,y-307)*.35*(1-step(.75,1,h))
     const blend=1-step(-.18+.32*hair,.34+.32*hair-.47*step(.42,.64,h),c)
     const azimuth=Math.sign(a)*(PI-abs(a))/2.16
     const bu=rearCenter-azimuth*min(r*.88,132-44*step(.59,.86,h))
     const bv=min(483,(id===2?54:24)+(yBack-first)*1.086)
     const light=((id===0?1.03:1.06)+.14*visible-.1*blend)*(1-.32*step(.77,1,h)*(1-visible))
     const edge=step(.73,1,side)
     const fx=mix(x,center+s*r*(id===2?.83:.951),edge)
     // Reproject skin and stubble across the side plane of the jaw.
     // Keep the eye and lips entirely on the frontal projection.
     const cheekMix=(1-step(.18,.67,c))*step(190,251,y)*(1-step(.8,.98,h))
     const tx=center+Math.sign(s)*(r*(id===2?.665:.69)+29*sin(c*5))
     const ty=mix(282,last-76,step(213,last-55,y))+7*sin(6*a+h*10)
     emit(x+tuft*s,yBack-locks,z+tuft*c,fx,id===2?y+26*(1-step(24,87,y)):y,
       bu,bv,blend,light,visible,tx,ty,cheekMix*.91)
     join(idx,0,i,j,N)
   }
 }
 // Ears are independently curved and sit behind the jaw.
 for(const [i,[ey,w,h]] of ears[id].entries()){
   const start=xyz.length/3,sign=i?1:-1,outer=contour(id,ey)[i]
   for(let j=0;j<=20;j++)for(let k=0;k<=24;k++){
     const a=PI*2*k/24-PI,b=PI*(j/20-.5),u=sin(a)*cos(b),v=sin(b)
     const q=cos(a)*cos(b)
     const fold=bell(q-.08,v+.05,.52,.57)
     const x=outer+sign*(4-6*v-8*fold)+w*1.23*u
     const z=-3+26*q+sign*7*u-6*v
     // A complete ear on the first tile supplies the helix and concha.
     emit(x,ey+h*v,z,116+q*7+v*7-tileX,270+v*45-tileY,
       101+q*6-tileX,268+v*37-tileY,.24,1.18-.28*fold)
     join(idx,start,k,j,25)
   }
 }
 const g=new T.BufferGeometry()
 for(const [name,data,size] of [['feature',feature,4],['position',xyz,3],['uv',uv,2],['scalp',scalp,3],['cheek',cheek,3],['color',rgb,3]])g.setAttribute(name,new T.Float32BufferAttribute(data,size))
 g.setIndex(idx);g.computeVertexNormals()
 g.morphTargetsRelative=true
 g.morphAttributes.position=[blink,talk,brow,easeSmile,gaze].map(list=>new T.Float32BufferAttribute(list,3))
 return g
}
// Tapered wisps follow the crown and hairline, with a tighter curl on
// the third cut. Sample the colour of the underlying portrait at the root.
function hairline(surface,id){
 const xyz=[],uv=[],idx=[],{position:p,normal:n,uv:st}=surface.attributes
 let seed=id+32
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let i=0;i<1650;i++){
   const j=2+Math.floor(random()*[13,10,23,11,11,14][id])
   const k=113*j+Math.floor(random()*112)
   const root=new T.Vector3().fromBufferAttribute(p,k)
   const normal=new T.Vector3().fromBufferAttribute(n,k)
   if(root.z<-.06||normal.y<-.3)continue
   const dir=new T.Vector3(id===5?-.8:.73,.48,random()-.6)
   dir.addScaledVector(normal,-dir.dot(normal)).normalize()
   const width=normal.clone().cross(dir).normalize()
   const u=st.getX(k),v=st.getY(k),start=xyz.length/3
   const length=(id===2?.025:.014)*(.36+random())
   for(let h=0;h<=4;h++){
     const a=h/4
     const point=root.clone().addScaledVector(normal,length*(.54*sin(2.58*a)-.09))
       .addScaledVector(dir,length*a).addScaledVector(width,id===2?.008*sin(a*5):0)
     for(let s of [-1,1]){
       xyz.push(...point.clone().addScaledVector(width,s*.00145*(1-a)).toArray())
       uv.push(u,v)
     }
     if(h){const b=start+h*2;idx.push(b-2,b-1,b,b,b-1,b+1)}
   }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(idx);g.computeVertexNormals()
 return new T.Mesh(g,new T.MeshStandardMaterial({map:atlas,roughness:.79,side:T.DoubleSide}))
}
export function sculptedHead(body,id){
 const head=new T.Bone()
 body.add(head)
 // Pivot behind the jaw at the joint with the upper spine.
 const size=[.704,.677,.708,.699,.72,.687][id]
 head.scale.set(size*.895,size*1.02,size*.94)
 head.position.set(0,[1.604,1.609,1.635,1.629,1.618,1.625][id],.024)
 const face=new T.Mesh(cache[id]??=makeGeometry(id,pack.points[id]),skin)
 face.position.y=-.168
 face.name='portrait'
 face.castShadow=face.receiveShadow=true
 head.add(face)
 const locks=(locksCache[id]??=(id===0?groom(face.geometry,169,168):hairline(face.geometry,id))).clone()
 locks.position.copy(face.position);head.add(locks)
 const eyes=new T.Group(),mouth=new T.Group(),brows=new T.Group()
 head.add(eyes,mouth,brows)
 let hat
 if(id===2){
   hat=new T.Group();head.add(hat);hat.position.y=face.position.y
   const cloth=new T.MeshStandardMaterial({color:0x1c2422,roughness:1,side:T.DoubleSide})
   const top=new T.Mesh(new T.CylinderGeometry(.163,.195,.133,32),cloth)
   const brim=new T.Mesh(new T.CylinderGeometry(.194,.242,.056,32,1,true),cloth)
   top.position.y=.35;brim.position.y=.27
   hat.add(top,brim);hat.visible=false
 }
 return {head,eyes,mouth,brows,hat}
}
export function expression(head,blink,say=0,lift=0,smile=.6,look=0){
 if(!illustrated)return
 const morph=head.children[0].morphTargetInfluences
 morph[0]=blink;morph[1]=say;morph[2]=lift
 morph[3]=1-smile;morph[4]=look
 const strands=head.children[1]
 if(strands?.name==='groom')strands.morphTargetInfluences.splice(0,4,...morph.slice(0,4))
}

function join(idx,start,i,j,n){
 if(!j||!i)return
 const c=start+j*n+i
 idx.push(c-n-1,c-1,c-n,c-n,c-1,c)
}
