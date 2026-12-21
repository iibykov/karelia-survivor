import {DurableObject} from 'cloudflare:workers'
import rooms from './rooms.cjs'

// All six seats of a group must be on the same instance. A small shared
// coordinator also lets a guest enter a code after opening the connection.
export class Camp extends DurableObject{
 pool=rooms.createRooms()
 count=0
 fetch(){
   if(this.count>=120)return new Response('Сервер занят',{status:503})
   const [client,socket]=Object.values(new WebSocketPair())
   socket.accept()
   this.count++
   socket.addEventListener('close',()=>{
     this.count--
     if(socket.readyState===2)socket.close()
   })
   this.pool.attach({
     get readyState(){return socket.readyState},
     send:msg=>socket.send(msg),
     close:n=>socket.close(n===1000||n>=3000?n:4000),
     on:(type,fn)=>socket.addEventListener(type,e=>fn(e.data,typeof e.data!=='string'))
   })
   return new Response(null,{status:101,webSocket:client})
 }
}
export default {
 fetch(req,env){
   const url=new URL(req.url)
   if(url.pathname==='/health')return new Response('ok')
   if(url.pathname!=='/play')return env.ASSETS.fetch(req)
   const origin=req.headers.get('Origin')
   if(![url.origin,'null'].includes(origin)||req.headers.get('Upgrade')?.toLowerCase()!=='websocket')return new Response(null,{status:403})
   return env.CAMP.getByName('shal-lake').fetch(req)
 }
}
