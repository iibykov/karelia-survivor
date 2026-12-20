import {illustrated,sculptedHead,dress,shadeSkin,shadeCloth} from './likeness.js'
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
 return {oval,band,form,finish,add}
}
const look=[
 // skin, hair, shirt, trousers, torso width, depth, stature, head width
 [0xe8a27a,0x48322a,0xefd77b,0x364950,.363,.283,1.065,1.095],
 [0xe29b70,0x68351e,0x283930,0x4b503d,.31,.234,1.01,1],
 [0xf1b688,0x65391f,0x8b7464,0x82755a,.248,.17,1.035,.89],
 [0xf2bc93,0x8c5b36,0x86bace,0x324652,.263,.176,.99,.94],
 [0xe4aa83,0x302929,0x193d39,0x504f42,.303,.224,.973,1.01],
 [0xe5a77f,0x543a2b,0x203142,0x575941,.28,.198,1.015,.97]
]
// Cheek, chin and temple cross sections differ independently. The same
// surface sampler anchors the lids, lips and beard to the actual profile.
const profiles=[
 // jaw, chin, cheek, temple, length, face depth, nose projection, eye line, eye gap, smile
 [.177,.119,.205,.201,1.01,.209,.057,.231,.081,.083],
 [.172,.110,.207,.194,.966,.205,.048,.224,.078,.092],
 [.122,.076,.184,.198,1.093,.204,.077,.238,.076,.098],
 [.139,.083,.176,.207,1.066,.196,.054,.212,.077,.065],
 [.171,.108,.205,.197,.951,.213,.043,.228,.085,.103],
 [.156,.089,.192,.194,1.037,.208,.069,.235,.074,.081]
]
function neck(parent,id){
 const g=sculpt(parent),wide=[1.15,1.12,.93,.97,1.1,1.02][id]
 g.form([[1.386,.104,.099],[1.41,.108,.103],[1.436,.103,.098],
   [1.459,.094,.088,-.005],[1.522,.089,.092,-.008],[1.575,.091,.096,-.006],[1.63,.093,.092]],0xffffff,40)
 const mesh=g.finish()
 mesh.scale.x=wide
 shadeSkin(mesh,id)
}
function face(body,id){
 if(illustrated)return sculptedHead(body,id)
 const [skin,hair,,,,,,width]=look[id],head=group(body)
 const [jaw,chin,cheek,temple,length,depth,tip,level,gap,smile]=profiles[id]
 head.position.y=1.439;head.scale.set(width,length,1)
 const {oval,form,band,finish,add}=sculpt(head)
 const shade=(c,k)=>new T.Color(c).multiplyScalar(k)
 const shadow=shade(skin,.68),beard=id<2
 const rows=[[.004,.012,.02,.105],[.026,chin,.116,.067],[.061,jaw*.9,.153,.045],
 [.105,jaw,.175,.03],[.158,cheek*.955,depth-.012,.016],[.194,cheek,depth,.006],
 [level,cheek*.987,depth-.003,0],[.27,temple,depth,0],[.323,temple,.205,-.008],
 [.379,temple*.968,.19,-.016],[.425,.164,.166,-.021],[.468,.105,.112,-.022],[.493,.001,.003,-.03]]
 function section(y){
   let i=1
   while(i<rows.length-1&&rows[i][0]<y)i++
   const a=rows[i-1],b=rows[i]
   return b.map((v,j)=>T.MathUtils.lerp(a[j],v,(y-a[0])/(b[0]-a[0])))
 }
 const front=(x,y,row=section(y))=>row[3]+row[2]*Math.sqrt(Math.max(0,1-(x/row[1])**2))
 const xyz=[],idx=[],colors=[],n=52
 const stubble=[.95,.99,.035,.28,.32,.49][id],base=new T.Color(skin),whiskers=new T.Color(hair)
 for(let j=0;j<=46;j++){
   const y=.004+j*.489/46,row=section(y)
   for(let i=0;i<n;i++){
     const a=PI*2*i/n,x=row[1]*sin(a),z=row[3]+row[2]*cos(a)
     xyz.push(x,y,z)
     const edge=.131+.055*(x/.2)**2-.032*cos(10*x)
     const k=T.MathUtils.smoothstep(edge-y+.025,0,.048)
     const blush=Math.exp(-((y-.174)**2+(Math.abs(x)-.122)**2)/.0017)*Math.max(0,cos(a))
     base.clone().lerp(new T.Color(0xd57055),blush*.32).lerp(whiskers,k*stubble)
       .multiplyScalar(1-.12*k+.07*k*sin(i*258+j*321)).toArray(colors,colors.length)
     if(j){const p=(j-1)*n+i,q=(j-1)*n+(i+1)%n;idx.push(p,q,p+n,q,q+n,p+n)}
   }
 }
 const shell=new T.BufferGeometry()
 shell.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 shell.setIndex(idx);shell.computeVertexNormals();add(shell,skin)
 shell.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 if(beard){
   const low=id===1?-.083:-.008
   form([[low,.013,.028,.102],[low+.027,chin,.096,.095],[.052,jaw+.011,.164,.048],
     [.104,jaw+.013,.175,.031],[.148,.201,.163,.001],[.192,.191,.129,-.018]],hair,38)
   for(let i=-22;i<=22;i++){
     const a=i*.062,x=.166*sin(a),h=low+.052+.095*(1-cos(a)),z=.072+.103*cos(a)
     oval(x,h+.006*sin(i*4),z,.024,.044+.006*cos(i*4),.026,
       id===0&&i%7===1?0x63554a:shade(hair,.63+.55*cos(i*7)**2),a*.48)
   }
 }
 const eyes=group(head),brows=group(head),mouth=group(head)
 eyes.position.y=level;mouth.position.set(0,.098,beard?.225:.207)
 const eye=sculpt(eyes),brow=sculpt(brows),lip=sculpt(mouth)
 const h=[.017,.016,.017,.02,.014,.018][id],iris=[0x4c4940,0x584333,0x51736c,0x557178,0x493a2e,0x467077][id]
 for(const s of [-1,1]){
   const ear=cheek-.005
   oval(s*ear,.19,-.003,.039,.068,.035,skin,-s*.18)
   oval(s*(ear+.016),.19,.022,.018,.042,.012,0xc37861)
   oval(s*(ear+.009),.177,.032,.011,.022,.008,skin)
   const x=s*gap,z=front(x,level),slant=[.004,.008,.003,-.002,.007,.002][id]
   eye.oval(x,0,z-.003,.043,h,.022,0xffeee0,s*slant*19)
   eye.oval(x-.0005,.001,z+.016,.016,h*.95,.007,iris)
   eye.oval(x-.0005,.001,z+.021,.009,h*.71,.005,0x201c1a)
   eye.oval(x-.007,.006,z+.025,.0036,.0036,.002,0xffffff)
   const arc=(offsets,lift=0)=>offsets.map(([dx,dy])=>{
     const u=x+s*dx,v=level+dy
     return [u,dy,front(u,v)+lift]
   })
   eye.band(arc([[-.041,-.002],[-.015,h*.87],[.009,h],[.027,h*.77],[.045,slant]],.006),.004,shade(hair,.63))
   eye.band(arc([[-.031,-.008],[0,-h],[.029,-.009],[.046,slant]],.004),.003,shadow)
   const arch=[.014,.009,.012,.018,.006,.011][id],dy=(id===0&&s===1?.055:id===5?.041:.046)
   const coords=arc([[-.047,dy+.001],[-.012,dy],[.018,dy+arch*.48],[.055,dy-.011]],.004)
   brow.band(coords.map(([u,v,f])=>[u,v+level,f]),[.011,.012,.007,.008,.01,.012][id],hair)
   if(id!==3){
     const marks=arc([[.015,-.029],[.041,-.021],[.055,-.013]],.001)
     band(marks.map(([u,v,f])=>[u,v+level,f]),.0024,shadow)
   }
   if(beard)oval(s*.183,.176,.079,.023,.079,.049,hair,-s*.27)
   if(id===4||id===2||id===5){
     const u=smile*s
     band([[u,.135,front(u,.135)],[u*1.13,.122,front(u*1.13,.122)],[u*1.13,.108,front(u*1.13,.108)]],.0025,shadow)
   }
 }
 eye.finish();brow.finish()
 const nose=[.04,.042,.028,.029,.041,.034][id]
 form([[.146,.006,.014,depth+.019],[.158,nose,.032,depth+.022],
  [.177,nose,.02+tip*.29,depth+tip*.46],[.21,.021,.024,depth+tip*.21],[level+.031,.018,.018,depth-.011]],skin)
 oval(0,.172,depth+tip-.019,nose*.85,.024,.024,shade(skin,.96))
 for(const s of [-1,1]){
   oval(s*nose*.77,.162,depth+.019,.015,.013,.021,shade(skin,.96))
   oval(s*nose*.69,.154,depth+.034,.008,.004,.006,0x834333)
 }
 const grin=[.015,.022,.022,.014,.028,.019][id]
 const corners=[[-smile,grin,-.023],[-smile*.55,.003,-.003],[0,0,.001],[smile*.58,.004,-.003],[smile,grin+(id===5?.011:0),-.023]]
 lip.band(corners,.005,0x743c32)
 lip.band([[-.036,-.006,-.001],[0,-.009,.001],[.036,-.006,-.001]],.005,0xbc705d)
 if([1,2,4,5].includes(id)){
   lip.oval(0,.009,.001,smile*.79,grin*.54,.008,0x71352c,.02)
   lip.oval(0,.013,.006,smile*.655,grin*.245,.007,0xfff0da,.021)
 }
 lip.finish()
 if(beard)for(const s of [-1,1]){
   oval(s*.045,.135,.219,.053,.014,.019,hair,-s*.17)
   oval(s*.088,.117,.198,.016,.027,.02,hair,s*.29)
   for(let i=0;i<6;i++)oval(s*(.012+i*.014),.135-i*.002,.234-i*.002,.009,.014,.006,shade(hair,.8+.5*sin(i)**2),-s*.4)
 }
 const crop=[.012,.027,.026,.008,.006,.022][id],side=id===0||id===4?0x675955:hair
 oval(0,.344,-.048,temple+.007,.155+crop,.209,hair)
 oval(0,.253,-.121,.192,.157,.117,hair)
 for(const s of [-1,1]){
   oval(s*(temple-.015),.311,-.026,.028,.092,.129,side)
   oval(s*(temple-.01),.266,.034,.016,.051,.041,side,s*.14)
 }
 let hat
 if(id===2){
   for(let i=0;i<54;i++){
     const a=i*2.399,r=Math.sqrt(i/54),u=.207*r*sin(a),v=.19*r*cos(a)
     const y=.494-.126*r*r+.024*sin(14*a)-.12*Math.max(0,-v/.19)
     const curl=shade(hair,.73+.56*cos(a*7)**2)
     oval(u,y,v,.042,.041,.045,curl)
     band([[u-.031,y,v+.034],[u,y+.036,v+.029],[u+.034,y+.014,v+.031],[u+.01,y-.009,v+.045]],.009,shade(curl,1.27))
   }
   hat=group(head)
   const cap=sculpt(hat)
   cap.form([[.322,.239,.242],[.368,.254,.253],[.526,.229,.226],[.558,.195,.203],[.56,.002,.002]],0x20282a)
   cap.form([[.286,.303,.308],[.304,.302,.309],[.37,.253,.255],[.376,.223,.227]],0x2d3536)
   cap.form([[.373,.256,.256],[.39,.254,.254]],0x46514f)
   cap.finish();hat.visible=false
 }else{
   // Locks follow a parting, with shorter receding temples on the two brothers.
   const fringe=[.398,.352,0,.417,.381,.327][id],sweep=[.018,.046,0,-.04,.014,.078][id]
   // Scalp cap below the locks also covers the temples in side view.
   for(let i=0;i<18;i++){
     const a=PI*2*i/18,u=sin(a)
     const h=fringe+.026-.08*(1-cos(a))
     oval(.153*u,h,.144*cos(a)-.018,.059,.055,.066,hair)
   }
   oval(0,.411,-.006,.173,.091,.171,hair)
   for(let j=-13;j<=13;j++){
     const u=j/13,x=.162*u,y=fringe+.021*u*u+.01*sin(j*3.1+id)+(id===5?.033*sin(u*4+.35)+.013*sin(j*1.52):id===1?.018*sin(u*6):.016*cos(u*3.8)),z=front(x,y)
     const lock=shade(hair,.8+.43*sin(j*1.73)**2)
     const a=[x,y,z-.012],b=[x*.85+sweep*(.49+.08*cos(j)),.427+crop-.041*u*u+.009*sin(j*6.8),.15-.07*u*u],c=[x*.61+sweep*.76,.482+crop-.048*u*u,.024]
     band([a,b,c],.023,lock)
     band([[x,y+.004,z+.009],[b[0],b[1]+.011,b[2]+.012],[c[0],c[1]+.016,c[2]]],.0035,shade(lock,1.11))
   }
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
 return {head,eyes,mouth,brows,hat}
}
export function makeActor(scene,id){
 const [raw,,shirt,pants,w,d,height]=look[id]
 const skin=illustrated?[0xc8855e,0xc47e58,0xd88c62,0xdc9668,0xc7815f,0xbf7857][id]:raw
 const root=group(scene),body=group(root),feet=[],hands=[],knees=[]
 root.scale.setScalar(height)
 if(illustrated)body.scale.set(.88,1,.91)
 const {head,eyes,brows,mouth,hat}=face(body,id)
 const {oval,band,form,finish}=sculpt(body)
 const jacket=id===1||id===4
 form([[.746,.13,.106],[.81,w*.86,d*.86],[.938,w*.85,d*.82]],pants)
 if(illustrated){neck(body,id);dress(body,id,w,d)}
 else oval(0,1.437,0,.112,.156,.118,skin)
 if(!illustrated)form([[.829,w*.69,d*.64],[.843,w*.96,d*.94],[.878,w*.99,d],[.901,w*.95,d*.97],
       [1.052,w,d,.016],[1.235,w*.99,d],[1.36,w,.83*d],[1.399,w*.89,d*.72],[1.441,.127,.123],[1.446,.089,.092]],shirt)
 const trim=new T.Color(shirt).multiplyScalar(.7)
 if(!illustrated)form([[.85,w*.979,d*.968],[.865,w*.99,d*.991]],trim)
 if(!illustrated&&jacket){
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
 }else if(!illustrated&&id===3){
   form([[1.164,.002,.013,.185],[1.3,.069,.061,.123],[1.43,.123,.114,.019],[1.448,.095,.105,0]],skin)
   for(const s of [-1,1])band([[s*.128,1.426,.095],[s*.075,1.3,.166],[0,1.154,.197]],.015,wool)
 }else if(!illustrated){
   form([[1.416,.154,.147],[1.446,.132,.13],[1.448,.11,.113],[1.448,.078,.073]],trim)
 }
 if(id===0&&!illustrated){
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
     if(!illustrated){
       band([[s*.042,1.122,d+.021],[s*.042,1.293,d+.008]],.019,wool)
       band([[s*.071,1.285,d+.009],[s*.017,1.285,d+.009]],.011,wool)
       band([[s*.071,1.128,d+.021],[s*.017,1.128,d+.021]],.011,wool)
     }
     band([[s*.166,1.019,-.128],[s*.199,1.139,.149],[s*.187,1.363,.143],[s*.17,1.428,0],[s*.175,1.309,-.215]],.027,0x68503d)
   }
   if(!illustrated)band([[-.05,1.204,d+.017],[.05,1.204,d+.017]],.013,wool)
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
   const trouser=thigh.finish()
   if(illustrated)shadeCloth(trouser)
   const boot=group(hip);boot.position.y=-.379;knees.push(boot)
   const lower=sculpt(boot)
   lower.form([[-.329,.071,.082],[-.14,.081,.088],[-.04,.095,.102],[.033,.085,.097]],pants,14)
   lower.form([[-.367,.086,.117],[-.241,.082,.093],[-.105,.107,.116],[-.071,.11,.12]],0x34433a,16)
   lower.form([[-.092,.113,.126],[-.067,.114,.125],[-.063,.1,.11]],0x60694c,16)
   lower.oval(0,-.352,.058,.102,.077,.171,0x303d36)
   lower.form([[-.431,.093,.164,.063],[-.423,.108,.179,.063],[-.392,.108,.18,.063],[-.384,.093,.16,.063]],0x202c2b,16)
   lower.finish()
   const arm=group(body);arm.position.set(s*w*(illustrated?.901:.988),illustrated?1.321:1.335,0);hands.push(arm)
   const sleeve=sculpt(arm),b=id===0?.105:.084
   if(illustrated&&!jacket&&id!==3){
     const top=id===2?-.225:-.164
     sleeve.form([[-.485,.047,.051],[-.426,.056,.06],[-.36,.068,.071],[-.329,.064,.067],[-.278,b*.81,b*.85],[top,b*.81,b*.83]],skin,24)
   }else if(!illustrated||id===3)sleeve.form([[-.49,.051,.056],[-.38,.072,.076],[-.31,.064,.067],[-.23,b*.91,b*.94],[-.134,b,b],[-.04,b*.82,b*.82]],jacket?shirt:skin,14)
   if(illustrated&&id!==3)dress(arm,id,w,d,true)
   else if(id!==3){
     const length=id===2?.24:.19
     sleeve.form([[-length,b*.99,b*1.04],[-length+.012,b*1.1,b*1.12],[-.07,b*1.18,b*1.22],[.024,b*1.03,b*1.07],[.061,b*.65,b*.69],[.073,.003,.003]],shirt,16)
     sleeve.form([[-length,b*1.09,b*1.12],[-length+.018,b*1.12,b*1.15]],trim,16)
   }else sleeve.oval(0,-.04,0,b,.126,b,skin)
   if(illustrated){
     sleeve.form([[-.583,.029,.045,.009],[-.562,.039,.061,.008],[-.516,.044,.061,.007],[-.477,.044,.049]],skin,20)
     for(let j=0;j<4;j++){
       const y=-.582+.005*(j-1)**2,z=.051-j*.031
       sleeve.oval(-s*.006,y,z,.035,.037,.018,skin,-s*.2)
       sleeve.oval(-s*.032,y+.012,z,.017,.026,.016,skin,s*.44)
     }
     sleeve.oval(-s*.032,-.528,.054,.023,.047,.027,skin,-s*.44)
     shadeSkin(sleeve.finish(),id,true)
   }else{
     sleeve.oval(0,-.532,.009,.063,.094,.072,skin)
     sleeve.oval(-s*.041,-.518,.066,.029,.057,.032,skin,-s*.2)
     for(let j=0;j<3;j++)sleeve.oval(0,-.586,.039-j*.033,.048,.039,.023,skin)
     sleeve.finish()
   }
   if(s===-1){
     const watch=sculpt(arm)
     watch.form([[-.477,.063,.067],[-.428,.066,.069]],id===0?brass:ink,14)
     watch.oval(-.063,-.45,0,.021,.051,.052,id===0?brass:ink)
     watch.oval(-.082,-.45,0,.006,.04,.04,0x374649)
     watch.finish()
   }
 }
 root.userData={feet,hands,body,knees,head,eyes,brows,mouth,hat,id}
 return root
}

// The swimmers use the same faces but need free elbows, knees and bare
// feet. The root is at the chest so the whole body pivots over the rail.
export function swimmer(parent,id){
 const [raw,,shirt,,w,d,height]=look[id]
 const skin=illustrated?new T.Color(raw).multiplyScalar(.69):raw
 const root=group(parent),body=group(root),arms=[],legs=[]
 const {head,eyes,brows,mouth,hat}=face(body,id)
 root.scale.setScalar(height*.91)
 if(illustrated)body.scale.set(.88,1,.91)
 body.position.y=-1.03
 const suit=[0xe0a627,0xd64431,0xb87149,0x68bbd6,0x1c655a,0x1c4166][id]
 const trunks=[0x304657,0x435f94,0x89382d,0x263953,0x232e41,0xc16435][id]
 const chest=sculpt(body)
 if(illustrated)neck(body,id)
 else chest.oval(0,1.42,0,.112,.156,.118,skin)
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
