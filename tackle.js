import * as T from 'three'
const {sin,cos,PI,max,min}=Math
const vec=(...a)=>new T.Vector3(...a)
const unit=new T.SphereGeometry(1,24,16)
const finish=(color,metalness=.17,roughness=.29)=>new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide})
function metal(color){
 const m=finish(color,.72,.21)
 // A moving sky band and the dark bed reflected by the curved blade.
 m.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 env=inverseTransformDirection(reflect(normalize(-vViewPosition),normal),viewMatrix);
     float sun=pow(max(0.,dot(env,normalize(vec3(-.2,.9,.42)))),22.);
     float glitter=.85*pow(abs(sin(11.*env.y+1.4*env.z)),16.)*smoothstep(.2,.8,env.y);
     float horizon=smoothstep(-.13,.16,env.y+.15*sin(7.*env.x));
     outgoingLight+=diffuseColor.rgb*(.14+.79*horizon+glitter+2.7*sun);
     outgoingLight+=vec3(.75,.95,1.)*sun;
     #include <opaque_fragment>
   `)
 }
 return m
}
const wire=metal(0x9eabb0),steel=metal(0x4e5056),brass=metal(0xb67827),red=finish(0xde2717)
function part(parent,g,m,x=0,y=0,z=0){
 const o=new T.Mesh(g,m);parent.add(o);o.position.set(x,y,z);return o
}
function bead(parent,m,x,y,z,w,h=w,d=w){
 const o=part(parent,unit,m,x,y,z);o.scale.set(w,h,d);return o
}
function group(parent,x=0,y=0,z=0){
 const o=new T.Group();parent.add(o);o.position.set(x,y,z);return o
}
function ring(parent,x,y,r,m=wire){
 return part(parent,new T.TorusGeometry(r,.00135,8,24),m,x,y)
}
function tube(parent,m,r,points){
 const path=new T.CatmullRomCurve3(points.map(p=>vec(...p)))
 return part(parent,new T.TubeGeometry(path,points.length*5,r,8),m)
}
function foil(parent,m,length,width,spoon=false){
 const path=new T.Shape()
 path.moveTo(0,0)
 path.bezierCurveTo(0,-width*.4,-length*.53,-width*1.17,-length*.77,-width*.93)
 path.bezierCurveTo(-length*1.08,-width*.68,-length*1.08,width*.68,-length*.77,width*.93)
 path.bezierCurveTo(-length*.53,width*1.17,0,width*.4,0,0)
 const hole=new T.Path()
 hole.absarc(-.008,0,.0029,0,2*PI)
 path.holes.push(hole)
 const g=new T.ExtrudeGeometry(path,{depth:.001,bevelSegments:2,steps:1,bevelSize:.00055,bevelThickness:.00055,curveSegments:26})
 const p=g.attributes.position
 const press=(x,y)=>.012*sin(-PI*x/length)-.004*(y/width)**2+(spoon?.008*sin(2*PI*x/length):0)
 for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)+press(p.getX(i),p.getY(i)))
 g.computeVertexNormals();part(parent,g,m)
 for(const [a,b] of [[.28,0],[.5,-.35],[.5,.35],[.72,-.5],[.72,0],[.72,.5],[.9,0]]){
   const x=-length*a,y=width*b
   bead(parent,spoon?brass:red,x,y,press(x,y)+.001,.004,.004,.0018)
 }
}
export function lureModel(scene){
 const root=group(scene),spinner=group(root),rotor=group(spinner,.045),blade=group(rotor,.005,0,.01)
 const spoon=group(root,.061),jig=group(root),hook=group(root,-.053)
 const polish=metal(0xffcc48)
 const eye=ring(root,.073,0,.006)
 tube(root,wire,.0014,[[.068,0,0],[.049,0,0],[.026,0,0]])
 tube(spinner,wire,.0016,[[.038,0,0],[0,0,0],[-.054,0,0]])
 for(let j=0;j<7;j++)ring(spinner,.049+j*.0025,0,.0026).rotation.y=PI/2
 ring(rotor,0,0,.007,brass).rotation.x=PI/2
 tube(rotor,brass,.00145,[[0,0,0],[.001,0,.013],[-.003,0,.019],[-.008,0,.014]])
 foil(blade,polish,.087,.024)
 for(const x of [.035,.022,-.033])bead(spinner,x===.022?red:brass,x,0,0,.007)
 bead(spinner,brass,-.007,0,0,.025,.01,.01)
 for(let i=0;i<6;i++)ring(spinner,-.019+i*.005,0,.0097,i%2?steel:brass).rotation.y=PI/2
 foil(spoon,polish,.117,.027,true)
 ring(hook,0,0,.0064);ring(hook,-.009,0,.0056).rotation.x=PI/2
 bead(hook,red,-.023,0,0,.015,.006,.006)
 for(let k=0;k<3;k++){
   const prong=group(hook)
   prong.rotation.x=k*2*PI/3
   tube(prong,steel,.00155,[[-.013,0,0],[-.045,0,0],[-.056,.008,0],[-.054,.018,0],[-.045,.022,0],[-.036,.02,0]])
   const point=part(prong,new T.ConeGeometry(.002,.012,10),steel,-.036,.02)
   point.rotation.z=-1.87
   tube(prong,steel,.00095,[[-.037,.02,0],[-.043,.017,0]])
 }
 const olive=finish(0xa6c544,0,.32),paddle=group(jig,-.041)
 bead(jig,steel,.044,0,0,.021)
 for(const s of [-1,1]){
   bead(jig,brass,.05,.004,.017*s,.008)
   bead(jig,steel,.05,.004,.023*s,.0046)
 }
 tube(jig,steel,.002,[[.039,0,0],[-.032,0,0],[-.043,.02,0],[-.016,.031,0]])
 bead(jig,olive,-.002,0,0,.055,.017,.012)
 bead(paddle,olive,-.029,0,0,.042,.007,.006)
 bead(paddle,olive,-.065,0,0,.007,.024,.014).rotation.z=.34
 function update(m,v,a,air=false){
   const slot=m.log.slot,spin=m.spin??0
   const load=m.phase==='retrieve'?m.blade??min(1,max(0,m.speed*1.05)):m.phase==='fight'?.83:0
   const knock=m.phase==='bite'?Math.exp(-5*m.timer)*sin(m.timer*33):0
   root.position.copy(v)
   root.rotation.set(0,-PI/2-a,air?1.18:slot===3&&m.phase==='retrieve'?-.64*(m.drop??0):m.phase==='bite'?.07+knock*.26:.53-.46*load,'YXZ')
   root.scale.setScalar((slot===0?.73:.88)*(air?1.32:1))
   polish.color.set(m.bait.colour)
   spinner.visible=slot<2;spoon.visible=slot===2;jig.visible=slot===3;hook.visible=slot!==3
   rotor.rotation.x=spin
   blade.rotation.y=.052+(.492+.034*sin(2*spin))*load
   blade.rotation.z=.046*sin(spin*3)*load
   polish.emissive.copy(polish.color).multiplyScalar(.41*load*max(0,cos(spin+.32))**22)
   spoon.rotation.y=.31*cos(spin*.42)
   spoon.rotation.x=sin(spin*.42)*1.32
   paddle.rotation.y=.64*sin(spin*1.16)
   hook.rotation.set(.19*sin(spin*.46),.23*sin(spin*.58),.37*(1-load)+.15*cos(spin*.72))
   return eye.getWorldPosition(vec())
 }
 function contact(slot){
   return slot===3?jig.localToWorld(vec(-.026,.03,0)):hook.localToWorld(vec(-.036,.003,0))
 }
 return {root,update,contact}
}
