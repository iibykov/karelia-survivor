const week=require('./shared.cjs')
const token=(n=18)=>btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(n)))).replaceAll('+','-').replaceAll('/','_')
const clamp=(v,l,h)=>Number.isFinite(v)?Math.max(l,Math.min(v,h)):0
const send=(s,data)=>{if(s?.readyState===1&&(s.bufferedAmount||0)<65536)s.send(JSON.stringify(data))}
function createRooms(){
 const rooms=new Map()
 let tick
 function publish(r){
   const snapshot={type:'world',players:[...r.seats.values()].map(({id,pose,socket,slot})=>({id,slot,...pose,online:!!socket})),score:r.score,week:r.week,minutes:Math.floor(r.week.time)}
   for(const p of r.seats.values())send(p.socket,snapshot)
 }
 function notice(r,id,action,value){
   for(const p of r.seats.values())send(p.socket,{type:'event',id,action,value})
 }
 function attach(s){
   let room,player,budget=50
   const idle=setTimeout(()=>{if(!player)s.close(1000)},60000)
   s.on('message',(buf,binary)=>{
     if(binary||buf.length>8192||--budget<0)return s.close(1008)
     let msg
     try{msg=JSON.parse(buf)}catch{return s.close(1007)}
     if(!msg||typeof msg!=='object')return
     const {type,id}=msg
     if(!player){
       if(type!=='join'||!Number.isInteger(id)||id<0||id>=6)return
       const code=msg.code||token(9)
       if(!msg.code&&rooms.size<80){const room={code,album:token(9),seats:new Map()};week.start(room,msg.save);rooms.set(code,room)}
       const r=rooms.get(code)
       if(!r)return send(s,{type:'error',text:'Комната не найдена. Проверь код или создай новую.'})
       const old=r.seats.get(id)
       if(old&&old.key!==msg.key)return send(s,{type:'error',taken:[...r.seats.keys()],text:'Этот герой уже занят. Выбери другого.'})
       if(!tick)tick=setInterval(update,100)
       room=r
       player=old??{id,key:token(),pose:{activity:'camp',x:-3+id,z:2,yaw:0},slot:-1}
       const previous=player.socket
       player.socket=s
       previous?.close(4001)
       room.seats.set(id,player)
       send(s,{type:'welcome',code:room.code,key:player.key,id})
       publish(room);return
     }
     if(player.socket!==s)return
     if(type==='leave'){
       room.seats.delete(player.id);player.socket=null
       publish(room);return s.close(1000)
     }
     if(type==='rtc'){
       if(!player.pose.mic||!Number.isInteger(msg.to))return
       const peer=room.seats.get(msg.to)
       if(peer?.pose.mic&&peer.socket&&peer!==player&&['offer','answer','ice'].includes(msg.kind)&&typeof msg.value==='string'&&msg.value.length<6000)
         send(peer.socket,{type:'rtc',from:player.id,kind:msg.kind,value:msg.value})
       return
     }
     if(room.week.done)return
     if(type==='act'){week.action(room,player,msg);return}
     if(type==='assist'&&player.pose.activity==='fish'){
       const partner=room.seats.get(msg.partner)
       if(partner?.pose.net&&partner.socket&&player!==partner&&Math.floor(player.slot/3)===Math.floor(partner.slot/3)){
         if(!partner.helped){room.score[player.id].help++;partner.helped=true}
         send(partner.socket,{type:'help',id:player.id})
       }
       return
     }
     if(type==='score'){
       const row=room.score[player.id]
       if(msg.hit===true&&player.pose.activity==='range'){row.hits++;notice(room,player.id,'hit',row.hits)}
       if(player.pose.activity==='fish'&&Number.isInteger(msg.grams)&&msg.grams>=100&&msg.grams<=2500){
         room.week.raw=Math.min(100,room.week.raw+1)
         row.big=Math.max(row.big,msg.grams)
         if(msg.fifth)row.fifth++
         row.grams+=msg.grams;row.fish++;notice(room,player.id,'fish',msg.grams)
       }
       return
     }
     if(type!=='pose'||!['camp','range','fish','bear','safe','ride'].includes(msg.activity))return
     let vessel=player.pose.vessel
     if(msg.activity==='ride'&&player.pose.activity!=='ride'){
       const seats=[...room.seats.values()].filter(p=>p.pose.activity==='ride')
       vessel=seats.filter(p=>p.pose.vessel===0).length<3?0:1
     }
     if(msg.activity!==player.pose.activity){
       const occupied=[...room.seats.values()].map(p=>p.slot)
       player.slot=msg.activity==='fish'?[0,1,2,3,4,5].find(i=>!occupied.includes(i)):-1
       notice(room,player.id,msg.activity)
     }
     const num=(key,l,h)=>clamp(msg[key],l,h)
     player.last=Date.now()
     if(!msg.net)player.helped=false
     player.pose={mic:!!msg.mic,vessel,activity:msg.activity,busy:!!msg.busy,dx:num('dx',-1,1),dy:num('dy',-1,1),x:num('x',-1560,260),z:num('z',-1400,130),yaw:num('yaw',-7,7),walk:num('walk',0,1),
       angle:num('angle',-3.15,3.15),length:num('length',0,68),air:num('air',0,10),turn:num('turn',0,100000),
       net:msg.activity==='fish'&&!!msg.net,casting:!!msg.casting,load:num('load',0,1.3),shot:!!msg.shot,gest:num('gest',0,4)}
   })
   const refill=setInterval(()=>budget=50,1000)
   s.on('close',()=>{
     clearTimeout(idle);clearInterval(refill)
     if(player?.socket===s){player.socket=null;player.until=Date.now()+20000;publish(room)}
   })
 }
 function update(){
   for(const r of rooms.values()){
     for(const p of r.seats.values())if(!p.socket&&Date.now()>p.until)r.seats.delete(p.id)
     if(!r.seats.size){rooms.delete(r.code);continue}
     week.advance(r);publish(r)
   }
   if(!rooms.size){clearInterval(tick);tick=null}
 }
 return {attach,close(){clearInterval(tick)}}
}
module.exports={createRooms}
