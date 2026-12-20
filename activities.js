// Activities that can be played entirely with the mouse or touchscreen.
export function campGames({panel,resume,next,tone,story,ctx}){
 const el=id=>document.getElementById(id)
 function kitchen(){
   const {state,easy}=ctx()
   let heat=0,smoke=0,done=0,stage=0,wood=3,scorch=0
   const names=['Вскипяти воду','Добавь картошку','Добавь лисички','Посоли и посыпь укропом']
   const controls=['За дровами','Подложить','Помешать','Развеять дым','Дать покипеть','Картошка','Лисички','Соль и укроп']
   const safe=easy?5:6,limit=easy?12:9
   panel('Кухня · Дым под тентом','Суп на шестерых',
     '<div id="kettle"><div id="broth"></div></div><b id="recipe"></b><div id="heat"></div><small id="steps"></small><div class="ingredients"></div><p id="chef" aria-live="polite"></p>',
     [['Отойти от костра',resume]])
   function paint(msg){
     el('recipe').textContent=names[stage]+' · Томление '+done+'/6'
     el('heat').innerHTML=Array.from({length:12},(_,i)=>'<i class="'+(i<heat?'lit ':'')+(i+1<safe?'cold':i+1>limit?'hot':'good')+'"></i>').join('')
     el('kettle').classList.toggle('boil',heat>=safe)
     el('broth').style.height=42+stage*10+'%'
     el('steps').textContent='Жар '+heat+' (нужно '+safe+'–'+limit+') · Дым '+smoke+'/5 · Дрова '+wood
     el('chef').textContent=msg
   }
   function act(i){
     let msg='Держи жар в зелёной зоне. Помешивание снимает два деления жара.'
     if(i===0){wood+=3;heat-=2}
     if(i===1){
       if(!wood)return paint('Сходи к поленнице за дровами.')
       wood--;heat+=4;smoke+=2
     }
     if(i===2){heat-=2;smoke--}
     if(i===3){smoke=0;heat--}
     if(i===4)heat--
     heat=Math.max(0,Math.min(12,heat));smoke=Math.max(0,smoke)
     if(smoke>=5){smoke=5;return paint('Под тентом ничего не видно! Развей дым.')}
     if(heat>limit){
       done=Math.max(0,done-1);scorch++;tone(127)
       return paint('Суп убегает! Помешай, чтобы сбить жар.')
     }
     if(heat<safe)return paint('Слишком тихо булькает. Полено добавит четыре деления жара и два дыма.')
     if(stage===0){stage++;msg='Вода кипит! Первой кладём картошку.'}
     else if(i>=5){
       if(i!==stage+4)return paint('Сейчас другой шаг. '+names[stage]+'.')
       if(stage===3){
         if(done<6)return paint('Ещё рано! Доведи томление до шести.')
         state.soup=scorch?'smoky':'clear'
         return story('Лисички на ужин',scorch?'На дне чуть прихватило. Чих просит называть это «с дымком».':'Шесть тарелок и ни одной пригоревшей картошки. Под тентом все уже дважды пересели из-за дыма.')
       }
       stage++;msg=stage===2?'Следом лисички.':'Дай покипеть шесть ходов на зелёном жаре. Следи за дымом!'
     }else if(stage===3){done=Math.min(6,done+1);if(done===6)msg='Время для соли и зелени!'}
     tone(290+done*65);paint(msg)
   }
   controls.forEach((label,i)=>{
     const key=document.createElement('button')
     key.textContent=label;key.onclick=()=>act(i)
     document.querySelector('.ingredients').append(key)
   })
   paint('Каждое нажатие — ход. Подложи два полена. Каждое даёт +4 жара и +2 дыма.')
 }
 function divide(){
   const names=['Чих','Андрей','Ржавый','Карел','СТС','Иваныч']
   panel('Один на всех · 18 кусочков','Последний «Пикник»',
     '<p>Раздай поровну. Нажми на имя, чтобы положить кусочек.</p><div id="chocolate"></div><div class="ingredients" id="company"></div><small id="leftover"></small>',
     [['Раздать заново',divide],['Отложить',resume]])
   let left=18
   const portions=names.map(()=>0)
   const draw=()=>{
     el('chocolate').innerHTML='<i></i>'.repeat(left)
     el('leftover').textContent='В обёртке ещё '+left+' из 18'
   }
   draw()
   names.forEach((name,i)=>{
     const key=document.createElement('button')
     key.textContent=name+' · 0'
     key.onclick=()=>{
       if(portions[i]===3){
         el('leftover').textContent=name+' · Мне уже три. Передай дальше!'
         tone(160)
         return
       }
       left--;portions[i]++
       key.textContent=name+' · '+portions[i]
       key.classList.toggle('served',portions[i]===3)
       tone(330+portions[i]*65)
       draw()
       if(!left)next('Каждому досталось по три. Даже тому, кто нашёл.')
     }
     el('company').append(key)
   })
 }
 function forage(fungi,sparse=false){
   const {state,easy}=ctx(),keen=easy||state.player===2
   const goal=fungi?5:sparse?3:8
   const plots=Array.from({length:3},(_,j)=>{
     const count=fungi?[2,3,2][j]:sparse?[1,1,1][j]:[4,3,4][j]
     const items=Array.from({length:24},(_,i)=>({ripe:i<count,cover:i%3===0,kind:i%2,angle:Math.random()*180}))
     for(let i=23;i>0;i--){const k=Math.floor(Math.random()*(i+1));[items[i],items[k]]=[items[k],items[i]]}
     return items
   })
   let plot=0,good=0,waste=0
   panel(fungi?'У туалета · Тихая охота':'Боровина · Жара и комары',fungi?'Корзина лисичек':sparse?'Последние ягоды':'Черника для всех',
     '<small>'+(fungi?'Ищи оранжевые волнистые шляпки. Круглые оставь.':'Собирай тёмно-синие ягоды со звёздочкой.')+' Отодвигай листья и меняй поляну.</small><div id="plots" class="ingredients"></div><div class="undergrowth" id="'+(fungi?'moss':'berries')+'"></div><div id="basket"></div>',
     [['Перебрать',()=>{waste=0;draw()}],['Отойти',resume]])
   const grid=el(fungi?'moss':'berries')
   function draw(){
     el('plots').replaceChildren();grid.replaceChildren()
     plots.forEach((entries,j)=>{
       const tab=document.createElement('button')
       tab.textContent=['Мох','Пни','Кочки'][j]+(keen?' · '+entries.filter(o=>o.ripe&&!o.gone).length:'')
       tab.className=j===plot?'':'secondary'
       tab.onclick=()=>{plot=j;draw()};el('plots').append(tab)
     })
     const full=good+waste>=goal
     el('basket').textContent=(fungi?'В корзине ':'В стакане ')+good+' из '+goal+' · Мусор '+waste+(full?' · Перебери!':'')
     for(const o of plots[plot]){
       const b=document.createElement('button')
       b.disabled=!!o.gone
       b.className=o.cover?'leaf':o.ripe?(fungi?'cap':'bluefruit'):(fungi?(o.kind?'roundcap':'needle'):(o.kind?'unripe':'needle'))
       b.setAttribute('aria-label',o.gone?'Собрано':o.cover?'Отодвинуть лист':o.ripe?(fungi?'Лисичка':'Черника'):'Мимо')
       b.style.setProperty('--tilt',o.angle+'deg')
       if(keen&&o.ripe&&!o.gone)b.classList.add('clue')
       b.onclick=()=>{
         if(o.cover){o.cover=false;draw();return}
         if(full){tone(140);return}
         o.gone=true
         if(!o.ripe){waste++;tone(140)}else{good++;tone(460+good*37)}
         if(good===goal){grid.remove();return next(fungi?'Лисички нашлись прямо у туалета.':sparse?'Больше ягод нет. А вон там будто кто-то пилит дрова…':'Стакан почти полный. Только Дима опять отмахивается от комаров.')}
         draw()
       }
       grid.append(b)
     }
   }
   draw()
 }
 return {kitchen,divide,mushrooms:()=>forage(true),berryGame:(sparse=false)=>forage(false,sparse===true)}
}
