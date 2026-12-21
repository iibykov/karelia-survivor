import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const {sin,cos,PI}=Math
const V=T.Vector3
// The plane of the pan is XY. Its +Z axis is up when held.
export function skillet(){
 const root=new T.Group(),meal=new T.Group(),pan=new T.Group()
 root.add(pan)
 pan.position.y=-.945
 pan.add(meal)
 meal.name='supper'
 let seed=105
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const groups=new Map()
 const enamel=new T.MeshStandardMaterial({vertexColors:true,metalness:.27,roughness:.43})
 const iron=new T.MeshStandardMaterial({vertexColors:true,metalness:.64,roughness:.31})
 const food=new T.MeshStandardMaterial({vertexColors:true,roughness:.63,side:T.DoubleSide})
 const oil=new T.MeshStandardMaterial({vertexColors:true,roughness:.15,metalness:.23})
 function put(g,color,material=food){
   const {position:p}=g.attributes
   const c=[]
   for(let i=0;i<p.count;i++){
     const v=typeof color==='function'?color(p.getX(i),p.getY(i),p.getZ(i)):new T.Color(color)
     c.push(v.r,v.g,v.b)
   }
   g.setAttribute('color',new T.Float32BufferAttribute(c,3))
   if(!groups.has(material))groups.set(material,[])
   groups.get(material).push(g.index?g.toNonIndexed():g)
 }
 function flush(parent){
   for(const [mat,list] of groups){
     const m=new T.Mesh(mergeGeometries(list),mat)
     m.castShadow=m.receiveShadow=true
     parent.add(m)
   }
   groups.clear()
 }
 function bead(x,y,z,a,b,c,color,mat=food,n=10){
   put(new T.SphereGeometry(1,n,Math.max(5,n>>1)).scale(a,b,c).translate(x,y,z),color,mat)
 }
 function turn(profile,n=64){
   return new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),n)
 }
 put(turn([[.0001,-.027],[.121,-.027],[.143,-.024],[.155,-.016],[.176,.028],
   [.176,.035],[.17,.034],[.15,-.011],[.14,-.017],[.001,-.017]],80).rotateX(PI/2),0x212327,enamel)
 put(new T.TorusGeometry(.174,.003,8,90).translate(0,0,.034),0xb9b8ac,iron)
 for(let i=0;i<5;i++)put(new T.TorusGeometry(.041+.017*i,.0015,6,56).translate(0,0,-.027),0x767975,iron)
 put(turn([[.001,.143],[.018,.147],[.015,.198],[.013,.231],[.001,.231]],24),0x89887b,iron)
 put(turn([[.001,.206],[.019,.211],[.021,.239],[.017,.321],[.02,.37],[.017,.392],[.001,.397]],32),
   (x,y,z)=>new T.Color(0x653924).multiplyScalar(.8+.24*sin(1160*x+9*sin(46*y)+z*535)),enamel)
 for(const y of [.213,.232,.375,.385])put(new T.TorusGeometry(.019,.002,6,24).rotateX(PI/2).translate(0,y,0),0xc69857,iron)
 for(const x of [-.01,.01])bead(x,.158,.014,.006,.003,.006,0xd1cdc3,iron)
 put(new T.CylinderGeometry(.148,.146,.003,68).rotateX(PI/2).translate(0,0,-.013),0x553315,oil)
 flush(pan)
 // Three small perch. Brown the skin between oblique knife cuts.
 for(let f=-1;f<=1;f++){
   const k=f?.85:1,cy=f*.079,s=f?-1:1
   const g=new T.SphereGeometry(1,56,28),p=g.attributes.position
   for(let j=0;j<p.count;j++){
     const u=p.getX(j),v=p.getY(j),z=p.getZ(j)
     const notch=u>-.54&&u<.51&&Math.abs(v)<.76?Math.max(0,cos(19*u+3.3*v))**6:0
     p.setXYZ(j,s*k*(u*.107-.013),cy+v*.039*k*(1-.28*u),.011+.028*k*z*(1-.18*u)-.004*notch)
   }
   g.computeVertexNormals()
   put(g,(x,y,z)=>{
     const u=(x*s/k+.013)/.107,v=(y-cy)/(.039*k)
     const glaze=.56+.72*rand()+.17*sin(44*v+21*u)
     const slit=u>-.54&&u<.51&&Math.abs(v)<.69&&cos(19*u+3.3*v)>.85
     return new T.Color(slit?0xffdda1:v>.52||z<.004?0x79391b:0xc07429).multiplyScalar(glaze)
   })
   for(const side of [-1,1]){
     for(let j=0;j<10;j++){
       const u=(j+1)*.1
       const tail=new T.CylinderGeometry(.0006,.0026,.054*k,5)
       tail.rotateZ(-s*PI/2+side*.56*u)
       tail.translate(.109*k*s,cy+side*.014*u*k,.009-.006*u)
       put(tail,j%2?0xa7551b:0x71300f)
     }
   }
   const ex=-.088*k*s
   bead(ex,cy+.007,.012+.019*k,.008,.008,.004,0xf1ba59)
   bead(ex,cy+.007,.015+.019*k,.0048,.0048,.0032,0x36211c)
   bead(ex-.001,cy+.008,.017+.019*k,.0016,.0016,.0015,0xffe6bf)
   for(let j=0;j<4;j++){
     const x=(j-1.6)*.028*k
     put(new T.TorusGeometry(.011+rand()*.009,.0023,6,22,4+rand()*2)
       .rotateZ(j*4).rotateX(-.32).translate(x,cy+.012*k,.013+.029*k),j%2?0xeeb15a:0xf9cf86)
   }
   for(let j=0;j<32;j++){
     const x=(rand()-.5)*.117*k,y=(rand()-.5)*.043*k
     const z=.012+.028*k*Math.sqrt(Math.max(.04,1-((x*s/k+.013)/.107)**2-(y/(.039*k))**2))
     put(new T.BoxGeometry(.0017,.008,.0016).rotateZ(rand()*PI).translate(x,cy+y,z),j%3?0x536522:0x8e9636)
   }
 }
 for(let i=0;i<116;i++){
   const r=.117+.029*rand(),a=rand()*PI*2
   bead(r*sin(a),r*cos(a),-.01,.003,.004,.0025,i%3?0xc3862c:0xf3c865,oil,6)
 }
 flush(meal)
 const steam=new T.BufferGeometry()
 const points=[]
 for(let j=0;j<48;j++)points.push(rand()-.5,rand()-.5,rand())
 steam.setAttribute('position',new T.Float32BufferAttribute(points,3))
 const haze=new T.Points(steam,new T.ShaderMaterial({
   transparent:true,depthWrite:false,uniforms:{clock:{value:0}},
   vertexShader:`uniform float clock; varying float alpha;
   void main(){
    float phase=fract(position.z+clock*.61);
    vec3 p=vec3(position.xy*.21+vec2(.064*sin(clock*2.+4.*position.x+phase*3.),.04*cos(phase*6.))*phase,.04+phase*.28);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    gl_PointSize=clamp((28.+52.*phase)/gl_Position.w,1.,92.);
    alpha=.078*sin(phase*3.14159);
   }`,
   fragmentShader:`varying float alpha;
   void main(){
    gl_FragColor=vec4(1.,.945,.84,alpha*(1.-smoothstep(.0,.5,length(gl_PointCoord-.5))));
   }`
 }))
 haze.name='steam'
 haze.frustumCulled=false
 pan.add(haze)
 return root
}

export function toss(tool,t,lift){
 const meal=tool.getObjectByName('supper')
 if(!meal)return
 meal.position.set(.007*sin(t*4.8),.012*sin(t*6)*lift,.068*lift)
 meal.rotation.set(.16*lift*sin(6*t),.086*lift,.048*sin(3*t))
 tool.getObjectByName('steam').material.uniforms.clock.value=t
}
