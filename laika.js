import * as T from 'three'
import coatURL from './art/laika.png'

const {sin,cos,PI,max,min,abs,atan2,hypot}=Math
const mix=T.MathUtils.lerp,clamp=T.MathUtils.clamp
const V=T.Vector3
let map
export const laikaReady=new Promise((ok,fail)=>{map=new T.TextureLoader().load(coatURL,ok,undefined,fail)})
map.colorSpace=T.SRGBColorSpace
map.anisotropy=4
const coat=new T.MeshStandardMaterial({map,side:T.DoubleSide,roughness:.92})
const material=(color,roughness=.8)=>new T.MeshStandardMaterial({color,roughness})
const nose=material(0x17151a,.4),eye=material(0x5b3219,.18),black=material(0x09080a,.22)
const tongue=material(0xc7777e,.44),tooth=material(0xffeed5),glint=new T.MeshBasicMaterial({color:0xffffff})
const fur=new T.MeshLambertMaterial({map,side:T.DoubleSide})
const ball=new T.SphereGeometry(1,24,16)
function joint(parent,x,y,z){
 const o=new T.Group();parent.add(o);o.position.set(x,y,z);return o
}
function add(parent,g,m){
 const o=new T.Mesh(g,m);parent.add(o);o.castShadow=o.receiveShadow=true;return o
}
function oval(parent,m,x,y,z,w,h,d){
 const o=add(parent,ball,m);o.position.set(x,y,z);o.scale.set(w,h,d);return o
}
function geometry(pos,uv,index){
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(index);g.computeVertexNormals()
 return g
}
// Rings follow the centre line from rump to chest, or from paw to hip.
// Width, depth and coat pattern are sampled independently of orientation.
function form(parent,rows,axis,paint,fringe=0){
 const pos=[],uv=[],idx=[],n=36
 const path=new T.CatmullRomCurve3(rows.map(([y,w,d,z=0,x=0])=>new V(x,y,z)),false,'catmullrom')
 const radii=new T.CatmullRomCurve3(rows.map(([,w,d])=>new V(w,d,0)),false,'catmullrom')
 const count=(rows.length-1)*3
 for(let j=0;j<=count;j++){
   const h=j/count,p=path.getPoint(h),r=radii.getPoint(h)
   const normal=axis==='z'?new V(0,1,0):axis==='y'?new V(0,0,1):new V(1,0,0).cross(path.getTangent(h)).normalize()
   for(let i=0;i<n;i++){
     const a=2*PI*i/n-PI,s=sin(a),c=cos(a)
     const q=p.clone().addScaledVector(normal,r.y*c);q.x+=r.x*s
     const [u,v]=paint(q,h,c,s)
     pos.push(...q.toArray());uv.push(u/1536,1-v/1024)
     if(j){
       const b=(j-1)*n+i,k=(j-1)*n+(i+1)%n
       if(axis==='z')idx.push(b,b+n,k,k,b+n,k+n)
       else idx.push(b,k,b+n,k,k+n,b+n)
     }
   }
 }
 const g=geometry(pos,uv,idx)
 add(parent,g,coat)
 if(!fringe)return
 const xyz=[],st=[],tri=[]
 let seed=5
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let i=n;i<pos.length/3-n;i++){
   const dir=new V().fromBufferAttribute(g.attributes.normal,i)
   const pt=new V().fromArray(pos,i*3)
   const width=new V().fromArray(pos,(i+1)*3).sub(pt)
   for(let h=0;h<(fringe>.01?7:4);h++){
     const base=pt.clone().addScaledVector(width,rand()).addScaledVector(dir,-.001)
     base.y+=.013*(rand()-.5)
     const b=xyz.length/3,l=fringe*(.29+rand())
     const tip=base.clone().addScaledVector(dir,l*.74)
     tip.y-=l;tip.z-=l*.43;tip.x+=(rand()-.5)*l*.51
     xyz.push(...base.toArray(),...base.addScaledVector(width,.095).toArray(),...tip.toArray())
     for(let k=0;k<3;k++)st.push(uv[i*2],uv[i*2+1])
     tri.push(b,b+1,b+2)
   }
 }
 const fluff=add(parent,geometry(xyz,st,tri),fur)
 fluff.castShadow=false
}
const swatch=white=>(p,h,c,s)=>[(white?1346:970)+s*138,665+277*(1-h)]
const snow=swatch(true),dark=swatch(false)
function mask(p,h,c){
 if(c<.1)return [408+Math.sign(p.x)*(270+28*c),486-p.y*2460]
 return [408+p.x*2830,486-p.y*2880]
}
function muzzle(p){return [411+p.x*2620,Math.min(621,635-(p.y+.054)*2280)]}
function skull(head){
 form(head,[[-.103,.031,.047,.021],[-.073,.089,.092,.008],[-.024,.109,.115,.002],
   [.019,.103,.112,0],[.065,.085,.084,-.009],[.085,.054,.064,-.01],[.094,0,0]],'y',mask,.006)
 form(head,[[.001,.05,.058,.04],[-.022,.052,.054,.104],[-.043,.044,.042,.154],
   [-.055,.038,.032,.18],[-.053,.025,.02,.199],[-.053,0,0,.209]],'z',muzzle)
 oval(head,nose,0,-.045,.198,.027,.02,.019)
 const ears=[],eyes=[]
 for(const s of [-1,1]){
   const ear=joint(head,s*.068,.058,-.017);ears.push(ear)
   form(ear,[[-.027,.041,.039],[.013,.044,.027],[.058,.032,.015,-.002,s*.009],
     [.097,.014,.009,-.008,s*.017],[.108,.001,.001,-.012,s*.02]],'y',
     (p,h,c)=>c>0?[409+(p.x+s*.068)*2660,315-2690*p.y]:dark(p,h,c,p.x*10),.004)
   oval(head,black,.014*s,-.049,.212,.0065,.005,.005)
   const e=joint(head,s*.042,.005,.105);e.rotation.y=s*.35;eyes.push(e)
   oval(e,nose,0,0,0,.014,.0105,.007)
   oval(e,eye,0,0,.004,.009,.009,.006)
   oval(e,black,0,.001,.008,.0055,.006,.003)
   oval(e,glint,-.003,.004,.011,.00175,.0015,.001)
 }
 const jaw=joint(head,0,-.077,.065)
 form(jaw,[[-.009,.044,.024,0],[-.013,.04,.019,.036],[-.021,.031,.015,.089],
   [-.019,.024,.011,.115],[-.018,0,0,.128]],'z',(p,h,c)=>c>.21?dark(p,h,c,p.x*16):snow(p,h,c,p.x*16))
 oval(jaw,nose,0,-.003,.064,.033,.016,.06)
 const pink=oval(jaw,tongue,0,.002,.095,.023,.009,.056)
 for(const s of [-1,1])add(jaw,new T.ConeGeometry(.0048,.017,10),tooth).position.set(s*.025,.006,.095)
 return {jaw,pink,eyes,ears}
}
export function laika(scene){
 const root=joint(scene,0,0,0),trunk=joint(root,0,.424,0)
 const body=(p,h,c)=>[922+344*h,267-501*p.y+5*c]
 form(trunk,[[0,0,0,-.363],[.012,.084,.109,-.316],[.01,.108,.13,-.246],[.026,.091,.114,-.106],
   [.002,.112,.141,.064],[-.005,.124,.165,.173],[.011,.108,.15,.265],[.031,.076,.114,.324],[.039,0,0,.361]],'z',body,.014)
 const neck=joint(trunk,0,.042,.226)
 form(neck,[[-.163,.041,.045],[-.076,.106,.145,.019],[.033,.119,.143,.045],[.104,.109,.111,.095],
   [.184,.086,.091,.136],[.22,.025,.041,.161]],'y',snow,.012)
 const head=joint(neck,0,.187,.162)
 const face=skull(head)
 const tail=joint(trunk,0,.051,-.281)
 form(tail,[[0,.039,.037,0],[.084,.055,.05,-.067],[.177,.074,.071,-.065],
   [.232,.075,.069,.015],[.22,.067,.064,.115],[.15,.06,.058,.144],[.112,.045,.045,.097],
   [.134,.007,.006,.048]],'curve',(p,h,c,s)=>(h<.28?dark:snow)(p,h,c,s),.026)
 const legs=[]
 for(const front of [true,false])for(const s of [-1,1]){
   const hip=joint(trunk,s*.079,.015,front?.218:-.249)
   const knee=joint(hip,0,-.194,0),hock=joint(knee,0,-.154,0),paw=joint(hock,0,-.102,0)
   form(hip,[[-.23,0,0],[-.198,.035,.042],[-.123,.047,front?.057:.077,.016],[-.041,.051,front?.076:.088],
     [.042,.041,.069],[.09,0,0]],'y',dark,.008)
   form(knee,[[-.18,.015,.018],[-.149,.025,.027],[-.105,.025,.032],[-.039,.034,.044],[.001,.035,.043],[.034,0,0]],'y',
     (p,h,c,s)=>front?snow(p,h,c,s):dark(p,h,c,s))
   form(hock,[[-.106,.02,.021],[-.087,.025,.026],[-.028,.023,.024],[.004,.026,.027],[.023,0,0]],'y',snow)
   paw.name="paw"
   form(paw,[[0,0,0,-.033],[.005,.031,.027,-.004],[0,.035,.025,.028],[-.006,.03,.021,.049],[-.008,0,0,.071]],'z',snow)
   for(let k=-1;k<=1;k++)oval(paw,tooth,k*.021,-.011,.049-.006*k*k,.012,.014,.019)
   legs.push({hip,knee,hock,paw,front,s})
 }
 let stride=0,pace=0,look=0
 function animate(t,dt,speed,angle,near,pet){
   pace=mix(pace,min(1,speed/1.88),min(1,dt*11))
   stride+=dt*min(4.3,speed)*6.92
   const bounce=.018*pace*cos(2*stride)
   trunk.position.y=.439+bounce+.003*sin(4*t)
   trunk.scale.x=1+.016*sin(4*t)
   for(const {hip,knee,hock,paw,front,s} of legs){
     const phase=stride+((s===1)===front?0:PI),lift=max(0,-sin(phase))**1.5
     const z=.183*cos(phase)*pace+s*.018+(front?.027:-.062)
     const ankle=front?-.04:-.53-.49*lift*pace
     const y=trunk.position.y+.015-.024-.102*cos(ankle)-.091*lift*pace
     const dz=z+.102*sin(ankle),d=min(.347,hypot(y,dz))
     const bend=(front?-1:1)*Math.acos(clamp((d*d-.194**2-.154**2)/(2*.194*.154),-1,1))
     const pitch=-atan2(dz,y)-atan2(.154*sin(bend),.194+.154*cos(bend))
     const shade=paw.getObjectByName('contact')
   if(shade)shade.visible=lift*pace<.09
   hip.rotation.x=pitch;knee.rotation.x=bend;hock.rotation.x=ankle-pitch-bend;paw.rotation.x=-ankle
   }
   look=mix(look,near?clamp(angle,-1.02,1.02):.34*sin(t*1.41),min(1,dt*5))
   const shake=pet?max(0,sin(2.17*t))**12:0
   const listen=near?max(0,cos(t*1.17))**6:max(0,sin(.91*t))**12*(1-pace)
   trunk.rotation.z=.035*pace*sin(stride)+.036*shake*sin(41*t)
   const sniff=near?0:max(0,sin(t*.94))**4*(1-pace)
   neck.rotation.set(sniff*.82-(near?.136:0),look*.33,0)
   head.rotation.set(.041*sin(3*t)+sniff*.26-(near?.224:0),look*.67,(pet?.19:.042)*sin(t*2.7)+.21*listen+.19*shake*sin(41*t))
   tail.rotation.set(.058*sin(t*6),.3*sin(t*6),(.27+(pet?.72:.15))*sin(t*(pet?12:5)))
   const yawn=max(0,cos(.47*t))**46*(1-pace)*(near?0:1)
   face.jaw.rotation.x=.175+.066*sin(t*9)+pace*.127+.53*yawn
   head.rotation.x-=.33*yawn
   face.pink.scale.z=.049+.007*sin(t*9)+pace*.015
   face.ears.forEach((ear,i)=>{
     ear.rotation.z=(i?1:-1)*(-.072-.297*max(0,sin(3*t+i))**16-.34*shake)
     ear.rotation.x=.22*listen-.12*pace+.07*sin(2*t+i)
   })
   face.eyes.forEach(e=>e.scale.y=min(1,.08+abs(t%3.8-.28)*14)*(1-.85*yawn))
 }
 return {root,animate,head}
}
