// Keepsakes use ids independent from chapter numbering, so the collection
// can survive future changes to the order of the story.
export const keepsakes=[
 ['safe','Сухой сейф','Двести килограммов железа и один очень мокрый сапог.'],
 ['stone','Брякнуло!','Первый улов на камнях. На этот раз якорь сработал эхолотом.'],
 ['board','Вшестером','Один сап на весь экипаж. На девять секунд этого хватило.'],
 ['cup','Потерянный стакан','Чиха вытащили. Стакан с черникой остался в лесу.'],
 ['soup','Суп с лисичками','Из леса за грибами пришлось вернуться к туалету.'],
 ['link','Живой буксир','Две лодки, один мотор и руки Иваныча.'],
 ['picnic','На всех хватило','Волшебный тайник под сиденьем снова сработал.'],
 ['dry','Миланская коллекция','Проехали в лагерь в объезд всех семи луж.'],
 ['dog','Хорошая девочка','Тайга получила заслуженную порцию внимания.'],
 ['tony','До четырёх','Удалось выслушать историю СТС до конца.'],
 ['milk','Сделано в Вологде','В бардачке нашёлся чек за «Вологошу».'],
 ['photo','Открытка домой','Сохранили вид с Шалозера.']
]
export const hints=['Донести сейф','Поймать рыбу','Удержаться на сапе','Вытащить Чиха','Приготовить суп','Привезти лодку','Поделиться сладким','Объехать все лужи','Погладить Тайгу','Расспросить СТС','Проверить бардачок','Снять открытку']

export function collection(book){
 return '<div class="collection">'+keepsakes.map(([id,name,story],i)=>
   '<div class="'+(book[id]?'found':'locked')+'"><b>'+(book[id]?'✓ '+name:'○ '+hints[i])+'</b>'+
   (book[id]?'<span>'+story+'</span>':'')+'</div>').join('')+'</div>'
}

export function postcard(canvas,day,location){
 const out=document.createElement('canvas'),g=out.getContext('2d')
 const w=out.width=canvas.width,h=out.height=canvas.height
 g.drawImage(canvas,0,0)
 const unit=Math.min(w/36,h/21)
 const gradient=g.createLinearGradient(0,h-unit*7,0,h)
 gradient.addColorStop(0,'rgba(4,22,22,0)')
 gradient.addColorStop(1,'rgba(4,22,22,.86)')
 g.fillStyle=gradient
 g.fillRect(0,h-7*unit,w,7*unit)
 g.strokeStyle='#fff9dfaa'
 g.lineWidth=Math.max(1,unit*.044)
 g.strokeRect(unit*.57,unit*.57,w-unit*1.14,h-unit*1.14)
 g.fillStyle='#ffda8b'
 g.font='bold '+unit*.64+'px system-ui'
 g.fillText('КАРЕЛИЯ   /   ШАЛОЗЕРО     •     '+day.toUpperCase(),unit*1.55,h-unit*3.1)
 g.fillStyle='#fff9e6'
 g.font='italic '+unit*1.55+'px Georgia'
 g.fillText(location,unit*1.5,h-unit*1.42,w-unit*3)
 const link=document.createElement('a')
 link.href=out.toDataURL('image/jpeg',.95)
 link.download='Shalozero-'+Date.now()+'.jpg'
 link.click()
}
