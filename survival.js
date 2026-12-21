import {jobs} from './camp.js'

// All times here are simulated minutes. Work, weather and the fire advance
// on the same clock, including when a meal or a long walk skips time.
const clamp=n=>Math.max(0,Math.min(100,n))
export const clock=m=>[Math.floor(m/60)%24,Math.floor(m%60)].map(n=>String(n).padStart(2,'0')).join(':')
export const names=['Чих','Андрей','Ржавый','Карел','СТС','Иваныч']
export const items={water:'Чистая вода',raw:'Озёрная',wood:'Поленья',food:'Порции',fish:'Рыба',mush:'Лисички',fruit:'Черника',bar:'Пикник'}
export function expedition(player,seed=0){
 return {player,seed,day:1,time:480,fraction:0,mark:'table',fire:65,
   hunger:57,thirst:71,heat:82,power:92,mood:65,covered:false,
   bag:{water:4,raw:0,wood:3,food:6,fish:0,mush:0,fruit:0,bar:0},
   work:{},mate:null,today:{},bonds:Array(6).fill(0),last:{},album:{},events:[],
   totals:{meals:0,fish:0,jobs:0,nights:0,raids:0},journal:[],settled:0,casts:0,seconds:0}
}
export const storm=w=>{
 const base=[930,670,1080,0,770,970,0][(w.day-1+w.seed)%7]
 return base&&base+Math.round(58*Math.sin(w.day*9.13+w.seed*4.3))
}
export const intensity=w=>rainAt(w)?.58+.31*Math.sin(w.time*.109+w.seed)+.09*Math.cos(w.time*.039):0
export const rainAt=w=>!!storm(w)&&w.time>=storm(w)&&w.time<storm(w)+140
export function record(w,line,id){
 w.events.unshift({time:clock(w.time),day:w.day,line,id})
 w.events.length=Math.min(32,w.events.length)
 if(id!=null)w.last[id]=line
 return line
}
export function change(w,stats){
 for(const [k,n] of Object.entries(stats))w[k]=clamp(w[k]+n)
}
export function bond(w,id,amount=1){
 if(id!=null&&id!==w.player)w.bonds[id]=Math.min(12,w.bonds[id]+amount)
}
const lengths={fish:100,wood:50,water:45,berries:70,pan:35,tea:25}
const shortages={pan:'Нужны рыба и горящий костёр.',tea:'Нужны озёрная вода и огонь.'}
export function need(w,task){
 if(task==='pan'&&(!w.bag.fish||!w.fire)||task==='tea'&&(!w.bag.raw||!w.fire))return shortages[task]
 return ''
}
export function condition(w,id){
 const stats=w.company??=names.map(()=>({energy:92,mood:66,recall:null}))
 return stats[id]
}
export function duration(w,id,task){
 return Math.round(lengths[task]*(condition(w,id).energy<40?1.35:1)*(jobs[id]===task?.74:1)*(w.bonds[id]>=3?.8:1))
}
export function assign(w,id,job,automatic=false){
 if(w.player===id||w.mate===id||w.work[id]||need(w,job)||!lengths[job]||w.today['jobs'+id]>=2)return false
 w.work[id]={job,automatic,start:w.time,end:w.time+duration(w,id,job)}
 w.today['jobs'+id]=(w.today['jobs'+id]||0)+1
 return true
}
function done(w,id){
 const {job,automatic}=w.work[id],b=w.bag
 delete w.work[id]
 if(need(w,job)){
   record(w,job==='tea'?'Чайник пока пуст. '+need(w,job):'Ужин отложил. '+need(w,job),id)
   return
 }
 const expert=jobs[id]===job
 let line
 switch(job){
   case 'wood':b.wood+=expert?4:3;line='Принёс дрова. Поленьев в запасе — '+b.wood+'.';break
   case 'water':b.raw+=expert?6:4;line='Набрал воды у лодок. Надо вскипятить.';break
   case 'fish':b.fish+=expert?2:1;line=expert?'Два окуня с берега.':'Есть окунь!';break
   case 'berries':b.fruit+=expert?3:2;line='Принёс чернику к чаю.';break
   case 'pan':b.fish--;b.food+=expert?8:6;line='Рыба на столе. На всех хватит.';break
   case 'tea':{
     const n=Math.min(b.raw,expert?6:4)
     b.raw-=n;b.water+=n;line='Вскипятил воду. Кружек в запасе — '+b.water+'.';break
   }
 }
 const friend=condition(w,id)
 friend.energy=clamp(friend.energy-22);friend.mood=clamp(friend.mood+(expert?9:-6))
 friend.recall={day:w.day,line}
 w.jobsBy??=Array(6).fill(0)
 w.jobsBy[id]++
 w.totals.jobs++
 if(!automatic)bond(w,id)
 record(w,line,id)
 // A catch or a can of water gives someone else a reason to take over.
 const follow={fish:'pan',water:'tea'}[job]
 if(!follow||w.time>1300||need(w,follow)||Object.values(w.work).some(o=>o.job===follow))return
 const partner=names.map((_,i)=>i).filter(i=>i!==id&&i!==w.player&&i!==w.mate&&!w.work[i]&&condition(w,i).energy>=38)
   .sort((a,b)=>Number(jobs[b]===follow)-Number(jobs[a]===follow)||w.bonds[b]-w.bonds[a])
 for(const other of partner)if(assign(w,other,follow,true)){
   const f=condition(w,other)
   const ties=f.ties??=Array(6).fill(0)
   ties[id]=Math.min(6,ties[id]+1)
   const reply=follow==='pan'?'Рыбу оставь мне, сковорода уже горячая.':'Канистру давай сюда. Я поставлю чайник.'
   f.promise={day:w.day,id,line:reply}
   friend.mood=clamp(friend.mood+5)
   w.work[other].end-=ties[id]*2
   record(w,names[id]+', '+reply,other)
   break
 }
}
function initiative(w){
 const b=w.bag,all=Object.values(w.work).map(o=>o.job)
 const jobsNeeded=[
   b.wood<2&&'wood',b.water<=1&&(b.raw?'tea':'water'),
   b.food<6&&(b.fish?'pan':'fish'),!b.fruit&&'berries'
 ]
 for(const task of jobsNeeded){
   if(!task||all.includes(task)||need(w,task))continue
   const first=jobs.indexOf(task)
   for(let j=0;j<6;j++){
     const id=(first+j)%6
     if(condition(w,id).energy<32||!assign(w,id,task,true))continue
     record(w,{wood:'Схожу за дровами.',water:'Заберу канистру к лодкам.',tea:'Я за чайником присмотрю.',pan:'Пойду жарить.',fish:'Пойду покидаю с берега.',berries:'Схожу за сладким.'}[task],id)
     return
   }
 }
}
export function advance(w,minutes,{camp=false,active=false,boat=false,easy=false}={}){
 w.fraction+=minutes
 const count=Math.floor(w.fraction)
 w.fraction-=count
 for(let i=0;i<count&&w.time<1680;i++){
   const wasWet=rainAt(w)
   w.time++
   const rain=rainAt(w),cold=w.time>=1230
   if(w.time%30===0)for(let id=0;id<6;id++){
     const c=condition(w,id)
     c.energy=clamp(c.energy-(cold?5:1)-(w.mate===id?1:0))
     c.mood=clamp(c.mood+(w.today.shared?1:0)-(rain?(id===3?6:1):0))
   }
   if(rain!==wasWet)record(w,rain?'Пошёл дождь. Дрова будут гореть быстрее.':'Дождь кончился.')
   w.fire=Math.max(0,w.fire-(rain?1.55:1))
   const rate=(easy?.68:1)*(w.mood>=80?.86:w.mood<25?1.12:1)
   const drained=w.thirst<18||w.hunger<18||w.heat<20
   change(w,{hunger:-.093*rate,thirst:-(active?.168:.122)*rate,
     power:-(active?.077:.042)*rate-(drained?.15:0),
     heat:camp&&w.fire?.39:rain||cold?-(boat?.29:.18)*rate:boat?-.042:.072,
     mood:drained?-.087:-.007})
   for(const id of Object.keys(w.work)){
     if(boat&&+id===w.mate){w.work[id].start++;w.work[id].end++}
     else if(w.work[id].end<=w.time)done(w,+id)
   }
   if([555,760,994,1160].includes(w.time))initiative(w)
   if(boat&&!w.covered&&!w.today.raid&&(w.bag.food||w.bag.fruit)){
     w.exposed=(w.exposed||0)+1
     if(w.exposed===40)record(w,'Вороны кружат над столом. Ещё успеем к берегу.')
     if(w.exposed>=65){
       if(w.today.guard){
         w.today.guard=false;w.exposed=0
         record(w,'Тайга разогнала ворон и убежала к тропе.')
         continue
       }
       const lost=Math.min(w.bag.food,3)
       w.salvage=Math.min(lost,(w.day+w.seed)%3);w.bag.food-=lost;w.bag.fruit=0;w.today.raid=w.mess=true
       w.totals.raids++;change(w,{mood:-9})
       record(w,'Вороны добрались до припасов. На столе разгром.')
     }
   }
 }
}
export function settle(w,L,context={}){
 const catchCount=L.records.length-w.settled
 const time=Math.max(0,(L.casts-w.casts)*7+Math.floor((L.seconds-w.seconds)/3))
 if(catchCount>0){
   w.bag.fish+=catchCount;w.totals.fish+=catchCount
   const f=L.records.at(-1)
   record(w,f.name+' · '+f.grams+' г. В общий котёл +'+catchCount+'.')
   change(w,{mood:8})
 }
 w.settled=L.records.length;w.casts=L.casts;w.seconds=L.seconds
 advance(w,time,{...context,boat:true})
 return catchCount
}
export const recipes=[
 ['Рыба на сковородке',{fish:1},28,6],
 ['Уха на шестерых',{fish:1,water:1},45,9],
 ['Жареные лисички',{mush:1},24,6],
 ['Грибная похлёбка',{mush:1,water:1},40,8],
 ['Черничный морс',{fruit:1,water:1},16,0]
]
export function cook(w,index,context){
 const [title,cost,minutes,portions]=recipes[index]
 if(w.fire<minutes*(storm(w)&&w.time<storm(w)+140&&w.time+minutes>=storm(w)?1.55:1)||Object.entries(cost).some(([k,n])=>w.bag[k]<n))return false
 for(const [k,n] of Object.entries(cost))w.bag[k]-=n
 advance(w,minutes,context)
 if(portions)w.bag.food+=portions+(w.mate===0||w.player===0?2:0)
 else {change(w,{thirst:70,mood:14});w.bag.water+=2}
 w.album['dish'+index]=title
 record(w,title+' · можно звать ребят.')
 return true
}
export function night(w,late=false){
 const sleep=Math.min(540,1920-Math.max(w.time,late?1680:1290))
 const result={woods:w.bearDay===w.day?w.woods:null,late,day:w.day,ate:!!w.today.shared,cheer:Math.round(w.mood),hours:Math.floor(sleep/60),raid:!!w.today.raid}
 w.journal.unshift(result);w.journal.length=Math.min(7,w.journal.length)
 for(const id of Object.keys(w.work))done(w,+id)
 for(let i=0;i<6;i++){
   const c=condition(w,i)
   c.energy=clamp(c.energy+(late&&[0,4,5].includes(i)?26:62))
   c.mood=clamp(c.mood+(result.ate?14:-7)-(result.raid?7:0))
 }
 w.day++;w.time=480;w.fraction=0;w.fire=0;w.exposed=0
 w.totals.nights++
 w.mate=null;w.gatherUntil=0;w.today={};w.mark='table'
 change(w,{heat:70,power:sleep/6,hunger:-14,thirst:-17,mood:result.ate?7:-7})
 if(w.promise!=null){
   record(w,['После ручья сапоги ещё сырые.','Договорились утром сходить за ягодой.','Ржавый первым делом проверил машину.','Большой Чих Пых сегодня заводится со второго раза.','Поговорили отлично. Хочется ещё поспать.'][w.promise],w.player===0?5:0)
   w.power=Math.min(74,w.power);w.promise=null
 }
 if(result.woods){w.heat=Math.min(w.heat,result.woods==='cup'?76:93);w.today.buddy=true}
 record(w,'Новое утро. '+(result.ate?'Вчера за столом собрались все шестеро.':'Вчера так и не собрались за столом.'))
 return result
}
