import * as T from 'three'
const {sin,cos,PI}=Math
const gear=[0x963831,0x354938,0xbb7437,0x234d69,0x494654,0x295a7e]
function sleepingBag(parent,x,y,id){
 const points=[],colors=[],faces=[],color=new T.Color(gear[id])
 for(let j=0;j<=54;j++){
   const t=j/54,f=.68+.32*Math.pow(sin(PI*t),.3)
   for(let i=0;i<32;i++){
     const a=PI*i/16,fold=sin(t*57+1.6*sin(a*3+id))*.019+.009*sin(18*a+12*t)
     const high=cos(a)>0
     points.push(x+(.53*f+fold)*sin(a)+.045*sin(t*5+id),y+.055+(.078+fold+(high?.053:0))*cos(a),-1.11+t*2.14+.047*sin(a*3+id))
     const k=(i===9||i===23?.41:i===8||i===24?1.41:1)+fold*6
     colors.push(...color.clone().multiplyScalar(k).toArray())
     if(j){const b=j*32+i,c=j*32+(i+1)%32;faces.push(b-32,b,c,c,c-32,b-32)}
   }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setIndex(faces);g.computeVertexNormals()
 const bag=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.94}))
 parent.add(bag);bag.castShadow=bag.receiveShadow=true
}
export function equipment({box,cy,bar,blob,flush,group,tri,edge,height,scene,clock}){
 const oak=0x6e4935,cream=0xefe2c5,iron=0x272623
 function room(root,b){
   const lining=b?0xb6615c:0x93806a
   for(let i=0;i<22;i++)box(0,2.79,-2.06+i*.191,5.55,.064,.186,lining)
   for(let i=0;i<7;i++)box(0,2.73,-1.92+i*.62,5.58,.098,.064,b?0xe5ac96:oak)
   for(const s of [-1,1]){
     for(let j=0;j<(b?1:2);j++){
       const id=b?(s===1?5:0):s===1?[1,3][j]:[2,4][j]
       const x=1.98*s,y=.91+j*.97
       sleepingBag(root,x,y,id)
       for(const dx of [-.56,.56])for(const z of [-.92,1.58])box(x+dx,y-.42,z,.082,.85,.089,oak)
       blob(x,y+.12,1.34,.53,.127,.31,id===5?0x9cadca:cream)
       // Canvas packs, compression straps and a rolled mat at the foot.
       blob(x+s*.18,y+.32,-.78,.31,.327,.22,gear[id])
       box(x+s*.18,y+.28,-.968,.36,.25,.115,iron)
       for(const dx of [-.147,.147]){
         bar([x+s*.18+dx,y+.11,-1.04],[x+s*.18+dx,y+.56,-.92],.024,0x827668)
         box(x+s*.18+dx,y+.38,-.99,.052,.045,.023,cream)
       }
       cy(x+s*.18,y+.595,-.78,.096,.61,id%2?0x424e40:0x2d3e51,16,1,0,0,PI/2)
     }
     for(const z of [-1.4,-1.18]){
       cy(s*1.1,.55,z,.102,.53,0x343d30,16,1.16)
       cy(s*1.1,.821,z,.118,.016,iron,14)
       blob(s*.99,.361,z,.214,.09,.11,0x222f24)
     }
     for(let j=0;j<3;j++){
       const x=s*(.47+.086*j)
       bar([x,.3,1.55],[x*1.46,2.42,1.84],.014,iron)
       bar([x,.32,1.55],[x*1.057,.62,1.59],.028,0xbc9161)
       cy(x,.66,1.53,.066,.087,0x9d8c68,12,1,PI/2)
     }
   }
   for(const side of [0,1]){
     const p=group(root)
     p.position.set(side?2.667:0,1.981,side?.19:1.946);p.rotation.y=side?PI/2:0
     flush(root)
     box(0,0,0,1.65,.85,.12,oak)
     box(0,0,-.085,1.407,.655,.052,0xbce0d4)
     box(0,0,-.127,.059,.7,.048,oak)
     box(0,-.43,-.071,1.93,.085,.36,oak)
     for(let i=0;i<4;i++){
       cy(-.61+i*.12,-.294,-.164,.052,.185,gear[i],12)
       cy(-.61+i*.12,-.196,-.164,.055,.022,cream,12)
     }
     flush(p)
   }
   bar([0,2.75,.45],[0,2.43,.45],.014,iron)
   cy(0,2.452,.45,.065,.09,iron)
   blob(0,2.358,.45,.064,.086,.064,0xffedb2)
   flush(root)
 }
 function bank(){
   const reeds=group()
   // Damp channel at the foot of the ridge. The ground mesh stays walkable.
   for(let j=0;j<20;j++){
     const x=164+j*.4,z=-277+.31*sin(x*1.45)
     box(x,height(x,z)+.026,z,.52,.082,1.38,0x42352b,0,.18)
     for(const s of [-1,1]){
       const Z=z+s*.8
       blob(x,height(x,Z)+.063,Z,.39,.19,.27,j%2?0x5d6136:0x503d2c)
     }
   }
   cy(167.16,height(167.16,-276.4)+.21,-276.4,.109,.21,0xd4c59f,12,.73,1.27)
   flush(scene)
   for(let j=0;j<720;j++){
     const z=-41+sin(j*135.19)*16
     if(Math.abs(z+41)<3.15)continue
     const x=edge(z)-1.4+1.6*cos(j*71.8),h=.73+.64*sin(j*72)**2
     for(const s of [-1,1]){
       const u=x+.19*sin(j*13)*s
       tri([x-.035,-.2,z],[x+.035,-.2,z],[u,h,z+.19*s],j%2?0x708338:0x98a452)
     }
     if(j%5===1){
       bar([x,-.15,z],[x,h+.19,z],.011,0x7d8b49,4)
       cy(x,h+.16,z,.032,.205,0x70472e)
     }
   }
   const mesh=flush(reeds,false)
   mesh.material=mesh.material.clone()
   mesh.material.onBeforeCompile=shader=>{
     shader.uniforms.seconds=clock
     shader.vertexShader='uniform float seconds;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.x+=.115*pow(max(0.,position.y),1.6)*sin(position.z*1.2+seconds*2.2);')
   }
   for(const [x,z] of [[76,-83],[130,-127],[168,-277],[-83,-48],[-112,-50]]){
     const bushes=group()
     for(let j=0;j<65;j++){
       const X=x+sin(j*14.85)*5,Z=z+cos(j*18.7)*5,Y=height(X,Z)
       blob(X,Y-.049,Z,.39,.16,.53,0x576834)
       for(let n=0;n<6;n++){
         const u=X+.17*cos(n*4),v=Z+.14*sin(n*4)
         tri([u-.046,Y,v],[u+.044,Y,v],[u+.085,Y+.31,v-.095],n%2?0x5b8329:0x799439)
         if(n%2)blob(u,Y+.19,v,.033,.031,.033,0x293d6a)
       }
     }
     for(let j=0;j<4;j++){
       const X=x-5+j*.25,Z=z+2+j
       bar([X,height(X,Z),Z],[X+1.92,height(X+1.92,Z+.77),Z+.77],.15,0x5c4832)
     }
     flush(bushes,false)
   }
 }
 return {room,bank}
}
