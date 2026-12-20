
import {lures,rigs,waters,groundDepth,Spin,scoreFish,fishingBook} from './spinning.js'
const el=id=>document.getElementById(id)
const pc=x=>Math.round(x*100)+'%'
function drawing(i){
 const item=lures[i]
 const metal=i<2?'<path d="M37 24 L102 24" stroke="#fff"/><path d="M48 20 Q86 -5 92 16 Q89 35 48 20Z"/><rect x="76" y="21" width="32" height="8" rx="4"/><circle cx="74" cy="13" r="3" fill="#b13b2c"/><circle cx="84" cy="15" r="2" fill="#b13b2c"/>':
   i===2?'<path d="M31 24 Q52 -6 106 23 Q54 55 31 24Z"/><path d="M56 31 Q66 8 82 18" fill="none" stroke="#fce4bf" stroke-width="3"/>':
   '<circle cx="36" cy="22" r="12" fill="#979f9c"/><path d="M42 17 Q55 9 99 23 L113 9 L115 36 L99 25 Q55 34 42 27Z"/><path d="M43 18 Q75 -9 64 10" fill="none" stroke="#f9faf8"/>'
 return '<svg viewBox="0 0 135 46" aria-hidden="true"><g fill="'+item.colour+'" stroke="#203433" stroke-width="1.2"><path d="M17 23H42 M16 20a3 3 0 1 0 .1 .1" fill="none" stroke="#ddd"/>'+metal+
 (i<3?'<path stroke="#eee" fill="none" stroke-width="1.9" d="M106 24h18q9 -9 -6 -11 M124 24q9 12 -6 12"/><path d="M103 24l16 -7v14z" fill="#e24f2e"/>':'')+'</g></svg>'
}
function specimen(f){
 const pike=f.name==='Щука'
 const body=pike?'M47 48Q137 16 226 41L268 49L255 58Q173 80 47 54Z':'M47 48Q128 -10 199 38L225 55Q162 116 47 55Z'
 const fins=pike?'#b98b49':'#e2643a'
 return '<svg class="specimen" viewBox="0 0 300 102" aria-hidden="true"><defs><linearGradient id="scales" x2="0" y2="1"><stop stop-color="#637944"/><stop offset=".54" stop-color="#bfbd73"/><stop offset="1" stop-color="#f6edd0"/></linearGradient><clipPath id="bodyShape"><path d="'+body+'"/></clipPath></defs>'+
   '<path fill="'+fins+'" d="M56 50L14 27L24 50L13 75L60 54M142 67L109 90L105 60M177 66L155 99L151 65"/>'+
   '<path fill="#788953" d="'+(pike?'M72 44L66 14L121 34Z':'M85 34L82 16L90 22L96 9L111 17L120 5L134 18L146 7L166 30Z')+'"/>'+
   '<path d="'+body+'" fill="url(#scales)"/><g clip-path="url(#bodyShape)">'+Array.from({length:pike?27:6},(_,i)=>
     pike?'<ellipse fill="#ece497" cx="'+(65+i%9*17+i%2*4)+'" cy="'+(38+Math.floor(i/9)*10)+'" rx="4" ry="2"/>':'<path fill="#354932ac" d="M'+(60+20*i)+' 15l11 48l6 -48Z"/>').join('')+
   '</g><path fill="none" stroke="#424c32" stroke-width="2" d="M'+(pike?210:176)+' 34q-21 25 6 36M'+(pike?233:208)+' 55h'+(pike?30:14)+'"/>'+
   '<circle cx="'+(pike?226:194)+'" cy="45" r="6" fill="#ffd675" stroke="#53553a"/><circle cx="'+(pike?227:195)+'" cy="45" r="3" fill="#1e2822"/></svg>'
}
export function fishingUI(api){
 const {panel,tone,save,ctx,close,read,write}=api
 let held=false,side=0,lift=false,round=null,lastBait,comment='',until=0
 const ui=document.createElement('div')
 ui.id='spin';ui.hidden=true
 ui.innerHTML=`<div class="waterInfo"><b id="spot"></b><span id="wind"></span></div>
 <div id="crewTalk" hidden></div>
 <button id="leaveRod" aria-label="Отложить спиннинг">×</button>
 <div id="sector"><svg viewBox="-35 -44 70 48" aria-label="Схема заброса сверху"></svg><div id="risk"></div></div>
 <div id="depth"><svg viewBox="0 0 240 74" id="profile"></svg><div id="readout"></div></div>
 <section id="reelUI">
 <div id="castText"><strong id="stageLabel"></strong><small id="instruction"></small></div>
 <div id="lineBar"><i></i><b></b></div>
 <div id="rodKeys"><button id="boxBtn"></button><button id="turnL">◀</button><button id="windUp"></button><button id="turnR">▶</button><button id="raise">↑ Подъём</button></div>
 <label id="dragLabel">Фрикцион <input type="range" min="32" max="96" step="4" id="clutch"><span id="brake"></span></label>
 </section>`
 document.body.append(ui)
 const chart=el('sector').querySelector('svg')
 function pinpoint(e){
   if(!round)return
   const point=new DOMPoint(e.clientX,e.clientY).matrixTransform(chart.getScreenCTM().inverse())
   round.aimAt(point.x,-point.y)
 }
 chart.onpointerdown=e=>{chart.setPointerCapture(e.pointerId);pinpoint(e)}
 chart.onpointermove=e=>{if(chart.hasPointerCapture(e.pointerId))pinpoint(e)}
 function plan(m){
   const {player,hazard}=m.phase==='tangle'?m.forecast(m.dist):m.forecast(),danger=m.phase==='tangle'?m.knot:hazard
   const path=(a,color,w)=>'<path d="M'+a.x+' '+(-a.y)+'L'+a.tx+' '+(-a.ty)+'" stroke="'+color+'" stroke-width="'+w+'"/><circle cx="'+a.tx+'" cy="'+(-a.ty)+'" r="1.1" fill="'+color+'"/>'
   const pole=m.station[0]
   const gold=danger?'#ff7852':'#ffd36a'
   chart.innerHTML=[10,20,30,40].map(r=>'<path d="M-'+r+' 0 A'+r+' '+r+' 0 0 1 '+r+' 0" fill="none" stroke="#719d90" stroke-width=".23"/>').join('')+
    '<g fill="#83ac9d" font-size="3"><text x="-32" y="-19">20 м</text><text x="-32" y="-38">40 м</text></g>'+
    '<g fill="#f3e5bf"><rect x="-3" y="-.9" width="6" height="1.8" rx=".8"/><rect x="7" y="-13" width="6" height="1.8" rx=".8" transform="rotate(-12 10 -12)"/></g>'+
    m.lines.slice(1).map(a=>a.length>1?path(a,danger?.id===a.id?'#ff9970':'#9edce4',.52):'').join('')+
    path(player,gold,.78)+'<circle cx="'+pole.x+'" cy="'+(-pole.y)+'" r="1.1" fill="'+gold+'"/>'+
    (danger?'<circle cx="'+danger.x+'" cy="'+(-danger.y)+'" r="1.85" fill="none" stroke="#ff7456" stroke-width=".74"/>':'')
   el('risk').textContent=danger?ctx().crew[danger.id].name+' · '+(m.phase==='tangle'?'перехлёст':danger.crossed?'пересечение':'слишком близко'):'Выбери точку на схеме'
   el('risk').style.color=danger?'#ffab88':'#d5e5db'
 }
 const buttons=[['turnL',-1],['turnR',1],['raise',2],['windUp',0]]
 for(const [id,k] of buttons){
   const b=el(id)
   b.onpointerdown=e=>{
     e.preventDefault();b.setPointerCapture(e.pointerId)
     if(!k)press()
     else if(k===2)lift=true
     else side=k
   }
   b.onlostpointercapture=()=>{if(!k)release();else if(k===2)lift=false;else side=0}
 }
 function clear(){held=lift=false;side=0}
 function press(){
   if(!round||held)return
   if(round.phase==='empty'){box();return}
   held=true
   round.press()
   if(round.phase==='fight')tone(520,.15,.06,1100)
 }
 function release(){held=false;round?.release()}
 function quit(){
   save();clear();round=null;ui.hidden=true;until=0;close()
 }
 el('leaveRod').onclick=quit
 el('clutch').oninput=e=>{if(round)round.log.brake=+e.target.value/100}
 el('boxBtn').onclick=()=>{if(round?.phase==='ready'||round?.phase==='empty')box()}
 function scoreboard(L){
   return '<div class="ranking">'+L.board.map((f,id)=>({...f,id})).sort((a,b)=>b.total-a.total).map(f=>
    '<span class="'+(f.id===ctx().state.player?'mine':'')+'">'+ctx().crew[f.id].name+' <b>'+f.n+' шт. · '+f.total+' г</b></span>').join('')+'</div>'
 }
 function box(){
   clear();ui.hidden=true;api.set(null)
   const {state:s,crew}=ctx(),L=s.afterFish??=fishingBook(s.player)
   const donor=s.player===1?0:1
   L.bow??=[2,3].includes(s.player)
   const water=waters[L.spot]
   const actions=[['К забросу',launch]]
   if(!L.stock[L.slot])actions[0]=['Попросить у '+(donor?'Андрея':'Чиха'),()=>{
      L.stock[L.slot]++;comment=crew[donor].name+' · Только верни. Последняя!';until=4;launch()
   }]
   if(s.fishing)actions.push(['Сменить место',()=>choosePlace(L)])
   if(!s.fishing&&L.board[s.player].n)actions.push(['Пора домой',()=>{round=null;api.home()}])
   actions.push(['Улов',()=>results(null)],['Назад',quit])
   panel(water.name+' · '+water.bed,'Коробка со снастями',
     '<div class="baitGrid">'+lures.map((l,i)=>'<button data-bait="'+i+'" class="'+(i===L.slot?'active':'')+'">'+drawing(i)+'<b>'+l.name+'</b><span>'+l.type+' · '+l.g+' г</span><em>'+(L.stock[i]?'× '+L.stock[i]:'Одолжить')+'</em></button>').join('')+'</div>'+
     '<div class="rigs">'+rigs.map((o,i)=>'<button data-rod="'+i+'" class="'+(i===L.rig?'active':'')+'">'+o.name+'<span>'+o.length.toFixed(2)+' м · '+o.test+' · '+o.line+' кг</span></button>').join('')+'</div>'+
     (s.fishing?'<div class="weatherRow">'+['Утро','Полдень','Вечер','Дождь'].map((name,i)=>'<button data-sky="'+i+'" class="'+((L.sky??2)===i?'active':'')+'">'+name+'</button>').join('')+'</div>':'')+
     '<div class="weatherRow stance"><button id="stance">'+(L.bow?'Сижу на носу · Встать':'Стою в лодке · Сесть на нос')+'</button></div>'+
     '<p class="fishNote">'+(L.rig===0&&L.slot===2?'Колебалка тяжелее теста. Выбери «Универсал».':water.hint)+'</p><small>Укажи цель на воде или схеме. Голубые линии — друзья, красный цвет — риск перехлёста. Зажми заброс и отпусти у метки. Дай блесне опуститься, мотай. На удар отпусти и нажми снова.</small>',actions,'tackle')
   el('stance').onclick=()=>{L.bow=!L.bow;box()}
   document.querySelectorAll('[data-sky]').forEach(k=>k.onclick=()=>{
     L.sky=+k.dataset.sky;L.hour=[8,13,20.25,15][L.sky];L.rain=L.sky===3;box()
   })
   document.querySelectorAll('[data-bait]').forEach(b=>b.onclick=()=>{L.slot=+b.dataset.bait;box()})
   document.querySelectorAll('[data-rod]').forEach(b=>b.onclick=()=>{L.rig=+b.dataset.rod;box()})
   document.querySelector('.actions button').disabled=L.rig===0&&L.slot===2
 }
 function choosePlace(L){
   panel('Свободная рыбалка','Куда плывём?', '<p>Опусти якорь на новой точке. Звон выдаёт камни, глухой удар — мягкое дно.</p>',
    [...waters.map((w,i)=>[w.name,()=>{
      L.spot=i;round=null
      api.move(w)
      api.anchor(i===0)
      box()
    }]),['К снастям',box]],'tackle')
 }
 function launch(){
   const {state:s,easy}=ctx(),L=s.afterFish
   if(!round||round.site!==L.spot||round.log!==L)round=new Spin(L,s.player,api.random,easy)
   round.updateLines()
   if(round.phase==='empty'||round.phase==='landed'){round.ready('');round.streak=0}
   clear();api.set(round);ui.hidden=false
   round.savedLosses=L.losses
   el('spot').textContent=round.water.name
   el('wind').textContent='Ветер '+(round.wind<0?'← ':'→ ')+Math.abs(round.wind).toFixed(1)+' м/с'
   el('clutch').value=L.brake*100
   el('boxBtn').innerHTML=drawing(L.slot)+'<span>'+round.bait.name+'</span>'
   if(ctx().tease&&until<=0&&L.slot<2&&L.casts===0){
     comment=(s.player===1?'Чих':'Андрей')+' · '+(L.slot?'На пятёрку? Четвёрка обидится.':'Мепс четвёрка. Если не клюёт — пятёрка. Потом опять четвёрка.')
     until=4.8
   }
   lastBait=L.slot
   draw()
 }
 function results(fish){
   const {state:s}=ctx(),L=s.afterFish
   const actions=[]
   if(!s.fishing&&L.board[s.player].n)actions.push(['Пора домой',()=>{round=null;api.home()}])
   actions.push(['К снастям',box])
   if(fish)actions.push(['Ещё заброс',launch])
   if(s.fishing)actions.push(['В меню',quit])
   const top=read('trophies',{})
   const stats=['Окунь','Щука'].map(name=>name+' '+(top[name]?top[name].grams+' г · '+top[name].bait:'—')).join(' / ')
   panel('Шалозеро · '+L.casts+' забр. · Потери '+L.losses+' · Перехлёсты '+(L.tangles||0),fish?fish.name+' · '+fish.grams+' г':'Взвешивание',
    (fish?specimen(fish)+'<p>'+lures[L.slot].name+' · '+waters[L.spot].name+'</p>':'')+scoreboard(L)+'<small>Личные рекорды за все выезды<br>'+stats+'</small>',actions,'tackle')
 }
 function tick(dt,keys){
   const m=round
   if(!m)return
   const phase=m.phase
   const dir=side+Number(!!(keys.KeyD||keys.ArrowRight))-Number(!!(keys.KeyA||keys.ArrowLeft))
   m.lift=lift||keys.KeyW||keys.ArrowUp
   m.tick(dt,held,Math.sign(dir),lift||keys.KeyW||keys.ArrowUp)
   if(m.companion){
     comment=ctx().crew[m.companion.id].name+' · '+m.companion.name+', '+m.companion.grams+' г'
     until=3
   }
   until-=dt
   if(phase!==m.phase){
     if(m.phase==='tangle'){
       tone(210,.23,.09,77)
       const quips=['Ты за рыбой или за моей блесной?','На камни встаём вместе, кидаем по очереди.','Спиннинг целый. Давайте это сразу запишем.','Две блесны по цене одной!','Я подожду. Конечно, сколько потребуется.','Только не говорите, что мне опять тащить вас на буксире.']
       comment=ctx().crew[m.knot.id].name+' · '+(ctx().tease?quips[m.knot.id]:'Я остановился. Ослабь леску.')
       until=3
     }
     if(m.phase==='empty'||m.log.losses!==m.savedLosses&&m.phase==='ready'){m.savedLosses=m.log.losses;save()}
     if(m.phase==='bite')tone(380,.15,.14,1140)
     if(phase==='flight')tone(330,.22,.07,64)
     if(m.phase==='snag'||m.phase==='empty')tone(190,.32,.07,60)
   }
   if(m.phase==='landed'){
     const L=m.log,f=m.hooked
     scoreFish(L,m.id,f);L.records.push({...f,bait:lastBait,player:m.id})
     const top=read('trophies',{})
     if(!top[f.name]||top[f.name].grams<f.grams){
       top[f.name]={...f,bait:lures[lastBait].name};write('trophies',top)
     }
     ui.hidden=true;clear();api.set(null);save();results(f);return
   }
   draw()
 }
 function draw(){
   const m=round,p=m.phase,ready=p==='ready',busy=['fight','net'].includes(p)
   const show=ready||p==='charge'||p==='tangle'
   el('depth').hidden=show;el('sector').hidden=!show
   if(show)plan(m)
   const k=m.knot,sideHint=k?.away===1?'вправо ▶':'влево ◀'
   const info={
     ready:['Заброс · '+Math.round(m.aim*57.3)+'° · '+Math.round(m.targetRange)+' м','Стрелки или касание воды. Зажми до метки и отпусти.','Заброс'],
     charge:['Замах · '+Math.round(m.range)+' м',m.forecast().hazard?'Чужая леска! Смени угол или брось короче.':'Отпусти у метки '+Math.round(m.targetRange)+' м.','Отпусти'],
     flight:['В полёте',m.braked?'Притормозили. Дай приманке заглубиться.':'Ещё одно нажатие укоротит заброс.',m.braked?'Полёт':'Тормоз'],
     tangle:['Перехлёст · '+(k?ctx().crew[k.id].name:''),k?.pull>.28?'Отпусти подмотку! Узел затягивается.':k?.loose<1?'Не мотай. Дай леске слабину.':k?.move<1?'Удерживай '+sideHint+', чтобы развести лески.':'Теперь нажми подмотку, чтобы освободиться.',k?.move>=1?'Снять узел':'Отпусти'],
     retrieve:['Проводка · '+m.dist.toFixed(1)+' м',m.depth>=m.bottom-.08?'Дно! Подними вершинку, чтобы избежать зацепа.':'Держи подмотку. Пауза заглубляет приманку.','Мотать'],
     bite:['Удар!','Отпусти и нажми ещё раз.','Подсечь!'],
     snag:['Зацеп!','Дай слабину на мгновение и дёрни.','Отцепить'],
     empty:['Оборвалась леска','В коробке можно взять другую или попросить у друга.','Снасти'],
     fight:['До лодки '+m.dist.toFixed(1)+' м · '+pc(m.tension),m.tension>.88?'Ослабь! Не мотай на рывке.':m.tension<.23?'Слабина! Подмотай или подними вершинку.':'Держи натяжение в зелёной зоне. Регулируй фрикцион.','Мотать'],
     net:['Подсачек','Нажми, когда метка войдёт в середину.','Подхватить']
   }[p]
   el('stageLabel').textContent=info[0]
   el('instruction').textContent=m.message&&(['ready','retrieve','empty'].includes(p))?m.message:info[1]
   el('windUp').textContent=info[2]+(ctx().touch?'':' · E')
   el('brake').textContent=pc(m.log.brake)
   el('crewTalk').hidden=until<=0
   if(until>0)el('crewTalk').textContent=comment
   el('boxBtn').disabled=!ready&&p!=='empty'
   el('spin').dataset.phase=p
   el('lineBar').className=busy?p:''
   const mark=el('lineBar').querySelector('i')
   mark.hidden=p!=='charge'
   if(!mark.hidden){
     const velocity=Math.sqrt(m.targetRange*9.81/(.81+m.bait.g*.009))
     mark.style.left=pc(Math.min(1,Math.max(0,(velocity-8.5-(m.rod.length-2)*2)/10.4)))
   }
   const progress=p==='tangle'?(k.loose*.25+k.move*.75):busy?p==='net'?.5+m.fishSide*.5:m.tension/1.18:ready?.5+m.aim/2:p==='charge'?m.power:m.dist/46
   el('lineBar').querySelector('b').style.left=pc(Math.max(0,Math.min(progress,1)))
   const points=Array.from({length:43},(_,i)=>(i*5.55)+','+(9+groundDepth(m.site,i,m.aim)*7.5)).join(' ')
   const key=m.site+'-'+m.aim.toFixed(2)
   if(el('profile').dataset.key!==key){
    el('profile').dataset.key=key
    el('profile').innerHTML='<path d="M0 9H240" stroke="#a9e3de"/><polygon points="0,75 '+points+' 240,75" fill="#a28d63"/><polyline points="'+points+'" fill="none" stroke="#ead4a6"/><circle cx="'+Math.min(235,(ready?18:m.dist)*5.55)+'" cy="'+(8+m.depth*7.5)+'" r="3.8" fill="#ffcc5e"/>'
   }
   const dot=el('profile').querySelector('circle')
   dot.setAttribute('cx',Math.min(235,(ready?18:m.dist)*5.55))
   dot.setAttribute('cy',8+m.depth*7.5)
   el('readout').textContent=ready?'Профиль дна · 0–42 м':m.depth.toFixed(1)+' м / дно '+m.bottom.toFixed(1)+' м'
 }
 function key(e){
   if(['Space','Enter','KeyE'].includes(e.code)){e.preventDefault();press()}
   if(e.code==='KeyB'&&!el('boxBtn').disabled)box()
   if(['Minus','Equal','BracketLeft','BracketRight'].includes(e.code)){
     const slider=el('clutch')
     slider.value=+slider.value+(['Minus','BracketLeft'].includes(e.code)?-4:4)
     slider.oninput({target:slider})
   }
 }
 return {box,tick,press,release,key,quit,clear,reset(){round=null;clear();ui.hidden=true;until=0}}
}
