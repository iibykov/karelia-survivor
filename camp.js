// Fixed footpaths around the fire, table and parked vehicles. The first
// coordinates are morning stations. Walk the same path back after each job.
const routes=[
 [[-1.42,.77],[-1.8,2],[-1.64,5.72]],
 [[2.3,.52],[2.5,-2],[2.84,-5.95]],
 [[-3.78,4.14],[-4.53,1.21],[-4.75,-1.7],[-4,-3.3]],
 [[6.2,1.7],[5.3,-.4],[4.36,-2.36],[4.6,-4.65]],
 [[1.69,5.69],[3.77,4.2],[4.8,3.21]],
 [[-6.78,4.36],[-6,2.1],[-5.9,-1.44],[-11,-1.8]],
 [[-5,1.4],[-3.4,-1.58],[0,-2.2],[2.9,-1.5],[3.29,1.17],[2.76,3.3]]
]
const tasks=[
 ['жарит завтрак','проверяет сковородку'],['зовёт Тайгу','собирает снасти'],
 ['наводит порядок','ищет стаканы'],['выбирает майку','считает блёсны'],
 ['накрывает на стол','складывает дрова'],['вышел из корпуса Б','высматривает тропу'],
 ['нюхает траву','ищет Андрея']
]
export const traits=['Легче держит сейф','Чаще находит рыбу','Видит ягоды и грибы сквозь листья','Запасная пара Mepps','Легче держит курс на буксире','Дольше чувствует поклёвку']
const legs=routes.map(points=>points.slice(1).map(([x,z],i)=>Math.hypot(x-points[i][0],z-points[i][1])))
export function routine(id,time,hour,day){
 const path=routes[id],steps=legs[id],speed=id===6?2.45:1.04+.07*(id%3)
 const distance=steps.reduce((a,b)=>a+b),duration=distance/speed,rest=id===6?2:6+(id%3)
 const half=rest+duration
 const cycle=(time+(id*3+day)%rest+(hour>=12?half:0))%(half*2)
 const reverse=cycle>=half,local=cycle%half
 const moving=local>=rest,delta=Math.max(0,local-rest)*speed
 let d=reverse?distance-delta:delta,i=0
 while(i<steps.length-1&&d>steps[i])d-=steps[i++]
 const [ax,az]=path[i],[bx,bz]=path[i+1],k=d/steps[i]
 const x=ax+(bx-ax)*k,z=az+(bz-az)*k
 const yaw=moving?Math.atan2(bx-ax,bz-az)+(reverse?Math.PI:0):
   reverse?[0,Math.PI,1.7,2.5,.4,-1.6,Math.PI][id]:[2.2,-1.9,-1.6,3,0,2.7,.6][id]
 return {x,z,yaw,moving,task:moving?'на ходу':tasks[id][+reverse]}
}
const echoes=[
 ['Сейф сухой. Сапог не очень.','Станчек спрашивал, как донесли. Я ему звук сапога записал.','На обратном пути сейф оставляем здесь. Договорились?','Гарантия на миланские сапоги до первого озера.','Я всю дорогу хотел предложить остановиться. Некогда было.','Диму было слышно за полкилометра. По сапогу.'],
 ['Вторая смена на сковородке открыта.','Якорь брякнул, я даже смотреть на воду перестал.','Слушай, а кто сказал, что я спиннинг сломал? Мы ещё разбираемся.','Четвёрка или пятёрка? Я про мепсы.','Я теперь и в машине слушаю, что там о камни брякает.','В детстве о таком клёве только мечтали.'],
 ['На сап больше ни ногой. Хотя бы до обеда.','На шестерых лучше две лодки. Я пересчитал.','В Красноярске это называется устоять на льдине.','Надо было второй сап со скидкой брать.','Спасибо, что придержали. Я хотел всех поблагодарить ещё в воде.','Кто последний выжимал майку, тот и капитан.'],
 ['Стакан был в правой руке. Дальше показания расходятся.','Тайга с утра всех пересчитала.','Я сегодня за сладким только до машины.','С утра надел куртку. Свисток из кармана не вынимал.','К туалету составляем график сопровождения?','С тех пор как слышу пилу, сразу лезу в карман.'],
 ['Кто переставил сковородку? Дым уже нашёл.','Лисички рядом. Чего вы так далеко за ягодами ходили?','Чистых тарелок ровно шесть. Проверил.','Грибы бесплатные, а столько радости.','Мне и здесь удобно. Если дым опять пойдёт, пересяду.','На завтра осталось немного картошки. Масло вологодское.'],
 ['Неквалифицированную грязную работу выполняют вот эти ребята…','Мотор отдохнул, теперь ваша очередь.','Второй раз на буксире я бы уже с подушкой поехал.','Бензина сколько сэкономили!','Спасибо за буксир. Я постарался не раскачивать лодку.','Цепь отпустил, а рука всё ещё держит.']
]
export function recollect(state,id){
 const memory=state.yesterday
 if(!memory)return ''
 const line=echoes[memory.day]?.[id]||''
 const extra=memory.day===1&&memory.catch?' '+memory.catch:memory.day===4&&memory.soup==='smoky'?' До сих пор пахнет костром.':''
 return line+extra
}

// Paths between activity stations only run across the clearing. Each friend
// keeps a destination until a new job, conversation or time slot takes over.
const stations={
 ...Object.fromEntries(Array.from({length:6},(_,id)=>{
   const a=id*Math.PI/3+.28
   return ['seat'+id,[Math.cos(a)*2.12,Math.sin(a)*2.12,Math.atan2(-Math.cos(a),-Math.sin(a)),'болтает у огня']]
 })),
 pan:[-1.6,1,1.23,'жарит рыбу'], table:[-1.52,5.08,1.42,'накрывает на стол'],
 wood:[4.8,3.21,-1.62,'складывает дрова'], fish:[2.84,-5.95,2.92,'проверяет блёсны'],
 water:[-10.5,-1.8,-1.96,'несёт воду'], berries:[-4,-3.3,1.76,'перебирает ягоды'],
 car:[4.6,-4.65,-2.14,'ищет в машине сладкое'], fire:[1.35,.72,-1.66,'сушит сапоги'],
 tea:[1.68,5.42,-1.6,'заваривает чай'], trail:[-6.1,-1.66,1.24,'собирается в лес'],
 A:[7.6,3.01,2.84,'отдыхает в корпусе А'],B:[-6.8,3.64,2.6,'отдыхает в корпусе Б']
}
const shifts=[
 ['pan','table','wood','pan','B'],['fish','water','fire','fish','A'],
 ['berries','trail','table','berries','A'],['car','fish','trail','car','A'],
 ['tea','wood','tea','fire','A'],['B','water','car','table','B']
]
export const jobs=['pan','fish','berries','wood','tea','water']
export const duties=['приготовить рыбу','добыть рыбу','собрать чернику','принести дрова','вскипятить воду','сходить за водой']
export function schedule(id,hour,day,w){
 const order=w?.work[id]
 if(order)return order.job
 if(w?.company?.[id]?.energy<30&&hour<23)return w.fire?'seat'+id:shifts[id][4]
 if(w&&id===3&&w.fire&&w.time>=1190)return 'fire'
 if(w&&id===2&&w.today.shared&&hour<22)return 'table'
 if(w&&hour>=23&&hour<28&&[1,4].includes(id)&&w.fire)return 'seat'+id
 if(w?.today.guard&&id===1)return 'table'
 if(w?.parked&&hour>22&&id===2)return 'fire'
 if(w&&(w.time<w.gatherUntil||hour>=20&&hour<23&&w.fire))return 'seat'+id
 if(hour>=23||hour<6)return shifts[id][4]
 const n=hour<10?0:hour<14?1:hour<18?2:3
 return shifts[id][(n+Math.floor(hour*2+id*.3)+day)%4]
}
export const jobName=key=>stations[key][3]
export function campWalk(){
 const paths=[]
 return (id,task,dt,player)=>{
   const [x,z,yaw,desc]=stations[task]
   const dx=.43*Math.sin(2.4*id),dz=.42*Math.cos(2.4*id)
   const p=paths[id]??={x:x+dx,z:z+dz,yaw}
   if(p.task!==task){
     p.task=task
     const lane=u=>u<-1.5?-3.7:u>1.5?3.5:Math.sign(u)*2.1
     p.route=[]
     if(Math.hypot(p.x-x,p.z-z)>3){
       p.route.push([lane(p.x),1.9],[lane(x),1.9])
     }
     p.route.push([x+dx,z+dz])
   }
   const next=p.route[0]
   if(next){
     const u=next[0]-p.x,v=next[1]-p.z,d=Math.hypot(u,v)
     const k=Math.min(1,dt*[1.02,1.28,1.47,1.42,1.09,1.27][id]/Math.max(.001,d))
     p.x+=u*k;p.z+=v*k
     if(d<.09)p.route.shift()
     else p.yaw=Math.atan2(u,v)
   }else{
     const close=Math.hypot(player.x-p.x,player.z-p.z)<2.6
     const a=close?Math.atan2(player.x-p.x,player.z-p.z):yaw
     p.yaw+=Math.atan2(Math.sin(a-p.yaw),Math.cos(a-p.yaw))*Math.min(1,dt*4)
   }
   return {...p,moving:!!next,task:desc,station:task}
 }
}
// Short exchanges heard in passing. The two speakers must actually be nearby.
export const banter=[
 [0,5,'Вологда, сковородка уже горячая. Масло где?','Сначала покажи этикетку.'],
 [1,3,'Брат, Спартак вчера видел?','Нет. Смотрел, почём майки с длинным рукавом.'],
 [1,4,'Старый, помнишь, мы до четырёх с тобой говорили?','Да. Я как раз придумал, что ответить.'],
 [2,5,'Илья, а у нас случайно пикника нигде не завалялось?','Отойди от машины. Дай чуду случиться.'],
 [0,2,'Никит, стакан не видел?','Я тебе лучше кружку дам. С ручкой.'],
 [3,0,'Чих, а если рыбу по акции брать?','Ты мне ещё на рыбалку доставку закажи.'],
 [4,0,'Дим, можно я скажу насчёт ужина?','Про Большого Тони ничего плохого сказать не могу. Даже на голодный желудок.'],
 [2,4,'В Кемерове это вообще летняя погода.','Я тогда в летнюю куртку переоденусь.'],
 [1,5,'Вологда, цепь ещё держишь?','Рука с прошлого года так и осталась.'],
 [3,2,'Слушай, а ты точно с нами в Хуавее не работал?','Судя по тому, сколько я знаю, я там и ночевал.']
]

// Fetching water, angling and gathering berries use the same trails as
// the player. A time skip moves a helper to the matching part of the trip.
export function fieldTrips(trail,berry){
 function path(points){
   let total=0
   const legs=points.slice(1).map(([x,z],i)=>{
     const [a,b]=points[i],len=Math.hypot(x-a,z-b)
     const leg={a,b,x,z,len,from:total}
     total+=len
     return leg
   })
   return (task,time,id)=>{
     const u=Math.max(0,Math.min(1,(time-task.start)/(task.end-task.start)))
     const span=task.job==='water'?.42:.31,back=u>.5
     const d=total*Math.min(1,(back?1-u:u)/span)
     const {x,z,a,b,len,from}=legs.find(p=>p.from+p.len>=d)||legs.at(-1)
     const k=(d-from)/len,yaw=Math.atan2(x-a,z-b)
     const offset=(id%3-1)*.52
     return {x:a+(x-a)*k+offset*Math.cos(yaw),z:b+(z-b)*k-offset*Math.sin(yaw),
       yaw:yaw+(back&&d<total?Math.PI:0),moving:d<total,station:task.job,task:jobName(task.job),returning:back}
   }
 }
 const shore=path(trail),forest=path(berry)
 return (task,w,id)=>{
   const travel=task?.job==='water'||task?.job==='fish'?shore:task?.job==='berries'?forest:null
   return travel&&travel(task,w.time+w.fraction,id)
 }
}
