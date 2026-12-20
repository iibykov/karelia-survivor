// Plan view in metres: x to the right as seen from behind the player,
// y forward. Keep boat seats, forecast, line contacts and 3D in one frame.
const {sin,cos,min,max,abs,hypot}=Math
const bowFirst=id=>Number(id===2||id===3)
export function seating(player,bow,mates=[]){
 const ids=[0,1,2,3,4].map(i=>i===player?5:i).sort((a,b)=>bowFirst(b)-bowFirst(a))
 if(bow)[ids[0],ids[1]]=[ids[1],ids[0]]
 const seats=[bow?2.16:0,bow?0:2.16,-1.4,2.16,-1.4,0]
 const order=[player,ids[0],ids[2],ids[1],ids[3],ids[4]]
 if(mates.length===2&&new Set([player,...mates]).size===3&&mates.every(id=>ids.includes(id))){
   order.splice(1,5,...mates,...ids.filter(id=>!mates.includes(id)))
 }
 return order.map((id,i)=>{
   const seat=seats[i],offset=seat>2?.36:0,turn=i>=3?.22:0
   return {id,seat,x:(i>=3?10:0)-seat*cos(turn)-offset*sin(turn),
           y:(i>=3?12:0)-seat*sin(turn)+offset*cos(turn)}
 })
}
export function lineFrom(start,angle,length){
 const {x,y,id}=start
 return {id,x,y,angle,length,tx:x+sin(angle)*length,ty:y+cos(angle)*length}
}
// Each neighbour winds in, waits, then casts into a slightly different sector.
export function neighbour(seat,i,time){
 const period=[0,19,23,17,21,24][i]
 const cycle=(time+[0,2.5,6,9,3,7][i])/period,turn=Math.floor(cycle),age=(cycle-turn)*period
 const side=seat.x<0?-1:1
 let angle=[0,seat.seat>2?-.31:.16,.37,-.36,1.04,.37][i]
 angle+=.19*sin(turn*5.2+i*3.1)
 const range=21+5*cos(1.7*turn+3*i)
 const length=age<.85?range*age/.85:max(0,range*(1-(age-.85)/(period-4)))
 const casting=age<.85||age>period-.65
 return {...lineFrom(seat,angle,length),age,turn,side,casting,air:age<.85?range*.12*sin(age/.85*Math.PI):0}
}
// Compare corresponding points along the shared forward span. Parallel casts
// can brush together, diverging ones and lines reeled back to the boat cannot.
export function contact(a,b){
 if(b.length<3||a.length<3||abs(a.angle-b.angle)>1.04)return null
 const lo=max(a.y,b.y)+2.45,hi=min(a.ty,b.ty)
 if(hi<=lo)return null
 const sa=Math.tan(a.angle),sb=Math.tan(b.angle)
 const at=(l,s,y)=>l.x+(y-l.y)*s
 const startGap=at(a,sa,lo)-at(b,sb,lo),endGap=at(a,sa,hi)-at(b,sb,hi)
 const crossed=startGap*endGap<=0
 const gap=crossed?0:min(abs(startGap),abs(endGap))
 const reach=b.casting?2.15:1.75
 if(gap>=reach)return null
 const y=crossed&&sa!==sb?lo-startGap/(sa-sb):abs(endGap)<abs(startGap)?hi:lo
 const x=(at(a,sa,y)+at(b,sb,y))*.5
 const overlap=min(1,(hi-lo)/6),parallel=1-abs(a.angle-b.angle)/1.04
 const probability=min(.94,(crossed?.58:.34)*(1-gap/reach)*(.58+.42*parallel)*overlap+(b.casting?.24*(1-gap/reach):0))
 return {id:b.id,turn:b.turn,probability,x,y,crossed,away:a.x<b.x?-1:1}
}
