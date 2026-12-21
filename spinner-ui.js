
import {hints,rates} from './mechanics.js'
import {lures,rigs,waters,prepare,rigName,lines,colours,prices,Spin,scoreFish,fishingBook} from './spinning.js'
import {seating} from './casting.js'
import {depthAt,habitat,timber} from './lake.js'
const beds={rock:'Камни',weeds:'Трава',mud:'Ил',sand:'Песок'}
const el=id=>document.getElementById(id)
const pc=x=>Math.round(x*100)+'%'
function drawing(i,paint=i){
 const item=i<2?{colour:colours[paint][1]}:lures[i]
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
 let reverse=false,held=false,side=0,lift=false,round=null,lastBait,comment='',until=0
 const ui=document.createElement('div')
 ui.id='spin';ui.hidden=true
 ui.innerHTML=`<div class="waterInfo"><b id="spot"></b><span id="wind"></span></div>
 <div id="ship">
 <button id="eyes"></button><button id="dive"></button><button id="helm"></button><button id="anchor"></button>
 </div>
 <div id="sonar" hidden><canvas width="240" height="216" id="lakeMap"></canvas><div id="sounding"></div></div>
 <div id="crewTalk" hidden></div>
 <button id="leaveRod" aria-label="Отложить спиннинг">×</button>
 <div id="sector"><svg viewBox="-35 -44 70 48" aria-label="Схема заброса сверху"></svg><div id="risk"></div></div>
 <div id="depth"><svg viewBox="0 0 240 74" id="profile"></svg><div id="readout"></div></div>
 <section id="reelUI">
 <div id="castText"><strong id="stageLabel"></strong><small id="instruction"></small></div>
 <div id="lineBar"><i></i><b></b></div>
 <div id="rodKeys"><button id="boxBtn"></button><button id="turnL">◀</button><button id="windUp"></button><button id="turnR">▶</button><button id="raise">↑ Подъём</button></div>
 <div id="gearRow"><button id="arc"></button><button id="pace"></button><span id="lineOut"></span></div>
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
 function toggleCamera(){
   round.underwater=!round.underwater;write('dive',round.underwater)
   if(round.underwater&&round.phase==='ready')round.say('Камера нырнёт вслед за приманкой.')
   draw()
 }
 function toggleAnchor(){
   if(round.live&&!round.canDrive||round.phase!=='ready')return
   if(round.live){if(!round.log.anchored)api.anchor(round.bed==='rock');round.anchor();return}
   round.anchor(!round.log.anchored)
   if(round.log.anchored)api.anchor(round.bed==='rock')
   if(round.log.search&&round.log.anchored){
     const probes=round.log.search
     round.say('Проба '+probes.length+(round.bed==='rock'?' · БРЯК! Нашли. Закидывай!':' · Плюх… Снова мимо. Мотор и чуть вперёд.'),5)
     draw();return
   }
   round.say(round.log.anchored?(round.bed==='rock'?'Бряк! Встали на камни.':'Глухой удар. '+beds[round.bed]+'.'):'Якорь поднят. Лодку сносит ветром.')
   draw()
 }
 function motor(){
   if(round.live&&!round.canDrive||round.phase!=='ready')return
   clear();round.helm();round.message=''
   draw()
 }
 el('dive').onclick=toggleCamera
 el('helm').onclick=motor
 el('anchor').onclick=toggleAnchor
 const maps=[]
 function sonar(m){
   const site=m.site,g=el('lakeMap').getContext('2d')
   if(m.log.search){
     g.fillStyle='#153e45';g.fillRect(0,0,240,216)
     g.strokeStyle='#356067'
     for(let i=0;i<241;i+=30){g.beginPath();g.moveTo(i,0);g.lineTo(i,216);g.moveTo(0,i);g.lineTo(240,i);g.stroke()}
     for(const p of m.log.search){
       g.fillStyle=p.rock?'#ffc861':'#c3d6c6'
       g.beginPath();g.arc(120+6*p.x,120-6*p.y,4,0,Math.PI*2);g.fill()
     }
   }else if(!maps[site]){
     const base=maps[site]=document.createElement('canvas')
     base.width=240;base.height=216
     const c=base.getContext('2d')
     for(let i=0;i<240;i+=2)for(let j=0;j<216;j+=2){
       const x=i/6-20,y=20-j/6,d=depthAt(site,x,y),kind=habitat(site,x,y)
       const light=62-d*6
       c.fillStyle=kind==='weeds'?'#557848':kind==='rock'?'#b49662':'hsl(184 49% '+light+'%)'
       if(Math.abs(d-Math.round(d))<.035)c.fillStyle='#badcd384'
       c.fillRect(i,j,2,2)
     }
     c.strokeStyle='#e7d8ac';c.lineWidth=3
     for(const [x,y,l,a] of timber[site]){
       c.save();c.translate((x+20)*6,(20-y)*6);c.rotate(-a)
       c.beginPath();c.moveTo(-l*3,0);c.lineTo(l*3,0);c.stroke();c.restore()
     }
     c.font='bold 14px system-ui';c.fillStyle='#fff'
     for(let i=22;i<240;i+=64)for(let j=23;j<216;j+=58){
       c.fillText(depthAt(site,i/6-20,20-j/6).toFixed(1),i-10,j)
     }
   }
   if(!m.log.search)g.drawImage(maps[site],0,0)
   g.fillStyle='#ffcc64';g.lineWidth=3;g.strokeStyle='#113c37'
   g.beginPath();g.arc(120+m.boat.x*6,120-m.boat.y*6,8,0,Math.PI*2);g.fill();g.stroke()
   el('sounding').textContent=m.log.search?'Пробы · '+m.log.search.length:beds[m.bed]+' · '+m.floor.toFixed(1)+' м'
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
 function clear(){reverse=held=lift=false;side=0}
 function press(){
   if(!round||held)return
   if(round.phase==='empty'){box();return}
   if(round.motor){toggleAnchor();return}
   held=true
   round.press()
   if(round.phase==='fight')tone(520,.15,.06,1100)
 }
 function release(){held=false;round?.release()}
 function quit(){
   save();clear();round=null;ui.hidden=true;until=0;close()
 }
 el('eyes').onclick=()=>{round.firstPerson=!round.firstPerson;write('firstPerson',round.firstPerson);draw()}
 el('leaveRod').onclick=quit
 el('pace').onclick=()=>{round.log.rate=(round.log.rate+1)%3;draw()}
 el('arc').onclick=()=>{
   if(round.phase!=='ready')return
   round.log.arc=(round.log.arc+1)%3
   round.targetRange=Math.max(round.distanceAt(0),Math.min(round.distanceAt(1),round.targetRange))
   draw()
 }
 el('clutch').oninput=e=>{if(round)round.log.brake=+e.target.value/100}
 el('boxBtn').onpointerdown=e=>{
   if(round?.motor){e.currentTarget.setPointerCapture(e.pointerId);reverse=true}
 }
 el('boxBtn').onlostpointercapture=()=>reverse=false
 el('boxBtn').onclick=()=>{if(!round?.motor&&(round?.phase==='ready'||round?.phase==='empty'))box()}
 const categories={total:'Вес',best:'Трофей',n:'Штук',cost:'Потери'}
 function scoreboard(L,sort){
   const rows=L.board.map((f,id)=>({...f,id})).sort((a,b)=>sort==='cost'?a.cost-b.cost||b.n-a.n:b[sort]-a[sort])
   let rank=1
   return '<div class="weatherRow">'+Object.entries(categories).map(([id,name])=>'<button data-rank="'+id+'" class="'+(id===sort?'active':'')+'">'+name+'</button>').join('')+'</div>'+
    '<div class="ranking">'+rows.map((f,i)=>{
      if(i&&rows[i-1][sort]!==f[sort])rank=i+1
      const value=sort==='cost'?f.lost+' шт. · '+f.cost+' ₽':sort==='n'?f.n+' шт.':f[sort]+' г'
      return '<span class="'+(f.id===ctx().state.player?'mine':'')+'">'+rank+' · '+ctx().crew[f.id].name+' <b>'+value+'</b></span>'
    }).join('')+'</div>'
 }
 function rig(L){
   const row=(field,items)=>'<div class="weatherRow">'+items.map((name,i)=>'<button data-opt="'+field+'" data-value="'+i+'" class="'+(i===L[field]?'active':'')+'">'+name+'</button>').join('')+'</div>'
   panel('Снасти · '+rigName(L),'Оснастка',
     (L.slot<2?'<p>Лепесток Mepps</p>'+row('paint',colours.map(([name,color])=>'<i style="background:'+color+'"></i>'+name))+
     '<small>Утром и вечером попробуй серебро. В дождь пригодится золото, в полдень — медь или тёмный лепесток.</small>':'')+
     '<p>Леска · до '+(rigs[L.rig].line*lines[L.gauge][1]).toFixed(1)+' кг</p>'+row('gauge',lines.map(l=>l[0]))+
     '<small>Тонкая леска менее заметна. Толстая выдержит более сильный рывок.</small>'+
     '<p>Поводок</p>'+row('leader',['Без поводка','Стальной'])+
     '<small>Сталь спасает от щучьих зубов, но настораживает окуня. Потеря этой приманки обойдётся в '+prices[L.slot]+' игровых ₽.</small>',
     [['К снастям',box],['К забросу',launch]],'tackle')
   document.querySelectorAll('[data-opt]').forEach(b=>b.onclick=()=>{L[b.dataset.opt]=+b.dataset.value;rig(L)})
   document.querySelector('.actions button:last-child').disabled=!L.stock[L.slot]||L.rig===0&&L.slot===2
 }
 function boatmates(L,slot=0){
   const {crew,state:s}=ctx(),seats=seating(s.player,L.bow,L.mates)
   const card=(id,i,attr)=>'<button '+attr+'="'+i+'" class="'+(attr==='data-seat'&&slot===i?'active':'')+'"><img class="matePic" src="'+api.face(id)+'">'+crew[id].name+'</button>'
   panel('Экипаж · '+crew[s.player].name,'Кого берём с собой?',
    '<p>Выбери напарника в своей лодке</p><div class="weatherRow">'+L.mates.map((id,i)=>card(id,i,'data-seat')).join('')+'</div>'+
    '<p>С кем поменять его местами?</p><div class="weatherRow">'+seats.slice(3).map(({id})=>card(id,id,'data-mate')).join('')+'</div>'+
    '<small>Вторая тройка ловит рядом. У всех свой счёт, а лески иногда общие.</small>',
    [['Готово',box],['Поменять напарников местами',()=>{L.mates.reverse();boatmates(L,slot)}]],'tackle')
   document.querySelectorAll('[data-seat]').forEach(b=>b.onclick=()=>boatmates(L,+b.dataset.seat))
   document.querySelectorAll('[data-mate]').forEach(b=>b.onclick=()=>{L.mates[slot]=+b.dataset.mate;boatmates(L,1-slot)})
 }
 function box(){
   clear();ui.hidden=true;api.set(null)
   const {state:s,crew}=ctx(),L=s.afterFish??=fishingBook(s.player)
   prepare(L)
   if(round?.motor)round.helm()
   const donor=s.player===1?0:1
   L.bow??=[2,3].includes(s.player)
   L.mates=seating(s.player,L.bow,L.mates).slice(1,3).map(v=>v.id)
   const water=waters[L.spot]
   const actions=[['К забросу',launch]]
   if(!L.stock[L.slot])actions[0]=['Попросить у '+(donor?'Андрея':'Чиха'),()=>{
      L.stock[L.slot]++;comment=crew[donor].name+' · Только верни. Последняя!';until=4;launch()
   }]
   if(s.fishing&&!s.cup&&!s.online)actions.push(['Сменить место',()=>choosePlace(L)],['Искать гряду на слух',()=>{
      L.search=[];L.located=0;L.spot=0;L.position={x:Math.round(api.random()*24)-12,y:-10};L.anchored=false
      round=null;api.move(waters[0]);launch();round.helm()
      round.say('Двигайся вперёд. Остановись якорем и послушай.',5)
   }])
   if(L.wear[L.rig]>0)actions.push(['Заменить вершинку · 350 ₽',()=>{
     L.wear[L.rig]=0;L.board[s.player].cost+=350;box()
   }])
   if(!s.fishing&&L.board[s.player].n)actions.push([s.wild?'Завершить ловлю':'Пора домой',()=>{round=null;api.home()}])
   actions.push(['Улов',()=>results(null)],['Назад',quit])
   panel(s.cup?'Кубок Mepps · Осталось забросов '+(3-L.casts):water.name+' · '+water.bed,'Коробка со снастями',
     '<div class="baitGrid">'+lures.map((l,i)=>'<button data-bait="'+i+'" class="'+(i===L.slot?'active':'')+'">'+drawing(i,i===L.slot?L.paint:i)+'<b>'+l.name+'</b><span>'+l.type+' · '+l.g+' г</span><em>'+(L.stock[i]?'× '+L.stock[i]:'Одолжить')+'</em></button>').join('')+'</div>'+
     '<div class="rigs">'+rigs.map((o,i)=>'<button data-rod="'+i+'" class="'+(i===L.rig?'active':'')+'">'+o.name+(L.wear[i]?' · износ '+Math.ceil(L.wear[i])+'%':'')+'<span>'+o.length.toFixed(2)+' м · '+o.test+' · '+(o.line*lines[L.gauge][1]).toFixed(1)+' кг</span></button>').join('')+'</div>'+
     (s.fishing&&!s.cup&&!s.online?'<div class="weatherRow">'+['Утро','Полдень','Вечер','Дождь'].map((name,i)=>'<button data-sky="'+i+'" class="'+((L.sky??2)===i?'active':'')+'">'+name+'</button>').join('')+'</div>':'')+
     '<div class="weatherRow stance"><button id="rig">Оснастка<span>'+(L.slot<2?colours[L.paint][0]+' · ':'')+lines[L.gauge][0]+(L.leader?' · сталь':'')+'</span></button><button id="mates">Экипаж<span>'+L.mates.map(i=>crew[i].name).join(' · ')+'</span></button></div>'+
     '<div class="weatherRow stance"><button id="stance">'+(L.bow?'Сижу на носу · Встать':'Стою в лодке · Сесть на нос')+'</button></div>'+
     '<p class="fishNote">'+(L.rig===0&&L.slot===2?'Колебалка тяжелее теста. Выбери «Универсал».':water.hint)+'</p><small>Укажи цель на воде или схеме. Голубые линии — друзья, красный цвет — риск перехлёста. Зажми заброс и отпусти у метки. Дай блесне опуститься, мотай. На удар отпусти и нажми снова.</small>',actions,'tackle')
   el('rig').onclick=()=>rig(L)
   el('mates').hidden=el('stance').hidden=!!s.online
   if(s.online)el('rig').insertAdjacentHTML('afterend','<small>Сетевая рыбалка на гряде. Первый в лодке управляет мотором. Перед стартом всем нужно смотать лески.</small>')
   el('mates').onclick=()=>boatmates(L)
   el('stance').onclick=()=>{L.bow=!L.bow;box()}
   document.querySelectorAll('[data-sky]').forEach(k=>k.onclick=()=>{
     L.sky=+k.dataset.sky;L.hour=[8,13,20.25,15][L.sky];L.rain=L.sky===3;box()
   })
   document.querySelectorAll('[data-bait]').forEach(b=>b.onclick=()=>{if(L.slot!==+b.dataset.bait){L.slot=+b.dataset.bait;if(L.slot<2)L.paint=L.slot}box()})
   document.querySelectorAll('[data-rod]').forEach(b=>b.onclick=()=>{L.rig=+b.dataset.rod;box()})
   document.querySelector('.actions button').disabled=L.rig===0&&L.slot===2
 }
 function choosePlace(L){
   panel('Свободная рыбалка','Куда плывём?', '<p>Опусти якорь на новой точке. Звон выдаёт камни, глухой удар — мягкое дно.</p>',
    [...waters.map((w,i)=>[w.name,()=>{
      delete L.search;delete L.located;L.spot=i;L.position={x:0,y:0};L.anchored=true;round=null
      api.move(w)
      api.anchor(habitat(i,0,0)==='rock')
      box()
    }]),['К снастям',box]],'tackle')
 }
 function launch(){
   const {state:s,easy}=ctx(),L=s.afterFish
   if(!round||round.site!==L.spot||round.log!==L||round.id!==s.player)round=new Spin(L,s.player,api.random,easy)
   round.firstPerson=read('firstPerson',false)
   round.underwater=read('dive',false)
   api.sync?.(round);round.updateLines()
   if(round.phase==='empty'||round.phase==='landed'){round.ready('');round.streak=0}
   clear();api.set(round);ui.hidden=false
   round.savedLosses=L.losses
   el('spot').textContent=L.search?'Поиск гряды':round.water.name
   el('clutch').value=L.brake*100
   chart.dataset.frame=el('boxBtn').dataset.icon=''
   if(!s.online&&ctx().tease&&until<=0&&L.slot<2&&L.casts===0){
     comment=(s.player===1?'Чих':'Андрей')+' · '+(L.slot?'На пятёрку? Четвёрка обидится.':'Мепс четвёрка. Если не клюёт — пятёрка. Потом опять четвёрка.')
     until=4.8
   }
   lastBait=L.slot
   draw()
 }
 function results(fish,sort='total'){
   const {state:s}=ctx(),L=s.afterFish
   const actions=[]
   if(!s.fishing&&L.board[s.player].n)actions.push([s.wild?'Завершить ловлю':'Пора домой',()=>{round=null;api.home()}])
   const finish=s.cup&&L.casts>=3
   if(finish)actions.push(['Завершить зачёт',()=>api.finishSport(round)])
   else{
     actions.push(['К снастям',box])
     if(fish)actions.push(['Ещё заброс',launch])
   }
   const last=L.records.at(-1)
   if(last)actions.push(['Открытка с уловом',()=>{
     const image=api.trophy(last)
     panel('Карелия · Шалозеро','На память',
       '<img id="trophy" alt="Рыбак с уловом" src="'+image+'">',
       [['Сохранить JPEG',()=>{const a=document.createElement('a');a.href=image;a.download='Karelia-'+last.grams+'g.jpg';a.click()}],['Назад',()=>results(fish,sort)]],'tackle')
   }])
   if(s.fishing&&!finish)actions.push([s.online?'К компании':s.cup?'Выйти из старта':'В меню',quit])
   const top=read('trophies',{})
   const stats=['Окунь','Щука'].map(name=>name+' '+(top[name]?top[name].grams+' г · '+top[name].bait:'—')).join(' / ')
   panel('Шалозеро · '+L.casts+' забр. · Потери '+L.losses+' · Перехлёсты '+(L.tangles||0),fish?fish.name+' · '+fish.grams+' г':'Взвешивание',
    (fish?specimen(fish)+'<p>'+rigName(L)+' · '+waters[L.spot].name+'</p>':'')+scoreboard(L,sort)+(sort==='cost'?'<small>Выигрывает самый бережливый. Цены в игровых рублях.</small>':'')+'<small>Личные рекорды за все выезды<br>'+stats+'</small>',actions,'tackle')
   document.querySelectorAll('[data-rank]').forEach(b=>b.onclick=()=>results(fish,b.dataset.rank))
 }
 function tick(dt,keys){
   const m=round
   if(!m)return
   const phase=m.phase,leaping=m.jump>0,crank=m.crank
   const dir=side+Number(!!(keys.KeyD||keys.ArrowRight))-Number(!!(keys.KeyA||keys.ArrowLeft))
   const up=!!(lift||keys.KeyW||keys.ArrowUp)
   m.lift=!m.motor&&up
   const clicks=Math.floor(m.spool*2)
   m.tick(dt,held,Math.sign(dir),m.lift,Number(up)-Number(!!(reverse||keys.KeyS||keys.ArrowDown)))
   if(m.phase==='fight'&&m.slip>.18&&clicks!==Math.floor(m.spool*2))tone(1380,.023,.023,520)
   if(Math.floor(m.crank/1.6)!==Math.floor(crank/1.6))tone(1070,.022,.011,490,0,'triangle')
   if(!leaping&&m.jump>0)tone(116,.3,.095,52)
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
   const finished=ctx().state.cup&&m.log.casts>=3
   if(finished&&(m.phase==='ready'||m.phase==='empty')){api.finishSport(m);return}
   if(m.phase==='landed'){
     if(ctx().state.online)api.scored(m.hooked.grams,m.log.slot===1)
     const L=m.log,f=m.hooked
     scoreFish(L,m.id,f);L.records.push({...f,bait:lastBait,rig:rigName(L),player:m.id,spot:L.spot})
     const top=read('trophies',{})
     if(!top[f.name]||top[f.name].grams<f.grams){
       top[f.name]={...f,bait:rigName(L)};write('trophies',top)
     }
     ui.hidden=true;clear();api.set(null);save();results(f);return
   }
   draw()
 }
 function draw(){
   const m=round,p=m.phase,ready=p==='ready',busy=['fight','net'].includes(p)
   const show=!m.motor&&(ready||p==='charge'||p==='tangle')
   el('sonar').hidden=!m.motor
   if(m.motor)sonar(m)
   if(ctx().state.cup)el('spot').textContent='Заброс '+Math.min(3,m.log.casts+(ready||p==='charge'?1:0))+' / 3'
   const pcKeys=!ctx().touch
   el('eyes').hidden=m.motor
   el('eyes').textContent=(m.firstPerson?'От третьего':'От первого')+(pcKeys?' · V':'')
   el('dive').textContent=(m.underwater?'✓ ':'')+'Под водой'+(pcKeys?' · C':'')
   el('dive').setAttribute('aria-pressed',String(m.underwater))
   el('helm').hidden=!ready||!!m.live&&!m.canDrive
   el('helm').textContent=(m.motor?'Заглушить':'Мотор')+(pcKeys?' · M':'')
   el('anchor').textContent=(m.log.anchored?'Снять якорь':'Бросить якорь')+(pcKeys?' · R':'')
   el('anchor').hidden=!ready||m.motor||!!m.live&&!m.canDrive
   el('wind').textContent=(m.wind<0?'← ':'→ ')+Math.abs(m.wind).toFixed(1)+' м/с · '+(m.live?(m.canDrive?'Капитан ':'Пассажир ')+m.fuel+'% · ':'')+(m.motor?'На ходу':m.log.anchored?'На якоре':'Дрейф')
   el('dragLabel').hidden=el('lineBar').hidden=m.motor
   el('raise').textContent=m.motor?'↑ Вперёд':'↑ Подъём'
   const icon=m.motor?'motor':m.log.slot+'-'+m.log.paint
   if(el('boxBtn').dataset.icon!==icon){
     el('boxBtn').dataset.icon=icon
     el('boxBtn').innerHTML=m.motor?'↓ Назад':drawing(m.log.slot,m.log.paint)+'<span>'+m.bait.name+'</span>'
   }
   el('depth').hidden=show||m.motor;el('sector').hidden=!show
   if(show){
     const key=[p,m.log.arc,m.aim,m.power,m.targetRange,m.log.bow,Math.floor(m.elapsed*12)].join('/')
     if(chart.dataset.frame!==key){plan(m);chart.dataset.frame=key}
   }
   const k=m.knot,sideHint=k?.away===1?'вправо ▶':'влево ◀'
   const info=m.motor&&m.log.search?['Пробы якорем · '+m.log.search.length,'WASD или стрелки. Ищи звонкий удар о камень.','Якорь']:m.motor?['Ищем место · '+m.floor.toFixed(1)+' м',(pcKeys?'WASD или стрелки. ':'')+'Чем темнее вода, тем глубже. Мотор пугает рыбу.','Якорь']:{
     ready:['Заброс · '+Math.round(m.aim*57.3)+'° · '+Math.round(m.targetRange)+' м','Стрелки или касание воды. Зажми до метки и отпусти.','Заброс'],
     charge:['Замах · '+Math.round(m.range)+' м',m.forecast().hazard?'Чужая леска! Смени угол или брось короче.':'Отпусти у метки '+Math.round(m.targetRange)+' м.','Отпусти'],
     flight:['В полёте',m.braked?'Притормозили. Дай приманке заглубиться.':'Ещё одно нажатие укоротит заброс.',m.braked?'Полёт':'Тормоз'],
     tangle:['Перехлёст · '+(k?ctx().crew[k.id].name:''),k?.pull>.28?'Отпусти подмотку! Узел затягивается.':k?.loose<1?'Не мотай. Дай леске слабину.':k?.move<1?'Удерживай '+sideHint+', чтобы развести лески.':'Теперь нажми подмотку, чтобы освободиться.',k?.move>=1?'Снять узел':'Отпусти'],
     retrieve:['Проводка · '+m.dist.toFixed(1)+' м',m.depth>=m.bottom-.08?'Дно! Подними вершинку, чтобы избежать зацепа.':hints[m.log.slot],'Мотать'],
     bite:['Удар!','Отпусти и нажми ещё раз.','Подсечь!'],
     snag:['Зацеп · '+m.snag,'Дай слабину на мгновение и дёрни.','Отцепить'],
     empty:['Оборвалась леска','В коробке можно взять другую или попросить у друга.','Снасти'],
     fight:[(m.jump?'Свечка! ':'До лодки ')+m.dist.toFixed(1)+' м · '+pc(m.tension),m.tension>.88?'Ослабь! Не мотай на рывке.':m.tension<.23?'Слабина! Подмотай или подними вершинку.':'Приподними удилище и выбирай леску при опускании.','Мотать'],
     net:['Подсачек',m.helpedBy!=null?'Напарник подвёл обод. Поднимай!':'Двигай обод ← → под рыбу. Белая метка в зелёной зоне — поднимай!','Подхватить']
   }[p]
   if(m.live&&m.motor&&!m.canDrive)info.splice(0,3,'На ходу','Капитан ведёт лодку. Скоро можно закинуть.','Пассажир')
   if(ready&&m.log.search&&!m.log.located&&!m.motor)info.splice(0,2,'Нужен звонкий удар','Нажми «Мотор», переместись и брось якорь.')
   if(ready&&m.branches&&!m.motor)info[1]='Над водой ветки. Выбери настильный бросок.'
   if(p==='fight')info[0]+=' · Силы рыбы '+pc(m.stamina)
   el('stageLabel').textContent=info[0]
   el('instruction').textContent=m.message&&(['ready','retrieve','empty'].includes(p))?m.message:info[1]
   el('windUp').textContent=info[2]+(ctx().touch?'':' · E')
   el('gearRow').hidden=m.motor
   el('arc').hidden=!ready
   el('arc').textContent='Бросок · '+m.arc.name
   el('pace').textContent='Темп · '+['тихо','обычно','быстро'][m.log.rate]
   el('lineOut').textContent=(m.slip>.18?'Трещит! +'+m.slip.toFixed(1)+' м/с':ready?(rates[m.log.rate]*m.rod.reel).toFixed(1)+' м/с':'Леска '+m.out.toFixed(1)+' м')
   el('brake').textContent=pc(m.log.brake)+' · '+(m.log.brake*m.strength).toFixed(1)+' кг'
   el('crewTalk').hidden=until<=0||p==='bite'||p==='net'
   if(until>0)el('crewTalk').textContent=comment
   el('boxBtn').disabled=!ready&&p!=='empty'
   el('spin').dataset.phase=p
   el('lineBar').className=busy?p:''
   const mark=el('lineBar').querySelector('i')
   el('lineBar').style.background=p==='net'?'linear-gradient(to right,#798a90 '+(34.5+m.rim*50)+'%,#66b575 '+(34.5+m.rim*50)+'% '+(65.5+m.rim*50)+'%,#798a90 '+(65.5+m.rim*50)+'%)':''
   mark.hidden=p!=='charge'
   if(!mark.hidden){
     const velocity=Math.sqrt(m.targetRange*9.81/m.arc.range/(.81+m.bait.g*.009))
     mark.style.left=pc(Math.min(1,Math.max(0,(velocity-8.5-(m.rod.length-2)*2)/10.4)))
   }
   const progress=p==='tangle'?(k.loose*.25+k.move*.75):busy?p==='net'?.5+m.fishSide*.5:m.tension/1.18:ready?.5+m.aim/2:p==='charge'?m.power:m.dist/46
   el('lineBar').querySelector('b').style.left=pc(Math.max(0,Math.min(progress,1)))
   if(show||m.motor)return
   const key=[m.site,m.log.arc,m.aim.toFixed(2),busy?m.fishSide.toFixed(1):0,m.boat.x.toFixed(1),m.boat.y.toFixed(1),m.log.bow,m.wind].join('/')
   if(el('profile').dataset.key!==key){
    const points=Array.from({length:43},(_,i)=>(i*5.55)+','+(9+m.soundDepth(i)*7.5)).join(' ')
    el('profile').dataset.key=key
    el('profile').innerHTML='<path d="M0 9H240" stroke="#a9e3de"/><polygon points="0,75 '+points+' 240,75" fill="#a28d63"/><polyline points="'+points+'" fill="none" stroke="#ead4a6"/><circle cx="'+Math.min(235,(ready?18:m.dist)*5.55)+'" cy="'+(8+m.depth*7.5)+'" r="3.8" fill="#ffcc5e"/>'
   }
   const dot=el('profile').querySelector('circle')
   dot.setAttribute('cx',Math.min(235,(ready?18:m.dist)*5.55))
   dot.setAttribute('cy',8+m.depth*7.5)
   el('readout').textContent=m.jump?'Над водой · '+(-m.depth).toFixed(1)+' м':m.depth.toFixed(1)+' м / дно '+m.bottom.toFixed(1)+' м'
 }
 function key(e){
   if(['Space','Enter','KeyE'].includes(e.code)){e.preventDefault();press()}
   if(e.code==='KeyV')el('eyes').click()
   if(e.code==='KeyC')toggleCamera()
   if(e.code==='KeyM')motor()
   if(e.code==='KeyR')toggleAnchor()
   if(e.code==='KeyB'&&!el('boxBtn').disabled)box()
   if(['Minus','Equal','BracketLeft','BracketRight'].includes(e.code)){
     const slider=el('clutch')
     slider.value=+slider.value+(['Minus','BracketLeft'].includes(e.code)?-4:4)
     slider.oninput({target:slider})
   }
 }
 return {box,tick,press,release,key,quit,clear,reset(){round=null;clear();ui.hidden=true;until=0}}
}
