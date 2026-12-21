import * as T from 'three'

// Grow on the measured portrait surface in ring coordinates. Every strand
// follows the same barycentric facial displacement as its root.
export function groom(surface,stride,rows){
 const {position,normal,uv}=surface.attributes
 const xyz=[],rgb=[],indices=[],normals=[],targets=surface.morphAttributes.position.slice(0,4).map(()=>[])
 const {sin,cos,abs,PI}=Math
 let state=216719
 const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
 const V=T.Vector3
 function patch(a,h){
   const x=(a/PI+1)*.5*(stride-1),y=h*rows,dx=x%1,dy=y%1
   const i=Math.floor(y)*stride+Math.floor(x)
   const tri=dx+dy<1?[i,i+1,i+stride]:[i+stride+1,i+stride,i+1]
   const w=dx+dy<1?[1-dx-dy,dx,dy]:[dx+dy-1,1-dx,1-dy]
   const read=att=>{
     const v=new V()
     for(let j=0;j<3;j++)v.addScaledVector(new V().fromBufferAttribute(att,tri[j]),w[j])
     return v
   }
   const pixel=w.reduce((x,k,j)=>x+uv.getX(tri[j])*k,0)*1536
   return {read,pixel}
 }
 const salt=new T.Color(0x665d54),dark=new T.Color(0x181415),warm=new T.Color(0x322924)
 function strand(a,h,region){
   const {read,pixel}=patch(a,h)
   const x=pixel-267,y=11+h*483,ax=abs(x),side=Math.sign(a)
   const beard=region==='beard',brow=region==='brow',top=region==='hair'
   if(beard){
     const edge=398-118*(ax/142)**1.85+4*cos(.09*x)
     if(y<edge+rand()*17-8||ax<62&&y<383||abs(a)>1.67-.47*Math.max(0,(h-.8)*5))return
   }
   if(top&&h>.137+.216*Math.min(1,abs(a)**3)+.246*Math.max(0,-cos(a))+.012*sin(22*a))return
   if(brow&&(ax<25||ax>105||abs(y-(192+.0048*(ax-70)**2))>7))return
   if(region==='lip'&&(ax>64||abs(y-(327+.0029*x*x))>8))return
   const p=read(position),n=read(normal).normalize()
   if(top&&p.z>.045&&h>.145+.068*rand())return
   const scatter=rand()-.5
   const direction=top?new V(.39-.5*sin(a),.25-.8*abs(sin(a)),-.98):
     brow?new V(side,.16+scatter,-.21):beard?new V(-side*.28+scatter*.86,-1,.29+scatter):
     new V(side*.82,-.7+scatter,.15)
   direction.addScaledVector(n,-direction.dot(n)).normalize()
   const across=n.clone().cross(direction).normalize()
   const shifts=surface.morphAttributes.position.slice(0,4).map(read)
   const width=(top?.00065:beard?.00049:.00051)*(.58+rand()*.65)
   const len=(top?.009:beard?.0068:brow?.007:.006)*(.55+.74*rand())
   const color=dark.clone().lerp(warm,rand()*.9)
   const silver=top?.004+.021*Math.max(0,sin(abs(a)))*h*2:beard?.012:.002
   if(rand()<silver)color.lerp(salt,.24+.73*rand())
   const start=xyz.length/3
   for(let j=0;j<3;j++){
     const t=j/2
     const pos=p.clone().addScaledVector(direction,t*len)
       .addScaledVector(across,len*.26*t*t*scatter)
       .addScaledVector(n,len*(.32*sin(t*2.7)+t*(.09+.35*rand())-.099))
     for(const s of j===2?[0]:[-1,1]){
       xyz.push(...pos.clone().addScaledVector(across,s*(1-t*.54)*width).toArray())
       normals.push(...n.toArray())
       rgb.push(...color.clone().multiplyScalar(.64+.55*t).toArray())
       shifts.forEach((v,k)=>targets[k].push(...v.toArray()))
     }
   }
   indices.push(start,start+1,start+2,start+2,start+1,start+3,start+2,start+3,start+4)
 }
 for(let i=0;i<5900;i++)strand((rand()-.5)*3.36,.51+rand()*.477,'beard')
 for(let i=0;i<10500;i++)strand((rand()-.5)*6.28,.018+rand()*.598,'hair')
 for(let i=0;i<720;i++)strand((rand()-.5)*1.75,.355+rand()*.067,'brow')
 for(let i=0;i<670;i++)strand((rand()-.5)*1.04,.634+rand()*.072,'lip')
 const g=new T.BufferGeometry()
 for(const [name,arr] of [['position',xyz],['color',rgb],['normal',normals]])
   g.setAttribute(name,new T.Float32BufferAttribute(arr,3))
 g.setIndex(indices)
 g.morphTargetsRelative=true
 g.morphAttributes.position=targets.map(arr=>new T.Float32BufferAttribute(arr,3))
 const mesh=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.99,side:T.DoubleSide}))
 mesh.name='groom'
 return mesh
}
