const key='karelia.coop.v5'
export function checkpoint(){
 try{const item=JSON.parse(localStorage.getItem(key));if(item?.v===5&&!item.done)return item}catch{}
}
const labels={pass:'передал порцию',safe:'довёл команду до берега',wood:'наколол дров',berry:'принёс чернику',cook:'сварил уху',meals:'перекусил',picnic:'нашёл «Пикник»'}
const trail=[
 ['pine','На боровине','Черники всё меньше. Кто там дрова пилит? До деревни двадцать километров.','Прислушаться'],
 ['bear','«Медведь!»','Кричит Ржавый. Они с Иванычем уже ищут фальшфейеры. Чих стоит спиной. Карел рванул вниз по склону.','Позвать Карела, собраться'],
 ['creek','Пересохший ручей','Медведя уже не видно. Все перепрыгнули, а Чих ушёл по пояс. В сторону летит стакан черники.','Тянуть Чиха вместе'],
 ['path','Тропа к лодкам','Свистки, крики. Наконец знакомый поворот. Машину сегодня ставим поближе к избам.','Вернуться к хижинам']]
function honours(score,name){
 return score.map((s,i)=>{
   const medals=[[s.big,'Трофей · '+s.big+' г'],[s.fifth,'Мепс пятого уровня'],[s.help,'Верный подсачек'],[s.hits,'Гроза банок'],[s.bear,'Эти люди пережили встречу с медведем'],[s.picnic,'Вологодское чудо'],[s.cook,'Уха на всех'],[s.wood,'Лесозаготовитель'],[s.berry,'Черничный промысел'],[s.miles>=20,'Капитан']]
   return '<p><b>'+name(i)+'</b> · '+s.fish+' рыб · '+s.grams+' г · '+s.hits+' бан. · '+Math.floor(s.miles)+' м<br>'+medals.filter(([n])=>n).map(([,label])=>label).join(' · ')+'</p>'
 }).join('')
}
export function netWeek({name,panel,send,choose,lobby,cutScene,album,leave,notify}){
 let last='',stamp=0,ended=false,failed=false
 const act=(act,stage)=>send({type:'act',act,stage})
 function update(world,id,activity,state){
   const w=world.week
   if(!w)return
   const {players,score,minutes}=world
   const goal=['Донести сейф вместе','Поймать рыбу','Пройти 150 м на лодке','Вернуться с боровины','Сбить три банки','Сварить уху','Разделить оба «Пикника»'][w.day-1]
   const badgeCount=w.badges.toString(2).replaceAll('0','').length
   if(state.online){
     state.hour=minutes/60;state.day=w.day;state.rain=w.wet
     if(state.afterFish)Object.assign(state.afterFish,{hour:state.hour,rain:w.wet})
   }
   const data=JSON.stringify({...w,score,log:[],time:minutes})
   if(!ended&&(performance.now()-stamp>=1000||!stamp||w.done||update.day!==w.day)){
     stamp=performance.now();update.day=w.day
     try{localStorage.setItem(key,data)}catch{if(!failed)notify('Браузер запретил сохранение недели',4);failed=true}
   }
   if(w.done){
     if(!ended){
       ended=true;choose('camp')
       const show=()=>panel('День 7 / Возвращение','Итоги компании','<p>Цели поездки · '+badgeCount+'/7</p>'+honours(score,name),[['Снимки недели',()=>album(show,w.trip)],['Выйти из комнаты',leave]],'network')
       show()
     }
     return
   }
   ended=false
   if(activity==='bear'){
     if(w.bear>=4){choose('camp');lobby();return}
     const total=players.filter(p=>p.online&&p.activity==='bear').length
     const k=[w.bear,total,...w.votes].join('/')
     if(k!==last){
       last=k
       const [scene,title,line,action]=trail[w.bear]
       cutScene(scene,'За черникой / Вместе '+w.votes.length+' из '+Math.max(total,1),title,line,
        [[w.votes.includes(id)?'Ждём остальных…':action,()=>act('together',w.bear)],['В комнату',()=>{choose('camp');lobby()}]])
       document.getElementById('panel').dataset.rescue=w.bear
     }
     return
   }
   last=''
   const box=document.getElementById('supplies')
   if(!box)return
   const clock=String(Math.floor(minutes/60)%24).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0')
   const text='День '+w.day+'/7 · '+clock+(w.wet?' · Дождь':' · Без дождя')+' · Сытость '+w.fed[id]+'%<br>Дрова '+w.wood+' · Рыба '+w.raw+' · Порции '+w.food+' · Ягоды '+w.berries+' · «Пикник» '+w.picnic
   const full=text+'<br>'+(w.badges&(1<<(w.day-1))?'✓ ':'Цель · ')+goal+' · '+badgeCount+'/7'
   if(box.innerHTML!==full)box.innerHTML=full
   const bag=document.getElementById('pockets')
   const bits='<button data-pack="pack">В рюкзак · '+w.packs[id]+'/3</button><button data-pack="snack">Съесть из рюкзака</button>'+players.filter(p=>p.online&&p.id!==id&&p.activity==='camp').map(p=>'<button data-pack="pass" data-to="'+p.id+'">Передать · '+name(p.id)+' ('+w.packs[p.id]+')</button>').join('')
   if(bag.dataset.html!==bits){
     bag.innerHTML=bag.dataset.html=bits
     for(const b of bag.children)b.onclick=()=>send({type:'act',act:b.dataset.pack,to:Number(b.dataset.to)})
   }
   for(const b of bag.children)b.disabled=b.dataset.pack==='pack'?w.packs[id]>=3||!w.food:!w.packs[id]||w.packs[b.dataset.to]>=3||b.dataset.pack==='snack'&&w.fed[id]>=100
   document.getElementById('workLog').textContent=w.log.slice(0,2).map(e=>name(e.id)+' '+labels[e.act]).join(' · ')||'Прогресс сохраняется в этом браузере. На ночь собираемся в комнате.'
   const buttons=document.querySelectorAll('[data-job]')
   const disabled={cook:!w.wood||!w.raw||w.food>75,picnic:!w.picnic,meals:w.fed[id]>=95||!(w.food+w.berries),wood:w.wood>48,berry:w.berries>57,bear:w.bear>=4}
   for(const b of buttons){
     const job=b.dataset.job
     b.disabled=!!disabled[job]
     if(job==='sleep')b.textContent=(w.ready.includes(id)?'Пока не сплю':'На нары')+' · '+w.ready.length+'/'+players.filter(p=>p.online).length
     if(job==='bear')b.textContent=w.bear===4?'Чих спасён':'В лес вместе · '+players.filter(p=>p.activity==='bear'&&p.online).length
   }
 }
 const markup='<p id="supplies"></p><div class="jobs" id="pockets"></div><div class="jobs">'+Object.entries({meals:'Поесть',wood:'Дрова',cook:'Уха',berry:'Ягоды',picnic:'Поделить «Пикник»',bear:'В лес вместе',sleep:'На нары',album:'Снимки',download:'Сохранить в файл'}).map(([k,v])=>'<button data-job="'+k+'">'+v+'</button>').join('')+'</div><small id="workLog"></small>'
 return {update,markup,reset(){last='';stamp=0;ended=false},
 bind(get){
   for(const b of document.querySelectorAll('[data-job]'))b.onclick=()=>{
     const k=b.dataset.job
     if(k==='download'){
       const world=get()
       if(!world?.week)return
       const a=document.createElement('a')
       const file=new Blob([JSON.stringify({...world.week,score:world.score,log:[],ready:[],votes:[]})],{type:'application/json'})
       a.href=URL.createObjectURL(file);a.download='Karelia-day-'+world.week.day+'.json'
       a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);return
     }
     if(k==='album'){album(lobby,get()?.week.trip);return}
     if(k==='bear'){choose('bear');return}
     act(k)
   }
 }}
}
