import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const V=T.Vector3,{sin,cos,PI,abs,pow}=Math
const TAU=2*PI
function canvasTexture(w,h,paint){
 const c=document.createElement('canvas');c.width=w;c.height=h
 paint(c.getContext('2d'),w,h)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
 return t
}
function finish(color,wood=false){
 let seed=762
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const map=canvasTexture(1024,512,(c,w,h)=>{
   c.fillStyle=color;c.fillRect(0,0,w,h)
   for(let j=0;j<39000;j++){
     const x=rnd()*w,y=rnd()*h
     c.fillStyle=rnd()<.48?'#171c1e':'#ffedd5'
     c.globalAlpha=.04+rnd()**6*.26
     c.fillRect(x,y,wood?5+rnd()**5*170:1+rnd()**9*18,.6+rnd()*2)
   }
   if(!wood)for(let j=0;j<530;j++){
     const x=rnd()*w,y=rnd()*h,r=1+9*rnd()**3
     for(let i=0;i<20;i++){
       c.globalAlpha=rnd()*.8;c.fillStyle=i<3?'#715440':'#cac9b8'
       c.fillRect(x+r*rnd()*2,y+r*rnd(),rnd()*4,rnd()*2)
     }
   }
 })
 return new T.MeshStandardMaterial({map,roughness:wood?.88:.51,metalness:wood?0:.19,side:T.DoubleSide})
}
const shared=new Map()
function paint(col,wood=false){
 if(!shared.has(col))shared.set(col,finish(col,wood))
 return shared.get(col)
}
function lathe(rows,steps=40){
 // Each cross section contains points around a closed contour.
 const positions=[],indices=[],uv=[]
 rows.forEach((row,j)=>{
   for(let i=0;i<=steps;i++){
     positions.push(...row(i/steps));uv.push(i/steps,j/(rows.length-1))
     const k=j*(steps+1)+i
     if(i&&j)indices.push(k-steps-2,k-1,k,k-steps-2,k,k-steps-1)
   }
 })
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(indices);g.computeVertexNormals();return g
}
function fittings(root){
 const bins=new Map()
 function add(m,g,x=0,y=0,z=0,rx=0,ry=0,rz=0){
   if(!bins.has(m))bins.set(m,[])
   g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z)
   bins.get(m).push(g.index?g.toNonIndexed():g)
 }
 function box(m,x,y,z,w,h,d,r=.012,...angles){
   add(m,r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),x,y,z,...angles)
 }
 function rod(m,r,...pts){
   const path=new T.CatmullRomCurve3(pts.map(p=>new V(...p)))
   add(m,new T.TubeGeometry(path,pts.length===2?1:pts.length*2,r,8))
 }
 function disk(m,x,y,z,r,h,rx=0,rz=0,n=16){add(m,new T.CylinderGeometry(r,r,h,n),x,y,z,rx,0,rz)}
 function flush(){
   for(const [m,list] of bins){
     const mesh=new T.Mesh(mergeGeometries(list),m)
     mesh.receiveShadow=true;root.add(mesh)
   }
 }
 return {add,box,rod,disk,flush}
}
const metal=(color,metalness=.32,roughness=.39)=>new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide})
const alloy=metal(0xb7bfbb),trim=metal(0x596668),dark=metal(0x22292c,.1),rubber=metal(0x101519,0,.77),red=metal(0xd13b29)
const enamel=metal(0x202935,.35,.21)
enamel.onBeforeCompile=shader=>{
 shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 r=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
   float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
   outgoingLight+=mix(vec3(.009,.013,.012),vec3(.29,.37,.45),smoothstep(.0,.13,r.y))*(.21+rim)*(.64+.36*cos(3.*r.x));
   #include <opaque_fragment>`)
}
function motor(large){
 const engine=new T.Group(),screw=new T.Group()
 const {add,box,rod,disk,flush}=fittings(engine)
 const label=new T.MeshBasicMaterial({map:canvasTexture(512,198,(c,w,h)=>{
   c.fillStyle='#19212a';c.fillRect(0,0,w,h)
   c.fillStyle='#e24732';c.fillRect(0,147,w,17)
   c.fillStyle='#f0f3f6';c.fillRect(0,171,w,4)
   c.font='italic 1000 155px Arial';c.textAlign='center';c.fillText(large?'40':'15',w/2,135)
 })})
 const shell=(rows,m)=>add(m,lathe(rows.map(([y,w,d,z=0])=>u=>{
   const f=n=>Math.sign(n)*pow(abs(n),.54)
   return [w*f(sin(TAU*u)),y,z+d*f(cos(TAU*u))]
 })))
 shell([[.63,.02,.02],[.7,.215,.325],[.78,.254,.369],[.84,.274,.388],[.9,.277,.389],[1.14,.27,.374],[1.235,.243,.348],[1.285,.192,.301],[1.303,.128,.24],[1.306,0,0]],enamel)
 for(const [y,m,r] of [[.79,rubber,.26],[.86,red,.279],[.899,alloy,.279]])
   shell([[y,r,.394],[y+(m===alloy?.006:.026),r,.394]],m)
 add(label,new T.PlaneGeometry(.31,.123),0,.974,-.385,0,PI)
 for(const s of [-1,1]){
   add(label,new T.PlaneGeometry(.346,.134),s*.275,.989,0,0,s*PI/2)
   for(let i=0;i<6;i++)box(rubber,s*.257,1.162,-.193+i*.049,.023,.058,.022,.006,.42)
   rod(trim,.028,[s*.164,.695,.18],[s*.164,.67,.39],[s*.164,.4,.43])
   disk(alloy,s*.164,.447,.42,.048,.095,PI/2)
 }
 box(rubber,0,1.215,-.339,.3,.065,.044)
 box(trim,0,1.284,.095,.105,.032,.17)
 shell([[-.39,.025,.1],[-.22,.065,.19],[.03,.083,.176],[.43,.107,.157],[.59,.138,.18],[.69,.2,.29]],enamel)
 box(dark,0,-.18,0,.27,.025,.52)
 disk(enamel,0,-.32,-.05,.08,.42,PI/2)
 box(dark,0,-.44,-.06,.029,.27,.14,.012,-.3)
 rod(dark,.035,[-.14,.703,.23],[-.06,.696,.58],[.023,.686,.98])
 rod(rubber,.044,[.019,.686,.94],[.057,.68,1.19])
 rod(rubber,.019,[.15,.66,.28],[.29,.87,.41],[.38,.68,.62],[.32,.28,.84])
 flush()
 const prop=fittings(screw)
 prop.disk(alloy,0,0,0,.052,.129,PI/2)
 for(let i=0;i<3;i++){
   const angle=i*TAU/3
   prop.add(alloy,new T.SphereGeometry(1,14,9).scale(.078,.132,.013),-.105*sin(angle),.105*cos(angle),0,0,.66,angle)
 }
 prop.flush();screw.position.set(0,-.32,-.283);engine.add(screw)
 engine.position.set(0,large?0:.094,large?-2.54:-2.465)
 if(!large)engine.scale.setScalar(.79)
 return {engine,screw}
}
export function skiff(scene,large){
 const root=new T.Group(),{add,rod,box,disk,flush}=fittings(root)
 const body=paint(large?'#3894b5':'#59ad83'),inside=paint('#84948e'),oak=paint('#92633d',true),ash=paint('#bf915b',true)
 const {engine,screw}=motor(large);root.add(engine)
 const width=u=>(large?.968:.922)*(1-.078*(1-u)**3-.991*Math.max(0,(u-.536)/.464)**2.32)
 const rim=u=>.589+.158*u**4,z=u=>-2.125+u*5.005
 const hull=(s,u,r,y)=>[s*width(u)*r,y+(rim(u)-.59),z(u)]
 const seq=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n,i))
 const band=(s,m,r1,y1,r2,y2)=>add(m,lathe([u=>hull(s,u,r1,y1),u=>hull(s,u,r2,y2)],52))
 for(const s of [-1,1]){
   for(const [m,r,y,r2,y2] of [[trim,0,-.255,.73,-.112],[body,.73,-.112,.89,.036],[body,.89,.036,.993,.46],[body,.993,.46,1,.59],[alloy,1,.59,.924,.59],[inside,.924,.59,.79,.088],[inside,.79,.088,0,.07]])
     band(s,m,r,y,r2,y2)
   for(const [m,r,y,size] of [[alloy,1,.591,.022],[rubber,1,.545,.021],[alloy,.986,.428,.009],[body,.929,.193,.018],[trim,.92,.575,.013]])
     rod(m,size,...seq(22,u=>hull(s,u,r,y)))
   for(let i=0;i<39;i++)for(const y of [.498,.457,.252]){
     const [a,b,c]=hull(s,i/39,y>.4?1:.95,y)
     disk(alloy,a,b,c,.009,.012,0,PI/2,6)
   }
   for(let i=0;i<9;i++){
     const u=.044+i*.09
     rod(trim,.022,hull(s,u,.76,.121),hull(s,u,.853,.3),hull(s,u,.926,.546))
   }
   for(const u of [.04,.64,.823]){
     const [x,y,a]=hull(s,u,.95,.617)
     disk(alloy,x,y,a,.026,.057);box(alloy,x,y+.027,a,.039,.024,.153)
   }
   rod(ash,.023,[s*.775,.47,-1.47],[s*.799,.49,.93])
   box(oak,s*.771,.465,-1.54,.092,.032,.669,.015)
 }
 for(let i=-4;i<=4;i++)box(i%2?oak:ash,i*.151,.15,-.227,.144,.045,3.54,.005)
 for(const a of [-1.4,0,1.32]){
   for(const x of [-.54,.54])box(trim,x,.311,a,.046,.314,.322,.004)
   for(const i of [-1,1])box(oak,0,.476,a+i*.095,a>1?1.54:1.695,.056,.182)
   for(const x of [-.66,.66])for(const i of [-1,1])disk(alloy,x,.506,a+i*.1,.012,.007)
 }
 box(body,0,.259,-2.116,1.66,.611,.065)
 box(oak,0,.508,-2.135,1.732,.158,.057)
 box(trim,0,.487,-2.184,.54,.236,.055)
 add(body,lathe([-1,1].map(s=>u=>hull(s,.741+.259*u,1,.594)),30))
 disk(alloy,0,.687,2.104,.244,.02,-.096,0,48)
 for(let j=0;j<18;j++)disk(trim,.211*sin(j*TAU/18),.7+.022*cos(j*TAU/18),2.104+.211*cos(j*TAU/18),.009,.008)
 for(let i=0;i<5;i++)rod(ash,.014,...seq(28,u=>[.306+(.112+i*.012)*sin(u*TAU),.65+i*.007+.015*cos(u*TAU),1.807+.16*cos(u*TAU)]))
 if(large){
   const glass=new T.MeshPhongMaterial({color:0xb3d7d3,transparent:true,opacity:.26,shininess:80,side:T.DoubleSide,depthWrite:false})
   for(const x of [-.74,0,.74])rod(alloy,.022,[x,.61,1.76],[x*.91,1.02,1.598])
   rod(alloy,.019,[-.675,1.02,1.598],[.675,1.02,1.598])
   rod(trim,.023,[-.74,.613,1.76],[.74,.613,1.76])
   add(glass,new T.PlaneGeometry(1.37,.432),0,.818,1.682,-.39)
 }
 box(red,.436,.282,-1.827,.469,.25,.364,.044)
 disk(rubber,.56,.431,-1.843,.061,.041)
 box(dark,-.417,.297,-.746,.481,.269,.487,.034)
 box(inside,-.417,.442,-.746,.495,.058,.499)
 box(alloy,-.417,.433,-.492,.075,.082,.021)
 flush();scene.add(root)
 root.userData={engine,screw,large,rev:0,spray:spray(root)}
 return root
}
export function floatHull(craft,time,dt,gas,water,index,towed=false){
 const u=craft.userData,a=craft.rotation.y,{x,z}=craft.position
 u.rev+=(gas-u.rev)*(1-Math.exp(-dt*(gas>u.rev?3:1.55)))
 const power=u.rev,wet=water.uniforms.rain.value
 const sample=(dx,dz)=>{
   const p=x+cos(a)*dx+sin(a)*dz,q=z-sin(a)*dx+cos(a)*dz
   return (.04*sin(.89*p+1.56*q-2.12*time)+.025*sin(-1.78*p+1.08*q-2.66*time))*(1+.63*wet)
 }
 const bow=sample(0,1.46),stern=sample(0,-1.46)
 craft.position.y=-.018+.33*(bow+stern+sample(0,0))+.032*power
 const turn=Math.atan2(sin(a-(u.heading??a)),cos(a-(u.heading??a)))
 u.heading=a
 u.rudder=T.MathUtils.lerp(u.rudder||0,T.MathUtils.clamp(turn/Math.max(.01,dt),-.48,.48),Math.min(1,dt*6))
 craft.rotation.set((stern-bow)*.34-power*(.068+.015*sin(7*time)),a,(sample(.68,0)-sample(-.68,0))*.6+.22*u.rudder*power,'YXZ')
 u.engine.rotation.set(towed?.28:.006*power*sin(time*84),u.rudder*power,.005*power*sin(time*91))
 u.spray(time,power,water.uniforms.night.value)
 u.screw.rotation.z+=dt*power*67
 water.uniforms.boats.value[index].set(craft.visible?x:5000,z,sin(a),cos(a))
 water.uniforms.thrust.value[index]=craft.visible?power:0
}

// Short ballistic jets thrown by the chine and the prop wash.
function spray(root){
 const count=920
 const points=new T.BufferGeometry(),a=new Float32Array(count*3)
 points.setAttribute('position',new T.BufferAttribute(a,3))
 const uniforms={time:{value:0},power:{value:0},light:{value:1}}
 const drops=new T.Points(points,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms,
   vertexShader:`
    uniform float time,power;
    varying float alpha;
    float rand(float x){return fract(sin(x*11.727)*4728.33);}
    void main(){
      float i=float(gl_VertexID),side=mod(i,2.)<.5?-1.:1.;
      float age=fract(rand(i+14.)+time*(1.6+rand(i+5.)));
      bool jet=i<310.;
      float start=jet?-2.56:1.04-2.46*rand(i+12.);
      float z=start-age*power*(2.+rand(i+2.)*4.);
      float x=(jet?.064:.94)+age*power*(.35+1.1*rand(i+3.));
      float y=.065+age*(1.-age)*power*(.69+2.01*rand(i+4.)*rand(i+7.))-.061*z;
      vec4 v=modelViewMatrix*vec4(x*side,y,z,1.);
      gl_Position=projectionMatrix*v;
      gl_PointSize=clamp((4.+15.*rand(i+1.))/max(.1,-v.z),1.,10.);
      alpha=power*.89*(1.-age);
    }`,
   fragmentShader:`
    varying float alpha;
    uniform float light;
    void main(){
      gl_FragColor=vec4(vec3(.91,.97,1.)*light,alpha*(1.-smoothstep(.14,.5,length(gl_PointCoord-.5))));
      #include <colorspace_fragment>
    }`
 }))
 drops.frustumCulled=false;root.add(drops)
 return (time,power,night)=>{
   drops.visible=power>.085
   uniforms.time.value=time;uniforms.power.value=power;uniforms.light.value=1-night*.72
 }
}
