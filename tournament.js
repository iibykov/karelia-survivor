// The range uses metres in the target plane, measured from the middle tin.
const {sin,cos,min,max,hypot}=Math
const clip=(x,l,h)=>max(l,min(h,x))
export class Tournament {
 constructor(easy){
   this.easy=easy;this.rack=0;this.ammo=easy?20:14;this.score=0;this.hits=0
   this.combo=0;this.best=0;this.time=0;this.resetRack()
 }
 resetRack(){
   this.time=0;this.fallen=[null,null,null]
   this.x=0;this.y=.32;this.draw=0;this.held=false;this.shot=null
   this.note=['Пробная серия','На подвесе','Порывы ветра'][this.rack]
 }
 get wind(){
   return this.easy?0:[1.85,-2.36,3.8*sin(this.time*1.25)+.85*cos(this.time*2.35)][this.rack]
 }
 target(i,time=this.time){
   const length=.92,phase=(this.easy?.65:1)*(1.57+i*.27)*time+i*1.9
   const angle=this.rack===0?0:sin(phase)*(this.rack===1?.36:.52)
   const x=(i-1)*1.31+sin(angle)*length,y=length*(1-cos(angle))
   return {x,y,angle}
 }
 get force(){return clip(.31+this.draw*.88,.31,1)}
 get flightTime(){return (3.13+this.rack*.5)/(7.2+this.force*7.7)}
 get drift(){return this.wind*this.flightTime**2}
 get drop(){return 4.905*this.flightTime**2}
 aim(x,y){this.x=clip(x,-2.37,2.37);this.y=clip(y,-.49,1.22)}
 press(){
   if(this.shot||this.complete||!this.ammo||this.held)return
   this.held=true;this.draw=0
 }
 release(){
   if(!this.held)return
   this.held=false
   this.shot={x:this.x,y:this.y,duration:this.flightTime,dx:this.drift,dy:this.drop,elapsed:0}
   this.ammo--
 }
 get complete(){return this.fallen.every(Boolean)}
 tick(dt,dx,dy){
   this.time+=dt
   if(!this.shot){
     if(this.held)this.draw+=dt
     const speed=this.held?.94:1.75
     this.aim(this.x+speed*dt*dx,this.y+speed*dt*dy)
     return
   }
   const shot=this.shot
   shot.elapsed+=dt
   if(shot.elapsed<shot.duration)return
   // Resolve at impact time. Moving cans can dodge a perfectly centred sight.
   const x=shot.x+shot.dx,y=shot.y-shot.dy
   let near=Infinity,closest
   for(let i=0;i<3;i++){
     if(this.fallen[i])continue
     const target=this.target(i,this.time-(shot.elapsed-shot.duration))
     const u=x-target.x,v=y-target.y,error=hypot(u,v)
     if(error<near){near=error;closest={u,v}}
     if(Math.abs(u)>(this.easy?.26:.182)||Math.abs(v)>(this.easy?.31:.24))continue
     this.hits++;this.combo++;this.best=max(this.best,this.combo)
     this.fallen[i]={...target,time:this.time}
     const points=100+25*(this.combo-1)+(error<.085?50:0)+this.rack*25
     this.score+=points
     this.note=(error<.085?'В центр! ':'Есть! ')+'+'+points+' · Серия '+this.combo
     this.shot=null;this.draw=0
     return 'hit'
   }
   this.combo=0
   const {u,v}=closest
   this.note='Мимо · '+(Math.abs(u)>Math.abs(v)?u>0?'левее':'правее':v>0?'ниже':'выше')
   this.shot=null;this.draw=0
   return 'miss'
 }
}
