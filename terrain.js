// Local game metres. The walked line is a guide, not the width of the trail.
import * as T from 'three'
const {abs, sin, cos, hypot, min, max, floor, imul} = Math
const blend = (a,b,t) => a+(b-a)*t
function fade(a,b,n) {
  const x = min(1,max(0,(n-a)/(b-a)))
  return x*x*(3-2*x)
}
function hash(x,z) {
  let n = imul(x,73856093)^imul(z,19349663)
  n = imul(n^(n>>>16),0x45d9f3b)
  return ((n^(n>>>16))>>>0)/4294967296
}
export function noise(x,z) {
  const i=floor(x), j=floor(z), u=fade(0,1,x-i), v=fade(0,1,z-j)
  return blend(blend(hash(i,j),hash(i+1,j),u),blend(hash(i,j+1),hash(i+1,j+1),u),v)
}

export function shoreHeight(x,z,d,original) {
  // A low muddy landing with a gradual rise into the trees.
  const shore = fade(55,20,abs(z+41))*fade(54,16,d)*fade(-85,-116,x)*fade(-204,-165,x)
  return blend(original, d*.116+.21*fade(4,17,d)*sin(z*.72+x*.33),shore)
}

function pathWidth(x,z) {
  const wear=.24+.27*noise(x*.31,z*.31)+.19*sin(z*.56-x*.52)
  return wear+fade(-119,-132,x)*.69+fade(-23,-11,x)*.7
}

// Bake the moss, leaf litter and wheel ruts once. A single texture lookup
// replaces the large ochre triangles at the old 2 m terrain resolution.
export function forestFloor(base,edge,pathD,trail,rain) {
  const w=2272, h=832, data=new Uint8Array(w*h*4)
  for(let j=0;j<h;j++) {
    const z=j/8-80, bank=edge(z)
    for(let i=0;i<w;i++) {
      const x=i/8-164, d=x-bank
      if(d< -2) continue
      const r=hypot(x,z*1.14), dist=pathD(x,z,trail)
      const damp=noise(x*.21,z*.21), moss=noise(x*.85,z*.85)
      const grit=hash(i,j),fleck=noise(3*x,3*z)
      const ragged=.46*(fleck-.5)+.37*(grit-.5)+.55*(moss-.5)
      const verge=dist+ragged-pathWidth(x,z)
      let soil=fade(.38,-.16,verge)*(.41+.52*damp+.22*fleck)
      // Worn earth near the tent, islands of ground cover, two wheel tracks.
      const rut=abs(z+5+.22*sin(.37*x)+.22*cos(.12*x))
      const road=fade(-10,7,x)*fade(.7,.19,abs(rut-1.04)+ragged*.57)
      const clearing=fade(15,9,r+ragged*5)*fade(.13,.57,moss*.39+damp*.45+fleck*.16)
      const landing=fade(6,2,hypot((x+133)*.55,z+41)+ragged*3)
      soil=min(1,max(soil,clearing,road,landing))
      const wet=fade(5,.35,d)
      const k=(.61+.28*moss+.24*fleck+.19*grit)*(1-.31*wet)
      const litter=grit>.955?25:0
      const offset=(j*w+i)*4
      data[offset]=k*blend(59+53*damp,131+17*fleck,soil)+litter
      data[offset+1]=k*blend(88+42*damp,104+13*fleck,soil)+litter*.78
      data[offset+2]=k*blend(50+11*moss,78+12*fleck,soil)+litter*.39
      data[offset+3]=255*fade(0,6,min(i,w-i,j,h-j)/8)
    }
  }
  const map=new T.DataTexture(data,w,h)
  map.colorSpace=T.SRGBColorSpace
  map.generateMipmaps=true
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.anisotropy=4
  map.needsUpdate=true
  const material=base.clone()
  material.onBeforeCompile=shader=>{
    shader.uniforms.floorMap={value:map};shader.uniforms.wetGround=rain
    shader.vertexShader='varying vec2 floorUV;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n floorUV=(position.xz+vec2(164.,80.))/vec2(284.,104.);')
    shader.fragmentShader=`varying vec2 floorUV;
      uniform sampler2D floorMap;
      uniform float wetGround;
      float grain(vec2 st) {
        vec3 p=fract(st.xyx*.1031);
        p+=dot(p,p.yzx+33.33);
        return fract((p.x+p.y)*p.z);
      }
      float mossPatch(vec2 st) {
        vec2 i=floor(st), f=smoothstep(0.,1.,fract(st));
        return mix(mix(grain(i),grain(i+vec2(1.,0.)),f.x),
          mix(grain(i+vec2(0.,1.)),grain(i+1.),f.x),f.y);
      }
    `+shader.fragmentShader.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
      vec4 soil=texture2D(floorMap,floorUV);
      vec2 cell=floorUV*vec2(8400.,4368.);
      float detail=1.-smoothstep(.42,1.42,length(fwidth(cell)));
      soil.rgb*=1.+detail*.36*(grain(floor(cell))-.5);
      vec2 world=floorUV*vec2(284.,104.)-vec2(164.,80.);
      float woods=smoothstep(1.,16.,world.x)*smoothstep(8.,30.,-world.y);
      float moss=.44*mossPatch(world*.76)+.30*mossPatch(world*3.)+.26*mossPatch(world*9.);
      vec3 carpet=mix(vec3(.049,.031,.018),vec3(.137,.226,.069),smoothstep(.25,.68,moss));
      carpet*=.77+.34*mossPatch(world*16.)+detail*.32*(grain(floor(cell))-.5);
      diffuseColor.rgb=mix(mix(diffuseColor.rgb,soil.rgb,soil.a),carpet,woods);
      float lichen=smoothstep(.55,.69,moss*.58+mossPatch(world*5.7)*.42);
      float lobes=smoothstep(.22,.72,mossPatch(world*34.));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.29,.32,.196)*(.51+.55*lobes),lichen*lobes*smoothstep(12.,19.,length(world))*.69);
      float rut=abs(abs(world.y+5.+.22*sin(.37*world.x)+.22*cos(.12*world.x))-1.04);
      float track=(1.-smoothstep(.06,.48,rut))*smoothstep(-2.,12.,world.x);
      float pool=smoothstep(.55,.74,mossPatch(world*vec2(.35,1.34))+.22*wetGround)*track;
      float wet=clamp(.17+.49*wetGround+.3*track,0.,1.);
      diffuseColor.rgb*=1.-wet*.34;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.125,.142,.118)+vec3(.063,.089,.129)*mossPatch(world*18.),pool);
      float needle=step(.992,grain(floor(world*vec2(12.,112.))))*detail;
      diffuseColor.rgb+=needle*vec3(.105,.054,.018);`)
  }
  return material
}

// The two boats stay in their original positions. Leave room both for the
// turn beside them and for their side-by-side course through the reeds.
const fairway=[[-131,-41],[-141,-40],[-176,-62],[-264,-143]]
const midChannel=[[-132,-37.5],[-141,-37],[-177.5,-59.5],[-266,-140.5]]
const companion=[[-133,-34],[-141,-34],[-179,-57],[-268,-138]]
export function channelDistance(x,z,pathD) {
  return min(pathD(x,z,midChannel),pathD(x,z,fairway),pathD(x,z,companion),hypot(x+140,z+37)-2.5)
}

export function growBanks({scene,mat,saplings,tri,bar,blob,flush,height,land,pathD,trail,edge,west,clock}) {
  // Independent seed so patches of vegetation never shuffle props in camp.
  const patches=[]
  let seed=2097
  const rand=()=>((seed=imul(seed,1664525)+1013904223>>>0)/4294967296)
  const pick=a=>a[floor(rand()*a.length)]
  const tau=Math.PI*2
  const wind=mat.clone()
  wind.onBeforeCompile=shader=>{
    shader.uniforms.breeze=clock
    shader.vertexShader='uniform float breeze;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',`#include <begin_vertex>
      float gust = sin(position.x*.74 + position.z*.58 + breeze*1.7)
                + .43*sin(position.x*1.7 - position.z*.9 + breeze*2.35);
      transformed.xz += vec2(.058,.024)*gust*smoothstep(.04,1.6,position.y);`)
  }
  // Bent blades, panicles and short leaves. Stagger the outer edge.
  const greens=[0x81933f,0x697f32,0x596e2f,0x899648,0x627633,0x849e43]
  for(let block=-116;block<32;block+=16) {
    const silhouettes=[]
    for(let i=0;i<3200;i++){
      const z=block+rand()*16,d=rand()*56-2,x=edge(z)-d
      const depth=20+22*noise(z*.056,1)+11*noise(x*.093,z*.086)
      if(d>depth||channelDistance(x,z,pathD)<2.92+.48*sin(x*.52+z*.18))continue
      const base=max(-.12,height(x,z)-.06), near=hypot(x+139,z+40)<38
      const h=(.85+.9*noise(x*.3,z*.24)+rand()*.36)*fade(depth+4,depth-5,d)
      const color=pick(greens)
      silhouettes.push([x,base,z,h,color])
      for(let j=0;j<(near?8:5);j++){
        let a=rand()*tau,u=cos(a),v=sin(a)
        let X=x+.24*u,Z=z+.24*v,L=h*(.52+rand()*.52),w=.028+rand()*.039
        let tip=[X+u*L*.27,base+L,Z+v*L*.27]
        const l=[X-v*w,base,Z+u*w],r=[X+v*w,base,Z-u*w]
        if(near){
          const knee=[X+.075*u+v*w*.62,base+L*.55,Z+.075*v-u*w*.62]
          tri(l,r,knee,0x465b29);tri(l,knee,tip,color)
        }else tri(l,r,tip,color)
      }
      if(near&&rand()<.13){
        const y=base+h*1.04
        tri([x-.02,base,z],[x+.02,base,z+.018],[x+.09,y,z],0x746834)
        tri([x+.04,y-.2,z],[x+.12,y-.2,z+.045],[x+.18,y+.1,z],0x977044)
      }
    }
    const reeds=flush(scene,false,wind)
    for(const [x,y,z,h,c] of silhouettes){
      tri([x-.31,y,z-.32],[x+.31,y,z+.32],[x,y+h,z],c)
    }
    const distant=flush(scene,false)
    patches.push({near:reeds,far:distant,x:edge(block+8)-18,z:block+8,range:83})
  }

  // Irregular islands of vegetation along the opposite bank of the inlet.
  for(let i=0;i<5200;i++){
    const z=rand()*235-171, bank=west(z), far=bank+rand()*(7+11*noise(z*.072,1))
    tri([far,-.1,z],[far+1,-.1,z+.41],[far+.35,1.35+rand(),z+.3],pick(greens))
    if(i%11===0){
      const X=bank-2-rand()*13, h=height(X,z), r=2+rand()*4
      blob(X,h+r*.71,z,r*.82,r*1.35,r,pick([0x4c7039,0x325735,0x3c683e,0x577635]),rand())
    }
  }
  flush(scene,false)

  seed=602
  // A sapling with a forked crown, used mainly on the forest fringe.
  function sapling(x,z,H){
    const y=height(x,z)-.09, dx=(rand()-.5)*H*.26
    const clear=hypot(x+129,z+38)>1.9
    const bark=H>5?0xc1bd9f:0x594637
    if(clear)bar([x,y,z],[x+dx,y+H*.88,z],.018*H,bark,5)
    for(let j=0;j<6;j++){
      const a=j*2.4+rand()*.46,r=H*(.07+rand()*.13),u=cos(a),v=sin(a)
      const X=x+dx+u*r,Z=z+v*r,Y=y+H*(.55+j*.068)
      if(clear)bar([x+dx*.6,Y-H*.19,z],[X,Y,Z],.009*H,0x574732,4)
      const w=H*(.13+rand()*.063)
      const color=pick([0x4c732d,0x749339,0x648537,0x425f2b,0x85a444])
      if(clear)saplings.tuft(X,Y,Z,w,color,a)
    }
  }
  // Continuous moss and grass in the shade, patches of bare earth in the sun.
  for(let section=0;section<trail.length-1;section++){
    const [x0,z0]=trail[section], [x1,z1]=trail[section+1]
    const len=hypot(x1-x0,z1-z0), fx=(x1-x0)/len, fz=(z1-z0)/len
    const along=(f,l)=>[x0+fx*f+fz*l,z0+fz*f-fx*l]
    for(let i=0;i<len*82;i++){
      const side=rand()<.5?1:-1,offset=side*(.18+rand()**1.5*8)
      const [x,z]=along(rand()*len,offset)
      const dist=pathD(x,z,trail),gap=dist-pathWidth(x,z)
      if(gap<-.16||hypot(x,z)<14.8||land(x,z)<.54)continue
      const y=height(x,z)-.07, density=noise(x*.73,z*.73)
      const H=(.26+.54*density)*(.52+rand()*.5)*fade(-.38,1.36,gap)
      const color=pick([0x789b39,0x567f36,0x406d37,0x90a642,0x5c8034,0x829642])
      for(let j=0;j<9;j++){
        const a=rand()*tau,u=cos(a),v=sin(a), h=H*(.45+rand()*.7),w=.023+rand()*.037
        const X=x+u*.14,Z=z+v*.14
        tri([X-v*w,y,Z+u*w],[X+v*w,y,Z-u*w],[X+h*u*.65,y+h,Z+h*v*.65],color)
      }
      if(gap>.53&&density>.42&&rand()<.29){
        // Paired tapering leaflets, like the ground cover between the trunks.
        for(let j=0;j<4;j++){
          const a=j*1.57+rand(),u=cos(a),v=sin(a)
          for(let k=1;k<=4;k++){
            const l=k*.095, X=x+u*l,Z=z+v*l,Y=y+.07+H*(.37+k*.17-l*l*2.3)
            for(let s of [-1,1]){
              const w=s*(.17-.022*k)
              tri([X,Y,Z],[X+u*.12,Y+.05,Z+v*.12],[X+u*.15+v*w,Y+.045,Z+v*.15-u*w],color)
            }
          }
        }
      }
      if(dist>2.6&&gap>1.3&&land(x,z)>3.6&&rand()<.047) {
        sapling(x,z,rand()<.16?4.7+rand()*3:1.15+rand()*1.8)
      }
    }
    for(let i=0;i<len*6;i++){
      const [x,z]=along(rand()*len,(rand()-.5)*4.5)
      if(hypot(x,z)<13||land(x,z)<1)continue
      const w=.025+.11*rand()**3
      blob(x,height(x,z)+.012,z,w,w*.52,w*.78,pick([0x95836b,0x635540,0x867c66,0x565e45]))
    }
    if(section>1&&section<13){
      const [x,z]=along(len*.47,section%2?1.45:-1.55),y=height(x,z)
      if(section%3===0){
        blob(x,y+.12,z,.52,.39,.45,0x54422c)
        for(let i=0;i<79;i++){
          const a=i*2.4,r=.51*Math.sqrt(i/79),X=x+r*sin(a),Z=z+r*cos(a),Y=y+.49-.68*r
          bar([X,Y,Z],[X+.077*sin(4*a),Y+.015,Z+.11*cos(4*a)],.011,i%3?0x59422e:0x826347,3)
        }
      }else if(section%3===1){
        for(let j=0;j<4;j++)blob(x+.51*cos(j*5),y+.013,z+.4*sin(j*5),.64,.038,.72,0x383c2c)
      }
      for(let j=0;j<5;j++){
        const a=j*1.23
        let p=[x,y+.16,z]
        for(let k=1;k<=7;k++){
          const X=x+sin(a+.09*sin(k*2))*.275*k,Z=z+cos(a+.09*sin(k*2))*.275*k
          const q=[X,height(X,Z)+.088/k,Z]
          bar(p,q,.083-.01*k,0x594638,6);p=q
        }
      }
    }
    if(len>6){
      const side=rand()<.5?-1:1, [x,z]=along(len*.24,3.8*side), [X,Z]=along(len*.73,2.4*side)
      if(hypot(x,z)>16&&land(X,Z)>4){
        bar([x,height(x,z)+.19,z],[X,height(X,Z)+.08,Z],.116,0x564835,7)
      }
    }
    patches.push({near:flush(scene,false),x:(x0+x1)/2,z:(z0+z1)/2,range:53})
  }
  saplings.finish()
  return camera=>{
    for(const {near,far,x,z,range} of patches){
      const d=hypot(camera.position.x-x,camera.position.z-z)
      near.visible=d<range
      if(far)far.visible=!near.visible&&d<540
    }
  }
}
