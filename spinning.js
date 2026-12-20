import {seating,neighbour,lineFrom,contact} from './casting.js'
// Fishing distances in metres, time in seconds. Bathymetry is illustrative.
const {sin,cos,hypot,min,max,PI}=Math
const clamp=(v,l,h)=>max(l,min(h,v))
export const lures=[
 {name:'Mepps №4',type:'Вертушка',g:9,sink:.68,rise:.33,pike:.23,colour:'#dddcd4'},
 {name:'Mepps №5',type:'Вертушка',g:13,sink:.86,rise:.39,pike:.44,colour:'#e9ae43'},
 {name:'Колебалка',type:'Медь',g:18,sink:1.04,rise:.41,pike:.66,colour:'#d87942'},
 {name:'Джиг',type:'Виброхвост',g:14,sink:1.39,rise:.51,pike:.33,colour:'#99c85b'}
]
export const rigs=[
 {name:'Лёгкий',length:2.13,line:2.7,test:'5–15 г',reel:2.25},
 {name:'Универсал',length:2.40,line:4.2,test:'8–24 г',reel:2.05}
]
export const waters=[
 {name:'Каменная гряда',x:-355.7,z:-769.8,yaw:-1.55,bed:'Камни',maxDepth:6,wind:1.8,hint:'Стая у свала. Начни с №4, дай опуститься на полтора метра.'},
 {name:'Окно у травы',x:-275,z:-246,yaw:-1.92,bed:'Трава',maxDepth:3.6,wind:-3.3,hint:'Вдоль кромки охотится щука. Проведи №5 над травой.'},
 {name:'Тихий плёс',x:-312,z:-662,yaw:-1.7,bed:'Ил',maxDepth:8,wind:2.7,hint:'Ил. Рыбы мало, ищи её джигом у самого дна.'}
]
export function groundDepth(site,d,a){
 const h=site===0?3.7+1.24*sin(d*.22+a*2)-.73*cos(a*4.2):
   site===1?2+.66*cos(d*.19)+.41*sin(a*5):5.3+1.04*sin(d*.16)+.68*cos(a*3)
 return h+.18*sin(1.11*d+a*13)
}
export function catchSize(pike,r){
 const v=r(),u=r()
 const g=pike?420+2080*(.12+.88*u)*v**.59:
   v<.64?300+150*(u+r())*.5:v<.83?140+160*u:v<.96?680+140*u:820+180*u
 return {name:pike?'Щука':'Окунь',grams:Math.round(g/10)*10}
}
export function fishingBook(player){
 return {slot:0,rig:1,brake:.64,stock:player===3?[3,3,1,1]:[2,2,1,1],board:Array.from({length:6},()=>({n:0,total:0,best:0})),
    owner:player,seconds:0,casts:0,losses:0,records:[],spot:0}
}
export function scoreFish(log,id,fish){
 const line=log.board[id]
 line.n++;line.total+=fish.grams;line.best=max(line.best,fish.grams)
}
export class Spin {
 constructor(log,player,r=Math.random,easy=false){
   this.log=log;this.id=player;this.r=r;this.easy=easy;this.fish=true
   this.site=log.spot;this.water=waters[this.site]
   this.surgeSeed=r()*3;this.aim=0;this.power=0;this.elapsed=0;this.streak=0;this.depth=0;this.dist=0
   this.contestants=log.board.map((_,id)=>({id,next:9+r()*32,pose:0}))
   this.station=seating(player,log.bow)
   this.log.tangles??=0;this.log.freed??=0
   this.targetRange=23;this.updateLines()
   this.phase='ready';this.tension=0;this.message='';this.bend=0
   this.school=Array.from({length:[17,14,6][this.site]},(_,i)=>{
     const d=i===0?13:7+29*r(),a=i===0?0:(r()-.5)*1.95
     return {d,a,seed:6*r(),target:.23+r()*.65,pike:r()<[.2,.65,.31][this.site],cool:0}
   })
 }
 updateLines(){
   if(this.station[0].seat!==(this.log.bow?2.16:0))this.station=seating(this.id,this.log.bow)
   this.lines=this.station.map((seat,i)=>i?neighbour(seat,i,this.elapsed):null)
   if(this.phase==='tangle')this.lines[this.knot.index]=this.knot.line
 }
 aimAt(x,y){
   if(this.phase!=='ready'&&this.phase!=='charge')return
   x-=this.station[0].x;y-=this.station[0].y
   if(y<1)return
   this.targetRange=clamp(hypot(x,y),this.distanceAt(0),this.distanceAt(1))
   this.aim=clamp(Math.atan2(x,y)-this.wind*.015*this.targetRange/25,-.94,.94)
   this.message=''
 }
 forecast(length=this.phase==='charge'?this.range:this.targetRange){
   const angle=this.aim+this.wind*.015*length/25
   const player=lineFrom(this.station[0],angle,length)
   let hazard=null
   for(let i=1;i<this.lines.length;i++){
     const line=this.lines[i],risk=contact(player,line)
     if(risk&&(!hazard||risk.probability>hazard.probability))hazard={...risk,line,index:i}
   }
   if(hazard&&this.easy)hazard.probability*=.42
   return {player,hazard}
 }
 checkLines(splash){
   const risk=this.forecast(this.dist).hazard
   if(!risk||(!splash&&!risk.line.casting))return
   const key=risk.id+'-'+risk.turn
   if(this.checked.has(key))return
   this.checked.add(key)
   if(this.r()>=risk.probability)return
   this.knot={...risk,loose:0,move:0,pull:0}
   this.log.tangles++;this.phase='tangle';this.timer=0;this.message=''
 }
 freeLine(){
   this.log.freed++;this.phase='retrieve';this.timer=0
   this.aim=clamp(this.aim+this.knot.away*.16,-.94,.94)
   this.knot=null;this.speed=0;this.bottomTime=0
   this.say('Распутали! Теперь можно мотать.')
 }
 get bait(){return lures[this.log.slot]}
 get rod(){return rigs[this.log.rig]}
 get bottom(){return groundDepth(this.site,this.dist,this.aim)}
 get bearing(){return this.aim+this.drift}
 get wind(){return this.water.wind*(this.log.rain?1.65:1)}
 get drift(){return this.wind*.015*(this.dist/25)}
 get range(){return this.distanceAt(this.power)}
 distanceAt(power){
   const v=8.5+power*10.4+(this.rod.length-2)*2
   return v*v/9.81*(.81+this.bait.g*.009)
 }
 say(msg,duration=2.3){this.message=msg;this.expires=this.elapsed+duration}
 ready(msg){
   this.phase='ready';this.depth=0;this.dist=0;this.power=0;this.tension=0;this.bend=0
   this.streak++;this.say(msg,3.8)
 }
 lost(msg){
   this.log.losses++
   if(--this.log.stock[this.log.slot]<=0){
     this.phase='empty';this.say(msg+' Запас кончился.',6)
   }else this.ready(msg)
 }
 press(){
   switch(this.phase){
    case 'ready':this.phase='charge';this.timer=0;this.message='';break
    case 'flight':
     // Feather the line to stop short of a neighbour.
     if(!this.braked){
       this.braked=true
       this.distance=max(this.dist+min(1.2,this.distance-this.dist),this.distance*.35)
     }
     break
    case 'tangle':
     if(this.knot.move>=1)this.freeLine()
     break
    case 'bite':
     this.phase='fight';this.timer=0;this.tension=.42;this.slack=0;this.stress=0;this.idle=0
     this.fishSide=0;this.run=0;this.stamina=1
     this.say('Есть! Держи натяжение, отпускай на рывке.');break
    case 'snag':
     if(this.timer>.24&&this.timer<(this.easy?2.65:1.3)){this.phase='retrieve';this.depth=max(.1,this.bottom-1.6);this.dist-=1;this.say('Отцепилась!')}
     else if(this.timer>1.3)this.lost('Зацеп. Пришлось оборвать.')
     break
    case 'net':
     if(Math.abs(this.fishSide)<.48||this.easy)this.phase='landed'
     else{this.phase='fight';this.dist=4.8;this.say('Ушла из-под обода. Доводи ещё раз!')}
     break
   }
 }
 release(){
   if(this.phase!=='charge')return
   this.checked=new Set();this.braked=false;this.distance=this.range;this.phase='flight';this.timer=0
   this.duration=.54+this.distance*.018;this.log.casts++;this.air=1.6
 }
 strike(f){
   this.phase='bite';this.timer=0;f.cool=12
   this.hooked=catchSize(f.pike,this.r);this.message=''
 }
 tick(dt,hold=false,side=0,lift=false){
   this.elapsed+=dt;this.updateLines()
   if(this.elapsed>this.expires)this.message=''
   const L=this.log,b=this.bait,R=this.rod
   L.seconds+=dt
   this.companion=null
   for(const c of this.contestants){
     if(c.id===this.id||this.phase==='tangle'&&this.knot.id===c.id)continue
     c.next-=dt;c.pose=max(0,c.pose-dt)
     if(c.next<=0){
       c.next=(23+this.r()*37)*(c.id===1?.59:1)*(this.site===2?1.85:1)
       c.pose=2.6
       const fish=catchSize(this.r()<.28,this.r)
       scoreFish(L,c.id,fish);this.companion={id:c.id,...fish}
     }
   }
   this.timer=(this.timer||0)+dt
   if(['ready','charge'].includes(this.phase)){
     this.aim=clamp(this.aim+side*dt*.69,-.94,.94)
     if(this.phase==='charge')this.power=1-Math.abs(this.timer%2-1)
   }else if(this.phase==='flight'){
     const k=min(1,this.timer/this.duration)
     this.dist=this.braked?min(this.distance,this.dist+dt*6):k*this.distance
     this.air=1.6*(1-k)+this.distance*.52*k*(1-k)
     if(k===1){
       this.dist=this.distance;this.phase='retrieve';this.timer=0;this.bottomTime=0;this.speed=0
       this.checkLines(true)
     }
   }else if(this.phase==='tangle'){
     const k=this.knot
     if(hold){
       k.pull+=dt
       if(k.pull>(this.easy?4:2.4)){this.knot=null;this.lost('Узел затянулся. Потеряли приманку.')}
     }else{
       k.pull=max(0,k.pull-dt*.72)
       k.loose=min(1,k.loose+dt*1.6)
       if(k.loose===1)k.move=clamp(k.move+dt*side*k.away*(this.easy?2.2:1.25),0,1)
       if(k.move>=1&&this.easy)this.freeLine()
     }
   }else if(this.phase==='retrieve'){
     this.checkLines(false)
     if(this.phase==='tangle')return
     this.speed+=((hold?R.reel:0)-this.speed)*min(1,dt*6.2)
     this.dist-=this.speed*dt
     if(this.dist<=1.8){this.ready('Пусто. Смени направление или глубину.');return}
     this.depth=clamp(this.depth+dt*(b.sink-b.rise*this.speed-(lift?1.3:0)),.05,this.bottom)
     const muddy=this.depth>this.bottom-.08
     this.bottomTime=muddy&&hold?this.bottomTime+dt:0
     if(this.bottomTime>(this.site===2?2.8:1.32)){
       this.phase='snag';this.timer=0;return
     }
     if(this.speed<.56)return
     for(const f of this.school){
       f.cool-=dt
       const d=f.d+1.35*sin(.54*this.elapsed+f.seed)
       const a=f.a+.084*cos(.44*this.elapsed+f.seed)
       const gap=hypot(this.dist-d,(this.bearing-a)*d)
       if(f.cool>0||gap>3.1)continue
       const z=groundDepth(this.site,d,a)*(this.site===2?.86:f.target)
       const layer=Math.abs(z-this.depth)
       const pref=f.pike?b.pike:1-b.pike
       const light=L.rain?.92:L.hour===13?.78:1
       const habitat=[.78,.74,.34][this.site]
       const flash=L.rain&&L.slot===1?1.18:L.hour===13&&L.slot===2?1.11:1
       const chance=light*habitat*flash*(.24+pref*1.38)*max(0,1-gap/3.2)*max(0,1-layer/2.1)
       const bonus=(this.id===1?1.29:1)*(this.easy?2.6:1)*(1+min(3,this.streak)*.23)
       if(this.r()<1-Math.exp(-chance*bonus*dt)){this.strike(f);return}
     }
   }else if(this.phase==='snag'){
     if(this.timer>(this.easy?4:2.5))this.lost('Леска оборвалась на зацепе.')
   }else if(this.phase==='bite'){
     if(this.timer>(this.easy?2.4:this.id===5?1.52:1.13)){this.phase='retrieve';this.say('Промедлил. Продолжай проводку.')}
   }else if(this.phase==='fight'){
     const strong=this.hooked.grams/1000
     const surge=max(0,sin(this.timer*2.13+this.surgeSeed)+.24*sin(this.timer*5.2))**3
     this.run=surge*this.stamina
     const drive=(.25+strong*.31+this.run*1.43)*3.25/R.line
     const pull=hold?1:0
     this.fishSide=clamp(this.fishSide+dt*(sin(this.timer*1.67)*.79+side*1.55-this.fishSide*.54),-1,1)
     const drag=L.brake
     const force=drive*.49+pull*(.33+.46*drag)+(lift?.24:0)+Math.abs(this.fishSide)*.14
     const slip=max(0,force-drag*1.29)
     this.tension+=dt*4.2*(max(0,force-slip*.43)-this.tension)
     const speed=pull*R.reel*(1.17-.23*strong*this.stamina)+ (lift?.41:0)
     this.dist=min(65,this.dist+dt*(slip*2.75-speed+.74*this.run))
     this.stamina=max(.22,this.stamina-dt*(.048+.025*pull)/(1+strong*.42))
     this.depth=min(this.bottom-.1,this.dist*.11)
     this.idle=hold||lift?0:this.idle+dt
     this.slack=this.tension<.19||this.idle>2.1?this.slack+dt:0
     this.stress=this.tension>1?this.stress+dt:max(0,this.stress-dt*1.6)
     if(this.stress>(this.easy?1.26:.45))this.lost('Перетянул. Обрыв! Ослабь фрикцион.')
     else if(this.slack>(this.easy?3.2:1.55))this.ready('Сход! Слишком долго держал слабину.')
     else if(this.dist<=2.4){this.phase='net';this.timer=0;this.dist=2.4;this.message=''}
   }else if(this.phase==='net'){
     this.fishSide=.85*sin(this.timer*2.7+.9)
     if(this.timer>(this.easy?9:4.2)){this.phase='fight';this.dist=6;this.say('Рывок из-под лодки!')}
   }
 }
}
