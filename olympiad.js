const {min,max,round}=Math
export const games=[
 ['sup','Один сап на всех','18 секунд','Сначала все шестеро наваливаются животом на доску. Двигайся против крена кнопками ← →. Перед волной зажми «Вцепиться» или E, потом дай рукам отдохнуть.','Решает время вшестером. За ровную доску даём бонус. После второго падения финиш.','Чих предлагает следующий заплыв провести на двух сапах. Одном для него, втором для остальных.'],
 ['skip','Блинчики','3 камня','Установи угол кнопками ← →. Зажми «Бросок» или E и отпусти на зелёной отметке. На каждом броске меняются камень и волна.','Чем положе вход в воду, тем лучше отскок. Подбери угол и силу так, чтобы первый отскок пришёлся в золотой круг. В зачёт идут отскоки, дальность и попадания в круг.','Андрей просил не кидать в озеро все камни. А то якорем брякать будет не обо что.'],
 ['range','Девять банок','3 серии','Зажми мышь, палец или E. Наведи прицел выше банки с поправкой на снос. Отпусти, чтобы выстрелить. Стрелки тоже двигают прицел.','Сначала неподвижные банки, потом маятники, затем ветер. Попадания подряд и точные удары в центр дают больше очков.','Банок опять девять. Никто не помнит, откуда взялись новые.'],
 ['safe','Сейф на вынос','3 препятствия','Смещай вес кнопками ← →. На подходе к каждому бревну один раз нажми «Поднять» или E. Если край перекосило, выровняй его.','Донеси сейф до берега за 42 секунды. За каждое бревно, пройденное без остановки, получишь бонус. Между подъёмами нужно перевести дух.','Станчек интересуется, хорошо ли встал сейф. У него дома ещё пианино.'],
 ['spin','Кубок Mepps','3 заброса','Выбери приманку и укажи точку. Удерживай заброс до метки. Дай блесне заглубиться и мотай. На удар отпусти и нажми снова.','У всех одна каменная гряда и три попытки. Важны вес, число рыб и сохранность блёсен. Бери свой спиннинг, напарников и оснастку.','Мепс четвёрка или пятёрка? Комиссия отложила решение до следующего лета.'],
 ['tow','Живой буксир','2 лодки','Кнопками ← → компенсируй отклонение второй лодки. Держи «Газ» или E, пока натяжение низкое. Сбрасывай перед поворотом.','На финиш есть 55 секунд. Сильные рывки и остановки отнимают очки. Плавно выйди к берегу и сохрани цепь.','Чих уже ведёт репортаж. «Неквалифицированную грязную работу выполняют вот эти ребята…»']
]
export const medal=n=>n>=900?'Золото':n>=700?'Серебро':n>=450?'Бронза':'Без медали'
const limit=n=>min(1000,max(0,round(n)))
export function result(key,m){
 let points,detail
 if(key==='sup'){
   points=740*min(1,m.best/18)+260*min(1,m.steady/18)-m.falls*70
   detail='Вшестером '+min(18,m.best).toFixed(1)+' с · Падений '+m.falls
 }else if(key==='range'){
   points=m.score*1000/2475
   detail='Сбито '+m.hits+' / 9 · Серия '+m.best+' · В тире '+m.score
 }else if(key==='skip'){
   points=m.points
   detail='Отскоки '+m.throws.map(t=>t.hops).join(' / ')+' · В круге '+m.throws.filter(t=>t.ring).length+' из 3'
 }else if(key==='spin'){
   const f=m.log.board[m.id]
   points=f.total*.49+f.n*115-f.lost*65
   detail='Рыб '+f.n+' · Вес '+f.total+' г · Потери '+f.cost+' ₽'
 }else if(key==='safe'){
   points=(!m.points.length?700-max(0,m.clock-18)*19:430*m.cleared/3)+100*m.clean
   detail=(m.points.length?'Время вышло':'У берега за '+m.clock.toFixed(1)+' с')+' · Без остановок '+m.clean+' / 3'
 }else{
   points=(!m.buoys.length?1000-max(0,m.clock-25)*21:350*(3-m.buoys.length)/3)-45*m.stops-16*m.strain
   detail=(m.buoys.length?'Время вышло':'У берега за '+m.clock.toFixed(1)+' с')+' · Рывков '+m.stops
 }
 return {points:limit(points),detail}
}
const paths=[
 'M5 32q5-4 10 0t10 0t10 0t10 0M5 24h38q-3 5-10 5H15Q9 29 5 24ZM14 18a3 3 0 1 1 6 0a3 3 0 1 1-6 0m11-6 11 8',
 'M4 20Q12 2 22 30Q29 15 36 30Q40 24 44 30M13 35h8m10 0h8M3 16l7-3',
 'M9 10l5 13 10 5 10-5 5-13M24 28v13M9 10l15 8 15-8M21 18a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
 'M8 9h32v29H8zM13 14h22v19H13zM18 24a5 5 0 1 0 10 0a5 5 0 1 0-10 0M32 22v4',
 'M6 17l10 5q16-14 27 2-11 16-27 2L6 32zM32 20l-1 1M30 15l-9-5v7',
 'M5 28h19l-5 7H9zM25 14h18l-5 7h-9zM15 27l14-6M5 40q6-4 12 0t12 0t12 0'
]
const icon=i=>'<svg width="48" height="48" viewBox="0 0 48 48" aria-hidden="true"><path d="'+paths[i]+'" stroke="currentColor" fill="none" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'
const symbol=n=>n>=900?'◆':n>=700?'◇':n>=450?'◈':'·'
const $=s=>document.querySelector(s)
export function olympiad({read,write,ctx,face,begin,reset,title,panel}){
 let team,run,index=0
 const names=ids=>ids.map(id=>ctx().crew[id].name).join(' · ')
 const name=id=>ctx().crew[id].name
 const key=()=>ctx().prefs.easy?'gamesEasy':'games'
 const records=()=>read(key(),{})
 const pending=()=>read(key()+'Cup',null)
 const store=()=>write(key()+'Cup',run)
 function show(label,heading,html,options){
   reset()
   panel(label,heading,html,options,'sports')
 }
 function open(){
   team=[ctx().prefs.player]
   home()
 }
 function home(){
   run=null
   const book=records(),last=pending()
   const cards=games.map(([key,title,desc],i)=>{
     const best=book[key]
     return '<button data-game="'+i+'">'+icon(i)+'<b>'+title+'</b><span>'+desc+'</span><em>'+(best?symbol(best.points)+' '+name(best.id)+' · '+best.points:'Открыть правила')+'</em></button>'
   }).join('')
   const actions=[['Кубок · 6 дисциплин',roster],['Рекорды',leaders],['В меню',title]]
   if(book.last)actions.splice(-1,0,['Итоги кубка',()=>podium(book.last)])
   if(last)actions.unshift(['Продолжить кубок · '+(last.index+1)+'/6',()=>{run=last;brief(run.index)}])
   show('Шалозеро  /  '+(ctx().prefs.easy?'Облегчённый':'Обычный')+' режим','Карельская олимпиада',
     '<div class="gameList">'+cards+'</div><small>Выбери одну дисциплину или пройди шестиборье. В кубке можно играть одному или по очереди на одном устройстве.</small>',actions)
   document.querySelectorAll('[data-game]').forEach(b=>b.onclick=()=>brief(+b.dataset.game))
 }
 function roster(){
   show('Шестиборье  /  1–6 игроков','Кто участвует?',
     '<div class="sportTeam">'+[5,0,1,2,3,4].map(id=>'<button data-entry="'+id+'" aria-pressed="'+team.includes(id)+'"><img alt="" src="'+face(id)+'">'+name(id)+'</button>').join('')+
     '</div><small>Нажми на портрет, чтобы добавить или убрать игрока. Передавайте устройство после каждого старта. Максимум за круг — 6 000 очков.</small>'+
     (pending()?'<p class="warning">Новый кубок заменит незаконченный в этом режиме.</p>':''),
     [[pending()?'Заменить кубок':'Начать кубок',()=>{
       run={ids:[...team],index:0,turn:0,rows:team.map(()=>[])}
       store();brief(0)
     }],['Назад',home]])
   document.querySelectorAll('[data-entry]').forEach(b=>b.onclick=()=>{
     const id=+b.dataset.entry
     if(!team.includes(id))team.push(id)
     else if(team.length>1)team.splice(team.indexOf(id),1)
     roster()
   })
 }
 function current(){return run?run.ids[run.turn]:ctx().prefs.player}
 function brief(i){
   index=i
   const [key,title,desc,how,score]=games[i],id=current()
   show((run?'Кубок  /  '+(i+1)+' из 6':'Отдельный старт')+'  /  '+desc,title,
     '<div class="sportsWho"><img alt="" src="'+face(id)+'"><b>'+((run?.ids.length??1)>1?'Ход игрока · ':'Играет · ')+name(id)+'</b></div><p>'+how+'</p><small>'+score+'</small>',
     [['Старт',()=>begin(key,id)],['К дисциплинам',home]])
 }
 function standings(rows,ids){
   return rows.map((row,i)=>({total:row.reduce((a,b)=>a+b,0),id:ids[i],row})).sort((a,b)=>b.total-a.total)
 }
 function table(list){
   const columns=['Сап','Камни','Банки','Сейф','Рыба','Буксир']
   const row=cells=>'<div>'+cells+'</div>'
   return '<div class="cupScores">'+row('<b>Игрок</b>'+columns.map((s,i)=>'<span title="'+games[i][1]+'">'+s+'</span>').join('')+'<b>Сумма</b>')+
     list.map(({id,total,row:scores})=>row('<b>'+name(id)+'</b>'+columns.map((s,i)=>{
       const n=scores[i]
       return n==null?'<span>–</span>':'<span data-medal="'+medal(n)+'" title="'+medal(n)+' · '+games[i][1]+'">'+n+'</span>'
     }).join('')+'<strong>'+total+'</strong>')).join('')+'</div>'
 }
 function podium(list){
   const best=list[0],winners=list.filter(p=>p.total===best.total)
   const head=list.length===1?'Финиш!':winners.length>1?'Делят первое место':name(best.id)+' выигрывает кубок!'
   const photos=winners.map(p=>'<img alt="" src="'+face(p.id)+'">').join('')
   show('Шалозеро  /  Шесть дисциплин',head,
     '<div class="victors">'+photos+'<b class="podium">'+names(winners.map(p=>p.id))+' · '+best.total+' / 6 000</b></div>'+table(list),
     [['К дисциплинам',home],['В меню',title]])
 }
 function leaders(){
   const book=records()
   const list=games.map(([k,label])=>'<div><b>'+label+'</b><strong>'+(book[k]?name(book[k].id)+' · '+book[k].points:'—')+'</strong></div>').join('')
   show('Шалозеро  /  Личные рекорды','Доска почёта','<div class="sportsTable">'+list+'</div>'+
     '<p>Кубок · '+(book.all?name(book.all.id)+' · '+book.all.points+' / 6 000':'ещё не разыгран')+'</p>'+
     '<small>Золото от 900, серебро от 700, бронза от 450. У обычного и облегчённого режимов отдельные рекорды.</small>',[['Назад',home]])
 }
 function finish(m){
   const [event,label,,,,line]=games[index],id=current(),book=records()
   const {points,detail}=result(event,m)
   const record=points>0&&points>(book[event]?.points??0)
   if(record){book[event]={points,id};write(key(),book)}
   let next='Ещё раз',action=()=>brief(index),summary=''
   if(run){
     run.rows[run.turn].push(points)
     if(++run.turn===run.ids.length){run.turn=0;run.index++}
     const list=standings(run.rows,run.ids)
     if(run.index===games.length){
       const best=list[0]
       if(!book.all||best.total>book.all.points)book.all={id:best.id,points:best.total}
       book.last=list
       write(key(),book)
       write(key()+'Cup',null)
       next='Итоги кубка'
       action=()=>podium(list)
     }else{
       store()
       next='Дальше · '+name(current())
       action=()=>brief(run.index)
       if(!run.turn)summary=table(list)
     }
   }
   show(label+'  /  '+name(id),medal(points)+' · '+points,
     '<p>'+detail+'</p><div class="sportsBar"><i style="width:'+points/10+'%"></i></div>'+
     '<small>'+(record?'Новый рекорд! ':'')+'Лучший результат · '+(book[event]?.points||0)+' / 1 000</small>'+
     (ctx().prefs.tease?'<p class="sportJoke">'+line+'</p>':'')+summary,
     [[next,action],['К дисциплинам',home]])
 }
 return {open,home,finish}
}
