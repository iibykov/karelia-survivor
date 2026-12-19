// Activities that can be played entirely with the mouse or touchscreen.
export function campGames({panel,resume,next,tone,story}){
 const el=id=>document.getElementById(id)
 function kitchen(){
   const recipe=['Вода','Огонь','Картошка','Лисички','Соль','Укроп']
   const hints=['Заполни котелок водой.','Теперь вскипяти воду.','Первым в кипяток идёт то, что варится дольше.','Время для главной находки у туалета.','Бульон пока пресный.','Последний штрих — свежая зелень.']
   const names=['Лисички','Укроп','Картошка','Соль','Вода','Огонь']
   let done=0
   panel('Кухня · Дым под тентом','Суп на шестерых',
     '<div id="kettle"><div id="broth"></div></div><p id="chef">'+hints[0]+'</p><div class="ingredients"></div><small id="steps">Чих передаёт тебе котелок.</small>',
     [['Отойти от костра',resume]])
   for(const name of names){
     const key=document.createElement('button')
     key.textContent=name
     key.onclick=()=>{
       if(name!==recipe[done]){
         tone(135)
         el('chef').textContent='Чих · Сначала '+recipe[done].toLowerCase()+'.'
         return
       }
       key.disabled=true
       done++
       tone(320+done*83)
       if(done===recipe.length){
         story('Лисички на ужин','Суп готов. Под тентом все уже дважды пересели из-за дыма. Сейчас понесём тарелки, и дым пойдёт за нами.')
         return
       }
       el('chef').textContent=hints[done]
       el('broth').style.height=(31+done*12)+'%'
       el('kettle').classList.toggle('boil',done>1)
       el('steps').textContent=recipe.slice(0,done).join(' → ')
     }
     document.querySelector('.ingredients').append(key)
   }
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
 function mushrooms(){
   panel('В двух шагах от туалета','Тихая охота','<p>Найди пять оранжевых лисичек среди листьев.</p><div id="moss"></div><small id="basket">В корзине 0 из 5</small>',[['Отойти',resume]])
   const set=new Set()
   while(set.size<5)set.add(Math.floor(Math.random()*28))
   let count=0
   for(let i=0;i<28;i++){
     const found=set.has(i),key=document.createElement('button')
     key.className=found?'cap':'leaf'
     key.style.transform='rotate('+(Math.random()*180)+'deg)'
     key.setAttribute('aria-label',found?'Лисичка':'Лист')
     key.onclick=()=>{
       if(!found){tone(126);return}
       key.disabled=true;count++;tone(520+40*count)
       el('basket').textContent='В корзине '+count+' из 5'
       if(count===5)next('Пока все ходили по лесу, ты нашёл лисички прямо у туалета.')
     }
     el('moss').append(key)
   }
 }
 return {kitchen,divide,mushrooms}
}

// The fish pulls in bursts. A tap reels in some line, resting reduces tension.
export function fishingRound(random){
 return {fish:true,phase:0,value:0,waiting:1.55+random()*2,hooked:false,remaining:100,
   reset(text){
     this.message=text;this.phase=0;this.value=0;this.hooked=false
     this.remaining=100;this.waiting=1.5+random()*1.8
   },
   tap(){
     if(!this.hooked){
       if(this.phase<this.waiting){this.reset('Рано! Жди, пока поплавок нырнёт.');return 'miss'}
       this.hooked=true;this.value=.32;this.phase=0
       return 'hook'
     }
     this.value+=.22
     if(this.value>1){this.reset('Сошла! Дай леске ослабнуть.');return 'miss'}
     this.remaining-=13
     return this.remaining<=0?'win':'reel'
   },
   tick(dt){
     this.phase+=dt
     if(!this.hooked){
       this.biting=this.phase>=this.waiting
       if(this.phase>this.waiting+1.65)this.reset('Ушла. Ждём следующую…')
     }else{
       this.value=Math.max(.08,this.value-dt*(.33+.13*Math.cos(this.phase*3)))
     }
   }
 }
}
