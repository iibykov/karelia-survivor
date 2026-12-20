import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const {sin,cos,PI}=Math
const paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.84})
const group=parent=>{const g=new T.Group();parent.add(g);return g}
const wool=0xe9dfc6,ink=0x202931,brass=0xc4a36a
// Each piece rotates around its own joint. Merge its surfaces only once.
function sculpt(parent){
 const pieces=[]
 function add(g,color){
   const c=new T.Color(color),n=g.attributes.position.count,colors=new Float32Array(3*n)
   for(let i=0;i<n;i++)c.toArray(colors,3*i)
   g.setAttribute('color',new T.BufferAttribute(colors,3))
   g.deleteAttribute('uv');pieces.push(g)
 }
 function oval(x,y,z,w,h,d,c,roll=0,pitch=0){
   const g=new T.SphereGeometry(1,w>.09?18:10,w>.09?12:7)
   g.scale(w,h,d);g.rotateZ(roll);g.rotateX(pitch);g.translate(x,y,z);add(g,c)
 }
 function band(points,r,c){
   const line=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)))
   add(new T.TubeGeometry(line,points.length*2,r,6,false),c)
 }
 // Horizontal cross sections. Rows specify height, half-width, depth, then forward offset.
 function form(rows,color,n=24){
   const xyz=[],indices=[]
   rows.forEach(([y,w,d,z=0],j)=>{
     for(let i=0;i<n;i++){
       const a=PI*2*i/n
       xyz.push(w*sin(a),y,z+d*cos(a))
       if(!j)continue
       const p=(j-1)*n+i,q=(j-1)*n+(i+1)%n
       indices.push(p,q,p+n,q,q+n,p+n)
     }
   })
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setIndex(indices);g.computeVertexNormals()
   add(g,color)
 }
 function finish(){
   const mesh=new T.Mesh(mergeGeometries(pieces),paint)
   mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh)
   return mesh
 }
 return {oval,band,form,finish}
}
const look=[
 // skin, hair, shirt, trousers, torso width, depth, stature, head width
 [0xe8a27a,0x48322a,0xefd77b,0x364950,.353,.27,1.05,1.08],
 [0xe29b70,0x68351e,0x283930,0x4b503d,.31,.234,1.01,1],
 [0xf1b688,0x65391f,0x8b7464,0x82755a,.248,.17,1.035,.89],
 [0xf2bc93,0x97633e,0x86bace,0x324652,.263,.176,.99,.94],
 [0xe4aa83,0x302929,0x193d39,0x504f42,.303,.224,.973,1.01],
 [0xe5a77f,0x644631,0x203142,0x575941,.28,.198,1.015,.97]
]
function face(body,id){
 const [skin,hair,,,,,,width]=look[id],head=group(body)
 head.position.y=1.447;head.scale.set(width,id===2?1.03:1,1)
 const {oval,form,band,finish}=sculpt(head)
 const jaw=[.163,.145,.116,.122,.151,.142][id]
 const beard=id===0||id===1, chin=id===1?-.076:.001
 form([[.014,.02,.055,.086],[.033,jaw*.8,.12,.06],[.093,jaw,.161,.035],
       [.171,.194,.199,.013],[.245,.203,.208,0],[.332,.204,.201,-.01],[.416,.172,.165,-.025],
       [.46,.115,.118,-.026],[.482,.001,.001,-.03]],skin)
 if(beard){
   form([[chin,.01,.03,.095],[chin+.025,jaw*.78,.098,.099],[.051,.174,.159,.059],
     [.104,.189,.179,.033],[.158,.195,.19,.008],[.2,.19,.173,-.012]],hair)
   for(let i=-6;i<=6;i++){
     const a=i*.19
     oval(.153*sin(a),chin+.053+.049*(1-cos(a)),.067+.11*cos(a),.036,.049+.006*sin(i*8),.04,
       new T.Color(hair).multiplyScalar(.82+.21*cos(i*3)),a*.43)
   }
 }else if(id!==2){
   // Warm shadow of stubble under the jaw.
   const stubble=new T.Color(skin).lerp(new T.Color(hair),id===3?.17:.38)
   form([[.011,.012,.05,.083],[.028,jaw*.82,.12,.063],[.091,jaw+.005,.167,.04],[.128,.175,.184,.023],[.157,.19,.19,.014],[.174,.19,.189,.009]],stubble)
 }
 const eyes=group(head);eyes.position.y=.226
 const eye=sculpt(eyes)
 for(const s of [-1,1]){
   oval(s*.196,.194,-.006,.043,.071,.034,skin,-s*.13)
   oval(s*.217,.195,.017,.016,.041,.013,0xc37861)
   const x=s*(id===2?.074:.079),h=[.023,.024,.021,.029,.019,.025][id]
   eye.oval(x,0,.194,.045,h,.022,0xffefd9)
   eye.oval(x-.003,.001,.213,.019,h*.92,.009,id===3||id===5?0x4c6866:0x62412d)
   eye.oval(x-.003,.001,.219,.011,.015,.006,0x241d1c)
   eye.oval(x-.009,.008,.224,.005,.005,.003,0xffffff)
   eye.band([[x-s*.044,.001,.205],[x,.004+h,.206],[x+s*.043,.004,.18]],.004,hair)
   band([[x-s*.048,.272+(s===1&&id===0?.016:0),.203],[x,.288+(s===1&&id===0?.018:0),.195],[x+s*.058,.274,.149]],id===0||id===5?.014:.011,hair)
   if(id===4||id===5)band([[s*.119,.199,.177],[s*.14,.201,.154],[s*.15,.207,.142]],.003,0xc58867)
   if(beard)oval(s*.169,.181,.088,.028,.083,.05,hair,-s*.27)
 }
 eye.finish()
 const nose=[.039,.041,.031,.032,.036,.035][id]
 oval(0,.204,.205,.026,.057,.024,skin,0,-.24)
 oval(0,.17,.23,nose,.031,id===2?.051:.038,0xe29a73)
 for(const s of [-1,1])oval(.022*s,.155,.245,.009,.004,.007,0x985442)
 const smile=[.083,.081,.099,.063,.095,.073][id],z=beard?.226:.211
 if(beard)oval(0,.101,.21,.091,.044,.017,0xd9906b)
 const lip=[[ -smile,.116,z-.02],[-smile*.56,.097,z],[0,.092,z+.004],[smile*.63,.099,z],[smile,.121,z-.02]]
 band(lip,.008,0x6a342a)
 if(id===2||id===4){
   oval(0,.103,z-.001,.068,.018,.011,0x753a2c,.02)
   oval(0,.11,z+.005,.055,.009,.008,0xfff0da,.015)
 }
 if(beard)for(const s of [-1,1]){
   oval(s*.049,.135,.221,.059,.02,.02,hair,-s*.23)
   oval(s*.095,.114,.204,.02,.035,.021,hair,s*.3)
 }
 // Different hairlines, side parts, curls and hats survive the chase camera.
 oval(0,.344,-.048,.218,.173,.206,hair)
 oval(0,.257,-.117,.197,.167,.122,hair)
 for(const s of [-1,1]){
   oval(s*.18,.309,-.009,.033,.091,.116,hair)
   if(id===0||id===4)oval(s*.192,.295,.052,.016,.056,.055,0x74645b)
 }
 if(id===2){
   for(let i=0;i<17;i++){
     const a=i*PI*2/17
     oval(.187*sin(a),.351-.082*(1-cos(a))+.012*sin(9*a),.174*cos(a),.04,.037,.039,i%3?hair:0x804728)
   }
   form([[.322,.224,.231],[.35,.244,.248],[.483,.219,.22],[.512,.197,.2],[.516,.002,.002]],0x20282a)
   form([[.286,.303,.308],[.304,.302,.309],[.37,.234,.239],[.376,.223,.227]],0x2d3536)
   form([[.373,.238,.243],[.39,.237,.239]],0x4a5150)
   oval(0,.431,.234,.045,.04,.008,wool)
   oval(0,.431,.241,.031,.029,.006,0x335559)
 }else{
   const sweep=[.04,-.26,0,.29,-.06,.39][id]
   for(let j=-4;j<=4;j++){
     const x=j*.039,u=Math.abs(j)/4
     oval(x,.424-.042*u+(id===3?.031:0)+.017*sin(11*j+id),.131-.07*u*u,
        .066,.062+(id===5?.028:0),.079,hair,sweep-.32*j/4)
   }
   if(id===5||id===1)oval(-.058,.384,.168,.139,.054,.054,hair,.32)
   if(id===0){
     for(const s of [-1,1]){
       oval(s*.09,.449,.201,.081,.051,.015,ink,s*.09)
       oval(s*.09,.45,.214,.067,.039,.008,0x3c545c,s*.09)
       band([[s*.16,.45,.201],[s*.212,.43,.09],[s*.204,.375,-.056]],.008,ink)
     }
     band([[-.03,.453,.211],[0,.464,.214],[.03,.453,.211]],.008,ink)
   }
 }
 finish()
 return {head,eyes}
}
export function makeActor(scene,id){
 const [skin,,shirt,pants,w,d,height]=look[id]
 const root=group(scene),body=group(root),feet=[],hands=[],knees=[]
 root.scale.setScalar(height)
 const {head,eyes}=face(body,id)
 const {oval,band,form,finish}=sculpt(body)
 const jacket=id===1||id===4
 form([[.746,.13,.106],[.81,w*.86,d*.86],[.938,w*.85,d*.82]],pants)
 oval(0,1.437,0,.112,.156,.118,skin)
 form([[.829,w*.69,d*.64],[.843,w*.96,d*.94],[.878,w*.99,d],[.901,w*.95,d*.97],
       [1.052,w,d,.016],[1.235,w*.99,d],[1.36,w,.83*d],[1.399,w*.89,d*.72],[1.441,.127,.123],[1.446,.089,.092]],shirt)
 const trim=new T.Color(shirt).multiplyScalar(.7)
 form([[.85,w*.979,d*.968],[.865,w*.99,d*.991]],trim)
 if(jacket){
   const tee=id===4?0x9baf47:0x9b3631
   form([[.88,.13,.032,d-.015],[1.07,.132,.039,d-.005],[1.26,.135,.034,d-.018],[1.417,.114,.037,.11]],tee)
   for(const s of [-1,1]){
     band([[s*.093,.875,d],[s*.105,1.06,d+.018],[s*.115,1.25,d],[s*.108,1.423,.121]],.012,ink)
     band([[s*.09,1.345,.173],[s*.142,1.485,.073],[s*.14,1.48,-.114],[0,1.46,-.135]],.042,shirt)
     band([[s*w*.86,.981,d*.54],[s*w*.6,1.091,d*.89]],.01,ink)
   }
   if(id===1){
     oval(.173,1.27,.204,.054,.041,.018,0xbc342a,0,.09)
     band([[.132,1.27,.219],[.175,1.298,.224],[.206,1.27,.221],[.175,1.24,.224],[.132,1.27,.219]],.007,wool)
   }
 }else if(id===3){
   form([[1.164,.002,.013,.185],[1.3,.069,.061,.123],[1.43,.123,.114,.019],[1.448,.095,.105,0]],skin)
   for(const s of [-1,1])band([[s*.128,1.426,.095],[s*.075,1.3,.166],[0,1.154,.197]],.015,wool)
 }else{
   form([[1.416,.154,.147],[1.446,.132,.13],[1.448,.11,.113]],trim)
 }
 if(id===0){
   // A little bear balancing on a surfboard, and a sweatshirt tied over the shoulders.
   oval(0,1.126,d+.018,.136,.013,.021,0x317c8e,.06)
   oval(0,1.203,d+.006,.048,.077,.023,0x6a4830,.37)
   oval(-.035,1.274,d,.036,.034,.027,0x65402b)
   for(const s of [-1,1]){
     oval(-.035+s*.024,1.299,d,.013,.014,.017,0x50321d)
     band([[s*.257,1.356,-.145],[s*.209,1.425,-.029],[s*.192,1.388,.176],[.141,1.32,.233]],.046,0x9ba5a0)
   }
   oval(0,1.269,-.201,.299,.186,.08,0x939e9b)
   band([[.148,1.328,.236],[.207,1.188,.24],[.201,1.046,.261]],.047,0x9ba5a0)
   oval(.155,1.317,.241,.077,.058,.056,0xadb4aa)
 }
 if(id===5){
   // Collegiate lettering and a canvas day pack.
   for(const s of [-1,1]){
     band([[s*.042,1.122,d+.021],[s*.042,1.293,d+.008]],.019,wool)
     band([[s*.071,1.285,d+.009],[s*.017,1.285,d+.009]],.011,wool)
     band([[s*.071,1.128,d+.021],[s*.017,1.128,d+.021]],.011,wool)
     band([[s*.166,1.019,-.128],[s*.199,1.139,.149],[s*.187,1.363,.143],[s*.17,1.428,0],[s*.175,1.309,-.215]],.027,0x68503d)
   }
   band([[-.05,1.204,d+.017],[.05,1.204,d+.017]],.013,wool)
   oval(0,1.173,-.223,.232,.264,.141,0x9f4b24)
   oval(0,1.08,-.344,.183,.111,.063,0xc97935)
   band([[-.18,1.274,-.304],[0,1.305,-.353],[.18,1.274,-.304]],.011,brass)
 }
 finish()
 for(const s of [-1,1]){
   const hip=group(body);hip.position.set(s*w*.436,.812,0);feet.push(hip)
   const thigh=sculpt(hip),r=w*.44
   thigh.form([[-.444,.074,.081],[-.367,.091,.109],[-.321,.104,.118],[-.232,r*.88,.123],[-.09,r,.149],[.04,r,.126],[.079,.054,.056]],pants,14)
   thigh.oval(s*r*.83,-.18,.012,.024,.094,.084,new T.Color(pants).multiplyScalar(.78))
   thigh.finish()
   const boot=group(hip);boot.position.y=-.379;knees.push(boot)
   const lower=sculpt(boot)
   lower.form([[-.329,.078,.092],[-.14,.093,.106],[-.04,.102,.107],[.033,.085,.097]],pants,14)
   lower.form([[-.367,.086,.117],[-.241,.082,.093],[-.105,.107,.116],[-.071,.11,.12]],0x34433a,16)
   lower.form([[-.092,.113,.126],[-.067,.114,.125],[-.063,.1,.11]],0x60694c,16)
   lower.oval(0,-.352,.058,.102,.077,.171,0x303d36)
   lower.form([[-.431,.093,.164,.063],[-.423,.108,.179,.063],[-.392,.108,.18,.063],[-.384,.093,.16,.063]],0x202c2b,16)
   lower.finish()
   const arm=group(body);arm.position.set(s*w*.988,1.335,0);hands.push(arm)
   const sleeve=sculpt(arm),b=id===0?.105:.084
   sleeve.form([[-.49,.051,.056],[-.38,.072,.076],[-.31,.064,.067],[-.23,b*.91,b*.94],[-.134,b,b],[-.04,b*.82,b*.82]],jacket?shirt:skin,14)
   if(id!==3){
     const length=id===2?.24:.19
     sleeve.form([[-length,b*.99,b*1.04],[-length+.012,b*1.1,b*1.12],[-.07,b*1.18,b*1.22],[.024,b*1.03,b*1.07],[.061,b*.65,b*.69],[.073,.003,.003]],shirt,16)
     sleeve.form([[-length,b*1.09,b*1.12],[-length+.018,b*1.12,b*1.15]],trim,16)
   }else sleeve.oval(0,-.04,0,b,.126,b,skin)
   sleeve.oval(0,-.532,.009,.063,.094,.072,skin)
   sleeve.oval(-s*.041,-.518,.066,.029,.057,.032,skin,-s*.2)
   for(let j=0;j<3;j++)sleeve.oval(0,-.586,.039-j*.033,.048,.039,.023,skin)
   if(s===-1){
     sleeve.form([[-.477,.063,.067],[-.428,.066,.069]],id===0?brass:ink,14)
     sleeve.oval(-.063,-.45,0,.021,.051,.052,id===0?brass:ink)
     sleeve.oval(-.082,-.45,0,.006,.04,.04,0x374649)
   }
   sleeve.finish()
 }
 root.userData={feet,hands,body,knees,head,eyes,id}
 return root
}

// The swimmers use the same faces but need free elbows, knees and bare
// feet. The root is at the chest so the whole body pivots over the rail.
export function swimmer(parent,id){
 const [skin,,shirt,,w,d,height]=look[id]
 const root=group(parent),body=group(root),arms=[],legs=[]
 const {head,eyes}=face(body,id)
 root.scale.setScalar(height*.91)
 body.position.y=-1.03
 const suit=[0xe0a627,0xd64431,0xb87149,0x68bbd6,0x1c655a,0x1c4166][id]
 const trunks=[0x304657,0x435f94,0x89382d,0x263953,0x232e41,0xc16435][id]
 const chest=sculpt(body)
 chest.oval(0,1.42,0,.112,.156,.118,skin)
 chest.form([[.77,.16,.12],[.9,w*.84,d*.84],[1.13,w,d],[1.34,w,.85*d],[1.402,.17,.13],[1.43,.107,.099]],suit)
 chest.form([[.712,.145,.096],[.76,w*.84,.144],[.884,w*.89,d*.88],[.94,w*.82,d*.81]],trunks)
 chest.form([[.89,w*.89,d*.88],[.92,w*.858,d*.846]],wool)
 if(id===1)chest.form([[1.2,w*1.01,d*.96],[1.26,w*1.01,d*.93]],wool)
 for(const s of [-1,1]){
   chest.band([[s*.134,1.4,-.085],[s*.21,1.37,-.103],[s*w,1.325,0]],.02,id===5?wool:shirt)
   const arm=group(body),elbow=group(arm)
   arm.position.set(s*w*.94,1.326,0)
   elbow.position.y=-.277
   arms.push({arm,elbow})
   const upper=sculpt(arm),lower=sculpt(elbow)
   upper.oval(0,-.142,0,.08,.2,.08,skin)
   upper.oval(0,-.047,0,.098,.131,.094,suit)
   lower.oval(0,-.102,0,.063,.17,.066,skin)
   lower.oval(0,-.246,0,.072,.089,.059,skin)
   lower.oval(-s*.048,-.236,.042,.034,.054,.028,skin)
   upper.finish();lower.finish()
   const hip=group(body),knee=group(hip)
   hip.position.set(s*w*.43,.785,0);knee.position.y=-.382
   legs.push({hip,knee})
   const thigh=sculpt(hip),shin=sculpt(knee)
   thigh.oval(0,-.215,0,.092,.23,.103,skin)
   const width=w*(id===1?.59:.475)
   thigh.form([[-.253,width,.128],[-.046,width*.96,.147],[.045,.106,.112]],trunks)
   if(id===1)for(let i=0;i<4;i++)thigh.form([[-.235+.058*i,width,.133],[-.219+.058*i,width,.134]],0x93bed5)
   thigh.form([[-.259,width,.13],[-.239,width,.131]],wool)
   shin.oval(0,-.169,0,.075,.216,.082,skin)
   shin.oval(0,-.375,.043,.076,.067,.135,skin,0,-.25)
   thigh.finish();shin.finish()
 }
 chest.finish()
 return {id,root,head,eyes,arms,legs}
}
