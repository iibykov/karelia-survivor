import {targets,closeWeek,weekReport} from './awards.js'
import {week} from './week.js'
import {moments,coldLines,wetLines} from './moments.js'
import {jobs,duties,jobName} from './camp.js'
import {fry} from './camp-pan.js'
import {condition,clock,names,expedition,items,storm,rainAt,record,change,bond,assign,duration,need,advance,recipes,cook,night,settle} from './survival.js'
import {waters,fishingBook} from './spinning.js'

const outings=[
 ['Сковородка с собой','Приготовить рыбу или уху','Только следи за сковородкой. Я сам прослежу за рыбой.','Катямбе скажу, что сам поймал. Ты же не выдашь?'],
 ['Якорь вместо эхолота','Поймать рыбу на гряде','Закинь туда, где звенит. А я посчитаю, сколько ты раз промахнулся.','Слышишь? Даже якорь аплодирует.'],
 ['Сибирская закалка','Набрать черники на боровине','До черники недалеко. В этот раз берём стакан с ручкой.','У нас в Сибири с такой ягодой из леса не выходят. Там остаются жить.'],
 ['Кэшбэк натурой','Сбить три банки у бочки','Давай по банкам. Заодно узнаем, сколько стоит сдача тары.','С трёх банок мелочь, но если в масштабах Пудожа…'],
 ['Я вас слушаю','Посидеть у костра после 20:00','Только давай сегодня я первый начну.','Так вот… Ой, вы уже все на нары?'],
 ['Сладкое из ниоткуда','Найти «Пикник» в машине и разделить','Я бы ещё раз проверил бардачок. Даже если ты уже смотрел.','Ооо, у нас ещё «Пикник» остался!']
]
const statNames={hunger:'Сытость',thirst:'Вода',heat:'Тепло',power:'Силы',mood:'Настрой'}
const stats=w=>Object.entries(statNames).map(([k,label])=>'<span class="gauge '+(w[k]<25?'low':'')+'">'+label+' <b>'+Math.ceil(w[k])+'</b><i style="--v:'+w[k]+'%"></i></span>').join('')
const supply=w=>'<div class="supplies">'+Object.entries(items).map(([k,v])=>'<div>'+v+'<b>'+w.bag[k]+'</b></div>').join('')+'</div>'
const forecast=w=>rainAt(w)?'Дождь до '+clock(storm(w)+140):storm(w)>w.time?'Дождь в '+clock(storm(w)):'Ясно'
const notice=w=>w.time>=1560?'Поздно. Пора на нары.':w.thirst<22?'Попей из рюкзака':w.hunger<22?'Пора перекусить':w.heat<22?'Согрейся у костра':w.power<22?'Пора отдохнуть':forecast(w)
const today=w=>'День '+w.day+' · '+clock(w.time)+' · '+forecast(w)
const htmlLog=w=>w.events.slice(0,7).map(e=>'<p><b>'+e.day+' / '+e.time+'</b> '+(e.id!=null?names[e.id]+' · ':'')+e.line+'</p>').join('')
const locations={
 table:['Стол под тентом','Кухня и припасы','Подойти к столу'],
 fire:['Костёр','Развести огонь, вскипятить воду','У костра'],
 bed:['Нары','Сон до утра','Отдохнуть'],
 car:['Пикап','Проверить бардачок','Обыскать машину'],
 range:['Бочка','Три банки и рогатка','Взять рогатку'],
 mush:['Лисички у туалета','Лисички в траве','Собрать лисички'],
 wood:['Дрова на опушке','Запастись дровами','Собрать дрова'],
 pine:['Боровина','Четверо за черникой · 2025','На боровину'],
 fruit:['Черника','Сходить за черникой','Собрать чернику'],
 pier:['Лодки','Вода и выход на озеро','У лодок'],
 home:['К берегу','Стоянка лодок','Причалить'],
 sup:['Западный пляж','Один сап на шестерых','Достать сап'],
 ...Object.fromEntries(waters.map((v,i)=>['lake'+i,[v.name,'Спиннинг · '+v.bed,'Опустить якорь']]))
}
const ids=Object.keys(locations)
const onLake=k=>k==='home'||k==='sup'||k.startsWith('lake')
export function wildUI(api){
 const {ctx,panel,resume,save,read,title,choose,start,notify,move,guide,exchange,speak,stories,positions,play,volume}=api
 const s=()=>ctx().state,w=()=>s().wild
 const {woods,nightTalk,circle,search}=week(api,{w,spend,back,sleep,bag,view,route})
 const target=k=>k==='car'&&w().parked?[-7,1.8]:positions(k,s().player)
 function distance(k){const [x,z]=target(k);return Math.hypot(s().x-x,s().z-z)}
 function near(){
   const list=ids.filter(k=>onLake(k)===s().aboard&&distance(k)<=(s().aboard?18:2.55))
   return list.includes(w().mark)?w().mark:list.sort((a,b)=>distance(a)-distance(b))[0]
 }
 function stage(){
   const a=w(),k=a.mark,hit=near()
   const [label,desc]=locations[k]
   return [label,desc,target(k),hit?locations[hit][2]:'Осмотреться']
 }
 function menu(){
   const old=read('wild',null),id=ctx().prefs.player
   function fresh(){
     const wild=expedition(id,Math.floor(Math.random()*7))
     start({day:1,stage:0,free:true,wild,player:id,x:-3.3,z:2.2,yaw:1.04,aboard:false,hour:8,evening:false})
   }
   const opts=[]
   if(old?.wild)opts.push(['Продолжить · '+names[old.player]+' · '+today(old.wild),()=>start(old)])
   opts.push([old?'Начать заново':'Встать с нар',()=>old?panel('Свободное выживание','Новая поездка?','<p>Прежний свободный мир заменится. Сюжетная неделя останется на месте.</p>',[['В лагерь',fresh],['Назад',menu]],'wild'):fresh()],
     ['Герой · '+names[id],()=>choose(menu)],['В меню',title])
   panel('Шалозеро  /  Без ограничения дней','Свободное выживание',
     '<div class="wildCover"><img src="'+api.portrait(id)+'" alt=""><div><b>'+names[id]+' · '+api.room(id)+'</b><br>В дневнике выбери затею на неделю. После семи ночей узнаешь, кто отличился. Можно остаться ещё.</div></div>'+
     '<p>Загляни под тент, раздели завтрак и реши, куда идти. На карте можно проложить маршрут. В рюкзаке — всё, что делите на шестерых.</p>'+
     '<small>Позови друга с собой, узнай его затею. На карте выбери «Боровина» для встречи с медведем. Собери шесть историй в дневнике. В меню время стоит. У этого режима своё сохранение.</small>',opts,'wild')
 }
 function sync(){
   const a=w()
   s().hour=a.time/60;s().rain=rainAt(a)
 }
 function context(){
   return {camp:distance('fire')<4,active:ctx().walking>.2,boat:s().aboard,easy:ctx().prefs.easy}
 }
 function spend(minutes,mod={},line){
   const a=w()
   advance(a,minutes,context());change(a,mod)
   if(line)record(a,line)
   sync();save()
 }
 function back(minutes,mod,line,stamp){
   spend(minutes,mod,line)
   if(stamp!=null&&award(stamp))return
   resume();notify(line)
 }
 function award(id){
   const a=w()
   if(a.album[id]||a.player!==id&&a.mate!==id)return false
   a.album[id]=outings[id][0];bond(a,id,2);change(a,{mood:12})
   const n=outings.filter((_,k)=>a.album[k]).length
   record(a,'В дневнике — «'+a.album[id]+'».',id);save()
   speak(id,'На память · '+n+' из 6',n===6?'Вся компания!':a.album[id],exchange(id,ctx().prefs.tease?outings[id][3]:'Здорово получилось. Надо запомнить этот день.')+
     (n===6?'<p>Шесть историй собраны за '+a.day+' дн. Озеро никуда не денется. Остаёмся?</p>':''),[['Дальше',resume],['Дневник',diary]])
   return true
 }
 function tick(dt){
   const a=w(),last=a.events[0],before=a.time
   advance(a,dt*1.65,context());sync()
   if(a.time===1680){sleep(true);return}
   if(a.time===before)return
   if(a.time%10===0)api.autosave()
   if(a.events[0]!==last){
     const e=a.events[0]
     notify((e.id!=null?names[e.id]+' · ':'')+e.line)
   }else if(before!==a.time&&a.time%60===0&&notice(a)!==forecast(a))notify(notice(a))
 }
 function hud(){
   const a=w(),hit=near(),el=document.querySelector('#vitals')
   const text=stats(a)
   if(el.dataset.value!==text){el.innerHTML=text;el.dataset.value=text}
   const hint=notice(a)
   const mission=document.querySelector('#mission')
   if(hit&&hit!==a.mark)mission.textContent=locations[hit][0]+' · цель — '+locations[a.mark][0]
   document.querySelector('#day').textContent='День '+a.day+' · '+clock(a.time)+' · '+names[a.player]
   document.querySelector('#hint').textContent=hint+' · '+(a.fire?'Огонь '+Math.ceil(a.fire/(rainAt(a)?1.55:1))+' мин':'Костёр погас')+(a.mate!=null?' · '+names[a.mate]+' рядом':'')
   document.querySelector('#tips').hidden=false
   document.querySelector('#use').textContent=(ctx().touch?'':'E · ')+(hit?locations[hit][2]:api.dog()?'Погладить Тайгу':api.friend()?'Слово · '+api.friend().name:'Осмотреться')
 }
 function view(title,body,options,returnTo=resume){
   panel(today(w()),title,body,[...options,['Назад',returnTo]],'wild')
 }
 function route(k){
   w().mark=k;save();resume()
   if(distance(k)<=(s().aboard?18:2.55))act(k)
   else guide()
 }
 function map(){
   const a=w()
   const markers=ids.filter(k=>onLake(k)===s().aboard)
   const buttons=markers.map(k=>[k==='bed'?api.room(a.player):locations[k][0],Math.round(distance(k)),k])
   const html='<div class="routes">'+buttons.map(([label,d,k])=>'<button data-way="'+k+'" class="secondary '+(k===a.mark?'sel':'')+'">'+label+' <i>'+d+' м</i></button>').join('')+'</div>'
   view('Куда '+(s().aboard?'плывём':'идём')+'?',api.map()+html+'<small>Выбери место, чтобы сразу отправиться туда. Движение вручную отменит маршрут.</small>',[])
   document.querySelectorAll('[data-place]').forEach(b=>b.onclick=()=>route(b.dataset.place))
   document.querySelectorAll('[data-way]').forEach(b=>b.onclick=()=>route(b.dataset.way))
 }
 function diary(){
   const a=w(),v=a.totals
   const g=targets(a)[a.goal??0]
   const opts=[['Компания',team],['Затея недели',()=>view('Что успеем за неделю?',
     '<small>Общий зачёт идёт до седьмой ночи. При смене цели сделанное останется в зачёте.</small>',
     targets(a).map(({name,done,max,task},i)=>[name+' · '+done+'/'+max+' · '+task,()=>{a.goal=i;save();diary()}]),diary)]]
   opts.push(['Снимки недели',()=>api.album(diary)])
   if(a.recap)opts.push(['Номинации',()=>view('Кто отличился',weekReport(a.recap),[],diary)])
   if(a.journal.length)opts.push(['Прошедшие дни',()=>{
     const log=a.journal.map(d=>'<p><b>День '+d.day+'</b> · Сон '+d.hours+' ч · Настрой '+d.cheer+'<br>'+(d.ate?'Ели все вместе.':'Каждый ел сам.')+(d.raid?' Был налёт ворон.':'')+(d.late?' Договорили до четырёх.':'')+
       (d.woods?' '+({cup:'Стакан Чиха остался в лесу.',saved:'Стакан и Чих спасены.',detour:'Обошли ручей.',tracks:'Повернули на шум тропы.'}[d.woods]||''):'')+'</p>').join('')
     view('Последние семь ночей','<div class="log">'+log+'</div>',[],diary)
   }])
   view('Наши истории','<p><b>'+g.name+' · '+g.done+'/'+g.max+'</b><br>'+g.task+'</p><div class="memories">'+outings.map(([label,objective],id)=>'<div class="'+(a.album[id]?'found':'')+'"><img src="'+api.portrait(id)+'"><span><b>'+(a.album[id]?'✓ ':'')+label+'</b><small>'+names[id]+' · '+objective+'</small></span></div>').join('')+
   '</div><small>Играй за героя или возьми его с собой. Вечером загляни к костру. Новые истории остаются здесь после сна.</small>'+
   '<p class="wildTotals">Общих трапез '+v.meals+' · Рыб '+v.fish+' · Дел друзей '+v.jobs+' · Налётов '+v.raids+'</p>'+
   '<div class="log">'+htmlLog(a)+'</div>',opts,bag)
 }
 function bag(){
   const a=w(),b=a.bag,opts=[]
   if(b.water)opts.push(['Попить · −1',()=>{b.water--;back(2,{thirst:54},'Выпил кружку воды.') }])
   if(b.food)opts.push(['Перекусить · −1',()=>{b.food--;back(7,{hunger:36,power:8},'Съел одну порцию.') }])
   if(b.fruit)opts.push(['Съесть чернику',()=>{b.fruit--;back(3,{hunger:18,thirst:10,mood:6},'Черника вместо конфет.') }])
   if(b.bar)opts.push(['Поделить «Пикник»',()=>play('divide')])
   opts.push(['Компания',team],['Дневник',diary],['Карта',map],['Передохнуть · 30 мин',()=>back(30,{power:23},'Полчаса без суеты.')])
   if(Math.min(a.power,a.heat,a.hunger,a.thirst)<26)opts.push(['Позвать ребят на помощь',()=>sleep(true)])
   view('Общий рюкзак','<div class="statRow">'+stats(a)+'</div>'+supply(a)+'<small>'+(a.covered?'Еда под крышкой.':'Еда открыта. Перед выходом на озеро загляни к столу.')+' Озёрную воду кипятим у костра.</small>',opts)
 }
 function team(){
   const a=w(),ids=names.map((_,i)=>i).filter(i=>i!==a.player)
   view('Живая компания','<div class="memories crewList">'+ids.map(i=>'<button class="secondary" data-id="'+i+'"><img src="'+api.portrait(i)+'"><span><b>'+names[i]+(a.mate===i?' · вместе':'')+'</b><small>'+status(i)+' · Силы '+Math.round(condition(a,i).energy)+' · Настрой '+Math.round(condition(a,i).mood)+'</small></span><i>›</i></button>').join('')+'</div>'+
   '<small>Попроси помочь или позови с собой. После трёх совместных дел друг справляется с просьбами быстрее. Не больше двух дел в день на человека.</small>',[['Дневник',diary]],resume)
   document.querySelectorAll('[data-id]').forEach(b=>b.onclick=()=>talk(+b.dataset.id))
 }
 function status(id){
   const a=w(),job=a.work[id]
   return job?jobName(job.job)+' · ещё '+(job.end-a.time)+' мин':a.mate===id?'рядом с тобой':api.occupation(id)
 }
 function ask(id){
   const a=w(),available=jobs.filter(k=>!need(a,k)),opts=available.map(k=>[duties[jobs.indexOf(k)]+' · '+duration(a,id,k)+' мин',()=>{
     if(assign(a,id,k)){
       const line='Договорились. Вернусь к '+clock(a.work[id].end)+'.'
       record(a,line,id);save();resume();notify(names[id]+' · '+line)
     }else talk(id)
   }])
   view(names[id]+' поможет','<p>Лучше всего получается '+duties[id]+'.</p><small>'+[need(a,'tea'),need(a,'pan')].filter(Boolean).join(' ')+'</small>',opts,()=>talk(id))
 }
 function talk(id){
   const a=w(),mine=a.mate===id,job=a.work[id],prefs=ctx().prefs
   const recent=a.replies?.[id]
   const memory=[
     a.woods==='cup'&&'Кто к ручью пойдёт, заберите стакан. Я за ним точно не пойду.',
     s().afterFish?.records?.length&&'Уже пахнет рыбой. Где встал, на камнях? Только честно.',
     a.found&&'Я уже за черникой собрался, а ты опять в машине нашёл.',
     a.totals.treats&&'А сколько кусочков было бы по акции «два по цене одного»?',
     a.journal[0]?.late&&'В четыре утра я даже научился спать с открытыми глазами.',
     a.totals.raids&&'Сейчас накрою стол. В обоих смыслах.'
   ][id]
   const friend=condition(a,id)
   const tired=['Сковородку могу поднять. Себя уже нет.','Даже налим сегодня бодрее меня.','Можно я просто помою одну ложку?','Сил осталось на одну скидку.','Я внимательно слушаю. Глаза просто отдыхают.','До машины за «Пикником» ещё дойду.'][id]
   const echo=friend.recall?.day===a.day-1?'Вчера у меня вот как вышло. '+friend.recall.line:''
   const remark=prefs.tease&&(friend.energy<36?tired:friend.mood<40?wetLines[id]:echo)||prefs.tease&&(a.heat<34?coldLines[id]:rainAt(a)?wetLines[id]:memory)
   const greet=job?('Закончу к '+clock(job.end)+'.'):remark|| (mine?'Я с тобой. '+outings[id][1]+' — вот что я предлагаю.':
     (prefs.tease?a.last[id]:null))|| (prefs.tease?outings[id][2]:'Чем помочь?')
   const opts=[]
   if(friend.promise&&friend.promise.day>=a.day-1){
     const {id:other,line,day}=friend.promise
     opts.push(['Как вы сработались?',()=>speak(id,'День '+day+' · '+names[other]+' и '+names[id],names[id],
       exchange(id,names[other]+' помог с припасами. Я ему говорю — «'+line+'»')+'<small>Вместе справились '+friend.ties[other]+' раз. Каждый раз заканчивают на две минуты быстрее, до 12 минут.</small>',[['Назад',()=>talk(id)]])])
   }
   if(!job){
     opts.push([mine?'Иди по своим делам':'Взять с собой',()=>{
       a.mate=mine?null:id;record(a,mine?'Увидимся за ужином.':'Иду с тобой.',id)
       save();resume();notify(names[id]+' · '+(mine?'До встречи!':outings[id][1]+'.'))
     }])
     if(prefs.tease&&!a.today['decision'+id]&&!s().aboard&&distance('table')<18)opts.push([moments[id][0],()=>moment(id)])
     if(!mine&&!s().aboard&&!(a.today['jobs'+id]>=2))opts.push(['Попросить о помощи',()=>ask(id)])
   }
   if(!a.today['talk'+id])opts.push(['Поболтать · 15 мин',()=>{
     friend.mood=Math.min(100,friend.mood+12);friend.energy=Math.min(100,friend.energy+7)
     a.today['talk'+id]=true;bond(a,id);spend(15,{mood:7})
     stories(id,()=>talk(id))
   }])
   else opts.push(['Вспомнить поездки',()=>stories(id,()=>talk(id))])
   if(job&&!s().aboard)opts.push(['Дождаться',()=>{spend(job.end-a.time);talk(id)}])
   opts.push(['Вся компания',team],['До встречи',resume])
   speak(id,status(id)+' · Вместе '+a.bonds[id]+'/12',names[id],exchange(id,greet)+(recent&&prefs.tease?'<small>День '+recent.day+' · Помнит твой ответ «'+recent.text+'»</small>':'')+
     '<div class="outing"><b>'+(a.album[id]?'✓ ':'')+outings[id][0]+'</b><br>'+outings[id][1]+'</div>',opts)
 }
 function moment(id){
   const a=w(),[label,question,...answers]=moments[id]
   const options=answers.map(([answer,reply,loot,effects,time])=>[answer+' · '+time+' мин',()=>{
     a.today['decision'+id]=true
     ;(a.replies??={})[id]={text:answer,day:a.day}
     bond(a,id)
     for(const [key,n] of Object.entries(loot))a.bag[key]+=n
     spend(time,effects)
     const report=[...Object.entries(loot).map(([k,n])=>items[k]+' +'+n),...Object.entries(effects).map(([k,n])=>statNames[k]+' '+(n>0?'+':'')+n)].join(' · ')
     record(a,reply,id);save()
     speak(id,'На двоих · '+clock(a.time),label,exchange(a.player,answer)+exchange(id,reply)+'<p class="outing">'+report+'</p>',
       [['В лагерь',resume],['Ещё поговорим',()=>talk(id)]])
   }])
   speak(id,'Свободное время · '+names[id],label,exchange(id,question),[...options,['В другой раз',()=>talk(id)]])
 }
 function fire(){
   const a=w(),b=a.bag,opts=[]
   if(b.wood&&a.fire<300)opts.push([a.fire?'Подложить полено':'Разжечь костёр',()=>{b.wood--;a.fire+=110;spend(6,{},'В костре затрещали дрова.');fire()}])
   if(b.raw&&a.fire>=32)opts.push(['Вскипятить воду',()=>{
     const n=Math.min(6,b.raw);b.raw-=n;b.water+=n
     back(20,{heat:23},'Кипяток готов. Кружек +'+n+'.')
   }])
   if(b.fish&&a.fire)opts.push(['Самому пожарить окуня',()=>{
     const wet=rainAt(a)
     fry({panel,easy:ctx().prefs.easy,wet,cancel:fire,finish:n=>{
       if(!cook(a,0,context())){
         view('Не хватило жара','<p>Продукты остались в рюкзаке. Подложи полено.</p>',[],fire);return
       }
       a.bag.food+=n;change(a,{mood:n*4});a.today.crust=n
       record(a,'С корочкой получилось '+n+' из 3.');sync();save()
       view('Сковорода снята','<p>Кусочков с корочкой '+n+' из 3 · дополнительных порций '+n+'.</p>',[['К столу',()=>route('table')]],fire)
     }})
   }])
   if(a.fire)opts.push(['Посидеть · 30 мин',()=>back(30,{power:17,heat:38,mood:7},ctx().prefs.tease?'Дым под тентом. Все пересели. Дым тоже.':'Согрелись у костра.',a.time>=1200?4:null)])
   if(!a.today.circle&&a.time<1560)opts.push([a.time<1200?'Собраться к 20:00':'Байки под тентом',circle])
   opts.push(['За дровами',()=>route('wood')],['К лодкам',()=>route('pier')],['К столу',()=>route('table')])
   view('Под тентом','<p>Запас жара · '+Math.ceil(a.fire)+' · Поленьев '+b.wood+' · Озёрной воды '+b.raw+'</p><small>Чтобы вскипятить до шести кружек, нужно 32 единицы жара. Дождь ускоряет расход дров.</small>',opts)
 }
 function table(){
   const a=w(),b=a.bag,opts=[]
   if(a.mess&&a.salvage)opts.push(['Проверить уцелевший пакет',()=>{
     const n=a.salvage;a.salvage=0;b.food+=n;spend(7,{mood:6},'Пакет цел. Вернули порций — '+n+'.');table()
   }])
   if(!a.mess&&!a.covered&&!a.today.guard)opts.push(['Оставить Тайгу у стола',()=>{a.today.guard=true;spend(5,{},'Тайга дежурит до первого налёта.');table()}])
   if(a.mess)opts.push(['Убрать за воронами',()=>{a.mess=false;a.salvage=0;spend(15,{mood:4});table()}])
   if(b.food>=6)opts.push(['Накрыть на шестерых',()=>{
     b.food-=6;a.totals.meals++;a.today.shared=true
     bond(a,a.mate);a.gatherUntil=a.time+79
     back(35,{hunger:70,mood:16,power:11},'Поели вместе. Ребята собираются у костра.')
   }])
   opts.push(['Приготовить',kitchen],[a.covered?'Снять крышку':'Укрыть от ворон',()=>{a.covered=!a.covered;a.exposed=0;spend(2);table()}],['Костёр',()=>route('fire')],['Рюкзак',bag])
   view('Стол под тентом',supply(a)+'<small>'+(a.mess?'Вороны похозяйничали. ':'')+(a.covered?'Припасы под крышкой.':'Еда открыта. Вороны только и ждут, когда все уйдут.')+'</small>',opts)
 }
 function kitchen(){
   const a=w()
   view('Что готовим?','<small>Жар '+Math.ceil(a.fire)+' · Рыбы '+a.bag.fish+' · Воды '+a.bag.water+' · Лисичек '+a.bag.mush+' · Ягод '+a.bag.fruit+'</small>'+
     '<div class="recipes">'+recipes.map(([name,cost,minutes,n],i)=>'<button data-dish="'+i+'" class="secondary"><b>'+name+' · '+minutes+' мин</b><small>'+Object.keys(cost).map(k=>items[k]).join(' + ')+' → '+(n?n+(a.player===0||a.mate===0?2:0)+' порц.':'питьё и настроение')+'</small></button>').join('')+'</div><p id="missing" role="status"></p>',
     [['К огню',()=>route('fire')]],table)
   document.querySelectorAll('[data-dish]').forEach(b=>b.onclick=()=>{
     const i=+b.dataset.dish
     if(!cook(a,i,context())){
       document.getElementById('missing').textContent='Проверь продукты и жар. В дождь нужно больше дров.'
       return
     }
     sync();save()
     if(i<2&&award(0))return
     table()
   })
 }
 function sleep(forced=false,late=false){
   const a=w()
   if(forced){change(a,{power:25,thirst:32,hunger:28,mood:-6});a.time=1680}
   const report=night(a,late)
   s().aboard=false;move(target('bed'),a.player===0||a.player===5?2.05:-1.85)
   const day=a.day-1
   if(day%7===0)closeWeek(a,s().afterFish)
   sync();save()
   if(day%7===0)return panel('Семь ночей на Шалозере','Кто отличился',weekReport(a.recap),[['Проснуться · ещё неделя',()=>{s().trip='solo-'+Date.now();save();resume()}],['Снимки недели',()=>api.album(diary)],['Дневник',diary],['В меню',title]],'wild')
   panel('День '+day+' · '+api.room(a.player),forced?'Ребята довели до нар':late?'Договорили до четырёх':'До утра',
     '<p>'+report.hours+' ч сна · Настрой '+report.cheer+'/100</p><p>'+(report.ate?'Вчера за столом собрались все шестеро.':'Вчера каждый ужинал сам по себе.')+(report.raid?' Вороны тоже были.':'')+'</p>'+
     '<small>'+today(a)+' · Впереди ещё целый день.</small>',[['Проснуться',resume],['Дневник',diary]],'wild')
 }
 function act(k=near()){
   const a=w(),b=a.bag
   if(!k){
     if(api.dog())return api.pet()
     const f=api.friend()
     if(f)return talk(f.id)
     return map()
   }
   if(k==='table')return table()
   if(k==='fire')return fire()
   if(k==='bed')return view(api.room(a.player),'Отдых вернёт силы. Пока спишь, огонь погаснет.',[
     ['Спать до 08:00',()=>sleep()],['Болтать до четырёх',nightTalk],['Осмотреть обе хижины',()=>api.rooms(resume)],['Вздремнуть час',()=>back(60,{power:38,heat:26},'Полежал на нарах.')]])
   if(k==='car')return search()
   if(k==='pine'){
     if(a.today.expedition)return view('Хватит на сегодня','<p>Снова в лес? Утром решим.</p>',[['К хижинам',()=>route('table')]])
     if(!a.today.forage){a.today.forage=true;a.bag.fruit++}
     return woods()
   }
   if(k==='wood'){
     const n=a.mate!=null||a.player===3?5:3;b.wood+=n;bond(a,a.mate)
     a.mark='fire';return back(34,{power:-7},'Сухих поленьев +'+n+'. Можно возвращаться к костру.')
   }
   if(k==='mush'||k==='fruit'){
     if(a.today[k])return view('Поляна пуста','Загляни сюда завтра.',[['К столу',()=>route('table')]])
     return play(k)
   }
   if(k==='range'||k==='sup')return play(k)
   if(k==='pier')return view('У лодок','<p>'+(a.covered?'Припасы укрыты.':'Вороны поглядывают в сторону стола.')+'</p>',[
     ['Выйти на озеро',()=>{
       s().aboard=true;a.mark='lake0';move(target('home'),-2.37)
       spend(9);map()
     }],['Набрать воды',()=>{
       b.raw+=6;a.mark='fire';back(16,{},'Шесть кружек озёрной воды. Вскипяти у костра.')
     }],['К лагерю',()=>route('table')]])
   if(k==='home'){
     s().aboard=false;a.mark='table';move(target('pier'),1.3);return back(8,{},'На берегу. До лагеря по тропе.')
   }
   const spot=+k.slice(-1),v=waters[spot]
   volume(spot===0)
   view(v.name,'<p>'+(spot===0?'Брякнуло! Камень.':'Глухой удар. '+v.bed+'.')+' '+v.hint+'</p>',[['Достать спиннинг',()=>{
     const l=s().afterFish??=fishingBook(a.player)
     if(l.spot!==spot){l.position={x:0,y:0};l.anchored=true}
     l.spot=spot;l.hour=a.time/60;l.rain=rainAt(a);l.sky=l.rain?3:a.time<660?0:a.time<1050?1:2
     if(a.mate!=null)l.mates=[a.mate,(l.mates??[]).find(i=>i!==a.mate&&i!==a.player)??names.findIndex((_,i)=>i!==a.mate&&i!==a.player)]
     move([v.x,v.z],v.yaw);play('fish')
   }],['Искать дальше',map]])
 }
 // The tackle screen also checkpoints immediately after landing. A reload
 // there must settle the catch once, even before the next fishing session.
 function recover(){settle(w(),s().afterFish,context());sync()}
 function complete(kind){
   const a=w()
   if(kind==='fish'){
     const l=s().afterFish,n=settle(a,l,context());sync();save()
     if(n&&l.spot===0&&award(1))return
     resume();notify('Улов в рюкзаке · '+a.bag.fish+'.');return
   }
   if(kind==='range')a.totals.bestShots=Math.min(a.totals.bestShots||Infinity,s().shots)
   if(kind==='sup')a.totals.sup=(a.totals.sup||0)+1
   if(kind==='range')return back(25,{mood:8},'Банки сбиты. Выстрелов — '+s().shots+'.',3)
   if(kind==='sup')return back(55,{power:-12,heat:-20,mood:24},'Девять секунд вшестером. Теперь бы согреться!')
   if(kind==='divide'){a.totals.treats=(a.totals.treats||0)+1;a.bag.bar--;return back(8,{hunger:13,mood:16},'Всем по три кусочка.',5)}
   const n=a.mate===2||a.player===2?3:2
   a.bag[kind]+=n;a.today[kind]=true;a.mark='table'
   back(45,{power:-6},(kind==='fruit'?'Черника':'Лисички')+' +'+n+'.',kind==='fruit'?2:null)
 }
 return {menu,stage,near,tick,hud,act,map,bag,team,diary,complete,talk,sync,recover}
}
