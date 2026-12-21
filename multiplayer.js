import {proximity} from './proximity.js'
import {netWeek,checkpoint} from './network-week.js'
import {lineFrom,seating} from './casting.js'
const $=id=>document.getElementById(id)
const labels={safe:'несёт сейф',ride:'на озере',camp:'лагерь',fish:'рыбалка',range:'рогатка',bear:'в лесу'}
const valid=/^[\w-]{12}$/
export function multiplayer({crew,panel,title,camp,fish,range,voyage,hauling,ctx,face,notify,cutScene,album}){
 let ws,me,code='',key='',server='',activity='camp',world,selected=5,retry=0,timer,signal=0
 const onFile=location.protocol==='file:'
 const help=document.createElement('button')
 help.id='netHelp';help.hidden=true;document.body.append(help)
 const banner=document.createElement('button')
 banner.id='roomBar';banner.hidden=true;document.body.append(banner)
 const name=id=>crew[id]?.name||'Гость'
 const invite=()=>server+'/#room='+code
 const joinKey=()=>server+'/'+code+'/'+selected
 function send(data){if(ws?.readyState===1)ws.send(JSON.stringify(data))}
 const mic=proximity(send,sendPose)
 let restore=null
 const week=netWeek({name,panel,send,choose,lobby,cutScene,album,leave,notify})
 function sendPose(){
   if(me==null)return
   const {state,match:m,walking}=ctx()
   send({type:'pose',activity,mic:mic.enabled(),dx:state.rudder,x:state.x,z:state.z,yaw:state.yaw,walk:walking,
     ...(activity==='fish'&&m?.fish?{angle:m.bearing,busy:m.phase!=='ready',dx:m.navX,dy:m.navY,length:m.dist,net:m.phase==='net',casting:m.phase==='flight',turn:m.log.casts,air:m.phase==='flight'?m.air:0,load:m.flex}:{}),
     shot:!!m?.tour?.held,gest:signal>performance.now()?1:0})
 }
 function stop(){
   mic.stop();clearTimeout(timer);send({type:'leave'})
   if(ws){ws.onclose=ws.onmessage=null;ws.close()}
   week.reset();ws=world=null;me=null;help.hidden=banner.hidden=true;key='';retry=0
 }
 function leave(){stop();if(location.hash.startsWith('#room='))history.replaceState(null,'',location.pathname);title()}
 function menu(initial='',error='',taken=[]){
   if(!server)server=onFile?'http://localhost:8787':location.origin
   panel('2–6 игроков  /  по сети','Своя компания',
     '<div id="seats">'+crew.map(({id,name})=>'<button data-hero="'+id+'" '+(taken.includes(id)?'disabled':'')+'><img src="'+face(id)+'">'+name+(taken.includes(id)?' · занят':'')+'</button>').join('')+'</div>'+
     '<label class="netField">Код или ссылка друга<input id="joinCode" autocomplete="off" spellcheck="false" placeholder="Вставь приглашение"></label>'+
     (onFile?'<label class="netField">Адрес сервера<input id="hostUrl" spellcheck="false"></label><small>Для игры по сети нужен запущенный сервер. Можно вставить ссылку друга целиком.</small>':'')+
     '<p id="netError" role="status"></p><input id="readWeek" type="file" accept=".json,application/json" hidden>',[[initial?'Войти':'Создать комнату',()=>request(!!initial)],[initial?'Создать комнату':'Войти',()=>request(!initial)],...(checkpoint()?[['Продолжить неделю · день '+checkpoint().day,()=>request(false,checkpoint())]]:[]),['Загрузить неделю',()=>$('readWeek').click()],['Назад',leave]],'network')
   $('readWeek').onchange=async e=>{
     const file=e.target.files[0]
     if(!file)return
     try{
       if(file.size>6500)throw Error()
       const data=JSON.parse(await file.text())
       if(data.v!==5||!Number.isInteger(data.day)||data.day<1||data.day>7||data.done||typeof data.trip!=='string'||!valid.test(data.trip)||!Array.isArray(data.score)||data.score.length!==6)throw Error()
       // Forward only numeric progress. Ignore unrelated content in imported files.
       const save={trip:data.trip}
       for(const k of ['v','day','time','wood','raw','food','berries','picnic','bear','carry','badges'])if(Number.isFinite(data[k]))save[k]=data[k]
       const row=(obj,fields)=>Object.fromEntries(fields.filter(k=>Number.isFinite(obj?.[k])).map(k=>[k,obj[k]]))
       save.score=data.score.map(s=>row(s,['grams','hits','fish','big','help','cook','wood','berry','bear','fifth','miles','meals','picnic']))
       save.fed=Array.from({length:6},(_,i)=>Number.isFinite(data.fed?.[i])?data.fed[i]:78)
       save.packs=Array.from({length:6},(_,i)=>Number.isFinite(data.packs?.[i])?data.packs[i]:0)
       save.voyages=[0,1].map(i=>row(data.voyages?.[i],['x','z']))
       save.boats=[0,1].map(i=>row(data.boats?.[i],['x','y','fuel']))
       request(false,save)
     }catch{$('netError').textContent='Нужен файл незавершённой сетевой недели версии 5.0.'}
   }
   $('netError').textContent=error
   $('joinCode').value=initial
   if($('hostUrl'))$('hostUrl').value=server
   if(taken.includes(selected))selected=crew.find(c=>!taken.includes(c.id))?.id??0
   function select(id){
     selected=id
     document.querySelectorAll('[data-hero]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.hero===id)))
   }
   document.querySelectorAll('[data-hero]').forEach(b=>b.onclick=()=>select(+b.dataset.hero))
   select(selected)
 }
 function request(join,save=null){
   restore=save
   const input=$('joinCode').value.trim()
   try{
     const link=join&&/^https?:/.test(input)?new URL(input):null
     const url=link??new URL($('hostUrl')?.value||location.origin)
     if(!['http:','https:'].includes(url.protocol)||!onFile&&url.origin!==location.origin)throw Error()
     server=url.origin
     code=join?(link?new URLSearchParams(link.hash.slice(1)).get('room'):input):''
     if(join&&!valid.test(code||''))throw Error()
   }catch{$('netError').textContent='Проверь адрес сервера и код из 12 знаков.';return}
   try{key=sessionStorage.getItem(joinKey())||''}catch{}
   $('netError').textContent='Подключаемся…'
   connect()
 }
 function connect(){
   if(ws){ws.onclose=ws.onmessage=null;ws.close()}
   try{ws=new WebSocket(server.replace(/^http/,'ws')+'/play')}
   catch{return fail('Нужен доступный сервер игры. Проверь адрес.')}
   ws.onopen=()=>send({type:'join',id:selected,code,key,save:!code?restore:null})
   ws.onmessage=e=>{
     const data=JSON.parse(e.data)
     if(data.type==='rtc')return mic.receive(data)
     if(data.type==='error')return fail(data.text,data.taken)
     if(data.type==='help'){
       const m=ctx().match
       if(m?.fish&&m.phase==='net'){
         m.helpedBy=data.id
         m.say(name(data.id)+' подхватил подсачек! Нажми, чтобы поднять рыбу.',3)
       }
     }else if(data.type==='welcome'){
       if(!valid.test(data.code)||data.id!==selected)return fail('Неверный ответ сервера.')
       const first=me==null
       me=data.id;key=data.key;code=data.code;retry=0
       try{sessionStorage.setItem(joinKey(),key)}catch{}
       if(first){activity='camp';camp(me,true);lobby()}
       sendPose()
     }else if(data.type==='world'){
       world=data;mic.sync(data,me)
       const {state}=ctx()
       week.update(data,me,activity,state)
       if($('netPlayers'))roster()
       const label='● '+data.players.filter(p=>p.online).length+'/6 · '+data.score.reduce((sum,row)=>sum+row.grams,0)+' г · Банки '+data.score.reduce((sum,row)=>sum+row.hits,0)+' · В комнату'
       if(banner.textContent!==label)banner.textContent=label
     }else if(data.type==='event'&&data.id!==me){
       notify(name(data.id)+' · '+(data.value==null?labels[data.action]:(data.action==='fish'?'улов '+data.value+' г':'сбито банок '+data.value)),3)
     }
   }
   ws.onclose=e=>{
     mic.stop()
     if(e.code===4001)return fail('Герой вошёл с другой вкладки.')
     if(me==null||++retry>7)return fail('Связь потеряна. Проверь адрес и запуск сервера.')
     banner.textContent='Вернуть связь…'
     timer=setTimeout(connect,Math.min(2600,500*retry))
   }
 }
 function fail(message,taken){
   const last=code
   stop();camp(null);menu(last,message,taken)
 }
 function roster(){
   if(!world)return
   const html=world.players.map(p=>{
     const row=world.score[p.id]
     return '<div><b>'+name(p.id)+(p.id===me?' · ты':'')+'</b><span>'+(p.online?labels[p.activity]:'нет связи')+'</span><span>'+row.grams+' г · '+row.hits+' бан.</span></div>'
   }).join('')
   if($('netPlayers').innerHTML!==html)$('netPlayers').innerHTML=html
 }
 function choose(kind){
   const old=activity;activity=kind
   if(kind==='camp'||kind==='bear')camp(me,old!=='camp')
   if(kind==='ride')voyage(me)
   if(kind==='safe'){camp(me,true);hauling()}
   if(kind==='fish')fish(me)
   if(kind==='range')range(me)
   sendPose()
 }
 function lobby(){
   panel('Приглашение  /  '+code,'Своя компания',
     '<div class="netField"><input readonly id="invite"><button id="copyLink">Копировать</button></div>'+
     '<div id="netPlayers"></div>'+week.markup+'<div class="jobs"><button id="voiceJoin">Включить голос рядом</button><button id="race">Зачёт компании</button></div><small>Микрофон по желанию · прямое соединение между участниками комнаты, слышимость до 24 м.</small>',
     [['В лагерь',()=>choose('camp')],['На рыбалку',()=>choose('fish')],['Рогатка',()=>choose('range')],['Выйти на озеро',()=>choose('ride')],['Нести сейф',()=>choose('safe')],['Выйти из комнаты',leave]],'network')
   $('voiceJoin').onclick=mic.toggle
   $('race').onclick=()=>{
     if(!world)return
     const board=(field,unit)=>world.score.map((s,i)=>[i,Math.floor(s[field])]).sort((a,b)=>b[1]-a[1]).filter(x=>x[1]).map(([i,v],n)=>(n+1)+'. '+name(i)+' · '+v+' '+unit).join('<br>')||'Пока никто'
     panel('Кубок недели','Зачёт компании','<p>Улов<br>'+board('grams','г')+'</p><p>Рогатка<br>'+board('hits','поп.')+'</p><p>На озере<br>'+board('miles','м')+'</p>',[['В комнату',lobby]],'network')
   }
   $('invite').value=invite();roster();week.bind(()=>world)
   $('copyLink').onclick=async()=>{
     try{await navigator.clipboard.writeText(invite());$('copyLink').textContent='Готово'}
     catch{
       $('invite').focus();$('invite').select()
       let copied=false
       try{copied=document.execCommand('copy')}catch{}
       $('copyLink').textContent=copied?'Готово':'Выделено'
     }
   }
 }
 function back(){if(me!=null){choose('camp');lobby()}}
 banner.onclick=()=>{if(activity==='camp'&&ctx().mode==='play')lobby();else back()}
 setInterval(()=>{if(me!=null)sendPose()},100)
 function sync(m){
   if(me==null||!m?.fish)return
   m.live=world?.players.filter(p=>p.activity==='fish'&&p.online)??[]
   const self=m.live.find(p=>p.id===me)
   if(!self)m.live.push({id:me,slot:[0,1,2,3,4,5].find(i=>!m.live.some(p=>p.slot===i))??0})
   m.fleet=world?.week.boats
   m.vessel=Math.floor((self?.slot??0)/3)
   const b=m.fleet?.[m.vessel]
   if(b){
     if(m.wasAnchored===false&&b.anchor&&!m.canDrive)notify('Якорь на дне. Можно бросать.',2)
     m.wasAnchored=b.anchor
     m.canDrive=b.captain===me
     m.command=act=>{if(m.canDrive)send({type:'act',act})}
     m.fuel=Math.ceil(b.fuel)
     m.motor=b.motor;m.course=b.course;m.driveX=b.vx;m.driveY=b.vy
     m.log.anchored=b.anchor
     const {x,y}=m.boat
     if(['retrieve','bite','snag','fight'].includes(m.phase)){
       const dx=m.dist*Math.sin(m.bearing)+x-b.x,dy=m.dist*Math.cos(m.bearing)+y-b.y
       m.dist=Math.hypot(dx,dy);m.aim=Math.atan2(dx,dy)-m.drift
     }
     m.boat.x=b.x;m.boat.y=b.y
   }
   m.updateLines()
   const buddy=m.live.find(p=>p.id!==me&&p.net&&Math.floor(p.slot/3)===Math.floor(self?.slot/3))
   if(buddy&&ctx().mode==='minigame'){
     help.hidden=false;help.textContent='Подсачек · '+name(buddy.id)
     help.onclick=()=>{send({type:'assist',partner:buddy.id});signal=performance.now()+1600}
   }else help.hidden=true
 }
 return {menu,lobby,back,stop,act:(act,stage)=>send({type:"act",act,stage}),sendPose,sync,choose,score:result=>send({type:'score',...result}),
   wave(){signal=performance.now()+2400},get waving(){return performance.now()<signal},
   entry(){const value=new URLSearchParams(location.hash.slice(1)).get('room');if(value&&valid.test(value))menu(value)},
   update(){if(!ctx().match?.fish||ctx().mode!=='minigame')help.hidden=true;banner.hidden=me==null||!['play','minigame'].includes(ctx().mode)},
   get players(){return world?.players??[]},get active(){return me!=null},get id(){return me},
   get fishing(){return activity==='fish'&&me!=null},get world(){return world}}
}
export function liveLines(m){
 const seats=seating(m.id,false)
 const people=m.live.slice().sort((a,b)=>a.id===m.id?-1:b.id===m.id?1:a.id-b.id)
 m.station=people.map(p=>{
   const seat={...seats[p.slot],id:p.id,slot:p.slot,load:p.load}
   const i=Math.floor(p.slot/3),boat=m.fleet?.[i]
   if(boat){seat.x+=boat.x-m.boat.x-i*10;seat.y+=boat.y-m.boat.y-i*12}
   return seat
 })
 m.lines=people.map((p,i)=>i?{...lineFrom(m.station[i],p.angle||0,p.length||0),age:p.casting?.3:2,turn:p.turn,casting:p.casting,air:p.air||0}:null)
 if(m.phase==='tangle'){
   const index=people.findIndex(p=>p.id===m.knot.id)
   if(index<1){m.freeLine();return}
   m.knot.index=index;m.lines[index]=m.knot.line
 }
}
