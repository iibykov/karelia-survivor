import {names} from './survival.js'

const goals=[['Уха на шестерых','Собраться за общим столом 3 раза',3],
 ['Каменная гряда','Привезти 5 рыб со спиннинга',5],
 ['Три кусочка каждому','Разделить 2 батончика на шестерых',2]]
const total=w=>[w.totals.meals,w.totals.fish,w.totals.treats||0]
export function targets(w){
 return goals.map(([name,task,max],id)=>({name,task,max,done:total(w)[id]-(w.baseline?.[id]||0)}))
}
export function closeWeek(w,log){
 const days=w.journal,who=names[w.player],results=[]
 const add=(name,medal,reason)=>results.push({name,medal,reason})
 const chosen=targets(w)[w.goal??0]
 const late=days.filter(d=>d.late).length
 const raids=days.filter(d=>d.raid).length
 const winner=chosen.done>=chosen.max
 if(late)add(who,'Ночная смена','Разговоров до четырёх утра — '+late+'.')
 if(raids)add('Вороны','Всё включено','Пообедали за ваш счёт. Налётов — '+raids+'.')
 if(days.some(d=>d.woods==='cup'))add('Чих','Тара невозвратная','Из ручья вытащили всё, кроме стакана.')
 if(days.some(d=>d.woods==='saved'))add('Чих','Черника сухого хранения','В сапоге вода, зато ягоды на месте.')
 if(w.jobsBy){
   const best=Math.max(...w.jobsBy)
   if(best)for(const [id,n] of w.jobsBy.entries())if(n===best)add(names[id],'На отдыхе с понедельника','Выполнено дел по лагерю — '+best+'.')
 }
 const caught=log?.records.slice(w.weekCatches||0)||[]
 const five=caught.filter(f=>f.bait===1||f.rig?.includes('№5'))
 if(five.length)add(who,'Мепс пятого уровня','На пятёрку поймано рыб — '+five.length+'.')
 if(days.some(d=>['cup','saved'].includes(d.woods)))add('Компания','Эти люди пережили встречу с медведем','Выбрались к тропе вместе.')
 if(caught.length){
   const top=caught.reduce((a,b)=>a.grams>b.grams?a:b)
   add(who,'Человек с мепсом',top.name+' · '+top.grams+' г. Рыб за неделю — '+caught.length+'.')
 }
 if(w.totals.bestShots)add(who,'Приём стеклотары','Лучшая серия по банкам за неделю — '+w.totals.bestShots+' выстр.')
 if(w.totals.sup)add('Все шестеро','Водоизмещение превышено','Удержались на одном сапе. Раз — '+w.totals.sup+'.')
 if(targets(w)[2].done)add(who,'Вологодское чудо','Поделили «Пикник» на всех. Батончиков — '+targets(w)[2].done+'.')
 if(!raids&&days.some(d=>d.ate))add('Компания','Стол под охраной','Ни одной трапезы за ваш счёт у ворон.')
 if(!results.length)add(who,'Мастер тишины','Семь ночей без громких историй. Даже воронам нечего рассказать.')
 w.recap={week:(w.day-1)/7,chosen,results,winner,finale:winner?
   ['Котелок отмыт, уха закончилась. На следующий год берём котелок побольше.','В Пудоже вас теперь встречают с весами.','В бардачке обнаружен фантик. Ржавый требует повторного досмотра.'][w.goal??0]:
   raids?'Вороны прилетели провожать. Похоже, гости им понравились.':'Домой ехать пора, а одно дело осталось. Придётся вернуться.'}
 w.baseline=total(w);w.weekCatches=log?.records.length||0
 w.jobsBy=null;w.totals.bestShots=0;w.totals.sup=0
}
export function weekReport({week,chosen,results,winner,finale}){
 return '<div class="exchange"><b>Неделя '+week+' · '+chosen.name+' · '+chosen.done+'/'+chosen.max+'</b>'+
   (winner?'Затея удалась! ':'')+finale+'</div>'+results.map(r=>'<p><b>'+r.medal+' · '+r.name+'</b><br>'+r.reason+'</p>').join('')
}
