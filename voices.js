// The voice bank is embedded only in the owner's offline build.
const clips=typeof __VOICES__==='undefined'?null:__VOICES__
const key=(i,x)=>i+':'+x.toLowerCase().replace(/[^а-яёa-z0-9]/g,'')
const byLine=new Map(Object.values(clips||{}).map(v=>[key(v.i,v.x),v]))
export const voiced=!!clips
let active=null
export function quiet(){
 if(!active)return
 const {audio,card}=active
 active=null;audio.onended=null;audio.pause();card?.remove()
}
export function syllable(i,fallback=0){
 if(active?.clip.i!==i)return fallback
 const {clip,audio}=active, u=audio.currentTime*24,j=Math.floor(u)
 return ((clip.lip[j]||0)*(1-u+j)+(clip.lip[j+1]||0)*(u-j))/255
}
export function listen(){
 if(!active)return
 const {prefs,audio,distance}=active
 audio.volume=document.hidden||!prefs.sound?0:prefs.volume/100/(1+.066*distance()**2)
}
export function say(prefs,clip,distance=()=>0,next=null,label=''){
 quiet()
 if(!prefs.sound||!prefs.volume||!clip){next?.();return 0}
 const audio=new Audio('data:audio/mpeg;base64,'+clip.mp3)
 const card=document.createElement('button')
 card.className='voiceStop'
 card.textContent=label&&prefs.captions?label+' · '+clip.x+'   ×':'■  Прервать'
 card.onclick=quiet;document.body.append(card)
 active={audio,clip,distance,prefs,card}
 listen()
 audio.onended=()=>{quiet();next?.()}
 audio.play().catch(()=>{if(active?.audio===audio)quiet()})
 return clip.lip.length/24
}
export const line=(i,x)=>byLine.get(key(i,x))
export const take=k=>clips?.[k]
export function samples(panel,prefs,crew,portrait,back,focus,i=0){
 const selections=[['Запись из поездки','orig'+i],['Синтез той же фразы',i?'ex'+(230+i):'take0_0'],...(i===0?[['Новая фраза','demo'],['Смех компании','laugh']]:[]),
 ...[['Медведь','Стакан','До четырёх','Два мотора','Сковорода'],['Якорь','Масло','Тайга','Мепс','Двойной удар'],['Пикник','Сибирь','Вороны','Медведь','Чай'],['Скидка','Майка','Щука','Банки','На носу'],['Слушаю','Разговор','Моя очередь','Костёр','Свет'],['Пикник','Масло','Стакан','Буксир','На всех']][i].map((name,j)=>[name,'take'+i+'_'+j]).slice(i?0:1)]
 const first=take(selections[0][1])
 panel('Голоса · '+(i+1)+' / 6',crew[i].name,
 '<div class="voiceCast">'+crew.map((c,j)=>'<button aria-label="'+c.name+'" class="'+(i===j?'chosen':'')+'"><img src="'+portrait(c)+'"></button>').join('')+'</div><p id="quote">'+first.x+'</p><small>Первый фрагмент записан в поездке. Новые реплики синтезированы на этом компьютере. Голоса определены по контексту съёмки.</small>',
 [...selections.map(([name,k])=>[name,()=>{
  const clip=take(k)
  document.querySelector('#quote').textContent=clip.x
  focus(i,clip.x);say(prefs,clip)
 }]),['В меню',back]],'chat')
 focus(i,'')
 document.querySelectorAll('.voiceCast button').forEach((b,j)=>b.onclick=()=>samples(panel,prefs,crew,portrait,back,focus,j))
}
