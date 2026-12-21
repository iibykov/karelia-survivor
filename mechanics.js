const {min,max,sin,cos,hypot,abs}=Math
export const arcs=[
 {name:'Настильно',range:.84,wind:.56,hang:.74,height:.29},
 {name:'Обычно',range:1,wind:1,hang:1,height:.52},
 {name:'Навесом',range:.93,wind:1.75,hang:1.28,height:.96}
]
export const rates=[.54,1,1.29]
export const hints=['Ровная подмотка. После паузы разгони лепесток.','Дай №5 разогнаться над травой.','Чередуй потяжки и паузы. Медь играет на падении.','Два оборота, пауза до дна, короткий подъём.']
// A damped blank and a fixed-spool reel. The spool only turns when
// the clutch slips. On a cast the coils peel over its stationary lip.
export function setup(m){
 Object.assign(m,{out:0,belly:0,payout:0,rotor:0,spool:0,slip:0,flex:0,
   flexSpeed:0,blade:0,drop:0,pump:0,pumping:0,action:1,hard:0})
}
export function lineStep(m,dt,hold,lift){
 const phase=m.phase,fight=phase==='fight',cast=phase==='flight',winding=hold&&(fight||phase==='retrieve')
 const load=fight?m.tension:phase==='bite'?.48+.54*sin(34*m.timer)*Math.exp(-3*m.timer):
   phase==='charge'?-.32*m.power:cast?.74*max(0,1-m.timer*4):phase==='snag'?.77:.05+.04*(m.speed||0)
 const k=m.log.rig?175:138
 m.flexSpeed+=((load*(m.log.rig?.94:1.18)-m.flex)*k-12*m.flexSpeed)*dt
 m.flex+=m.flexSpeed*dt
 const previous=m.pump
 m.pump+=((lift?1:0)-m.pump)*min(1,dt*5.4)
 m.pumping=(m.pump-previous)/max(.001,dt)
 const straight=m.dist>0?hypot(m.dist,cast?m.air-1.6:m.depth+1.6):0
 const slack=cast?.022*m.dist:phase==='retrieve'&&!hold?.028*m.dist:0
 m.belly+=((slack+.0019*abs(m.wind)*m.dist)-m.belly)*min(1,dt*(hold?8:3))
 const line=straight+m.belly
 m.payout=(line-m.out)/max(.001,dt)
 m.out=line
 if(!fight)m.slip=0
 if(fight)m.spool-=dt*m.slip/.031
 if(winding){
   const turns=dt*m.rod.reel*rates[m.log.rate]/.77
   m.crank+=turns*6.283
   m.rotor+=turns*32.67
 }
}
export function retrieve(m,dt,hold,lift){
 const n=m.log.slot,b=m.bait
 const step=min(1,dt*6.2)
 const speed=m.rod.reel*rates[m.log.rate]
 m.speed+=((hold?speed:0)-m.speed)*step
 m.dist-=max(0,m.speed*dt-min(m.belly,dt*.41))
 const fast=m.speed>[.68,.89,.49,.35][n]
 const target=n<2?(fast?min(1,m.speed*.78):0):n===2?.41+.59*min(1,m.speed):min(1,m.speed*.76)
 m.blade+=(target-m.blade)*min(1,dt*(n===1?4.5:8))
 m.spin+=dt*m.blade*[37,26,17,28][n]
 const fall=b.sink*(n===2?.84+.16*cos(m.spin*.42):1)
 const drop=fall-b.rise*m.speed-(lift?.81:0)-max(0,m.pumping)*(n===3?.36:.18)
 m.drop+=(drop-m.drop)*min(1,dt*(n===3?10:6))
 m.depth=min(m.bottom,max(.05,m.depth+dt*m.drop))
 if(m.depth>=m.bottom)m.drop=min(0,m.drop)
 m.action=n<2?.36+.78*m.blade:n===2?1+.21*abs(m.drop):m.drop>.4&&m.bottom-m.depth<1.6?1.52:1
}
