import * as T from 'three'
import atlas from './art/fish.png'
const {sin,cos,PI,max,min,abs}=Math
const mix=T.MathUtils.lerp
let map
export const fishReady=new Promise((ok,fail)=>{map=new T.TextureLoader().load(atlas,ok,undefined,fail)})
map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
const scales=new T.MeshStandardMaterial({map,side:T.DoubleSide,roughness:.36,metalness:.1,vertexColors:true})
const shapes=[]
// Stations are [distance along the atlas, back, belly, half breadth].
// The bill and lower jaw are separate from the gill covers forwards.
const profiles=[
 [[207,306,330,3],[232,255,381,16],[277,267,365,25],[350,271,360,35],[427,259,370,49],
  [540,218,413,73],[635,195,438,87],[805,166,465,103],[967,152,460,108],
  [1085,157,456,104],[1175,180,445,98],[1250,216,434,88],[1319,249,418,74],[1363,268,410,62],[1399,288,399,48],[1409,297,395,39],[1419,316,389,21],[1423,330,381,0]],
 [[158,766,792,4],[197,712,829,14],[249,726,811,23],[319,714,819,33],[448,670,855,51],
  [541,674,859,59],[780,665,868,73],[965,669,869,78],[1128,676,860,74],
  [1254,693,852,69],[1320,708,843,60],[1375,728,837,53],[1385,732,836,51],[1397,738,833,44],[1407,753,825,33],[1415,765,816,18],[1420,774,804,0]]
]
function build(pike){
 const length=pike?1505:1412,nose=pike?1522:1459,y0=pike?779:331
 const pos=[],uv=[],rgb=[],idx=[],waveA=[],waveB=[],jaw=[],pulse=[]
 function vertex(u,v,z,flap=0,gape=0,light=1){
   const f=(nose-u)/length,x=.45-f,y=(y0-v)/length
   pos.push(x,y,z/length);uv.push(u/1536,1-v/1024);rgb.push(light,light,light)
   const flex=max(0,f-.126)**1.85
   waveA.push(-flex*.014,0,flex*.17*sin(5.5*f))
   waveB.push(0,.007*flex,flex*.17*cos(5.5*f))
   jaw.push(-abs(gape)*.012,gape*.067,0)
   pulse.push(0,0,flap*.038)
 }
 function grid(n,m,fn){
   const start=pos.length/3
   for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
     fn(i/n,j/m)
     const k=start+j*(n+1)+i
     if(i&&j)idx.push(k-n-2,k-n-1,k,k-n-2,k,k-1)
   }
 }
 function trunk(rows,gape=0){
   const center=new T.CatmullRomCurve3(rows.map(([u,top,bot])=>new T.Vector3(u,top,bot)),false,'catmullrom')
   const widths=new T.CatmullRomCurve3(rows.map(x=>new T.Vector3(x[3],0,0)),false,'catmullrom')
   grid(44,(rows.length-1)*4,(h,t)=>{
     const {x:u,y:top,z:bot}=center.getPoint(t),r=widths.getPoint(t).x
     const c=cos(2*PI*h),s=sin(2*PI*h)
     const v=mix(top,bot,.5-.5*c),z=r*s
     const gill=Math.exp(-(((u-1150)/49)**2))*s*.106
     vertex(u,v,z,gill,gape*t,1-.21*max(0,-c))
   })
 }
 trunk(profiles[+pike])
 if(pike){
   trunk([[1383,731,797,44],[1441,739,780,42],[1491,745,765,34],[1511,750,756,4]],.36)
   trunk([[1380,791,833,48],[1454,805,822,37],[1505,790,804,30],[1519,787,795,4]],-1)
 }else{
   trunk([[1384,282,379,51],[1425,304,352,34],[1450,319,333,22],[1455,325,329,1]],.42)
   trunk([[1383,371,401,50],[1428,366,389,39],[1450,365,380,25],[1458,369,375,2]],-1)
 }
 // Each fan is a set of curved rays from a line on the body to its
 // scalloped outer edge. Paired fins lift away from the flanks.
 function fan(a,b,edge,z=0,lift=0){
   grid((edge.length-1)*3,8,(t,h)=>{
     const u=t*(edge.length-1),k=min(edge.length-2,Math.floor(u))
     const p=[0,1].map(j=>mix(mix(a[j],b[j],t),mix(edge[k][j],edge[k+1][j],u-k),h))
     vertex(...p,z+lift*h+sin(PI*h)*5+sin(49*t)*1.6*h,h*lift/60,0,1.08)
   })
 }
 if(pike){
   fan([243,731],[243,805],[[197,717],[134,678],[69,644],[29,642],[21,677],[35,717],[68,779],[27,867],[22,912],[38,917],[87,905],[163,859],[207,819]])
   fan([322,721],[472,682],[[290,708],[256,690],[244,652],[255,622],[285,598],[315,596],[384,617],[460,669]])
   fan([337,813],[476,844],[[278,828],[261,850],[259,884],[274,922],[302,948],[334,947],[382,926],[455,861]])
   for(const s of [-1,1]){
     fan([649,850],[752,848],[[627,877],[607,908],[610,951],[638,947],[694,917],[740,860]],s*22,s*52)
     fan([1123,843],[1164,841],[[1051,887],[1034,921],[1045,960],[1081,944],[1130,894],[1156,847]],s*34,s*64)
   }
 }else{
   fan([287,280],[287,352],[[211,245],[143,192],[82,167],[55,170],[52,205],[71,260],[94,315],[62,402],[51,444],[55,465],[79,464],[140,441],[234,380]])
   fan([460,258],[650,202],[[375,238],[404,199],[477,133],[518,109],[558,119],[634,191]])
   const spines=[[664,184],[672,140],[695,115],[727,94],[764,75],[799,58],[834,45],[874,38],[917,28],[959,19],[1008,23],[1049,39],[1088,84],[1100,159]]
   const edge=[spines[0]]
   for(const [x,y] of spines.slice(1)){
     const [a,b]=edge.at(-1);edge.push([(x+a)/2,(y+b)/2+13],[x,y])
   }
   fan([654,204],[1112,172],edge)
   fan([475,378],[615,426],[[418,398],[431,462],[441,514],[485,501],[545,469],[602,437]])
   for(const s of [-1,1]){
     fan([945,451],[1083,440],[[912,471],[895,511],[905,563],[945,549],[1001,511],[1070,452]],s*35,s*54)
     fan([1134,354],[1126,401],[[964,324],[936,338],[948,390],[985,411],[1042,409],[1124,395]],s*98,s*52)
   }
 }
 // Wet convex cornea; the iris is sampled from the corresponding species.
 const [ex,ey,depth,r]=pike?[1318,732,53,20]:[1347,303,57,27]
 for(const s of [-1,1])grid(24,7,(t,h)=>{
   const u=cos(t*PI*2)*h,v=sin(t*PI*2)*h
   vertex(ex+r*u,ey+r*v,s*(depth+r*(.66-.67*h*h-.35*u+.29*v)),0,0,1.21)
 })
 const g=new T.BufferGeometry()
 for(const [name,list,n] of [['position',pos,3],['uv',uv,2],['color',rgb,3]])g.setAttribute(name,new T.Float32BufferAttribute(list,n))
 g.setIndex(idx);g.computeVertexNormals();g.morphTargetsRelative=true
 g.morphAttributes.position=[waveA,waveB,jaw,pulse].map(a=>new T.Float32BufferAttribute(a,3))
 return g
}
export function fishModel(pike){
 const o=new T.Mesh(shapes[+pike]??=build(pike),scales)
 o.userData.pike=pike
 return o
}
export function animateFish(o,phase,power,open=0){
 const w=o.morphTargetInfluences
 w[0]=power*cos(phase);w[1]=power*sin(phase)
 w[2]=open+.048*(1+sin(phase*.42));w[3]=sin(phase*.67)*.56
}
