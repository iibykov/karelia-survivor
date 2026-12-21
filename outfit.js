import {attachHands} from './hands.js'
import {hasTrail,dress} from './atelier.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {sculptedHead,rear,weave} from './likeness.js'

const {sin,cos,PI,abs,max,min}=Math
const mix=T.MathUtils.lerp,step=(a,b,x)=>T.MathUtils.smoothstep(x,a,b)
const fabric=new T.MeshStandardMaterial({map:weave,vertexColors:true,roughness:.93})
const vestFabric=fabric.clone()
// The vest has an open neckline. Blend the same skin sample as on the
// arms into the exposed chest, using coordinates in the neutral pose.
vestFabric.onBeforeCompile=shader=>{
 shader.uniforms.neckMap={value:rear}
 shader.vertexShader='varying vec3 rest;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrest=position;')
 shader.fragmentShader='uniform sampler2D neckMap; varying vec3 rest;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
   vec4 shirt=texture2D(map,vMapUv);
   float center=1.-smoothstep(.056,.095,abs(rest.x));
   float exposed=smoothstep(1.47-.078*center*step(0.,rest.z),1.515-.047*center*step(0.,rest.z),rest.y);
   vec2 local=vec2(254.+rest.x*940.,451.-26.*sin((rest.y-1.49)*19.));
   vec4 neck=texture2D(neckMap,vec2(local.x/1536.,.5-local.y/1024.));
   diffuseColor*=mix(shirt,neck,exposed);
 `)
}
const skin=new T.MeshStandardMaterial({map:rear,vertexColors:true,roughness:.87})
const solid=new T.MeshStandardMaterial({vertexColors:true,roughness:.82})
const brass=0xc49853,rubber=0x293932,wool=0xded7c7
// Height, shoulder joint, chest, waist, hip, depth, neck and arm radius.
// Dimensions in metres, relative to a standing 1.79 m figure.
const builds=[
 [1.065,.233,.231,.218,.204,.163,.077,.071],
 [1.01,.213,.212,.194,.188,.145,.072,.064],
 [1.035,.188,.177,.153,.17,.118,.059,.055],
 [.99,.194,.182,.148,.166,.119,.062,.059],
 [.973,.204,.206,.187,.184,.141,.069,.061],
 [1.015,.207,.19,.16,.173,.129,.065,.062]
]
const pants=[0x39464d,0x4c503a,0x8b7b62,0x35465a,0x4b523e,0x5c604c]
const trim=[0xd8b064,0x313d30,0x695343,0xeee7d7,0x242930,0x232737]
const suits=[0xe0a627,0xd64431,0xb87149,0x68bbd6,0x1c655a,0x1c4166]
const trunks=[0x304657,0x435f94,0x89382d,0x263953,0x232e41,0xc16435]
const swatch=[[299,434,162,55],[45,289,20,157],[216,346,180,132],[252,391,178,98],[77,318,62,148],[253,462,172,26]]
function joint(parent,x=0,y=0,z=0,bone=false){
 const obj=bone?new T.Bone():new T.Group()
 parent.add(obj);obj.position.set(x,y,z)
 return obj
}
const shapes=new Map()
// Build each rigid section once. The world, conversation and trophy share
// geometry and materials, with independent joint transforms for each figure.
function section(parent,key,build,bend){
 if(!shapes.has(key)){
   const groups=new Map()
   function part(g,color,material=solid,uv){
     if(!groups.has(material))groups.set(material,[])
     const n=g.attributes.position.count
     if(color!=null){
       const rgb=new Float32Array(3*n),tint=new T.Color(color)
       for(let i=0;i<n;i++)tint.toArray(rgb,3*i)
       g.setAttribute('color',new T.BufferAttribute(rgb,3))
     }
     if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
     if(material===solid)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(n*2),2))
     groups.get(material).push(g)
   }
   function oval(x,y,z,w,h,d,color,angle=0){
     const g=new T.SphereGeometry(1,16,10)
     g.scale(w,h,d);g.rotateZ(angle);g.translate(x,y,z)
     part(g,color)
   }
   function pipe(points,r,color){
     const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
     part(new T.TubeGeometry(curve,points.length*3,r,8,false),color)
   }
   // Cross sections run bottom to top. A row is [y, radius X, radius Z,
   // centre Z, occlusion, centre X]. The sampler can drape cloth over it.
   function loft(rows,material,sample,n=32){
     const xyz=[],rgb=[],uv=[],idx=[]
     for(let j=0;j<rows.length;j++){
       const [y,w,d,z=0,k=1,x=0]=rows[j]
       for(let i=0;i<n;i++){
         const a=(i/n-.5)*2*PI,s=sin(a),c=cos(a)
         const v={x:x+w*s,y,z:z+d*c,a,c,s,k,u:0,v:0,j}
         const color=sample(v)
         xyz.push(v.x,v.y,v.z);uv.push(v.u,v.v)
         if(color?.isColor)rgb.push(color.r*v.k,color.g*v.k,color.b*v.k)
         else rgb.push(v.k,v.k,v.k)
         if(j){
           const b=n*(j-1),p=b+i,q=b+(i+1)%n
           idx.push(p,q,p+n,q,q+n,p+n)
         }
       }
     }
     const g=new T.BufferGeometry()
     g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
     g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
     g.setIndex(idx);g.computeVertexNormals()
     part(g,null,material,uv)
   }
   build({loft,oval,pipe})
   shapes.set(key,[...groups].map(([material,parts])=>{
     const g=mergeGeometries(parts)
     return [material,g]
   }))
 }
 for(const [mat,g] of shapes.get(key)){
   const flex=bend&&(mat!==solid||['boot','sleeve'].includes(bend.region))&&(bend.region!=='neck'||mat===skin||mat===vestFabric)
   const mesh=flex?new T.SkinnedMesh(g,mat):new T.Mesh(g,mat)
   if(g.morphAttributes.position)mesh.name='grip'
   mesh.castShadow=mesh.receiveShadow=true
   parent.add(mesh)
   if(flex){
     // Weights belong to the shared surface. The two bones and their bind
     // transforms belong to this particular actor in the scene.
     if(!g.attributes.skinWeight){
       const position=g.attributes.position,indices=[],weights=[]
       for(let i=0;i<position.count;i++){
         const y=position.getY(i)
         // Hold the waistband on the pelvis as the knee comes up.
         const t=bend.region==='hip'?step(-.185,-.036,y):
           bend.region==='boot'?step(.013,.161,y):
           bend.region==='neck'?step(1.508,1.602,y):step(-.068,.068,y)
         indices.push(0,1,0,0);weights.push(1-t,t,0,0)
       }
       g.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4))
       g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
     }
     bend.other.updateWorldMatrix(true,false)
     mesh.updateWorldMatrix(true,false)
     mesh.bind(new T.Skeleton([parent,bend.other]))
     mesh.frustumCulled=false
   }
 }
}
function tile(v,id,x,y){
 v.u=(id%3*512+x)/1536
 v.v=1-(Math.floor(id/3)*512+y)/1024
}
function skinUV(v,id,y){
 tile(v,id,253+v.s*78,451+27*sin(y*15+v.c*1.6))
}
function cloth(v,id,y){
 const [x,t,w,h]=swatch[id]
 tile(v,id,x+v.s*w,t+h*y)
}
function twill(v,color){
 tile(v,2,236+155*v.s,335+126*sin(v.y*14+.35*v.c))
 const tint=new T.Color(color)
 tint.r*=3.17;tint.g*=4.64;tint.b*=6.6
 return tint
}
function torso(parts,id,swim){
 const {loft,pipe,oval}=parts
 const [,shoulder,chest,waist,hip,depth,neck]=builds[id]
 const tee=swim?suits[id]:trim[id],jacket=!swim&&(id===1||id===4)
 const vest=!swim&&id===3
 // The throat slopes forwards into the jaw. The back of the neck grows
 // out of the trapezius, with darker skin below the jaw and at the seam.
 const radius=neck*1.18
 const seam=c=>1.508-.048*max(0,c)**1.56
 const throat=[[-.025,1,1,0,.45],[0,1.015,1.01,0,.66],
  [.02,.919,.919,0,.91],[.039,.84,.859,0,.78],[.056,.814,.87,0,.61],
  [.076,.8,.88,0,.47],[.093,.8,.897,0,.44],[.148,.89,.933,0,.39],[.176,.73,.77,0,.33]]
 function neckPoint(v){
   const tendon=cos(7*v.a-9*v.y)
   const f=step(0,.134,v.y)
   const k=step(0,.03,v.y)
   v.x*=radius*(1+.024*tendon*k)*(1-.19*step(.044,.145,v.y))
   v.z=v.z*radius*(1-.18*step(.04,.137,v.y))+.002*tendon*k
   v.y+=mix(seam(v.c),1.479,f)
   const jaw=step(1.463,1.528,v.y)*step(-.35,.72,v.c)
   v.k*=(1+.14*tendon)*(.91-.56*jaw)
   if(vest)tile(v,id,258+v.s*78,31+39*step(1.472,1.59,v.y))
   else tile(v,id,255+v.s*83,483-58*step(1.43,1.603,v.y))
 }
 if(!vest)loft(throat,skin,neckPoint,64)
 const belly=id<2||id===4?.021:.008
 const rows=[
 [.862,hip*.94,depth*.89,0,.56],[.872,hip*1.09,depth*1.04,.003,.86],
 [.89,hip*1.109,depth*1.069,.004,.99],[.913,hip*1.067,depth*1.037,.007,.88],
 [.94,hip*1.041,depth*.968,.009,.98],[.989,waist*1.04,depth*.965,belly,.96],
 [1.016,waist*1.015,depth*.95,belly,.91],[1.063,waist,depth*.973,belly,1],
 [1.121,mix(waist,chest,.21),depth*.962,belly,.96],
 [1.19,mix(waist,chest,.58),depth*.98,.012,1],[1.253,chest*.98,depth,.008,1],
 [1.305,chest,depth*.987,.005,.99],[1.351,chest*.988,depth*.943,.002,1],
 [1.393,shoulder*1.02,depth*.9,-.002,1],[1.439,shoulder*1.018,depth*.83,-.003,1],
 [1.459,shoulder*.957,depth*.77,-.002,.99],[1.481,shoulder*.775,depth*.728,-.002,.98],
 [1.496,radius*1.43,radius*1.18,0,.98],[1.506,radius*1.155,radius*1.08,0,.91],
 [1.508,radius,radius,0,.76]
 ]
 // The open neckline exposes skin from the collarbones to the jaw.
 // Share both vertices and normals across that boundary.
 const neckline=rows.length
 if(vest)rows.push(...throat.slice(2))
 loft(rows,swim?solid:vest?vestFabric:fabric,v=>{
   if(v.j>=neckline)return neckPoint(v)
   const t=min(1,max(0,(v.y-.869)/.635))
   const front=max(0,v.c)
   const slack=(1-step(.67,.98,t))*(.32+.68*abs(v.s))
   const fold=slack*(.0038*sin(12*v.a+5*t+id)+.0023*cos(21*v.a-7*t)+.004*sin(39*t+sin(7*v.a)))
   v.x+=fold*v.s;v.z+=fold*v.c
   v.y+=.007*sin(v.a*4+t*4+id)*slack-.048*front**1.56*step(.855,1,t)
   v.k*=(1+fold*13)*(1-.24*step(.81,.985,t)*front)*(1-.23*step(.78,.97,abs(v.s))*step(.45,.7,t))
   if(!swim){
     const hem=1-step(.045,.275,t)
     v.x*=1+.046*hem;v.z*=1+.122*hem
     v.y-=.021*hem
   }
   if(swim){
     v.x*=1-.14*(1-step(.02,.24,t));v.z*=1-.16*(1-step(.02,.24,t))
     return new T.Color(tee)
   }
   const [px,py,rx,ry]=swatch[id]
   const back=1-step(-.13,.19,v.c)
   const upper=vest?step(.915,1,t):0
   let u=256+max(-244,min(244,v.s*248*(1.015-.42*step(.831,1,t)-.21*upper)))
   const b=max(0,1-t)
   let texY=mix(vest?5:id===4?79:76,494,b)
   if(vest){
     u=mix(u,258+v.s*78,step(.969,1,t)*front)
     v.k*=1+.07*upper*front
     texY=mix(texY,31,upper*step(.44,.9,v.c))
     if(v.j===neckline-1)return tile(v,id,258+v.s*78,31)
   }
   tile(v,id,mix(u,px+rx*v.s,back),mix(texY,py+ry*(2*b-1),back))
 },64)
 // Raised rib knit and a separate, open, folded stand collar on jackets.
 if(!vest){
   loft([[-.014,1.32,1.18,0,.88],[-.009,1.299,1.17,0,.95],
      [.002,1.12,1.1,0,1.05],[.006,1.05,1.05,0,1.14],
      [.007,1.02,1.02,0,.93],[.005,.96,.96,0,.59],
      [-.003,.94,.94,0,.48]],solid,v=>{
     v.y+=seam(v.c)
     v.x*=radius;v.z*=radius
     v.k*=(1+.078*cos(v.a*38))*(1-.23*max(0,v.c))
     return new T.Color(jacket?(id===4?0x736d42:0x242428):tee)
   },96)
 }
 if(jacket){
   loft([[1.426,.154,.118,0,.72],[1.45,.144,.123,0,.95],[1.499,.127,.106,0,.92],
    [1.514,.128,.108,0,1.18],[1.517,.121,.103,0,1.12],[1.508,.114,.096,0,.61],
    [1.46,.096,.086,0,.49]],fabric,v=>{
     const tip=step(.21,.88,v.c)
     v.y+=.028-tip*.128
     v.z+=tip*.027-step(.62,.85,v.c)*.076
     v.k*=1-step(.68,.86,v.c)*.52
     cloth(v,id,1-v.j*.31)
   },56)
 }
 if(id===5&&!swim){
   for(const s of [-1,1]){
     const strap=[[s*.164,.994,-.093],[s*.158,1.14,.097],[s*.153,1.31,.102],[s*.159,1.438,.074],[s*.147,1.484,-.012],[s*.143,1.41,-.112],[s*.136,1.28,-.163]]
     pipe(strap,.018,0x433830)
     pipe(strap.map(([x,y,z])=>[x,y+.006,z+.008]),.012,0x735844)
     oval(s*.157,1.265,.113,.021,.022,.01,0x252d2a)
   }
   loft([[.936,.117,.075,-.153,.63],[.964,.169,.101,-.157,.88],[1.01,.185,.109,-.158],
     [1.29,.179,.104,-.158],[1.36,.157,.088,-.146],[1.395,.078,.054,-.138],[1.4,.001,.001,-.137]],fabric,v=>twill(v,0x985032))
   oval(0,1.09,-.248,.15,.117,.045,0x744434)
   pipe([[-.128,1.132,-.258],[0,1.149,-.29],[.128,1.132,-.258]],.005,0x352d23)
 }
}
function armParts({loft},id,s,swim){
 const r=builds[id][7],vest=!swim&&id===3,jacket=!swim&&(id===1||id===4)
 const end=id===2?-.235:-.201
 if(vest||jacket)return
 const l=-end
 loft([[end+.003,r*.79,r*.78,0,.48],[end,r*1.086,r*1.13,0,.72],
   [end+.006,r*1.108,r*1.15,0,1.08],[end+.017,r*1.11,r*1.14,0,.93],
   [end+.022,r*1.095,r*1.128,0,.82],[end+.036,r*1.16,r*1.166,0,1.01],
   [-l*.64,r*1.09,r*1.15,0,.95],[-l*.52,r*1.135,r*1.21,0,.98],
   [-.076,r*1.19,r*1.203],[-.039,r*1.24,r*1.29],[0,r*1.213,r*1.22],
   [.028,r*1.116,r*1.115,0,1,-s*.005],[.049,r*.945,r*.94,0,1,-s*.013],
   [.067,r*.63,r*.66,0,.99,-s*.025],[.074,r*.34,r*.42,0,.91,-s*.04],
   [.078,0,0,0,.84,-s*.058]],swim?solid:fabric,v=>{
     const t=(v.y-end)/(.078-end)
     const f=(.0031*sin(v.a*7+3*t)+.0023*cos(v.a*12-3*t))*sin(t*PI)
     v.x+=f*v.s;v.z+=f*v.c
     v.y+=.008*s*v.s-.005*sin(4*v.a)*sin(t*PI)
     v.k*=(1+f*21)*(1-.28*max(0,-v.s*s))
     if(swim)return new T.Color(suits[id])
     cloth(v,id,1-2*t)
   })
}
function forearm({loft,oval,pipe},id,s,swim){
 const r=builds[id][7],jacket=!swim&&(id===1||id===4)
 if(jacket){
   loft([[-.278,.036,.035,0,.54],[-.275,.047,.046,0,.9],[-.244,.049,.048,0,.94],
     [-.237,.049,.048,0,.64],[-.231,.059,.054,0,.84],[-.215,.06,.062],
     [-.174,.062,.059],[-.121,.066,.071],[-.1,.063,.071,0,.84],[-.084,.07,.077],
     [-.052,.066,.067,0,.77],[-.026,.073,.079],[0,.068,.074],[.02,.076,.082],
     [.041,.072,.077,0,.87],[.069,.074,.08],[.084,.071,.074,0,.81],
     [.102,.078,.084],[.148,.076,.078],[.203,.072,.078],[.245,.074,.079],
     [.287,.079,.084],[.313,.08,.08],[.345,.071,.071,0,1,-s*.005],
     [.367,.058,.058,0,1,-s*.013],[.382,.039,.042,0,.98,-s*.024],[.391,0,0,0,.93,-s*.041]],fabric,v=>{
       const f=.0028*sin(9*v.a+21*v.y)+.0017*cos(6*v.a-18*v.y)
       v.x+=f*v.s;v.z+=f*v.c;v.k*=(1+f*24)*(1-.29*max(0,-v.s*s))
       cloth(v,id,.97-2.94*(v.y+.278))
     })
 }else{
   const vest=id===3&&!swim
   const rows=[[-.293,.029,.035,0,.7],[-.26,.032,.039],[-.205,.035,.043],[-.156,r*.705,r*.773,.004],
      [-.103,r*.837,r*.921,.006],[-.073,r*.882,r*.919,.005],
      [-.043,r*.829,r*.878,.001,.98],[-.017,r*.785,r*.832,-.003,.94],
      [0,r*.764,r*.812,-.006,.88],[.017,r*.74,r*.79,-.004,.86],
      [.043,r*.775,r*.84,0,.95],[.073,r*.819,r*.901,.003,.98],
      [.104,r*.918,r*.981,.005],[.136,r*.953,r*1.048,.006],
      [.18,r*.97,r*1.063,.004],[.214,r*.934,r*1.04],[.241,r*1.03,r*1.095],
      [.285,r*1.135,r*1.15],[.327,r*1.009,r*1.06],[.358,r*.77,r*.809],
      [.371,r*.475,r*.528],[.376,0,0]]
   loft(rows,skin,v=>{
     if(!vest){
       const edge=id===2?.078:.112
       const k=step(edge-.008,edge+.025,v.y)
       v.x*=1-k*.49;v.z*=1-k*.49
       v.k*=1-.42*step(edge-.047,edge+.005,v.y)
     }
     v.k*=.93-.21*max(0,-s*v.s)
     skinUV(v,id,v.y+.12)
   })
 }
 if(s===-1&&!swim){
   const metal=id===0?brass:0x202c2e,radius=jacket?.051:.038
   loft([[-.28,radius,radius+.005],[-.252,radius+.002,radius+.007]],solid,()=>new T.Color(metal))
   oval(-radius,-.266,0,.011,.027,.027,metal)
   oval(-radius-.008,-.266,0,.005,.022,.022,0x1f292a)
   pipe([[-radius-.013,-.254,.007],[-radius-.014,-.266,0],[-radius-.013,-.265,-.016]],.0015,wool)
 }
}
function leg({loft},id,s,swim){
 const r=builds[id][4]*.515
 if(swim){
   loft([[-.479,0,0],[-.437,.062,.069],[-.36,.067,.078],[-.27,.071,.082],[-.209,.056,.073]],skin,v=>skinUV(v,id,v.y))
   loft([[-.266,r*(id===1?1.32:1),.115],[-.248,r*(id===1?1.36:1.08),.115],[-.22,r*(id===1?1.31:1.06),.114],[-.064,r*1.14,.122],[.062,r*.96,.116],[.088,0,0]],solid,v=>new T.Color(v.j===0||id===1&&v.j===2?wool:trunks[id]))
   return
 }
 loft([[-.494,0,0],[-.477,.051,.056,.005,.81],[-.443,.067,.077,.009,.94],
   [-.398,.07,.077,.008,.88],[-.379,.076,.083,.002,.96],[-.367,.068,.076,.002,.71],
   [-.344,.078,.084,0,1.07],[-.298,r*.859,.089],[-.214,r*.97,.099],
   [-.133,r*1.03,.115],[-.076,r*1.05,.121,-.006,.9],[.016,r*.922,.097,-.006,.75],
   [.064,r*.731,.082,-.006,.72],[.096,0,0]],fabric,v=>{
     const f=.004*sin(6*v.a-20*v.y)+.002*sin(11*v.a+21*v.y)
     v.x+=v.s*f;v.z+=v.c*f;v.k*=(1+f*15)*(1-.22*max(0,-v.s*s))
     const belt=step(-.116,-.036,v.y)
     v.x*=1-.077*belt;v.z*=1-.14*belt
     return twill(v,pants[id])
   })
 loft([[-.29,.012,.064,0,.68,s*r*.84],[-.276,.019,.079,0,.95,s*r*.858],
   [-.161,.018,.079,0,.87,s*r*.938],[-.154,.02,.082,0,.63,s*r*.943],
   [-.148,.023,.084,0,.93,s*r*.951],[-.115,.019,.082,0,.96,s*r*.956],
   [-.109,.011,.077,0,.7,s*r*.958]],fabric,v=>twill(v,pants[id]),20)
}
function shin({loft,oval},id,swim){
 if(swim){
   loft([[-.382,.039,.048],[-.276,.044,.049],[-.153,.063,.068,-.017],[-.107,.066,.074,-.019],[0,.057,.061],[.044,0,0]],skin,v=>skinUV(v,id,v.y))
   oval(0,-.394,.062,.057,.044,.122,0xba7c59)
   return
 }
 loft([[-.204,.056,.067],[-.121,.068,.081,-.009],[-.086,.072,.088,-.005],
    [-.064,.065,.076,0,.87],[-.046,.072,.078],[.017,.066,.075],[.061,.048,.052]],fabric,v=>twill(v,pants[id]))
}
function boot({loft,pipe},id){
 const shade=[0x41493a,0x28362e,0x4d5642,0x34483e,0x252f30,0x38483a][id]
 loft([[-.454,.061,.137,.057,.7],[-.449,.067,.142,.058,.9],[-.434,.068,.144,.059],
   [-.427,.068,.145,.059],[-.425,.065,.139,.058],[-.408,.065,.139,.058],
   [-.389,.062,.131,.054],[-.372,.06,.1,.036],[-.348,.058,.075,.011],
   [-.312,.056,.067,0,.85],[-.295,.061,.072],[-.252,.064,.076,-.006],
   [-.203,.071,.085,-.009],[-.143,.077,.089,-.007],[-.119,.08,.094,-.004],
   [-.115,.083,.096,-.004],[-.095,.084,.096,-.004],[-.091,.081,.094,-.004],
   [-.091,.062,.074,-.004]],solid,v=>{
     v.x*=1+.068*step(-.32,-.13,v.y)
     v.y+=.365
     v.x*=1+.11*v.c
     const fold=.0038*sin(5*v.a+v.y*53)*step(.014,.075,v.y)
     v.x+=fold*v.s;v.z+=fold*v.c
     v.k*=.83+fold*28+.18*sin(2*v.a)+.21*step(.14,.28,v.y)
     if(v.j<2)v.y+=.003*cos(v.a*20)
     return new T.Color(v.j<4?0x182221:v.j>14?0x68725d:shade)
   },40)
 for(const s of [-1,1]){
   pipe([[s*.06,.042,0],[s*.066,.112,-.006],[s*.073,.184,-.007],[s*.081,.25,-.004]],.0025,0x263128)
 }
 for(let i=0;i<3;i++)pipe([[-.059,-.046+i*.007,.112],[-.04,-.028+i*.006,.151],[0,-.019+i*.006,.163],[.04,-.028+i*.006,.151],[.059,-.046+i*.007,.112]],.0024,0x192323)
}
export function outdoorActor(parent,id,swim=false){
 const [height,shoulder,,,hip,depth]=builds[id]
 const root=joint(parent),body=joint(root,0,0,0,true),spine=joint(body,0,.948)
 const chest=joint(spine,0,-.948,0,true)
 const face=sculptedHead(chest,id)
 root.scale.setScalar(height*(swim?.91:1))
 const feet=[],hands=[],elbows=[],knees=[],ankles=[]
 const key=id+(swim?'water':'trail')
 const trail=id===0&&!swim&&hasTrail
 if(!trail)section(chest,key,p=>torso(p,id,swim),{region:'neck',other:face.head})
 if(!trail)section(body,key+'waist',({loft})=>{
   loft([[.782,.103,.08,0,.6],[.817,hip*.84,.107,-.01,.76],[.855,hip,.117,-.011,.86],
     [.901,hip,depth*.84,-.006,.88],[.943,hip*.89,.102,0,.81]],
     swim?solid:fabric,v=>swim?new T.Color(trunks[id]):twill(v,pants[id]))
 })
 for(const s of [-1,1]){
   const arm=joint(chest,s*shoulder,1.401,-.009,true)
   const elbow=joint(arm,0,-.313,0,true)
   const legRoot=joint(body,s*hip*.499,.889,0,true)
   const knee=joint(legRoot,0,-.435,0,true)
   if(!swim){
     const ankle=joint(knee,0,-.365,0,true)
     ankles.push(ankle)
     if(!trail)section(ankle,key+'boot',p=>boot(p,id),{region:'boot',other:knee})
   }
   hands.push(arm);elbows.push(elbow);feet.push(legRoot);knees.push(knee)
   if(trail)continue
   section(arm,key+'arm'+s,p=>armParts(p,id,s,swim))
   section(elbow,key+'forearm'+s,p=>forearm(p,id,s,swim),{region:'arm',other:arm})
   section(legRoot,key+'leg'+s,p=>leg(p,id,s,swim),swim?null:{region:'hip',other:body})
   section(knee,key+'shin',p=>shin(p,id,swim))
 }
 root.userData={feet,hands,elbows,body,spine,knees,ankles,...face,id}
 if(trail)dress(root,()=>attachHands(root,rear))
 else attachHands(root,rear)
 if(!swim){layers(root);return root}
 body.position.y=-1.05
 return {id,root,...face,arms:hands.map((arm,i)=>({arm,elbow:elbows[i]})),legs:feet.map((hip,i)=>({hip,knee:knees[i]}))}
}

// Separate outer shells keep the original shirt and body rig intact.
const shell=[0x30435a,0x405039,0xb86528,0x386887,0x48494c,0x64705a]
function layers(root){
 const {id,head,elbows}=root.userData
 const [,shoulder,chest,waist,hip,depth]=builds[id]
 const sets=[[],[]]
 for(const [j,wet] of [false,true].entries()){
   const coat=new T.Color(wet?shell[id]:suits[id]),band=new T.Color(wet?0x222930:0x282e2d)
   const part=(parent,key,build,bend)=>{
     const from=parent.children.length
     section(parent,'layer'+id+j+key,build,bend)
     for(const m of parent.children.slice(from)){sets[j].push(m);m.visible=false}
   }
   part(head.parent,'body',({loft,pipe,oval})=>{
     const h=wet?.852:.978
     const profile=[[h,waist+.046,depth+.071],[h+.024,waist+.055,depth+.074],[1.09,waist+.05,depth+.071],[1.25,chest+.036,depth+.045],[1.39,shoulder+.035,depth+.035],[1.454,shoulder+.014,depth+.001],[1.487,.143,.122],[1.504,.115,.109]]
     const curve=y=>{
       const k=profile.findIndex(p=>p[0]>=y)
       if(k<=0)return profile[k<0?profile.length-1:0].slice(1)
       const a=profile[k-1],b=profile[k],f=(y-a[0])/(b[0]-a[0])
       return [mix(a[1],b[1],f),mix(a[2],b[2],f)]
     }
     loft(Array.from({length:61},(_,i)=>{const y=mix(h,1.504,i/60);return [y,...curve(y)]}),solid,v=>{
       const seam=sin(39*v.y+1.6*v.s+id),fold=wet?.004*cos(12*v.a+v.y*8)+.002*seam:.006*seam
       v.z+=fold*v.c;v.x+=fold*v.s
       v.k*=.94+fold*17-.31*step(1.47,1.54,v.y)
       return v.j<2||v.j>57||(!wet&&abs(v.y-1.11)<.024)?band:!wet&&abs(v.y-1.35)<.012?new T.Color(wool):coat
     },56)
     pipe(profile.map(([y,,d])=>[0,y,d+.008]),.008,0x202121)
     for(const s of [-1,1]){
       oval(s*.105,1.197,depth+.04,.074,.078,.019,wet?shell[id]:suits[id])
       pipe([[s*.04,1.243,depth+.048],[s*.158,1.247,depth+.055]],.006,0x21211e)
       if(wet)oval(s*.069,1.42,-.128,.104,.09,.078,shell[id])
     }
     oval(0,1.413,depth+.029,.01,.024,.009,brass)
   })
   if(wet)for(const [i,arm] of elbows.entries()){
     part(arm,i,({loft})=>{
       loft(Array.from({length:52},(_,k)=>{
         const y=mix(-.273,.404,k/51)
         const r=(.061+.033*step(-.26,.27,y)+.01*step(-.19,-.03,y)+.005*sin(k*1.72))*Math.sqrt(1-step(.317,.404,y))
         return [y,r,r*1.06,0,.91+.08*sin(k*1.72)]
       }),solid,v=>{v.x+=.005*sin(v.a*6+v.y*13);return v.j<3||v.j>34&&v.j<39?band:coat})
     },{region:'sleeve',other:arm.parent})
   }
 }
 root.userData.layers=sets
}
export function outerwear(r,style){
 if(!r.layers)return
 if(r.id===0)for(const key of ['sweater','cuffs']){const cloth=r.body.getObjectByName(key);if(cloth)cloth.visible=!style}
 r.layers.forEach((list,j)=>{for(const m of list)m.visible=style===j+1})
}
