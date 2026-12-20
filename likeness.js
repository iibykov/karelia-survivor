import * as T from 'three'

// The local painting has six 512 px squares. Its fit is computed offline.
// Reuse geometry and texture between the world, SUP, close-ups and album.
const pack=typeof __LOCAL_CAST__==='undefined'?null:__LOCAL_CAST__
export const illustrated=!!pack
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
const rear=pack?texture(pack.rear):null
const weave=pack?texture(pack.shirts):null
export const castReady=Promise.all(loading)
const cache=[]
let skin
if(atlas){
 skin=new T.MeshStandardMaterial({map:atlas,roughness:.89,vertexColors:true})
 // Blend the side of the scalp with hair from the same head. Keep lighting,
 // depth, skinning, shadows and morph targets in the standard shader.
 skin.onBeforeCompile=shader=>{
   shader.vertexShader='attribute vec3 scalp, cheek; varying vec3 vScalp, vCheek;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vScalp=scalp; vCheek=cheek;')
   shader.uniforms.rearMap={value:rear}
   shader.fragmentShader='uniform sampler2D rearMap; varying vec3 vScalp, vCheek;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
    vec4 front=texture2D(map,vMapUv);
    vec4 side=texture2D(rearMap,vScalp.xy);
    vec4 temple=texture2D(map,vCheek.xy);
    diffuseColor*=mix(mix(front,temple,vCheek.z),side,vScalp.z);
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
 const xyz=[],uv=[],rgb=[],idx=[],scalp=[],cheek=[],blink=[],talk=[],brow=[]
 const rearCenter=[255,253,254,262,259,254][id]
 const eyes=[33,263].map((p,i)=>{
   const q=points[i?362:133]
   return [(points[p][0]+q[0])/2,(points[p][1]+q[1])/2]
 })
 const lip=(points[13][1]+points[14][1])/2
 const bell=(x,y,w,h)=>exp(-((x/w)**2+(y/h)**2))
 function emit(x,y,z,u,v,bu,bv,amt,light,face=0,tx=u,ty=v,weight=0){
   xyz.push((x-base)*unit*widthScale[id]*1.17,.003+(last-y)*unit*.96,(z+9)*unit*1.1)
   uv.push((tileX+u)/1536,1-(tileY+v)/1024)
   scalp.push((tileX+bu)/1536,1-(tileY+bv)/1024,amt)
   cheek.push((tileX+tx)/1536,1-(tileY+ty)/1024,weight)
   rgb.push(light,light,light)
   const [ex,ey]=eyes[+(x>base)]
   const closing=face*bell(x-ex,0,31,1)*(1-step(9,28,abs(y-ey)))
   blink.push(0,(y-ey-1)*closing*unit*.96,.0008*closing)
   const round=face*bell(x-base,y-lip,77,52)
   const open=step(lip-10,lip+16,y)*face*bell(x-base,y-lip,78,105)
   talk.push((base-x)*unit*.18*round,-.009*open-.003*round,.004*round-.005*open)
   const up=bell(x-ex,y-ey+30,42,18)*face
   brow.push(0,.006*up,.001*up)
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
   const ridge=6*bell(x-points[1][0],y-points[1][1],19,24)
   return mix(shape,sum/(w+.00001)+ridge,k*.9)
 }
 const N=113,H=104
 for(let j=0;j<=H;j++){
   const h=j/H,y=mix(first,last,h),[left,right]=contour(id,y),r=(right-left)/2
   const center=(right+left)/2,seal=sqrt(step(0,.026,h)*(1-step(.976,1,h)))
   const cap=sqrt(max(0,1-(1-min(1,h/.37))**2)),jaw=step(.73,1,h)
   const inset=70*jaw-17*(1-cap)
   const front=(144-inset+9*step(.5,.8,h))*cap*sqrt(1-step(.9,1,h))
   const depth=202*cap*(1-step(.528,.951,h))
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
     const light=(1.06+.14*visible-.1*blend)*(1-.32*step(.77,1,h)*(1-visible))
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
 for(const [name,data,size] of [['position',xyz,3],['uv',uv,2],['scalp',scalp,3],['cheek',cheek,3],['color',rgb,3]])g.setAttribute(name,new T.Float32BufferAttribute(data,size))
 g.setIndex(idx);g.computeVertexNormals()
 g.morphTargetsRelative=true
 g.morphAttributes.position=[blink,talk,brow].map(list=>new T.Float32BufferAttribute(list,3))
 return g
}
export function sculptedHead(body,id){
 const head=new T.Group()
 body.add(head);head.position.y=[1.463,1.455,1.487,1.48,1.471,1.474][id]
 const face=new T.Mesh(cache[id]??=makeGeometry(id,pack.points[id]),skin)
 face.name='portrait'
 face.castShadow=face.receiveShadow=true
 head.add(face)
 const eyes=new T.Group(),mouth=new T.Group(),brows=new T.Group()
 head.add(eyes,mouth,brows)
 let hat
 if(id===2){
   hat=new T.Group();head.add(hat)
   const cloth=new T.MeshStandardMaterial({color:0x1c2422,roughness:1,side:T.DoubleSide})
   const top=new T.Mesh(new T.CylinderGeometry(.163,.195,.133,32),cloth)
   const brim=new T.Mesh(new T.CylinderGeometry(.194,.242,.056,32,1,true),cloth)
   top.position.y=.35;brim.position.y=.27
   hat.add(top,brim);hat.visible=false
 }
 return {head,eyes,mouth,brows,hat}
}
export function expression(head,blink,say=0,lift=0){
 if(!illustrated)return
 const morph=head.children[0].morphTargetInfluences
 morph[0]=blink;morph[1]=say;morph[2]=lift
}

function join(idx,start,i,j,n){
 if(!j||!i)return
 const c=start+j*n+i
 idx.push(c-n-1,c-1,c-n,c-n,c-1,c)
}
const clothing=[]
export function shadeSkin(mesh,id,arm=false){
 const g=mesh.geometry,{position,color}=g.attributes,uv=[]
 for(let i=0;i<position.count;i++){
   const x=position.getX(i),y=position.getY(i),f=position.getZ(i)
   if(arm){
     const shade=.97-.22*step(.23,.35,-y)*(1-step(.35,.39,-y))-.22*step(.5,.62,-y)
     color.setXYZ(i,shade,shade,shade)
     uv.push((id%3*512+252+x*743)/1536,1-(Math.floor(id/3)*512+451+27*sin(31*y+6*f))/1024)
     continue
   }
   const k=(.81-.48*step(1.429,1.515,y))*(1-.12*cos(x*55)*step(.01,.095,f))
   color.setXYZ(i,k,k,k)
   uv.push((id%3*512+251+x*688)/1536,1-(Math.floor(id/3)*512+mix(482,427,step(1.405,1.61,y)))/1024)
 }
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 mesh.material=clothing.neck??=new T.MeshStandardMaterial({map:rear,vertexColors:true,roughness:.96})
}
export function shadeCloth(mesh){
 const g=mesh.geometry,{position,color}=g.attributes,uv=[]
 for(let i=0;i<position.count;i++){
   const x=position.getX(i),y=position.getY(i),f=position.getZ(i)
   const k=3.25+.39*sin(82*y+9*x)*cos(f*17)
   color.setXYZ(i,color.getX(i)*k,color.getY(i)*k*1.48,color.getZ(i)*k*2.18)
   uv.push((1245+x*818+152*f)/1536,1-(338-y*319)/1024)
 }
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 mesh.material=clothing.pants??=new T.MeshStandardMaterial({map:weave,vertexColors:true,roughness:.99})
}
const patch=[[275,427,186,62],[46,293,19,151],[222,339,194,137],[255,373,214,106],[81,309,69,166],[243,461,206,31]]
// One continuous fleece or shirt, including the shoulders. The front panel,
// side and sleeves use different regions of the same cloth.
function garment(id,w,d,arm){
 const xyz=[],uv=[],rgb=[],idx=[]
 const [px,py,rx,ry]=patch[id],n=64
 const jacket=id===1||id===4
 const length=jacket?.474:id===2?.262:.208
 const r=id===0?.104:jacket?.093:.08
 const rows=arm?[
   [-length+.001,r*.7,r*.7,0,.52],[-length,r*.91,r*.95,0,.65],[-length+.01,r*1.04,r*1.04,0,.89],
   [-length+.023,r*1.02,r*1.05,0,.81],[-length*.69,r*1.04,r*1.08,0,.93],
   [-length*.52,r*1.05,r*1.06,0,.88],[-.083,r*1.15,r*1.26,0,1],
   [-.032,r*1.12,r*1.2,0,1],[.019,r*.96,r*1.03,0,.96],
   [.044,r*.64,r*.75,0,.96],[.054,r*.03,r*.03,0,.93]
 ]:[
   [.823,w*.78,d*.75,0,.62],[.841,w*.94,d*.934,0,.88],[.862,w*.968,d*.972,0,.97],
   [.884,w*.936,d*.934,.006,.88],[.924,w*.941,d*.98,.006,.96],[1.03,w*.974,d,.014,.99],
   [1.124,w*.963,d*.98,.012,1],[1.232,w*.99,d*.988,.007,1],
   [1.3,w,d*.952,.005,.99],[1.361,w*.989,d*.812,0,.98],[1.389,w*.88,d*.732,0,.97],
   [1.429,.142,.118,0,.88],[1.445,.113,.1,-.002,.7],[1.447,.076,.073,0,.44]
 ]
 const y0=rows[0][0],y1=rows.at(-1)[0]
 for(let j=0;j<rows.length;j++){
   const [y,wide,deep,offset,lum]=rows[j],t=(y-y0)/(y1-y0)
   for(let i=0;i<=n;i++){
     const a=PI*(2*i/n-1),s=sin(a),c=cos(a)
     const fold=.0043*sin(a*12+sin(7*t)+id)*sin(PI*t)+.0027*sin(21*a-t*3+id)
     const dx=s*(wide+fold),dz=c*(deep+fold)+offset
     xyz.push(dx,y+sin(a*4+id+3*t)*(arm?.003:.004*(1-step(.86,1,t))),dz)
     const f=1-step(-.23,.14,c)
     let u,v
     if(arm){
       u=px+rx*sin(a*.86)
       v=py+ry*(1-2*t)
     }else{
       const yTex=1-t
       const frontU=256+max(-244,min(244,s*245*(1.07-.37*step(.85,1,t))))
       const frontV=mix(id===3?17:id===4?60:52,494,yTex)
       u=mix(frontU,px+s*rx,f)
       v=mix(frontV,py+ry*(1-2*t),f)
     }
     uv.push((id%3*512+u)/1536,1-(Math.floor(id/3)*512+v)/1024)
     const k=lum*(1.01+fold*12)*(arm?.94:1)
     rgb.push(k,k,k)
     join(idx,0,i,j,n+1)
   }
 }
 const g=new T.BufferGeometry()
 for(const [key,data,size] of [['position',xyz,3],['uv',uv,2],['color',rgb,3]])g.setAttribute(key,new T.Float32BufferAttribute(data,size))
 // Garment rows run from bottom to top.
 g.setIndex(idx.reverse());g.computeVertexNormals()
 return g
}
export function dress(parent,id,w,d,arm=false){
 const key=id*2+Number(arm)
 const geometry=clothing[key]??=garment(id,w,d,arm)
 const material=clothing.material??=new T.MeshStandardMaterial({map:weave,vertexColors:true,roughness:.96})
 const m=new T.Mesh(geometry,material)
 m.castShadow=m.receiveShadow=true;parent.add(m)
}
