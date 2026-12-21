// The server owns time, stores, votes, expedition stages and both motors.
// Only bounded numeric progress and an opaque album id survive a restart.
const {land}=require('./shores.cjs')
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
const number=(n,a,b,d=0)=>Number.isFinite(n)?clamp(Math.floor(n),a,b):d
const six=fn=>Array.from({length:6},(_,i)=>fn(i))
const fields=['grams','hits','fish','big','help','cook','wood','berry','bear','fifth','miles','meals','picnic']
function start(r,save){
 const s=save?.v===5?save:{}
 r.score=six(i=>Object.fromEntries(fields.map(f=>[f,number(s.score?.[i]?.[f],0,1e8)])))
 r.week={v:5,trip:/^[\w-]{12}$/.test(String(s.trip))&&typeof s.trip==='string'?s.trip:r.album??r.code,
 day:number(s.day,1,7,1),time:number(s.time,480,1559,480),wood:number(s.wood,0,50,5),
 packs:six(i=>number(s.packs?.[i],0,3)),carry:number(s.carry,0,12),grip:[],badges:number(s.badges,0,127),
 voyages:[0,1].map(i=>{
   const v=s.voyages?.[i],x=number(v?.x,-1410,-82,-170),z=number(v?.z,-1310,45,-43-i*11)
   return {...(land(x,z)<-3?{x,z}:{x:-170,z:-43-i*11}),yaw:-1.85,speed:0,captain:-1,gear:0}
 }),
 raw:number(s.raw,0,100),food:number(s.food,0,80,10),berries:number(s.berries,0,60),
 picnic:number(s.picnic,0,2,2),fed:six(i=>number(s.fed?.[i],0,100,78)),
 bear:number(s.bear,0,4),votes:[],ready:[],done:!!s.done,wet:false,log:[],
 boats:[0,1].map(i=>{
   const b=s.boats?.[i]
   return {x:number(b?.x,-20,20,i*10),y:number(b?.y,-16,20,i*12),fuel:number(b?.fuel,0,100,100),
     captain:-1,motor:false,anchor:true,vx:0,vy:0,course:Math.PI/2+.22*i}
 })}
 r.restUntil=0;r.last=Date.now();r.cool=new Map()
}
const here=r=>[...r.seats.values()].filter(p=>p.socket)
const group=(r,i)=>here(r).filter(p=>p.slot>=0&&Math.floor(p.slot/3)===i).sort((a,b)=>a.slot-b.slot)
function note(w,id,act){w.log.unshift({id,act});w.log.length=Math.min(4,w.log.length)}
function job(r,id,act,bot=false){
 const w=r.week,s=r.score[id]
 if(act==='cook'&&w.wood&&w.raw&&w.food<=75){w.wood--;w.raw--;w.food+=5}
 else if(act==='wood'&&w.wood<=48)w.wood+=2
 else if(act==='berry'&&w.berries<=57)w.berries+=3
 else if(act==='meals'&&w.fed[id]<95&&(w.food||w.berries)){
   w.fed[id]=Math.min(100,w.fed[id]+(w.food?45:18))
   if(w.food)w.food--;else w.berries--
 }else if(act==='picnic'&&w.picnic){w.picnic--;w.fed=w.fed.map(n=>Math.min(n+20,100))}
 else return false
 if(!bot)s[act]++
 if(act!=='meals')w.fed[id]=Math.max(0,w.fed[id]-5)
 note(w,id,act);return true
}
function action(r,p,m){
 const w=r.week,id=p.id
 if(w.done)return
 if(p.pose.activity==='ride'){
   const v=w.voyages[p.pose.vessel]
   if(v?.captain===id&&m.act==='gear')v.gear=(v.gear+1)%3
   return
 }
 if(p.pose.activity==='safe'){
   if(m.act==='grip'&&m.stage===w.carry&&!w.grip.includes(id)&&w.carry<12)w.grip.push(id)
   return
 }
 if(p.slot>=0){
   const i=Math.floor(p.slot/3),b=w.boats[i],team=group(r,i)
   if(b.captain!==id||team[0]!==p)return
   if(m.act==='engine'&&b.fuel>0&&!team.some(u=>u.pose.busy)){
     b.motor=!b.motor;b.anchor=false
   }else if(m.act==='anchor'&&(b.motor||!team.some(u=>u.pose.busy))){
     b.anchor=!b.anchor;b.motor=false
   }
   return
 }
 if(p.pose.activity==='bear'){
   if(m.act==='together'&&m.stage===w.bear&&w.bear<4&&!w.votes.includes(id))w.votes.push(id)
   return
 }
 if(p.pose.activity!=='camp')return
 if(m.act==='pack'&&w.food&&w.packs[id]<3){w.food--;w.packs[id]++;return}
 if(m.act==='snack'&&w.packs[id]&&w.fed[id]<100){w.packs[id]--;w.fed[id]=Math.min(100,w.fed[id]+45);return}
 if(m.act==='pass'){
   const to=r.seats.get(m.to)
   if(to?.socket&&to!==p&&to.pose.activity==='camp'&&w.packs[id]&&w.packs[m.to]<3){
     w.packs[id]--;w.packs[m.to]++;note(w,id,'pass')
   }
   return
 }
 if(m.act==='sleep'){
   w.ready=w.ready.includes(id)?w.ready.filter(n=>n!==id):w.ready.concat(id)
   return
 }
 if(!['wood','berry','cook','picnic','meals'].includes(m.act)||r.cool.get(id)>Date.now())return
 if(job(r,id,m.act))r.cool.set(id,Date.now()+950)
}
function navigate(r,i,dt){
 const b=r.week.boats[i],team=group(r,i),captain=team[0],id=captain?.id??-1
 if(b.captain!==id){b.captain=id;b.motor=false;b.anchor=true}
 if(b.anchor){b.vx=b.vy=0;return}
 const input=captain?.pose,ratio=b.motor&&Date.now()-captain.last<550?(4.3-.42*team.length)/Math.max(1,Math.hypot(input.dx,input.dy)):0
 const k=Math.min(1,dt*3)
 b.vx+=((input?.dx||0)*ratio+.071-b.vx)*k
 b.vy+=((input?.dy||0)*ratio+.039-b.vy)*k
 const speed=Math.hypot(b.vx,b.vy)
 if(b.motor){
   if(speed>.2){
     const delta=Math.atan2(-b.vx,b.vy)-b.course
     b.course+=Math.atan2(Math.sin(delta),Math.cos(delta))*Math.min(1,dt*6)
   }
   b.fuel=Math.max(0,b.fuel-dt*(.09+speed*.16))
   if(!b.fuel){b.anchor=true;b.motor=false}
 }else b.course=Math.PI/2+i*.22
 const other=r.week.boats[1-i],x=clamp(b.x+b.vx*dt,-20,20),y=clamp(b.y+b.vy*dt,-16,20)
 if(Math.hypot(x-other.x,y-other.y)>5.3){
   if(b.motor)r.score[id].miles+=Math.hypot(x-b.x,y-b.y)
   b.x=x;b.y=y
 }
}
function advance(r,now=Date.now()){
 const w=r.week,players=here(r),dt=clamp((now-r.last)/1000,0,1);r.last=now
 if(w.done||!players.length)return
 const haulers=players.filter(p=>p.pose.activity==='safe')
 w.grip=w.grip.filter(id=>haulers.some(p=>p.id===id))
 if(haulers.length>=2&&w.grip.length===haulers.length&&w.carry<12&&now>=(r.restUntil||0)){
   w.carry++;w.grip=[];r.restUntil=now+1200
   if(w.carry===12)note(w,haulers[0].id,'safe')
 }
 for(const i of [0,1]){
   const v=w.voyages[i],team=players.filter(p=>p.pose.activity==='ride'&&p.pose.vessel===i)
   const pilot=team[0],captain=pilot?.id??-1
   if(captain!==v.captain){v.gear=0;v.captain=captain}
   if(!pilot){v.speed=0;continue}
   v.speed+=([0,.33,1][v.gear]-v.speed)*Math.min(1,dt*1.6)
   if(now-pilot.last<600)v.yaw+=pilot.pose.dx*v.speed*dt*.93
   const distance=dt*v.speed*(i?8:12)*(1-.065*(team.length-1))
   const x=v.x+distance*Math.sin(v.yaw),z=v.z+distance*Math.cos(v.yaw)
   const other=w.voyages[1-i]
   if(land(x,z)>-3||z< -1310||z>45||x< -1410||players.some(p=>p.pose.activity==='ride'&&p.pose.vessel!==i)&&Math.hypot(x-other.x,z-other.z)<Math.min(5,Math.hypot(v.x-other.x,v.z-other.z))){
     v.gear=v.speed=0;v.yaw+=Math.PI
   }else{
     v.x=x;v.z=z
     for(const p of team)r.score[p.id].miles+=distance
   }
 }
 const party=players.filter(p=>p.pose.activity==='bear')
 w.votes=w.votes.filter(id=>party.some(p=>p.id===id))
 if(party.length&&w.bear<4&&party.every(p=>w.votes.includes(p.id))){
   w.bear++;w.votes=[]
   if(w.bear===4)for(const p of party)r.score[p.id].bear=1
 }
 const goals=[w.carry===12,r.score.some(s=>s.fish),r.score.some(s=>s.miles>=150),w.bear===4,r.score.some(s=>s.hits>=3),r.score.some(s=>s.cook),!w.picnic]
 if(goals[w.day-1])w.badges|=1<<(w.day-1)
 w.ready=w.ready.filter(id=>players.some(p=>p.id===id&&p.pose.activity==='camp'))
 const hour=Math.floor(w.time/60)
 w.time+=dt*2
 if(Math.floor(w.time/60)>hour){
   w.fed=w.fed.map(n=>Math.max(0,n-4))
   for(let id=0;id<6;id++)if(!players.some(p=>p.id===id)){
     if(w.fed[id]<36)job(r,id,'meals',true)
     else if(id===0&&w.raw&&w.food<14)job(r,id,'cook',true)
     else if(id===2&&w.berries<8)job(r,id,'berry',true)
     else if(w.wood<5)job(r,id,'wood',true)
   }
 }
 if(w.time>=1560||w.ready.length===players.length){
   w.ready=[]
   if(w.day===7){w.done=true;w.time=1559;return}
   w.day++;w.time=480;w.fed=w.fed.map(n=>Math.max(0,n-10))
   for(const b of w.boats)b.fuel=100
 }
 w.wet=[2,4,6].includes(w.day)&&w.time>=820&&w.time<1080
 for(const i of [0,1])navigate(r,i,dt)
}
module.exports={start,action,advance}
