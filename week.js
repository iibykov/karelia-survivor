import {clock,change,record,bond,names} from './survival.js'

const pockets=['Бардачок','Кармашек двери','Под сиденьем','Рюкзак в кузове','Чехол спиннинга','Пакет из Пудожа']
const rubbish=['Чек на шесть пар сапог. Размеры разные, коллекция одна.','Свисток, фантик и мелочь.','Пустая бутылочка «Вологоши».','В запасном носке запасной носок.','Два поводка и вертушка №5.','Пачка соли. Кто взял ещё одну?']
const nights=[
 ['В лесу кто-нибудь ещё услышал эту пилу?','Ближайшая деревня в двадцати километрах. Я уже хотел у Андрея спросить, чья смена.','А я вообще спиной стоял. В следующий раз задом пойду, чтоб хоть что-то увидеть.'],
 ['Ты что завтра будешь делать, если ничего не клюнет?','Пойдём за черникой. Далеко не пойдём.','У меня целая сковородка. Изображу, что так и задумывался пустой завтрак.'],
 ['Если я сейчас скажу «Пикник», Ржавый проснётся?','Он в другом корпусе.','И что? Он уже у машины.'],
 ['Тихо. Опять мотор слышишь?','Это ты храпеть начал.','Странно. Большой же в сейфе.'],
 ['Слушай, до скольких мы вчера разговаривали?','Пока в корпусе А Андрей не замолчал.','А это возможно определить опытным путём?']
]
export function week(api,h){
 const {ctx,save,resume,move,guide,notify}=api
 const {w,spend,back,sleep,bag,view,route}=h
 const scene=(key,title,line,opts)=>api.scene(key,clock(w().time),title,line,opts)
 function search(note=ctx().prefs.tease?'Ржавый · Иваныч, а у нас случайно «Пикника» нигде не завалялось?':'В машине мог остаться батончик. Где посмотрим?'){
   const a=w(),d=a.today
   if(d.car)return view('Уже проверили','<p>Сегодня все тайники пусты.</p>',[['Рюкзак',bag]])
   const checked=d.checked??=[]
   const index=(a.day*5+a.seed*7+Math.floor(a.day/3))%6
   const inspect=i=>{
     checked.push(i)
     if(i===index){
       d.car=true;a.bag.bar++;a.found=(a.found||0)+1
       spend(4,{mood:7},'«Пикник» нашёлся! '+pockets[i]+'.')
       scene('car','Ооо, у нас ещё «Пикник» остался!',names[a.player]+' проверил '+checked.length+' из 6. Батончик в рюкзаке.',
         [['Поделить на шестерых',()=>api.play('divide')],['Приберечь',resume]])
     }else{
       spend(4)
       const clue=checked.length>=3?' Подсказка от Иваныча — '+pockets[index].toLowerCase()+'.':index<3?' Проверь в салоне.':' Поищи в вещах.'
       search(rubbish[i]+clue)
     }
   }
   scene('car','Магия сладкого',note,[...pockets.flatMap((p,i)=>checked.includes(i)?[]:[[p,()=>inspect(i)]]),['Потом досмотрим',resume]])
 }
 function woods(){
   const a=w()
   function retreat(route){
     const creek=route==='creek'
     a.woods=creek?(a.savedCup?'saved':'cup'):route;a.bearDay=a.day;a.today.expedition=true
     a.mark='table';a.today.buddy=true
     if(creek&&!a.savedCup&&a.bag.fruit)a.bag.fruit--
     move([-70,-32],.9)
     spend(creek?29:42,{power:creek?-17:-11,heat:creek?-14:-4,mood:6},
       creek?a.savedCup?'Вытащили Чиха вместе с черникой.':'Спасли Чиха. Стакан остался у ручья.':route==='detour'?'Обошли ручей. Дима донёс чернику.':'Повернули на шум тропы. В лесу остались следы.')
     for(const id of [0,2,3,5])bond(a,id)
     scene('path','Тропа к лодкам',creek?'Все четверо на тропе. Из сапога Чиха ещё течёт. Домой идём со свистком.':'Шумной компанией выходим на знакомую тропу. До хижин уже близко.',[
       ['Переставить машину к хижинам',()=>{a.parked=true;spend(8,{},'Пикап под окнами. Ночью ходим вместе.');resume();guide()}],
       ['Назад пешком',()=>{resume();guide()}]])
   }
   function rescue(step=0,attempt=0){
     const sequence=['Бросить стакан','Подать руку','Тянуть вместе']
     const pull=()=>{
       if(step<2)return rescue(step+1)
       if(!ctx().prefs.easy&&Math.abs(api.leverage()-.5)>.18+attempt*.075){
         spend(2,{power:-2});return rescue(step,attempt+1)
       }
       retreat('creek')
     }
     const band=Math.min(50,18+attempt*7.5)
     const dial=ctx().prefs.easy?'':'<span class="rescueTrack" style="--band:'+band+'%"><i id="rescueDial"></i></span>'
     scene('creek','Чих по пояс в ручье',step===0?'Русло сухое только сверху. Все перепрыгнули, Дима увяз. Одна рука занята черникой.':step===1?'Стакан полетел в мох. Дима тянется к берегу.':(attempt?'Вразнобой! Давайте ещё раз. ':'Ржавый и Иваныч ухватили Чиха. ')+(dial?'Тяни, когда метка в зелёной зоне.':'На счёт три!')+dial,
       [[sequence[step],pull],...(step===0?[['Сначала передать стакан',()=>{spend(7,{heat:-6});a.savedCup=true;rescue(2);save()}]]:[])])
   }
   function regroup(whistle){
     spend(2,{mood:whistle?2:0})
     scene('retreat','Все четверо вместе',whistle?'Вадим услышал свисток и поднялся к ребятам. Медведь уже уходит за гребень.':'Вадим, стой! К нам! Никита и Иваныч тянутся за фальшфейерами. Чих оборачивается. Зверя уже почти не видно.',[
       ['Отходить к ручью с криками',()=>rescue()],['Обойти низину по гребню',()=>retreat('detour')]])
   }
   function encounter(){
     move([168,-277],2.67);spend(14)
     scene('bear','Никита · Медведь!','Он встал по ту сторону боровины. Оказывается, это он так дышал на жаре. Чих спиной к нему, Вадим ниже и уже рванул с места.',[
       ['Окликнуть Вадима',()=>regroup(false)],['Свистнуть и собраться',()=>regroup(true)]])
   }
   a.savedCup=false;move([130,-127],2.9);spend(11,{thirst:-6})
   scene('pine','Кто здесь пилит дрова?','Жарко. Комары больше всех полюбили Чиха. Последние пятнадцать минут ни ягоды, зато за боровиной будто работает пила. До деревни километров двадцать.',[
     ['Прислушаться',encounter],['Всем вместе вернуться',()=>retreat('tracks')]])
 }
 function nightTalk(){
   const a=w(),B=[0,5].includes(a.player),other=B?(a.player===0?5:0):a.player===1?4:1
   const place=B?'B':'A',speaker=B?'Корпус Б':'Корпус А'
   const topic=!B?4:a.bearDay===a.day?0:a.today.car?2:1+(a.day+a.seed)%4
   const [q,r,end]=!ctx().prefs.tease?['Ещё не спишь?','Давай обсудим, куда завтра поплывём.','Может, начнём с гряды, а дальше посмотрим по ветру?']:B?nights[topic]:
     a.player===1?['Андрей, ты ведь совсем коротко хотел рассказать?','Да, там история на пять минут.','СТС · Мне через четыре часа вставать.']:
     ['Ну что, ещё поговорим?', 'Давай. Я слушаю.', 'Хорошо мы поговорили! А что Антон сказал? Если честно, говорил только я.']
   function finish(answer,goLate){
     record(a,answer,other);bond(a,other,goLate?2:1);a.promise=goLate?topic:null
     change(a,{mood:goLate?15:6})
     sleep(false,goLate)
   }
   if(a.time<1290)spend(1290-a.time)
   scene(place,speaker+' · свет погас',names[other]+' · '+q,[
     [r,()=>{
       spend(Math.max(0,1560-a.time))
       scene(place,'Ещё пять минут',end,[
         ['Договорить до четырёх',()=>finish(end,true)],['Уже сплю',()=>finish('Уснули на полуслове.',false)]])
     }],['Давай завтра',()=>finish('Сегодня легли пораньше.',false)]])
 }
 function circle(){
   const a=w()
   spend(Math.max(0,1200-a.time),{heat:12})
   a.gatherUntil=a.time+130
   if(a.fire<45&&a.bag.wood){a.fire+=110;a.bag.wood--}
   const intro=a.today.raid?'Ржавый · Шесть тарелок вымыл. За воронами кто будет мыть?':a.woods==='cup'?'Дима · У кого есть запасной стакан?':a.totals.fish?'Андрей · Если якорь брякает, значит рыба есть. Вот сколько вы её достали?':'СТС · Мне хорошо сидеть с этой стороны. Сюда дым пока не дошёл.'
   function finish(line,id,mins){
     for(const j of [id,a.mate])bond(a,j)
     a.today.circle=true
     back(mins,{power:12,mood:14,heat:19},line,4)
   }
   scene('circle','Дым под тентом',intro,[
     ['Дать слово Антону',()=>scene('circle','СТС · Ну, я…','Андрей · Кстати, пока не забыл! Вот мы как-то с Вадимом поехали в Москву на футбол…',[
       ['Дослушать Андрея',()=>finish('Антон ещё раз вежливо кивнул.',1,145)],
       ['Вернуть слово Антону',()=>finish('СТС · Спасибо. Я только хотел сказать, что вы сидите на моей куртке.',4,36)]])],
     ['Попросить Чиха изобразить мотор',()=>finish('Малый завёлся с третьей попытки. Большому принесли сковородку.',0,42)],
     ['Отогнуть край тента',()=>finish('Пересели. Дым тоже.',2,25)]])
 }
 return {woods,nightTalk,circle,search}
}
