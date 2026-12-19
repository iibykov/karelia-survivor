import * as T from 'three'
import {noise} from './terrain.js'

const {sin,cos,hypot,min,max,floor,PI,abs}=Math
const TAU=2*PI
function sequence(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}

function paint(w,h,draw){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  draw(c.getContext('2d'),sequence(28361))
  const map=new T.CanvasTexture(c)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=2
  return map
}

// Each branch grows from the left edge of its own tile. Make needles and
// leaves in the browser so that the offline build needs no external images.
function foliageMap(){
  return paint(1536,1024,(g,r)=>{
    const line=(x,y,X,Y,w,c)=>{
      g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()
    }
    function leaf(x,y,a,s){
      g.fillStyle=['#a3b973','#d4e48d','#789256','#c2d586','#9ab768'][floor(r()*5)]
      g.beginPath();g.ellipse(x,y,s,s*.53,a,0,TAU);g.fill()
    }
    function spray(x,y,a,len,depth,kind){
      const X=x+cos(a)*len,Y=y+sin(a)*len
      line(x,y,X,Y,1.5+depth*1.6,kind===5?'#b4a08c':'#91855f')
      const count=depth?depth===2?15:7:kind===0?36:kind===2?5:7
      for(let j=0;j<count;j++){
        const f=.07+.93*(j+r()*.7)/count, side=j%2?1:-1
        const u=x+(X-x)*f,v=y+(Y-y)*f
        const angle=a+side*(.57+r()*.77)
        if(depth){
          if(kind===5&&r()<.46)continue
          spray(u,v,angle,len*(.22+.22*r())*(1-.55*f),depth-1,kind)
        }else if(kind===0){
          const l=8+14*r()
          line(u,v,u+cos(angle)*l,v+sin(angle)*l,1.8+r()*2.2,r()<.5?'#879968':'#bdcf9b')
        }else if(kind!==5)leaf(u,v,angle,(kind===2?8:7)+r()*9)
      }
    }
    const tile=(id,fn)=>{
      g.save();g.translate(id%3*512,floor(id/3)*512)
      g.beginPath();g.rect(3,3,506,506);g.clip();fn();g.restore()
    }
    for(const id of [0,1,2,5])tile(id,()=>{
      spray(6,256,0,462,2,id)
      if(id===1)for(let k of [-1,1])spray(47,256,k*.38,340,2,id)
    })
    for(const id of [3,4])tile(id,()=>{
      line(253,510,266,16,8,'#685445')
      for(let j=0;j<68;j++){
        const f=j/68, y=18+f*(id===3?380:303)
        const w=(id===3?25+214*f**.67:202*sin(.25+f*2.7))*(.6+.4*r())
        g.save();g.translate(266-12*f,y);g.scale(j%2?-1:1,1)
        g.rotate(id===3?.15+.24*f:-.32)
        g.drawImage(g.canvas,(id-3)*512,0,512,512,-5,-49,w,98)
        g.restore()
      }
    })
  })
}

function barkMap(){
  const map=paint(512,512,(g,r)=>{
    g.fillStyle='#958576';g.fillRect(0,0,512,512)
    for(let i=0;i<10000;i++){
      const x=r()*512,y=r()*512,w=1+9*r()**3,h=4+55*r()
      g.fillStyle=['#392c278a','#cebc968a','#59433780','#e3cda942'][i%4]
      g.beginPath();g.moveTo(x,y);g.lineTo(x+w,y+h*.35);g.lineTo(x-3,y+h);g.fill()
    }
  })
  map.wrapS=map.wrapT=T.RepeatWrapping
  return map
}

// Assemble indexed meshes per forest cell, rather than a draw call per plant.
class Batch {
  p=[]; uv=[]; color=[]; index=[]
  point(x,y,z,u,v,c,k){
    this.p.push(x,y,z);this.uv.push(u,v);this.color.push(c.r*k,c.g*k,c.b*k)
  }
  quad(a,b,c,d){this.index.push(a,b,c,c,b,d)}
  frond(id,x,y,z,angle,length,rise,width,roll,c){
    const dx=cos(angle),dz=sin(angle), w=width*.5
    const u=id%3/3,v=id<3?.5:0
    const start=this.p.length/3, k=id===2?.41:.66
    for(let j=0;j<=1;j++){
      const X=x+dx*length*j,Y=y+rise*j,Z=z+dz*length*j
      for(const s of [-1,1]){
        this.point(X-s*dz*w*cos(roll),Y+s*w*sin(roll),Z+s*dx*w*cos(roll),
          u+.001+j*.331,v+.001+(s+1)*.249,c,j?1:k)
      }
    }
    this.quad(start,start+1,start+2,start+3)
  }
  crown(id,x,y,z,w,h,angle,c){
    for(let i=0;i<2;i++){
      const u=cos(angle+i*PI/2)*w,v=sin(angle+i*PI/2)*w,n=this.p.length/3
      for(let j=0;j<=1;j++)for(let s of [-1,1]){
        this.point(x+s*u,y+j*h,z+s*v,(id-3+(s+1)*.5)/3,j*.5,c,.55+.45*j)
      }
      this.quad(n,n+1,n+2,n+3)
    }
  }
  pole(a,b,r,tip,c,sides=6){
    const start=this.p.length/3
    const v=new T.Vector3().subVectors(b,a),length=v.length()
    const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize())
    const p=new T.Vector3()
    for(let i=0;i<=sides;i++){
      const angle=TAU*i/sides
      for(let j=0;j<=1;j++){
        const radius=j?tip:r
        p.set(radius*cos(angle),j*length,radius*sin(angle)).applyQuaternion(q).add(a)
        this.point(p.x,p.y,p.z,i/sides,j*length/2,c,j?1:.76)
      }
      if(i){
        const n=start+i*2
        this.quad(n-2,n-1,n,n+1)
      }
    }
  }
  geometry(){
    const g=new T.BufferGeometry()
    for(const [key,values,size] of [['position',this.p,3],['uv',this.uv,2],['color',this.color,3]]){
      g.setAttribute(key,new T.Float32BufferAttribute(values,size))
    }
    g.setIndex(this.index);g.computeVertexNormals();g.computeBoundingSphere()
    return g
  }
  finish(scene,material,shadow){
    if(!this.index.length)return
    const mesh=new T.Mesh(this.geometry(),material)
    mesh.castShadow=shadow;mesh.receiveShadow=true
    scene.add(mesh)
    return mesh
  }
}

export function plantForest({scene,height,land,edge,west,trail,berry,pathD,touch,clock,blob}){
  const r=sequence(807)
  const color=hex=>new T.Color(hex)
  const vec=(x,y,z)=>new T.Vector3(x,y,z)
  const leaves=new T.MeshLambertMaterial({
    map:foliageMap(),vertexColors:true,side:T.DoubleSide,alphaTest:.32
  })
  const wood=new T.MeshLambertMaterial({map:barkMap(),vertexColors:true,side:T.DoubleSide})
  leaves.onBeforeCompile=shader=>{
    shader.uniforms.windTime=clock
    shader.vertexShader='uniform float windTime;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',`#include <begin_vertex>
      float freeEnd=fract(uv.x*3.)*step(.5,uv.y);
      #ifdef USE_INSTANCING
        freeEnd*=.57;
      #endif
      transformed.xz+=vec2(.055,.032)*freeEnd*sin(windTime*1.26+position.x*.57+position.z*.47);`)
  }

  const cells=[]
  const returnPath=[[168,-277],[134,-235],[90,-193],[61,-166],[23,-108],[-30,-63],[-89,-53]]
  const routes=[trail,berry,returnPath]
  function gap(x,z){
    return min(hypot(x-61,z+164)-6,hypot(x,z*1.14)-14,abs(z+5)-2.5+max(0,-x,x-110),
      hypot(x-168,z+277)-7,hypot(x-172,z+285)-4,hypot(x+129,z+38)-5,
      ...routes.map(path=>pathD(x,z,path)-2.4))
  }
  function tree(logs,branches,distant,x,z,h,birch,pine){
    const y=height(x,z)-.23,a=r()*TAU
    const radius=h*(.008+r()*.006), drift=(r()-.5)*h*.18
    const dx=cos(a)*drift,dz=sin(a)*drift
    const at=f=>vec(x+f*dx,y+f*h,z+f*dz)
    const bark=color(birch?0xfff9e6:pine?0xe8c5a5:0xb4a591).multiplyScalar(birch?2.45:.73+r()*.6)
    const green=color(birch?0xc0e999:pine?0x81b590:0x639579).multiplyScalar(.64+r()*.56)
    logs.pole(at(0),at(.076),radius*1.54,radius,bark,7)
    logs.pole(at(.076),at(1),radius,.025,bark,7)
    const open=birch?.43:pine?.58:.19+r()*.18
    for(let i=0;i<9;i++){
      const f=.07+open*r(),p=at(f),b=a+i*2.39
      const w=birch?.25+r()*.7:.19+r()*.88
      const end=vec(p.x+w*cos(b),p.y+w*(birch?.6:r()-.63),p.z+w*sin(b))
      logs.pole(p,end,.018+w*.017,.007,bark,3)
      if(!birch&&w>.46)branches.frond(5,p.x,p.y,p.z,b,w*1.68,end.y-p.y,w,1.3,bark)
    }
    const width=h*(.117+.045*r()),count=birch?24:pine?25:38
    for(let j=0;j<count;j++){
      const t=j/count,f=open+t*(.99-open), p=at(f)
      const b=a+j*2.399+r()*.57
      const span=birch||pine?.28+.72*sin(.52+t*2.62):1.03-.84*t
      const w=width*span*(.76+r()*.56)
      const rise=w*((birch?.52:pine?.19:-.34)+r()*.32)
      const c=green.clone().multiplyScalar(.62+.52*t+r()*.44)
      const size=w*(birch?1.39:1.04)
      branches.frond(birch?1:0,p.x,p.y,p.z,b,w,rise,size,(r()-.5)*.8,c)
      branches.frond(birch?1:0,p.x,p.y,p.z,b,w,rise,size,1.06+r()*.82,c)
    }
    distant.crown(birch?4:3,x,y,z,width*1.22,h*1.05,a,green)
  }
  function bilberry(batch,x,z,h){
    const y=height(x,z)-.065,a=r()*TAU
    const tint=color(r()<.53?0xb5de9c:0x8cbe8c).multiplyScalar(.8+.73*r())
    for(let k=0;k<5;k++){
      const f=a+k*1.257, w=h*(.57+.95*r()), rise=h*(.49+.66*r())
      batch.frond(2,x,y,z,f,w,rise,h*1.62,.31+r()*.87,tint)
      if(k<3){
        const X=x+w*cos(f)*.72,Z=z+w*sin(f)*.72
        blob(X,y+rise*.74,Z,.041,.039,.041,0x444478)
        blob(X+.048,y+rise*.74-.039,Z+.025,.031,.034,.031,0x55568a)
      }
    }
  }

  // A common mesh for the many thousands of small bushes. Only the plants
  // with pickable berries need a precise branch/fruit correspondence.
  const sprig=new Batch(), matrix=new T.Matrix4()
  for(let k=0;k<5;k++){
    sprig.frond(2,0,0,0,k*1.257,.87+.4*sin(k*9),.77+.32*cos(k*8),1.38,.67+.35*sin(k),color(0xffffff))
  }
  const sprigShape=sprig.geometry()
  const size=28
  for(let ix=-196;ix<252;ix+=size)for(let iz=-364;iz<84;iz+=size){
    const logs=new Batch(),branches=new Batch(),distant=new Batch()
    const X=ix+14,Z=iz+14
    if(land(X,Z)<-42)continue
    const inWoods=Z< -20&&X>5
    const density=26+floor(26*noise(X*.033,Z*.033))
    for(let j=0;j<density;j++){
      const x=ix+size*r(),z=iz+size*r()
      if(land(x,z)<3.2||gap(x,z)<0)continue
      const birch=r()<(x< -110?.54:.17)
      const pine=!birch&&r()<.51
      const H=birch?9+9*r():pine?14+9*r():5+14*r()
      tree(logs,branches,distant,x,z,H,birch,pine)
    }
    const random=sequence(7739+ix*121+iz)
    const capacity=touch?630:890
    const bushes=new T.InstancedMesh(sprigShape,leaves,capacity)
    bushes.receiveShadow=true
    let count=0
    for(let j=0;j<capacity;j++){
      const x=ix+random()*size,z=iz+random()*size
      if(land(x,z)<1.9||hypot(x,z*1.14)<14||pathD(x,z,trail)<1.4)continue
      const cover=noise(x*.143,z*.143)+noise(x*.51,z*.51)*.38
      if(cover<(inWoods?.27:.64))continue
      if(abs(z+5)<2.33&&x>0&&x<110)continue
      const rich=1-min(1,hypot(x-77,z+83)/21)
      const h=(.27+cover*.41+rich*.085)*(.57+random()*.56)
      const w=h*(1.14+.55*random())
      matrix.makeRotationY(TAU*random()).scale(vec(w,h,w)).setPosition(x,height(x,z)-.06,z)
      bushes.setMatrixAt(count,matrix)
      bushes.setColorAt(count++,color(random()<.5?0xb1d48b:0x83bb8a).multiplyScalar(.78+random()*.85))
    }
    bushes.count=count
    if(count)scene.add(bushes)
    for(let j=0;j<5;j++){
      const x=ix+size*r(),z=iz+size*r(),a=r()*TAU,len=2+r()*6
      const u=x+len*cos(a),v=z+len*sin(a)
      if(min(land(x,z),land(u,v))<4||min(gap(x,z),gap(u,v))<1||gap((x+u)/2,(z+v)/2)<1)continue
      logs.pole(vec(x,height(x,z)+.12,z),vec(u,height(u,v)+.13,v),.175,.105,color(r()<.4?0xfff7dc:0x95745b))
    }
    cells.push({x:X,z:Z,trunks:logs.finish(scene,wood,true),tops:branches.finish(scene,leaves,true),
      shrubs:bushes,far:distant.finish(scene,leaves,false)})
  }

  // The opposite shore only needs a broken silhouette.
  const skyline=new Batch()
  for(let i=0;i<4900;i++){
    const z=r()*1420-1220,x=r()<.5?edge(z)+4+r()*83:west(z)-4-r()*83
    if(x> -196&&z> -364)continue
    const h=10+r()*15, deciduous=r()<.35
    skyline.crown(deciduous?4:3,x,height(x,z)-1,z,h*(deciduous?.26:.17),h,r()*PI,
      color(deciduous?0x9cc58a:0x76a69a).multiplyScalar(.67+.47*r()))
  }
  for(let j=0;j<900;j++){
    const x=r()*440-185,z=-365-r()*23
    skyline.crown(3,x,3,z,3+3*r(),13+r()*18,r()*PI,color(0x5d805e))
  }
  for(let i=0;i<2700;i++){
    const x=r()*2270-2040,z=-1410-r()*90+32*sin(x*.016)
    const h=14+r()*18
    skyline.crown(3,x,0,z,5+r()*4,h,r()*PI,color(0x5d805e))
  }
  skyline.finish(scene,leaves,false)
  const fruit=new Batch()
  for(let i=0;i<240;i++){
    const x=(i<200?77:168)+(r()-.5)*21,z=(i<200?-83:-277)+(r()-.5)*22
    bilberry(fruit,x,z,.49+r()*.25)
  }
  fruit.finish(scene,leaves,false)

  // Young birches at the edges of the worn path.
  function saplings(){
    const crown=new Batch()
    return {
      tuft(x,y,z,w,c,a){
        const tint=color(c).multiplyScalar(2.1)
        for(let i=0;i<5;i++){
          crown.frond(1,x,y,z,a+i*1.257,w*1.52,w*(i*.5-.72),w*2.15,i*.76,tint)
        }
      },
      finish:()=>crown.finish(scene,leaves,false)
    }
  }
  function update(camera){
    for(const c of cells){
      const d=hypot(camera.position.x-c.x,camera.position.z-c.z)
      const close=d<(touch?50:64)
      if(c.trunks)c.trunks.visible=close
      if(c.tops)c.tops.visible=close
      if(c.shrubs)c.shrubs.visible=d<(touch?46:58)
      if(c.far)c.far.visible=!close
    }
  }
  return {update,saplings}
}
