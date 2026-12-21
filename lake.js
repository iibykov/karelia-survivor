// Fixed lake coordinates. X points right, Y ahead of the fishing spot,
// depths are measured down from the surface. The boat can move independently.
const {sin,cos,hypot,min,max,exp,abs}=Math
const clip=(v,l,h)=>max(l,min(h,v))
export function depthAt(site,x,y){
 const ridge=y+.24*x+1.9*sin(.34*x)
 const h=site===0?3.7+.8*sin(.23*ridge)-1.48*exp(-((ridge-14)**2)/16)+1.4*exp(-((ridge-24)**2)/14):
   site===1?1.52+.8*exp(-x*x/28)+.46*cos(y*.24+x*.08):
   5.2+.67*sin(.28*y)+1.7*exp(-((x+4)**2+(y-18)**2)/40)
 return max(.98,h+.13*sin(.94*y+.37*x)+.12*cos(.72*x))
}
export function habitat(site,x,y){
 if(site===1&&abs(x)>4+sin(.52*y)*1.3)return 'weeds'
 if(site===0&&(abs(y+.24*x+1.9*sin(.34*x)-14)<4||hypot(x,y*1.35)<3.5))return 'rock'
 if(site===2)return 'mud'
 return 'sand'
}
export const timber=[
 [[-4.1,14,2.4,.51],[6.1,23,2.9,-.38],[-11,8,2.1,-.31]],
 [[4.8,11,2.8,-.4],[-6,18,3,.12],[10,25,2.7,.7]],
 [[-3.5,23,4,.9],[3,12,2,-.18]]
]
export function snagType(site,p,depth){
 const gap=depthAt(site,p.x,p.y)-depth
 if(gap<.71)for(const [x,y,length,a] of timber[site]){
   const u=p.x-x,v=p.y-y
   if(abs(u*cos(a)+v*sin(a))<length*.5&&abs(v*cos(a)-u*sin(a))<.32)return 'коряга'
 }
 const bed=habitat(site,p.x,p.y)
 if(bed==='weeds'&&gap<.47)return 'трава'
 if(gap<.09)return bed==='rock'?'камни':'дно'
 return ''
}
export function spawnFish(site,r,size){
 const packs=site===0?[[0,14],[1,22],[-10,19],[12,24],[-6,31],[5,7],[14,14],[-15,9]]:
   site===1?[[1,13],[-3,19],[3,22],[6,10],[-8,10],[13,17],[.8,16]]:
   [[0,12],[-4,22],[10,18],[-13,14]]
 // Moving to the far edge must leave water worth casting into.
 packs.push([-17,32],[17,34],[0,39],[-8,44],[10,42],[-21,3],[20,5])
 return packs.flatMap(([x,y],j)=>{
   const pike=j>0&&(j%3===2||site===1&&(j%2===1||j===6))
   return Array.from({length:pike?1:site===2?2:3},(_,i)=>{
     const X=x+(r()-.5)*3,Y=y+(r()-.5)*3
     const z=depthAt(site,X,Y)*(site===2?.84:.4+.32*r())
     return {x:X,y:Y,homeX:X,homeY:Y,z,pike,catch:size(pike,r),state:'patrol',timer:0,
       seed:6*r(),group:j,level:site===2?.85:.45+.27*r(),heading:r()*6,cool:0}
   })
 })
}
function steer(f,x,y,z,speed,dt,site){
 const dx=x-f.x,dy=y-f.y,dz=z-f.z
 const d=hypot(dx,dy,dz),step=min(1,speed*dt/max(.001,d))
 if(d>.018)f.heading=Math.atan2(dx,dy)
 f.x+=dx*step;f.y+=dy*step;f.z=clip(f.z+dz*step,.12,depthAt(site,f.x,f.y)-.16)
}
function change(f,state){f.state=state;f.timer=0}
export function swim(m,dt){
 const p=m.point(),r=m.r,site=m.site,t=m.elapsed,log=m.log
 const active=m.phase==='retrieve',lure=active&&(m.speed>.46||log.slot>=2&&m.drop>.27)
 const hunters=m.school.filter(f=>f.pike&&f.state==='attack')
 const packs=new Map()
 for(const f of m.school){
   if(f.pike||f.state==='flee')continue
   const pack=packs.get(f.group)??{x:0,y:0,n:0,excited:false}
   pack.x+=f.x;pack.y+=f.y;pack.n++
   if(f.state==='follow'||f.state==='attack')pack.excited=true
   packs.set(f.group,pack)
 }
 let follows=0
 for(const f of m.school){
   f.timer+=dt;f.cool=max(0,f.cool-dt)
   if(f===m.targetFish&&['bite','fight','net'].includes(m.phase)){
     f.x=p.x;f.y=p.y;f.z=m.depth;f.heading=m.bearing+Math.PI;continue
   }
   if(!f.pike&&f.state==='patrol'){
     const hunter=hunters.find(h=>hypot(h.x-f.x,h.y-f.y)<1.9&&abs(h.z-f.z)<.84)
     if(hunter){change(f,'flee');f.cool=2.3;f.escape=Math.atan2(f.x-hunter.x,f.y-hunter.y)}
   }
   const dx=f.x-m.boat.x,dy=f.y-m.boat.y
   const gap=hypot(f.x-p.x,f.y-p.y),vertical=abs(f.z-m.depth)
   if(f.state!=='flee'&&hypot(dx,dy)<(m.motor?6.6:2.1)&&f.z<3.6){
     change(f,'flee');f.cool=4.2
     f.escape=Math.atan2(dx,dy)
   }
   if(f.state==='flee'){
     steer(f,f.x+sin(f.escape)*3,f.y+cos(f.escape)*3,f.z+.48,2.65,dt,site)
     if(f.timer>1.3)change(f,'patrol')
     continue
   }
   if(!active&&f.state!=='patrol')change(f,'patrol')
   if(f.state==='patrol'){
     const a=t*.44+f.group*2
     const pack=packs.get(f.group)
     if(f.pike){
       // Return to cover after a chase, face the bait while lying in wait.
       steer(f,f.homeX+.06*sin(a),f.homeY,f.level*depthAt(site,f.homeX,f.homeY),.58,dt,site)
       if(active&&gap<5)f.heading=Math.atan2(p.x-f.x,p.y-f.y)
     }else{
       const pull=pack?.excited?.6:.24
       const x=f.homeX+1.55*sin(a)+.43*sin(f.seed+t),y=f.homeY+cos(a*.7+f.seed)
       steer(f,x+(pack.x/pack.n-x)*pull,y+(pack.y/pack.n-y)*pull,depthAt(site,x,y)*f.level+.12*sin(a+f.seed),.91,dt,site)
     }
     if(!lure||f.cool>0||gap>4.1||vertical>1.65)continue
     const pref=f.pike?m.bait.pike:1-m.bait.pike
     const finish=log.slot<2?log.paint:log.slot===2?2:1
     const flash=log.rain?[.92,1.22,1,1.16][finish]:log.hour===13?[.75,.89,1.15,1.21][finish]:[1.16,1.07,1,.86][finish]
     const visibility=(log.leader===1&&!f.pike?.83:1)*[1.11,1,.89][log.gauge]
     const bonus=(m.id===1?1.32:1)*(m.easy?2.45:1)*(1+min(4,m.streak)*.24)
     const retry=f.again>t?3.5:1
     const feeding=log.hour==null?1:log.hour<10||log.hour>=18&&log.hour<22?1.18:log.hour>=22?.63:log.rain?1.03:.86
     const chance=feeding*m.action*(pack?.excited?1.85:f.pike&&gap<2.8?1.6:1)*retry*[.21,.38,.32][site]*(.4+pref)*flash*visibility*bonus*(1-gap/4.2)*(1-vertical/1.7)
     if(r()<1-exp(-chance*dt)){change(f,'follow');f.interest=f.pike?.12+.25*r():.47+r()*.94}
   }else if(f.state==='follow'){
     follows++
     const z=clip(m.depth,.18,m.bottom-.13)
     steer(f,p.x+.43*sin(m.bearing),p.y+.43*cos(m.bearing),z,f.pike?5.4:3.26,dt,site)
     if(gap>5.1||vertical>2||f.timer>4.6){
       change(f,'patrol');f.cool=1.6
     }else if(gap<.9&&vertical<.52&&f.timer>f.interest){
       if(r()<(m.easy?.95:f.pike?.79:.68))change(f,'attack')
       else{change(f,'patrol');f.cool=.52;f.again=t+1.6;m.say('Развернулась… Попробуй короткую паузу.',1.4)}
     }
   }else if(f.state==='attack'){
     follows++
     steer(f,p.x,p.y,m.depth,5.6,dt,site)
     if(hypot(f.x-p.x,f.y-p.y,f.z-m.depth)<.22){
       change(f,'patrol');m.strike(f);break
     }
     if(f.timer>1.3){change(f,'patrol');f.cool=.7}
   }
 }
 m.follows=follows
}
