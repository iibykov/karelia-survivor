import {liveLines} from './multiplayer.js'
import {arcs,rates,lineStep,setup,retrieve} from './mechanics.js'
import {depthAt,habitat,spawnFish,swim,snagType} from './lake.js'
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
export const colours=[['Серебро','#d8e6e9'],['Золото','#f7b542'],['Медь','#df7040'],['Чёрный мат','#45505c']]
export const lines=[['0,12 мм',.78],['0,16 мм',1],['0,20 мм',1.22]]
export const prices=[410,490,320,140]
export function rigName(L){
 return lures[L.slot].name+(L.slot<2?' · '+colours[L.paint??L.slot][0]:'')
}
export function prepare(L){
 L.wear??=[0,0];L.arc??=1;L.rate??=1
 L.paint??=L.slot===1?1:0;L.gauge??=1;L.leader??=0;L.mates??=[]
 L.position??={x:0,y:0};L.anchored??=true
 for(const row of L.board){row.cost??=0;row.lost??=0}
 return L
}
export function groundDepth(site,d,a){return depthAt(site,d*sin(a),d*cos(a))}
export function catchSize(pike,r){
 const v=r(),u=r()
 const g=pike?420+2080*(.12+.88*u)*v**.59:
   v<.64?300+150*(u+r())*.5:v<.83?140+160*u:v<.96?680+140*u:820+180*u
 return {name:pike?'Щука':'Окунь',grams:Math.round(g/10)*10}
}
export function fishingBook(player){
 return prepare({slot:0,rig:1,brake:.64,stock:player===3?[3,3,1,1]:[2,2,1,1],board:Array.from({length:6},()=>({n:0,total:0,best:0})),
    owner:player,seconds:0,casts:0,losses:0,records:[],spot:0})
}
export function scoreFish(log,id,fish){
 const line=log.board[id]
 line.n++;line.total+=fish.grams;line.best=max(line.best,fish.grams)
}
export class Spin {
 constructor(log,player,r=Math.random,easy=false){
   this.log=prepare(log);this.id=player;this.r=r;this.easy=easy;this.fish=true
   this.site=log.spot;this.water=waters[this.site]
   this.surgeSeed=r()*3;this.aim=0;this.power=0;this.elapsed=0;this.streak=0;this.depth=0;this.dist=0
   this.contestants=log.board.map((_,id)=>({id,next:9+r()*32,pose:0}))
   this.boat=log.position;this.motor=false;this.driveX=this.driveY=0;this.course=PI/2
   this.jump=0;this.nextJump=0;this.crank=0;this.spin=0
   this.station=seating(player,log.bow,log.mates)
   this.log.tangles??=0;this.log.freed??=0
   this.targetRange=23;this.updateLines()
   this.phase='ready';this.tension=0;this.message='';this.bend=0
   setup(this)
   this.school=spawnFish(this.site,r,catchSize)
 }
 get strength(){return this.rod.line*lines[this.log.gauge][1]*(1-.003*this.log.wear[this.log.rig])}
 get branches(){
   const p=this.point(6,this.aim)
   return this.site===1&&this.log.arc>0&&Math.abs(p.x)>4.4&&p.y>2&&p.y<15
 }
 get bed(){return habitat(this.site,this.boat.x,this.boat.y)}
 get floor(){return depthAt(this.site,this.boat.x,this.boat.y)}
 get underwaterActive(){return this.underwater&&['retrieve','snag','bite','fight'].includes(this.phase)&&!this.jump}
 point(d=this.dist,a=this.bearing){
   const seat=this.station[0]
   if(['fight','net'].includes(this.phase))a+=this.fishSide*.35
   return {x:this.boat.x+seat.x+d*sin(a),y:this.boat.y+seat.y+d*cos(a)}
 }
 soundDepth(d){
   const p=this.point(d,this.aim+this.wind*this.arc.wind*.015*d/25)
   return depthAt(this.site,p.x,p.y)
 }
 anchor(down){
   if(this.live)return this.command?.('anchor')
   if(this.phase!=='ready')return
   if(this.log.search&&down){
     const probes=this.log.search
     probes.push({x:this.boat.x,y:this.boat.y,rock:this.bed==='rock'})
     if(this.bed==='rock'){this.log.located=probes.length;this.say('Гряда! Теперь можно бросать.',4)}
   }
   this.log.anchored=down;this.motor=false;this.driveX=this.driveY=0
 }
 helm(){
   if(this.live)return this.command?.('engine')
   if(this.phase!=='ready')return
   this.motor=!this.motor;this.course=PI/2;this.log.anchored=false;this.driveX=this.driveY=0
 }
 sail(dt,side,gas){
   if(this.live){this.navX=side;this.navY=gas;return}
   if(this.log.anchored)return
   const b=this.boat,lastX=b.x,lastY=b.y
   const scale=3.2/max(1,hypot(side,gas))
   this.driveX+=(side*scale-this.driveX)*min(1,dt*3)
   this.driveY+=(gas*scale-this.driveY)*min(1,dt*3)
   if(this.motor&&hypot(this.driveX,this.driveY)>.15){
     const delta=Math.atan2(-this.driveX,this.driveY)-this.course
     this.course+=Math.atan2(sin(delta),cos(delta))*min(1,dt*6)
   }
   b.x=clamp(b.x+dt*(this.driveX+this.wind*.045),-20,20)
   b.y=clamp(b.y+dt*(this.driveY+.048),-16,20)
   if(['retrieve','bite','snag','fight'].includes(this.phase)){
     const x=this.dist*sin(this.bearing)+lastX-b.x,y=this.dist*cos(this.bearing)+lastY-b.y
     this.dist=hypot(x,y);this.aim=Math.atan2(x,y)-this.drift
   }
 }
 updateLines(){
   if(this.live)return liveLines(this)
   if(this.station[0].seat!==(this.log.bow?2.16:0)||this.log.mates.some((id,i)=>this.station[i+1].id!==id))this.station=seating(this.id,this.log.bow,this.log.mates)
   this.lines=this.station.map((seat,i)=>i?neighbour(seat,i,this.elapsed):null)
   if(this.phase==='tangle')this.lines[this.knot.index]=this.knot.line
 }
 aimAt(x,y){
   if(this.motor||this.phase!=='ready'&&this.phase!=='charge')return
   x-=this.station[0].x;y-=this.station[0].y
   if(y<1)return
   this.targetRange=clamp(hypot(x,y),this.distanceAt(0),this.distanceAt(1))
   this.aim=clamp(Math.atan2(x,y)-this.wind*this.arc.wind*.015*this.targetRange/25,-.94,.94)
   this.message=''
 }
 forecast(length=this.phase==='charge'?this.range:this.targetRange){
   const angle=this.aim+this.wind*this.arc.wind*.015*length/25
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
 get bait(){
   const {slot,paint}=this.log
   return slot<2?{...lures[slot],colour:colours[paint][1]}:lures[slot]
 }
 get rod(){return rigs[this.log.rig]}
 get bottom(){const p=this.point();return depthAt(this.site,p.x,p.y)}
 get bearing(){return this.aim+this.drift}
 get arc(){return arcs[this.log.arc]}
 get wind(){return this.water.wind*(this.log.rain?1.65:1)}
 get drift(){return this.wind*this.arc.wind*.015*(this.dist/25)}
 get range(){return this.distanceAt(this.power)}
 distanceAt(power){
   const v=8.5+power*10.4+(this.rod.length-2)*2
   return this.arc.range*v*v/9.81*(.81+this.bait.g*.009)
 }
 say(msg,duration=2.3){this.message=msg;this.expires=this.elapsed+duration}
 ready(msg){
   this.phase='ready';this.depth=0;this.dist=0;this.power=0;this.tension=0;this.bend=0
   this.targetFish=null;this.jump=0;this.speed=0;this.streak++;this.say(msg,3.8)
 }
 lost(msg){
   this.log.losses++
   const wear=this.log.wear,i=this.log.rig
   if(!this.easy&&!msg.includes('срезала')){
     wear[i]=min(100,wear[i]+(this.phase==='fight'?35:17))
     if(wear[i]===100)msg='Вершинка сломалась! Открой снасти.'
   }
   const row=this.log.board[this.id];row.cost+=prices[this.log.slot];row.lost++
   this.jump=0;this.targetFish=null
   if(--this.log.stock[this.log.slot]<=0){
     this.phase='empty';this.say(msg+' Запас кончился.',6)
   }else this.ready(msg)
 }
 press(){
   if(this.motor){this.anchor(true);return}
   switch(this.phase){
    case 'ready':
     if(this.log.search&&!this.log.located){this.say('Ищи камни. Заведи мотор и попробуй якорь в другой точке.');break}
     if(this.log.wear[this.log.rig]>=100){this.say('Вершинка сломана. Почини в коробке со снастями.');break}
     this.phase='charge';this.timer=0;this.message='';break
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
     this.fishSide=0;this.run=0;this.stamina=1;this.nextJump=1.2+this.r()*2.2
     this.cut=this.hooked.name==='Щука'&&!this.log.leader&&this.r()<(this.easy?.04:.17)
     this.say('Есть! Держи натяжение, отпускай на рывке.');break
    case 'snag':
     if(this.timer>.24&&this.timer<(this.easy?2.65:1.3)){this.phase='retrieve';this.depth=max(.1,this.bottom-1.6);this.dist-=1;this.say('Отцепилась!')}
     else if(this.timer>1.3)this.lost('Зацеп. Пришлось оборвать.')
     break
    case 'net':
     if(Math.abs(this.fishSide-(this.rim??0))<(this.netGuided?.31:.48)||this.easy||this.helpedBy!=null){
       this.phase='landed'
       this.school=this.school.filter(f=>f!==this.targetFish)
       // A fresh fish can return to this shoal later, even on a long outing.
       const f=this.targetFish
       if(f?.homeX!=null)this.school.push({...f,x:f.homeX,y:f.homeY,z:f.level*depthAt(this.site,f.homeX,f.homeY),
         catch:catchSize(f.pike,this.r),state:'patrol',timer:0,cool:45,seed:6*this.r()})
     }
     else{this.phase='fight';this.dist=4.8;this.say('Ушла из-под обода. Доводи ещё раз!')}
     break
   }
 }
 release(){
   if(this.phase!=='charge')return
   setup(this);this.checked=new Set();this.braked=false;this.distance=this.range;this.phase='flight';this.timer=0
   this.duration=this.arc.hang*(.54+this.distance*.018);this.log.casts++;this.air=1.6
 }
 strike(f){
   this.phase='bite';this.timer=0;f.cool=12
   this.targetFish=f;this.hooked=f.catch??catchSize(f.pike,this.r);this.message=''
 }
 tick(dt,hold=false,side=0,lift=false,gas=0){
   this.elapsed+=dt;this.updateLines()
   this.sail(dt,this.motor?side:0,this.motor?gas:0)
   if(this.motor)side=0
   this.jump=0
   lineStep(this,dt,hold,lift)
   if(this.phase==='fight')this.spin+=dt*8
   swim(this,dt)
   if(this.elapsed>this.expires)this.message=''
   const L=this.log,b=this.bait,R=this.rod
   L.seconds+=dt
   this.companion=null
   for(const c of this.contestants){
     if(this.live||c.id===this.id||this.motor||this.phase==='tangle'&&this.knot.id===c.id)continue
     c.next-=dt;c.pose=max(0,c.pose-dt)
     if(c.next<=0){
       c.next=(23+this.r()*37)*(c.id===1?.59:1)*(this.site===2?1.85:1)
       c.pose=2.6
       if(this.r()<(this.site===1?.18:.09)){
         const row=L.board[c.id]
         row.lost++;row.cost+=prices[Math.floor(this.r()*4)]
         continue
       }
       const fish=catchSize(this.r()<(this.site===1?.56:.26),this.r)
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
     this.air=1.6*(1-k)+this.distance*this.arc.height*k*(1-k)
     if(this.branches&&this.dist>=6&&this.air>2.65){
       this.dist=6;this.phase='snag';this.snag='ветка над водой';this.timer=0;this.speed=0;this.depth=-2.65
       this.say('Ветка! Здесь лучше бросать настильно.');return
     }
     if(k===1){
       this.dist=this.distance;this.phase='retrieve';this.timer=0;this.bottomTime=0;this.speed=0
       // A hard splash scatters shallow fish. A feathered cast lands quietly.
       const p=this.point(),noise=(this.braked?.23:1)*(.72+this.bait.g*.047)*(L.rain?.65:1)
       for(const f of this.school)if(f.z<1.38&&hypot(f.x-p.x,f.y-p.y)<1.9*noise){
         f.state='flee';f.timer=0;f.cool=1.15+1.6*noise;f.escape=Math.atan2(f.x-p.x,f.y-p.y)
       }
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
     // Subsurface drift acts longer on a paused bait, attenuated near the bed.
     const flow=(.047*this.wind+.062*sin(this.elapsed*.43+this.site))*(1-.65*clamp(this.depth/max(.1,this.bottom),0,1))
     this.flow=flow
     this.aim=clamp(this.aim+flow*dt*(hold?.42:1)/max(4,this.dist),-1.42,1.42)
     this.checkLines(false)
     if(this.phase==='tangle')return
     retrieve(this,dt,hold,lift)
     if(this.dist<=1.8){this.ready('Пусто. Смени направление или глубину.');return}
     const obstacle=snagType(this.site,this.point(),this.depth)
     this.bottomTime=obstacle&&hold?this.bottomTime+dt:0
     const wait=obstacle==='коряга'?.095:obstacle==='трава'?.62:this.site===2?2.8:1.32
     if(this.bottomTime>wait){
       this.phase='snag';this.snag=obstacle;this.timer=0;return
     }
   }else if(this.phase==='snag'){
     if(this.timer>(this.easy?4:2.5))this.lost('Леска оборвалась на зацепе.')
   }else if(this.phase==='bite'){
     if(this.timer>(this.easy?2.4:this.id===5?1.52:1.13)){this.phase='retrieve'
       if(this.targetFish)this.targetFish.cool=.85
       this.targetFish=null;this.say('Промедлил. Продолжай проводку.')}
   }else if(this.phase==='fight'){
     const strong=this.hooked.grams/1000
     const surge=max(0,sin(this.timer*2.13+this.surgeSeed)+.24*sin(this.timer*5.2))**3
     this.run=surge*this.stamina
     if(this.cut&&this.timer>1.12){this.lost('Щука срезала приманку. Поставь стальной поводок.');return}
     if(this.hooked.name==='Щука'&&this.dist>3.6){
       const age=this.timer-this.nextJump
       if(age>=0&&age<.82)this.jump=sin(age*PI/.82)
       if(age>=.82)this.nextJump=this.timer+4+this.r()*3
     }
     const drive=(.25+strong*.31+this.run*1.43+this.jump*.56)*3.25/this.strength
     const pull=hold?rates[L.rate]:0
     this.fishSide=clamp(this.fishSide+dt*(sin(this.timer*1.67)*.79+side*1.55-this.fishSide*.54),-1,1)
     const drag=L.brake
     const force=drive*.49+pull*(.33+.46*drag)+(lift?.115:0)+.064*this.pumping+Math.abs(this.fishSide)*.14
     const slip=max(0,force-drag*1.29)
     this.slip+=(slip*2.75-this.slip)*min(1,dt*14)
     this.tension+=dt*4.2*(max(0,force-slip*.43)-this.tension)
     const speed=pull*R.reel*(1.17-.23*strong*this.stamina)+.62*max(0,this.pumping)+(!hold?.29*min(0,this.pumping):0)
     this.dist=min(65,this.dist+dt*(this.slip-speed+.74*this.run))
     this.stamina=max(.22,this.stamina-dt*(.048+.025*pull)/(1+strong*.42))
     this.depth=this.jump>0?-.74*this.jump:min(this.bottom-.1,this.dist*.086,.78)
     this.idle=hold||this.pumping>.15?0:this.idle+dt
     this.slack=this.tension<.19||this.idle>2.1?this.slack+dt:0
     if(this.tension>1.02&&!this.easy)L.wear[L.rig]=min(100,L.wear[L.rig]+dt*8)
     this.stress=this.tension>1?this.stress+dt:max(0,this.stress-dt*1.6)
     if(this.stress>(this.easy?1.26:.45))this.lost('Перетянул. Обрыв! Ослабь фрикцион.')
     else if(this.slack>(this.easy?3.2:1.55))this.ready('Сход! Слишком долго держал слабину.')
     else if(this.dist<=2.4){this.phase='net';this.rim=0;this.netGuided=true;this.helpedBy=null;this.timer=0;this.dist=2.4;this.message=''}
   }else if(this.phase==='net'){
     this.rim=clamp((this.rim||0)+side*dt*1.36,-.94,.94)
     const sideBias=this.hooked?.name==='Щука'?.44:-.39
     this.fishSide=this.helpedBy!=null?.14*sin(this.timer*2):sideBias+.32*sin(this.timer*2.17+.9)+.1*sin(this.timer*4.8)
     if(this.easy||this.helpedBy!=null)this.rim=this.fishSide
     if(this.timer>(this.easy||this.helpedBy!=null?9:6.4)){this.phase='fight';this.dist=6;this.say('Рывок из-под лодки!')}
   }
 }
}
