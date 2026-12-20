const {abs,min,max,sin,cos}=Math
const clip=(x,l,h)=>max(l,min(h,x))
export function suspension(j,dt,boost){
 const steering=-5-j.lane*.98-j.z
 // Damped lateral motion, traction lost on impact, independent sprung body.
 j.lateral+=dt*(34*steering-9*j.lateral)
 j.z+=dt*j.lateral
 j.bog=max(0,j.bog-dt)
 j.speed+=dt*((j.bog>0?1.4:boost?8.3:5.25)-j.speed)*2.1
 j.vy+=dt*(-83*j.bounce-6.4*j.vy)
 j.bounce+=dt*j.vy
 j.roll+=dt*((-.11*j.lateral+j.bounce*j.bank)-j.roll)*6
 return j.speed*dt
}
export function balanceCrew(m,dt,force,ids,easy){
 const mass=[117,92,76,81,86,84]
 let weight=0,moment=0
 for(let i=0;i<6;i++){
   const k=ids[i],time=m.stay
   const move=sin(.91*time+i*1.83)+.39*cos(time*2.7+.3*k)
   const step=max(0,1-abs(time-(i+1)*1.58)*1.7)
   const x=(i%2?.14:-.14)+move*.12+step*(i%2?.24:-.24)
   m.offsets[i]=x;weight+=mass[k];moment+=x*mass[k]
 }
 const wind=sin(m.stay*2.3)*.84+sin(m.stay*4.15)*.37
 const torque=moment/weight*19+wind+.29
 m.vel+=(torque*(easy?.54:1)+m.lean*.95+force*4.4-m.vel*2.22)*dt
 m.lean=clip(m.lean+m.vel*dt,-1,1)
}
export function chain(m,dt,force,easy){
 // A turn loads the outside of the chain. Drag delays the following boat.
 const current=.51+.85*sin(m.stay*1.56)+.37*cos(m.stay*3.1)
 m.vel+=((current+m.turn*.79)*(easy?.62:1)+force*3.13-m.vel*2.42)*dt
 m.lean=clip(m.lean+dt*m.vel,-1,1)
 m.sway+=dt*(m.lean-m.sway)*2.6
 const load=abs(m.sway)+abs(m.vel)*.2+abs(m.turn)*.12
 m.pull+=dt*(load-m.pull)*4.5
 const stalled=m.pull>.82||abs(m.lean)>.87
 m.throttle+=dt*((stalled?0:.91)-m.throttle)*(stalled?5:1.75)
 return stalled
}
export function safeLoad(m,dt,force,turn,slope,easy,strong){
 const tilt=sin(m.stay*4.7)*.41+.48+turn*1.4+slope*1.8
 m.vel+=dt*(tilt*(easy?.48:1)*(strong?.78:1)+force*3.12+m.lean*.54-2.45*m.vel)
 m.lean=clip(m.lean+dt*m.vel,-1,1)
 m.lift=max(0,m.lift-dt)
 m.hike=m.lift>0?.36*sin(m.lift/1.26*Math.PI):0
 return abs(m.lean)>.78
}
