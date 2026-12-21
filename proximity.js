// Optional microphone, independent of the offline dialogue tracks.
// Only peers opted into this room exchange SDP. No recording or relay.
export function proximity(send,pose){
 let stream,generation=0,local,peers=new Map(),status=''
 const button=document.createElement('button')
 button.id='micOff';button.hidden=true;button.textContent='● Выключить микрофон'
 document.body.append(button)
 const enabled=()=>!!stream
 function update(){
   button.hidden=!stream
   const b=document.getElementById('voiceJoin')
   if(b)b.textContent=stream?'Микрофон включён':status||'Включить голос рядом'
 }
 function drop(id){
   const peer=peers.get(id)
   if(!peer)return
   peers.delete(id);peer.pc.close();peer.audio.pause();peer.audio.srcObject=null
 }
 function stop(){
   generation++
   stream?.getTracks().forEach(t=>t.stop());stream=null
   for(const id of peers.keys())drop(id)
   update()
 }
 button.onclick=()=>{stop();pose()}
 window.addEventListener('pagehide',stop)
 async function toggle(){
   if(stream)return button.click()
   if(!navigator.mediaDevices?.getUserMedia||!window.RTCPeerConnection){
     status='Для микрофона нужен HTTPS или localhost';update();return
   }
   const gen=++generation
   try{
     const s=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}})
     if(gen!==generation){s.getTracks().forEach(t=>t.stop());return}
     stream=s;status='';stream.getAudioTracks()[0].onended=stop
     pose()
   }catch{status='Нет доступа к микрофону · повторить'}
   update()
 }
 function connect(id){
   if(peers.has(id))return peers.get(id)
   const pc=new RTCPeerConnection(),audio=new Audio(),p={pc,audio,ice:[]}
   audio.volume=0
   peers.set(id,p)
   const transmit=(kind,value)=>{if(peers.get(id)===p)send({type:'rtc',to:id,kind,value})}
   pc.onicecandidate=e=>{if(e.candidate)transmit('ice',JSON.stringify(e.candidate))}
   pc.ontrack=e=>{audio.srcObject=e.streams[0];audio.play().catch(()=>{status='Разреши воспроизведение звука'})}
   pc.onconnectionstatechange=()=>{if(pc.connectionState==='failed'&&peers.get(id)===p)drop(id)}
   for(const track of stream.getTracks())pc.addTrack(track,stream)
   p.describe=async()=>{
     await pc.setLocalDescription()
     transmit(pc.localDescription.type,pc.localDescription.sdp)
   }
   return p
 }
 async function receive({from,kind,value}){
   if(!stream||!Number.isInteger(from)||from===local)return
   const p=connect(from)
   try{
     if(kind==='ice'){
       const ice=JSON.parse(value)
       if(!p.pc.remoteDescription)p.ice.push(ice)
       else await p.pc.addIceCandidate(ice)
       return
     }
     await p.pc.setRemoteDescription({type:kind,sdp:value})
     for(const ice of p.ice.splice(0))await p.pc.addIceCandidate(ice)
     if(kind==='offer')await p.describe()
   }catch{drop(from)}
 }
 function sync(world,id){
   local=id
   if(world.week.done&&stream)stop()
   update()
   if(!stream)return
   const self=world.players.find(p=>p.id===id)
   if(!self?.mic)return
   const live=world.players.filter(p=>p.id!==id&&p.online&&p.mic)
   for(const n of peers.keys())if(!live.some(p=>p.id===n))drop(n)
   for(const p of live){
     if(!peers.has(p.id)&&id<p.id)connect(p.id).describe().catch(()=>drop(p.id))
     const peer=peers.get(p.id)
     if(!peer)continue
     const boat=u=>world.week.boats[Math.floor(u.slot/3)]
     const pos=u=>u.activity==='fish'&&boat(u)?[boat(u).x,boat(u).y]:[u.x,u.z]
     const [a,b]=pos(self),[x,z]=pos(p)
     peer.audio.volume=self.activity===p.activity?Math.max(0,1-Math.hypot(a-x,b-z)/24)**2:0
   }
 }
 return {enabled,toggle,stop,sync,receive}
}
